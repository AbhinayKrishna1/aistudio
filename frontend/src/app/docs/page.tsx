"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Plus, Terminal } from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import {
  createWorkspaceApiKey,
  listStoredApiKeys,
  WorkspaceApiKey,
} from "@/lib/auth";

const ENDPOINT_DOCS = [
  {
    id: "storage-presign",
    method: "POST",
    path: "/api/storage/presign",
    summary: "Generate AWS SigV4 presigned PUT & 7-day GET URLs for S3 / R2",
    ts: `const presign = await fetch("/api/storage/presign", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    filename: "episode_42_master.mp4",
    content_type: "video/mp4",
    folder: "uploads",
  }),
}).then((r) => r.json());

// Upload raw video bytes directly to S3 / Cloudflare R2
await fetch(presign.upload_url, {
  method: "PUT",
  headers: { "Content-Type": "video/mp4" },
  body: videoFile,
});`,
    python: `import requests

presign = requests.post(
    "https://aistudio.workers.dev/api/storage/presign",
    json={"filename": "episode_42.mp4", "content_type": "video/mp4", "folder": "uploads"},
).json()

with open("episode_42.mp4", "rb") as f:
    requests.put(presign["upload_url"], data=f, headers={"Content-Type": "video/mp4"})`,
    curl: `curl -X POST https://aistudio.workers.dev/api/storage/presign \\
  -H "Content-Type: application/json" \\
  -d '{"filename":"episode_42.mp4","content_type":"video/mp4","folder":"uploads"}'`,
    responseJson: `{
  "configured": true,
  "provider": "s3_sigv4",
  "bucket": "clipforge-media",
  "storage_key": "uploads/2026-12-05/94a8c1f02b11_episode_42.mp4",
  "upload_url": "https://s3.amazonaws.com/clipforge-media/uploads/...?X-Amz-Algorithm=AWS4-HMAC-SHA256...",
  "delivery_url": "https://s3.amazonaws.com/clipforge-media/uploads/...?X-Amz-Expires=604800..."
}`,
  },
  {
    id: "transcribe-audio",
    method: "POST",
    path: "/api/transcribe",
    summary: "Word-level diarized ASR (Deepgram Nova-3 -> Whisper -> Gemini Audio)",
    ts: `const form = new FormData();
form.append("audio", monoWavBlob, "source_audio.wav");

const transcript = await fetch("/api/transcribe", {
  method: "POST",
  body: form,
}).then((r) => r.json());`,
    python: `with open("source_8k_mono.wav", "rb") as wav:
    transcript = requests.post(
        "https://aistudio.workers.dev/api/transcribe",
        files={"audio": ("source.wav", wav, "audio/wav")},
    ).json()`,
    curl: `curl -X POST https://aistudio.workers.dev/api/transcribe \\
  -F "audio=@source_8k_mono.wav;type=audio/wav"`,
    responseJson: `{
  "provider": "Deepgram Nova-3 Diarized ASR",
  "segments": [
    {
      "id": 1,
      "start": 4.2,
      "end": 12.8,
      "speaker": "Speaker 1",
      "text": "Once we added animated word highlights, viewer retention jumped to 74%.",
      "words": [{ "word": "Once", "start": 4.2, "end": 4.48, "is_filler": false }]
    }
  ]
}`,
  },
  {
    id: "analyze-llm",
    method: "POST",
    path: "/api/analyze",
    summary: "Extract ranked viral clip windows via Universal LLM Link or Gemini",
    ts: `const result = await fetch("/api/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    title: "Founders Uncut Ep. 42",
    duration: 1840,
    maxClips: 3,
    targetLanguage: "en",
    dubbing: false,
    segments: transcript.segments,
  }),
}).then((r) => r.json());`,
    python: `result = requests.post(
    "https://aistudio.workers.dev/api/analyze",
    json={
        "title": "Founders Uncut Ep. 42",
        "duration": 1840,
        "maxClips": 3,
        "segments": transcript["segments"],
    },
).json()`,
    curl: `curl -X POST https://aistudio.workers.dev/api/analyze \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Ep 42","duration":1840,"maxClips":3,"segments":[...]}'`,
    responseJson: `{
  "ai_engine_used": "LLM Link (gpt-4o-mini)",
  "clips": [
    {
      "rank": 1,
      "title": "How Animated Captions Doubled Retention to 74%",
      "hook_headline": "THE 3-SECOND RETENTION RULE",
      "start_time": 45.2,
      "end_time": 61.8,
      "virality": { "overall": 99, "hook_strength": 99, "pacing_retention": 99 }
    }
  ]
}`,
  },
];

export default function DocsPage() {
  const [lang, setLang] = useState<"ts" | "python" | "curl">("ts");
  const [viewMode, setViewMode] = useState<Record<string, "req" | "res">>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<WorkspaceApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");

  useEffect(() => {
    setApiKeys(listStoredApiKeys());
  }, []);

  function copyCode(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleGenerateKey(e: React.FormEvent) {
    e.preventDefault();
    const created = await createWorkspaceApiKey(
      newKeyName || "Headless Ingestion Key"
    );
    setApiKeys(listStoredApiKeys());
    setNewKeyName("");
    if (created.secretOnce) {
      copyCode(created.id, created.secretOnce);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      <SiteNavbar />

      <div className="flex-1 max-w-7xl w-full mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sticky Left Docs Sidebar */}
        <aside className="lg:col-span-3 space-y-6 text-xs">
          <div className="sticky top-24 space-y-6">
            <div className="space-y-2">
              <div className="font-semibold uppercase tracking-wider text-zinc-500 text-[11px]">
                Developer Reference
              </div>
              <ul className="space-y-1.5 text-zinc-400">
                <li>
                  <a
                    href="#authentication"
                    className="block py-1 hover:text-zinc-100 transition"
                  >
                    1. Authentication &amp; API Keys
                  </a>
                </li>
                <li>
                  <a
                    href="#endpoints"
                    className="block py-1 hover:text-zinc-100 transition"
                  >
                    2. S3, ASR &amp; LLM Endpoints
                  </a>
                </li>
                <li>
                  <a
                    href="#webhooks"
                    className="block py-1 hover:text-zinc-100 transition"
                  >
                    3. HMAC Webhook Signatures
                  </a>
                </li>
                <li>
                  <a
                    href="#xml-spec"
                    className="block py-1 hover:text-zinc-100 transition"
                  >
                    4. Premiere Pro XMEML v5 Spec
                  </a>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4 space-y-2">
              <div className="font-mono text-[11px] text-emerald-400">
                CLOUDFLARE EDGE + FASTAPI
              </div>
              <div className="font-mono text-zinc-200 break-all">
                /api/* (Same-Origin Edge)
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                All S3 SigV4 presign, ASR transcription, and universal LLM
                routes run natively on Cloudflare Workers and FastAPI `:8090`.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Reference Column */}
        <main className="lg:col-span-9 space-y-16">
          {/* Header */}
          <section className="space-y-4 border-b border-white/[0.08] pb-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
              <Terminal className="w-3.5 h-3.5" />
              <span>DEVELOPER PLATFORM · REST, S3 SIGV4 &amp; WEBHOOKS v1</span>
            </div>
            <h1 className="heading-section text-3xl sm:text-5xl font-bold text-zinc-50">
              ClipForge Headless Video API
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
              Automate S3 presigned uploads, word-level Whisper/Deepgram
              transcription, universal LLM virality discovery, and Adobe
              Premiere XML generation programmatically.
            </p>
          </section>

          {/* Interactive API Key Provisioner */}
          <section id="authentication" className="space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-zinc-100">
                1. Authentication &amp; Workspace Keys
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Authenticate server-to-server requests with{" "}
                <code className="px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-200">
                  Authorization: Bearer cf_live_...
                </code>{" "}
                SHA-256 scoped keys.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6 space-y-4 shadow-xl">
              <form
                onSubmit={handleGenerateKey}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="flex items-center gap-2 flex-1 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 h-9 focus-within:border-zinc-400 transition">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="Key label (e.g. S3 Ingest Pipeline)..."
                    className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Generate Secret Key
                </button>
              </form>

              <div className="divide-y divide-white/[0.06] border-t border-white/[0.07] pt-2 text-xs">
                {apiKeys.map((k) => (
                  <div
                    key={k.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-medium text-zinc-200">{k.name}</span>
                      <span className="ml-3 font-mono text-zinc-400">
                        {k.secretOnce
                          ? k.secretOnce
                          : `${k.keyPrefix}••••••••••••`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-zinc-500">
                      <span>Created {k.createdAt}</span>
                      {k.secretOnce && (
                        <button
                          type="button"
                          onClick={() => copyCode(k.id, k.secretOnce!)}
                          className="text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === k.id ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Copy once
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Core REST Endpoints with Request / Response Toggle */}
          <section id="endpoints" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-zinc-100">
                2. Core S3, ASR &amp; LLM Endpoints
              </h2>

              <div className="inline-flex rounded-lg bg-[#111114] p-0.5 border border-white/[0.08] text-xs">
                {(["ts", "python", "curl"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setLang(item)}
                    className={`px-3 py-1 rounded-md font-mono uppercase transition cursor-pointer ${
                      lang === item
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              {ENDPOINT_DOCS.map((ep) => {
                const mode = viewMode[ep.id] || "req";
                const snippet = mode === "res" ? ep.responseJson : ep[lang];
                return (
                  <div
                    key={ep.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#111114] overflow-hidden shadow-xl"
                  >
                    <div className="px-5 py-3.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[11px] font-semibold">
                          {ep.method}
                        </span>
                        <code className="text-xs font-mono text-zinc-100">
                          {ep.path}
                        </code>
                        <span className="hidden sm:inline text-xs text-zinc-500">
                          — {ep.summary}
                        </span>
                      </div>

                      <div className="inline-flex rounded-md bg-[#09090B] p-0.5 border border-white/[0.07] text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setViewMode((m) => ({ ...m, [ep.id]: "req" }))
                          }
                          className={`px-2.5 py-0.5 rounded cursor-pointer ${
                            mode === "req"
                              ? "bg-zinc-800 text-zinc-100 font-medium"
                              : "text-zinc-500"
                          }`}
                        >
                          Request
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setViewMode((m) => ({ ...m, [ep.id]: "res" }))
                          }
                          className={`px-2.5 py-0.5 rounded cursor-pointer ${
                            mode === "res"
                              ? "bg-zinc-800 text-emerald-400 font-medium"
                              : "text-zinc-500"
                          }`}
                        >
                          200 Response
                        </button>
                      </div>
                    </div>

                    <div className="relative bg-[#09090B] p-5">
                      <button
                        type="button"
                        onClick={() => copyCode(`${ep.id}-${mode}`, snippet)}
                        className="absolute top-3.5 right-3.5 h-7 px-2.5 rounded border border-white/[0.10] bg-[#111114] text-[11px] text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedId === `${ep.id}-${mode}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                      <pre className="text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed pr-20">
                        <code>{snippet}</code>
                      </pre>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Webhook HMAC Verification */}
          <section id="webhooks" className="space-y-4">
            <h2 className="text-xl font-semibold text-zinc-100">
              3. Verifying HMAC-SHA256 Webhooks
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Every completion callback includes an{" "}
              <code>X-ClipForge-Signature: sha256=...</code> header computed
              with your workspace&apos;s <code>WEBHOOK_SIGNING_SECRET</code>.
            </p>
            <pre className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
              <code>{`import crypto from "node:crypto";

export function verifyClipForgeWebhook(rawBody: Buffer, headerSig: string, secret: string): boolean {
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(headerSig));
}`}</code>
            </pre>
          </section>

          {/* Premiere XML Spec */}
          <section id="xml-spec" className="space-y-4">
            <h2 className="text-xl font-semibold text-zinc-100">
              4. Non-Destructive NLE Handoff (XMEML v5 &amp; SRT)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Export from <code>/studio</code> or fetch{" "}
              <code>GET /api/renders/&#123;clip_id&#125;/xml</code> to download
              frame-accurate <code>&lt;xmeml version=&quot;5&quot;&gt;</code>{" "}
              timelines containing non-destructive jump-cut{" "}
              <code>&lt;clipitem&gt;</code> spans and sequence markers compatible
              with Adobe Premiere Pro, DaVinci Resolve, and Final Cut Pro.
            </p>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
