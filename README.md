# ClipForge Enterprise — AI Video Repurposing & Browser NLE Platform

ClipForge is a multi-tenant AI video repurposing & post-production SaaS platform combining a **Next.js 15 Swiss-grid NLE Workstation** with a **FastAPI + PostgreSQL + Celery + FFmpeg Multimodal Video Engine**.

## Architecture Overview

```text
aistudio/
├── .env.example                 # Environment configuration template (DB, Redis, S3, Stripe, ASR, JWT)
├── docker-compose.yml           # Full multi-container stack (Postgres 16, Redis 7, FastAPI :8090, Celery, Next.js :3000)
├── backend/
│   ├── requirements.txt         # Enterprise Python dependencies
│   └── app/
│       ├── main.py              # Unified FastAPI REST API (Auth, RBAC, Billing, S3, URL Ingest, Jobs, XML/SRT/MP4 Export)
│       ├── database.py          # SQLAlchemy 2.0 PostgreSQL / SQLite engine & session management
│       ├── db_models.py         # Multi-tenant ORM models (User, Organization, WorkspaceMember, ApiKey, Project, ClipRender, UsageLedger, AuditLog)
│       ├── auth.py              # Bcrypt password auth, JWT session tokens, cf_live_ SHA-256 API keys, SAML SSO & RBAC guards
│       ├── billing.py           # Atomic processing-minute quota metering, Stripe Checkout sessions & HMAC webhooks
│       ├── storage.py           # AWS S3 / Cloudflare R2 / GCS BYO-Bucket presigned upload & CDN adapter
│       ├── worker.py            # Celery + Redis distributed queues (ingest_cpu, gpu_ai, render_nvenc)
│       ├── url_ingest.py        # SSRF-hardened YouTube / Vimeo / Loom (yt-dlp) & direct HTTP stream ingestion
│       ├── transcription.py     # Cascading word-level ASR (Deepgram Nova-3 -> Faster-Whisper v3 -> OpenAI Whisper)
│       ├── nle_exporter.py      # Custom timeline H.264 MP4 re-encoder (12 layouts, 6 LUTs, word-cuts) + Premiere XMEML v5 & SRT generators
│       ├── ai_pipeline.py       # Multimodal virality scorer, 9:16 active speaker tracker & 28-language stem dubbing
│       └── ffmpeg_utils.py      # FFmpeg probing, 16 kHz PCM extraction, RMS prosody & silence VAD
└── frontend/
    └── src/
        ├── app/
        │   ├── page.tsx               # Enterprise Landing Page (/)
        │   ├── studio/page.tsx        # Browser NLE Workstation (/studio)
        │   ├── login/page.tsx         # Workspace Password, OAuth & SAML 2.0 SSO Sign-In (/login)
        │   ├── signup/page.tsx        # Organization & 90-Min Trial Provisioning (/signup)
        │   ├── pricing/page.tsx       # Billing Tiers, Minute Estimator & 20-Row Spec Matrix (/pricing)
        │   ├── enterprise/page.tsx    # SOC2, BYOB S3, VPC, GPU Pools & Architecture Inquiry (/enterprise)
        │   ├── docs/page.tsx          # Interactive REST API, API Key Generator & Webhook Docs (/docs)
        │   └── api/analyze/route.ts   # Standalone Next.js multimodal analysis route
        ├── components/
        │   ├── SiteNavbar.tsx         # Shared monochrome enterprise navigation + workspace session badge
        │   ├── SiteFooter.tsx         # Shared multi-column enterprise footer
        │   ├── AntigravityCanvas.tsx  # 60fps HiDPI orbital cursor field
        │   ├── ShortVideoStage.tsx    # Real-time 12-layout + 6-LUT video stage
        │   ├── LiveCaptionRenderer.tsx# 56+ live word-level animated caption presets
        │   └── AiMagneticTimeline.tsx # 4-lane docked NLE magnetic timeline
        └── lib/
            ├── api.ts                 # Hybrid FastAPI / Standalone Studio client + URL ingest
            ├── auth.ts                # Workspace JWT/SSO session, Stripe checkout & API key client
            └── exporters.ts           # Real Premiere Pro XMEML (.xml), SubRip (.srt) & Canvas/FFmpeg video exporter
```

## Cloudflare GitHub Auto-Build (`*.workers.dev`)

Just like `puremp3`, this repository is structured at the root so Cloudflare Workers Builds compiles and deploys automatically as soon as you connect your GitHub repository:

- **Root [wrangler.jsonc](file:///Users/pa20647321/aistudio/wrangler.jsonc):** Serves static Next.js pages + studio MP4 previews from `./frontend/out` on Cloudflare Static Assets CDN and routes `/api/*` (`run_worker_first`) to [src/worker.js](file:///Users/pa20647321/aistudio/src/worker.js).
- **Cloudflare Dashboard → Workers & Pages → Create Worker (Connect GitHub):**
  - **Root directory:** `/`
  - **Build command:** `npm ci && npm run build:cloudflare` *(or default `npm run build`)*
  - **Deploy command:** `npx wrangler deploy`
  - **Build environment variable:** `NODE_VERSION=22`
- **Optional Cloudflare Secrets (`Settings → Variables and secrets`):**
  - `GEMINI_API_KEY` — Live Gemini 2.5 Flash multimodal virality insights on `/api/analyze`
  - `JWT_SECRET_KEY` — Custom 32+ char secret for HS256 workspace session signing
  - `STRIPE_SECRET_KEY` — Live Stripe subscription checkout sessions
  - `BACKEND_ORIGIN` — Upstream URL if pairing with a dedicated Python FastAPI + FFmpeg GPU container

## Running Locally (When Ready)

1. **Copy `.env.example` to `.env`** and configure optional keys (`DATABASE_URL`, `REDIS_URL`, `STRIPE_SECRET_KEY`, `S3_BUCKET_NAME`, `DEEPGRAM_API_KEY`, `GEMINI_API_KEY`).
2. **Frontend (`localhost:3000`):**
   ```bash
   cd frontend && npm run dev
   ```
3. **Backend API (`localhost:8090`) & Optional Celery Worker:**
   ```bash
   cd backend
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8090
   ```
