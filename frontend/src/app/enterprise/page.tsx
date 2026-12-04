"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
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

const SECURITY_PILLARS = [
  {
    icon: ShieldCheck,
    title: "SOC2 Type II & Zero Data Retention",
    desc: "Enable ephemeral Zero Data Retention per workspace so source recordings, PCM stems, and transcripts are cryptographically purged immediately upon render completion.",
  },
  {
    icon: Cloud,
    title: "Bring-Your-Own-Bucket (AWS S3 / R2 / GCS)",
    desc: "Mount your organization's existing S3, Cloudflare R2, or Google Cloud Storage buckets via IAM cross-account roles so raw media never leaves your cloud boundary.",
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
    desc: "Every login, API key generation, S3 presign, and clip export is recorded in append-only PostgreSQL audit tables exportable to your SIEM.",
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-20 space-y-24">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.09] bg-[#111114] text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>ClipForge Enterprise Infrastructure</span>
            </div>

            <h1 className="heading-display text-4xl sm:text-6xl font-bold text-zinc-50">
              Media infrastructure built for{" "}
              <span className="text-zinc-500">security &amp; scale.</span>
            </h1>

            <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-2xl">
              Deploy automated multimodal clipping, 28-language stem dubbing,
              and Premiere Pro XML generation across thousands of hours of
              studio footage—inside your own cloud storage perimeter.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#architecture-review"
                className="h-10 px-5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center transition"
              >
                Request Architecture Review
              </a>
              <Link
                href="/docs"
                className="h-10 px-5 rounded-lg border border-white/[0.12] bg-[#111114] hover:bg-zinc-900 text-zinc-200 text-xs font-medium inline-flex items-center justify-center transition"
              >
                Read API &amp; Webhook Spec →
              </Link>
            </div>
          </div>

          {/* Reference Topology Diagram Card */}
          <div className="lg:col-span-5 rounded-2xl border border-white/[0.09] bg-[#111114] p-6 space-y-4">
            <div className="flex items-center justify-between text-xs border-b border-white/[0.07] pb-3">
              <span className="font-mono text-zinc-300">
                REFERENCE TOPOLOGY · VPC / BYOB
              </span>
              <span className="text-emerald-400 font-mono">99.95% SLA</span>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              {[
                [
                  "01 · Customer S3 / GCS Bucket",
                  "Presigned IAM Read/Write · Zero Copy",
                ],
                [
                  "02 · Ingest & VAD Queue (Redis)",
                  "FFmpeg Demux + 16 kHz Prosody + SSRF Guard",
                ],
                [
                  "03 · Multimodal AI Worker (GPU)",
                  "Faster-Whisper v3 + Speaker Lock + Gemini",
                ],
                [
                  "04 · Render & NLE Handoff",
                  "NVENC H.264 + Premiere XMEML + HMAC Webhook",
                ],
              ].map(([step, detail]) => (
                <div
                  key={step}
                  className="rounded-xl border border-white/[0.07] bg-[#09090B] p-3.5 space-y-1"
                >
                  <div className="text-zinc-100 font-semibold">{step}</div>
                  <div className="text-[11px] text-zinc-500">{detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 Enterprise Security & Governance Pillars */}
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
                  <div className="h-9 w-9 rounded-lg border border-white/[0.09] bg-[#09090B] flex items-center justify-center text-zinc-200">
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

        {/* Compliance & Architecture Form */}
        <section
          id="architecture-review"
          className="rounded-2xl border border-white/[0.09] bg-[#111114] p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          <div className="lg:col-span-5 space-y-5">
            <h2 className="heading-section text-2xl sm:text-3xl font-bold text-zinc-100">
              Schedule a solutions architecture session.
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Work directly with our media infrastructure engineers to benchmark
              custom GPU concurrency, S3 bucket IAM policies, and SAML 2.0 SSO
              integration.
            </p>

            <div className="space-y-3 pt-2 text-xs text-zinc-300">
              <div className="flex items-center gap-2.5">
                <Server className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Dedicated Slack connect channel with core engineers</span>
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
                  We&apos;ve prepared a sandbox brief for {company || "your team"}.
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
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-100 focus:outline-none focus:border-zinc-400"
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
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-100 focus:outline-none focus:border-zinc-400"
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
                    className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold transition cursor-pointer"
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
