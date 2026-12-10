"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  CAPTION_CATEGORIES,
  CAPTION_STYLES,
  CaptionCategory,
} from "@/lib/captionStyles";
import { COLOR_GRADE_LUTS, SHORT_VIDEO_STYLES } from "@/lib/videoStyles";
import LiveCaptionRenderer from "@/components/LiveCaptionRenderer";
import ShortVideoStage from "@/components/ShortVideoStage";

const DEMO_WORDS = [
  "TURN",
  "ONE",
  "PODCAST",
  "INTO",
  "VIRAL",
  "SHORTS",
  "TODAY",
];

interface StylesWallShowcaseProps {
  mode?: "landing" | "studio";
  selectedCaptionId?: string;
  selectedVideoStyleId?: string;
  selectedLutId?: string;
  onSelectCaption?: (id: string) => void;
  onSelectVideoStyle?: (id: string) => void;
  onSelectLut?: (id: string) => void;
}

export default function StylesWallShowcase({
  mode = "landing",
  selectedCaptionId: controlledCaptionId,
  selectedVideoStyleId: controlledVideoStyleId,
  selectedLutId: controlledLutId,
  onSelectCaption,
  onSelectVideoStyle,
  onSelectLut,
}: StylesWallShowcaseProps) {
  const [category, setCategory] = useState<CaptionCategory>("All");
  const [search, setSearch] = useState("");
  const [internalCaption, setInternalCaption] = useState("mozi_emerald");
  const [internalVideoStyle, setInternalVideoStyle] =
    useState("full_speaker_9_16");
  const [internalLut, setInternalLut] = useState("raw");
  const [tick, setTick] = useState(0);

  const activeCaption = controlledCaptionId ?? internalCaption;
  const activeVideoStyle = controlledVideoStyleId ?? internalVideoStyle;
  const activeLut = controlledLutId ?? internalLut;

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 520);
    return () => clearInterval(timer);
  }, []);

  function pickCaption(id: string) {
    setInternalCaption(id);
    onSelectCaption?.(id);
  }

  function pickVideoStyle(id: string) {
    setInternalVideoStyle(id);
    onSelectVideoStyle?.(id);
  }

  function pickLut(id: string) {
    setInternalLut(id);
    onSelectLut?.(id);
  }

  const filteredStyles = CAPTION_STYLES.filter((s) => {
    const matchCat = category === "All" || s.category === category;
    const matchSearch =
      !search.trim() ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-8">
      {/* Live Preview Stage + 12 Video Framing Styles & 6 LUTs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#141418] to-[#0F0F12] p-5 sm:p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_50px_rgba(0,0,0,0.6)]">
        <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-3.5 bg-[#09090B] rounded-xl p-5 border border-white/[0.07]">
          <ShortVideoStage
            videoUrl="/showcase/short-founder.mp4"
            secondaryVideoUrl="/showcase/podcast-wide.mp4"
            videoStyleId={activeVideoStyle}
            captionStyleId={activeCaption}
            lutId={activeLut}
            words={DEMO_WORDS}
            activeWordIndex={tick}
            progressPct={((tick % 7) / 6) * 100}
            muted={true}
          />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121216] border border-white/[0.08] text-[11px] text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-zinc-100 font-medium">
              {CAPTION_STYLES.find((c) => c.id === activeCaption)?.name}
            </span>
            <span className="text-zinc-700">·</span>
            <span>
              {SHORT_VIDEO_STYLES.find((v) => v.id === activeVideoStyle)?.name}
            </span>
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Framing layouts (12)
              </h3>
              <span className="text-xs text-zinc-500">
                Click any frame architecture to preview live
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SHORT_VIDEO_STYLES.map((vs) => {
                const selected = vs.id === activeVideoStyle;
                return (
                  <button
                    key={vs.id}
                    type="button"
                    onClick={() => pickVideoStyle(vs.id)}
                    className={`text-left rounded-xl border p-3 transition-all duration-200 cursor-pointer space-y-1 ${
                      selected
                        ? "border-zinc-200 bg-zinc-800/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.09)]"
                        : "border-white/[0.07] bg-[#09090B] hover:border-white/[0.18] hover:bg-[#0D0D11]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-zinc-100 truncate">
                        {vs.name}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-white/[0.06] text-zinc-400 shrink-0">
                        {vs.aspect}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">
                      {vs.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-zinc-400">
                Cinema color LUTs (6)
              </span>
              {mode === "landing" && (
                <Link
                  href="/studio"
                  className="text-zinc-200 hover:text-white font-medium transition"
                >
                  Customize in Studio →
                </Link>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {COLOR_GRADE_LUTS.map((lut) => (
                <button
                  key={lut.id}
                  type="button"
                  onClick={() => pickLut(lut.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                    activeLut === lut.id
                      ? "border-zinc-200 bg-zinc-800 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                      : "border-white/[0.08] bg-[#09090B] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.18]"
                  }`}
                >
                  {lut.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* All 56 Live Animated Caption Presets */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CAPTION_CATEGORIES.map((cat) => {
              const count =
                cat === "All"
                  ? CAPTION_STYLES.length
                  : CAPTION_STYLES.filter((s) => s.category === cat).length;
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-zinc-100 text-zinc-950 font-semibold shadow-sm"
                      : "bg-[#111114] border border-white/[0.08] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.16]"
                  }`}
                >
                  {cat}{" "}
                  <span className="opacity-65 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${CAPTION_STYLES.length} presets...`}
              className="w-full rounded-lg border border-white/[0.09] bg-[#111114] pl-8 pr-8 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400 transition"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="max-h-[460px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {filteredStyles.map((style, i) => {
            const isSelected = style.id === activeCaption;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => pickCaption(style.id)}
                className={`group rounded-xl border p-3 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-2.5 ${
                  isSelected
                    ? "border-zinc-200 bg-zinc-800/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.09)]"
                    : "border-white/[0.08] bg-[#111114] hover:border-white/[0.20] hover:-translate-y-0.5"
                }`}
              >
                <div className="h-14 w-full rounded-lg bg-[#09090B] border border-white/[0.05] flex items-center justify-center overflow-hidden px-2">
                  <LiveCaptionRenderer
                    styleId={style.id}
                    words={["CREATE", "10X", "FASTER", "NOW"]}
                    activeWordIndex={tick + (i % 4)}
                    size="sm"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-100 truncate">
                      {style.name}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {style.category}
                    </div>
                  </div>
                  {isSelected && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
