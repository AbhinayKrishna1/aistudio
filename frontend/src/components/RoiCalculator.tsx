"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function RoiCalculator() {
  const [hoursPerMonth, setHoursPerMonth] = useState(24);
  const [clipsPerHour, setClipsPerHour] = useState(10);
  const [languages, setLanguages] = useState(2);

  const totalClips = hoursPerMonth * clipsPerHour * languages;
  const manualHoursSaved = Math.round(totalClips * 0.65);
  const agencyCostSaved = totalClips * 40;
  const proPlanMonthly = 39;
  const effectivePerClip = (proPlanMonthly / Math.max(1, totalClips)).toFixed(2);

  return (
    <div className="rounded-3xl border border-white/[0.09] bg-gradient-to-b from-[#141418] to-[#0F0F12] p-6 sm:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_60px_rgba(0,0,0,0.6)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-7">
          <div>
            <div className="flex justify-between text-sm mb-2.5">
              <span className="font-medium text-zinc-200">
                Monthly source video hours
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold text-zinc-100 bg-zinc-900 px-2.5 py-1 rounded-md border border-white/10">
                {hoursPerMonth} hrs / mo
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={160}
              step={4}
              value={hoursPerMonth}
              onChange={(e) => setHoursPerMonth(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-zinc-500 mt-1.5">
              <span>4 hrs (Weekly podcast)</span>
              <span>160 hrs (Media network)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2.5">
              <span className="font-medium text-zinc-200">
                Shorts published per long recording
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold text-zinc-100 bg-zinc-900 px-2.5 py-1 rounded-md border border-white/10">
                {clipsPerHour} clips
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={15}
              step={1}
              value={clipsPerHour}
              onChange={(e) => setClipsPerHour(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2.5">
              <span className="font-medium text-zinc-200">
                Localized voice dubbing channels
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold text-zinc-100 bg-zinc-900 px-2.5 py-1 rounded-md border border-white/10">
                {languages} {languages === 1 ? "language" : "languages"}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={languages}
              onChange={(e) => setLanguages(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </div>

          {/* Visual Cost Efficiency Bar */}
          <div className="pt-3 border-t border-white/[0.07] space-y-2 text-xs">
            <div className="flex items-center justify-between text-zinc-400">
              <span>Unit cost per finished short</span>
              <span className="font-mono text-emerald-400 font-semibold">
                ${effectivePerClip} vs $40.00 agency avg.
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-900 border border-white/[0.06] overflow-hidden flex">
              <div className="h-full bg-emerald-400 w-[4%]" />
              <div className="h-full bg-zinc-800 flex-1" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#09090B] p-6">
            <p className="text-xs font-medium text-zinc-400">
              Publish-ready shorts / mo
            </p>
            <p className="tabular-nums text-3xl sm:text-4xl font-bold text-zinc-50 mt-2 tracking-tight">
              {totalClips.toLocaleString()}
            </p>
            <p className="text-xs text-zinc-500 mt-1.5">
              9:16 reframed, captioned &amp; scored
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#09090B] p-6">
            <p className="text-xs font-medium text-zinc-400">
              Editor hours reclaimed / mo
            </p>
            <p className="tabular-nums text-3xl sm:text-4xl font-bold text-zinc-50 mt-2 tracking-tight">
              {manualHoursSaved.toLocaleString()} hrs
            </p>
            <p className="text-xs text-zinc-500 mt-1.5">
              vs. manual Premiere &amp; subtitle passes
            </p>
          </div>

          <div className="sm:col-span-2 rounded-2xl border border-emerald-500/25 bg-[#09090B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-400">
                Estimated post-production budget saved
              </p>
              <p className="tabular-nums text-3xl sm:text-4xl font-bold text-white mt-1.5 tracking-tight">
                ${agencyCostSaved.toLocaleString()}
                <span className="text-sm font-normal text-zinc-500"> / mo</span>
              </p>
            </div>
            <Link
              href="/pricing"
              className="h-9 px-4 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition"
            >
              <span>Compare Plans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
