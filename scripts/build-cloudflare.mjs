import { execFileSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const frontendDir = path.join(rootDir, "frontend");
const apiRouteDir = path.join(frontendDir, "src", "app", "api");
const stashedApiDir = path.join(rootDir, ".tmp_cf_api_routes");
const outDir = path.join(frontendDir, "out");
const MAX_CF_ASSET_BYTES = 25 * 1024 * 1024; // 25 MiB Cloudflare Workers Static Assets limit

function walkFiles(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else {
      acc.push(full);
    }
  }
  return acc;
}

console.log("[ClipForge Cloudflare Build] Installing frontend dependencies via npm ci...");
execFileSync("npm", ["ci"], { cwd: frontendDir, stdio: "inherit" });

// Clean previous static output
rmSync(outDir, { recursive: true, force: true });

// Stash Next.js dynamic `/api` route handlers during static export because
// `src/worker.js` serves `/api/*` natively on Cloudflare Workers (`run_worker_first`).
let stashed = false;
if (existsSync(apiRouteDir)) {
  rmSync(stashedApiDir, { recursive: true, force: true });
  renameSync(apiRouteDir, stashedApiDir);
  stashed = true;
}

try {
  console.log("[ClipForge Cloudflare Build] Exporting static Next.js bundle to frontend/out...");
  execFileSync("npm", ["run", "build"], {
    cwd: frontendDir,
    stdio: "inherit",
    env: {
      ...process.env,
      CLOUDFLARE_STATIC_EXPORT: "1",
    },
  });
} finally {
  if (stashed && existsSync(stashedApiDir)) {
    renameSync(stashedApiDir, apiRouteDir);
  }
}

if (!existsSync(path.join(outDir, "index.html"))) {
  console.error("[ClipForge Cloudflare Build] Expected frontend/out/index.html was not generated.");
  process.exit(1);
}

// Ensure Cloudflare static asset caching & range headers are present
writeFileSync(
  path.join(outDir, "_headers"),
  [
    "/showcase/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "  Accept-Ranges: bytes",
    "",
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
  ].join("\n")
);

// Verify all static files stay below Cloudflare's 25 MiB per-file limit
const exportedFiles = walkFiles(outDir);
for (const filePath of exportedFiles) {
  const { size } = statSync(filePath);
  if (size > MAX_CF_ASSET_BYTES) {
    const rel = path.relative(outDir, filePath);
    throw new Error(
      `Asset ${rel} is ${(size / (1024 * 1024)).toFixed(1)} MiB, exceeding Cloudflare's 25 MiB static asset limit.`
    );
  }
}

console.log(
  `[ClipForge Cloudflare Build] Ready: ${exportedFiles.length} static assets prepared in ./frontend/out (API served by ./src/worker.js).`
);
