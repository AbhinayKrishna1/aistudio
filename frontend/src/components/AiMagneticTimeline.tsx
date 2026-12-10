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
  VolumeX,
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

  const barCount = Math.round((zoomLevel / 100) * 180);

  const waveformBars = useMemo(() => {
    return Array.from({ length: barCount }).map((_, i) => {
      const env =
        0.42 +
        0.28 * Math.sin(i * 0.23) +
        0.21 * Math.cos(i * 0.59) +
        0.14 * Math.sin(i * 1.31);
      const q1 = Math.round(barCount * 0.25);
      const q2 = Math.round(barCount * 0.56);
      const q3 = Math.round(barCount * 0.8);
      if (
        Math.abs(i - q1) <= 1 ||
        Math.abs(i - q2) <= 1 ||
        Math.abs(i - q3) <= 1
      ) {
        return { amp: 0.1, isSplice: Math.abs(i - q1) === 0 || Math.abs(i - q2) === 0 };
      }
      return {
        amp: Math.max(0.14, Math.min(0.95, Math.abs(env))),
        isSplice: false,
      };
    });
  }, [barCount]);

  const captionBlocks = useMemo(() => {
    const count = zoomLevel >= 125 ? 8 : 6;
    const perBlock = Math.max(1, Math.ceil(words.length / count));
    return Array.from({ length: count }).map((_, idx) => {
      const slice = words.slice(idx * perBlock, (idx + 1) * perBlock);
      return slice.length ? slice.join(" ") : `Cue ${idx + 1}`;
    });
  }, [words, zoomLevel]);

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
    <section className="h-[196px] shrink-0 border-t border-white/[0.08] bg-[#0C0C0F] flex flex-col select-none">
      {/* 1. PRECISION NLE TRANSPORT TOOLBAR */}
      <div className="h-10 px-4 border-b border-white/[0.07] bg-[#101014] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onPruneFillers}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-zinc-800/90 hover:bg-zinc-700/90 border border-white/[0.09] text-[12px] font-medium text-zinc-100 transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <Scissors className="w-3.5 h-3.5 text-zinc-400" />
            <span>Smart Trim</span>
            <span className="tabular-nums font-mono text-[11px] text-emerald-400 ml-0.5">
              -{silenceSavedSec}s
            </span>
          </button>

          <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-zinc-500 pl-1">
            <span>Active preset:</span>
            <span className="text-zinc-200 font-medium">{captionStyleName}</span>
          </span>
        </div>

        {/* Center Transport Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSeekPct(Math.max(0, progress - 2 / safeDur))}
            className="h-7 w-7 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            title="Step back 2s (←)"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="h-7 px-2.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center gap-1.5 transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-zinc-950" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-zinc-950 ml-0.5" />
            )}
            <span className="hidden md:inline font-mono text-[10px] font-semibold tracking-tight">
              SPACE
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSeekPct(Math.min(1, progress + 2 / safeDur))}
            className="h-7 w-7 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            title="Step forward 2s (→)"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <div className="ml-2 px-2.5 py-0.5 rounded bg-[#09090B] border border-white/[0.07] font-mono text-[11.5px] tabular-nums text-zinc-300">
            <span className="text-zinc-100 font-semibold">
              00:{currentTime.toFixed(2).padStart(5, "0")}
            </span>
            <span className="text-zinc-600 mx-1">/</span>
            <span className="text-zinc-500">
              00:{safeDur.toFixed(2).padStart(5, "0")}
            </span>
          </div>
        </div>

        {/* Right Timeline Density Zoom */}
        <div className="hidden sm:flex items-center gap-2 text-zinc-400">
          <ZoomOut className="w-3.5 h-3.5 text-zinc-500" />
          <input
            type="range"
            min={80}
            max={160}
            value={zoomLevel}
            onChange={(e) => setZoomLevel(Number(e.target.value))}
            aria-label="Timeline zoom"
            className="w-20 cursor-pointer"
          />
          <ZoomIn className="w-3.5 h-3.5 text-zinc-500" />
          <span className="font-mono text-[10px] text-zinc-500 w-9 text-right tabular-nums">
            {zoomLevel}%
          </span>
        </div>
      </div>

      {/* 2. 4-LANE MAGNETIC TIMELINE WORKSPACE */}
      <div className="flex-1 flex min-h-0">
        {/* Left Track Headers */}
        <div className="w-[152px] shrink-0 border-r border-white/[0.07] bg-[#0E0E12] flex flex-col text-[11px] font-medium text-zinc-400">
          <div className="h-5 border-b border-white/[0.06] px-3 flex items-center justify-between text-[10px] font-mono text-zinc-500">
            <span>TIMECODE</span>
            <span>24fps</span>
          </div>
          <div className="flex-1 border-b border-white/[0.05] px-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-zinc-300">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Retention</span>
            </span>
            <span className="font-mono text-[10px] text-emerald-400">99%</span>
          </div>
          <div className="flex-1 border-b border-white/[0.05] px-3 flex items-center gap-2 text-zinc-300">
            <Subtitles className="w-3.5 h-3.5 text-zinc-500" />
            <span>Word Cues</span>
          </div>
          <div className="flex-1 border-b border-white/[0.05] px-3 flex items-center gap-2 text-zinc-300">
            <Film className="w-3.5 h-3.5 text-zinc-500" />
            <span>Camera &amp; FX</span>
          </div>
          <div className="flex-1 px-3 flex items-center justify-between text-zinc-300">
            <span className="flex items-center gap-2">
              <AudioLines className="w-3.5 h-3.5 text-zinc-500" />
              <span>Voice Stem</span>
            </span>
            <button
              type="button"
              onClick={() => setMutedAudio(!mutedAudio)}
              title={mutedAudio ? "Unmute track preview" : "Mute track preview"}
              className={`cursor-pointer transition ${
                mutedAudio ? "text-rose-400" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {mutedAudio ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Right Pointer-Captured Scrubbing Canvas */}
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
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setIsScrubbing(false);
          }}
          className="flex-1 relative bg-[#09090B] cursor-ew-resize overflow-hidden flex flex-col"
        >
          {/* Vertical Frame Grid Hairlines */}
          <div className="pointer-events-none absolute inset-0 flex justify-between px-3">
            {ticks.map((tc) => (
              <div key={tc} className="h-full w-px bg-white/[0.03]" />
            ))}
          </div>

          {/* Precision Playhead Needle + Live Scrub Badge */}
          <div
            style={{ left: `${(progress * 100).toFixed(2)}%` }}
            className="pointer-events-none absolute inset-y-0 z-30 -translate-x-1/2 flex flex-col items-center"
          >
            <div
              className={`px-1.5 h-4 rounded-[3px] bg-zinc-100 text-zinc-950 font-mono text-[9px] font-bold flex items-center shadow-md ${
                isScrubbing ? "scale-105" : ""
              }`}
            >
              {currentTime.toFixed(1)}s
            </div>
            <div className="flex-1 w-[1.5px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.5)]" />
          </div>

          {/* Timecode Ruler */}
          <div className="h-5 border-b border-white/[0.06] bg-[#0D0D11] px-3 flex items-center justify-between">
            {ticks.map((tc, idx) => (
              <span
                key={idx}
                className="text-[10px] font-mono text-zinc-500 tabular-nums"
              >
                {tc}
              </span>
            ))}
          </div>

          {/* Lane 1: AI Retention Curve */}
          <div className="flex-1 border-b border-white/[0.05] relative px-1 flex items-center">
            <svg
              viewBox="0 0 1000 32"
              preserveAspectRatio="none"
              className="w-full h-6"
            >
              <defs>
                <linearGradient id="retFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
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

          {/* Lane 2: Magnetic Word Caption Blocks */}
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
                      ? "bg-zinc-800 border-zinc-300 text-zinc-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                      : "bg-[#121216] border-white/[0.07] text-zinc-400"
                  }`}
                >
                  <span className="truncate">{txt}</span>
                </div>
              );
            })}
          </div>

          {/* Lane 3: Camera & FX Sequence Strip */}
          <div className="flex-1 border-b border-white/[0.05] px-2 flex items-center gap-1.5">
            <div className="w-[24%] h-6 rounded border border-white/[0.12] bg-[#16161C] px-2 flex items-center justify-between text-[10px] text-zinc-200 truncate">
              <span className="truncate font-medium">HOOK · {hookHeadline}</span>
            </div>
            <div className="flex-1 h-6 rounded border border-white/[0.10] bg-[#131318] px-2.5 flex items-center justify-between text-[10px] text-zinc-300 truncate">
              <span className="truncate">B-Roll Overlay · {brollTopic}</span>
              <span className="font-mono text-zinc-500 shrink-0 ml-2">
                1080×1920
              </span>
            </div>
          </div>

          {/* Lane 4: Deterministic Rounded SVG Voice Waveform */}
          <div className="flex-1 px-2 flex items-center">
            <div className="w-full h-6 rounded bg-[#101014] border border-white/[0.06] px-2 flex items-center">
              <svg
                viewBox={`0 0 ${waveformBars.length * 4} 28`}
                preserveAspectRatio="none"
                className="w-full h-5"
              >
                {waveformBars.map((bar, idx) => {
                  const barPct = idx / waveformBars.length;
                  const played = barPct <= progress;
                  const barH = Number(Math.max(2.5, bar.amp * 24).toFixed(2));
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
                        bar.isSplice
                          ? "rgba(244,63,94,0.75)"
                          : mutedAudio
                          ? "rgba(244,63,94,0.35)"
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
