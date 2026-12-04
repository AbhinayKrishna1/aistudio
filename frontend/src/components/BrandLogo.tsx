import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md";
  suffix?: string;
}

export default function BrandLogo({ size = "md", suffix }: BrandLogoProps) {
  const dim = size === "sm" ? 22 : 24;
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Pure monochrome architectural aperture mark (zero purple) */}
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect width="24" height="24" rx="6" fill="#FAFAFA" />
        <rect x="6" y="4.5" width="6.5" height="15" rx="1.75" fill="#09090B" />
        <path
          d="M14 7.75L19.25 11.15C19.85 11.54 19.85 12.46 19.25 12.85L14 16.25V7.75Z"
          fill="#09090B"
        />
      </svg>
      <span
        className={`font-semibold tracking-tight text-zinc-100 ${
          size === "sm" ? "text-[14px]" : "text-[15px]"
        }`}
      >
        ClipForge
      </span>
      {suffix && (
        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-zinc-800/90 text-zinc-400 border border-white/[0.07]">
          {suffix}
        </span>
      )}
    </div>
  );
}
