"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Plus, Terminal } from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import {
  createWorkspaceApiKey,
  listStoredApiKeys,
  WorkspaceApiKey,
} from "@/lib/auth";

const ENDPOINT_DOCS = [
  {
    id: "ingest-url",
    method: "POST",
    path: "/api/videos/ingest-url",
    summary: "Ingest remote YouTube, Vimeo, Loom, or presigned S3 video URL",
    ts: `const res = await fetch("http://localhost:8090/api/videos/ingest-url", {
  method: "POST",
  headers: {
    "Authorization": "Bearer cf_live_94a8c1...",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    url: "https://cdn.yourstudio.com/episodes/ep42_master.mp4",
  }),
});
const asset = await res.json();`,
    python: `import requests

resp = requests.post(
    "http://localhost:8090/api/videos/ingest-url",
    headers={"Authorization": "Bearer cf_live_94a8c1..."},
    json={"url": "https://cdn.yourstudio.com/episodes/ep42_master.mp4"},
)
asset = resp.json()`,
    curl: `curl -X POST http://localhost:8090/api/videos/ingest-url \\
  -H "Authorization: Bearer cf_live_94a8c1..." \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://cdn.yourstudio.com/episodes/ep42_master.mp4"}'`,
  },
  {
    id: "create-job",
    method: "POST",
    path: "/api/jobs",
    summary: "Dispatch asynchronous Multimodal Virality & 9:16 Reframe DAG",
    ts: `const job = await fetch("http://localhost:8090/api/jobs", {
  method: "POST",
  headers: {
    "Authorization": "Bearer cf_live_94a8c1...",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    video_id: "vid_8a91c02f",
    webhook_url: "https://api.yourapp.com/webhooks/clipforge",
    config: {
      smart_reframe_9_16: true,
      video_style: "split_podcast_50_50",
      caption_style: "mozi_emerald",
      color_lut: "teal_orange",
      remove_silence_fillers: true,
      max_clips: 5,
    },
  }),
}).then((r) => r.json());`,
    python: `resp = requests.post(
    "http://localhost:8090/api/jobs",
    headers={"Authorization": "Bearer cf_live_94a8c1..."},
    json={
        "video_id": "vid_8a91c02f",
        "webhook_url": "https://api.yourapp.com/webhooks/clipforge",
        "config": {
            "smart_reframe_9_16": True,
            "video_style": "split_podcast_50_50",
            "caption_style": "mozi_emerald",
            "remove_silence_fillers": True,
        },
    },
)`,
    curl: `curl -X POST http://localhost:8090/api/jobs \\
  -H "Authorization: Bearer cf_live_94a8c1..." \\
  -H "Content-Type: application/json" \\
  -d '{"video_id":"vid_8a91c02f","config":{"caption_style":"mozi_emerald"}}'`,
  },
  {
    id: "custom-export",
    method: "POST",
    path: "/api/renders/export",
    summary: "Render custom timeline word-cuts, 12 layouts & LUTs to H.264 MP4",
    ts: `const render = await fetch("http://localhost:8090/api/renders/export", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    video_id: "vid_8a91c02f",
    edit: {
      clip_id: "clip_1",
      start_time: 45.2,
      end_time: 60.0,
      video_style: "blurred_floating_card",
      color_lut: "cinema_warm",
      caption_style: "beasty_yellow",
      custom_accent_hex: "#4ADE80",
      caption_y: 0.74,
      cut_word_indices: [2, 11],
    },
  }),
}).then((r) => r.json());`,
    python: `render = requests.post(
    "http://localhost:8090/api/renders/export",
    json={
        "video_id": "vid_8a91c02f",
        "edit": {
            "clip_id": "clip_1",
            "start_time": 45.2,
            "end_time": 60.0,
            "video_style": "blurred_floating_card",
            "color_lut": "cinema_warm",
            "cut_word_indices": [2, 11],
        },
    },
).json()`,
    curl: `curl -X POST http://localhost:8090/api/renders/export \\
  -H "Content-Type: application/json" \\
  -d '{"video_id":"vid_8a91c02f","edit":{"clip_id":"clip_1","video_style":"blurred_floating_card"}}'`,
  },
];

export default function DocsPage() {
  const [lang, setLang] = useState<"ts" | "python" | "curl">("ts");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<WorkspaceApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");

  useEffect(() => {
    setApiKeys(listStoredApiKeys());
  }, []);

  function copyCode(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleGenerateKey(e: React.FormEvent) {
    e.preventDefault();
    const created = await createWorkspaceApiKey(
      newKeyName || "Headless Ingestion Key"
    );
    setApiKeys(listStoredApiKeys());
    setNewKeyName("");
    if (created.secretOnce) {
      copyCode(created.id, created.secretOnce);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      <SiteNavbar />

      <div className="flex-1 max-w-7xl w-full mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Docs Sidebar */}
        <aside className="lg:col-span-3 space-y-6 text-xs">
          <div className="sticky top-24 space-y-6">
            <div className="space-y-2">
              <div className="font-semibold uppercase tracking-wider text-zinc-500 text-[11px]">
                Getting Started
              </div>
              <ul className="space-y-1.5 text-zinc-400">
                <li>
                  <a href="#authentication" className="hover:text-zinc-100">
                    Authentication &amp; API Keys
                  </a>
                </li>
                <li>
                  <a href="#endpoints" className="hover:text-zinc-100">
                    REST Endpoints
                  </a>
                </li>
                <li>
                  <a href="#webhooks" className="hover:text-zinc-100">
                    HMAC Webhook Signatures
                  </a>
                </li>
                <li>
                  <a href="#xml-spec" className="hover:text-zinc-100">
                    Premiere Pro XMEML Spec
                  </a>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4 space-y-2">
              <div className="font-mono text-[11px] text-emerald-400">
                BASE URL
              </div>
              <div className="font-mono text-zinc-200 break-all">
                http://localhost:8090
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                OpenAPI 3.1 interactive Swagger schema is served live at{" "}
                <code>/docs</code> on the Python worker.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Reference Column */}
        <main className="lg:col-span-9 space-y-16">
          {/* Header */}
          <section className="space-y-3 border-b border-white/[0.08] pb-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
              <Terminal className="w-3.5 h-3.5" />
              <span>DEVELOPER PLATFORM · REST &amp; WEBHOOKS v1</span>
            </div>
            <h1 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-50">
              ClipForge Headless Video API
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
              Automate URL ingestion, word-level Whisper transcription, 9:16
              speaker tracking, custom LUT/caption rendering, and Adobe Premiere
              XML generation programmatically.
            </p>
          </section>

          {/* Interactive API Key Provisioner */}
          <section id="authentication" className="space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-zinc-100">
                1. Authentication &amp; Workspace Keys
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Authenticate headless server requests using{" "}
                <code>Authorization: Bearer cf_live_...</code> SHA-256 scoped
                keys.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6 space-y-4">
              <form
                onSubmit={handleGenerateKey}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="flex items-center gap-2 flex-1 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="Key label (e.g. Zapier Ingest Worker)..."
                    className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Generate Secret Key
                </button>
              </form>

              <div className="divide-y divide-white/[0.06] border-t border-white/[0.07] pt-2 text-xs">
                {apiKeys.map((k) => (
                  <div
                    key={k.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-medium text-zinc-200">{k.name}</span>
                      <span className="ml-3 font-mono text-zinc-400">
                        {k.secretOnce ? k.secretOnce : `${k.keyPrefix}••••••••••••`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-zinc-500">
                      <span>Created {k.createdAt}</span>
                      {k.secretOnce && (
                        <button
                          type="button"
                          onClick={() => copyCode(k.id, k.secretOnce!)}
                          className="text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === k.id ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Copy once
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Core REST Endpoints */}
          <section id="endpoints" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-zinc-100">
                2. Core Pipeline Endpoints
              </h2>

              <div className="inline-flex rounded-lg bg-[#111114] p-0.5 border border-white/[0.08] text-xs">
                {(["ts", "python", "curl"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setLang(item)}
                    className={`px-3 py-1 rounded-md font-mono uppercase cursor-pointer ${
                      lang === item
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              {ENDPOINT_DOCS.map((ep) => {
                const snippet = ep[lang];
                return (
                  <div
                    key={ep.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#111114] overflow-hidden"
                  >
                    <div className="px-5 py-3.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[11px] font-semibold">
                          {ep.method}
                        </span>
                        <code className="text-xs font-mono text-zinc-100">
                          {ep.path}
                        </code>
                      </div>
                      <span className="text-xs text-zinc-400">{ep.summary}</span>
                    </div>

                    <div className="relative bg-[#09090B] p-5">
                      <button
                        type="button"
                        onClick={() => copyCode(ep.id, snippet)}
                        className="absolute top-3.5 right-3.5 h-7 px-2.5 rounded border border-white/[0.10] bg-[#111114] text-[11px] text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedId === ep.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                      <pre className="text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed pr-20">
                        <code>{snippet}</code>
                      </pre>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Webhook HMAC Verification */}
          <section id="webhooks" className="space-y-4">
            <h2 className="text-xl font-semibold text-zinc-100">
              3. Verifying HMAC-SHA256 Webhooks
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Every completion callback includes an{" "}
              <code>X-ClipForge-Signature: sha256=...</code> header computed
              with your workspace&apos;s <code>WEBHOOK_SIGNING_SECRET</code>.
            </p>
            <pre className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
              <code>{`import crypto from "node:crypto";

export function verifyClipForgeWebhook(rawBody: Buffer, headerSig: string, secret: string): boolean {
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(headerSig));
}`}</code>
            </pre>
          </section>

          {/* Premiere XML Spec */}
          <section id="xml-spec" className="space-y-4">
            <h2 className="text-xl font-semibold text-zinc-100">
              4. Non-Destructive NLE Handoff (XMEML v5 &amp; SRT)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Fetch <code>GET /api/renders/&#123;clip_id&#125;/xml</code> or use
              the browser NLE Studio Export dialog to download frame-accurate{" "}
              <code>&lt;xmeml version=&quot;5&quot;&gt;</code> timelines
              containing jump-cut <code>&lt;clipitem&gt;</code> spans and hook
              markers compatible with Adobe Premiere Pro, DaVinci Resolve, and
              Final Cut Pro.
            </p>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
