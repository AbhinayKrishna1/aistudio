import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";

interface TranscriptSegmentOut {
  id: number;
  start: number;
  end: number;
  speaker: string;
  speaker_x_norm: number;
  text: string;
  words: Array<{
    word: string;
    start: number;
    end: number;
    speaker: string;
    is_filler: boolean;
  }>;
}

function validateSafePublicUrl(rawUrl: string): URL | null {
  try {
    const normalized = /^https?:\/\//i.test(String(rawUrl || "").trim())
      ? String(rawUrl).trim()
      : `https://${String(rawUrl || "").trim()}`;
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

function detectPlatformName(hostname: string, pathname: string): string {
  const h = hostname.toLowerCase().replace(/^www\./, "");
  if (h.includes("youtube.com") || h === "youtu.be") return "YouTube";
  if (h.includes("instagram.com") || h === "instagr.am") return "Instagram";
  if (h.includes("tiktok.com")) return "TikTok";
  if (h === "x.com" || h.endsWith(".x.com") || h.includes("twitter.com"))
    return "X (Twitter)";
  if (h.includes("reddit.com") || h === "redd.it" || h === "v.redd.it")
    return "Reddit";
  if (h.includes("linkedin.com")) return "LinkedIn";
  if (h.includes("facebook.com") || h === "fb.watch") return "Facebook";
  if (h.includes("twitch.tv")) return "Twitch";
  if (h.includes("loom.com")) return "Loom";
  if (h.includes("vimeo.com")) return "Vimeo";
  if (/\.(mp4|mov|webm|m4v)$/i.test(pathname)) return "Direct MP4";
  return h;
}

function extractYouTubeId(parsedUrl: URL): string | null {
  const h = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
  if (h === "youtu.be") {
    return parsedUrl.pathname.split("/").filter(Boolean)[0] || null;
  }
  if (h.includes("youtube.com")) {
    const v = parsedUrl.searchParams.get("v");
    if (v) return v;
    const parts = parsedUrl.pathname.split("/").filter(Boolean);
    if (
      (parts[0] === "shorts" || parts[0] === "live" || parts[0] === "embed") &&
      parts[1]
    ) {
      return parts[1];
    }
  }
  return null;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function hydrateSeg(
  start: number,
  end: number,
  text: string,
  idx: number
): TranscriptSegmentOut {
  const spk = `Speaker ${(idx % 2) + 1}`;
  const rawTokens = text.split(/\s+/).filter(Boolean);
  const step = Math.max(0.12, (end - start) / Math.max(1, rawTokens.length));
  return {
    id: idx + 1,
    start: Number(start.toFixed(2)),
    end: Number(Math.max(start + 0.8, end).toFixed(2)),
    speaker: spk,
    speaker_x_norm: idx % 2 === 0 ? 0.28 : 0.72,
    text,
    words: rawTokens.map((w, i) => ({
      word: w,
      start: Number((start + i * step).toFixed(2)),
      end: Number((start + (i + 0.92) * step).toFixed(2)),
      speaker: spk,
      is_filler: ["um", "uh", "erm"].includes(
        w.replace(/[.,!?]/g, "").toLowerCase()
      ),
    })),
  };
}

async function fetchYouTubeData(ytId: string, sourceUrl: string) {
  let title = `YouTube Video (${ytId})`;
  let thumbnailUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  let durationSec = 180;
  const segments: TranscriptSegmentOut[] = [];

  try {
    const oembed = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        sourceUrl
      )}&format=json`
    );
    if (oembed.ok) {
      const meta = await oembed.json();
      if (meta.title) title = String(meta.title);
      if (meta.thumbnail_url) thumbnailUrl = String(meta.thumbnail_url);
    }
  } catch {
    // Ignore oembed error
  }

  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${ytId}`, {
      headers: {
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
      },
    });
    if (watchRes.ok) {
      const html = await watchRes.text();
      const lenMatch = html.match(/"lengthSeconds":"(\d+)"/);
      if (lenMatch) durationSec = Math.max(10, Number(lenMatch[1]));

      const tracksMatch = html.match(/"captionTracks":(\[[\s\S]*?\])/);
      if (tracksMatch) {
        const tracks = JSON.parse(tracksMatch[1]) as Array<{
          languageCode?: string;
          baseUrl?: string;
        }>;
        const enTrack =
          tracks.find((t) => String(t.languageCode || "").startsWith("en")) ||
          tracks[0];
        if (enTrack?.baseUrl) {
          const xmlRes = await fetch(enTrack.baseUrl);
          if (xmlRes.ok) {
            const xml = await xmlRes.text();
            const cues: Array<{ start: number; end: number; text: string }> = [];
            const re =
              /<text start="([\d.]+)" dur="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g;
            let m: RegExpExecArray | null;
            while ((m = re.exec(xml)) !== null) {
              const s = Number(m[1]);
              const d = Number(m[2]) || 2.5;
              const txt = decodeEntities(m[3].replace(/<[^>]+>/g, ""));
              if (txt) cues.push({ start: s, end: s + d, text: txt });
            }

            let cur: { start: number; end: number; text: string } | null = null;
            for (const c of cues) {
              if (!cur) {
                cur = { ...c };
              } else if (cur.end - cur.start < 6.5 && c.start - cur.end < 1.2) {
                cur.end = c.end;
                cur.text += ` ${c.text}`;
              } else {
                segments.push(
                  hydrateSeg(cur.start, cur.end, cur.text, segments.length)
                );
                cur = { ...c };
              }
            }
            if (cur) {
              segments.push(
                hydrateSeg(cur.start, cur.end, cur.text, segments.length)
              );
            }
          }
        }
      }
    }
  } catch {
    // Ignore caption fetch error
  }

  return { title, thumbnailUrl, durationSec, segments };
}

async function resolveSocialStream(params: {
  parsedUrl: URL;
  socialExtractorUrl: string;
  socialExtractorKey: string;
  rapidApiKey: string;
}): Promise<{
  mp4Url: string;
  title: string | null;
  duration: number;
  thumbnailUrl?: string | null;
  extractorUsed: string;
} | null> {
  const fullUrl = params.parsedUrl.toString();
  const host = params.parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
  const path = params.parsedUrl.pathname;

  if (/\.(mp4|mov|webm|m4v)$/i.test(path)) {
    const name = path.split("/").pop() || "stream.mp4";
    return {
      mp4Url: fullUrl,
      title: name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
      duration: 60,
      extractorUsed: "Direct HTTP Stream",
    };
  }

  // 1. Cobalt-compatible Social Extractor API
  if (params.socialExtractorUrl) {
    const safeBridge = validateSafePublicUrl(params.socialExtractorUrl);
    if (safeBridge) {
      try {
        const headers: Record<string, string> = {
          Accept: "application/json",
          "Content-Type": "application/json",
        };
        if (params.socialExtractorKey) {
          headers.Authorization =
            params.socialExtractorKey.startsWith("Api-Key ") ||
            params.socialExtractorKey.startsWith("Bearer ")
              ? params.socialExtractorKey
              : `Api-Key ${params.socialExtractorKey}`;
        }
        const cbRes = await fetch(safeBridge.toString(), {
          method: "POST",
          headers,
          body: JSON.stringify({
            url: fullUrl,
            videoQuality: "1080",
            filenameStyle: "basic",
          }),
        });
        if (cbRes.ok) {
          const cb = await cbRes.json();
          const streamUrl = cb.url || cb?.picker?.[0]?.url;
          if (streamUrl && validateSafePublicUrl(String(streamUrl))) {
            return {
              mp4Url: String(streamUrl),
              title: cb.filename
                ? String(cb.filename).replace(/\.[^.]+$/, "")
                : null,
              duration: 60,
              extractorUsed: "Social Extractor Bridge (1080p)",
            };
          }
        }
      } catch {
        // Next
      }
    }
  }

  // 2. RapidAPI All-In-One Social Media Downloader
  if (params.rapidApiKey) {
    try {
      const rpRes = await fetch(
        "https://auto-download-all-in-one.p.rapidapi.com/v1/social/autolink",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-rapidapi-key": params.rapidApiKey,
            "x-rapidapi-host": "auto-download-all-in-one.p.rapidapi.com",
          },
          body: JSON.stringify({ url: fullUrl }),
        }
      );
      if (rpRes.ok) {
        const rp = await rpRes.json();
        const medias = (rp.medias as Array<Record<string, unknown>>) || [];
        const mp4 =
          medias.find(
            (m) => m.extension === "mp4" && m.audioAvailable !== false
          ) ||
          medias.find((m) => m.extension === "mp4") ||
          medias[0];
        if (mp4?.url && validateSafePublicUrl(String(mp4.url))) {
          return {
            mp4Url: String(mp4.url),
            title: rp.title ? String(rp.title).slice(0, 90) : null,
            duration: Number(rp.duration) || 60,
            thumbnailUrl: rp.thumbnail ? String(rp.thumbnail) : null,
            extractorUsed: "RapidAPI Social Stream Resolver",
          };
        }
      }
    } catch {
      // Next
    }
  }

  // 3. Native X / Twitter Resolver (`api.vxtwitter.com`)
  if (
    host === "x.com" ||
    host.endsWith(".x.com") ||
    host.includes("twitter.com")
  ) {
    const m = path.match(/^\/([^/]+)\/status\/(\d+)/);
    if (m) {
      try {
        const vxRes = await fetch(
          `https://api.vxtwitter.com/${m[1]}/status/${m[2]}`
        );
        if (vxRes.ok) {
          const vx = await vxRes.json();
          const vidMedia = (
            (vx.media_extended as Array<Record<string, unknown>>) || []
          ).find((item) => item.type === "video" || item.type === "gif");
          if (vidMedia?.url && validateSafePublicUrl(String(vidMedia.url))) {
            return {
              mp4Url: String(vidMedia.url),
              title: vx.text
                ? String(vx.text).slice(0, 72)
                : `X Post by @${vx.user_screen_name || m[1]}`,
              duration: Math.max(
                6,
                Number(
                  (Number(vidMedia.duration_millis || 30000) / 1000).toFixed(1)
                )
              ),
              thumbnailUrl: vidMedia.thumbnail_url
                ? String(vidMedia.thumbnail_url)
                : null,
              extractorUsed: "Native X / Twitter Stream Resolver",
            };
          }
        }
      } catch {
        // Next
      }
    }
  }

  // 4. Native Reddit Video Resolver
  if (host.includes("reddit.com")) {
    try {
      const rdRes = await fetch(
        `https://www.reddit.com${path.replace(/\/+$/, "")}.json`,
        { headers: { "User-Agent": "ClipForgeStudio/2.4" } }
      );
      if (rdRes.ok) {
        const rd = await rdRes.json();
        const post = rd?.[0]?.data?.children?.[0]?.data;
        const rv =
          post?.secure_media?.reddit_video ||
          post?.preview?.reddit_video_preview;
        if (rv?.fallback_url && validateSafePublicUrl(String(rv.fallback_url))) {
          return {
            mp4Url: String(rv.fallback_url),
            title: post.title ? String(post.title).slice(0, 80) : "Reddit Clip",
            duration: Number(rv.duration) || 30,
            extractorUsed: "Native Reddit Stream Resolver",
          };
        }
      }
    } catch {
      // Next
    }
  }

  // 5. Native TikTok Stream Resolver
  if (host.includes("tiktok.com")) {
    try {
      const tkRes = await fetch(
        `https://www.tikwm.com/api/?url=${encodeURIComponent(fullUrl)}&hd=1`
      );
      if (tkRes.ok) {
        const tk = await tkRes.json();
        const playUrl = tk?.data?.hdplay || tk?.data?.play;
        if (playUrl && validateSafePublicUrl(String(playUrl))) {
          return {
            mp4Url: String(playUrl),
            title: tk?.data?.title
              ? String(tk.data.title).slice(0, 80)
              : "TikTok Video",
            duration: Number(tk?.data?.duration) || 30,
            thumbnailUrl: tk?.data?.cover ? String(tk.data.cover) : null,
            extractorUsed: "Native TikTok HD Resolver",
          };
        }
      }
    } catch {
      // Next
    }
  }

  // 6. OpenGraph `og:video` Resolver (Loom, Vimeo, Public Reels)
  try {
    const pageRes = await fetch(fullUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ClipForgeBot/2.4; +https://clipforge.studio)",
      },
    });
    if (pageRes.ok) {
      const html = await pageRes.text();
      const ogVid =
        html.match(
          /<meta[^>]+property=["']og:video(?::secure_url|:url)?["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+name=["']twitter:player:stream["'][^>]+content=["']([^"']+)["']/i
        )?.[1];
      const ogTitle = html.match(
        /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
      )?.[1];
      if (
        ogVid &&
        /\.(mp4|webm|mov|m4v)(\?|$)/i.test(ogVid) &&
        validateSafePublicUrl(ogVid)
      ) {
        return {
          mp4Url: decodeEntities(ogVid),
          title: ogTitle ? decodeEntities(ogTitle).slice(0, 80) : null,
          duration: 45,
          extractorUsed: "OpenGraph Video Stream Resolver",
        };
      }
    }
  } catch {
    // End of cascade
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const safeParsed = validateSafePublicUrl(String(body.url || ""));
    if (!safeParsed) {
      return NextResponse.json(
        { detail: "Enter a valid public https:// social media or video URL." },
        { status: 400 }
      );
    }

    const platform = detectPlatformName(
      safeParsed.hostname,
      safeParsed.pathname
    );
    const ytId = extractYouTubeId(safeParsed);
    const socialExtractorUrl = String(
      body.socialExtractorUrl || process.env.SOCIAL_EXTRACTOR_URL || ""
    ).trim();
    const socialExtractorKey = String(
      body.socialExtractorKey || process.env.SOCIAL_EXTRACTOR_KEY || ""
    ).trim();
    const rapidApiKey = String(
      body.rapidApiKey || process.env.RAPIDAPI_KEY || ""
    ).trim();

    const ytPromise = ytId
      ? fetchYouTubeData(ytId, safeParsed.toString())
      : Promise.resolve(null);

    const streamResolved = await resolveSocialStream({
      parsedUrl: safeParsed,
      socialExtractorUrl,
      socialExtractorKey,
      rapidApiKey,
    });
    const ytData = await ytPromise;

    const vidId = `soc_${crypto.randomBytes(5).toString("hex")}`;
    const proxiedStreamUrl = streamResolved?.mp4Url
      ? `/api/videos/proxy-stream?url=${encodeURIComponent(
          streamResolved.mp4Url
        )}`
      : "/showcase/podcast-wide.mp4";

    return NextResponse.json({
      id: vidId,
      filename: `${vidId}.mp4`,
      title:
        streamResolved?.title ||
        ytData?.title ||
        `${platform} Video (${safeParsed.hostname.replace(/^www\./, "")})`,
      platform,
      source_url: safeParsed.toString(),
      duration: streamResolved?.duration || ytData?.durationSec || 66.0,
      width: 1080,
      height: 1920,
      fps: 30,
      video_url: proxiedStreamUrl,
      thumbnail_url: streamResolved?.thumbnailUrl || ytData?.thumbnailUrl || "",
      storage_provider: streamResolved
        ? streamResolved.extractorUsed
        : `${platform} Metadata + Transcript`,
      asr_provider:
        ytData && ytData.segments.length > 0
          ? "YouTube TimedText Captions"
          : streamResolved?.mp4Url
          ? "Ready for Audio ASR"
          : "Connect Social Extractor Bridge for raw MP4",
      is_sample: !streamResolved?.mp4Url,
      segments: ytData?.segments || [],
      created_at: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        detail: err instanceof Error ? err.message : "Social URL ingest failed",
      },
      { status: 500 }
    );
  }
}
