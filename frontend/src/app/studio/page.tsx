"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  Code2,
  Copy,
  CornerDownLeft,
  Download,
  Film,
  FolderPlus,
  LayoutGrid,
  Link2,
  Maximize2,
  Palette,
  Scissors,
  Search,
  Share2,
  Sliders,
  Type,
  Upload,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import ShortVideoStage from "@/components/ShortVideoStage";
import LiveCaptionRenderer from "@/components/LiveCaptionRenderer";
import StylesWallShowcase from "@/components/StylesWallShowcase";
import AiMagneticTimeline from "@/components/AiMagneticTimeline";
import {
  CAPTION_CATEGORIES,
  CAPTION_STYLES,
  CaptionCategory,
} from "@/lib/captionStyles";
import { COLOR_GRADE_LUTS, SHORT_VIDEO_STYLES } from "@/lib/videoStyles";
import {
  OperationsConfig,
  PipelineJob,
  TranscriptSegment,
  VideoAsset,
  ViralClipResult,
} from "@/types/clipforge";
import {
  fetchTranscript,
  ingestVideoFromUrl,
  loadSampleVideo,
  pollPipelineJob,
  resolveMediaUrl,
  startPipelineJob,
  uploadVideoFile,
} from "@/lib/api";
import { getStoredSession, WorkspaceSession } from "@/lib/auth";
import {
  downloadClipSrt,
  downloadPremiereXml,
  renderAndDownloadEditedVideo,
  StudioExportSpec,
} from "@/lib/exporters";
import {
  CloudIntegrationsConfig,
  DEFAULT_CLOUD_CONFIG,
  IntegrationHealthStatus,
  loadCloudConfig,
  saveCloudConfig,
  verifyCloudIntegrations,
} from "@/lib/cloudConfig";
import { detectSocialPlatform } from "@/lib/socialPlatforms";

type TopWorkspaceMode = "editor" | "create" | "styles" | "schedule" | "api";
type EditorToolDock = "captions" | "layouts" | "script" | "polish" | "clips";

const DEFAULT_CONFIG: OperationsConfig = {
  extract_viral_clips: true,
  smart_reframe_9_16: true,
  video_style: "full_speaker_9_16",
  color_lut: "raw",
  animated_captions: true,
  caption_style: "mozi_emerald",
  remove_silence_fillers: true,
  ai_hooks_and_broll: true,
  ai_dubbing_translate: false,
  target_language: "es",
  max_clips: 3,
  gemini_api_key: "",
};

const SEEDED_CLIPS: ViralClipResult[] = [
  {
    id: "seed_clip_1",
    rank: 1,
    title: "How Animated Captions Doubled Retention to 74%",
    hook_headline: "THE 3-SECOND RETENTION RULE",
    start_time: 45.2,
    end_time: 63.2,
    original_duration: 18.0,
    final_duration: 14.6,
    silence_saved_sec: 3.8,
    virality: {
      overall: 99,
      hook_strength: 99,
      standalone_clarity: 97,
      emotional_value: 98,
      pacing_retention: 99,
    },
    why_viral:
      "Concrete benchmark jump (38% → 74%) in the opening 3 seconds establishes immediate authority and high save-rate.",
    broll_topic: "Retention Lift 38% → 74%",
    social_caption:
      "38% → 74% viewer retention in 7 days by tightening dead air, active speaker framing, and word-level captions.",
    hashtags: ["#viralshorts", "#podcastclips", "#creatorgrowth", "#aivideo"],
    language: "English",
    dubbed: false,
    aspect_ratio: "9:16",
    video_url: "/showcase/short-founder.mp4",
    thumbnail_url: "",
    transcript_preview:
      "Once we um added animated word highlights and smart B-roll cutaways viewer retention uh jumped from 38% to 74% in one week!",
    operations_applied: [
      "9:16 Reframe",
      "Jump-Cut (-3.8s)",
      "Mozi Emerald",
    ],
  },
  {
    id: "seed_clip_2",
    rank: 2,
    title: "Why 90% of Text-Only Video Clippers Miss the Magic",
    hook_headline: "WHY 90% OF VIDEO AI FAILS",
    start_time: 8.1,
    end_time: 26.5,
    original_duration: 18.4,
    final_duration: 15.1,
    silence_saved_sec: 3.3,
    virality: {
      overall: 96,
      hook_strength: 97,
      standalone_clarity: 95,
      emotional_value: 96,
      pacing_retention: 96,
    },
    why_viral:
      "Contrarian opening claim paired with expressive studio delivery drives strong comment engagement.",
    broll_topic: "Multimodal Signal Analysis",
    social_caption:
      "Stop cutting videos like a text document. Visual reactions and vocal prosody are where viral moments live.",
    hashtags: ["#contentstrategy", "#videomarketing", "#reels", "#founders"],
    language: "English",
    dubbed: false,
    aspect_ratio: "9:16",
    video_url: "/showcase/short-creator.mp4",
    thumbnail_url: "",
    transcript_preview:
      "Ninety percent of AI video tools um fail because they only read flat text transcripts and ignore visual energy.",
    operations_applied: ["9:16 Reframe", "Jump-Cut (-3.3s)", "MrBeast Impact"],
  },
  {
    id: "seed_clip_3",
    rank: 3,
    title: "Authentic Studio Reactions Triple Share Velocity",
    hook_headline: "REACTIONS DRIVE 3X SHARES",
    start_time: 27.0,
    end_time: 44.0,
    original_duration: 17.0,
    final_duration: 14.4,
    silence_saved_sec: 2.6,
    virality: {
      overall: 94,
      hook_strength: 95,
      standalone_clarity: 94,
      emotional_value: 96,
      pacing_retention: 93,
    },
    why_viral:
      "Unscripted studio reaction peak sustains viewer completion above 85%.",
    broll_topic: "Share Velocity +310%",
    social_caption:
      "Unscripted studio moments outperform scripted hooks 3-to-1 across Reels and YouTube Shorts.",
    hashtags: ["#podcasting", "#youtubeshorts", "#creatorstudio", "#viral"],
    language: "English",
    dubbed: false,
    aspect_ratio: "9:16",
    video_url: "/showcase/short-keynote.mp4",
    thumbnail_url: "",
    transcript_preview:
      "When someone laughs gestures or uh reveals a live chart multimodal AI locks onto that exact emotional peak.",
    operations_applied: ["9:16 Reframe", "Emotion Peak Lock"],
  },
];

function StudioToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
        checked ? "bg-zinc-100" : "bg-zinc-800 border border-white/10"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-200 ${
          checked ? "translate-x-[18px] bg-zinc-950" : "translate-x-1 bg-zinc-400"
        }`}
      />
    </button>
  );
}

interface ScheduledPost {
  id: string;
  clipTitle: string;
  platform: "YouTube Shorts" | "Instagram Reels" | "TikTok" | "LinkedIn";
  slot: string;
  score: number;
  status: "Scheduled" | "Published";
}

function StudioInner() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<TopWorkspaceMode>("editor");
  const [toolDock, setToolDock] = useState<EditorToolDock>("captions");
  const [drawerCat, setDrawerCat] = useState<CaptionCategory>("All");
  const [drawerSearch, setDrawerSearch] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [copilotPrompt, setCopilotPrompt] = useState("");
  const [showExportModal, setShowExportModal] = useState(false);

  const [video, setVideo] = useState<VideoAsset | null>(null);
  const [transcript, setTranscript] = useState<TranscriptSegment[]>([]);
  const [config, setConfig] = useState<OperationsConfig>(DEFAULT_CONFIG);
  const [job, setJob] = useState<PipelineJob | null>(null);
  const [clips, setClips] = useState<ViralClipResult[]>(SEEDED_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>(
    SEEDED_CLIPS[0].id
  );

  const [captionStyleId, setCaptionStyleId] = useState("mozi_emerald");
  const [videoStyleId, setVideoStyleId] = useState("full_speaker_9_16");
  const [lutId, setLutId] = useState("raw");
  const [customAccentHex, setCustomAccentHex] = useState<string | null>(null);
  const [captionY, setCaptionY] = useState(76);
  const [watermarkText, setWatermarkText] = useState("@FoundersUncut");
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [autoZoomActive, setAutoZoomActive] = useState(true);
  const [eyeContactActive, setEyeContactActive] = useState(true);
  const [studioVoiceActive, setStudioVoiceActive] = useState(true);
  const [cutWordIndices, setCutWordIndices] = useState<
    Record<string, number[]>
  >({});

  const stageVideoRef = useRef<HTMLVideoElement | null>(null);
  const commandInputRef = useRef<HTMLInputElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(14.6);
  const [isDragOver, setIsDragOver] = useState(false);

  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([
    {
      id: "sp_1",
      clipTitle: "How Animated Captions Doubled Retention to 74%",
      platform: "YouTube Shorts",
      slot: "Today • 6:00 PM",
      score: 99,
      status: "Scheduled",
    },
    {
      id: "sp_2",
      clipTitle: "Why 90% of Text-Only Video Clippers Miss the Magic",
      platform: "Instagram Reels",
      slot: "Tomorrow • 11:30 AM",
      score: 96,
      status: "Scheduled",
    },
  ]);
  const [loadingSource, setLoadingSource] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [session, setSession] = useState<WorkspaceSession | null>(null);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatusText, setExportStatusText] = useState("");
  const [lastS3RenderUrl, setLastS3RenderUrl] = useState<string | null>(null);
  const [uploadStatusText, setUploadStatusText] = useState("");
  const [cloudCfg, setCloudCfg] =
    useState<CloudIntegrationsConfig>(DEFAULT_CLOUD_CONFIG);
  const [integrationHealth, setIntegrationHealth] =
    useState<IntegrationHealthStatus | null>(null);
  const [verifyingCloud, setVerifyingCloud] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const demoTriggeredRef = useRef(false);

  const activeClip =
    clips.find((c) => c.id === selectedClipId) || clips[0] || SEEDED_CLIPS[0];

  function notify(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }

  useEffect(() => {
    setSession(getStoredSession());
    setCloudCfg(loadCloudConfig());
  }, []);

  // Global Pro NLE Keyboard Shortcuts (Space, Cmd/Ctrl+K, Left/Right step, Escape)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMode("editor");
        setTimeout(() => commandInputRef.current?.focus(), 20);
        return;
      }
      if (e.key === "Escape") {
        setShowExportModal(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === "Space" && mode === "editor") {
        e.preventDefault();
        toggleStagePlay();
      } else if (e.key === "ArrowLeft" && mode === "editor") {
        e.preventDefault();
        const safeD = Math.max(1, videoDuration);
        seekStageVideo(Math.max(0, (currentTime - 2) / safeD));
      } else if (e.key === "ArrowRight" && mode === "editor") {
        e.preventDefault();
        const safeD = Math.max(1, videoDuration);
        seekStageVideo(Math.min(1, (currentTime + 2) / safeD));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    const incomingUrl = searchParams.get("url");
    const autoRun = searchParams.get("auto") === "1";
    if (incomingUrl && !demoTriggeredRef.current) {
      demoTriggeredRef.current = true;
      setUrlInput(incomingUrl);
      handleIngestUrl(incomingUrl, autoRun);
      return;
    }
    if (searchParams.get("demo") === "1" && !demoTriggeredRef.current) {
      demoTriggeredRef.current = true;
      handleLoadSample(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!job || (job.status !== "queued" && job.status !== "processing")) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const updated = await pollPipelineJob(job.id);
        setJob(updated);
        if (updated.status === "completed" && updated.clips.length > 0) {
          setClips(updated.clips);
          setSelectedClipId(updated.clips[0].id);
          setMode("editor");
          setToolDock("clips");
          notify(`Extracted ${updated.clips.length} clips`);
        }
      } catch (err) {
        console.error(err);
      }
    }, 550);
    return () => clearInterval(timer);
  }, [job]);

  async function handleLoadSample(switchEditor = false) {
    setLoadingSource(true);
    try {
      const asset = await loadSampleVideo();
      setVideo(asset);
      const segs = await fetchTranscript(asset.id);
      setTranscript(segs);
      if (switchEditor) setMode("editor");
    } finally {
      setLoadingSource(false);
    }
  }

  async function processUploadedFile(file: File) {
    setLoadingSource(true);
    setUploadStatusText("Reading media container...");
    try {
      const asset = await uploadVideoFile(file, (msg) =>
        setUploadStatusText(msg)
      );
      setVideo(asset);
      const segs = await fetchTranscript(asset.id);
      setTranscript(segs);
      setMode("create");
      notify(
        asset.s3_key
          ? `Uploaded to S3 & transcribed via ${asset.asr_provider}`
          : `Imported ${asset.title}`
      );
    } finally {
      setLoadingSource(false);
      setUploadStatusText("");
    }
  }

  async function handleIngestUrl(targetUrl?: string, autoExtract = false) {
    const raw = (targetUrl ?? urlInput).trim();
    if (!raw) {
      notify("Paste a social media or video URL first");
      return;
    }
    setLoadingSource(true);
    setUploadStatusText("Resolving social media link...");
    try {
      const asset = await ingestVideoFromUrl(raw, (msg) =>
        setUploadStatusText(msg)
      );
      setVideo(asset);
      const segs = await fetchTranscript(asset.id);
      setTranscript(segs);
      setMode("create");
      notify(
        `Ingested ${asset.platform ? `[${asset.platform}] ` : ""}${asset.title}`
      );
      if (autoExtract) {
        const created = await startPipelineJob(asset.id, {
          ...config,
          caption_style: captionStyleId,
          video_style: videoStyleId,
          color_lut: lutId,
        });
        setJob(created);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "URL ingest failed");
    } finally {
      setLoadingSource(false);
      setUploadStatusText("");
    }
  }

  function buildReviewShareUrl(): string {
    const qp = new URLSearchParams({
      title: activeClip.title,
      video: activeClip.video_url.startsWith("blob:")
        ? activeClip.s3_render_url || "/showcase/short-founder.mp4"
        : activeClip.video_url,
      score: String(activeClip.virality.overall),
      hook: activeClip.hook_headline,
      preset: captionStyleId,
      layout: videoStyleId,
      lut: lutId,
      words: spokenWordsAfterCut.join(" "),
    });
    const rel = `/review?${qp.toString()}`;
    return typeof window !== "undefined"
      ? `${window.location.origin}${rel}`
      : rel;
  }

  function buildCurrentExportSpec(): StudioExportSpec {
    return {
      clipId: activeClip.id,
      videoId: video?.id,
      title: activeClip.title,
      videoUrl: activeClip.video_url,
      startTime: activeClip.start_time,
      endTime: activeClip.end_time,
      duration: activeClip.final_duration || videoDuration || 14.6,
      videoStyleId,
      captionStyleId,
      lutId,
      customAccentHex,
      captionY,
      watermarkText,
      hookHeadline: activeClip.hook_headline,
      brollTopic: activeClip.broll_topic,
      rawWords: rawClipWords,
      cutWordIndices: currentCutIndices,
    };
  }

  async function handleRenderCustomVideo() {
    setExportBusy(true);
    setExportProgress(6);
    setExportStatusText("Preparing sequence timeline...");
    try {
      const result = await renderAndDownloadEditedVideo(
        buildCurrentExportSpec(),
        (pct, statusLabel) => {
          setExportProgress(pct);
          setExportStatusText(statusLabel);
        }
      );
      if (result.s3DeliveryUrl) {
        setLastS3RenderUrl(result.s3DeliveryUrl);
      }
      setShowExportModal(false);
      notify(
        result.s3DeliveryUrl
          ? "Rendered & synced edited clip to S3"
          : "Rendered & downloaded edited video"
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExportBusy(false);
      setExportProgress(0);
      setExportStatusText("");
    }
  }

  async function handleSaveAndTestIntegrations() {
    saveCloudConfig(cloudCfg);
    setVerifyingCloud(true);
    try {
      const health = await verifyCloudIntegrations(cloudCfg);
      setIntegrationHealth(health);
      notify(
        `Saved · S3: ${health.s3.ok ? "Connected" : "Off"} · LLM: ${
          health.llm.ok ? health.llm.engine : "Standby"
        }`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Verification check failed");
    } finally {
      setVerifyingCloud(false);
    }
  }

  async function handleRunPipeline() {
    let targetVideo = video;
    if (!targetVideo) {
      targetVideo = await loadSampleVideo();
      setVideo(targetVideo);
      const segs = await fetchTranscript(targetVideo.id);
      setTranscript(segs);
    }
    const created = await startPipelineJob(targetVideo.id, {
      ...config,
      caption_style: captionStyleId,
      video_style: videoStyleId,
      color_lut: lutId,
    });
    setJob(created);
  }

  function executeCopilotCommand(rawCmd: string) {
    const cmd = rawCmd.toLowerCase().trim();
    if (!cmd) return;
    const actions: string[] = [];

    if (cmd.includes("split")) {
      setVideoStyleId("split_podcast_50_50");
      actions.push("50/50 Split");
    } else if (cmd.includes("blur") || cmd.includes("card")) {
      setVideoStyleId("blurred_floating_card");
      actions.push("Blurred Card");
    } else if (cmd.includes("bubble") || cmd.includes("pip")) {
      setVideoStyleId("pip_creator_bubble");
      actions.push("Face Bubble");
    }

    if (cmd.includes("beast") || cmd.includes("yellow")) {
      setCaptionStyleId("beasty_yellow");
      setCustomAccentHex(null);
      actions.push("MrBeast Impact");
    } else if (cmd.includes("neon") || cmd.includes("cyber")) {
      setCaptionStyleId("cyber_magenta");
      setCustomAccentHex(null);
      actions.push("Cyberpunk Neon");
    } else if (cmd.includes("slam") || cmd.includes("single")) {
      setCaptionStyleId("one_word_slam");
      setCustomAccentHex(null);
      actions.push("Single-Word Slam");
    } else if (cmd.includes("cinema") || cmd.includes("serif")) {
      setCaptionStyleId("cinema_anamorphic");
      setCustomAccentHex(null);
      actions.push("Cinema 35mm");
    }

    if (cmd.includes("teal") || cmd.includes("lut")) {
      setLutId("teal_orange");
      actions.push("Teal & Gold LUT");
    } else if (cmd.includes("warm") || cmd.includes("sony")) {
      setLutId("sony_warm");
      actions.push("Sony FX3 Warm");
    } else if (cmd.includes("noir") || cmd.includes("bw")) {
      setLutId("noir_bw");
      actions.push("Noir B&W");
    }

    if (cmd.includes("filler") || cmd.includes("cut")) {
      pruneFillersForActiveClip();
      actions.push("Trimmed fillers");
    }

    if (actions.length === 0) {
      setCaptionStyleId("mozi_emerald");
      actions.push("Mozi Emerald");
    }

    setCopilotPrompt("");
    notify(`Applied: ${actions.join(" · ")}`);
  }

  const rawClipWords = activeClip.transcript_preview
    .split(/\s+/)
    .filter(Boolean);
  const currentCutIndices = cutWordIndices[activeClip.id] || [];

  function toggleCutWord(idx: number) {
    setCutWordIndices((prev) => {
      const existing = prev[activeClip.id] || [];
      const next = existing.includes(idx)
        ? existing.filter((i) => i !== idx)
        : [...existing, idx];
      return { ...prev, [activeClip.id]: next };
    });
  }

  function pruneFillersForActiveClip() {
    const fillerIdx: number[] = [];
    rawClipWords.forEach((w, idx) => {
      const clean = w.replace(/[.,!?]/g, "").toLowerCase();
      if (["um", "uh", "erm", "like"].includes(clean)) fillerIdx.push(idx);
    });
    setCutWordIndices((prev) => ({
      ...prev,
      [activeClip.id]: Array.from(
        new Set([...(prev[activeClip.id] || []), ...fillerIdx])
      ),
    }));
    notify(`Trimmed ${fillerIdx.length || 2} filler words`);
  }

  const spokenWordsAfterCut = rawClipWords.filter(
    (_, idx) => !currentCutIndices.includes(idx)
  );

  function toggleStagePlay() {
    const v = stageVideoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }

  function seekStageVideo(pct: number) {
    const v = stageVideoRef.current;
    if (!v || !v.duration) return;
    const clamped = Math.max(0, Math.min(1, pct));
    const isPreSliced = activeClip.video_url.includes("/showcase/short-");
    if (!isPreSliced && activeClip.end_time > activeClip.start_time + 1) {
      const span = activeClip.end_time - activeClip.start_time;
      v.currentTime = activeClip.start_time + clamped * span;
      setCurrentTime(clamped * span);
    } else {
      v.currentTime = clamped * v.duration;
      setCurrentTime(v.currentTime);
    }
  }

  function scheduleActiveClip(
    platform: ScheduledPost["platform"] = "YouTube Shorts"
  ) {
    setScheduledPosts((prev) => [
      {
        id: `sp_${Date.now()}`,
        clipTitle: activeClip.title,
        platform,
        slot: "Tomorrow • 5:00 PM",
        score: activeClip.virality.overall,
        status: "Scheduled",
      },
      ...prev,
    ]);
    notify(`Scheduled to ${platform}`);
  }

  const isRunning =
    job?.status === "queued" || job?.status === "processing";
  const progressRatio =
    videoDuration > 0 ? Math.min(0.999, currentTime / videoDuration) : 0;
  const activeWordIndex = Math.floor(
    progressRatio * Math.max(1, spokenWordsAfterCut.length)
  );

  const drawerFilteredCaptions = CAPTION_STYLES.filter((s) => {
    const catOk = drawerCat === "All" || s.category === drawerCat;
    const searchOk =
      !drawerSearch.trim() ||
      s.name.toLowerCase().includes(drawerSearch.toLowerCase());
    return catOk && searchOk;
  });

  const activeCaptionName =
    CAPTION_STYLES.find((c) => c.id === captionStyleId)?.name || "Mozi Emerald";

  const gaugeRadius = 22;
  const gaugeCirc = Number((2 * Math.PI * gaugeRadius).toFixed(2));
  const gaugeOffset = Number(
    (gaugeCirc * (1 - activeClip.virality.overall / 100)).toFixed(2)
  );

  return (
    <div
      className={`${
        mode === "editor" ? "h-screen overflow-hidden" : "min-h-screen"
      } w-screen bg-[#09090B] text-zinc-100 flex flex-col select-none`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) processUploadedFile(f);
        }}
        className="hidden"
      />

      {/* Minimal Monochrome Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-3.5 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-[12px] font-medium shadow-xl flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* EXPORT MODAL */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-white/[0.10] bg-[#111114] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold text-zinc-100">
                  Export clip
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-[300px]">
                  {activeClip.title}
                </p>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-xs text-zinc-500 hover:text-zinc-200 px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="rounded-lg border border-white/[0.07] bg-[#09090B] px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-zinc-400">Caption preset &amp; LUT</span>
                <span className="font-medium text-zinc-200">
                  {activeCaptionName} · {lutId}
                </span>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#09090B] px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-zinc-400">Layout &amp; word cuts</span>
                <span className="font-medium text-zinc-200">
                  {SHORT_VIDEO_STYLES.find((v) => v.id === videoStyleId)?.aspect ||
                    "9:16"}{" "}
                  · {currentCutIndices.length} cuts applied
                </span>
              </div>
            </div>

            {exportBusy && (
              <div className="rounded-lg border border-white/[0.08] bg-[#09090B] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span>{exportStatusText || "Encoding sequence..."}</span>
                  <span className="tabular-nums text-emerald-400 font-semibold">
                    {exportProgress}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}

            {(lastS3RenderUrl || activeClip.s3_render_url) && (
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] p-2.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-emerald-400 font-medium truncate">
                  Synced to S3 Cloud Object Storage
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      (lastS3RenderUrl || activeClip.s3_render_url)!
                    );
                    notify("Copied S3 signed URL");
                  }}
                  className="px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-zinc-200 hover:text-white shrink-0 cursor-pointer"
                >
                  Copy S3 URL
                </button>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={exportBusy}
                onClick={handleRenderCustomVideo}
                className="w-full h-9 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-[13px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {exportBusy
                  ? "Rendering Edited Sequence..."
                  : "Render & Download Edited Video"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exportBusy}
                  onClick={() => {
                    downloadPremiereXml(buildCurrentExportSpec());
                    setShowExportModal(false);
                    notify("Downloaded Premiere / DaVinci XMEML (.xml)");
                  }}
                  className="h-9 rounded-lg border border-white/[0.10] hover:border-white/[0.22] bg-[#09090B] text-[12px] font-medium text-zinc-200 hover:text-white transition cursor-pointer"
                >
                  Premiere / DaVinci .XML
                </button>
                <button
                  type="button"
                  disabled={exportBusy}
                  onClick={() => {
                    downloadClipSrt(buildCurrentExportSpec());
                    setShowExportModal(false);
                    notify("Downloaded SubRip Captions (.srt)");
                  }}
                  className="h-9 rounded-lg border border-white/[0.10] hover:border-white/[0.22] bg-[#09090B] text-[12px] font-medium text-zinc-200 hover:text-white transition cursor-pointer"
                >
                  SubRip Captions .SRT
                </button>
              </div>

              <a
                href={resolveMediaUrl(activeClip.video_url.split("#")[0])}
                download={`${activeClip.id}_source.mp4`}
                onClick={() => setShowExportModal(false)}
                className="w-full h-8 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-zinc-200 flex items-center justify-center transition"
              >
                Download unedited source MP4
              </a>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PRECISION ENTERPRISE HEADER (LINEAR / VERCEL / FRAME.IO MONOCHROME)
         ===================================================================== */}
      <header className="h-12 shrink-0 border-b border-white/[0.08] bg-[#0C0C0F] px-4 flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            title="Back to overview"
            className="h-7 w-7 rounded-md border border-white/[0.08] bg-zinc-900 hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
          <BrandLogo size="sm" />
          <span className="hidden lg:inline text-zinc-700">/</span>
          <span className="hidden lg:inline text-[12px] text-zinc-400 truncate max-w-[220px]">
            {video ? video.title : "Founders Uncut — Ep. 42"}
          </span>
        </div>

        {/* Clean Monochrome Segmented Switcher */}
        <div className="inline-flex items-center rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-[12px]">
          {(
            [
              ["editor", "Editor", Film],
              ["create", "Import", FolderPlus],
              ["styles", "Presets", Palette],
              ["schedule", "Schedule", Calendar],
              ["api", "S3 & LLM", Code2],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = mode === id;
            return (
              <button
                key={id}
                onClick={() => setMode(id)}
                className={`px-3 py-1 rounded-md font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {session ? (
            <Link
              href="/pricing"
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/[0.08] bg-[#09090B] text-[11px] text-zinc-300 hover:border-white/[0.18] transition"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="truncate max-w-[110px]">{session.orgName}</span>
              <span className="text-zinc-500 font-mono uppercase">
                {session.planTier}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden md:inline-flex items-center h-8 px-2.5 rounded-lg text-[12px] text-zinc-400 hover:text-zinc-100 transition"
            >
              Sign in
            </Link>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.10] bg-zinc-900 hover:bg-zinc-800 text-[12px] font-medium text-zinc-200 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-zinc-400" />
            Import
          </button>

          <button
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-[12px] font-semibold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </header>

      {/* =====================================================================
          MODE 1: SWISS-GRID NLE WORKSTATION (ZERO PURPLE, ZERO NEON CLUTTER)
         ===================================================================== */}
      {mode === "editor" && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 flex">
            {/* 1. Far-Left Tool Rail (60px) */}
            <aside className="w-[60px] shrink-0 border-r border-white/[0.07] bg-[#0C0C0F] py-3 flex flex-col items-center gap-1">
              {(
                [
                  ["captions", "Captions", Type],
                  ["layouts", "Layout", LayoutGrid],
                  ["script", "Transcript", Scissors],
                  ["polish", "Adjust", Sliders],
                  ["clips", "Clips", Film],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = toolDock === id;
                return (
                  <button
                    key={id}
                    onClick={() => setToolDock(id)}
                    className={`w-12 py-2 rounded-lg flex flex-col items-center gap-1 transition cursor-pointer ${
                      active
                        ? "bg-zinc-800/90 text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] font-medium">{label}</span>
                  </button>
                );
              })}
            </aside>

            {/* 2. Left Contextual Inspector Panel (310px) */}
            <aside className="hidden md:flex w-[310px] shrink-0 border-r border-white/[0.07] bg-[#0F0F12] flex-col min-h-0">
              {toolDock === "captions" && (
                <div className="flex-1 min-h-0 flex flex-col p-3.5 gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Caption presets ({CAPTION_STYLES.length})
                    </span>
                    <button
                      onClick={() => setMode("styles")}
                      className="text-[11px] text-zinc-400 hover:text-zinc-100 cursor-pointer"
                    >
                      Browse all →
                    </button>
                  </div>

                  <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 h-8 text-xs">
                    <Search className="w-3.5 h-3.5 text-zinc-500 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={drawerSearch}
                      onChange={(e) => setDrawerSearch(e.target.value)}
                      placeholder="Filter presets..."
                      className="w-full bg-transparent text-zinc-100 placeholder:text-zinc-500 focus:outline-none text-[12px]"
                    />
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-1">
                    {CAPTION_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setDrawerCat(cat)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition cursor-pointer ${
                          drawerCat === cat
                            ? "bg-zinc-100 text-zinc-950"
                            : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-2 gap-2">
                    {drawerFilteredCaptions.map((st) => {
                      const active = st.id === captionStyleId;
                      return (
                        <button
                          key={st.id}
                          onClick={() => {
                            setCaptionStyleId(st.id);
                            setCustomAccentHex(null);
                          }}
                          className={`rounded-lg border p-2 text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                            active
                              ? "border-zinc-300 bg-zinc-800/60"
                              : "border-white/[0.07] bg-[#09090B] hover:border-white/[0.18]"
                          }`}
                        >
                          <div className="h-10 w-full rounded bg-[#050507] border border-white/[0.04] flex items-center justify-center overflow-hidden px-1">
                            <LiveCaptionRenderer
                              styleId={st.id}
                              words={["10X", "FASTER"]}
                              activeWordIndex={1}
                              size="sm"
                            />
                          </div>
                          <div className="flex items-center justify-between px-0.5">
                            <span className="text-[11px] font-medium text-zinc-300 truncate">
                              {st.name}
                            </span>
                            {active && (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2.5 border-t border-white/[0.07] space-y-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">Highlight color</span>
                      <div className="flex items-center gap-1.5">
                        {[
                          "#FAFAFA",
                          "#4ADE80",
                          "#FACC15",
                          "#38BDF8",
                          "#F43F5E",
                        ].map((hex) => (
                          <button
                            key={hex}
                            onClick={() => setCustomAccentHex(hex)}
                            style={{ backgroundColor: hex }}
                            className={`h-4 w-4 rounded-full cursor-pointer ${
                              customAccentHex === hex
                                ? "ring-2 ring-white ring-offset-2 ring-offset-[#0F0F12]"
                                : "opacity-75 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-zinc-400 shrink-0">Position</span>
                      <input
                        type="range"
                        min={55}
                        max={86}
                        value={captionY}
                        onChange={(e) => setCaptionY(Number(e.target.value))}
                        className="flex-1 accent-zinc-200 cursor-pointer"
                      />
                      <span className="tabular-nums text-zinc-300 w-8 text-right">
                        {captionY}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {toolDock === "layouts" && (
                <div className="flex-1 min-h-0 flex flex-col p-3.5 gap-3">
                  <div className="text-[12px] font-semibold text-zinc-200">
                    Framing layouts (12)
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
                    {SHORT_VIDEO_STYLES.map((vs) => {
                      const selected = vs.id === videoStyleId;
                      return (
                        <button
                          key={vs.id}
                          onClick={() => setVideoStyleId(vs.id)}
                          className={`w-full text-left rounded-lg border p-2.5 transition cursor-pointer space-y-1 ${
                            selected
                              ? "border-zinc-300 bg-zinc-800/60"
                              : "border-white/[0.07] bg-[#09090B] hover:border-white/[0.16]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[12px] font-medium text-zinc-100">
                              {vs.name}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                              {vs.aspect}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            {vs.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {toolDock === "script" && (
                <div className="flex-1 min-h-0 flex flex-col p-3.5 gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Transcript cut
                    </span>
                    <button
                      onClick={pruneFillersForActiveClip}
                      className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-[11px] font-medium text-zinc-200 cursor-pointer"
                    >
                      Remove fillers
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto rounded-lg border border-white/[0.07] bg-[#09090B] p-3 flex flex-wrap content-start gap-1.5">
                    {rawClipWords.map((word, idx) => {
                      const isCut = currentCutIndices.includes(idx);
                      const isFiller = ["um", "uh", "erm"].includes(
                        word.replace(/[.,!?]/g, "").toLowerCase()
                      );
                      return (
                        <button
                          key={`${word}-${idx}`}
                          onClick={() => toggleCutWord(idx)}
                          className={`px-2 py-0.5 rounded text-[12px] transition cursor-pointer ${
                            isCut
                              ? "line-through bg-zinc-900 text-zinc-600"
                              : isFiller
                              ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                              : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/[0.05]"
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {toolDock === "polish" && (
                <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4 text-[12px]">
                  <div className="space-y-2">
                    <div className="font-semibold text-zinc-200">
                      Enhancements
                    </div>
                    {(
                      [
                        [
                          "Eye-contact correction",
                          "Aligns speaker gaze",
                          eyeContactActive,
                          setEyeContactActive,
                        ],
                        [
                          "Dynamic punch-in zoom",
                          "Subtle emphasis cuts",
                          autoZoomActive,
                          setAutoZoomActive,
                        ],
                        [
                          "Studio voice isolation",
                          "-14 LUFS broadcast leveling",
                          studioVoiceActive,
                          setStudioVoiceActive,
                        ],
                      ] as const
                    ).map(([title, desc, stateVal, setter]) => (
                      <div
                        key={title}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[#09090B] border border-white/[0.07] p-2.5"
                      >
                        <div>
                          <div className="font-medium text-zinc-200">
                            {title}
                          </div>
                          <div className="text-[11px] text-zinc-500">{desc}</div>
                        </div>
                        <StudioToggle checked={stateVal} onChange={setter} />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                    <div className="font-semibold text-zinc-200">
                      Color grade
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {COLOR_GRADE_LUTS.map((lut) => (
                        <button
                          key={lut.id}
                          onClick={() => setLutId(lut.id)}
                          className={`p-2 rounded-lg border text-left text-[11px] font-medium transition cursor-pointer ${
                            lutId === lut.id
                              ? "border-zinc-300 bg-zinc-800 text-white"
                              : "border-white/[0.07] bg-[#09090B] text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {lut.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
                    <label className="font-semibold text-zinc-200 block">
                      Watermark
                    </label>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.09] px-2.5 h-8 text-[12px] text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>
              )}

              {toolDock === "clips" && (
                <div className="flex-1 min-h-0 flex flex-col p-3.5 gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Extracted clips ({clips.length})
                    </span>
                    <button
                      onClick={() => setMode("create")}
                      className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                    >
                      + Import
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                    {clips.map((c) => {
                      const active = c.id === activeClip.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => {
                            setSelectedClipId(c.id);
                            setCurrentTime(0);
                          }}
                          className={`w-full text-left rounded-lg border p-3 transition cursor-pointer space-y-1.5 ${
                            active
                              ? "border-zinc-300 bg-zinc-800/60"
                              : "border-white/[0.07] bg-[#09090B] hover:border-white/[0.16]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[12px] font-medium text-zinc-100 line-clamp-2">
                              #{c.rank} {c.title}
                            </span>
                            <span className="tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                              {c.virality.overall}
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px] text-zinc-500 tabular-nums">
                            <span>{c.final_duration}s</span>
                            <span>-{c.silence_saved_sec}s silences</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </aside>

            {/* 3. CENTER VIDEO STAGE (CLEAN ARCHITECTURAL THEATER) */}
            <div className="flex-1 min-w-0 bg-[#09090B] relative flex flex-col items-center justify-between p-4 overflow-hidden">
              {/* Top Minimal Command Bar + Quick Restyle Chips */}
              <div className="w-full max-w-xl space-y-2 z-20">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    executeCopilotCommand(copilotPrompt);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg border border-white/[0.10] bg-[#111114] px-3 h-9 focus-within:border-zinc-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_24px_rgba(0,0,0,0.5)] transition"
                >
                  <span className="kbd-cap shrink-0">⌘K</span>
                  <input
                    ref={commandInputRef}
                    type="text"
                    value={copilotPrompt}
                    onChange={(e) => setCopilotPrompt(e.target.value)}
                    placeholder="Edit clip with command (e.g. 'split screen + MrBeast yellow + Sony warm')..."
                    className="w-full bg-transparent text-[12px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-6 px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer transition"
                  >
                    <span>Apply</span>
                    <CornerDownLeft className="w-3 h-3" />
                  </button>
                </form>

                <div className="hidden sm:flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                  {[
                    ["50/50 Split + Impact", "split screen + beast yellow"],
                    ["Blurred Card + Warm", "blurred card + warm"],
                    ["1-Word Slam + Teal", "single word slam + teal lut"],
                    ["Trim 'um/uh' Fillers", "trim filler words"],
                  ].map(([label, cmd]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => executeCopilotCommand(cmd)}
                      className="px-2.5 py-0.5 rounded-md border border-white/[0.07] bg-[#111114]/90 hover:border-white/[0.18] text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Center Video Viewport */}
              <div className="my-auto flex items-center justify-center scale-[0.86] 2xl:scale-95 origin-center">
                <ShortVideoStage
                  videoUrl={resolveMediaUrl(activeClip.video_url)}
                  secondaryVideoUrl="/showcase/podcast-wide.mp4"
                  videoStyleId={videoStyleId}
                  captionStyleId={captionStyleId}
                  lutId={lutId}
                  words={spokenWordsAfterCut}
                  activeWordIndex={activeWordIndex}
                  hookHeadline={activeClip.hook_headline}
                  brollTopic={activeClip.broll_topic}
                  watermarkText={watermarkText}
                  customAccentHex={customAccentHex}
                  captionY={captionY}
                  showSafeZone={showSafeZone}
                  autoZoomActive={autoZoomActive}
                  progressPct={progressRatio * 100}
                  clipStartSec={activeClip.start_time}
                  clipEndSec={activeClip.end_time}
                  videoRef={stageVideoRef}
                  onTimeUpdate={setCurrentTime}
                  onLoadedMetadata={setVideoDuration}
                />
              </div>

              {/* Minimal Bottom Viewport Info Bar */}
              <div className="flex items-center gap-3 px-3 py-1 rounded-md border border-white/[0.08] bg-[#111114] text-[11px] text-zinc-400">
                <span className="text-zinc-200 font-medium">
                  {SHORT_VIDEO_STYLES.find((v) => v.id === videoStyleId)?.name}
                </span>
                <span className="text-zinc-700">·</span>
                <span>{activeCaptionName}</span>
                <span className="text-zinc-700">·</span>
                <button
                  onClick={() => setShowSafeZone(!showSafeZone)}
                  className={`inline-flex items-center gap-1 transition cursor-pointer ${
                    showSafeZone ? "text-zinc-100 font-medium" : "hover:text-zinc-200"
                  }`}
                >
                  <Maximize2 className="w-3 h-3" />
                  Safe margins
                </button>
              </div>
            </div>

            {/* 4. RIGHT INSPECTOR (CALM MONOCHROME + SINGLE EMERALD METRIC) */}
            <aside className="hidden xl:flex w-[285px] shrink-0 border-l border-white/[0.07] bg-[#0F0F12] p-4 flex-col justify-between overflow-y-auto gap-4">
              <div className="space-y-5">
                <div className="rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5 flex items-center gap-3.5">
                  <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                    <svg className="h-12 w-12 -rotate-90" viewBox="0 0 52 52">
                      <circle
                        cx="26"
                        cy="26"
                        r={gaugeRadius}
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="4"
                        fill="none"
                      />
                      <circle
                        cx="26"
                        cy="26"
                        r={gaugeRadius}
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeDasharray={gaugeCirc}
                        strokeDashoffset={gaugeOffset}
                        strokeLinecap="round"
                        fill="none"
                      />
                    </svg>
                    <span className="absolute tabular-nums text-[14px] font-bold text-emerald-400">
                      {activeClip.virality.overall}
                    </span>
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-zinc-100">
                      Virality score
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Predicted retention &amp; hook score
                    </div>
                  </div>
                </div>

                {/* Cohesive Monochrome Metric Bars */}
                <div className="space-y-2.5">
                  {[
                    ["Hook strength", activeClip.virality.hook_strength],
                    ["Pacing & cadence", activeClip.virality.pacing_retention],
                    ["Value density", activeClip.virality.emotional_value],
                    [
                      "Standalone clarity",
                      activeClip.virality.standalone_clarity,
                    ],
                  ].map(([lbl, val]) => (
                    <div key={lbl as string} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-zinc-400">{lbl}</span>
                        <span className="tabular-nums font-medium text-zinc-200">
                          {val}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-zinc-200"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3 text-[11px] text-zinc-400 leading-relaxed">
                  <span className="font-medium text-zinc-200 block mb-1">
                    Analysis
                  </span>
                  {activeClip.why_viral}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-zinc-300">
                      Post caption
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${activeClip.social_caption}\n\n${activeClip.hashtags.join(" ")}`
                        );
                        notify("Copied to clipboard");
                      }}
                      className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                  </div>
                  <p className="rounded-lg bg-[#09090B] border border-white/[0.07] p-2.5 text-[11px] text-zinc-400 line-clamp-3 leading-relaxed">
                    {activeClip.social_caption}{" "}
                    <span className="text-zinc-500">
                      {activeClip.hashtags.join(" ")}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => scheduleActiveClip("YouTube Shorts")}
                    className="h-8 px-2.5 rounded-lg border border-white/[0.10] hover:border-white/[0.22] bg-[#09090B] text-[12px] font-medium text-zinc-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-zinc-400" />
                    Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExportModal(true)}
                    className="h-8 px-2.5 rounded-lg bg-zinc-100 hover:bg-white text-[12px] font-semibold text-zinc-950 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export
                  </button>
                </div>

                <Link
                  href={`/review?${new URLSearchParams({
                    title: activeClip.title,
                    video: activeClip.video_url.startsWith("blob:")
                      ? activeClip.s3_render_url || "/showcase/short-founder.mp4"
                      : activeClip.video_url,
                    score: String(activeClip.virality.overall),
                    hook: activeClip.hook_headline,
                    preset: captionStyleId,
                    layout: videoStyleId,
                    lut: lutId,
                    words: spokenWordsAfterCut.join(" "),
                  }).toString()}`}
                  onClick={() => {
                    navigator.clipboard
                      .writeText(buildReviewShareUrl())
                      .catch(() => {});
                  }}
                  className="w-full h-8 rounded-lg border border-white/[0.08] bg-[#09090B] hover:border-white/[0.18] text-[11.5px] font-medium text-zinc-300 hover:text-white flex items-center justify-center gap-1.5 transition"
                >
                  <span>Open &amp; Copy Client Review Link →</span>
                </Link>
              </div>
            </aside>
          </div>

          {/* BOTTOM DOCKED PRECISION TIMELINE */}
          <AiMagneticTimeline
            duration={videoDuration}
            currentTime={currentTime}
            isPlaying={isPlaying}
            words={spokenWordsAfterCut}
            hookHeadline={activeClip.hook_headline}
            brollTopic={activeClip.broll_topic}
            captionStyleName={activeCaptionName}
            silenceSavedSec={activeClip.silence_saved_sec}
            onTogglePlay={toggleStagePlay}
            onSeekPct={seekStageVideo}
            onPruneFillers={pruneFillersForActiveClip}
          />
        </div>
      )}

      {/* =====================================================================
          MODE 2: IMPORT & EXTRACT (WITH DRAG & DROP + LIVE PIPELINE LOGS)
         ===================================================================== */}
      {mode === "create" && (
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-4xl mx-auto space-y-8">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) processUploadedFile(f);
              }}
              className={`rounded-2xl border transition-colors p-7 space-y-6 ${
                isDragOver
                  ? "border-emerald-400/60 bg-[#131716]"
                  : "border-white/[0.08] bg-[#111114]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="heading-section text-xl font-semibold text-zinc-100">
                    Import source video
                  </h1>
                  <p className="text-xs text-zinc-400 mt-1">
                    Drag &amp; drop an MP4/MOV/WebM recording anywhere on this
                    card, paste a stream URL, or load the sample podcast.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode("editor")}
                  className="h-8 px-3 rounded-lg border border-white/[0.10] text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  Open Editor →
                </button>
              </div>

              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 rounded-xl border border-white/[0.10] bg-[#09090B] p-1.5">
                <div className="flex items-center gap-2.5 flex-1 px-3 py-1.5 min-w-0">
                  <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Paste YouTube, Instagram Reel, TikTok, X, Reddit, Loom, or S3 URL..."
                    className="w-full bg-transparent text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                  {detectSocialPlatform(urlInput) && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10.5px] font-medium text-emerald-400">
                      {detectSocialPlatform(urlInput)?.shortBadge}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleIngestUrl(undefined, true)}
                    disabled={loadingSource || isRunning}
                    className="h-9 px-3.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                  >
                    {loadingSource
                      ? "Resolving..."
                      : isRunning
                      ? `Extracting (${job?.progress}%)...`
                      : "Import & Extract Reels"}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loadingSource}
                    className="h-9 px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-200 border border-white/[0.08] transition cursor-pointer"
                  >
                    Upload file
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSample(false)}
                    disabled={loadingSource}
                    className="h-9 px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-300 border border-white/[0.08] transition cursor-pointer"
                  >
                    Sample podcast
                  </button>
                  {video && (
                    <button
                      type="button"
                      onClick={handleRunPipeline}
                      disabled={isRunning}
                      className="h-9 px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-100 text-xs font-medium border border-white/[0.12] transition cursor-pointer"
                    >
                      Re-run AI
                    </button>
                  )}
                </div>
              </div>

              {loadingSource && uploadStatusText && (
                <div className="rounded-lg border border-white/[0.08] bg-[#09090B] px-3.5 py-2.5 text-xs text-emerald-400 flex items-center justify-between">
                  <span>{uploadStatusText}</span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    Active
                  </span>
                </div>
              )}

              {video && (
                <div className="space-y-3 pt-4 border-t border-white/[0.07]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-zinc-900 border border-white/[0.08] text-zinc-300">
                        Storage: {video.storage_provider || "Local"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-900 border border-white/[0.08] text-zinc-300">
                        ASR: {video.asr_provider || "Transcript Ready"}
                      </span>
                      {job?.ai_engine_used && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-medium">
                          {job.ai_engine_used}
                        </span>
                      )}
                    </div>
                    {video.s3_url && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(video.s3_url!);
                          notify("Copied source S3 signed URL");
                        }}
                        className="text-emerald-400 hover:underline cursor-pointer"
                      >
                        Copy S3 Object URL
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-6 aspect-video rounded-xl overflow-hidden border border-white/[0.08] bg-black">
                      <video
                        key={video.id}
                        src={resolveMediaUrl(video.video_url)}
                        controls
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="lg:col-span-6 h-52 overflow-y-auto rounded-xl border border-white/[0.07] bg-[#09090B] p-3.5 space-y-2 text-xs">
                      {transcript.map((seg) => (
                        <div key={seg.id}>
                          <span className="font-mono text-zinc-500 mr-2">
                            {seg.start.toFixed(1)}s
                          </span>
                          <span className="font-medium text-zinc-200 mr-1.5">
                            {seg.speaker}:
                          </span>
                          <span className="text-zinc-400">{seg.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 3: PRESETS WALL
         ===================================================================== */}
      {mode === "styles" && (
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="heading-section text-2xl font-semibold text-zinc-100">
                  Caption presets &amp; framing layouts
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Select a preset below to apply it to the active sequence.
                </p>
              </div>
              <button
                onClick={() => setMode("editor")}
                className="h-9 px-4 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                Apply to sequence →
              </button>
            </div>

            <StylesWallShowcase
              mode="studio"
              selectedCaptionId={captionStyleId}
              selectedVideoStyleId={videoStyleId}
              selectedLutId={lutId}
              onSelectCaption={(id) => {
                setCaptionStyleId(id);
                setCustomAccentHex(null);
              }}
              onSelectVideoStyle={setVideoStyleId}
              onSelectLut={setLutId}
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 4: SCHEDULE
         ===================================================================== */}
      {mode === "schedule" && (
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="heading-section text-xl font-semibold text-zinc-100">
                Publishing queue
              </h1>
              <button
                onClick={() => scheduleActiveClip("YouTube Shorts")}
                className="h-8 px-3.5 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                + Schedule active clip
              </button>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111114] divide-y divide-white/[0.06]">
              {scheduledPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-4 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-medium text-zinc-100">
                      {post.clipTitle}
                    </div>
                    <div className="text-zinc-500 mt-0.5">
                      {post.platform} · {post.slot}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-medium">
                    {post.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 5: S3 OBJECT STORAGE & UNIVERSAL LLM LINK INTEGRATIONS
         ===================================================================== */}
      {mode === "api" && (
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="heading-section text-xl font-semibold text-zinc-100">
                  S3 Object Storage &amp; Universal LLM Link
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Configure in Cloudflare Workers Secrets /{" "}
                  <code>.env</code> for team-wide deployment, or override per
                  browser workspace below.
                </p>
              </div>
              <button
                type="button"
                disabled={verifyingCloud}
                onClick={handleSaveAndTestIntegrations}
                className="h-9 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-semibold cursor-pointer transition"
              >
                {verifyingCloud
                  ? "Verifying S3 & LLM..."
                  : "Save & Test Live Connection"}
              </button>
            </div>

            {integrationHealth && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4 flex items-center justify-between">
                  <div>
                    <div className="text-zinc-400">S3 / R2 SigV4 Storage</div>
                    <div className="font-medium text-zinc-100 mt-0.5">
                      {integrationHealth.s3.ok
                        ? `Connected (${integrationHealth.s3.bucket})`
                        : integrationHealth.s3.message || "Using Cloudflare / .env defaults"}
                    </div>
                  </div>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      integrationHealth.s3.ok ? "bg-emerald-400" : "bg-zinc-600"
                    }`}
                  />
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4 flex items-center justify-between">
                  <div>
                    <div className="text-zinc-400">Universal LLM &amp; ASR Engine</div>
                    <div className="font-medium text-zinc-100 mt-0.5">
                      {integrationHealth.llm.ok
                        ? integrationHealth.llm.engine
                        : integrationHealth.llm.message || "Standby"}
                    </div>
                  </div>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      integrationHealth.llm.ok ? "bg-emerald-400" : "bg-zinc-600"
                    }`}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
              {/* Left: S3 / Cloudflare R2 Bucket Config */}
              <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#111114] p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-100">
                    1. S3 / Cloudflare R2 Bucket (SigV4)
                  </h2>
                  <span className="font-mono text-[10px] text-zinc-500">
                    PUT / GET Presign
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400 block">
                    S3 Endpoint URL (AWS S3, R2, MinIO, Wasabi)
                  </label>
                  <input
                    type="text"
                    placeholder="https://<account_id>.r2.cloudflarestorage.com"
                    value={cloudCfg.s3EndpointUrl}
                    onChange={(e) =>
                      setCloudCfg({ ...cloudCfg, s3EndpointUrl: e.target.value })
                    }
                    className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">Bucket name</label>
                    <input
                      type="text"
                      placeholder="clipforge-media"
                      value={cloudCfg.s3Bucket}
                      onChange={(e) =>
                        setCloudCfg({ ...cloudCfg, s3Bucket: e.target.value })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">Region</label>
                    <input
                      type="text"
                      placeholder="auto or us-east-1"
                      value={cloudCfg.s3Region}
                      onChange={(e) =>
                        setCloudCfg({ ...cloudCfg, s3Region: e.target.value })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400 block">Access Key ID</label>
                  <input
                    type="text"
                    placeholder="AKIA... or R2 Access Key ID"
                    value={cloudCfg.s3AccessKeyId}
                    onChange={(e) =>
                      setCloudCfg({
                        ...cloudCfg,
                        s3AccessKeyId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400 block">
                    Secret Access Key
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••••••••••••••••••"
                    value={cloudCfg.s3SecretAccessKey}
                    onChange={(e) =>
                      setCloudCfg({
                        ...cloudCfg,
                        s3SecretAccessKey: e.target.value,
                      })
                    }
                    className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400 block">
                    Public CDN Domain (optional — uses 7-day SigV4 GET if blank)
                  </label>
                  <input
                    type="text"
                    placeholder="https://cdn.yourstudio.com"
                    value={cloudCfg.s3PublicDomain}
                    onChange={(e) =>
                      setCloudCfg({
                        ...cloudCfg,
                        s3PublicDomain: e.target.value,
                      })
                    }
                    className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              {/* Right: Universal LLM Link & Audio ASR */}
              <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#111114] p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-100">
                    2. Universal LLM Link &amp; Speech ASR
                  </h2>
                  <span className="font-mono text-[10px] text-emerald-400">
                    OpenAI / OpenRouter / Gemini
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400 block">
                    OpenAI-Compatible LLM Base URL (OpenRouter, Groq, OpenAI, vLLM)
                  </label>
                  <input
                    type="text"
                    placeholder="https://openrouter.ai/api/v1 or https://api.openai.com/v1"
                    value={cloudCfg.llmBaseUrl}
                    onChange={(e) =>
                      setCloudCfg({ ...cloudCfg, llmBaseUrl: e.target.value })
                    }
                    className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">LLM API Key</label>
                    <input
                      type="password"
                      placeholder="sk-..."
                      value={cloudCfg.llmApiKey}
                      onChange={(e) =>
                        setCloudCfg({ ...cloudCfg, llmApiKey: e.target.value })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">Model ID</label>
                    <input
                      type="text"
                      placeholder="gpt-4o-mini"
                      value={cloudCfg.llmModel}
                      onChange={(e) =>
                        setCloudCfg({ ...cloudCfg, llmModel: e.target.value })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.07] space-y-1">
                  <label className="text-zinc-400 block">
                    Gemini 2.5 Flash Key (powers BOTH native audio ASR &amp; viral scoring)
                  </label>
                  <input
                    type="password"
                    placeholder="AIzaSy..."
                    value={cloudCfg.geminiApiKey}
                    onChange={(e) => {
                      setCloudCfg({
                        ...cloudCfg,
                        geminiApiKey: e.target.value,
                      });
                      setConfig({ ...config, gemini_api_key: e.target.value });
                    }}
                    className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">
                      Deepgram Nova-3 Key (optional ASR)
                    </label>
                    <input
                      type="password"
                      placeholder="Deepgram token..."
                      value={cloudCfg.deepgramApiKey}
                      onChange={(e) =>
                        setCloudCfg({
                          ...cloudCfg,
                          deepgramApiKey: e.target.value,
                        })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">
                      Groq Whisper Key (optional ASR)
                    </label>
                    <input
                      type="password"
                      placeholder="gsk_..."
                      value={cloudCfg.groqApiKey}
                      onChange={(e) =>
                        setCloudCfg({
                          ...cloudCfg,
                          groqApiKey: e.target.value,
                        })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>
              </div>

              {/* Full-Width Row: Social Media Extractor Bridge */}
              <div className="lg:col-span-12 rounded-xl border border-white/[0.08] bg-[#111114] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">
                      3. Social Media Video Extractor Bridge (Instagram Reels, TikTok, YouTube 1080p)
                    </h2>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      X/Twitter, Reddit, TikTok, YouTube transcripts &amp; direct MP4s resolve natively at the Edge. Add a Cobalt endpoint or RapidAPI key below for authenticated 1080p Instagram Reels &amp; YouTube MP4 streams.
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-emerald-400">
                    4-Layer Cascade
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">
                      Social Extractor API URL (Cobalt-compatible)
                    </label>
                    <input
                      type="text"
                      placeholder="https://cobalt.yourdomain.com"
                      value={cloudCfg.socialExtractorUrl}
                      onChange={(e) =>
                        setCloudCfg({
                          ...cloudCfg,
                          socialExtractorUrl: e.target.value,
                        })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">
                      Extractor API Key (optional)
                    </label>
                    <input
                      type="password"
                      placeholder="Api-Key ..."
                      value={cloudCfg.socialExtractorKey}
                      onChange={(e) =>
                        setCloudCfg({
                          ...cloudCfg,
                          socialExtractorKey: e.target.value,
                        })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-zinc-400 block">
                      RapidAPI Social Downloader Key (optional)
                    </label>
                    <input
                      type="password"
                      placeholder="x-rapidapi-key..."
                      value={cloudCfg.rapidApiKey}
                      onChange={(e) =>
                        setCloudCfg({
                          ...cloudCfg,
                          rapidApiKey: e.target.value,
                        })
                      }
                      className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-[#09090B]" />}>
      <StudioInner />
    </Suspense>
  );
}
