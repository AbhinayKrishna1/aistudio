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
    setSplitPct(Math.max(12, Math.min(88, pct)));
  }

  return (
    <div
      ref={containerRef}
      onMouseDown={(e) => {
        setDragging(true);
        updateFromClientX(e.clientX);
      }}
      onMouseMove={(e) => {
        if (dragging) updateFromClientX(e.clientX);
      }}
      onMouseUp={() => setDragging(false)}
      onMouseLeave={() => setDragging(false)}
      onTouchMove={(e) => {
        if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
      }}
      className="relative w-full max-w-4xl mx-auto h-[420px] sm:h-[460px] rounded-2xl overflow-hidden border border-white/[0.09] bg-[#111114] select-none cursor-ew-resize shadow-2xl"
    >
      {/* RIGHT LAYER: AFTER (9:16 Reframed + Captions) */}
      <div className="absolute inset-0 bg-[#0D0D10] flex items-center justify-center p-5">
        <div className="relative h-full aspect-[9/16] rounded-xl overflow-hidden border border-white/15 shadow-2xl">
          <video
            src="/showcase/short-founder.mp4"
            autoPlay
            loop
            muted
            playsInline
            style={{ filter: "contrast(1.08) saturate(1.15)" }}
            className="w-full h-full object-cover object-[24%_center]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/80" />

          <div className="absolute top-3 inset-x-3 flex items-center justify-between">
            <span className="px-2 py-0.5 rounded bg-black/75 border border-white/15 text-[11px] font-semibold text-emerald-400 tabular-nums">
              99 score
            </span>
            <span className="px-2 py-0.5 rounded bg-black/75 text-[10px] font-medium text-zinc-200">
              9:16 Reframed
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

        <div className="hidden sm:flex absolute top-5 right-5 px-3 py-1 rounded-md bg-zinc-900/90 border border-white/10 text-xs font-medium text-zinc-200">
          ClipForge output · 74% avg. completion
        </div>
      </div>

      {/* LEFT LAYER: BEFORE (Raw 16:9 Source) */}
      <div
        style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        className="absolute inset-0 bg-[#09090B] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-xl aspect-video rounded-xl overflow-hidden border border-white/10 relative opacity-80 grayscale-[35%]">
          <video
            src="/showcase/podcast-wide.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-black/80 text-[11px] font-mono text-zinc-400">
            raw_recording.mp4 · unedited 16:9
          </div>
        </div>

        <div className="hidden sm:flex absolute top-5 left-5 px-3 py-1 rounded-md bg-zinc-900/90 border border-white/10 text-xs font-medium text-zinc-400">
          Raw recording · 28% avg. completion
        </div>
      </div>

      {/* Divider Handle */}
      <div
        style={{ left: `${splitPct}%` }}
        className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-white/80 z-20 flex items-center justify-center"
      >
        <div className="h-9 w-9 rounded-full bg-zinc-100 text-zinc-950 shadow-lg flex items-center justify-center">
          <MoveHorizontal className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
