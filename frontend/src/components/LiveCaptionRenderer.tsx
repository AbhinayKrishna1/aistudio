"use client";

import React from "react";
import { CaptionStyleSpec, getCaptionStyleById } from "@/lib/captionStyles";
import { hasIndicScript, INDIC_FONT_STACK } from "@/lib/languages";

interface LiveCaptionRendererProps {
  styleId: string;
  words: string[];
  activeWordIndex: number;
  customAccentHex?: string | null;
  size?: "sm" | "md" | "lg";
}

function resolveFontMeta(rawFont: string, requestedWeight: number): {
  family: string;
  weight: number;
  tracking: string;
} {
  const low = rawFont.toLowerCase();
  if (low.includes("impact") || low.includes("arial black")) {
    // Anton has native 400 weight; passing 900 triggers browser synthetic bold squishing
    return {
      family: "var(--font-anton), var(--font-montserrat), sans-serif",
      weight: 400,
      tracking: "0.025em",
    };
  }
  if (low.includes("georgia") || low.includes("didot") || low.includes("serif")) {
    return {
      family: "var(--font-playfair), Georgia, serif",
      weight: Math.min(700, requestedWeight),
      tracking: "-0.01em",
    };
  }
  if (low.includes("monospace")) {
    return {
      family: "var(--font-mono), ui-monospace, monospace",
      weight: 700,
      tracking: "-0.02em",
    };
  }
  return {
    family: "var(--font-montserrat), var(--font-inter), sans-serif",
    weight: requestedWeight,
    tracking: "-0.02em",
  };
}

export default function LiveCaptionRenderer({
  styleId,
  words,
  activeWordIndex,
  customAccentHex,
  size = "md",
}: LiveCaptionRendererProps) {
  const spec: CaptionStyleSpec = getCaptionStyleById(styleId);
  if (!words.length) return null;

  const safeIdx =
    ((activeWordIndex % words.length) + words.length) % words.length;

  let chunkSize = 3;
  if (spec.displayMode === "1-word-slam") chunkSize = 1;
  else if (spec.displayMode === "2-word") chunkSize = 2;
  else if (spec.displayMode === "full-line") chunkSize = 4;

  const chunkStart = Math.floor(safeIdx / chunkSize) * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  const fontSizePx =
    size === "sm"
      ? spec.displayMode === "1-word-slam"
        ? "14px"
        : "11px"
      : size === "lg"
      ? spec.displayMode === "1-word-slam"
        ? "24px"
        : "18px"
      : spec.displayMode === "1-word-slam"
      ? "20px"
      : "15px";

  const fontMeta = resolveFontMeta(spec.fontFamily, spec.fontWeight);
  const containsIndic = hasIndicScript(visibleWords.join(" "));
  const effectiveFamily = containsIndic ? INDIC_FONT_STACK : fontMeta.family;
  const effectiveWeight = containsIndic ? 700 : fontMeta.weight;
  const effectiveTracking = containsIndic ? "0em" : fontMeta.tracking;

  return (
    <div
      style={{
        background: spec.containerBg || "transparent",
        fontFamily: effectiveFamily,
      }}
      className={`inline-flex flex-wrap items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 transition-all duration-150 ${
        spec.containerBg ? "backdrop-blur-md border border-white/10" : ""
      }`}
    >
      {visibleWords.map((rawWord, idx) => {
        const isCurrent = chunkStart + idx === safeIdx;
        const wordIsIndic = hasIndicScript(rawWord);
        const text =
          spec.uppercase && !wordIsIndic ? rawWord.toUpperCase() : rawWord;

        const resolvedBg = isCurrent
          ? customAccentHex || spec.activeBg || "transparent"
          : "transparent";

        const resolvedColor = isCurrent
          ? customAccentHex && spec.activeBg
            ? "#09090B"
            : spec.activeTextColor
          : spec.inactiveTextColor;

        const resolvedBoxShadow =
          isCurrent && spec.underlineColor
            ? `0 2.5px 0 0 ${customAccentHex || spec.underlineColor}`
            : undefined;

        return (
          <span
            key={`${rawWord}-${idx}`}
            style={{
              fontSize: fontSizePx,
              fontWeight: effectiveWeight,
              letterSpacing: effectiveTracking,
              lineHeight: wordIsIndic ? 1.45 : 1.2,
              fontStyle: spec.italic && !wordIsIndic ? "italic" : "normal",
              color: resolvedColor,
              background: resolvedBg,
              border: isCurrent ? spec.activeBorder || "none" : "none",
              boxShadow: resolvedBoxShadow,
              textShadow: isCurrent
                ? spec.glowColor || spec.textShadow
                : spec.textShadow,
            }}
            className={`px-1.5 ${
              wordIsIndic ? "py-1" : "py-0.5 tracking-tight leading-tight"
            } rounded transition-transform duration-150 ${
              isCurrent ? "-translate-y-0.5 scale-[1.04]" : "opacity-90"
            }`}
          >
            {text}
          </span>
        );
      })}
    </div>
  );
}
