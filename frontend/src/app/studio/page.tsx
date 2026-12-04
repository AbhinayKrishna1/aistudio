"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CaptionStyle,
  OperationsConfig,
  PipelineJob,
  TargetLanguage,
  TranscriptSegment,
  VideoAsset,
  ViralClipResult,
} from "@/types/clipforge";
import {
  fetchTranscript,
  loadSampleVideo,
  pollPipelineJob,
  resolveMediaUrl,
  startPipelineJob,
  uploadVideoFile,
} from "@/lib/api";

const DEFAULT_CONFIG: OperationsConfig = {
  extract_viral_clips: true,
  smart_reframe_9_16: true,
  animated_captions: true,
  caption_style: "hormozi_pop",
  remove_silence_fillers: true,
  ai_hooks_and_broll: true,
  ai_dubbing_translate: false,
  target_language: "es",
  max_clips: 3,
  gemini_api_key: "",
};

export default function ClipForgeStudioWorkspace() {
  const [video, setVideo] = useState<VideoAsset | null>(null);
  const [transcript, setTranscript] = useState<TranscriptSegment[]>([]);
  const [config, setConfig] = useState<OperationsConfig>(DEFAULT_CONFIG);
  const [job, setJob] = useState<PipelineJob | null>(null);
  const [activeClip, setActiveClip] = useState<ViralClipResult | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!job || (job.status !== "queued" && job.status !== "processing")) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const updated = await pollPipelineJob(job.id);
        setJob(updated);
        if (updated.status === "completed" && updated.clips.length > 0) {
          setActiveClip(updated.clips[0]);
        }
      } catch (err) {
        console.error(err);
      }
    }, 1100);

    return () => clearInterval(timer);
  }, [job]);

  async function handleLoadSample() {
    setErrorMsg(null);
    setLoadingSource(true);
    try {
      const asset = await loadSampleVideo();
      setVideo(asset);
      const segs = await fetchTranscript(asset.id);
      setTranscript(segs);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load sample");
    } finally {
      setLoadingSource(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setLoadingSource(true);
    try {
      const asset = await uploadVideoFile(file);
      setVideo(asset);
      const segs = await fetchTranscript(asset.id);
      setTranscript(segs);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoadingSource(false);
    }
  }

  async function handleRunPipeline() {
    if (!video) return;
    setErrorMsg(null);
    setActiveClip(null);
    try {
      const created = await startPipelineJob(video.id, config);
      setJob(created);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Pipeline start failed");
    }
  }

  function copySocialPost(clip: ViralClipResult) {
    const text = `${clip.social_caption}\n\n${clip.hashtags.join(" ")}`;
    navigator.clipboard.writeText(text);
    setCopiedId(clip.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const isRunning =
    job?.status === "queued" || job?.status === "processing";

  return (
    <div className="min-h-screen text-slate-100 pb-20 bg-studio-grid">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-xs font-medium text-slate-400 hover:text-white transition px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900/70"
            >
              ← Overview
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center font-black text-xs text-slate-950">
                CF
              </div>
              <span className="font-bold text-base tracking-tight">
                ClipForge <span className="text-indigo-400">Studio</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Single-Pass FFmpeg + Gemini DAG Ready
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-xs underline text-rose-300 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Zone 1: Source Ingest */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/65 backdrop-blur-xl p-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">
                  1. Long-Form Source Video
                </h2>
                {video && (
                  <span className="text-xs text-slate-400 font-mono">
                    {video.width}×{video.height} • {video.duration}s
                  </span>
                )}
              </div>

              {!video ? (
                <div className="rounded-xl border-2 border-dashed border-slate-700/80 bg-slate-950/50 p-7 text-center space-y-4">
                  <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-800/90 flex items-center justify-center text-indigo-400 text-xl font-bold">
                    ↑
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Upload a podcast, interview, webinar, or keynote
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Supports MP4, MOV, WebM, MKV
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={loadingSource}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition disabled:opacity-50 cursor-pointer"
                    >
                      {loadingSource ? "Preparing..." : "Upload Video File"}
                    </button>
                    <button
                      onClick={handleLoadSample}
                      disabled={loadingSource}
                      className="px-4 py-2 rounded-xl border border-slate-700 hover:border-indigo-400/60 bg-slate-900 text-sm font-medium text-slate-200 transition disabled:opacity-50 cursor-pointer"
                    >
                      {loadingSource
                        ? "Synthesizing Studio Sample..."
                        : "Load Sample Founder Podcast"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl overflow-hidden border border-slate-800 bg-black aspect-video">
                    <video
                      key={video.id}
                      src={resolveMediaUrl(video.video_url)}
                      controls
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-slate-300 truncate">
                      {video.title}
                    </p>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs text-indigo-400 hover:text-indigo-300 shrink-0 cursor-pointer"
                    >
                      Replace Video
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              {transcript.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold uppercase tracking-wider text-slate-300">
                      Word-Aligned Diarized Transcript
                    </span>
                    <span>{transcript.length} speaker turns</span>
                  </div>
                  <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-800/90 bg-slate-950/70 p-3 space-y-2.5 text-xs">
                    {transcript.map((seg) => (
                      <div key={seg.id} className="leading-relaxed">
                        <span className="font-mono text-[11px] text-indigo-400 mr-2">
                          [{seg.start.toFixed(1)}s]
                        </span>
                        <span className="font-semibold text-slate-200 mr-1.5">
                          {seg.speaker}:
                        </span>
                        <span className="text-slate-400">{seg.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Zone 2: Recipe Builder */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/65 backdrop-blur-xl p-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    2. Composable AI Video Operations Recipe
                  </h2>
                  <p className="text-xs text-slate-400">
                    Configure which AI passes compile into your single-pass render graph
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <label className="text-slate-400">Max Viral Shorts:</label>
                  <select
                    value={config.max_clips}
                    onChange={(e) =>
                      setConfig({ ...config, max_clips: Number(e.target.value) })
                    }
                    className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-slate-100"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Clip" : "Clips"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="rounded-xl border border-slate-800 hover:border-indigo-500/40 bg-slate-950/60 p-3.5 flex items-start gap-3 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={config.smart_reframe_9_16}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        smart_reframe_9_16: e.target.checked,
                      })
                    }
                    className="mt-1 accent-indigo-500 h-4 w-4"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-100">
                      Smart 9:16 Speaker Tracking
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Active speaker &amp; motion tracking with EMA-smoothed virtual camera pan.
                    </p>
                  </div>
                </label>

                <label className="rounded-xl border border-slate-800 hover:border-indigo-500/40 bg-slate-950/60 p-3.5 flex items-start gap-3 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={config.remove_silence_fillers}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        remove_silence_fillers: e.target.checked,
                      })
                    }
                    className="mt-1 accent-indigo-500 h-4 w-4"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-100">
                      Silence &amp; Filler Jump-Cut Polish
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Strips dead air (&gt;350ms) &amp; &ldquo;um/uh&rdquo; fillers with click-free audio fades.
                    </p>
                  </div>
                </label>

                <div className="rounded-xl border border-slate-800 hover:border-indigo-500/40 bg-slate-950/60 p-3.5 space-y-2.5 transition">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.animated_captions}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          animated_captions: e.target.checked,
                        })
                      }
                      className="mt-1 accent-indigo-500 h-4 w-4"
                    />
                    <div>
                      <div className="text-sm font-medium text-slate-100">
                        Animated Word-by-Word Captions
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Rhythmic active-word highlight pill &amp; pop synced to speech.
                      </p>
                    </div>
                  </label>
                  {config.animated_captions && (
                    <select
                      value={config.caption_style}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          caption_style: e.target.value as CaptionStyle,
                        })
                      }
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      <option value="hormozi_pop">
                        Preset: Hormozi Emerald Pop
                      </option>
                      <option value="neon_creator">
                        Preset: Neon Magenta Creator
                      </option>
                      <option value="minimal_clean">
                        Preset: Minimal Frosted Glass
                      </option>
                    </select>
                  )}
                </div>

                <label className="rounded-xl border border-slate-800 hover:border-indigo-500/40 bg-slate-950/60 p-3.5 flex items-start gap-3 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={config.ai_hooks_and_broll}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        ai_hooks_and_broll: e.target.checked,
                      })
                    }
                    className="mt-1 accent-indigo-500 h-4 w-4"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-100">
                      3s Hook Banner &amp; Live AI B-Roll
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Kinetic punch-in zoom, scroll-stop headline &amp; mid-clip visual B-roll card.
                    </p>
                  </div>
                </label>

                <div className="sm:col-span-2 rounded-xl border border-slate-800 hover:border-purple-500/40 bg-slate-950/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.ai_dubbing_translate}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          ai_dubbing_translate: e.target.checked,
                        })
                      }
                      className="mt-1 accent-purple-500 h-4 w-4"
                    />
                    <div>
                      <div className="text-sm font-medium text-slate-100">
                        AI Translation &amp; Stem-Mixed Voice Dubbing
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Translates hooks + captions and mixes localized AI voiceover over room ambience.
                      </p>
                    </div>
                  </label>

                  {config.ai_dubbing_translate && (
                    <select
                      value={config.target_language}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          target_language: e.target.value as TargetLanguage,
                        })
                      }
                      className="rounded-lg bg-purple-950/60 border border-purple-500/40 px-3 py-1.5 text-xs text-purple-100 shrink-0"
                    >
                      <option value="es">Spanish (Español)</option>
                      <option value="fr">French (Français)</option>
                      <option value="hi">Hindi (हिन्दी)</option>
                      <option value="ja">Japanese (日本語)</option>
                      <option value="en">English (Original)</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="pt-1">
                <input
                  type="password"
                  placeholder="Optional: Paste GEMINI_API_KEY for live Gemini 2.5 Flash scoring & translation (uses built-in hybrid scorer if blank)"
                  value={config.gemini_api_key || ""}
                  onChange={(e) =>
                    setConfig({ ...config, gemini_api_key: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              onClick={handleRunPipeline}
              disabled={!video || isRunning}
              className="btn-shimmer w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 hover:brightness-110 font-semibold text-sm text-white shadow-lg shadow-indigo-600/25 transition disabled:opacity-40 cursor-pointer"
            >
              {isRunning
                ? `Executing AI Pipeline (${job?.progress}%) — ${job?.current_stage}`
                : "Extract Viral Shorts & Run AI Operations"}
            </button>
          </section>
        </div>

        {job && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    job.status === "completed"
                      ? "bg-emerald-400"
                      : job.status === "failed"
                      ? "bg-rose-500"
                      : "bg-amber-400 animate-ping"
                  }`}
                />
                <h3 className="text-sm font-semibold text-white">
                  Pipeline Telemetry: {job.current_stage}
                </h3>
                <span className="text-xs text-slate-400">
                  Engine: {job.ai_engine_used}
                </span>
              </div>
              <span className="text-xs font-mono text-indigo-300">
                {job.progress}%
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${job.progress}%` }}
              />
            </div>

            <div className="max-h-28 overflow-y-auto rounded-xl bg-slate-950/80 border border-slate-800/80 p-3 font-mono text-[11px] text-slate-400 space-y-1">
              {job.logs.map((l, idx) => (
                <div key={idx}>
                  <span className="text-slate-600">[{l.timestamp}]</span>{" "}
                  <span className="text-indigo-400">{l.stage}:</span>{" "}
                  <span className="text-slate-300">{l.message}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {job?.clips && job.clips.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                3. Extracted Viral Shorts ({job.clips.length})
              </h2>
              <span className="text-xs text-slate-400">
                Click any clip card to inspect virality breakdown &amp; preview
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {activeClip && (
                <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col items-center space-y-4">
                  <div
                    className={`w-full rounded-2xl overflow-hidden border border-slate-700 bg-black shadow-2xl ${
                      activeClip.aspect_ratio === "9:16"
                        ? "max-w-[310px] aspect-[9/16]"
                        : "aspect-video"
                    }`}
                  >
                    <video
                      key={activeClip.id}
                      src={resolveMediaUrl(activeClip.video_url)}
                      poster={resolveMediaUrl(activeClip.thumbnail_url)}
                      controls
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="w-full flex items-center justify-between gap-3 pt-1">
                    <a
                      href={resolveMediaUrl(activeClip.video_url)}
                      download={`${activeClip.id}.mp4`}
                      className="flex-1 text-center py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
                    >
                      Download MP4 ({activeClip.aspect_ratio})
                    </a>
                    <button
                      onClick={() => copySocialPost(activeClip)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-700 hover:border-indigo-400 bg-slate-950 text-xs font-semibold text-slate-200 transition cursor-pointer"
                    >
                      {copiedId === activeClip.id
                        ? "Copied Caption + Tags!"
                        : "Copy Social Caption"}
                    </button>
                  </div>
                </div>
              )}

              <div className="lg:col-span-7 space-y-4">
                {job.clips.map((clip) => {
                  const selected = activeClip?.id === clip.id;
                  return (
                    <div
                      key={clip.id}
                      onClick={() => setActiveClip(clip)}
                      className={`rounded-2xl border p-5 transition cursor-pointer space-y-4 ${
                        selected
                          ? "border-indigo-500 bg-indigo-950/20 shadow-lg shadow-indigo-500/10"
                          : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                              #{clip.rank}
                            </span>
                            <h3 className="font-semibold text-base text-white">
                              {clip.title}
                            </h3>
                            {clip.dubbed && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                Dubbed: {clip.language}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">
                            Source {clip.start_time}s–{clip.end_time}s • Final{" "}
                            <span className="text-slate-200 font-medium">
                              {clip.final_duration}s
                            </span>
                            {clip.silence_saved_sec > 0 && (
                              <span className="text-emerald-400 ml-2">
                                (Saved {clip.silence_saved_sec}s dead air)
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="shrink-0 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 px-3.5 py-2 text-center">
                          <div className="text-xl font-black text-emerald-400 leading-none">
                            {clip.virality.overall}
                          </div>
                          <div className="text-[10px] uppercase tracking-wider text-emerald-300 mt-0.5">
                            Virality
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        {[
                          ["Hook", clip.virality.hook_strength],
                          ["Value", clip.virality.emotional_value],
                          ["Clarity", clip.virality.standalone_clarity],
                          ["Pacing", clip.virality.pacing_retention],
                        ].map(([label, score]) => (
                          <div
                            key={label}
                            className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5"
                          >
                            <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                              <span>{label}</span>
                              <span className="font-semibold text-slate-200">
                                {score}/99
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-indigo-400"
                                style={{ width: `${score}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <p className="text-xs text-slate-300 bg-slate-950/60 rounded-xl p-3 border border-slate-800/70">
                        <span className="font-semibold text-amber-300">
                          Why it works:{" "}
                        </span>
                        {clip.why_viral}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {clip.operations_applied.map((op) => (
                          <span
                            key={op}
                            className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700"
                          >
                            ✓ {op}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
