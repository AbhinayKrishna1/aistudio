"use client";

import React, { useEffect, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import LiveCaptionRenderer from "@/components/LiveCaptionRenderer";

const COMPARE_WORDS = ["RETENTION", "JUMPED", "FROM", "38%", "TO", "74%"];

export default function BeforeAfterSlider() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 520);
    return () => clearInterval(id);
  }, []);

  function updateFromClientX(clientX: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(10, Math.min(90, pct)));
  }

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Before and after AI video comparison"
        aria-valuemin={10}
        aria-valuemax={90}
        aria-valuenow={Math.round(splitPct)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setSplitPct((p) => Math.max(10, p - 4));
          if (e.key === "ArrowRight") setSplitPct((p) => Math.min(90, p + 4));
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          setDragging(false);
        }}
        className="relative w-full max-w-4xl mx-auto h-[420px] sm:h-[470px] rounded-2xl overflow-hidden border border-white/[0.10] bg-[#111114] select-none cursor-ew-resize shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_28px_70px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
      >
        {/* RIGHT LAYER: AFTER (9:16 Reframed + Live Captions) */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#111116] to-[#09090B] flex items-center justify-center p-5">
          <div className="relative h-full aspect-[9/16] rounded-xl overflow-hidden border border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
            <video
              src="/showcase/short-founder.mp4"
              autoPlay
              loop
              muted
              playsInline
              style={{ filter: "contrast(1.08) saturate(1.14)" }}
              className="w-full h-full object-cover object-[24%_center]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/82" />

            <div className="absolute top-3 inset-x-3 flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-black/80 border border-white/15 text-[11px] font-semibold text-emerald-400 tabular-nums backdrop-blur-sm">
                99 score
              </span>
              <span className="px-2 py-0.5 rounded bg-black/80 border border-white/10 text-[10px] font-mono text-zinc-200 backdrop-blur-sm">
                9:16 LOCK
              </span>
            </div>

            <div className="absolute bottom-6 inset-x-2 flex justify-center">
              <LiveCaptionRenderer
                styleId="mozi_emerald"
                words={COMPARE_WORDS}
                activeWordIndex={tick}
                size="md"
              />
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 absolute top-5 right-5 px-3 py-1.5 rounded-lg bg-zinc-950/90 border border-white/[0.12] text-xs font-medium text-zinc-100 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>ClipForge 9:16 Output · 74% completion</span>
          </div>
        </div>

        {/* LEFT LAYER: BEFORE (Raw 16:9 Source) */}
        <div
          style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)` }}
          className="absolute inset-0 bg-[#09090B] flex items-center justify-center p-6"
        >
          <div className="w-full max-w-xl aspect-video rounded-xl overflow-hidden border border-white/10 relative opacity-80 grayscale-[35%] shadow-xl">
            <video
              src="/showcase/podcast-wide.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-black/85 border border-white/10 text-[11px] font-mono text-zinc-400">
              zoom_master_raw.mp4 · unedited 16:9 · dead air intact
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 absolute top-5 left-5 px-3 py-1.5 rounded-lg bg-zinc-950/90 border border-white/[0.08] text-xs font-medium text-zinc-400 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
            <span>Raw 16:9 Recording · 28% completion</span>
          </div>
        </div>

        {/* Machined Divider Line & Handle */}
        <div
          style={{ left: `${splitPct.toFixed(2)}%` }}
          className="pointer-events-none absolute inset-y-0 -translate-x-1/2 w-[1.5px] bg-gradient-to-b from-white/25 via-white/90 to-white/25 z-20 flex items-center justify-center"
        >
          <div
            className={`h-9 w-9 rounded-full bg-zinc-100 text-zinc-950 shadow-[0_4px_20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,1)] flex items-center justify-center transition-transform duration-150 ${
              dragging ? "scale-110" : "scale-100"
            }`}
          >
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Quick Preset Comparison Snap Controls */}
      <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-500">
        <span>Drag handle or compare:</span>
        {(
          [
            [82, "Raw 16:9"],
            [50, "50 / 50 Split"],
            [18, "9:16 AI Output"],
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={lbl}
            type="button"
            onClick={() => setSplitPct(val)}
            className={`px-2.5 py-1 rounded-md border transition cursor-pointer ${
              Math.abs(splitPct - val) < 8
                ? "border-white/20 bg-zinc-800 text-zinc-100 font-medium"
                : "border-white/[0.07] bg-[#111114] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>
    </div>
  );
}
