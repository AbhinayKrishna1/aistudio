import React from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#09090B] pt-16 pb-12 text-xs text-zinc-500">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8">
          <div className="col-span-2 md:col-span-4 space-y-4">
            <BrandLogo suffix="v2.4 Enterprise" />
            <p className="text-zinc-400 max-w-xs leading-relaxed text-[12.5px]">
              Multimodal AI video repurposing, 9:16 active speaker reframing,
              56+ live caption presets, S3 SigV4 cloud storage, and
              non-destructive Premiere Pro XML handoff.
            </p>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-white/[0.07] bg-[#111114] text-[11px] text-zinc-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span>All edge &amp; GPU pipelines operational</span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="font-semibold text-zinc-200 tracking-tight">
              Product
            </div>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/studio"
                  className="hover:text-zinc-200 transition inline-flex items-center gap-1"
                >
                  <span>Browser NLE Studio</span>
                  <ArrowUpRight className="w-3 h-3 opacity-60" />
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
                  ClipAnything™ Search
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="hover:text-zinc-200 transition"
                >
                  28-Language Stem Dubbing
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="font-semibold text-zinc-200 tracking-tight">
              Enterprise
            </div>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/enterprise"
                  className="hover:text-zinc-200 transition"
                >
                  Security &amp; VPC Topology
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="hover:text-zinc-200 transition"
                >
                  Plans &amp; Usage Metering
                </Link>
              </li>
              <li>
                <Link href="/#roi" className="hover:text-zinc-200 transition">
                  Unit Economics &amp; ROI
                </Link>
              </li>
              <li>
                <Link
                  href="/enterprise#architecture-review"
                  className="hover:text-zinc-200 transition"
                >
                  Solutions Architecture
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="font-semibold text-zinc-200 tracking-tight">
              Developers
            </div>
            <ul className="space-y-2">
              <li>
                <Link href="/docs" className="hover:text-zinc-200 transition">
                  REST API Reference
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#authentication"
                  className="hover:text-zinc-200 transition"
                >
                  Workspace API Keys
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#webhooks"
                  className="hover:text-zinc-200 transition"
                >
                  HMAC-SHA256 Webhooks
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#xml-spec"
                  className="hover:text-zinc-200 transition"
                >
                  Premiere XMEML v5 Spec
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="font-semibold text-zinc-200 tracking-tight">
              Workspace
            </div>
            <ul className="space-y-2">
              <li>
                <Link href="/login" className="hover:text-zinc-200 transition">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-zinc-200 transition">
                  Provision workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/login?sso=1"
                  className="hover:text-zinc-200 transition"
                >
                  SAML 2.0 Single Sign-On
                </Link>
              </li>
              <li>
                <Link
                  href="/studio"
                  className="hover:text-zinc-200 transition"
                >
                  S3 &amp; LLM Integrations
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11.5px]">
          <span>
            © {new Date().getFullYear()} ClipForge Inc. Engineered for studio
            and enterprise post-production teams.
          </span>
          <div className="flex flex-wrap items-center gap-5 text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              SOC2 Type II
            </span>
            <span>ISO 27001</span>
            <span>GDPR</span>
            <span>Zero Data Retention</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
