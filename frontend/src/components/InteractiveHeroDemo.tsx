"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe2, Pause, Play, Sliders } from "lucide-react";
import LiveCaptionRenderer from "@/components/LiveCaptionRenderer";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import { TargetLanguage } from "@/types/clipforge";

type HeroPreset =
  | "mozi_emerald"
  | "beasty_yellow"
  | "ceo_diary_serif"
  | "one_word_slam";
type DubLang = TargetLanguage;

const HERO_LANG_PACK: Record<
  DubLang,
  {
    label: string;
    c1: string[];
    c2: string[];
    c3: string[];
  }
> = {
  en: {
    label: "English",
    c1: ["RETENTION", "JUMPED", "TO", "74%", "IN", "DAYS"],
    c2: ["NEVER", "CUT", "ON", "TEXT", "ALONE"],
    c3: ["REACTIONS", "DRIVE", "3X", "MORE", "SHARES"],
  },
  hi: {
    label: "हिन्दी",
    c1: ["रिटेंशन", "सीधा", "74%", "पार", "गया"],
    c2: ["सिर्फ", "टेक्स्ट", "पर", "कट", "मत", "करो"],
    c3: ["असली", "रिएक्शन", "3X", "वायरल"],
  },
  hinglish: {
    label: "Hinglish",
    c1: ["RETENTION", "SEEDHA", "74%", "PAAR", "GAYA"],
    c2: ["SIRF", "TEXT", "PAR", "CUT", "MAT", "KARO"],
    c3: ["ASLI", "REACTIONS", "SE", "3X", "SHARES"],
  },
  te: {
    label: "తెలుగు",
    c1: ["రిటెన్షన్", "74%", "కి", "పెరిగింది"],
    c2: ["టెక్స్ట్", "మాత్రమే", "చూసి", "కట్", "చేయొద్దు"],
    c3: ["రియాక్షన్స్", "3X", "షేర్స్", "ఇస్తాయి"],
  },
  ta: {
    label: "தமிழ்",
    c1: ["ரிடென்ஷன்", "74%", "ஆக", "உயர்ந்தது"],
    c2: ["வரிகளை", "மட்டும்", "வெட்ட", "வேண்டாம்"],
    c3: ["உண்மையான", "ரியாக்ஷன்", "3X", "வைரல்"],
  },
  kn: {
    label: "ಕನ್ನಡ",
    c1: ["ರಿಟೆನ್ಷನ್", "74%", "ಕ್ಕೇರಿತು"],
    c2: ["ಕೇವಲ", "ಪಠ್ಯ", "ನೋಡಿ", "ಕಟ್", "ಮಾಡಬೇಡಿ"],
    c3: ["ರಿಯಾಕ್ಷನ್", "3X", "ಶೇರ್ಸ್", "ನೀಡುತ್ತದೆ"],
  },
  ml: {
    label: "മലയാളം",
    c1: ["റിറ്റൻഷൻ", "74%", "ആയി", "ഉയർന്നു"],
    c2: ["വാക്കുകൾ", "മാത്രം", "നോക്കി", "മുറിക്കരുത്"],
    c3: ["യഥാർത്ഥ", "ഭാവം", "3X", "വൈറൽ"],
  },
  mr: {
    label: "मराठी",
    c1: ["रिटेन्शन", "थेट", "74%", "वर", "गेले"],
    c2: ["फक्त", "टेक्स्टवर", "कट", "करू", "नका"],
    c3: ["खरी", "प्रतिक्रिया", "3X", "व्हायरल"],
  },
  bn: {
    label: "বাংলা",
    c1: ["রিটেনশন", "সোজা", "74%", "পৌঁছাল"],
    c2: ["শুধু", "টেক্সট", "দেখে", "কাটবেন", "না"],
    c3: ["আসল", "রিয়্যাকশন", "3X", "ভাইরাল"],
  },
  gu: {
    label: "ગુજરાતી",
    c1: ["રિટેન્શન", "સીધું", "74%", "થયું"],
    c2: ["ફક્ત", "ટેક્સ્ટ", "પર", "કટ", "ન", "કરો"],
    c3: ["અસલી", "રિએક્શન", "3X", "વાયરલ"],
  },
  pa: {
    label: "ਪੰਜਾਬੀ",
    c1: ["ਰਿਟੈਂਸ਼ਨ", "ਸਿੱਧਾ", "74%", "ਪਹੁੰਚਿਆ"],
    c2: ["ਸਿਰਫ਼", "ਟੈਕਸਟ", "ਤੇ", "ਕੱਟ", "ਨਾ", "ਕਰੋ"],
    c3: ["ਅਸਲੀ", "ਰਿਐਕਸ਼ਨ", "3X", "ਵਾਇਰਲ"],
  },
  or: {
    label: "ଓଡ଼ିଆ",
    c1: ["ରିଟେନସନ୍", "74%", "କୁ", "ବଢ଼ିଲା"],
    c2: ["କେବଳ", "ଟେକ୍ସଟ୍", "ଦେଖି", "କାଟନ୍ତୁ", "ନାହିଁ"],
    c3: ["ଅସଲ", "ରିଆକ୍ସନ୍", "3X", "ଭାଇରାଲ୍"],
  },
  es: {
    label: "Español",
    c1: ["RETENCIÓN", "SUBIÓ", "AL", "74%", "HOY"],
    c2: ["NUNCA", "CORTES", "SOLO", "TEXTO"],
    c3: ["REACCIONES", "DAN", "3X", "VISTAS"],
  },
  fr: {
    label: "Français",
    c1: ["RÉTENTION", "À", "74%", "EN", "JOURS"],
    c2: ["NE", "COUPEZ", "PAS", "AU", "TEXTE"],
    c3: ["RÉACTIONS", "FONT", "3X", "PARTAGES"],
  },
  ja: {
    label: "日本語",
    c1: ["視聴維持率", "74%へ", "急上昇"],
    c2: ["文字だけで", "切ると", "失敗する"],
    c3: ["リアルな", "反応が", "3倍拡散"],
  },
};

const QUICK_HERO_LANGS: DubLang[] = ["en", "hi", "hinglish", "te", "ta"];

const AUDIO_BAR_HEIGHTS = [38, 66, 84, 52, 92, 70, 44, 78, 95, 60, 48, 82];

export default function InteractiveHeroDemo() {
  const [preset, setPreset] = useState<HeroPreset>("mozi_emerald");
  const [lang, setLang] = useState<DubLang>("en");
  const [trackedSide, setTrackedSide] = useState<"left" | "right">("right");
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [tick, setTick] = useState(0);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setTrackedSide((s) => (s === "right" ? "left" : "right"));
    }, 4400);
    return () => clearInterval(id);
  }, []);

  function togglePlay(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const v = videoRefs.current[id];
    if (!v) return;
    if (v.paused) {
      v.play();
      setPausedMap((m) => ({ ...m, [id]: false }));
    } else {
      v.pause();
      setPausedMap((m) => ({ ...m, [id]: true }));
    }
  }

  const pack = HERO_LANG_PACK[lang];

  const reels = [
    {
      id: "left",
      rank: "#2",
      score: 96,
      videoSrc: "/showcase/short-creator.mp4",
      objPos: "object-[58%_center]",
      words: pack.c2,
      tag: "Dead air trimmed · -4.2s",
      cardCls: "border-white/[0.09] hover:border-white/[0.22]",
    },
    {
      id: "center",
      rank: "#1",
      score: 99,
      videoSrc: "/showcase/short-founder.mp4",
      objPos: "object-[24%_center]",
      words: pack.c1,
      tag: "9:16 EMA Speaker Lock",
      cardCls:
        "border-white/[0.20] hover:border-white/[0.32] shadow-[0_28px_70px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.06]",
    },
    {
      id: "right",
      rank: "#3",
      score: 95,
      videoSrc: "/showcase/short-keynote.mp4",
      objPos: "object-[55%_center]",
      words: pack.c3,
      tag: "Prosody peak · +310% shares",
      cardCls: "border-white/[0.09] hover:border-white/[0.22]",
    },
  ];

  return (
    <div className="relative rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#141418] to-[#0D0D10] p-4 sm:p-6 space-y-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_32px_90px_-12px_rgba(0,0,0,0.85)]">
      {/* Top Specular Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.22] to-transparent"
      />

      {/* Studio Workstation Window Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-3 text-xs">
          <div className="hidden sm:flex items-center gap-1.5 pr-2 border-r border-white/[0.07]">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700/80" />
          </div>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span className="font-medium text-zinc-200">
            Multimodal Studio Pipeline
          </span>
          <span className="hidden md:inline text-zinc-700">/</span>
          <span className="hidden md:inline font-mono text-[11px] text-zinc-500">
            01:14:22 master.mp4 → 12 ranked shorts
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-xs">
            <span className="px-2 text-zinc-500 hidden sm:inline-flex items-center gap-1">
              <Sliders className="w-3 h-3" />
            </span>
            {(
              [
                ["mozi_emerald", "Mozi"],
                ["beasty_yellow", "Impact"],
                ["ceo_diary_serif", "Editorial"],
                ["one_word_slam", "1-Word"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPreset(id)}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  preset === id
                    ? "bg-zinc-800 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap items-center rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-xs gap-0.5">
            <span className="px-2 text-zinc-500 hidden sm:inline-flex items-center">
              <Globe2 className="w-3 h-3" />
            </span>
            {QUICK_HERO_LANGS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  lang === code
                    ? "bg-zinc-100 text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {HERO_LANG_PACK[code].label}
              </button>
            ))}
            <select
              aria-label="More Indian and global languages"
              value={lang}
              onChange={(e) => setLang(e.target.value as DubLang)}
              className={`px-2 py-1 rounded-md bg-[#09090B] text-[11px] font-medium border border-white/[0.08] focus:outline-none cursor-pointer ${
                !QUICK_HERO_LANGS.includes(lang)
                  ? "text-emerald-400 border-emerald-500/40"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <optgroup label="Indian Languages (11)">
                {SUPPORTED_LANGUAGES.filter((l) => l.region === "indian").map(
                  (l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeLabel} · {l.label}
                    </option>
                  )
                )}
              </optgroup>
              <optgroup label="Global Languages">
                {SUPPORTED_LANGUAGES.filter((l) => l.region === "global").map(
                  (l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeLabel} · {l.label}
                    </option>
                  )
                )}
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      {/* Architectural Grid: 16:9 Source Monitor -> 3x 9:16 Vertical Shorts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: 16:9 Broadcast Source Monitor */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-white/[0.08] font-mono text-[10px] text-zinc-300">
                16:9 SOURCE
              </span>
              <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                TC 00:14:{String((tick % 48) + 10).padStart(2, "0")}:08
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setTrackedSide(trackedSide === "left" ? "right" : "left")
              }
              className="text-[11px] font-medium text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
            >
              Switch speaker lock ⇄
            </button>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden border border-white/[0.11] bg-black shadow-2xl">
            <video
              src="/showcase/podcast-wide.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Active Speaker EMA Face-Lock Reticle */}
            <div
              style={{ left: trackedSide === "left" ? "3%" : "65%" }}
              className="pointer-events-none absolute top-2.5 bottom-2.5 w-[32%] rounded-lg border-2 border-emerald-400/95 bg-emerald-400/[0.04] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col justify-between p-2"
            >
              <div className="flex items-center justify-between text-[9px] font-mono text-emerald-300">
                <span>9:16 CROP</span>
                <span>LOCK</span>
              </div>
              <div className="self-center text-[10px] font-medium px-2 py-0.5 rounded bg-black/85 text-zinc-100 border border-white/15 backdrop-blur-sm">
                {trackedSide === "left" ? "Alex · Host" : "Maya · Guest"}
              </div>
            </div>
          </div>

          {/* Live 16kHz Prosody Telemetry Bar */}
          <div className="rounded-xl border border-white/[0.07] bg-[#09090B] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-end gap-[2px] h-3.5 shrink-0">
                {AUDIO_BAR_HEIGHTS.map((baseH, idx) => {
                  const mod = ((baseH + ((tick * 19 + idx * 13) % 36)) % 95) + 15;
                  return (
                    <span
                      key={idx}
                      style={{ height: `${Math.min(100, mod)}%` }}
                      className="w-[2px] rounded-full bg-emerald-400/80 transition-all duration-300"
                    />
                  );
                })}
              </div>
              <span className="text-zinc-400 truncate text-[11.5px]">
                16 kHz RMS Prosody · Whisper VAD · S3 Sync
              </span>
            </div>
            <span className="tabular-nums font-mono text-[11px] font-semibold text-emerald-400 shrink-0">
              -14 LUFS
            </span>
          </div>
        </div>

        {/* Right: 3 Ranked 9:16 Vertical Output Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {reels.map((reel, idx) => {
            const isPaused = !!pausedMap[reel.id];
            return (
              <div
                key={reel.id}
                className={`group relative aspect-[9/16] rounded-xl overflow-hidden border bg-zinc-950 transition-all duration-300 hover:-translate-y-1.5 ${reel.cardCls}`}
              >
                <video
                  ref={(el) => {
                    videoRefs.current[reel.id] = el;
                  }}
                  src={reel.videoSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02] ${reel.objPos}`}
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/88" />

                <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md border border-white/15">
                    <span className="text-[10px] font-mono text-zinc-400">
                      {reel.rank}
                    </span>
                    <span className="h-2.5 w-px bg-white/15" />
                    <span className="tabular-nums text-xs font-bold text-emerald-400">
                      {reel.score}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label={isPaused ? "Play preview" : "Pause preview"}
                    onClick={(e) => togglePlay(reel.id, e)}
                    className="h-7 w-7 rounded-full bg-black/65 hover:bg-zinc-100 text-white hover:text-zinc-950 flex items-center justify-center backdrop-blur-md border border-white/15 transition cursor-pointer"
                  >
                    {isPaused ? (
                      <Play className="w-3 h-3 fill-current ml-0.5" />
                    ) : (
                      <Pause className="w-3 h-3 fill-current" />
                    )}
                  </button>
                </div>

                {lang !== "en" && (
                  <div className="absolute top-11 left-3 px-2 py-0.5 rounded bg-zinc-950/90 border border-white/15 text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
                    AI Stem Dub · {pack.label}
                  </div>
                )}

                <div className="absolute inset-x-2.5 bottom-3 space-y-2.5 z-10">
                  <div className="flex justify-center">
                    <LiveCaptionRenderer
                      styleId={preset}
                      words={reel.words}
                      activeWordIndex={tick + idx * 2}
                      size="md"
                    />
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] px-0.5">
                    <span className="text-zinc-400 truncate text-[10.5px]">
                      {reel.tag}
                    </span>
                    <Link
                      href="/studio"
                      className="text-zinc-100 font-medium hover:text-white inline-flex items-center gap-0.5 shrink-0"
                    >
                      <span>Studio</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
