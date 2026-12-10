"use client";

import React from "react";
import LiveCaptionRenderer from "@/components/LiveCaptionRenderer";
import { COLOR_GRADE_LUTS, SHORT_VIDEO_STYLES } from "@/lib/videoStyles";

interface ShortVideoStageProps {
  videoUrl: string;
  secondaryVideoUrl?: string;
  videoStyleId: string;
  captionStyleId: string;
  lutId?: string;
  words: string[];
  activeWordIndex: number;
  hookHeadline?: string;
  brollTopic?: string;
  watermarkText?: string;
  customAccentHex?: string | null;
  captionY?: number;
  showHook?: boolean;
  showBroll?: boolean;
  showProgressBar?: boolean;
  showSafeZone?: boolean;
  autoZoomActive?: boolean;
  eyeContactActive?: boolean;
  progressPct?: number;
  clipStartSec?: number;
  clipEndSec?: number;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
  onTimeUpdate?: (currentTime: number) => void;
  onLoadedMetadata?: (duration: number) => void;
  muted?: boolean;
}

export default function ShortVideoStage({
  videoUrl,
  secondaryVideoUrl = "/showcase/podcast-wide.mp4",
  videoStyleId,
  captionStyleId,
  lutId = "raw",
  words,
  activeWordIndex,
  hookHeadline = "THE 3-SECOND RETENTION RULE",
  watermarkText = "",
  customAccentHex,
  captionY = 76,
  showProgressBar = true,
  showSafeZone = false,
  autoZoomActive = false,
  progressPct = 35,
  clipStartSec,
  clipEndSec,
  videoRef,
  onTimeUpdate,
  onLoadedMetadata,
  muted = false,
}: ShortVideoStageProps) {
  const cleanSrc = videoUrl.split("#")[0];
  const isPreSlicedShowcase = cleanSrc.includes("/showcase/short-");
  const enforceWindow =
    !isPreSlicedShowcase &&
    typeof clipStartSec === "number" &&
    typeof clipEndSec === "number" &&
    clipEndSec > clipStartSec + 1;

  React.useEffect(() => {
    const v = videoRef?.current;
    if (!v || !enforceWindow || clipStartSec === undefined) return;
    if (v.readyState >= 1) {
      v.currentTime = clipStartSec;
    }
  }, [cleanSrc, enforceWindow, clipStartSec, clipEndSec, videoRef]);
  const layoutSpec =
    SHORT_VIDEO_STYLES.find((s) => s.id === videoStyleId) ||
    SHORT_VIDEO_STYLES[0];
  const lutSpec =
    COLOR_GRADE_LUTS.find((l) => l.id === lutId) || COLOR_GRADE_LUTS[0];

  const containerAspect =
    layoutSpec.aspect === "16:9"
      ? "w-full aspect-video max-w-[460px]"
      : layoutSpec.aspect === "1:1"
      ? "w-[300px] aspect-square"
      : "w-[264px] aspect-[9/16]";

  const zoomScale =
    autoZoomActive && activeWordIndex % 6 < 2 ? "scale-[1.06]" : "scale-100";

  const focusObjPos = videoUrl.includes("short-founder")
    ? "object-[24%_center]"
    : "object-center";

  const sharedVideoProps = {
    ref: videoRef,
    src: cleanSrc,
    autoPlay: true,
    loop: !enforceWindow,
    muted,
    playsInline: true,
    onTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const el = e.currentTarget;
      if (enforceWindow && clipStartSec !== undefined && clipEndSec !== undefined) {
        if (el.currentTime >= clipEndSec || el.currentTime < clipStartSec - 0.25) {
          el.currentTime = clipStartSec;
          el.play().catch(() => {});
        }
        onTimeUpdate?.(Math.max(0, el.currentTime - clipStartSec));
      } else {
        onTimeUpdate?.(el.currentTime);
      }
    },
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const el = e.currentTarget;
      if (enforceWindow && clipStartSec !== undefined && clipEndSec !== undefined) {
        el.currentTime = clipStartSec;
        onLoadedMetadata?.(Math.max(2, clipEndSec - clipStartSec));
      } else {
        onLoadedMetadata?.(el.duration || 15);
      }
    },
  };

  return (
    <div
      style={{ filter: lutSpec.cssFilter }}
      className={`relative overflow-hidden rounded-xl border border-white/[0.12] bg-black shadow-[0_20px_50px_rgba(0,0,0,0.75)] transition-all duration-300 ${containerAspect}`}
    >
      {videoStyleId === "split_podcast_50_50" && (
        <div className="w-full h-full flex flex-col">
          <div className="h-1/2 w-full overflow-hidden border-b border-white/15">
            <video
              src={secondaryVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover object-[14%_25%]"
            />
          </div>
          <div className="h-1/2 w-full overflow-hidden">
            <video
              {...sharedVideoProps}
              className={`w-full h-full object-cover object-center transition-transform duration-500 ${zoomScale}`}
            />
          </div>
        </div>
      )}

      {videoStyleId === "asymmetric_70_30" && (
        <div className="w-full h-full flex flex-col">
          <div className="h-[68%] w-full overflow-hidden border-b border-white/15">
            <video
              {...sharedVideoProps}
              className={`w-full h-full object-cover object-center transition-transform duration-500 ${zoomScale}`}
            />
          </div>
          <div className="h-[32%] w-full overflow-hidden relative">
            <video
              src={secondaryVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover object-[14%_30%]"
            />
          </div>
        </div>
      )}

      {videoStyleId === "blurred_floating_card" && (
        <div className="w-full h-full relative flex items-center justify-center p-3">
          <video
            src={videoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover blur-xl scale-125 opacity-50"
          />
          <div className="relative z-10 w-full aspect-video rounded-lg overflow-hidden border border-white/20 shadow-2xl">
            <video
              {...sharedVideoProps}
              className={`w-full h-full object-cover transition-transform duration-500 ${zoomScale}`}
            />
          </div>
        </div>
      )}

      {videoStyleId === "pip_creator_bubble" && (
        <div className="w-full h-full relative">
          <video
            src={secondaryVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute top-10 right-3 h-22 w-22 rounded-full overflow-hidden border-2 border-white/80 shadow-xl">
            <video
              {...sharedVideoProps}
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      )}

      {videoStyleId === "viral_meme_header" && (
        <div className="w-full h-full flex flex-col bg-white">
          <div className="px-3 py-2.5 bg-white text-zinc-950 text-center shrink-0">
            <p className="text-[11px] font-extrabold uppercase leading-tight tracking-tight">
              {hookHeadline}
            </p>
          </div>
          <div className="flex-1 overflow-hidden relative bg-black">
            <video
              {...sharedVideoProps}
              className={`w-full h-full object-cover object-center transition-transform duration-500 ${zoomScale}`}
            />
          </div>
        </div>
      )}

      {videoStyleId === "corner_cam_demo" && (
        <div className="w-full h-full relative bg-zinc-950">
          <video
            src={secondaryVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute bottom-20 right-3 w-22 aspect-[3/4] rounded-lg overflow-hidden border border-white/40 shadow-2xl">
            <video
              {...sharedVideoProps}
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      )}

      {videoStyleId === "dual_floating_cards" && (
        <div className="w-full h-full bg-[#111114] p-3 flex flex-col gap-2.5 justify-center">
          <div className="h-[42%] rounded-lg overflow-hidden border border-white/15">
            <video
              src={secondaryVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover object-[14%_25%]"
            />
          </div>
          <div className="h-[42%] rounded-lg overflow-hidden border border-white/25">
            <video
              {...sharedVideoProps}
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      )}

      {videoStyleId === "audiogram_wave_9_16" && (
        <div className="w-full h-full relative">
          <video
            {...sharedVideoProps}
            className={`w-full h-full object-cover object-center transition-transform duration-500 ${zoomScale}`}
          />
          <div className="pointer-events-none absolute inset-x-6 top-[60%] h-8 flex items-center justify-center gap-1">
            {Array.from({ length: 20 }).map((_, i) => {
              const h = 22 + (((i * 17 + activeWordIndex * 29) % 72));
              return (
                <div
                  key={i}
                  style={{ height: `${h}%` }}
                  className="w-1 rounded-full bg-white/85 transition-all duration-150"
                />
              );
            })}
          </div>
        </div>
      )}

      {videoStyleId === "cinema_letterbox_9_16" && (
        <div className="w-full h-full bg-black flex flex-col justify-center">
          <div className="h-[72%] w-full overflow-hidden border-y border-white/15">
            <video
              {...sharedVideoProps}
              className={`w-full h-full object-cover object-center contrast-110 transition-transform duration-500 ${zoomScale}`}
            />
          </div>
        </div>
      )}

      {(videoStyleId === "full_speaker_9_16" ||
        videoStyleId === "linkedin_square_1_1" ||
        videoStyleId === "youtube_highlight_16_9" ||
        ![
          "split_podcast_50_50",
          "asymmetric_70_30",
          "blurred_floating_card",
          "pip_creator_bubble",
          "viral_meme_header",
          "corner_cam_demo",
          "dual_floating_cards",
          "audiogram_wave_9_16",
          "cinema_letterbox_9_16",
        ].includes(videoStyleId)) && (
        <video
          {...sharedVideoProps}
          className={`w-full h-full object-cover ${focusObjPos} transition-transform duration-500 ${zoomScale}`}
        />
      )}

      {/* Clean lower-third vignette for caption legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/75" />

      {/* Minimal 2px top progress bar */}
      {showProgressBar && (
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-white/15 z-30">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-white transition-all duration-150"
          />
        </div>
      )}

      {/* Subtle watermark handle (never obscures subject face) */}
      {watermarkText && (
        <div className="pointer-events-none absolute top-3 right-3 z-20 px-2 py-0.5 rounded bg-black/50 backdrop-blur-sm text-[10px] font-medium text-white/80">
          {watermarkText}
        </div>
      )}

      {/* Live Animated Captions */}
      <div
        style={{ top: `${captionY}%` }}
        className="pointer-events-none absolute inset-x-2 flex justify-center z-20"
      >
        <LiveCaptionRenderer
          styleId={captionStyleId}
          words={words}
          activeWordIndex={activeWordIndex}
          customAccentHex={customAccentHex}
          size="md"
        />
      </div>

      {/* Optional broadcast safe-zone margin overlay (TikTok / Reels / Shorts UI Guides) */}
      {showSafeZone && (
        <div className="pointer-events-none absolute inset-3 border border-dashed border-white/40 rounded-lg flex flex-col justify-between p-2 text-[9px] font-mono text-white/75 z-30">
          <div className="flex items-center justify-between">
            <span className="px-1.5 py-0.5 rounded bg-black/70">
              9:16 ACTION SAFE
            </span>
            <span className="px-1.5 py-0.5 rounded bg-black/70">TOP UI</span>
          </div>
          <div className="self-end w-7 h-28 rounded border border-dashed border-white/30 bg-black/35 flex items-center justify-center">
            <span className="-rotate-90 whitespace-nowrap text-[8px] text-white/60">
              ICONS
            </span>
          </div>
          <div className="border-t border-dashed border-white/35 pt-1 flex items-center justify-between">
            <span>CAPTION SAFE</span>
            <span>LOWER THIRD</span>
          </div>
        </div>
      )}
    </div>
  );
}
