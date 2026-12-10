export type SocialPlatformId =
  | "youtube"
  | "instagram"
  | "tiktok"
  | "x_twitter"
  | "reddit"
  | "linkedin"
  | "facebook"
  | "twitch"
  | "vimeo"
  | "loom"
  | "direct_media"
  | "web_stream";

export interface DetectedSocialPlatform {
  id: SocialPlatformId;
  label: string;
  shortBadge: string;
  supportsTranscript: boolean;
}

const PLATFORM_RULES: Array<{
  id: SocialPlatformId;
  label: string;
  shortBadge: string;
  supportsTranscript: boolean;
  match: (host: string, path: string) => boolean;
}> = [
  {
    id: "youtube",
    label: "YouTube / Shorts",
    shortBadge: "YouTube",
    supportsTranscript: true,
    match: (h) => h.includes("youtube.com") || h === "youtu.be",
  },
  {
    id: "instagram",
    label: "Instagram Reel",
    shortBadge: "Instagram",
    supportsTranscript: true,
    match: (h) => h.includes("instagram.com") || h === "instagr.am",
  },
  {
    id: "tiktok",
    label: "TikTok Video",
    shortBadge: "TikTok",
    supportsTranscript: true,
    match: (h) => h.includes("tiktok.com"),
  },
  {
    id: "x_twitter",
    label: "X / Twitter Video",
    shortBadge: "X · Video",
    supportsTranscript: true,
    match: (h) =>
      h === "x.com" ||
      h.endsWith(".x.com") ||
      h.includes("twitter.com") ||
      h === "t.co",
  },
  {
    id: "reddit",
    label: "Reddit Video",
    shortBadge: "Reddit",
    supportsTranscript: true,
    match: (h) => h.includes("reddit.com") || h === "redd.it" || h === "v.redd.it",
  },
  {
    id: "linkedin",
    label: "LinkedIn Post",
    shortBadge: "LinkedIn",
    supportsTranscript: true,
    match: (h) => h.includes("linkedin.com") || h === "lnkd.in",
  },
  {
    id: "facebook",
    label: "Facebook Watch / Reel",
    shortBadge: "Facebook",
    supportsTranscript: true,
    match: (h) => h.includes("facebook.com") || h === "fb.watch",
  },
  {
    id: "twitch",
    label: "Twitch Clip / VOD",
    shortBadge: "Twitch",
    supportsTranscript: true,
    match: (h) => h.includes("twitch.tv"),
  },
  {
    id: "loom",
    label: "Loom Recording",
    shortBadge: "Loom",
    supportsTranscript: true,
    match: (h) => h.includes("loom.com"),
  },
  {
    id: "vimeo",
    label: "Vimeo Stream",
    shortBadge: "Vimeo",
    supportsTranscript: true,
    match: (h) => h.includes("vimeo.com"),
  },
  {
    id: "direct_media",
    label: "Direct MP4 / S3 Stream",
    shortBadge: "MP4 / S3",
    supportsTranscript: true,
    match: (_h, p) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(p),
  },
];

export function detectSocialPlatform(
  rawUrl: string
): DetectedSocialPlatform | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.toLowerCase();

    for (const rule of PLATFORM_RULES) {
      if (rule.match(host, path)) {
        return {
          id: rule.id,
          label: rule.label,
          shortBadge: rule.shortBadge,
          supportsTranscript: rule.supportsTranscript,
        };
      }
    }

    if (host.includes(".")) {
      return {
        id: "web_stream",
        label: `Web Video (${host})`,
        shortBadge: host.split(".")[0].toUpperCase(),
        supportsTranscript: true,
      };
    }
    return null;
  } catch {
    return null;
  }
}
