import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md";
  suffix?: string;
}

export default function BrandLogo({ size = "md", suffix }: BrandLogoProps) {
  const dim = size === "sm" ? 22 : 25;
  return (
    <div className="group/logo inline-flex items-center gap-2.5 select-none">
      {/* Precision Machined Monochrome Aperture Mark */}
      <div className="relative flex items-center justify-center rounded-[7px] shadow-[0_1px_3px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-200 group-hover/logo:scale-[1.03]">
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0"
        >
          <rect width="24" height="24" rx="6" fill="#FAFAFA" />
          <rect x="5.75" y="4.5" width="6.25" height="15" rx="1.75" fill="#09090B" />
          <path
            d="M13.75 7.6L19.15 11.12C19.76 11.52 19.76 12.48 19.15 12.88L13.75 16.4V7.6Z"
            fill="#09090B"
          />
        </svg>
      </div>
      <span
        className={`font-semibold tracking-[-0.025em] text-zinc-50 transition-colors group-hover/logo:text-white ${
          size === "sm" ? "text-[14px]" : "text-[15.5px]"
        }`}
      >
        ClipForge
      </span>
      {suffix && (
        <span className="text-[10.5px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-white/[0.08]">
          {suffix}
        </span>
      )}
    </div>
  );
}
