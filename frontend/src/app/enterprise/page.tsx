"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Cloud,
  Cpu,
  Database,
  FileCode2,
  KeyRound,
  Lock,
  Server,
  ShieldCheck,
} from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import SpotlightCard from "@/components/SpotlightCard";
import RevealOnScroll from "@/components/RevealOnScroll";

const SECURITY_PILLARS = [
  {
    icon: ShieldCheck,
    title: "SOC2 Type II & Zero Data Retention",
    desc: "Enable ephemeral Zero Data Retention per workspace so source recordings, PCM stems, and transcripts are cryptographically purged immediately upon render completion.",
  },
  {
    icon: Cloud,
    title: "Bring-Your-Own-Bucket (AWS S3 / R2 / GCS)",
    desc: "Mount your organization's existing S3, Cloudflare R2, or Google Cloud Storage buckets via AWS SigV4 presigned permissions so raw media never leaves your cloud perimeter.",
  },
  {
    icon: KeyRound,
    title: "SAML 2.0 SSO & SCIM Directory Sync",
    desc: "Enforce domain-wide Single Sign-On and automated seat provisioning with Okta, Microsoft Entra ID, Google Workspace, and granular Owner/Admin/Editor/Viewer RBAC.",
  },
  {
    icon: Cpu,
    title: "Dedicated NVENC & TensorRT GPU Pools",
    desc: "Eliminate noisy-neighbor queue latency with isolated Celery worker pools (`ingest_cpu`, `gpu_ai`, `render_nvenc`) backed by a contractual 99.95% uptime SLA.",
  },
  {
    icon: Database,
    title: "Immutable Governance & Audit Logs",
    desc: "Every login, API key generation, S3 presign, and clip export is recorded in append-only PostgreSQL audit tables exportable directly to your SIEM.",
  },
  {
    icon: FileCode2,
    title: "Broadcast NLE & Headless Webhook Pipeline",
    desc: "Automate high-volume media ingestion via signed HMAC-SHA256 webhooks and deliver frame-accurate XMEML v5 sequences directly to Premiere Pro & DaVinci Resolve.",
  },
];

export default function EnterprisePage() {
  const [company, setCompany] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [monthlyHours, setMonthlyHours] = useState("250 – 1,000 hrs / mo");
  const [storageMode, setStorageMode] = useState("AWS S3 BYO-Bucket");
  const [submitted, setSubmitted] = useState(false);

  function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      <SiteNavbar />

      <main className="relative flex-1 max-w-7xl w-full mx-auto px-6 py-20 space-y-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-architectural-dots opacity-45"
        />

        {/* Hero + VPC Topology Card */}
        <section className="relative grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.09] bg-[#121216] text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>ClipForge Enterprise Media Infrastructure</span>
            </div>

            <h1 className="heading-display text-4xl sm:text-6xl font-bold text-zinc-50">
              Media infrastructure built for{" "}
              <span className="text-zinc-500">security &amp; scale.</span>
            </h1>

            <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-2xl">
              Deploy automated multimodal clipping, universal LLM scoring,
              28-language stem dubbing, and Premiere Pro XML generation across
              thousands of hours of footage—inside your own cloud storage
              boundary.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#architecture-review"
                className="h-10 px-5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition"
              >
                <span>Request Architecture Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <Link
                href="/docs"
                className="h-10 px-5 rounded-lg border border-white/[0.12] bg-[#121216] hover:bg-zinc-900 text-zinc-200 text-xs font-medium inline-flex items-center justify-center transition"
              >
                Inspect API &amp; S3 Spec →
              </Link>
            </div>

            {/* Compliance Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-mono text-zinc-400">
              {[
                "SOC2 TYPE II",
                "ISO 27001",
                "GDPR",
                "HIPAA BAA",
                "ZERO RETENTION",
              ].map((badge) => (
                <span
                  key={badge}
                  className="px-2.5 py-1 rounded-md border border-white/[0.08] bg-[#111114]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>

          {/* Reference Topology Diagram Card */}
          <SpotlightCard className="lg:col-span-5 p-6 space-y-4">
            <div className="flex items-center justify-between text-xs border-b border-white/[0.07] pb-3">
              <span className="font-mono text-zinc-300">
                VPC / BYO-BUCKET TOPOLOGY
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                99.95% SLA
              </span>
            </div>

            <div className="relative space-y-2.5 text-xs font-mono">
              {[
                [
                  "01 · Customer S3 / R2 / GCS Bucket",
                  "AWS4-HMAC-SHA256 Presigned PUT/GET · Zero Copy",
                  "PERIMETER",
                ],
                [
                  "02 · Edge & VAD Ingest Queue",
                  "SSRF-Hardened Demux · 16 kHz PCM Stem Extraction",
                  "ISOLATED",
                ],
                [
                  "03 · Dedicated GPU + Universal LLM",
                  "Deepgram / Whisper v3 + Private LLM Endpoint",
                  "EPHEMERAL",
                ],
                [
                  "04 · Broadcast Render & Webhook",
                  "H.264 MP4 -> Customer S3 + Premiere XMEML v5",
                  "SIGNED",
                ],
              ].map(([step, detail, tag]) => (
                <div
                  key={step}
                  className="rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5 space-y-1 hover:border-white/[0.16] transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-100 font-semibold">{step}</span>
                    <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-zinc-900 text-emerald-400 border border-white/[0.06]">
                      {tag}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 font-sans">
                    {detail}
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </section>

        {/* 6 Enterprise Security & Governance Pillars */}
        <RevealOnScroll>
          <section className="space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Governance &amp; Isolation
              </span>
              <h2 className="heading-section text-3xl sm:text-4xl font-bold text-zinc-100">
                Enterprise controls without workflow friction.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {SECURITY_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <SpotlightCard key={pillar.title} className="p-6 space-y-3.5">
                    <div className="h-9 w-9 rounded-lg border border-white/[0.10] bg-[#09090B] flex items-center justify-center text-zinc-100">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {pillar.title}
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </SpotlightCard>
                );
              })}
            </div>
          </section>
        </RevealOnScroll>

        {/* Contractual SLA & Support Benchmarks */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ["99.95%", "Contractual API & Worker Uptime"],
            ["< 15 min", "24/7 Severity-1 Engineering SLA"],
            ["0 bytes", "Retained in Ephemeral Mode"],
            ["AES-256", "At-Rest & TLS 1.3 In-Transit"],
          ].map(([metric, label]) => (
            <div
              key={label}
              className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6 space-y-1"
            >
              <div className="tabular-nums text-2xl sm:text-3xl font-bold text-zinc-100">
                {metric}
              </div>
              <div className="text-xs text-zinc-400">{label}</div>
            </div>
          ))}
        </section>

        {/* Compliance & Architecture Form */}
        <section
          id="architecture-review"
          className="rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#141418] to-[#0F0F12] p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start shadow-2xl"
        >
          <div className="lg:col-span-5 space-y-5">
            <h2 className="heading-section text-2xl sm:text-3xl font-bold text-zinc-100">
              Schedule a solutions architecture session.
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Work directly with our media infrastructure engineers to benchmark
              custom GPU concurrency, S3 bucket IAM policies, private LLM
              endpoints, and SAML 2.0 SSO integration.
            </p>

            <div className="space-y-3 pt-2 text-xs text-zinc-300">
              <div className="flex items-center gap-2.5">
                <Server className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Dedicated Slack Connect channel with core engineers</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Custom DPA, SOC2 Type II report, and pen-test summary</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {submitted ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-8 space-y-3">
                <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <Check className="w-4 h-4" />
                  <span>Architecture request logged</span>
                </div>
                <h3 className="text-lg font-semibold text-zinc-100">
                  We&apos;ve prepared a sandbox brief for{" "}
                  {company || "your team"}.
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  A Solutions Architect will reach out to{" "}
                  <span className="text-zinc-200">{workEmail}</span> within 4
                  business hours with dedicated GPU benchmark credentials and S3
                  BYOB documentation.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleRequestSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
              >
                <div className="space-y-1.5">
                  <label className="font-medium text-zinc-300 block">
                    Organization name
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Meridian Broadcast Network"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-100 focus:outline-none focus:border-zinc-400 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-medium text-zinc-300 block">
                    Corporate email
                  </label>
                  <input
                    type="email"
                    required
                    value={workEmail}
                    onChange={(e) => setWorkEmail(e.target.value)}
                    placeholder="vp-engineering@meridian.tv"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-100 focus:outline-none focus:border-zinc-400 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-medium text-zinc-300 block">
                    Monthly source video volume
                  </label>
                  <select
                    value={monthlyHours}
                    onChange={(e) => setMonthlyHours(e.target.value)}
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-100 focus:outline-none focus:border-zinc-400"
                  >
                    <option>100 – 250 hrs / mo</option>
                    <option>250 – 1,000 hrs / mo</option>
                    <option>1,000 – 5,000 hrs / mo</option>
                    <option>5,000+ hrs / mo</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-medium text-zinc-300 block">
                    Preferred storage boundary
                  </label>
                  <select
                    value={storageMode}
                    onChange={(e) => setStorageMode(e.target.value)}
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-100 focus:outline-none focus:border-zinc-400"
                  >
                    <option>AWS S3 BYO-Bucket</option>
                    <option>Google Cloud Storage (GCS)</option>
                    <option>Cloudflare R2 Zero-Egress</option>
                    <option>Managed ClipForge Zero-Retention</option>
                  </select>
                </div>

                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition cursor-pointer"
                  >
                    Submit Enterprise Architecture Inquiry
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
