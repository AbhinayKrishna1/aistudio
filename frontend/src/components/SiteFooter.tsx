import React from "react";
import Link from "next/link";
import BrandLogo from "./BrandLogo";

export default function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#09090B] py-14 text-xs text-zinc-500">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          <div className="col-span-2 space-y-3">
            <BrandLogo />
            <p className="text-zinc-500 max-w-xs leading-relaxed">
              Enterprise multimodal video repurposing, 9:16 active speaker
              reframing, word-level captioning, and non-destructive NLE export.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-medium text-zinc-200">Platform</div>
            <ul className="space-y-1.5">
              <li>
                <Link href="/studio" className="hover:text-zinc-200 transition">
                  NLE Studio
                </Link>
              </li>
              <li>
                <Link
                  href="/#styles-wall"
                  className="hover:text-zinc-200 transition"
                >
                  56+ Caption Presets
                </Link>
              </li>
              <li>
                <Link
                  href="/#clip-anything"
                  className="hover:text-zinc-200 transition"
                >
                  ClipAnything Search
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-medium text-zinc-200">Solutions</div>
            <ul className="space-y-1.5">
              <li>
                <Link
                  href="/enterprise"
                  className="hover:text-zinc-200 transition"
                >
                  Enterprise &amp; Security
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="hover:text-zinc-200 transition"
                >
                  Plans &amp; Metering
                </Link>
              </li>
              <li>
                <Link href="/#roi" className="hover:text-zinc-200 transition">
                  ROI Calculator
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-medium text-zinc-200">Developers</div>
            <ul className="space-y-1.5">
              <li>
                <Link href="/docs" className="hover:text-zinc-200 transition">
                  REST API Reference
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#webhooks"
                  className="hover:text-zinc-200 transition"
                >
                  HMAC Webhooks
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#xml-spec"
                  className="hover:text-zinc-200 transition"
                >
                  Premiere XMEML Spec
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-medium text-zinc-200">Workspace</div>
            <ul className="space-y-1.5">
              <li>
                <Link href="/login" className="hover:text-zinc-200 transition">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-zinc-200 transition">
                  Create workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/login?sso=1"
                  className="hover:text-zinc-200 transition"
                >
                  SAML 2.0 SSO
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>
            © {new Date().getFullYear()} ClipForge Inc. All rights reserved.
          </span>
          <div className="flex items-center gap-6">
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              All systems operational
            </span>
            <span>SOC2 Type II</span>
            <span>GDPR</span>
            <span>Zero Data Retention</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
