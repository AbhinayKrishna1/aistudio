"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Film,
  Pause,
  Play,
  Scissors,
  SkipBack,
  SkipForward,
  Subtitles,
  TrendingUp,
  Volume2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface AiMagneticTimelineProps {
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  words: string[];
  hookHeadline: string;
  brollTopic: string;
  captionStyleName: string;
  silenceSavedSec: number;
  onTogglePlay: () => void;
  onSeekPct: (pct: number) => void;
  onPruneFillers: () => void;
}

export default function AiMagneticTimeline({
  duration,
  currentTime,
  isPlaying,
  words,
  hookHeadline,
  brollTopic,
  captionStyleName,
  silenceSavedSec,
  onTogglePlay,
  onSeekPct,
  onPruneFillers,
}: AiMagneticTimelineProps) {
  const trackAreaRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [mutedAudio, setMutedAudio] = useState(false);

  const safeDur = Math.max(1, duration || 15);
  const progress = Math.max(0, Math.min(1, currentTime / safeDur));

  const waveformBars = useMemo(() => {
    return Array.from({ length: 180 }).map((_, i) => {
      const env =
        0.4 +
        0.3 * Math.sin(i * 0.21) +
        0.22 * Math.cos(i * 0.57) +
        0.14 * Math.sin(i * 1.33);
      if (
        Math.abs(i - 45) <= 1 ||
        Math.abs(i - 98) <= 1 ||
        Math.abs(i - 140) <= 1
      ) {
        return 0.12;
      }
      return Math.max(0.14, Math.min(0.95, Math.abs(env)));
    });
  }, []);

  const captionBlocks = useMemo(() => {
    const count = 6;
    const perBlock = Math.max(1, Math.ceil(words.length / count));
    return Array.from({ length: count }).map((_, idx) => {
      const slice = words.slice(idx * perBlock, (idx + 1) * perBlock);
      return slice.length ? slice.join(" ") : `Segment ${idx + 1}`;
    });
  }, [words]);

  function scrubFromClientX(clientX: number) {
    const el = trackAreaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = (clientX - rect.left) / Math.max(1, rect.width);
    onSeekPct(Math.max(0, Math.min(1, pct)));
  }

  const tickCount = 8;
  const ticks = Array.from({ length: tickCount + 1 }).map((_, i) => {
    const sec = (safeDur / tickCount) * i;
    return `00:${sec.toFixed(1).padStart(4, "0")}`;
  });

  return (
    <section className="h-[192px] shrink-0 border-t border-white/[0.08] bg-[#0C0C0F] flex flex-col select-none">
      {/* 1. PRECISION TIMELINE TOOLBAR (LINEAR / FRAME.IO DENSITY) */}
      <div className="h-10 px-4 border-b border-white/[0.07] bg-[#101013] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={onPruneFillers}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-zinc-800/90 hover:bg-zinc-800 border border-white/[0.08] text-[12px] font-medium text-zinc-200 transition cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5 text-zinc-400" />
            <span>Trim silences</span>
            <span className="tabular-nums text-[11px] text-emerald-400 ml-0.5">
              -{silenceSavedSec}s
            </span>
          </button>

          <span className="hidden md:inline text-[11px] text-zinc-500 pl-1">
            Preset:{" "}
            <span className="text-zinc-300 font-medium">{captionStyleName}</span>
          </span>
        </div>

        {/* Center Transport */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onSeekPct(Math.max(0, progress - 3 / safeDur))}
            className="h-7 w-7 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            title="Back 3s"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onTogglePlay}
            className="h-7 w-7 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center transition cursor-pointer"
            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-zinc-950" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-zinc-950 ml-0.5" />
            )}
          </button>

          <button
            onClick={() => onSeekPct(Math.min(1, progress + 3 / safeDur))}
            className="h-7 w-7 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            title="Forward 3s"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <div className="ml-2 font-mono text-[12px] tabular-nums text-zinc-300">
            <span className="text-zinc-100 font-medium">
              00:{currentTime.toFixed(2).padStart(5, "0")}
            </span>
            <span className="text-zinc-600 mx-1">/</span>
            <span className="text-zinc-500">
              00:{safeDur.toFixed(2).padStart(5, "0")}
            </span>
          </div>
        </div>

        {/* Right Zoom */}
        <div className="hidden sm:flex items-center gap-2 text-zinc-400">
          <ZoomOut className="w-3.5 h-3.5" />
          <input
            type="range"
            min={80}
            max={140}
            value={zoomLevel}
            onChange={(e) => setZoomLevel(Number(e.target.value))}
            className="w-20 accent-zinc-200 cursor-pointer"
          />
          <ZoomIn className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* 2. MULTI-TRACK WORKSPACE */}
      <div className="flex-1 flex min-h-0">
        {/* Left Track Headers (148px — Calm, Clean Monochrome) */}
        <div className="w-[148px] shrink-0 border-r border-white/[0.07] bg-[#0E0E11] flex flex-col text-[11px] font-medium text-zinc-400">
          <div className="h-5 border-b border-white/[0.06] px-3 flex items-center text-[10px] font-mono text-zinc-500">
            TC
          </div>
          <div className="flex-1 border-b border-white/[0.05] px-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-zinc-300">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Retention</span>
            </span>
            <span className="font-mono text-[10px] text-emerald-400">99</span>
          </div>
          <div className="flex-1 border-b border-white/[0.05] px-3 flex items-center gap-2 text-zinc-300">
            <Subtitles className="w-3.5 h-3.5 text-zinc-500" />
            <span>Captions</span>
          </div>
          <div className="flex-1 border-b border-white/[0.05] px-3 flex items-center gap-2 text-zinc-300">
            <Film className="w-3.5 h-3.5 text-zinc-500" />
            <span>Video</span>
          </div>
          <div className="flex-1 px-3 flex items-center justify-between text-zinc-300">
            <span className="flex items-center gap-2">
              <AudioLines className="w-3.5 h-3.5 text-zinc-500" />
              <span>Audio</span>
            </span>
            <button
              onClick={() => setMutedAudio(!mutedAudio)}
              className={`cursor-pointer ${
                mutedAudio ? "text-rose-400" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Scrubbable Timeline Canvas */}
        <div
          ref={trackAreaRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsScrubbing(true);
            scrubFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isScrubbing) scrubFromClientX(e.clientX);
          }}
          onPointerUp={() => setIsScrubbing(false)}
          className="flex-1 relative bg-[#09090B] cursor-ew-resize overflow-hidden flex flex-col"
        >
          {/* Subtle vertical tick lines */}
          <div className="pointer-events-none absolute inset-0 flex justify-between px-3">
            {ticks.map((tc) => (
              <div key={tc} className="h-full w-px bg-white/[0.03]" />
            ))}
          </div>

          {/* Crisp 1.5px White Playhead */}
          <div
            style={{ left: `${progress * 100}%` }}
            className="pointer-events-none absolute inset-y-0 z-30 -translate-x-1/2 flex flex-col items-center"
          >
            <div className="h-2.5 w-2 rounded-[2px] bg-white" />
            <div className="flex-1 w-[1.5px] bg-white" />
          </div>

          {/* Ruler */}
          <div className="h-5 border-b border-white/[0.06] bg-[#0D0D10] px-3 flex items-center justify-between">
            {ticks.map((tc, idx) => (
              <span
                key={idx}
                className="text-[10px] font-mono text-zinc-500 tabular-nums"
              >
                {tc}
              </span>
            ))}
          </div>

          {/* Lane 1: Subtle Emerald Retention Curve */}
          <div className="flex-1 border-b border-white/[0.05] relative px-1 flex items-center">
            <svg
              viewBox="0 0 1000 32"
              preserveAspectRatio="none"
              className="w-full h-6"
            >
              <defs>
                <linearGradient id="retFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path
                d="M0,28 C90,5 160,7 250,15 C340,23 430,4 540,6 C650,8 740,20 840,9 C910,4 960,7 1000,5 L1000,32 L0,32 Z"
                fill="url(#retFill)"
              />
              <path
                d="M0,28 C90,5 160,7 250,15 C340,23 430,4 540,6 C650,8 740,20 840,9 C910,4 960,7 1000,5"
                fill="none"
                stroke="#10B981"
                strokeWidth="1.6"
              />
            </svg>
          </div>

          {/* Lane 2: Monochrome Caption Blocks */}
          <div className="flex-1 border-b border-white/[0.05] px-2 flex items-center gap-1">
            {captionBlocks.map((txt, idx) => {
              const segStart = idx / captionBlocks.length;
              const segEnd = (idx + 1) / captionBlocks.length;
              const isCurrent = progress >= segStart && progress < segEnd;
              return (
                <div
                  key={idx}
                  className={`flex-1 h-6 rounded px-2 flex items-center border text-[10px] font-medium truncate transition-colors ${
                    isCurrent
                      ? "bg-zinc-800 border-zinc-400 text-zinc-100"
                      : "bg-[#131317] border-white/[0.07] text-zinc-400"
                  }`}
                >
                  <span className="truncate">{txt}</span>
                </div>
              );
            })}
          </div>

          {/* Lane 3: Video Clip Bar */}
          <div className="flex-1 border-b border-white/[0.05] px-2 flex items-center">
            <div className="w-full h-6 rounded border border-white/[0.14] bg-[#16161B] flex items-center justify-between overflow-hidden">
              <div className="h-full w-1.5 bg-zinc-400 shrink-0" />
              <div className="flex-1 px-2.5 flex items-center justify-between text-[10px] text-zinc-300 truncate">
                <span className="truncate font-medium">
                  {hookHeadline} — {brollTopic}
                </span>
                <span className="font-mono text-zinc-500 shrink-0 ml-2">
                  1080×1920
                </span>
              </div>
              <div className="h-full w-1.5 bg-zinc-400 shrink-0" />
            </div>
          </div>

          {/* Lane 4: Precision 180-Sample Waveform */}
          <div className="flex-1 px-2 flex items-center">
            <div className="w-full h-6 rounded bg-[#111115] border border-white/[0.06] px-2 flex items-center">
              <svg
                viewBox={`0 0 ${waveformBars.length * 4} 28`}
                preserveAspectRatio="none"
                className="w-full h-5"
              >
                {waveformBars.map((amp, idx) => {
                  const barPct = idx / waveformBars.length;
                  const played = barPct <= progress;
                  const barH = Number(Math.max(2.5, amp * 24).toFixed(2));
                  const y = Number(((28 - barH) / 2).toFixed(2));
                  return (
                    <rect
                      key={idx}
                      x={idx * 4}
                      y={y}
                      width="1.8"
                      height={barH}
                      rx="0.9"
                      fill={
                        mutedAudio
                          ? "rgba(244,63,94,0.4)"
                          : played
                          ? "#E4E4E7"
                          : "rgba(113,113,122,0.45)"
                      }
                    />
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
