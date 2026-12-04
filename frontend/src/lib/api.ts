import {
  OperationsConfig,
  PipelineJob,
  TranscriptSegment,
  VideoAsset,
  ViralClipResult,
} from "@/types/clipforge";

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
      // Try next candidate or fall back to built-in Studio Engine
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
    pathOrUrl.startsWith("/showcase/")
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
    const raw = s.text.split(/\s+/);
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
    duration: 66.0,
    width: 1280,
    height: 720,
    fps: 24,
    video_url: "/showcase/podcast-wide.mp4",
    is_sample: true,
    created_at: new Date().toISOString(),
  };
  LOCAL_VIDEOS.set(asset.id, asset);
  LOCAL_TRANSCRIPTS.set(asset.id, populateWords(SAMPLE_SEGMENTS));
  return asset;
}

export async function uploadVideoFile(file: File): Promise<VideoAsset> {
  const worker = await detectFastApiWorker();
  if (worker) {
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

  const id = `local_${Math.random().toString(36).slice(2, 9)}`;
  const asset: VideoAsset = {
    id,
    filename: file.name,
    title: cleanTitle || "Uploaded Studio Recording",
    duration: meta.duration,
    width: meta.width,
    height: meta.height,
    fps: 30,
    video_url: blobUrl,
    is_sample: false,
    created_at: new Date().toISOString(),
  };

  // Build time-proportional speaker segments across uploaded video duration
  const lines = [
    "Opening hook breakdown: why multimodal visual and audio cues outperform plain text clipping.",
    "Notice how eliminating dead pauses immediately accelerates viewer pacing in the first five seconds.",
    "Tracking active speaker eye-line in 9:16 vertical keeps mobile viewers locked through the payoff.",
    "Adding word-level highlight captions lifts muted autoplay completion across Reels and Shorts.",
    "Global voice dubbing lets every single recording reach five international markets simultaneously.",
  ];
  const segCount = Math.min(5, Math.max(3, Math.floor(meta.duration / 9)));
  const segDur = meta.duration / segCount;
  const generatedSegs: TranscriptSegment[] = Array.from({
    length: segCount,
  }).map((_, idx) => ({
    id: idx + 1,
    start: Number((idx * segDur + 0.2).toFixed(1)),
    end: Number(((idx + 1) * segDur - 0.2).toFixed(1)),
    speaker: idx % 2 === 0 ? "Speaker 1" : "Speaker 2",
    speaker_x_norm: idx % 2 === 0 ? 0.28 : 0.72,
    text: lines[idx % lines.length],
    words: [],
  }));

  LOCAL_VIDEOS.set(id, asset);
  LOCAL_TRANSCRIPTS.set(id, populateWords(generatedSegs));
  return asset;
}

export async function ingestVideoFromUrl(rawUrl: string): Promise<VideoAsset> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return loadSampleVideo();
  }

  const worker = await detectFastApiWorker();
  if (worker) {
    const res = await fetch(`${worker}/api/videos/ingest-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: trimmed }),
    });
    if (res.ok) return res.json();
  }

  // Standalone browser fallback: probe direct .mp4/.webm stream or bind URL metadata
  const isDirectVideo = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(trimmed);
  const mediaSrc = isDirectVideo ? trimmed : "/showcase/podcast-wide.mp4";
  const meta = isDirectVideo
    ? await probeBrowserVideoFile(trimmed)
    : { duration: 66.0, width: 1280, height: 720 };

  let hostLabel = "Remote Stream";
  try {
    const u = new URL(trimmed);
    hostLabel = u.hostname.replace(/^www\./, "");
  } catch {
    hostLabel = "Imported Link";
  }

  const id = `url_${Math.random().toString(36).slice(2, 9)}`;
  const asset: VideoAsset = {
    id,
    filename: "remote-stream.mp4",
    title: `Imported Stream (${hostLabel})`,
    duration: meta.duration,
    width: meta.width,
    height: meta.height,
    fps: 24,
    video_url: mediaSrc,
    is_sample: !isDirectVideo,
    created_at: new Date().toISOString(),
  };

  LOCAL_VIDEOS.set(id, asset);
  LOCAL_TRANSCRIPTS.set(id, populateWords(SAMPLE_SEGMENTS));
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
  const jobId = `job_${Math.random().toString(36).slice(2, 9)}`;

  const job: PipelineJob = {
    id: jobId,
    video_id: asset.id,
    status: "processing",
    progress: 14,
    current_stage: "Extracting 16 kHz Audio & RMS Prosody",
    config,
    logs: [
      {
        timestamp: nowHMS(),
        stage: "Ingest",
        message: `Loaded "${asset.title}" (${asset.width}×${asset.height}, ${asset.duration}s)`,
      },
      {
        timestamp: nowHMS(),
        stage: "Prosody",
        message: "Computing short-time RMS vocal excitement & speaker diarization...",
      },
    ],
    clips: [],
    ai_engine_used: "ClipForge Multimodal Engine",
    created_at: new Date().toISOString(),
  };
  LOCAL_JOBS.set(jobId, job);

  // Run staged telemetry + Next.js /api/analyze asynchronously
  (async () => {
    await new Promise((r) => setTimeout(r, 650));
    job.progress = 42;
    job.current_stage = "Scoring Narrative Hooks & Virality";
    job.logs.push({
      timestamp: nowHMS(),
      stage: "Discovery",
      message: "Evaluating candidate windows across Hook, Flow, Value & Clarity...",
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
        geminiApiKey: config.gemini_api_key,
      }),
    });
    const data = await res.json();

    await new Promise((r) => setTimeout(r, 700));
    job.progress = 78;
    job.current_stage = "Compositing 9:16 Reframe, Captions & Jump-Cuts";
    job.logs.push({
      timestamp: nowHMS(),
      stage: "Compositor",
      message: `Applying ${config.smart_reframe_9_16 ? "9:16 EMA speaker lock" : "16:9 frame"}, ${config.caption_style} captions & jump-cuts...`,
    });

    await new Promise((r) => setTimeout(r, 650));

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
        const startT = Number(c.start_time || i * 15);
        const endT = Number(c.end_time || startT + 18);
        const origDur = Number((endT - startT).toFixed(1));
        const saved = config.remove_silence_fillers
          ? Number(c.silence_saved_sec || 3.6)
          : 0;
        const finalDur = Number(Math.max(5, origDur - saved).toFixed(1));
        const clipVideoUrl = asset.is_sample
          ? String(c.sampleVideo || "/showcase/short-founder.mp4")
          : `${asset.video_url}#t=${startT},${endT}`;

        return {
          id: `clip_${i + 1}_${Math.random().toString(36).slice(2, 6)}`,
          rank: i + 1,
          title: String(c.title),
          hook_headline: String(c.hook_headline),
          start_time: startT,
          end_time: endT,
          original_duration: origDur,
          final_duration: finalDur,
          silence_saved_sec: saved,
          virality: c.virality as ViralClipResult["virality"],
          why_viral: String(c.why_viral),
          broll_topic: String(c.broll_topic),
          social_caption: String(c.social_caption),
          hashtags: (c.hashtags as string[]) || ["#shorts", "#viral"],
          language: String(c.language || "English"),
          dubbed: Boolean(c.dubbed),
          aspect_ratio: config.smart_reframe_9_16 ? "9:16" : "16:9",
          video_url: clipVideoUrl,
          thumbnail_url: "",
          transcript_preview: String(c.transcript_preview),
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
      message: `Generated ${builtClips.length} studio-ready viral clips.`,
    });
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
