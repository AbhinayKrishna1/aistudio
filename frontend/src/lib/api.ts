import {
  OperationsConfig,
  PipelineJob,
  TranscriptSegment,
  VideoAsset,
  ViralClipResult,
} from "@/types/clipforge";
import { extractBrowserAudioWav } from "./audioExtract";
import {
  buildS3OverridesPayload,
  loadCloudConfig,
  presignAndUploadToS3,
} from "./cloudConfig";

const DEFAULT_WORKER_URL = "http://localhost:8090";
const LOCAL_VIDEOS = new Map<string, VideoAsset>();
const LOCAL_TRANSCRIPTS = new Map<string, TranscriptSegment[]>();
const LOCAL_JOBS = new Map<string, PipelineJob>();
let cachedWorkerUrl: string | null = null;
let workerCheckedAt = 0;

const DEFAULT_WORKER_PORTS = ["http://localhost:8090", "http://localhost:8000"];

export async function detectFastApiWorker(
  customUrl?: string
): Promise<string | null> {
  const now = Date.now();
  if (!customUrl && now - workerCheckedAt < 8000) {
    return cachedWorkerUrl;
  }

  const isBrowserRemoteHost =
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1";

  const candidates = customUrl
    ? [customUrl.replace(/\/$/, "")]
    : process.env.NEXT_PUBLIC_API_BASE_URL
    ? [process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "")]
    : isBrowserRemoteHost
    ? [window.location.origin]
    : DEFAULT_WORKER_PORTS;

  for (const candidate of candidates) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 650);
      const res = await fetch(`${candidate}/api/health`, {
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data?.service === "ClipForge AI Video Engine") {
          cachedWorkerUrl = candidate;
          workerCheckedAt = now;
          return candidate;
        }
      }
    } catch {
      // Fall back to Edge / Browser S3 + LLM Studio Pipeline
    }
  }
  cachedWorkerUrl = null;
  workerCheckedAt = now;
  return null;
}

export function resolveMediaUrl(pathOrUrl: string): string {
  if (
    pathOrUrl.startsWith("http://") ||
    pathOrUrl.startsWith("https://") ||
    pathOrUrl.startsWith("blob:") ||
    pathOrUrl.startsWith("/showcase/") ||
    pathOrUrl.startsWith("/api/")
  ) {
    return pathOrUrl;
  }
  const base = cachedWorkerUrl || DEFAULT_WORKER_URL;
  return `${base}${pathOrUrl}`;
}

const SAMPLE_SEGMENTS: TranscriptSegment[] = [
  {
    id: 1,
    start: 0.4,
    end: 7.2,
    speaker: "Alex (Host)",
    speaker_x_norm: 0.22,
    text: "Welcome back to Founders Uncut. Today Maya is sharing how her team scaled creator video AI to two million clips.",
    words: [],
  },
  {
    id: 2,
    start: 8.1,
    end: 16.8,
    speaker: "Maya (Founder)",
    speaker_x_norm: 0.78,
    text: "Here is the brutal truth: ninety percent of AI video tools fail because they only read text transcripts and ignore visual energy.",
    words: [],
  },
  {
    id: 3,
    start: 17.6,
    end: 25.4,
    speaker: "Maya (Founder)",
    speaker_x_norm: 0.78,
    text: "When someone laughs, gestures, or reveals a live retention chart, pure text clippers miss the magic moment completely.",
    words: [],
  },
  {
    id: 4,
    start: 26.2,
    end: 33.0,
    speaker: "Alex (Host)",
    speaker_x_norm: 0.22,
    text: "So what actually makes a thirty-second vertical short break out on Reels, TikTok, and YouTube Shorts right now?",
    words: [],
  },
  {
    id: 5,
    start: 33.9,
    end: 44.5,
    speaker: "Maya (Founder)",
    speaker_x_norm: 0.78,
    text: "It comes down to the three-second scroll-stop rule: open with a bold visual hook, cut every dead pause, and lock onto the speaker's eyes.",
    words: [],
  },
  {
    id: 6,
    start: 45.2,
    end: 55.8,
    speaker: "Maya (Founder)",
    speaker_x_norm: 0.78,
    text: "Once we added animated word highlights and smart B-roll cutaways, viewer retention jumped from 38% to 74% in one week!",
    words: [],
  },
  {
    id: 7,
    start: 56.5,
    end: 66.0,
    speaker: "Maya (Founder)",
    speaker_x_norm: 0.78,
    text: "And stem-separated AI voice dubbing turns one English podcast into five global channels overnight with zero extra filming.",
    words: [],
  },
];

function populateWords(segs: TranscriptSegment[]): TranscriptSegment[] {
  return segs.map((s) => {
    if (Array.isArray(s.words) && s.words.length > 0) return s;
    const raw = s.text.split(/\s+/).filter(Boolean);
    const dur = Math.max(0.5, s.end - s.start);
    const step = dur / Math.max(1, raw.length);
    return {
      ...s,
      words: raw.map((w, i) => ({
        word: w,
        start: Number((s.start + i * step).toFixed(2)),
        end: Number((s.start + (i + 0.92) * step).toFixed(2)),
        speaker: s.speaker,
        is_filler: ["um", "uh", "erm"].includes(
          w.replace(/[.,!?]/g, "").toLowerCase()
        ),
      })),
    };
  });
}

function probeBrowserVideoFile(
  blobUrl: string
): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = blobUrl;
    v.onloadedmetadata = () => {
      resolve({
        duration: Number((v.duration || 45).toFixed(1)),
        width: v.videoWidth || 1920,
        height: v.videoHeight || 1080,
      });
    };
    v.onerror = () => {
      resolve({ duration: 45, width: 1920, height: 1080 });
    };
  });
}

export async function loadSampleVideo(): Promise<VideoAsset> {
  const worker = await detectFastApiWorker();
  if (worker) {
    const res = await fetch(`${worker}/api/videos/sample`, { method: "POST" });
    if (res.ok) return res.json();
  }

  const asset: VideoAsset = {
    id: "sample_founders_ep42",
    filename: "podcast-wide.mp4",
    title: "Founders Uncut Ep. 42 — Scaling Creator Video AI",
    platform: "Studio Sample",
    duration: 66.0,
    width: 1280,
    height: 720,
    fps: 24,
    video_url: "/showcase/podcast-wide.mp4",
    storage_provider: "cloudflare_assets",
    asr_provider: "Studio Curated Diarization",
    is_sample: true,
    created_at: new Date().toISOString(),
  };
  LOCAL_VIDEOS.set(asset.id, asset);
  LOCAL_TRANSCRIPTS.set(asset.id, populateWords(SAMPLE_SEGMENTS));
  return asset;
}

async function runBrowserAudioAsr(
  sourceBlob: Blob,
  fallbackDuration: number,
  onStatus?: (msg: string) => void
): Promise<{ segments: TranscriptSegment[]; provider: string }> {
  onStatus?.("Extracting audio stem & running speech-to-text ASR...");
  const cloudCfg = loadCloudConfig();
  const extractedAudio = await extractBrowserAudioWav(sourceBlob);

  if (extractedAudio) {
    try {
      const tf = new FormData();
      tf.append("audio", extractedAudio.wavBlob, "source_audio.wav");
      if (cloudCfg.geminiApiKey) tf.append("geminiApiKey", cloudCfg.geminiApiKey);
      if (cloudCfg.deepgramApiKey)
        tf.append("deepgramApiKey", cloudCfg.deepgramApiKey);
      if (cloudCfg.groqApiKey) tf.append("groqApiKey", cloudCfg.groqApiKey);
      if (cloudCfg.llmBaseUrl) tf.append("llmBaseUrl", cloudCfg.llmBaseUrl);
      if (cloudCfg.llmApiKey) tf.append("llmApiKey", cloudCfg.llmApiKey);

      const trRes = await fetch("/api/transcribe", {
        method: "POST",
        body: tf,
      });
      if (trRes.ok) {
        const trData = await trRes.json();
        if (Array.isArray(trData.segments) && trData.segments.length > 0) {
          return {
            segments: populateWords(trData.segments),
            provider: String(trData.provider || "Cloud ASR"),
          };
        }
      }
    } catch (err) {
      console.warn("[ClipForge ASR] Falling back to acoustic VAD windows:", err);
    }
  }

  const windows =
    extractedAudio && extractedAudio.speechWindows.length > 0
      ? extractedAudio.speechWindows
      : Array.from({
          length: Math.max(2, Math.floor(fallbackDuration / 10)),
        }).map(
          (_, idx) =>
            [
              Number((idx * 10 + 0.3).toFixed(1)),
              Number(Math.min(fallbackDuration, (idx + 1) * 10 - 0.3).toFixed(1)),
            ] as [number, number]
        );

  return {
    provider: "Browser Acoustic VAD",
    segments: populateWords(
      windows.slice(0, 24).map(([s, e], idx) => ({
        id: idx + 1,
        start: s,
        end: e,
        speaker: `Speaker ${(idx % 2) + 1}`,
        speaker_x_norm: idx % 2 === 0 ? 0.28 : 0.72,
        text: `Detected speech segment #${idx + 1} (${s.toFixed(1)}s – ${e.toFixed(
          1
        )}s). Add Gemini, Deepgram, or Groq key in S3 & LLM settings for verbatim word transcription.`,
        words: [],
      }))
    ),
  };
}

export async function uploadVideoFile(
  file: File,
  onStatus?: (msg: string) => void
): Promise<VideoAsset> {
  const worker = await detectFastApiWorker();
  if (worker) {
    onStatus?.("Uploading media to GPU FFmpeg worker...");
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${worker}/api/videos/upload`, {
      method: "POST",
      body: formData,
    });
    if (res.ok) return res.json();
  }

  const blobUrl = URL.createObjectURL(file);
  const meta = await probeBrowserVideoFile(blobUrl);
  const cleanTitle = file.name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  onStatus?.("Checking S3 / R2 presigned object storage...");
  const s3Upload = await presignAndUploadToS3(
    file,
    file.name,
    file.type || "video/mp4",
    "uploads"
  );

  const asrRes = await runBrowserAudioAsr(file, meta.duration, onStatus);

  const id = `vid_${Math.random().toString(36).slice(2, 9)}`;
  const asset: VideoAsset = {
    id,
    filename: file.name,
    title: cleanTitle || "Uploaded Studio Recording",
    platform: "Local File",
    duration: meta.duration,
    width: meta.width,
    height: meta.height,
    fps: 30,
    video_url: blobUrl,
    s3_url: s3Upload.deliveryUrl,
    s3_key: s3Upload.uploaded ? s3Upload.storageKey : null,
    storage_provider: s3Upload.uploaded
      ? `S3 (${s3Upload.bucket})`
      : "Browser Memory",
    asr_provider: asrRes.provider,
    is_sample: false,
    created_at: new Date().toISOString(),
  };

  LOCAL_VIDEOS.set(id, asset);
  LOCAL_TRANSCRIPTS.set(id, asrRes.segments);
  return asset;
}

/**
 * 4-Layer Social Media & Stream URL Ingestor:
 * Supports YouTube, Instagram Reels, TikTok, X/Twitter, Reddit, LinkedIn,
 * Facebook, Twitch, Loom, Vimeo, and direct MP4/S3 URLs.
 */
export async function ingestVideoFromUrl(
  rawUrl: string,
  onStatus?: (msg: string) => void
): Promise<VideoAsset> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return loadSampleVideo();
  }

  const worker = await detectFastApiWorker();
  if (worker) {
    onStatus?.("Resolving social link via Python yt-dlp worker...");
    const res = await fetch(`${worker}/api/videos/ingest-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: trimmed }),
    });
    if (res.ok) return res.json();
  }

  // Edge / Next.js 4-Layer Social Media Ingestor (`/api/videos/ingest-url`)
  const cloudCfg = loadCloudConfig();
  onStatus?.("Resolving social media stream & metadata...");
  const edgeRes = await fetch("/api/videos/ingest-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: trimmed,
      s3Overrides: buildS3OverridesPayload(cloudCfg),
      socialExtractorUrl: cloudCfg.socialExtractorUrl.trim(),
      socialExtractorKey: cloudCfg.socialExtractorKey.trim(),
      rapidApiKey: cloudCfg.rapidApiKey.trim(),
    }),
  });

  if (!edgeRes.ok) {
    const err = await edgeRes.json().catch(() => ({}));
    throw new Error(err.detail || "Could not resolve social video URL");
  }

  const data = await edgeRes.json();
  let finalVideoUrl = String(data.video_url || "/showcase/podcast-wide.mp4");
  let finalDuration = Number(data.duration) || 60;
  let finalSegments: TranscriptSegment[] = Array.isArray(data.segments)
    ? populateWords(data.segments)
    : [];
  let asrProvider = String(data.asr_provider || "Transcript Ready");

  // If a real proxied MP4 stream was resolved (TikTok, X, Reddit, IG Reel, Loom, Cobalt/RapidAPI),
  // buffer into a fast local Blob URL for zero-CORS <canvas> rendering and run real Audio ASR if needed!
  if (finalVideoUrl.startsWith("/api/videos/proxy-stream")) {
    try {
      onStatus?.(`Buffering ${data.platform || "social"} video stream...`);
      const streamResp = await fetch(finalVideoUrl);
      if (streamResp.ok) {
        const mediaBlob = await streamResp.blob();
        if (mediaBlob.size > 1024) {
          const localBlobUrl = URL.createObjectURL(mediaBlob);
          const probed = await probeBrowserVideoFile(localBlobUrl);
          finalVideoUrl = localBlobUrl;
          if (probed.duration > 1) finalDuration = probed.duration;

          if (finalSegments.length === 0) {
            const asrOut = await runBrowserAudioAsr(
              mediaBlob,
              finalDuration,
              onStatus
            );
            finalSegments = asrOut.segments;
            asrProvider = asrOut.provider;
          }
        }
      }
    } catch (err) {
      console.warn("[ClipForge Social Stream] Using direct proxy stream:", err);
    }
  }

  if (finalSegments.length === 0) {
    finalSegments = populateWords(SAMPLE_SEGMENTS);
  }

  const asset: VideoAsset = {
    id: String(data.id || `soc_${Math.random().toString(36).slice(2, 8)}`),
    filename: String(data.filename || "social-video.mp4"),
    title: String(data.title || "Imported Social Video"),
    platform: String(data.platform || "Social Link"),
    source_url: String(data.source_url || trimmed),
    thumbnail_url: String(data.thumbnail_url || ""),
    duration: finalDuration,
    width: Number(data.width) || 1080,
    height: Number(data.height) || 1920,
    fps: Number(data.fps) || 30,
    video_url: finalVideoUrl,
    s3_url: data.s3_url || null,
    s3_key: data.s3_key || null,
    storage_provider: String(data.storage_provider || "Edge Social Resolver"),
    asr_provider: asrProvider,
    is_sample: Boolean(data.is_sample),
    created_at: String(data.created_at || new Date().toISOString()),
  };

  LOCAL_VIDEOS.set(asset.id, asset);
  LOCAL_TRANSCRIPTS.set(asset.id, finalSegments);
  return asset;
}

export async function fetchTranscript(
  videoId: string
): Promise<TranscriptSegment[]> {
  if (LOCAL_TRANSCRIPTS.has(videoId)) {
    return LOCAL_TRANSCRIPTS.get(videoId)!;
  }
  const worker = await detectFastApiWorker();
  if (worker) {
    const res = await fetch(`${worker}/api/videos/${videoId}/transcript`);
    if (res.ok) return res.json();
  }
  return populateWords(SAMPLE_SEGMENTS);
}

function nowHMS(): string {
  return new Date().toTimeString().slice(0, 8);
}

export async function startPipelineJob(
  videoId: string,
  config: OperationsConfig
): Promise<PipelineJob> {
  const worker = await detectFastApiWorker();
  if (worker && !LOCAL_VIDEOS.has(videoId)) {
    const res = await fetch(`${worker}/api/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: videoId, config }),
    });
    if (res.ok) return res.json();
  }

  const asset = LOCAL_VIDEOS.get(videoId) || (await loadSampleVideo());
  const segments =
    LOCAL_TRANSCRIPTS.get(asset.id) || populateWords(SAMPLE_SEGMENTS);
  const cloudCfg = loadCloudConfig();
  const jobId = `job_${Math.random().toString(36).slice(2, 9)}`;

  const job: PipelineJob = {
    id: jobId,
    video_id: asset.id,
    status: "processing",
    progress: 16,
    current_stage: "Preparing Transcript & Acoustic Prosody",
    config,
    logs: [
      {
        timestamp: nowHMS(),
        stage: "Ingest",
        message: `Source "${asset.title}" [${
          asset.platform || "Studio"
        }] via ${asset.storage_provider || "Storage"} (${asset.duration}s)`,
      },
      {
        timestamp: nowHMS(),
        stage: "ASR",
        message: `Loaded ${segments.length} timestamped segments via ${
          asset.asr_provider || "ASR Engine"
        }.`,
      },
    ],
    clips: [],
    ai_engine_used: "ClipForge Multimodal Engine",
    created_at: new Date().toISOString(),
  };
  LOCAL_JOBS.set(jobId, job);

  (async () => {
    try {
      job.progress = 48;
      job.current_stage = "Running LLM Narrative & Viral Reels Discovery";
      job.logs.push({
        timestamp: nowHMS(),
        stage: "LLM Link",
        message: "Scoring transcript windows for Hook, Flow, Value & Clarity...",
      });

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: asset.title,
          duration: asset.duration,
          maxClips: config.max_clips,
          targetLanguage: config.target_language,
          dubbing: config.ai_dubbing_translate,
          segments,
          geminiApiKey: config.gemini_api_key || cloudCfg.geminiApiKey,
          llmBaseUrl: cloudCfg.llmBaseUrl,
          llmApiKey: cloudCfg.llmApiKey,
          llmModel: cloudCfg.llmModel,
        }),
      });
      const data = await res.json();

      job.progress = 82;
      job.current_stage = "Binding 9:16 Speaker Windows & Word Captions";

      const ops: string[] = ["Multimodal Discovery"];
      if (config.smart_reframe_9_16) ops.push("9:16 AI Reframe");
      if (config.remove_silence_fillers) ops.push("Jump-Cut Polish");
      if (config.animated_captions) ops.push(`Captions (${config.caption_style})`);
      if (config.ai_hooks_and_broll) ops.push("3s Hook + AI B-Roll");
      if (config.ai_dubbing_translate && config.target_language !== "en") {
        ops.push(`AI Voice Dub (${config.target_language.toUpperCase()})`);
      }

      const builtClips: ViralClipResult[] = (data.clips || []).map(
        (c: Record<string, unknown>, i: number) => {
          const startT = Number(c.start_time ?? i * 14);
          const endT = Number(c.end_time ?? Math.min(asset.duration, startT + 16));
          const origDur = Number(Math.max(4, endT - startT).toFixed(1));
          const saved = config.remove_silence_fillers
            ? Number(c.silence_saved_sec ?? (origDur * 0.14).toFixed(1))
            : 0;
          const finalDur = Number(Math.max(4, origDur - saved).toFixed(1));

          const clipVideoUrl = asset.is_sample
            ? String(c.sampleVideo || "/showcase/short-founder.mp4")
            : asset.video_url;

          return {
            id: `clip_${i + 1}_${Math.random().toString(36).slice(2, 6)}`,
            rank: i + 1,
            title: String(c.title || `Viral Reel #${i + 1}`),
            hook_headline: String(c.hook_headline || "KEY INSIGHT"),
            start_time: startT,
            end_time: endT,
            original_duration: origDur,
            final_duration: finalDur,
            silence_saved_sec: saved,
            virality: c.virality as ViralClipResult["virality"],
            why_viral: String(c.why_viral || ""),
            broll_topic: String(c.broll_topic || "Key Highlight"),
            social_caption: String(c.social_caption || ""),
            hashtags: (c.hashtags as string[]) || ["#shorts", "#reels", "#viral"],
            language: String(c.language || "English"),
            dubbed: Boolean(c.dubbed),
            aspect_ratio: config.smart_reframe_9_16 ? "9:16" : "16:9",
            video_url: clipVideoUrl,
            s3_render_url: asset.s3_url || null,
            thumbnail_url: asset.thumbnail_url || "",
            transcript_preview: String(c.transcript_preview || ""),
            operations_applied: ops,
          };
        }
      );

      job.ai_engine_used = data.ai_engine_used || "ClipForge Multimodal Engine";
      job.clips = builtClips;
      job.progress = 100;
      job.current_stage = "Completed";
      job.status = "completed";
      job.logs.push({
        timestamp: nowHMS(),
        stage: "Ready",
        message: `Extracted ${builtClips.length} viral Reels via ${job.ai_engine_used}.`,
      });
    } catch (err) {
      job.status = "failed";
      job.error = err instanceof Error ? err.message : "Pipeline failed";
    }
  })();

  return job;
}

export async function pollPipelineJob(jobId: string): Promise<PipelineJob> {
  if (LOCAL_JOBS.has(jobId)) {
    return { ...LOCAL_JOBS.get(jobId)! };
  }
  const worker = await detectFastApiWorker();
  if (worker) {
    const res = await fetch(`${worker}/api/jobs/${jobId}`);
    if (res.ok) return res.json();
  }
  throw new Error("Pipeline job not found");
}
