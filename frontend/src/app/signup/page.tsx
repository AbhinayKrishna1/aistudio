"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { registerWorkspaceAccount, startPlanCheckout } from "@/lib/auth";
import { CAPTION_STYLES } from "@/lib/captionStyles";

function SignupInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPlan = searchParams.get("plan") as
    | "starter_monthly"
    | "starter_annual"
    | "pro_monthly"
    | "pro_annual"
    | null;

  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await registerWorkspaceAccount({
        email,
        password,
        fullName,
        organizationName: orgName,
      });

      if (requestedPlan) {
        const nextUrl = await startPlanCheckout(requestedPlan);
        router.push(nextUrl);
      } else {
        router.push("/studio?welcome=1");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not provision workspace"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col justify-between">
      <header className="border-b border-white/[0.08] px-6 h-15 flex items-center justify-between max-w-7xl w-full mx-auto">
        <Link href="/">
          <BrandLogo />
        </Link>
        <div className="text-xs text-zinc-400">
          Already have a workspace?{" "}
          <Link
            href="/login"
            className="text-zinc-100 font-medium hover:underline ml-1"
          >
            Sign in →
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Value Summary */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.09] bg-[#111114] text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>90 processing minutes included free</span>
            </div>

            <h1 className="heading-section text-3xl sm:text-4xl font-bold text-zinc-100">
              Provision your team&apos;s AI post-production workspace.
            </h1>

            <p className="text-sm text-zinc-400 leading-relaxed">
              Start extracting 9:16 vertical shorts, cutting transcripts at the
              word level, and exporting non-destructive Premiere Pro timelines
              in under two minutes.
            </p>

            <ul className="space-y-3 pt-2 text-xs text-zinc-300">
              {[
                `Full access to ${CAPTION_STYLES.length}+ live animated caption presets & 12 layouts`,
                "16 kHz prosody + Gemini multimodal virality ranking",
                "Export 1080p MP4, SubRip (.srt), or Premiere / DaVinci XML",
                "Multi-seat role-based access control & workspace API keys",
              ].map((benefit) => (
                <li key={benefit} className="flex items-center gap-2.5">
                  <span className="h-4 w-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-6 rounded-2xl border border-white/[0.09] bg-[#111114] p-7 space-y-5 shadow-2xl">
            <div>
              <h2 className="text-lg font-semibold text-zinc-100">
                Create workspace
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {requestedPlan
                  ? `Selected plan: ${requestedPlan.replace("_", " ").toUpperCase()}`
                  : "No credit card required for 90-minute trial."}
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Maya Lin"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Workspace / Studio name
                  </label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Founders Uncut Media"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">
                  Work email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya@foundersuncut.com"
                  className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>
                  {submitting
                    ? "Provisioning workspace..."
                    : "Launch Workspace Studio"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
      <SignupInner />
    </Suspense>
  );
}
