"use client";

import React, { useState } from "react";
import Link from "next/link";
import SpotlightCard from "@/components/SpotlightCard";
import InteractiveHeroDemo from "@/components/InteractiveHeroDemo";
import RoiCalculator from "@/components/RoiCalculator";

const PIPELINE_STAGES = [
  {
    id: "ingest",
    step: "01",
    title: "Ingest & Acoustic Prosody",
    latency: "0.8s / 10m video",
    summary:
      "Streams 16 kHz mono PCM audio immediately while proxy video frames decode in parallel. Computes short-time RMS energy, pitch variance, and laughter/emphasis spikes.",
    code: `{
  "stage": "acoustic_prosody_v2",
  "sample_rate_hz": 16000,
  "excitement_peaks": [
    { "t": 14.2, "rms_norm": 0.94, "event": "vocal_emphasis" },
    { "t": 38.6, "rms_norm": 0.91, "event": "audience_reaction" }
  ],
  "diarization": { "speakers_detected": 2, "overlap_pct": 1.4 }
}`,
  },
  {
    id: "scoring",
    step: "02",
    title: "Gemini Multimodal Scoring",
    latency: "1.9s structured JSON",
    summary:
      "Fuses word-aligned transcripts, acoustic excitement peaks, and 1 fps keyframes inside Gemini 2.5 Flash to score candidate narrative arcs across Hook, Value, Clarity, and Pacing.",
    code: `{
  "clip_id": "cand_01",
  "window_sec": [34.2, 56.8],
  "virality_score": 97,
  "sub_metrics": { "hook": 98, "value": 96, "clarity": 95, "pacing": 98 },
  "hook_banner": "THE 3-SECOND SCROLL-STOP RULE",
  "broll_cue": "Viewer Retention Jump: 38% -> 74%"
}`,
  },
  {
    id: "vad",
    step: "03",
    title: "Jump-Cut & Filler Pruning",
    latency: "0.3s waveform pass",
    summary:
      "Silero VAD + token disfluency pruning removes dead air (>350ms) and 'um/uh' fillers, remapping every subtitle word timestamp onto a compacted timeline with 12ms cosine fades.",
    code: `{
  "remove_fillers": ["um", "uh", "erm"],
  "min_silence_ms": 350,
  "keep_intervals_sec": [[34.20, 39.84], [40.62, 48.10], [48.95, 56.80]],
  "dead_air_saved_sec": 4.82,
  "audio_splice_fade": "12ms_cosine"
}`,
  },
  {
    id: "reframe",
    step: "04",
    title: "EMA 9:16 Speaker Tracking",
    latency: "Real-time 180 fps",
    summary:
      "Tracks active speaker lip/motion centroids and applies Exponential Moving Average (α=0.16) + 7% dead-zone hysteresis so vertical pans look like a human camera operator.",
    code: `{
  "output_aspect": "9:16",
  "resolution": "1080x1920",
  "camera_solver": "ema_deadzone_hysteresis",
  "alpha": 0.16,
  "deadzone_pct": 7.0,
  "opening_hook_zoom": "1.08x -> 1.00x (2.4s ease-out)"
}`,
  },
  {
    id: "encode",
    step: "05",
    title: "Single-Pass Compositing & Dubbing",
    latency: "4× lower GPU COGS",
    summary:
      "Compiles crop, B-roll V2 overlays, animated word-level captions, and stem-separated multilingual AI voice dubbing into a single H.264/AAC encode—zero intermediate temp files.",
    code: `{
  "encoder": "h264_nvenc_single_pass",
  "caption_preset": "hormozi_emerald_pop",
  "dubbing": {
    "enabled": true,
    "targets": ["es-MX", "hi-IN", "ja-JP"],
    "ambient_stem_attenuation_db": -15.0
  }
}`,
  },
];

const MARQUEE_ITEMS = [
  "PODCAST NETWORKS",
  "B2B SAAS MARKETING",
  "MEDIA CONGLOMERATES",
  "CREATOR AGENCIES",
  "VENTURE STUDIOS",
  "KEYNOTE & EVENTS",
  "EDTECH PLATFORMS",
  "GLOBAL BROADCASTERS",
];

export default function EnterpriseLandingPage() {
  const [activeStage, setActiveStage] = useState(0);
  const [annualBilling, setAnnualBilling] = useState(true);

  return (
    <div className="relative min-h-screen bg-[#040711] text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200 overflow-hidden">
      {/* Ambient Dynamic Aurora Light Fields */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="animate-aurora absolute -top-44 left-[8%] h-[520px] w-[520px] rounded-full bg-indigo-600/20 blur-[135px]" />
        <div className="animate-aurora-delayed absolute top-[18%] right-[6%] h-[460px] w-[460px] rounded-full bg-purple-600/18 blur-[140px]" />
        <div className="animate-aurora absolute bottom-[-10%] left-[32%] h-[440px] w-[540px] rounded-full bg-cyan-500/12 blur-[140px]" />
        <div className="absolute inset-0 bg-studio-grid opacity-65" />
      </div>

      {/* Sticky Enterprise Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#040711]/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center font-black text-sm text-slate-950 shadow-lg shadow-indigo-500/25">
              CF
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              ClipForge <span className="text-indigo-400">AI</span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 ml-2 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SOC2 Ready • 99.98% SLA
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-7 text-sm text-slate-300">
            <a href="#capabilities" className="hover:text-white transition">
              Capabilities
            </a>
            <a href="#pipeline" className="hover:text-white transition">
              DAG Architecture
            </a>
            <a href="#roi" className="hover:text-white transition">
              ROI Calculator
            </a>
            <a href="#pricing" className="hover:text-white transition">
              Enterprise Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/studio"
              className="hidden sm:inline-flex text-xs font-medium text-slate-300 hover:text-white transition px-3 py-2"
            >
              Live Demo
            </Link>
            <Link
              href="/studio"
              className="btn-shimmer px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 transition"
            >
              Launch AI Studio →
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 text-center space-y-8">
          {/* Announcement Pill */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-indigo-500/35 bg-indigo-950/40 backdrop-blur-md text-xs text-indigo-200 shadow-lg shadow-indigo-500/10 hover:border-indigo-400/60 transition">
            <span className="px-2 py-0.5 rounded-full bg-indigo-500 text-[10px] font-bold uppercase tracking-wider text-white">
              New v2.4
            </span>
            <span>
              Multimodal Gemini Virality Engine + Stem-Separated Voice Dubbing
            </span>
          </div>

          {/* Headline */}
          <h1 className="max-w-5xl mx-auto text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.06] text-white">
            Turn Long-Form Video Into{" "}
            <span className="animate-gradient-text bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
              Global Viral Shorts
            </span>{" "}
            Automatically.
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300/90 leading-relaxed">
            Enterprise-grade multimodal AI that scores narrative hooks, tracks
            active speakers in <code className="text-indigo-300">9:16</code>,
            strips dead air, burns animated word captions, injects semantic
            B-roll, and dubs voices into 28+ languages in a single render pass.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/studio"
              className="btn-shimmer px-7 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 text-sm sm:text-base font-bold text-white shadow-[0_12px_40px_-8px_rgba(99,102,241,0.65)] hover:scale-[1.02] active:scale-[0.99] transition"
            >
              Open Interactive Studio Free →
            </Link>
            <a
              href="#pipeline"
              className="px-7 py-4 rounded-2xl border border-slate-700/90 hover:border-indigo-400/60 bg-slate-900/70 backdrop-blur-md text-sm sm:text-base font-semibold text-slate-200 hover:text-white transition"
            >
              Inspect DAG Architecture
            </a>
          </div>

          {/* Interactive Live Simulator right inside the Hero */}
          <div className="pt-8 text-left">
            <InteractiveHeroDemo />
          </div>
        </section>

        {/* INFINITE MARQUEE + KPI STRIP */}
        <section className="border-y border-slate-800/80 bg-slate-950/60 py-10 space-y-10">
          <div className="overflow-hidden">
            <div className="animate-marquee gap-12 items-center">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 text-xs font-bold tracking-[0.22em] text-slate-500 hover:text-indigo-300 transition whitespace-nowrap"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500/70" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              ["10.4×", "Faster Short-Form Output", "vs. Adobe Premiere + manual subs"],
              ["+94%", "3-Second Scroll-Stop Lift", "with kinetic zoom & AI hook banners"],
              ["<$0.18", "Compute COGS / Source Hr", "via single-pass FFmpeg filtergraph"],
              ["28+", "Neural Voice Dub Languages", "preserving room tone & music stems"],
            ].map(([stat, label, sub]) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-800/70 bg-slate-900/40 p-5 hover:border-indigo-500/40 transition group"
              >
                <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-white via-indigo-200 to-cyan-300 bg-clip-text text-transparent group-hover:scale-[1.03] origin-left transition-transform">
                  {stat}
                </div>
                <div className="text-sm font-semibold text-slate-200 mt-1.5">
                  {label}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">{sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* INTERACTIVE BENTO GRID OF 6 AI VIDEO OPERATIONS */}
        <section
          id="capabilities"
          className="max-w-7xl mx-auto px-6 py-24 space-y-12"
        >
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-indigo-400">
              Composable Multimodal Suite
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
              Six AI Post-Production Engines.{" "}
              <span className="text-slate-400">One Unified Render Pass.</span>
            </h2>
            <p className="text-slate-400 text-base">
              Hover any module below to preview how ClipForge transforms raw
              long-form recordings into high-retention vertical assets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Card 1: Multimodal Virality Scoring (7 cols) */}
            <SpotlightCard
              className="md:col-span-7 p-7 flex flex-col justify-between space-y-6"
              spotlightColor="rgba(99, 102, 241, 0.25)"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  01 • MULTIMODAL DISCOVERY
                </span>
                <h3 className="text-2xl font-bold text-white pt-1">
                  Acoustic Prosody + Gemini Narrative Scoring
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Pure transcript clippers miss laughter, desk slams, and visual
                  reveals. Our engine fuses 16 kHz RMS vocal excitement peaks
                  with LLM story-arc analysis to rank standalone viral moments.
                </p>
              </div>

              {/* Hover-reactive 4-metric score bars */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
                {[
                  ["Opening 3s Hook Strength", "98%", "w-[82%] group-hover:w-[98%] from-indigo-500 to-cyan-400"],
                  ["Standalone Narrative Clarity", "95%", "w-[76%] group-hover:w-[95%] from-purple-500 to-indigo-400"],
                  ["Emotional & Tactical Density", "96%", "w-[79%] group-hover:w-[96%] from-fuchsia-500 to-purple-400"],
                  ["Retention Cadence & Pacing", "97%", "w-[80%] group-hover:w-[97%] from-emerald-500 to-teal-300"],
                ].map(([label, score, barCls]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{label}</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {score}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${barCls}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Card 2: Smart 9:16 Active Speaker Reframing (5 cols) */}
            <SpotlightCard
              className="md:col-span-5 p-7 flex flex-col justify-between space-y-6"
              spotlightColor="rgba(56, 189, 248, 0.24)"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  02 • CINEMA VISION
                </span>
                <h3 className="text-2xl font-bold text-white pt-1">
                  EMA-Smoothed 9:16 Speaker Tracking
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Dead-zone hysteresis prevents robotic frame jitter—gliding
                  smoothly only when the active speaker shifts across the studio.
                </p>
              </div>

              {/* Hover slides the 9:16 tracking frame from Speaker 1 to Speaker 2 */}
              <div className="relative h-40 rounded-2xl border border-slate-800 bg-slate-950/90 overflow-hidden flex items-center justify-around px-6">
                <div className="h-14 w-14 rounded-full bg-sky-500/30 border border-sky-400 flex items-center justify-center text-xs font-bold text-sky-200">
                  HOST
                </div>
                <div className="h-14 w-14 rounded-full bg-purple-500/30 border border-purple-400 flex items-center justify-center text-xs font-bold text-purple-200">
                  GUEST
                </div>
                <div className="absolute top-2.5 bottom-2.5 left-[14%] group-hover:left-[54%] w-[32%] rounded-xl border-2 border-cyan-400 bg-cyan-400/10 shadow-[0_0_30px_rgba(34,211,238,0.3)] transition-all duration-700 ease-in-out flex items-end justify-center pb-1.5">
                  <span className="text-[9px] font-mono text-cyan-200 bg-slate-950/90 px-1.5 py-0.5 rounded">
                    9:16 TRACK
                  </span>
                </div>
              </div>
            </SpotlightCard>

            {/* Card 3: Jump-Cut Silence & Filler Removal (4 cols) */}
            <SpotlightCard
              className="md:col-span-4 p-7 flex flex-col justify-between space-y-6"
              spotlightColor="rgba(16, 185, 129, 0.22)"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  03 • AUTO JUMP-CUT
                </span>
                <h3 className="text-xl font-bold text-white pt-1">
                  Silence &amp; Disfluency Pruner
                </h3>
                <p className="text-sm text-slate-400">
                  Hover to collapse dead pauses (&gt;350ms) and &ldquo;um/uh&rdquo;
                  fillers with click-free cosine crossfades.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 flex items-center gap-1.5 h-24">
                <div className="flex-1 h-12 rounded-lg bg-indigo-500/40 border border-indigo-400/50" />
                <div className="w-10 group-hover:w-0 overflow-hidden transition-all duration-500 h-12 rounded-lg bg-rose-500/30 border border-rose-500/50 group-hover:border-0 flex items-center justify-center text-[10px] font-mono text-rose-200">
                  um..
                </div>
                <div className="flex-1 h-14 rounded-lg bg-indigo-500/40 border border-indigo-400/50" />
                <div className="w-8 group-hover:w-0 overflow-hidden transition-all duration-500 h-12 rounded-lg bg-rose-500/30 border border-rose-500/50 group-hover:border-0 flex items-center justify-center text-[10px] font-mono text-rose-200">
                  0.9s
                </div>
                <div className="flex-1 h-10 rounded-lg bg-emerald-500/40 border border-emerald-400/50" />
              </div>
            </SpotlightCard>

            {/* Card 4: Word-Level Captions (4 cols) */}
            <SpotlightCard
              className="md:col-span-4 p-7 flex flex-col justify-between space-y-6"
              spotlightColor="rgba(217, 70, 239, 0.22)"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30">
                  04 • KINETIC SUBTITLES
                </span>
                <h3 className="text-xl font-bold text-white pt-1">
                  Word-by-Word Karaoke Pop
                </h3>
                <p className="text-sm text-slate-400">
                  Frame-accurate active-word pill highlights positioned safely
                  above TikTok, Reels, and Shorts chrome.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 h-24 flex items-center justify-center gap-2">
                <span className="text-sm font-black text-white">SCALE</span>
                <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-300 text-slate-950 text-sm font-black shadow-lg shadow-emerald-500/30 group-hover:-translate-y-1.5 group-hover:scale-110 transition-transform duration-300">
                  10× FASTER
                </span>
                <span className="text-sm font-black text-white">TODAY</span>
              </div>
            </SpotlightCard>

            {/* Card 5: 3s Hooks & Semantic B-Roll (4 cols) */}
            <SpotlightCard
              className="md:col-span-4 p-7 flex flex-col justify-between space-y-6"
              spotlightColor="rgba(250, 204, 21, 0.20)"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  05 • RETENTION LAYER
                </span>
                <h3 className="text-xl font-bold text-white pt-1">
                  3s Hooks &amp; Semantic B-Roll
                </h3>
                <p className="text-sm text-slate-400">
                  Auto-injects opening headline banners, punch-in zooms, and V2
                  data/stock cutaways during static spans.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5 h-24 flex flex-col justify-center gap-1.5 font-mono text-[10px]">
                <div className="rounded bg-amber-500/20 border border-amber-400/40 px-2 py-1 text-amber-200 w-3/4 group-hover:translate-x-2 transition-transform">
                  V3: 3S HOOK BANNER
                </div>
                <div className="rounded bg-cyan-500/20 border border-cyan-400/40 px-2 py-1 text-cyan-200 w-2/3 self-end group-hover:-translate-x-2 transition-transform">
                  V2: AI B-ROLL OVERLAY
                </div>
                <div className="rounded bg-slate-800 px-2 py-1 text-slate-300 w-full">
                  V1: 9:16 TRACKED CAMERA
                </div>
              </div>
            </SpotlightCard>

            {/* Card 6: Global Stem-Separated Voice Dubbing + Enterprise API (12 cols) */}
            <SpotlightCard
              className="md:col-span-12 p-7 sm:p-9"
              spotlightColor="rgba(168, 85, 247, 0.24)"
              enableTilt={false}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    06 • GLOBAL DISTRIBUTION &amp; REST API
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white pt-1">
                    Stem-Separated Neural Voice Cloning &amp; Multilingual Dubbing
                  </h3>
                  <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                    Split original vocals from room tone and background music,
                    translate idioms with syllable-duration constraints, and
                    synthesize localized speaker voices across Spanish, French,
                    Hindi, Japanese, Portuguese, and Arabic—via Studio UI or
                    webhook-driven REST API.
                  </p>
                </div>

                <div className="lg:col-span-5 flex flex-wrap gap-2.5 justify-start lg:justify-end">
                  {[
                    ["🇺🇸", "English (Source)"],
                    ["🇪🇸", "Español (MX/ES)"],
                    ["🇫🇷", "Français"],
                    ["🇮🇳", "हिन्दी (Devanagari)"],
                    ["🇯🇵", "日本語 (CJK)"],
                    ["🇧🇷", "Português"],
                  ].map(([flag, name]) => (
                    <span
                      key={name}
                      className="px-3.5 py-2 rounded-xl border border-slate-800 hover:border-purple-400/60 bg-slate-950/80 text-xs font-medium text-slate-200 flex items-center gap-2 hover:-translate-y-0.5 transition"
                    >
                      <span>{flag}</span>
                      <span>{name}</span>
                    </span>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          </div>
        </section>

        {/* INTERACTIVE 5-STAGE PIPELINE ARCHITECTURE EXPLORER */}
        <section
          id="pipeline"
          className="border-y border-slate-800/80 bg-slate-950/55 py-24"
        >
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <div className="max-w-3xl space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                Under the Hood
              </span>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                Interactive Multimodal DAG Explorer
              </h2>
              <p className="text-slate-400">
                Inspect how every video job compiles into an intermediate{" "}
                <code className="text-indigo-300">TimelineManifest</code> before
                executing a single lossless FFmpeg encode.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Stage Selector Buttons */}
              <div className="lg:col-span-5 space-y-3">
                {PIPELINE_STAGES.map((s, idx) => {
                  const active = activeStage === idx;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setActiveStage(idx)}
                      className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                        active
                          ? "border-indigo-500 bg-indigo-950/30 shadow-lg shadow-indigo-500/10"
                          : "border-slate-800/90 bg-slate-900/40 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-mono px-2 py-0.5 rounded-md ${
                              active
                                ? "bg-indigo-500 text-white"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {s.step}
                          </span>
                          <span className="font-semibold text-sm sm:text-base text-white">
                            {s.title}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-400">
                          {s.latency}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Stage Inspector Card */}
              <div className="lg:col-span-7 rounded-3xl border border-slate-800 bg-[#070b18] p-6 sm:p-8 space-y-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-xs font-mono text-indigo-400">
                      STAGE {PIPELINE_STAGES[activeStage].step} TELEMETRY
                    </span>
                    <h3 className="text-xl font-bold text-white mt-0.5">
                      {PIPELINE_STAGES[activeStage].title}
                    </h3>
                  </div>
                  <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {PIPELINE_STAGES[activeStage].latency}
                  </span>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {PIPELINE_STAGES[activeStage].summary}
                </p>

                <pre className="rounded-2xl bg-slate-950 border border-slate-800/90 p-4 overflow-x-auto text-xs font-mono text-indigo-200 leading-relaxed">
                  <code>{PIPELINE_STAGES[activeStage].code}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE ROI CALCULATOR */}
        <section id="roi" className="max-w-7xl mx-auto px-6 py-24 space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              Unit Economics &amp; Scale
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
              Calculate Your Team&apos;s Production ROI
            </h2>
            <p className="text-slate-400">
              Adjust your monthly recording hours and target languages to model
              post-production hours and agency spend eliminated.
            </p>
          </div>

          <RoiCalculator />
        </section>

        {/* ENTERPRISE PRICING TIERS */}
        <section
          id="pricing"
          className="border-t border-slate-800/80 bg-slate-950/40 py-24"
        >
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-3">
                <span className="text-xs font-mono uppercase tracking-widest text-purple-400">
                  Transparent Cloud &amp; API Tiers
                </span>
                <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                  Built for Solo Creators to Media Enterprises
                </h2>
              </div>

              {/* Billing Toggle */}
              <div className="inline-flex items-center rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5 self-start">
                <button
                  onClick={() => setAnnualBilling(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    !annualBilling
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setAnnualBilling(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                    annualBilling
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <span>Annual</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-200">
                    -20%
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Creator Tier */}
              <SpotlightCard className="p-8 flex flex-col justify-between space-y-8">
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-slate-300">
                    Creator Studio
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">
                      ${annualBilling ? 29 : 36}
                    </span>
                    <span className="text-sm text-slate-400">/ month</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Ideal for podcasters, founders, and YouTube creators scaling
                    daily vertical shorts.
                  </p>
                  <ul className="space-y-2.5 pt-4 text-xs text-slate-300 border-t border-slate-800">
                    <li>✓ 15 hours of source video / month</li>
                    <li>✓ Multimodal Gemini Virality Scoring</li>
                    <li>✓ Smart 9:16 Speaker Tracking &amp; Jump-Cuts</li>
                    <li>✓ All 3 Animated Word Caption Presets</li>
                    <li>✓ 1080p MP4 Export (Zero Watermarks)</li>
                  </ul>
                </div>
                <Link
                  href="/studio"
                  className="w-full py-3 rounded-xl border border-slate-700 hover:border-indigo-400 text-center text-xs font-semibold text-white transition"
                >
                  Start Free in Studio
                </Link>
              </SpotlightCard>

              {/* Growth Team Tier (Highlighted) */}
              <SpotlightCard
                className="p-8 flex flex-col justify-between space-y-8 border-indigo-500/60 shadow-[0_20px_70px_-15px_rgba(99,102,241,0.35)]"
                spotlightColor="rgba(129, 140, 248, 0.28)"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-indigo-300">
                      Growth &amp; Agency
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500 text-white">
                      Most Popular
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">
                      ${annualBilling ? 79 : 99}
                    </span>
                    <span className="text-sm text-slate-400">/ month</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    For multi-channel teams publishing localized shorts across
                    global markets.
                  </p>
                  <ul className="space-y-2.5 pt-4 text-xs text-slate-200 border-t border-slate-800">
                    <li>✓ 60 hours of source video / month</li>
                    <li>✓ Stem-Separated AI Voice Dubbing (28+ langs)</li>
                    <li>✓ 3s Hook Banners &amp; Live AI B-Roll Cutaways</li>
                    <li>✓ Custom Brand Kits, Fonts &amp; Team Workspaces</li>
                    <li>✓ Priority GPU Render Queue + Webhooks</li>
                  </ul>
                </div>
                <Link
                  href="/studio"
                  className="btn-shimmer w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 text-center text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition"
                >
                  Launch Growth Trial →
                </Link>
              </SpotlightCard>

              {/* Enterprise Tier */}
              <SpotlightCard className="p-8 flex flex-col justify-between space-y-8">
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-cyan-300">
                    Enterprise &amp; Media API
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">Custom</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Dedicated GPU worker pools and programmatic DAG APIs for
                    broadcasters and SaaS platforms.
                  </p>
                  <ul className="space-y-2.5 pt-4 text-xs text-slate-300 border-t border-slate-800">
                    <li>✓ Unlimited hours + Dedicated L4/H100 Workers</li>
                    <li>✓ Bring-Your-Own S3 / GCS Bucket &amp; VPC Peering</li>
                    <li>✓ Zero Data Retention Mode &amp; SOC2 Type II</li>
                    <li>✓ SAML SSO, RBAC &amp; Custom Retention Models</li>
                    <li>✓ 99.99% Uptime SLA &amp; Solutions Architect</li>
                  </ul>
                </div>
                <Link
                  href="/studio"
                  className="w-full py-3 rounded-xl border border-slate-700 hover:border-cyan-400 text-center text-xs font-semibold text-white transition"
                >
                  Explore Studio &amp; API
                </Link>
              </SpotlightCard>
            </div>
          </div>
        </section>

        {/* FINAL CTA BANNER */}
        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="relative overflow-hidden rounded-[32px] border border-indigo-500/40 bg-gradient-to-br from-indigo-950/80 via-slate-950 to-purple-950/70 p-10 sm:p-16 text-center space-y-6 shadow-2xl">
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-3xl mx-auto">
              Ready to Turn Every Recording Into a Global Growth Engine?
            </h2>
            <p className="text-slate-300 max-w-xl mx-auto text-sm sm:text-base">
              Test the full multimodal pipeline right now with your own video or
              our built-in Founder Podcast studio sample.
            </p>
            <div className="pt-2">
              <Link
                href="/studio"
                className="btn-shimmer inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-white text-slate-950 font-black text-sm sm:text-base hover:bg-indigo-50 transition shadow-xl"
              >
                Enter ClipForge AI Studio →
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Enterprise Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-[#03050c] py-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center font-black text-[10px] text-slate-950">
              CF
            </div>
            <span className="font-semibold text-slate-300">ClipForge AI</span>
            <span>• Multimodal Video Operations Engine</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#capabilities" className="hover:text-slate-300 transition">
              Capabilities
            </a>
            <a href="#pipeline" className="hover:text-slate-300 transition">
              Architecture
            </a>
            <Link href="/studio" className="hover:text-indigo-400 transition">
              Launch Studio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
