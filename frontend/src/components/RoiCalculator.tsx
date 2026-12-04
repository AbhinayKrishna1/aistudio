"use client";

import React, { useState } from "react";

export default function RoiCalculator() {
  const [hoursPerMonth, setHoursPerMonth] = useState(20);
  const [clipsPerHour, setClipsPerHour] = useState(10);
  const [languages, setLanguages] = useState(2);

  const totalClips = hoursPerMonth * clipsPerHour * languages;
  const manualHoursSaved = Math.round(totalClips * 0.65);
  const agencyCostSaved = totalClips * 40;

  return (
    <div className="rounded-3xl border border-white/[0.08] bg-[#111114] p-6 sm:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-7">
          <div>
            <div className="flex justify-between text-sm mb-2.5">
              <span className="font-medium text-zinc-200">
                Monthly source video hours
              </span>
              <span className="tabular-nums font-semibold text-white bg-zinc-800/90 px-2.5 py-0.5 rounded-md border border-white/10">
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
              className="w-full accent-white cursor-pointer"
            />
            <div className="flex justify-between text-xs text-zinc-500 mt-1.5">
              <span>4 hrs (Weekly podcast)</span>
              <span>160 hrs (Media network)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2.5">
              <span className="font-medium text-zinc-200">
                Shorts published per long video
              </span>
              <span className="tabular-nums font-semibold text-white bg-zinc-800/90 px-2.5 py-0.5 rounded-md border border-white/10">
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
              className="w-full accent-white cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2.5">
              <span className="font-medium text-zinc-200">
                Dubbed language channels
              </span>
              <span className="tabular-nums font-semibold text-white bg-zinc-800/90 px-2.5 py-0.5 rounded-md border border-white/10">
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
              className="w-full accent-white cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/[0.07] bg-[#09090B] p-6">
            <p className="text-xs font-medium text-zinc-400">
              Ready-to-post shorts / mo
            </p>
            <p className="tabular-nums text-3xl sm:text-4xl font-semibold text-white mt-2 tracking-tight">
              {totalClips.toLocaleString()}
            </p>
            <p className="text-xs text-zinc-500 mt-1.5">
              9:16 reframed, captioned &amp; scored
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#09090B] p-6">
            <p className="text-xs font-medium text-zinc-400">
              Editing hours saved / mo
            </p>
            <p className="tabular-nums text-3xl sm:text-4xl font-semibold text-white mt-2 tracking-tight">
              {manualHoursSaved.toLocaleString()} hrs
            </p>
            <p className="text-xs text-zinc-500 mt-1.5">
              vs. manual Premiere + subtitle passes
            </p>
          </div>

          <div className="sm:col-span-2 rounded-2xl border border-emerald-500/25 bg-[#09090B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-400">
                Estimated agency &amp; editor spend saved
              </p>
              <p className="tabular-nums text-3xl sm:text-4xl font-semibold text-white mt-1.5 tracking-tight">
                ${agencyCostSaved.toLocaleString()}
                <span className="text-sm font-normal text-zinc-500"> / mo</span>
              </p>
            </div>
            <div className="text-xs text-zinc-400 max-w-[200px] leading-relaxed">
              Based on $40 avg. agency cost per captioned, localized vertical clip.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
