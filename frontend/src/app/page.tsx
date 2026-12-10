"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Cpu,
  FileCode2,
  Globe2,
  Link2,
  Plus,
  Scissors,
  TrendingUp,
} from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import AntigravityCanvas from "@/components/AntigravityCanvas";
import MagneticButton from "@/components/MagneticButton";
import RevealOnScroll from "@/components/RevealOnScroll";
import SpotlightCard from "@/components/SpotlightCard";
import InteractiveHeroDemo from "@/components/InteractiveHeroDemo";
import BeforeAfterSlider from "@/components/BeforeAfterSlider";
import RoiCalculator from "@/components/RoiCalculator";
import StylesWallShowcase from "@/components/StylesWallShowcase";
import { CAPTION_STYLES } from "@/lib/captionStyles";
import { detectSocialPlatform } from "@/lib/socialPlatforms";

const SAMPLE_STREAM_CHIPS = [
  {
    label: "Founder Podcast (Ep. 42)",
    url: "https://clipforge.studio/samples/founders-uncut-ep42.mp4",
  },
  {
    label: "AI Product Keynote",
    url: "https://clipforge.studio/samples/ai-keynote-2026.mp4",
  },
  {
    label: "Creator Roundtable",
    url: "https://clipforge.studio/samples/creator-roundtable.mp4",
  },
];

const PIPELINE_STAGES = [
  {
    step: "01",
    icon: Cloud,
    title: "S3 SigV4 & Stream Ingest",
    detail:
      "Zero-copy presigned PUT/GET to AWS S3 or Cloudflare R2, plus SSRF-hardened YouTube, Vimeo & Loom stream demuxing.",
    meta: "< 400ms presign",
  },
  {
    step: "02",
    icon: Cpu,
    title: "16 kHz Prosody & Whisper ASR",
    detail:
      "Extracts mono PCM stems, vocal RMS energy peaks, and speaker-diarized word timestamps via Deepgram, Whisper & Gemini.",
    meta: "Word-accurate",
  },
  {
    step: "03",
    icon: Scissors,
    title: "9:16 EMA Lock & Silence Cut",
    detail:
      "Applies dead-zone smoothed active speaker framing, 12ms cosine jump-cuts over dead air, and 56+ animated caption presets.",
    meta: "60fps compositor",
  },
  {
    step: "04",
    icon: FileCode2,
    title: "Premiere XML & Cloud Sync",
    detail:
      "Delivers H.264 MP4 renders synced back to S3 alongside non-destructive XMEML v5 timelines for Premiere Pro & DaVinci.",
    meta: "XMEML v5 + SRT",
  },
];

const CLIP_ANYTHING_PROMPTS = [
  {
    prompt: "Moments where she shares exact retention numbers",
    matches: 3,
    topScore: 99,
    timecode: "14:22 – 15:00",
    quote:
      "Once we added animated word highlights and smart B-roll cutaways, viewer retention jumped from 38% to 74%.",
    videoSrc: "/showcase/short-founder.mp4",
    objPos: "object-[24%_center]",
    cues: ["Metric mention", "Vocal emphasis peak", "Standalone payoff"],
  },
  {
    prompt: "High-emotion laughter & authentic guest reactions",
    matches: 4,
    topScore: 97,
    timecode: "28:10 – 28:29",
    quote:
      "Genuine studio laughter and unscripted emotional reactions generate 3x higher share rates than scripted hooks.",
    videoSrc: "/showcase/short-keynote.mp4",
    objPos: "object-[55%_center]",
    cues: ["Laughter detected", "Expression peak", "High share velocity"],
  },
  {
    prompt: "Contrarian creator frameworks & studio insights",
    matches: 5,
    topScore: 95,
    timecode: "41:05 – 41:31",
    quote:
      "90% of video tools fail because they read transcripts like a text document and ignore visual energy.",
    videoSrc: "/showcase/short-creator.mp4",
    objPos: "object-[58%_center]",
    cues: ["Contrarian opener", "Gesture shift", "Debate hook"],
  },
];

const TRUST_LOGOS = [
  "FOUNDERS UNCUT",
  "RIVERLINE MEDIA",
  "SIGNAL LABS",
  "APEX PODCASTS",
  "NORTHSTAR VC",
  "VOXEL NETWORK",
  "CREATOR OS",
  "MERIDIAN PRESS",
];

const FAQ_ITEMS = [
  {
    q: "How does ClipForge differ from standard transcript-based clippers?",
    a: "Legacy clippers only slice text transcripts—often cutting mid-gesture or missing visual reveals and laughter. ClipForge fuses acoustic vocal prosody, active speaker face tracking, and universal LLM narrative scoring in a single pass.",
  },
  {
    q: "Can we connect our own AWS S3 / Cloudflare R2 bucket and LLM endpoint?",
    a: "Yes. ClipForge natively supports AWS Signature V4 presigned PUT/GET storage across AWS S3, Cloudflare R2, MinIO, and Wasabi, alongside any OpenAI-compatible LLM Base URL (OpenRouter, OpenAI, Groq, vLLM) or Google Gemini 2.5 Flash.",
  },
  {
    q: "Can our video editors finish sequences in Premiere Pro or DaVinci Resolve?",
    a: "Every clip can be refined inside our browser NLE Studio (word-level transcript cuts, 56+ caption presets, 12 layouts, 6 LUTs) or exported as non-destructive XMEML v5 timelines and SubRip (.srt) files for Adobe Premiere Pro and DaVinci Resolve.",
  },
  {
    q: "What security and governance controls are included for Enterprise teams?",
    a: "Enterprise workspaces include Bring-Your-Own S3/GCS bucket mounting, VPC peering, SAML 2.0 SSO (Okta / Entra ID), role-based access control, immutable audit logs, and Zero Data Retention mode.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [heroUrl, setHeroUrl] = useState("");
  const [selectedPrompt, setSelectedPrompt] = useState(0);
  const [reframeMode, setReframeMode] = useState<"split" | "speaker">("speaker");
  const [silenceTrimmed, setSilenceTrimmed] = useState(false);
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  function handleHeroSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (heroUrl.trim()) {
      router.push(
        `/studio?url=${encodeURIComponent(heroUrl.trim())}&auto=1`
      );
    } else {
      router.push("/studio?demo=1");
    }
  }

  const detectedHeroPlatform = detectSocialPlatform(heroUrl);
  const activePromptItem = CLIP_ANYTHING_PROMPTS[selectedPrompt];

  return (
    <div className="relative min-h-screen bg-[#09090B] text-zinc-100 selection:bg-zinc-700 selection:text-white">
      {/* Restrained Monochrome & Emerald Antigravity Particle Field */}
      <AntigravityCanvas />

      {/* Shared Enterprise Navigation */}
      <SiteNavbar />

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="relative max-w-7xl mx-auto px-6 pt-16 pb-20 space-y-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-architectural-dots opacity-50"
          />

          <div className="relative max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.10] bg-[#121216]/90 backdrop-blur-md text-xs font-medium text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>AI Video Repurposing &amp; Browser NLE Platform</span>
              <span className="text-zinc-600">·</span>
              <span className="font-mono text-[11px] text-zinc-400">
                S3 + LLM Ready
              </span>
            </div>

            <h1 className="heading-display text-4xl sm:text-6xl lg:text-[68px] font-bold text-zinc-50">
              1 long video, 10 viral clips.{" "}
              <span className="block sm:inline text-zinc-500">
                Create 10x faster.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
              Turn podcasts, interviews, and keynotes into publish-ready
              vertical shorts—with 9:16 active speaker reframing,{" "}
              {CAPTION_STYLES.length}+ live caption presets, word-level cutting,
              and non-destructive Premiere XML handoff.
            </p>

            {/* Architectural Command Input Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="max-w-2xl mx-auto pt-1 space-y-3"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border border-white/[0.12] bg-[#121216]/95 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_24px_60px_rgba(0,0,0,0.75)] focus-within:border-zinc-400 transition-colors">
                <div className="flex items-center gap-2.5 flex-1 px-3 py-2 min-w-0">
                  <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={heroUrl}
                    onChange={(e) => setHeroUrl(e.target.value)}
                    placeholder="Paste YouTube, Instagram Reel, TikTok, X, Reddit, or S3 link..."
                    className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                  {detectedHeroPlatform && (
                    <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-medium text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {detectedHeroPlatform.shortBadge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <MagneticButton
                    type="submit"
                    variant="primary"
                    className="h-10 px-4 text-[13px]"
                  >
                    <span>Extract viral Reels</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </MagneticButton>
                  <MagneticButton
                    href="/studio"
                    variant="glass"
                    className="h-10 px-4 text-[13px]"
                  >
                    Upload file
                  </MagneticButton>
                </div>
              </div>

              {/* Supported Social Platforms + 1-Click Sample Streams */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11.5px] text-zinc-500">
                <span className="text-zinc-400">
                  Supports YouTube · IG Reels · TikTok · X · Reddit · Loom:
                </span>
                {SAMPLE_STREAM_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setHeroUrl(chip.url);
                      router.push("/studio?demo=1");
                    }}
                    className="px-2.5 py-0.5 rounded-md border border-white/[0.07] bg-[#111114] hover:border-white/[0.18] text-zinc-300 hover:text-white transition cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </form>

            {/* Production Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 max-w-2xl mx-auto">
              {[
                ["2.4M+", "Vertical shorts rendered"],
                ["< 90 sec", "Avg. episode turnaround"],
                [`${CAPTION_STYLES.length}+`, "Live caption presets"],
                ["99.95%", "Enterprise uptime SLA"],
              ].map(([stat, lbl]) => (
                <div
                  key={lbl}
                  className="rounded-xl border border-white/[0.06] bg-[#0F0F12]/80 px-3 py-2.5 text-center"
                >
                  <div className="tabular-nums text-sm sm:text-base font-bold text-zinc-100">
                    {stat}
                  </div>
                  <div className="text-[11px] text-zinc-500">{lbl}</div>
                </div>
              ))}
            </div>
          </div>

          <RevealOnScroll delayMs={60}>
            <InteractiveHeroDemo />
          </RevealOnScroll>
        </section>

        {/* MASKED EDGE-FADED TRUST MARQUEE */}
        <section className="border-y border-white/[0.07] bg-[#0C0C0F]/85 backdrop-blur-md py-10 space-y-6">
          <p className="text-center text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-500">
            Trusted by production teams at leading podcasts, agencies &amp;
            media networks
          </p>

          <div className="overflow-hidden mask-fade-x max-w-7xl mx-auto">
            <div className="animate-marquee gap-16 items-center">
              {[...TRUST_LOGOS, ...TRUST_LOGOS].map((name, i) => (
                <span
                  key={i}
                  className="text-xs font-semibold tracking-[0.2em] text-zinc-500 hover:text-zinc-200 transition whitespace-nowrap"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ARCHITECTURAL 4-STAGE MULTIMODAL DAG PIPELINE */}
        <section className="max-w-7xl mx-auto px-6 pt-24 pb-8 space-y-12">
          <RevealOnScroll>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2.5">
                <span className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                  End-to-End Architecture
                </span>
                <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                  One composable DAG.{" "}
                  <span className="text-zinc-500">Zero manual handoffs.</span>
                </h2>
              </div>
              <MagneticButton
                href="/docs"
                variant="glass"
                className="h-9 px-4 text-xs self-start md:self-auto"
              >
                Inspect REST &amp; S3 Spec →
              </MagneticButton>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80}>
            <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Animated Horizontal Dataflow Beam on Desktop */}
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-11 left-12 right-12 h-px bg-white/[0.07] overflow-hidden"
              >
                <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent animate-pipeline-beam" />
              </div>

              {PIPELINE_STAGES.map((st) => {
                const Icon = st.icon;
                return (
                  <SpotlightCard key={st.step} className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="h-9 w-9 rounded-lg border border-white/[0.10] bg-[#09090B] flex items-center justify-center text-zinc-100">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-[11px] text-zinc-500">
                        STAGE {st.step}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-zinc-100">
                        {st.title}
                      </h3>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {st.detail}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                      <span className="font-mono text-emerald-400">
                        {st.meta}
                      </span>
                      <span className="text-zinc-600">Automated</span>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          </RevealOnScroll>
        </section>

        {/* BEFORE / AFTER COMPARISON SLIDER & CUSTOMER PROOF */}
        <section className="max-w-7xl mx-auto px-6 pt-20 pb-12 space-y-14">
          <RevealOnScroll>
            <div className="max-w-2xl mx-auto text-center space-y-3">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Interactive Frame Comparison
              </span>
              <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                From flat Zoom recording to{" "}
                <span className="text-zinc-500">publish-ready short.</span>
              </h2>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80}>
            <BeforeAfterSlider />
          </RevealOnScroll>

          <RevealOnScroll delayMs={120}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
              {[
                {
                  metric: "+18.4M",
                  label: "Monthly organic views",
                  quote:
                    "Switching to ClipForge's 9:16 active speaker reframe and Mozi presets doubled our Reels completion rate in two weeks.",
                  author: "Elena Rostova",
                  role: "Head of Video · Founders Uncut",
                },
                {
                  metric: "26 hrs/wk",
                  label: "Saved per editor",
                  quote:
                    "Our team used to spend 6 hours per podcast episode in Premiere. Now we extract 12 shorts and export XML in 3 minutes.",
                  author: "Marcus Vance",
                  role: "Creative Director · Apex Media",
                },
                {
                  metric: "5× reach",
                  label: "Via stem-mixed dubbing",
                  quote:
                    "Launching Spanish, Hindi, and Japanese Shorts channels from our existing archive added 420K subscribers.",
                  author: "Rohan Mehta",
                  role: "VP Growth · Signal Labs",
                },
              ].map((item) => (
                <SpotlightCard key={item.author} className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="tabular-nums text-2xl font-bold text-zinc-100">
                        {item.metric}
                      </div>
                      <div className="text-xs font-medium text-emerald-400">
                        {item.label}
                      </div>
                    </div>
                    <TrendingUp className="w-4 h-4 text-zinc-500" />
                  </div>
                  <p className="text-[13px] text-zinc-400 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <div className="pt-3 border-t border-white/[0.07] text-xs">
                    <div className="font-medium text-zinc-200 flex items-center gap-1.5">
                      {item.author}
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/80" />
                    </div>
                    <div className="text-[11px] text-zinc-500">{item.role}</div>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </RevealOnScroll>
        </section>

        {/* 56+ LIVE CAPTION PRESETS & 12 LAYOUTS */}
        <section
          id="styles-wall"
          className="max-w-7xl mx-auto px-6 py-24 space-y-10"
        >
          <RevealOnScroll>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-2.5">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {CAPTION_STYLES.length} Caption Presets · 12 Framing Layouts ·
                  6 Color LUTs
                </span>
                <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                  Every creator aesthetic,{" "}
                  <span className="text-zinc-500">ready in one click.</span>
                </h2>
              </div>
              <MagneticButton
                href="/studio"
                variant="primary"
                className="h-9 px-4 text-xs shrink-0"
              >
                Open in Studio →
              </MagneticButton>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80}>
            <StylesWallShowcase mode="landing" />
          </RevealOnScroll>
        </section>

        {/* CLIPANYTHING MULTIMODAL SEARCH */}
        <section
          id="clip-anything"
          className="max-w-7xl mx-auto px-6 py-24 space-y-12"
        >
          <RevealOnScroll>
            <div className="max-w-2xl space-y-2.5">
              <span className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                ClipAnything™ Multimodal Search
              </span>
              <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                Query raw footage with{" "}
                <span className="text-zinc-500">natural language.</span>
              </h2>
              <p className="text-zinc-400 text-base leading-relaxed">
                Analyze visual reactions, vocal prosody peaks, and spoken
                narrative together across hours of recordings.
              </p>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={100}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-2.5">
                {CLIP_ANYTHING_PROMPTS.map((item, idx) => {
                  const active = selectedPrompt === idx;
                  return (
                    <button
                      key={item.prompt}
                      type="button"
                      onClick={() => setSelectedPrompt(idx)}
                      className={`w-full text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer space-y-1.5 ${
                        active
                          ? "border-zinc-200 bg-[#16161B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "border-white/[0.08] bg-[#111114] hover:border-white/[0.18]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-[11px] text-zinc-500">
                          PROMPT 0{idx + 1}
                        </span>
                        <span className="tabular-nums font-medium text-emerald-400">
                          {item.matches} matches
                        </span>
                      </div>
                      <p className="text-sm font-medium text-zinc-100">
                        &ldquo;{item.prompt}&rdquo;
                      </p>
                    </button>
                  );
                })}
              </div>

              <SpotlightCard className="lg:col-span-7 p-6">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-5">
                    <div className="aspect-[9/16] max-w-[220px] mx-auto rounded-xl overflow-hidden border border-white/15 relative bg-black shadow-2xl">
                      <video
                        key={activePromptItem.videoSrc}
                        src={activePromptItem.videoSrc}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className={`w-full h-full object-cover ${activePromptItem.objPos}`}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                      <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/80 border border-white/15 text-xs font-bold text-emerald-400 tabular-nums">
                        {activePromptItem.topScore} score
                      </div>
                      <div className="absolute bottom-3 inset-x-3 text-[11px] font-mono text-zinc-300">
                        {activePromptItem.timecode}
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-5">
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-zinc-500">
                        Matched transcript window
                      </span>
                      <p className="text-[15px] font-medium text-zinc-100 leading-relaxed">
                        &ldquo;{activePromptItem.quote}&rdquo;
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {activePromptItem.cues.map((cue) => (
                        <span
                          key={cue}
                          className="px-2.5 py-1 rounded-md bg-[#09090B] border border-white/[0.08] text-xs text-zinc-300"
                        >
                          {cue}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.07] text-center">
                      {[
                        ["98", "Hook"],
                        ["97", "Flow"],
                        ["96", "Value"],
                      ].map(([val, lbl]) => (
                        <div
                          key={lbl}
                          className="rounded-lg bg-[#09090B] border border-white/[0.06] p-2.5"
                        >
                          <div className="tabular-nums text-sm font-semibold text-zinc-100">
                            {val}
                          </div>
                          <div className="text-[11px] text-zinc-500">{lbl}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </div>
          </RevealOnScroll>
        </section>

        {/* CORE CAPABILITIES BENTO */}
        <section
          id="features"
          className="border-t border-white/[0.07] bg-[#0C0C0F]/80 py-24"
        >
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <RevealOnScroll>
              <div className="max-w-2xl space-y-2.5">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Post-Production Engine
                </span>
                <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                  Every edit a pro editor makes,{" "}
                  <span className="text-zinc-500">automated.</span>
                </h2>
              </div>
            </RevealOnScroll>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <SpotlightCard className="lg:col-span-7 p-7 flex flex-col justify-between space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-md">
                    <h3 className="text-lg font-semibold text-zinc-100">
                      AI Reframe &amp; Split-Screen Layout
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      Detects active speakers with dead-zone smoothing—switching
                      cleanly between single-speaker close-ups and 50/50 split
                      screens.
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-xs">
                    <button
                      type="button"
                      onClick={() => setReframeMode("speaker")}
                      className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                        reframeMode === "speaker"
                          ? "bg-zinc-800 text-zinc-100"
                          : "text-zinc-400"
                      }`}
                    >
                      Speaker lock
                    </button>
                    <button
                      type="button"
                      onClick={() => setReframeMode("split")}
                      className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                        reframeMode === "split"
                          ? "bg-zinc-800 text-zinc-100"
                          : "text-zinc-400"
                      }`}
                    >
                      50/50 Split
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-8 relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black">
                    <video
                      src="/showcase/podcast-wide.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    {reframeMode === "speaker" ? (
                      <div className="pointer-events-none absolute top-2.5 bottom-2.5 left-[65%] w-[32%] rounded-lg border-2 border-emerald-400 bg-emerald-400/[0.05]" />
                    ) : (
                      <>
                        <div className="pointer-events-none absolute top-2.5 bottom-2.5 left-[3%] w-[32%] rounded-lg border-2 border-zinc-200 bg-white/[0.05]" />
                        <div className="pointer-events-none absolute top-2.5 bottom-2.5 left-[65%] w-[32%] rounded-lg border-2 border-zinc-200 bg-white/[0.05]" />
                      </>
                    )}
                  </div>

                  <div className="sm:col-span-4 flex justify-center">
                    <div className="w-full max-w-[140px] aspect-[9/16] rounded-xl overflow-hidden border border-white/15 bg-black flex flex-col shadow-xl">
                      {reframeMode === "speaker" ? (
                        <video
                          src="/showcase/podcast-wide.mp4"
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover object-[88%_center]"
                        />
                      ) : (
                        <>
                          <div className="h-1/2 w-full overflow-hidden border-b border-white/20">
                            <video
                              src="/showcase/podcast-wide.mp4"
                              autoPlay
                              loop
                              muted
                              playsInline
                              className="w-full h-full object-cover object-[14%_25%]"
                            />
                          </div>
                          <div className="h-1/2 w-full overflow-hidden">
                            <video
                              src="/showcase/podcast-wide.mp4"
                              autoPlay
                              loop
                              muted
                              playsInline
                              className="w-full h-full object-cover object-[88%_25%]"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard className="lg:col-span-5 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-zinc-100">
                      Silence Pruning &amp; Word Cut
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSilenceTrimmed((v) => !v)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer ${
                        silenceTrimmed
                          ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                          : "bg-[#09090B] border-white/[0.10] text-zinc-300 hover:border-white/[0.2]"
                      }`}
                    >
                      {silenceTrimmed ? "Trimmed ✓" : "Preview trim"}
                    </button>
                  </div>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Toggle or hover to preview automatic dead-air (&gt;350ms)
                    and filler-word removal with 12ms cosine crossfades.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#09090B] p-4 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Waveform compaction</span>
                    <span className="text-emerald-400 font-mono font-medium">
                      {silenceTrimmed ? "-3.8s compacted" : "-18% dead air"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 h-10">
                    <div className="flex-1 h-full rounded bg-zinc-800/90 border border-white/10" />
                    <div
                      className={`${
                        silenceTrimmed
                          ? "w-0 border-0 opacity-0"
                          : "w-11 group-hover:w-0 border group-hover:border-0"
                      } overflow-hidden transition-all duration-500 h-full rounded bg-rose-500/15 border-rose-500/35 flex items-center justify-center text-[10px] font-mono text-rose-300`}
                    >
                      um
                    </div>
                    <div className="flex-1 h-full rounded bg-zinc-800/90 border border-white/10" />
                    <div
                      className={`${
                        silenceTrimmed
                          ? "w-0 border-0 opacity-0"
                          : "w-10 group-hover:w-0 border group-hover:border-0"
                      } overflow-hidden transition-all duration-500 h-full rounded bg-rose-500/15 border-rose-500/35 flex items-center justify-center text-[10px] font-mono text-rose-300`}
                    >
                      0.9s
                    </div>
                    <div className="flex-1 h-full rounded bg-zinc-800/90 border border-white/10" />
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard className="lg:col-span-6 p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-zinc-100">
                    Browser NLE &amp; Command Bar
                  </h3>
                  <span className="kbd-cap">⌘K</span>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Click any spoken word to jump-cut it from the sequence, scrub
                  the 4-lane magnetic timeline, or restyle clips via natural
                  language commands.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    "Transcript word cutting",
                    "⌘K command bar",
                    "Pointer drag scrubbing",
                    "-14 LUFS voice leveling",
                    "Premiere & DaVinci XMEML",
                  ].map((pill) => (
                    <span
                      key={pill}
                      className="px-2.5 py-1 rounded-md bg-[#09090B] border border-white/[0.08] text-zinc-300"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              </SpotlightCard>

              <SpotlightCard className="lg:col-span-6 p-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-zinc-100">
                    Indian Regional &amp; Global Voice Dubbing
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10.5px] font-medium text-emerald-400">
                    11 Indian Languages + Hinglish
                  </span>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Native Devanagari, Dravidian, Eastern Indic, and Romanized
                  Hinglish captions plus stem-separated voice dubbing that
                  preserves original studio acoustics.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["HI", "हिन्दी"],
                    ["HG", "Hinglish"],
                    ["TE", "తెలుగు"],
                    ["TA", "தமிழ்"],
                    ["KN", "ಕನ್ನಡ"],
                    ["ML", "മലയാളം"],
                    ["MR", "मराठी"],
                    ["BN", "বাংলা"],
                    ["GU", "ગુજરાતી"],
                    ["PA", "ਪੰਜਾਬੀ"],
                    ["OR", "ଓଡ଼ିଆ"],
                    ["EN", "English"],
                    ["ES", "Español"],
                    ["JA", "日本語"],
                  ].map(([code, l]) => (
                    <span
                      key={l}
                      className="px-2 py-1 rounded-md bg-[#09090B] border border-white/[0.08] text-[11.5px] text-zinc-200 inline-flex items-center gap-1.5"
                    >
                      <Globe2 className="w-3 h-3 text-zinc-500" />
                      <span className="font-mono text-[10px] text-zinc-500">
                        {code}
                      </span>
                      <span>{l}</span>
                    </span>
                  ))}
                </div>
              </SpotlightCard>
            </div>
          </div>
        </section>

        {/* ENTERPRISE BENCHMARK TABLE */}
        <section className="border-t border-white/[0.07] py-24">
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <RevealOnScroll>
              <div className="max-w-2xl space-y-2.5">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Workflow Comparison
                </span>
                <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                  Built for production scale.
                </h2>
              </div>
            </RevealOnScroll>

            <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111114] shadow-2xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-zinc-400">
                    <th className="py-4 px-6 font-medium">Capability</th>
                    <th className="py-4 px-6 font-medium">Manual NLE</th>
                    <th className="py-4 px-6 font-medium">
                      Text-only clippers
                    </th>
                    <th className="py-4 px-6 font-semibold text-zinc-100 bg-white/[0.03]">
                      ClipForge Enterprise
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                  {[
                    [
                      "Turnaround per 10 shorts",
                      "6–8 hours",
                      "45 mins + fixes",
                      "Under 90 seconds",
                    ],
                    [
                      "Discovery signal",
                      "Manual scrubbing",
                      "Transcript text only",
                      "Audio prosody + vision + LLM",
                    ],
                    [
                      "9:16 speaker framing",
                      "Manual keyframes",
                      "Static center crop",
                      "Dead-zone smoothed face lock",
                    ],
                    [
                      "Cloud storage & LLM",
                      "Local disk",
                      "Locked vendor cloud",
                      "BYO S3 / R2 + Universal LLM Link",
                    ],
                    [
                      "NLE handoff & API",
                      "Native",
                      "Burned MP4 only",
                      "Browser NLE + XMEML + REST API",
                    ],
                  ].map(([cap, manual, legacy, cf]) => (
                    <tr key={cap} className="hover:bg-white/[0.02] transition">
                      <td className="py-4 px-6 font-medium text-zinc-100">
                        {cap}
                      </td>
                      <td className="py-4 px-6 text-zinc-500">{manual}</td>
                      <td className="py-4 px-6 text-zinc-400">{legacy}</td>
                      <td className="py-4 px-6 font-medium text-emerald-400 bg-white/[0.03]">
                        ✓ {cf}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ROI CALCULATOR */}
        <section id="roi" className="max-w-7xl mx-auto px-6 py-24 space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Unit Economics
            </span>
            <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
              Scale output without scaling{" "}
              <span className="text-zinc-500">editing headcount.</span>
            </h2>
          </div>

          <RoiCalculator />
        </section>

        {/* PRICING */}
        <section
          id="pricing"
          className="border-t border-white/[0.07] bg-[#0C0C0F]/80 py-24"
        >
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2">
                <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100">
                  Predictable pricing.
                </h2>
                <p className="text-zinc-400 text-sm">
                  Start free with 90 minutes—upgrade as publishing volume grows.
                </p>
              </div>

              <div className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#111114] p-0.5 self-start text-xs">
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                    !annual ? "bg-zinc-800 text-white" : "text-zinc-400"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className={`px-3 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 cursor-pointer ${
                    annual ? "bg-zinc-100 text-zinc-950 font-semibold" : "text-zinc-400"
                  }`}
                >
                  <span>Annual</span>
                  <span className="text-[10px] font-semibold text-emerald-600">
                    -25%
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <SpotlightCard className="p-8 flex flex-col justify-between space-y-8">
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-zinc-300">
                    Starter
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="tabular-nums text-4xl font-bold text-zinc-100">
                      ${annual ? 15 : 19}
                    </span>
                    <span className="text-sm text-zinc-500">/ mo</span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    For solo creators publishing daily vertical shorts.
                  </p>
                  <ul className="space-y-2.5 pt-4 border-t border-white/[0.07] text-xs text-zinc-300">
                    <li>✓ 150 processing minutes / month</li>
                    <li>✓ ClipAnything™ &amp; Virality Score</li>
                    <li>✓ {CAPTION_STYLES.length}+ live caption presets</li>
                    <li>✓ Silence &amp; filler removal</li>
                    <li>✓ 1080p watermark-free exports</li>
                  </ul>
                </div>
                <MagneticButton
                  href={`/signup?plan=${annual ? "starter_annual" : "starter_monthly"}`}
                  variant="glass"
                  className="w-full h-10 text-xs"
                >
                  Start free trial
                </MagneticButton>
              </SpotlightCard>

              <SpotlightCard className="p-8 flex flex-col justify-between space-y-8 border-white/[0.24]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-100">
                      Pro Team
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-950">
                      Most popular
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="tabular-nums text-4xl font-bold text-zinc-100">
                      ${annual ? 39 : 49}
                    </span>
                    <span className="text-sm text-zinc-500">/ mo</span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    For podcasters, brands, and agencies scaling multi-channel
                    output.
                  </p>
                  <ul className="space-y-2.5 pt-4 border-t border-white/[0.07] text-xs text-zinc-200">
                    <li>✓ 600 processing minutes / month</li>
                    <li>✓ All 12 framing layouts &amp; 6 color LUTs</li>
                    <li>✓ Stem-separated voice dubbing (28+ langs)</li>
                    <li>✓ S3 / R2 cloud sync &amp; team seats</li>
                    <li>✓ Premiere Pro &amp; DaVinci XML export</li>
                  </ul>
                </div>
                <MagneticButton
                  href={`/signup?plan=${annual ? "pro_annual" : "pro_monthly"}`}
                  variant="primary"
                  className="w-full h-10 text-xs"
                >
                  Start 7-day Pro trial
                </MagneticButton>
              </SpotlightCard>

              <SpotlightCard className="p-8 flex flex-col justify-between space-y-8">
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-zinc-300">
                    Enterprise &amp; API
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-zinc-100">
                      Custom
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Dedicated GPU queues, custom storage, and headless APIs for
                    media organizations.
                  </p>
                  <ul className="space-y-2.5 pt-4 border-t border-white/[0.07] text-xs text-zinc-300">
                    <li>✓ Custom volume &amp; dedicated GPU workers</li>
                    <li>✓ REST webhooks &amp; headless clipping API</li>
                    <li>✓ S3 / GCS Bring-Your-Own-Storage</li>
                    <li>✓ SAML SSO, SOC2 &amp; Zero Data Retention</li>
                    <li>✓ Dedicated solutions architect &amp; SLA</li>
                  </ul>
                </div>
                <MagneticButton
                  href="/enterprise"
                  variant="glass"
                  className="w-full h-10 text-xs"
                >
                  Explore Enterprise Architecture
                </MagneticButton>
              </SpotlightCard>
            </div>
          </div>
        </section>

        {/* SMOOTH ANIMATED FAQ ACCORDION */}
        <section id="faq" className="max-w-3xl mx-auto px-6 py-24 space-y-10">
          <div className="text-center space-y-2">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Technical FAQ
            </span>
            <h2 className="heading-section text-3xl font-bold text-zinc-100">
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-xl border transition-colors duration-200 bg-[#111114] overflow-hidden ${
                    isOpen
                      ? "border-white/[0.16]"
                      : "border-white/[0.08] hover:border-white/[0.14]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-zinc-100">
                      {item.q}
                    </span>
                    <Plus
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-45 text-zinc-100" : "rotate-0"
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 pb-4 text-xs sm:text-sm text-zinc-400 leading-relaxed border-t border-white/[0.06] pt-3">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* FINAL ARCHITECTURAL CTA */}
        <section className="max-w-7xl mx-auto px-6 pb-24">
          <SpotlightCard className="px-8 py-16 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.09] bg-[#09090B] text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>90 minutes included free · Instant browser NLE</span>
            </div>
            <h2 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-100 max-w-2xl mx-auto">
              Turn your next recording into 10 viral shorts.
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base max-w-lg mx-auto">
              Connect your S3 bucket and LLM endpoint, or test every capability
              immediately in the browser Studio.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <MagneticButton
                href="/studio?demo=1"
                variant="primary"
                className="h-10 px-6 text-[13px]"
              >
                <span>Get free clips</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton
                href="/studio"
                variant="glass"
                className="h-10 px-6 text-[13px]"
              >
                Open NLE Studio
              </MagneticButton>
            </div>
          </SpotlightCard>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
