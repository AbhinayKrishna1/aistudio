"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Globe2, Pause, Play, Sliders } from "lucide-react";
import LiveCaptionRenderer from "@/components/LiveCaptionRenderer";

type HeroPreset =
  | "mozi_emerald"
  | "beasty_yellow"
  | "ceo_diary_serif"
  | "one_word_slam";
type DubLang = "en" | "es" | "hi" | "ja";

const HERO_LANG_PACK: Record<
  DubLang,
  {
    label: string;
    c1: string[];
    c2: string[];
    c3: string[];
  }
> = {
  en: {
    label: "English",
    c1: ["RETENTION", "JUMPED", "TO", "74%", "IN", "DAYS"],
    c2: ["NEVER", "CUT", "ON", "TEXT", "ALONE"],
    c3: ["REACTIONS", "DRIVE", "3X", "MORE", "SHARES"],
  },
  es: {
    label: "Español",
    c1: ["RETENCIÓN", "SUBIÓ", "AL", "74%", "HOY"],
    c2: ["NUNCA", "CORTES", "SOLO", "TEXTO"],
    c3: ["REACCIONES", "DAN", "3X", "VISTAS"],
  },
  hi: {
    label: "हिन्दी",
    c1: ["रिटेंशन", "सीधा", "74%", "पार", "गया"],
    c2: ["सिर्फ", "टेक्स्ट", "पर", "कट", "मत", "करो"],
    c3: ["असली", "रिएक्शन", "3X", "वायरल"],
  },
  ja: {
    label: "日本語",
    c1: ["視聴維持率", "74%へ", "急上昇"],
    c2: ["文字だけで", "切ると", "失敗する"],
    c3: ["リアルな", "反応が", "3倍拡散"],
  },
};

export default function InteractiveHeroDemo() {
  const [preset, setPreset] = useState<HeroPreset>("mozi_emerald");
  const [lang, setLang] = useState<DubLang>("en");
  const [trackedSide, setTrackedSide] = useState<"left" | "right">("right");
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [tick, setTick] = useState(0);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 520);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setTrackedSide((s) => (s === "right" ? "left" : "right"));
    }, 4500);
    return () => clearInterval(id);
  }, []);

  function togglePlay(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const v = videoRefs.current[id];
    if (!v) return;
    if (v.paused) {
      v.play();
      setPausedMap((m) => ({ ...m, [id]: false }));
    } else {
      v.pause();
      setPausedMap((m) => ({ ...m, [id]: true }));
    }
  }

  const pack = HERO_LANG_PACK[lang];

  const reels = [
    {
      id: "left",
      score: 96,
      videoSrc: "/showcase/short-creator.mp4",
      objPos: "object-[58%_center]",
      words: pack.c2,
      tag: "Silence trimmed · -4.2s",
      cardCls: "border-white/[0.09] hover:border-white/[0.22]",
    },
    {
      id: "center",
      score: 99,
      videoSrc: "/showcase/short-founder.mp4",
      objPos: "object-[24%_center]",
      words: pack.c1,
      tag: "9:16 Speaker Reframe",
      cardCls:
        "border-white/[0.16] hover:border-white/[0.3] shadow-[0_24px_60px_rgba(0,0,0,0.75)]",
    },
    {
      id: "right",
      score: 95,
      videoSrc: "/showcase/short-keynote.mp4",
      objPos: "object-[55%_center]",
      words: pack.c3,
      tag: "Prosody peak lock",
      cardCls: "border-white/[0.09] hover:border-white/[0.22]",
    },
  ];

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5 sm:p-7 space-y-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
      {/* Clean Monochrome Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-medium text-zinc-200">Live output preview</span>
          <span className="hidden sm:inline text-zinc-700">·</span>
          <span className="hidden sm:inline text-zinc-500">
            1h 14m podcast → 12 ranked vertical clips
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-xs">
            <span className="px-2 text-zinc-500 hidden sm:inline-flex items-center gap-1">
              <Sliders className="w-3 h-3" />
            </span>
            {(
              [
                ["mozi_emerald", "Mozi"],
                ["beasty_yellow", "Impact"],
                ["ceo_diary_serif", "Editorial"],
                ["one_word_slam", "1-Word"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setPreset(id)}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  preset === id
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-xs">
            <span className="px-2 text-zinc-500 hidden sm:inline-flex items-center">
              <Globe2 className="w-3 h-3" />
            </span>
            {(["en", "es", "hi", "ja"] as const).map((code) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  lang === code
                    ? "bg-zinc-100 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {HERO_LANG_PACK[code].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Architectural Grid: 16:9 Source Feed -> 3x 9:16 Vertical Shorts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: 16:9 Source Monitor */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-300 tabular-nums">
              Source · 16:9 · 01:14:22
            </span>
            <button
              onClick={() =>
                setTrackedSide(trackedSide === "left" ? "right" : "left")
              }
              className="text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            >
              Switch speaker focus ⇄
            </button>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden border border-white/[0.10] bg-black">
            <video
              src="/showcase/podcast-wide.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <div
              style={{ left: trackedSide === "left" ? "3%" : "65%" }}
              className="pointer-events-none absolute top-2.5 bottom-2.5 w-[32%] rounded-lg border-2 border-emerald-400 bg-emerald-400/[0.04] transition-all duration-700 ease-in-out flex items-end justify-center pb-2"
            >
              <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-black/80 text-zinc-100 border border-white/15">
                {trackedSide === "left" ? "Host" : "Guest"}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#09090B] px-3.5 py-3 flex items-center justify-between text-xs">
            <span className="text-zinc-400">
              Active speaker reframe · Silence trim · Word captions
            </span>
            <span className="tabular-nums font-semibold text-emerald-400">
              10× faster
            </span>
          </div>
        </div>

        {/* Right: 3 Vertical 9:16 Video Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {reels.map((reel, idx) => {
            const isPaused = !!pausedMap[reel.id];
            return (
              <div
                key={reel.id}
                className={`group relative aspect-[9/16] rounded-xl overflow-hidden border bg-zinc-950 transition-all duration-300 hover:-translate-y-1 ${reel.cardCls}`}
              >
                <video
                  ref={(el) => {
                    videoRefs.current[reel.id] = el;
                  }}
                  src={reel.videoSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${reel.objPos}`}
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/85" />

                <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md border border-white/15">
                    <span className="tabular-nums text-xs font-bold text-emerald-400">
                      {reel.score}
                    </span>
                    <span className="text-[10px] text-zinc-400">score</span>
                  </div>

                  <button
                    onClick={(e) => togglePlay(reel.id, e)}
                    className="h-7 w-7 rounded-full bg-black/65 hover:bg-zinc-100 text-white hover:text-zinc-950 flex items-center justify-center backdrop-blur-md border border-white/15 transition cursor-pointer"
                  >
                    {isPaused ? (
                      <Play className="w-3 h-3 fill-current ml-0.5" />
                    ) : (
                      <Pause className="w-3 h-3 fill-current" />
                    )}
                  </button>
                </div>

                {lang !== "en" && (
                  <div className="absolute top-11 left-3 px-2 py-0.5 rounded bg-zinc-900/90 border border-white/15 text-[10px] font-medium text-zinc-200">
                    Dubbed · {pack.label}
                  </div>
                )}

                <div className="absolute inset-x-2.5 bottom-3 space-y-2.5 z-10">
                  <div className="flex justify-center">
                    <LiveCaptionRenderer
                      styleId={preset}
                      words={reel.words}
                      activeWordIndex={tick + idx * 2}
                      size="md"
                    />
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] px-0.5">
                    <span className="text-zinc-400 truncate">{reel.tag}</span>
                    <Link
                      href="/studio"
                      className="text-zinc-100 font-medium hover:underline shrink-0"
                    >
                      Edit →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
