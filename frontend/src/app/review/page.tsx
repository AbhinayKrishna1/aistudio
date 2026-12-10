"use client";

import React, { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageSquarePlus,
  Pause,
  Play,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import ShortVideoStage from "@/components/ShortVideoStage";

interface ReviewComment {
  id: string;
  author: string;
  role: string;
  timeSec: number;
  text: string;
  resolved: boolean;
}

function ReviewInner() {
  const params = useSearchParams();
  const title =
    params.get("title") || "How Animated Captions Doubled Retention to 74%";
  const videoSrc = params.get("video") || "/showcase/short-founder.mp4";
  const score = Number(params.get("score") || 99);
  const hook = params.get("hook") || "THE 3-SECOND RETENTION RULE";
  const preset = params.get("preset") || "mozi_emerald";
  const layout = params.get("layout") || "full_speaker_9_16";
  const lut = params.get("lut") || "raw";
  const transcriptStr =
    params.get("words") ||
    "Once we added animated word highlights and smart B-roll cutaways viewer retention jumped from 38% to 74% in one week";

  const words = transcriptStr.split(/\s+/).filter(Boolean);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(14.6);
  const [approved, setApproved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [draftAuthor, setDraftAuthor] = useState("Client Reviewer");
  const [draftComment, setDraftComment] = useState("");
  const [comments, setComments] = useState<ReviewComment[]>([
    {
      id: "rc_1",
      author: "Elena Rostova",
      role: "Producer",
      timeSec: 1.8,
      text: "Opening 3-second hook lands immediately—keep this framing.",
      resolved: true,
    },
    {
      id: "rc_2",
      author: "Marcus Vance",
      role: "Creative Lead",
      timeSec: 7.4,
      text: "Verify the 74% benchmark highlight pill stays inside caption safe margin.",
      resolved: false,
    },
  ]);

  const ratio = duration > 0 ? Math.min(0.999, currentTime / duration) : 0;
  const activeWordIndex = Math.floor(ratio * Math.max(1, words.length));

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }

  function seekTo(sec: number) {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(duration, sec));
    setCurrentTime(v.currentTime);
  }

  function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!draftComment.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        id: `rc_${Date.now()}`,
        author: draftAuthor.trim() || "Reviewer",
        role: "Stakeholder",
        timeSec: Number(currentTime.toFixed(1)),
        text: draftComment.trim(),
        resolved: false,
      },
    ]);
    setDraftComment("");
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      {/* Precision Review Header */}
      <header className="h-14 border-b border-white/[0.08] bg-[#0C0C0F] px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/studio"
            className="h-8 px-2.5 rounded-lg border border-white/[0.08] bg-zinc-900 hover:bg-zinc-800 inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Studio</span>
          </Link>
          <BrandLogo size="sm" suffix="Client Review" />
          <span className="hidden md:inline text-zinc-700">/</span>
          <span className="hidden md:inline text-xs text-zinc-300 truncate max-w-[300px]">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                navigator.clipboard.writeText(window.location.href);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }
            }}
            className="h-8 px-3 rounded-lg border border-white/[0.10] bg-[#121216] hover:bg-zinc-800 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
                <span>Copy review URL</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setApproved((v) => !v)}
            className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
              approved
                ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                : "bg-zinc-100 hover:bg-white text-zinc-950"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{approved ? "Approved for Publish" : "Approve Reel"}</span>
          </button>
        </div>
      </header>

      {/* Main Split Review Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Video Player & Frame Scrubber */}
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#111114] p-6 flex flex-col items-center space-y-5 shadow-2xl">
          <div className="w-full flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-200 truncate pr-4">
              {title}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono font-semibold shrink-0">
              {score} Virality
            </span>
          </div>

          <ShortVideoStage
            videoUrl={videoSrc}
            videoStyleId={layout}
            captionStyleId={preset}
            lutId={lut}
            words={words}
            activeWordIndex={activeWordIndex}
            hookHeadline={hook}
            progressPct={ratio * 100}
            videoRef={videoRef}
            onTimeUpdate={setCurrentTime}
            onLoadedMetadata={setDuration}
          />

          {/* Frame Scrubber Bar with Comment Pins */}
          <div className="w-full space-y-2 pt-2">
            <div className="relative flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="h-8 w-8 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-zinc-950" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-zinc-950 ml-0.5" />
                )}
              </button>

              <div className="relative flex-1">
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, duration)}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                00:{currentTime.toFixed(1).padStart(4, "0")} / 00:
                {duration.toFixed(1).padStart(4, "0")}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Frame-Accurate Timecoded Comments */}
        <aside className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#111114] p-5 flex flex-col space-y-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <MessageSquarePlus className="w-4 h-4 text-zinc-400" />
              <span>Timecoded Review Notes ({comments.length})</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-400">
              @00:{currentTime.toFixed(1).padStart(4, "0")}
            </span>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {comments.map((c) => (
              <div
                key={c.id}
                onClick={() => seekTo(c.timeSec)}
                className="rounded-xl border border-white/[0.07] bg-[#09090B] hover:border-white/[0.18] p-3.5 space-y-2 transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-200">{c.author}</span>
                    <span className="text-[10px] text-zinc-500">{c.role}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setComments((prev) =>
                        prev.map((item) =>
                          item.id === c.id
                            ? { ...item, resolved: !item.resolved }
                            : item
                        )
                      );
                    }}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer ${
                      c.resolved
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-zinc-900 text-zinc-300 border border-white/10"
                    }`}
                  >
                    <Clock className="w-2.5 h-2.5 inline mr-1" />
                    00:{c.timeSec.toFixed(1).padStart(4, "0")}{" "}
                    {c.resolved ? "· Resolved" : ""}
                  </button>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{c.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddComment}
            className="space-y-2.5 pt-3 border-t border-white/[0.07] text-xs"
          >
            <input
              type="text"
              value={draftAuthor}
              onChange={(e) => setDraftAuthor(e.target.value)}
              placeholder="Your name"
              className="w-full h-8 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-zinc-200 focus:outline-none focus:border-zinc-400"
            />
            <textarea
              rows={2}
              value={draftComment}
              onChange={(e) => setDraftComment(e.target.value)}
              placeholder={`Leave frame note at 00:${currentTime
                .toFixed(1)
                .padStart(4, "0")}...`}
              className="w-full rounded-lg bg-[#09090B] border border-white/[0.10] p-3 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400 resize-none"
            />
            <button
              type="submit"
              className="w-full h-9 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold transition cursor-pointer"
            >
              Stamp Note at 00:{currentTime.toFixed(1).padStart(4, "0")}
            </button>
          </form>
        </aside>
      </main>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
      <ReviewInner />
    </Suspense>
  );
}
