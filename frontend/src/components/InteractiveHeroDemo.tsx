"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type DemoStyle = "emerald" | "neon" | "glass";
type DemoLang = "en" | "es" | "hi" | "ja";

const DEMO_LANG_DATA: Record<
  DemoLang,
  {
    label: string;
    badge: string;
    hook: string;
    words: string[];
    brollMetric: string;
  }
> = {
  en: {
    label: "English",
    badge: "ORIGINAL • EN",
    hook: "THE 3-SECOND SCROLL-STOP RULE",
    words: ["RETENTION", "JUMPED", "FROM", "38%", "TO", "74%", "OVERNIGHT!"],
    brollMetric: "+94% Viewer Retention Lift",
  },
  es: {
    label: "Español",
    badge: "AI DUB • ES",
    hook: "LA REGLA VIRAL DE 3 SEGUNDOS",
    words: ["LA", "RETENCIÓN", "SUBIÓ", "DEL", "38%", "AL", "74%!"],
    brollMetric: "+94% Retención de Audiencia",
  },
  hi: {
    label: "हिन्दी",
    badge: "AI DUB • HI",
    hook: "3-सेकंड स्क्रॉल-स्टॉप नियम",
    words: ["व्यूअर", "रिटेंशन", "38%", "से", "बढ़कर", "74%", "हुआ!"],
    brollMetric: "+94% दर्शक रिटेंशन ग्रोथ",
  },
  ja: {
    label: "日本語",
    badge: "AI DUB • JA",
    hook: "視聴維持率2倍！3秒の法則",
    words: ["視聴維持率が", "38%から", "74%へ", "一気に", "急上昇", "しました！"],
    brollMetric: "+94% 視聴維持率アップ",
  },
};

export default function InteractiveHeroDemo() {
  const [style, setStyle] = useState<DemoStyle>("emerald");
  const [lang, setLang] = useState<DemoLang>("en");
  const [showBroll, setShowBroll] = useState(true);
  const [jumpCutOn, setJumpCutOn] = useState(true);
  const [activeSpeaker, setActiveSpeaker] = useState<"left" | "right">("right");
  const [wordIdx, setWordIdx] = useState(0);

  const currentLang = DEMO_LANG_DATA[lang];

  // Cycle animated word-by-word highlight
  useEffect(() => {
    const timer = setInterval(() => {
      setWordIdx((prev) => (prev + 1) % currentLang.words.length);
    }, 520);
    return () => clearInterval(timer);
  }, [currentLang.words.length]);

  // Smoothly alternate active speaker focus every 4.2s
  useEffect(() => {
    const speakerTimer = setInterval(() => {
      setActiveSpeaker((prev) => (prev === "right" ? "left" : "right"));
    }, 4200);
    return () => clearInterval(speakerTimer);
  }, []);

  const pillClasses =
    style === "emerald"
      ? "bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/40"
      : style === "neon"
      ? "bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-white shadow-lg shadow-fuchsia-500/40"
      : "bg-sky-400/90 text-slate-950 shadow-lg shadow-sky-400/30";

  // Show 3-word window around active word
  const groupStart = Math.floor(wordIdx / 3) * 3;
  const visibleWords = currentLang.words.slice(groupStart, groupStart + 3);

  return (
    <div className="relative rounded-[28px] border border-slate-800/90 bg-slate-950/75 p-4 sm:p-6 lg:p-8 backdrop-blur-2xl shadow-[0_24px_90px_-20px_rgba(79,70,229,0.35)]">
      {/* Top Window Chrome & Interactive Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-full bg-rose-500/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
          <span className="ml-2 text-xs font-mono text-slate-400">
            clipforge://multimodal-dag/live-simulator
          </span>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Caption Preset Selector */}
          <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-slate-800 text-xs">
            {(
              [
                ["emerald", "Hormozi Pop"],
                ["neon", "Neon Cyber"],
                ["glass", "Exec Glass"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStyle(key)}
                className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                  style === key
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Language Dubbing Selector */}
          <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-slate-800 text-xs">
            {(["en", "es", "hi", "ja"] as const).map((code) => (
              <button
                key={code}
                onClick={() => {
                  setLang(code);
                  setWordIdx(0);
                }}
                className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                  lang === code
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {DEMO_LANG_DATA[code].label}
              </button>
            ))}
          </div>

          {/* B-Roll & Jump-Cut Pills */}
          <button
            onClick={() => setShowBroll(!showBroll)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
              showBroll
                ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-300"
                : "border-slate-800 bg-slate-900 text-slate-400"
            }`}
          >
            {showBroll ? "✓ AI B-Roll On" : "AI B-Roll Off"}
          </button>

          <button
            onClick={() => setJumpCutOn(!jumpCutOn)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
              jumpCutOn
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : "border-slate-800 bg-slate-900 text-slate-400"
            }`}
          >
            {jumpCutOn ? "✓ Jump-Cut (-4.8s)" : "Raw Pauses"}
          </button>
        </div>
      </div>

      {/* Main Simulator Stage: 16:9 Source -> Animated DAG -> 9:16 Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-center">
        {/* Left: 16:9 Source Monitor with Live EMA Speaker Tracking Crop Reticle */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              SOURCE STREAM (16:9 • 4K RAW PODCAST)
            </span>
            <button
              onClick={() =>
                setActiveSpeaker(activeSpeaker === "left" ? "right" : "left")
              }
              className="text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
            >
              Switch Active Speaker Focus ⇄
            </button>
          </div>

          {/* Simulated 16:9 Studio Canvas */}
          <div className="relative aspect-video rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-[#0d1428] to-slate-950 overflow-hidden p-4 flex items-center justify-around">
            {/* Subtle background studio grid */}
            <div className="absolute inset-0 bg-studio-grid opacity-50" />

            {/* Speaker A (Left) */}
            <div
              onClick={() => setActiveSpeaker("left")}
              className={`relative z-10 flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-500 cursor-pointer ${
                activeSpeaker === "left" ? "scale-105 opacity-100" : "opacity-55"
              }`}
            >
              <div
                className={`h-20 w-20 sm:h-24 sm:w-24 rounded-full flex items-center justify-center bg-gradient-to-tr from-sky-600 to-indigo-500 border-2 ${
                  activeSpeaker === "left"
                    ? "border-cyan-300 shadow-[0_0_30px_rgba(56,189,248,0.45)]"
                    : "border-slate-700"
                }`}
              >
                <span className="text-xl font-bold text-white">AX</span>
              </div>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-slate-700 text-slate-200">
                Alex • Host
              </span>
            </div>

            {/* Speaker B (Right) */}
            <div
              onClick={() => setActiveSpeaker("right")}
              className={`relative z-10 flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-500 cursor-pointer ${
                activeSpeaker === "right"
                  ? "scale-105 opacity-100"
                  : "opacity-55"
              }`}
            >
              <div
                className={`h-20 w-20 sm:h-24 sm:w-24 rounded-full flex items-center justify-center bg-gradient-to-tr from-purple-600 to-pink-500 border-2 ${
                  activeSpeaker === "right"
                    ? "border-purple-300 shadow-[0_0_30px_rgba(192,132,252,0.5)]"
                    : "border-slate-700"
                }`}
              >
                <span className="text-xl font-bold text-white">MY</span>
              </div>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-slate-700 text-slate-200">
                Maya • AI Founder
              </span>
            </div>

            {/* Dynamic EMA 9:16 Tracking Bounding Box */}
            <div
              style={{
                left: activeSpeaker === "left" ? "13%" : "56%",
              }}
              className="pointer-events-none absolute top-3 bottom-3 w-[31%] rounded-xl border-2 border-indigo-400 bg-indigo-500/10 shadow-[0_0_40px_rgba(99,102,241,0.3)] transition-all duration-700 ease-out flex flex-col justify-between p-2"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-indigo-200 bg-indigo-950/85 px-1.5 py-0.5 rounded">
                <span>9:16 EMA</span>
                <span>99.2%</span>
              </div>
              <div className="text-[10px] font-mono text-center text-emerald-300 bg-slate-950/80 rounded py-0.5">
                FACE LOCK
              </div>
            </div>
          </div>

          {/* Acoustic Waveform + Dead-Air Pruning Visualizer */}
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-slate-400">
                AUDIO STEM + SILERO VAD TIMELINE
              </span>
              <span className="text-emerald-400 font-medium">
                {jumpCutOn
                  ? "⚡ 4 Silent Gaps & 3 'Um/Uh' Tokens Stripped"
                  : "Showing Uncut Waveform"}
              </span>
            </div>
            <div className="flex items-center gap-1 h-9">
              {Array.from({ length: 42 }).map((_, i) => {
                const isDeadAir =
                  i === 8 || i === 9 || i === 21 || i === 22 || i === 33;
                if (isDeadAir && jumpCutOn) {
                  return (
                    <div
                      key={i}
                      className="w-1 h-2 rounded-full bg-emerald-500/30 transition-all duration-300"
                      title="Trimmed silence"
                    />
                  );
                }
                if (isDeadAir && !jumpCutOn) {
                  return (
                    <div
                      key={i}
                      className="flex-1 h-7 rounded bg-rose-500/25 border border-rose-500/40 transition-all duration-300"
                      title="Dead air gap"
                    />
                  );
                }
                const barH = 28 + ((i * 19) % 70);
                return (
                  <div
                    key={i}
                    style={{ height: `${barH}%` }}
                    className={`flex-1 rounded-full transition-all duration-300 ${
                      i % 5 === wordIdx % 5
                        ? "bg-indigo-400"
                        : "bg-slate-700/80"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Center Connector Arrow (Desktop) */}
        <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center gap-2">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/40 flex items-center justify-center text-indigo-300 font-bold shadow-lg shadow-indigo-500/20 animate-pulse">
            →
          </div>
          <span className="text-[10px] font-mono text-slate-400 text-center">
            1-PASS DAG
          </span>
        </div>

        {/* Right: Live 9:16 Vertical Phone Preview */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[285px] aspect-[9/16] rounded-[30px] border-[3px] border-slate-700/90 bg-gradient-to-b from-[#161f3d] via-[#0d1326] to-[#070a14] p-3.5 relative overflow-hidden shadow-[0_20px_70px_-10px_rgba(168,85,247,0.35)] flex flex-col justify-between">
            {/* Top Status & Hook Banner */}
            <div className="space-y-2.5 relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  97 VIRALITY
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/25 text-purple-200 border border-purple-400/30">
                  {currentLang.badge}
                </span>
              </div>

              {/* Scroll-stop Hook Headline */}
              <div className="rounded-xl bg-slate-950/90 border border-amber-400/60 p-2.5 shadow-lg">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-500 text-white">
                    3S HOOK
                  </span>
                  <span className="text-[10px] text-amber-300 font-mono">
                    1.08× Kinetic Zoom
                  </span>
                </div>
                <p className="text-xs font-extrabold text-amber-200 tracking-tight leading-snug">
                  {currentLang.hook}
                </p>
              </div>

              {/* Conditional AI B-Roll Overlay Card */}
              {showBroll && (
                <div className="rounded-xl bg-slate-900/90 border border-cyan-400/40 p-2.5 space-y-1.5 transition-all duration-300">
                  <div className="flex items-center justify-between text-[9px] font-mono text-cyan-300">
                    <span>AI B-ROLL CUTAWAY</span>
                    <span>AUTO V2</span>
                  </div>
                  <div className="text-[11px] font-semibold text-white">
                    {currentLang.brollMetric}
                  </div>
                  <div className="space-y-1">
                    <div className="h-1.5 w-2/5 rounded-full bg-slate-700" />
                    <div className="h-2 w-11/12 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" />
                  </div>
                </div>
              )}
            </div>

            {/* Center Tracked Speaker Avatar */}
            <div className="my-auto flex flex-col items-center justify-center relative z-10">
              <div
                className={`h-24 w-24 rounded-full flex items-center justify-center border-4 transition-all duration-500 ${
                  activeSpeaker === "right"
                    ? "bg-gradient-to-tr from-purple-600 to-pink-500 border-purple-300/80 shadow-[0_0_40px_rgba(168,85,247,0.5)]"
                    : "bg-gradient-to-tr from-sky-600 to-indigo-500 border-cyan-300/80 shadow-[0_0_40px_rgba(56,189,248,0.5)]"
                }`}
              >
                <span className="text-2xl font-black text-white">
                  {activeSpeaker === "right" ? "MY" : "AX"}
                </span>
              </div>
            </div>

            {/* Bottom Animated Word-by-Word Captions */}
            <div className="relative z-10 pb-3">
              <div
                className={`rounded-2xl p-2.5 text-center transition-all ${
                  style === "glass"
                    ? "bg-slate-950/75 backdrop-blur-md border border-slate-700/70"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {visibleWords.map((w, idx) => {
                    const globalIdx = groupStart + idx;
                    const isSpoken = globalIdx === wordIdx;
                    return (
                      <span
                        key={`${w}-${idx}`}
                        className={`px-2 py-0.5 rounded-lg text-sm font-black tracking-tight transition-all duration-200 ${
                          isSpoken
                            ? `${pillClasses} -translate-y-1 scale-105`
                            : "text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                        }`}
                      >
                        {w}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 flex justify-center">
                <Link
                  href="/studio"
                  className="text-[11px] font-semibold text-indigo-300 hover:text-white transition"
                >
                  Try with your own video in Studio →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
