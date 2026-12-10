"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";

interface MagneticButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "glass";
  className?: string;
  strength?: number;
}

export default function MagneticButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "primary",
  className = "",
  strength = 0.14,
}: MagneticButtonProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * strength, y: dy * strength });
  }

  function handleLeave() {
    setHovered(false);
    setOffset({ x: 0, y: 0 });
  }

  const baseStyles =
    variant === "primary"
      ? "bg-zinc-100 text-zinc-950 hover:bg-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(0,0,0,0.5),0_8px_20px_-6px_rgba(255,255,255,0.18)] active:scale-[0.98]"
      : "bg-[#141418]/90 text-zinc-200 border border-white/[0.10] hover:border-white/[0.22] hover:bg-[#1B1B21] hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_2px_8px_rgba(0,0,0,0.45)] active:scale-[0.98]";

  const inner = (
    <span className="relative z-10 inline-flex items-center justify-center gap-2">
      {children}
    </span>
  );

  return (
    <div
      ref={wrapRef}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(
          2
        )}px, 0)`,
        transition: hovered
          ? "transform 110ms ease-out"
          : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className="inline-block"
    >
      {href ? (
        <Link
          href={href}
          className={`relative inline-flex items-center justify-center rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60 ${baseStyles} ${className}`}
        >
          {inner}
        </Link>
      ) : (
        <button
          type={type}
          onClick={onClick}
          className={`relative inline-flex items-center justify-center rounded-lg transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60 ${baseStyles} ${className}`}
        >
          {inner}
        </button>
      )}
    </div>
  );
}
