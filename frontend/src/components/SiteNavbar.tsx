"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, UserCheck, X } from "lucide-react";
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
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setSession(getStoredSession());
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navItems = [
    { href: "/#styles-wall", label: `Presets (${CAPTION_STYLES.length})` },
    { href: "/#features", label: "Capabilities" },
    { href: "/pricing", label: "Pricing" },
    { href: "/enterprise", label: "Enterprise" },
    { href: "/docs", label: "API & Docs" },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/[0.10] bg-[#09090B]/90 backdrop-blur-2xl shadow-[0_8px_30px_rgba(0,0,0,0.55)]"
          : "border-b border-white/[0.06] bg-[#09090B]/75 backdrop-blur-xl"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" aria-label="ClipForge Home">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-[13px]">
            {navItems.map((item) => {
              const isActive =
                item.href !== "/" &&
                !item.href.startsWith("/#") &&
                pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg transition-all duration-200 ${
                    isActive
                      ? "bg-white/[0.07] text-zinc-100 font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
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
              <Link
                href="/pricing"
                className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-white/[0.08] bg-[#121216] hover:border-white/[0.18] text-xs text-zinc-300 transition"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="truncate max-w-[130px] font-medium">
                  {session.orgName}
                </span>
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-zinc-800/90 text-zinc-300">
                  {session.planTier}
                </span>
              </Link>
              <button
                type="button"
                title="Sign out"
                onClick={() => {
                  clearStoredSession();
                  setSession(null);
                }}
                className="hidden sm:flex h-8 w-8 rounded-lg border border-white/[0.08] bg-[#121216] hover:bg-zinc-800 items-center justify-center text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex text-[13px] font-medium text-zinc-400 hover:text-zinc-100 px-3 py-1.5 rounded-lg hover:bg-white/[0.04] transition"
            >
              Sign in
            </Link>
          )}

          <MagneticButton
            href="/studio"
            variant="primary"
            className="h-8.5 px-3.5 text-[13px]"
          >
            <span>Open Studio</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
          </MagneticButton>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden h-8.5 w-8.5 rounded-lg border border-white/[0.09] bg-[#121216] flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <div
        className={`md:hidden grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          mobileOpen
            ? "grid-rows-[1fr] opacity-100 border-t border-white/[0.08]"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-6 py-4 bg-[#0B0B0E] space-y-1.5 text-sm">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/[0.05] transition"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-white/[0.07] flex items-center justify-between">
              {session ? (
                <span className="text-xs text-zinc-400">
                  Signed in to{" "}
                  <strong className="text-zinc-200">{session.orgName}</strong>
                </span>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-medium text-zinc-200 hover:underline"
                >
                  Sign in to workspace →
                </Link>
              )}
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="text-xs text-emerald-400 font-medium"
              >
                Free 90m trial
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
