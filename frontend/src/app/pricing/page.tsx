"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Minus } from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import SpotlightCard from "@/components/SpotlightCard";
import { startPlanCheckout } from "@/lib/auth";
import { CAPTION_STYLES } from "@/lib/captionStyles";

const MATRIX_ROWS: Array<{
  category: string;
  items: Array<[string, string | boolean, string | boolean, string | boolean]>;
}> = [
  {
    category: "Processing & Media Ingestion",
    items: [
      ["Monthly processing quota", "150 mins", "600 mins", "Custom / Unlimited"],
      ["Max source resolution & duration", "1080p · 2 hrs", "4K · 3 hrs", "4K ProRes · 6 hrs"],
      ["YouTube, Vimeo, Loom & S3 URL ingest", true, true, true],
      ["Concurrent GPU render workers", "1 worker", "4 workers", "Dedicated pool"],
    ],
  },
  {
    category: "AI Multimodal Studio & Editing",
    items: [
      [`Live animated caption presets (${CAPTION_STYLES.length}+)`, true, true, true],
      ["9:16 active speaker face lock", true, true, true],
      ["All 12 framing layouts & 6 cinema LUTs", false, true, true],
      ["Transcript word-cut & filler pruning", true, true, true],
      ["Stem-separated voice dubbing (28+ langs)", false, "60 mins / mo", "Custom volume"],
      ["Custom brand kits & font uploads", "1 kit", "10 kits", "Unlimited"],
    ],
  },
  {
    category: "Post-Production Handoff & API",
    items: [
      ["1080p H.264 MP4 watermark-free export", true, true, true],
      ["SubRip (.srt) & WebVTT (.vtt) export", true, true, true],
      ["Adobe Premiere Pro & DaVinci XMEML", false, true, true],
      ["Headless REST API & HMAC webhooks", false, "Rate-limited", "High-throughput"],
    ],
  },
  {
    category: "Security, Storage & Governance",
    items: [
      ["Workspace RBAC (Owner / Admin / Editor)", "Single seat", "Up to 10 seats", "Unlimited + SCIM"],
      ["Bring-Your-Own S3 / R2 / GCS Bucket", false, false, true],
      ["SAML 2.0 SSO (Okta / Entra ID)", false, false, true],
      ["Zero Data Retention & Audit Logs", false, false, true],
      ["Uptime SLA & Solutions Architect", "Standard", "Priority email", "99.95% SLA"],
    ],
  },
];

function renderCell(val: string | boolean, highlight = false) {
  if (typeof val === "boolean") {
    return val ? (
      <Check
        className={`w-4 h-4 ${
          highlight ? "text-emerald-400" : "text-zinc-300"
        }`}
      />
    ) : (
      <Minus className="w-4 h-4 text-zinc-700" />
    );
  }
  return (
    <span className={highlight ? "text-zinc-100 font-medium" : "text-zinc-400"}>
      {val}
    </span>
  );
}

export default function PricingPage() {
  const router = useRouter();
  const [annual, setAnnual] = useState(true);
  const [episodesPerMonth, setEpisodesPerMonth] = useState(12);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const estimatedMinutes = episodesPerMonth * 42;
  const recommendedTier =
    estimatedMinutes <= 150
      ? "Starter"
      : estimatedMinutes <= 600
      ? "Pro Team"
      : "Enterprise";

  async function handleSelectPlan(
    key: "starter_monthly" | "starter_annual" | "pro_monthly" | "pro_annual"
  ) {
    setLoadingPlan(key);
    try {
      const url = await startPlanCheckout(key);
      router.push(url);
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      <SiteNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-20 space-y-24">
        {/* Header + Billing Toggle */}
        <section className="space-y-12">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="text-xs font-medium uppercase tracking-wider text-emerald-400">
              Transparent Usage Metering
            </span>
            <h1 className="heading-display text-4xl sm:text-6xl font-bold text-zinc-50">
              Predictable pricing for every production stage.
            </h1>
            <p className="text-zinc-400 text-base">
              Every workspace begins with 90 free processing minutes. Upgrade or
              scale GPU concurrency anytime.
            </p>

            <div className="pt-3 flex justify-center">
              <div className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#111114] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className={`px-4 py-1.5 rounded-md font-medium transition cursor-pointer ${
                    !annual ? "bg-zinc-800 text-white" : "text-zinc-400"
                  }`}
                >
                  Monthly billing
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className={`px-4 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 cursor-pointer ${
                    annual ? "bg-zinc-100 text-zinc-950" : "text-zinc-400"
                  }`}
                >
                  <span>Annual billing</span>
                  <span className="text-[10px] font-semibold text-emerald-600">
                    Save 25%
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 3 Tier Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <SpotlightCard className="p-8 flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <div className="text-sm font-semibold text-zinc-300">
                  Starter
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="tabular-nums text-4xl font-bold text-zinc-100">
                    ${annual ? 15 : 19}
                  </span>
                  <span className="text-sm text-zinc-500">/ mo</span>
                </div>
                <p className="text-xs text-zinc-400">
                  For solo creators publishing daily vertical shorts.
                </p>
                <ul className="space-y-2.5 pt-4 border-t border-white/[0.07] text-xs text-zinc-300">
                  <li>✓ 150 processing minutes / month</li>
                  <li>✓ ClipAnything™ &amp; Virality Score</li>
                  <li>✓ {CAPTION_STYLES.length}+ live caption presets</li>
                  <li>✓ Silence &amp; filler removal</li>
                  <li>✓ 1080p MP4 &amp; SRT exports</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleSelectPlan(
                    annual ? "starter_annual" : "starter_monthly"
                  )
                }
                className="w-full h-10 rounded-lg border border-white/[0.12] bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-zinc-100 transition cursor-pointer"
              >
                {loadingPlan?.startsWith("starter")
                  ? "Redirecting..."
                  : "Start Starter Plan"}
              </button>
            </SpotlightCard>

            <SpotlightCard className="p-8 flex flex-col justify-between space-y-8 border-white/[0.24]">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-100">
                    Pro Team
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-950">
                    Most popular
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="tabular-nums text-4xl font-bold text-zinc-100">
                    ${annual ? 39 : 49}
                  </span>
                  <span className="text-sm text-zinc-500">/ mo</span>
                </div>
                <p className="text-xs text-zinc-400">
                  For podcasters, brands, and agencies scaling multi-channel
                  output.
                </p>
                <ul className="space-y-2.5 pt-4 border-t border-white/[0.07] text-xs text-zinc-200">
                  <li>✓ 600 processing minutes / month</li>
                  <li>✓ All 12 framing layouts &amp; 6 color LUTs</li>
                  <li>✓ Stem-separated voice dubbing (28+ langs)</li>
                  <li>✓ Up to 10 workspace seats &amp; brand kits</li>
                  <li>✓ Premiere Pro &amp; DaVinci XML export</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleSelectPlan(annual ? "pro_annual" : "pro_monthly")
                }
                className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-xs font-semibold text-zinc-950 transition cursor-pointer"
              >
                {loadingPlan?.startsWith("pro")
                  ? "Redirecting..."
                  : "Start 7-day Pro Trial"}
              </button>
            </SpotlightCard>

            <SpotlightCard className="p-8 flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <div className="text-sm font-semibold text-zinc-300">
                  Enterprise &amp; API
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-zinc-100">
                    Custom
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Dedicated GPU clusters, BYO S3 storage, and headless APIs for
                  media networks.
                </p>
                <ul className="space-y-2.5 pt-4 border-t border-white/[0.07] text-xs text-zinc-300">
                  <li>✓ Custom volume &amp; dedicated NVENC GPUs</li>
                  <li>✓ High-throughput REST &amp; webhook API</li>
                  <li>✓ S3 / R2 / GCS Bring-Your-Own-Bucket</li>
                  <li>✓ SAML 2.0 SSO, SOC2 &amp; Zero Retention</li>
                  <li>✓ 99.95% SLA &amp; solutions architect</li>
                </ul>
              </div>
              <Link
                href="/enterprise"
                className="w-full h-10 rounded-lg border border-white/[0.12] bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-zinc-100 flex items-center justify-center transition"
              >
                Configure Enterprise →
              </Link>
            </SpotlightCard>
          </div>
        </section>

        {/* Interactive Minute Estimator */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#111114] p-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-lg font-semibold text-zinc-100">
              Processing minute estimator
            </h2>
            <p className="text-xs text-zinc-400">
              1 minute of source video = 1 processing minute (includes Whisper
              ASR, Virality Scoring, and unlimited browser NLE re-exports).
            </p>
            <div className="pt-2 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">
                  Long-form episodes per month (~42 min avg)
                </span>
                <span className="tabular-nums font-semibold text-zinc-100">
                  {episodesPerMonth} episodes
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={episodesPerMonth}
                onChange={(e) => setEpisodesPerMonth(Number(e.target.value))}
                className="w-full accent-zinc-100 cursor-pointer"
              />
            </div>
          </div>
          <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#09090B] p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-zinc-500">Estimated usage</div>
              <div className="tabular-nums text-2xl font-bold text-zinc-100 mt-0.5">
                {estimatedMinutes} mins / mo
              </div>
              <div className="text-xs text-emerald-400 mt-1">
                ~{episodesPerMonth * 10} publish-ready shorts
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-zinc-500">Recommended</div>
              <div className="text-sm font-semibold text-zinc-100 mt-0.5">
                {recommendedTier}
              </div>
            </div>
          </div>
        </section>

        {/* Full Feature Matrix */}
        <section className="space-y-8">
          <h2 className="heading-section text-2xl sm:text-3xl font-bold text-zinc-100">
            Full specification matrix
          </h2>

          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111114]">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-zinc-400">
                  <th className="py-4 px-6 font-medium w-[40%]">Feature</th>
                  <th className="py-4 px-6 font-medium">Starter</th>
                  <th className="py-4 px-6 font-semibold text-zinc-100 bg-white/[0.03]">
                    Pro Team
                  </th>
                  <th className="py-4 px-6 font-medium">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {MATRIX_ROWS.map((group) => (
                  <React.Fragment key={group.category}>
                    <tr className="bg-[#0C0C0F]">
                      <td
                        colSpan={4}
                        className="py-2.5 px-6 text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                      >
                        {group.category}
                      </td>
                    </tr>
                    {group.items.map(([label, sVal, pVal, eVal]) => (
                      <tr key={label} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-6 text-zinc-200">{label}</td>
                        <td className="py-3.5 px-6">{renderCell(sVal)}</td>
                        <td className="py-3.5 px-6 bg-white/[0.03]">
                          {renderCell(pVal, true)}
                        </td>
                        <td className="py-3.5 px-6">{renderCell(eVal)}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
