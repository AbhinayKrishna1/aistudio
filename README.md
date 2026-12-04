# ClipForge AI — Multimodal Viral Short Extractor & Video AI Studio

ClipForge AI turns long-form videos (podcasts, interviews, webinars, founder talks, livestreams) into studio-grade vertical shorts using a **Composable Multimodal Operations DAG**.

## Project Structure

```text
clipforge-ai/
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py              # FastAPI REST endpoints + async pipeline runner + static media server
│       ├── models.py            # Pydantic schemas for assets, DAG config, virality scores & jobs
│       ├── ai_pipeline.py       # Multimodal virality scorer, jump-cut pruner, 9:16 tracker, captions, B-roll & dubbing
│       ├── ffmpeg_utils.py      # FFmpeg probing, 16kHz PCM audio extraction, RMS prosody & silence VAD
│       └── sample_generator.py  # Built-in 16:9 dual-speaker podcast synthesizer for 1-click demo testing
├── frontend/
│   ├── package.json
│   └── src/
│       ├── types/clipforge.ts             # Shared TypeScript studio schemas
│       ├── lib/api.ts                     # Typed FastAPI client
│       ├── components/
│       │   ├── SpotlightCard.tsx          # Cursor-tracked radial glow & 3D tilt card
│       │   ├── InteractiveHeroDemo.tsx    # Live 16:9 -> 9:16 caption/dubbing/B-roll simulator
│       │   └── RoiCalculator.tsx          # Interactive enterprise hours & agency cost calculator
│       └── app/
│           ├── globals.css                # Aurora keyframes, marquee, shimmer & grid styling
│           ├── layout.tsx                 # Next.js root layout
│           ├── page.tsx                   # Enterprise Interactive SaaS Landing Page (/)
│           └── studio/page.tsx            # Interactive AI Video Studio Workspace (/studio)
└── docker-compose.yml           # Optional 1-command containerized launch
```

## Quick Start (Local Development)

### Prerequisites
- Python 3.11+ and `ffmpeg` installed on your PATH (`brew install ffmpeg` on macOS)
- Node.js 20+
- *(Optional)* `GEMINI_API_KEY` for live Gemini 2.5 Flash viral clip discovery & multilingual translation (falls back automatically to the built-in Hybrid Acoustic + Narrative Hook Scorer when omitted).

### 1. Start the Python FastAPI Video Engine
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Start the Next.js Web Studio
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`, click **Load Sample Founder Podcast** (or upload any `.mp4`/`.mov` video), toggle your desired AI video operations, and click **Extract Viral Shorts & Run AI Operations**.
