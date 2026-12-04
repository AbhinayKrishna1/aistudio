"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, UserCheck } from "lucide-react";
import BrandLogo from "./BrandLogo";
import MagneticButton from "./MagneticButton";
import {
  clearStoredSession,
  getStoredSession,
  WorkspaceSession,
} from "@/lib/auth";
import { CAPTION_STYLES } from "@/lib/captionStyles";

export default function SiteNavbar() {
  const pathname = usePathname();
  const [session, setSession] = useState<WorkspaceSession | null>(null);

  useEffect(() => {
    setSession(getStoredSession());
  }, [pathname]);

  const navItems = [
    { href: "/#styles-wall", label: `Presets (${CAPTION_STYLES.length})` },
    { href: "/#features", label: "Capabilities" },
    { href: "/pricing", label: "Pricing" },
    { href: "/enterprise", label: "Enterprise" },
    { href: "/docs", label: "API & Docs" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-6 h-15 flex items-center justify-between gap-4">
        <div className="flex items-center gap-9">
          <Link href="/">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px]">
            {navItems.map((item) => {
              const isActive =
                item.href !== "/" &&
                !item.href.startsWith("/#") &&
                pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition ${
                    isActive
                      ? "text-zinc-100 font-medium"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {session ? (
            <>
              <div className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-[#111114] text-xs text-zinc-300">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="truncate max-w-[140px]">{session.orgName}</span>
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                  {session.planTier}
                </span>
              </div>
              <button
                type="button"
                title="Sign out"
                onClick={() => {
                  clearStoredSession();
                  setSession(null);
                }}
                className="h-8 w-8 rounded-lg border border-white/[0.08] bg-[#111114] hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex text-[13px] font-medium text-zinc-400 hover:text-zinc-100 px-3 py-1.5 transition"
            >
              Sign in
            </Link>
          )}

          <MagneticButton
            href="/studio"
            variant="primary"
            className="h-8 px-3.5 text-[13px]"
          >
            Open Studio
          </MagneticButton>
        </div>
      </div>
    </header>
  );
}
