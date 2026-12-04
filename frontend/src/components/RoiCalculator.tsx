"use client";

import React, { useState } from "react";

export default function RoiCalculator() {
  const [hoursPerMonth, setHoursPerMonth] = useState(24);
  const [clipsPerHour, setClipsPerHour] = useState(8);
  const [languages, setLanguages] = useState(3);

  const totalClips = hoursPerMonth * clipsPerHour * languages;
  // Industry benchmark: ~45 mins manual editing + captioning + translation per finished short
  const manualHoursSaved = Math.round(totalClips * 0.72);
  // Typical short-form agency / editor rate ~$35-$55 per localized short
  const agencyCostSaved = totalClips * 42;

  return (
    <div className="rounded-3xl border border-slate-800/90 bg-slate-900/55 backdrop-blur-2xl p-6 sm:p-10 shadow-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Sliders */}
        <div className="lg:col-span-6 space-y-7">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-slate-200">
                Long-Form Video Volume (Hours / Month)
              </span>
              <span className="font-mono font-bold text-indigo-400">
                {hoursPerMonth} hrs/mo
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={200}
              step={4}
              value={hoursPerMonth}
              onChange={(e) => setHoursPerMonth(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>4 hrs (Solo Creator)</span>
              <span>200 hrs (Media Network)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-slate-200">
                Viral Shorts Extracted per Hour
              </span>
              <span className="font-mono font-bold text-cyan-400">
                {clipsPerHour} shorts/hr
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={15}
              step={1}
              value={clipsPerHour}
              onChange={(e) => setClipsPerHour(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-slate-200">
                Global AI Voice Dubbing Channels
              </span>
              <span className="font-mono font-bold text-purple-400">
                {languages} {languages === 1 ? "Language" : "Languages"}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={languages}
              onChange={(e) => setLanguages(Number(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>1× (Original Only)</span>
              <span>5× (EN + ES + FR + HI + JA)</span>
            </div>
          </div>
        </div>

        {/* Calculated Enterprise Output Metrics */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Monthly Studio Output
            </p>
            <p className="text-3xl sm:text-4xl font-black text-white mt-2">
              {totalClips.toLocaleString()}
            </p>
            <p className="text-xs text-indigo-300 mt-1">
              Localized 9:16 viral assets / mo
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Post-Production Time Saved
            </p>
            <p className="text-3xl sm:text-4xl font-black text-cyan-400 mt-2">
              {manualHoursSaved.toLocaleString()}h
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Manual NLE cutting &amp; subtitling eliminated
            </p>
          </div>

          <div className="sm:col-span-2 rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-950/50 via-slate-950 to-indigo-950/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
                Estimated Monthly Agency Spend Replaced
              </p>
              <p className="text-4xl font-black text-emerald-400 mt-1">
                ${agencyCostSaved.toLocaleString()}
                <span className="text-sm font-normal text-slate-400"> / mo</span>
              </p>
            </div>
            <div className="text-xs text-slate-300 max-w-[210px]">
              Rendered via single-pass FFmpeg + Gemini DAG at{" "}
              <span className="text-white font-semibold">&lt;$0.20</span> per
              source hour.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
