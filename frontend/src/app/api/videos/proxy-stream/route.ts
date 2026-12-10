import { NextRequest, NextResponse } from "next/server";

function validateSafePublicUrl(rawUrl: string): URL | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    const parsed = new URL(normalized);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "127.0.0.1" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const targetRaw = req.nextUrl.searchParams.get("url") || "";
  const safeTarget = validateSafePublicUrl(targetRaw);
  if (!safeTarget) {
    return NextResponse.json(
      { error: "Invalid or restricted stream URL" },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
  };
  const range = req.headers.get("range");
  if (range) headers.Range = range;

  const upstream = await fetch(safeTarget.toString(), {
    headers,
    redirect: "follow",
  });

  const respHeaders = new Headers();
  respHeaders.set("Access-Control-Allow-Origin", "*");
  respHeaders.set(
    "Content-Type",
    upstream.headers.get("Content-Type") || "video/mp4"
  );
  respHeaders.set("Accept-Ranges", "bytes");
  for (const h of ["Content-Length", "Content-Range", "Cache-Control"]) {
    const val = upstream.headers.get(h);
    if (val) respHeaders.set(h, val);
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: respHeaders,
  });
}
