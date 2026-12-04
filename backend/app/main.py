from __future__ import annotations

import json
import shutil
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .ai_pipeline import build_transcript_for_video, execute_pipeline_job
from .ffmpeg_utils import extract_wav_mono, get_ffmpeg_bin, probe_video
from .models import JobStepLog, OperationsConfig, PipelineJob, TranscriptSegment, VideoAsset
from .sample_generator import ensure_sample_podcast

BASE_DIR = Path(__file__).resolve().parent.parent
MEDIA_DIR = BASE_DIR / "media"
UPLOADS_DIR = MEDIA_DIR / "uploads"
RENDERS_DIR = MEDIA_DIR / "renders"
SAMPLES_DIR = MEDIA_DIR / "samples"

for d in (MEDIA_DIR, UPLOADS_DIR, RENDERS_DIR, SAMPLES_DIR):
    d.mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title="ClipForge AI Engine",
    description="Multimodal Viral Short Extraction & Composable AI Video Operations API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/media", StaticFiles(directory=str(MEDIA_DIR)), name="media")

VIDEOS_DB: Dict[str, VideoAsset] = {}
VIDEO_PATHS: Dict[str, Path] = {}
VIDEO_SIDECARS: Dict[str, Path] = {}
JOBS_DB: Dict[str, PipelineJob] = {}


class CreateJobRequest(BaseModel):
    video_id: str
    config: OperationsConfig = OperationsConfig()


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")


def _time_hms() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M:%S")


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "ClipForge AI Video Engine",
        "ffmpeg_ready": bool(get_ffmpeg_bin()),
        "supported_languages": ["en", "es", "fr", "hi", "ja"],
        "operations": [
            "extract_viral_clips",
            "smart_reframe_9_16",
            "animated_captions",
            "remove_silence_fillers",
            "ai_hooks_and_broll",
            "ai_dubbing_translate",
        ],
    }


@app.get("/api/videos", response_model=List[VideoAsset])
def list_videos():
    return list(VIDEOS_DB.values())[::-1]


@app.post("/api/videos/sample", response_model=VideoAsset)
def load_or_create_sample_video():
    for v in VIDEOS_DB.values():
        if v.is_sample and VIDEO_PATHS.get(v.id, Path()).exists():
            return v

    mp4_path, json_path, _ = ensure_sample_podcast(SAMPLES_DIR)
    meta = probe_video(mp4_path)
    vid_id = "sample_podcast_ep42"
    asset = VideoAsset(
        id=vid_id,
        filename=mp4_path.name,
        title="Founders Uncut Ep. 42 — Scaling Creator AI (Sample)",
        duration=float(meta["duration"]),
        width=int(meta["width"]),
        height=int(meta["height"]),
        fps=float(meta["fps"]),
        video_url=f"/media/samples/{mp4_path.name}",
        is_sample=True,
        created_at=_utc_now(),
    )
    VIDEOS_DB[vid_id] = asset
    VIDEO_PATHS[vid_id] = mp4_path
    VIDEO_SIDECARS[vid_id] = json_path
    return asset


@app.post("/api/videos/upload", response_model=VideoAsset)
async def upload_video(file: UploadFile = File(...)):
    ext = Path(file.filename or "video.mp4").suffix.lower()
    if ext not in {".mp4", ".mov", ".webm", ".mkv", ".m4v"}:
        raise HTTPException(status_code=400, detail="Unsupported video file extension. Upload MP4, MOV, WebM, or MKV.")

    vid_id = f"vid_{uuid.uuid4().hex[:8]}"
    safe_name = f"{vid_id}{ext}"
    dest_path = UPLOADS_DIR / safe_name

    with dest_path.open("wb") as out_f:
        shutil.copyfileobj(file.file, out_f)

    meta = probe_video(dest_path)
    title = Path(file.filename or "Uploaded Video").stem.replace("_", " ").replace("-", " ").title()
    asset = VideoAsset(
        id=vid_id,
        filename=file.filename or safe_name,
        title=title,
        duration=float(meta["duration"]),
        width=int(meta["width"]),
        height=int(meta["height"]),
        fps=float(meta["fps"]),
        video_url=f"/media/uploads/{safe_name}",
        is_sample=False,
        created_at=_utc_now(),
    )
    VIDEOS_DB[vid_id] = asset
    VIDEO_PATHS[vid_id] = dest_path
    return asset


@app.get("/api/videos/{video_id}/transcript", response_model=List[TranscriptSegment])
def get_video_transcript(video_id: str):
    if video_id not in VIDEOS_DB:
        raise HTTPException(status_code=404, detail="Video not found")

    sidecar = VIDEO_SIDECARS.get(video_id)
    if sidecar and sidecar.exists():
        raw = json.loads(sidecar.read_text())
        return [TranscriptSegment(**item) for item in raw]

    video_path = VIDEO_PATHS[video_id]
    wav_tmp = UPLOADS_DIR / f"_{video_id}_16k.wav"
    extract_wav_mono(video_path, wav_tmp, sample_rate=16000)
    segs = build_transcript_for_video(video_path, wav_tmp)
    if wav_tmp.exists():
        wav_tmp.unlink()
    sidecar_out = UPLOADS_DIR / f"{video_id}_transcript.json"
    sidecar_out.write_text(json.dumps([s.model_dump() for s in segs], indent=2))
    VIDEO_SIDECARS[video_id] = sidecar_out
    return segs


def _worker_run_job(job_id: str):
    job = JOBS_DB[job_id]
    video_path = VIDEO_PATHS[job.video_id]
    sidecar = VIDEO_SIDECARS.get(job.video_id)

    def on_progress(pct: int, stage: str, message: str):
        job.progress = pct
        job.current_stage = stage
        job.logs.append(JobStepLog(timestamp=_time_hms(), stage=stage, message=message))

    try:
        job.status = "processing"
        clips, engine_name = execute_pipeline_job(
            video_path=video_path,
            sidecar_json=sidecar,
            config=job.config,
            renders_dir=RENDERS_DIR,
            on_progress=on_progress,
        )
        job.clips = clips
        job.ai_engine_used = engine_name
        job.status = "completed"
        job.progress = 100
    except Exception as exc:
        job.status = "failed"
        job.error = str(exc)
        job.logs.append(JobStepLog(timestamp=_time_hms(), stage="Error", message=f"Pipeline error: {exc}"))


@app.post("/api/jobs", response_model=PipelineJob)
def create_pipeline_job(req: CreateJobRequest):
    if req.video_id not in VIDEOS_DB:
        raise HTTPException(status_code=404, detail="Video asset not found")

    job_id = f"job_{uuid.uuid4().hex[:8]}"
    job = PipelineJob(
        id=job_id,
        video_id=req.video_id,
        status="queued",
        progress=2,
        current_stage="Queued",
        config=req.config,
        logs=[JobStepLog(timestamp=_time_hms(), stage="Queued", message="Initialized Multimodal Video DAG...")],
        clips=[],
        created_at=_utc_now(),
    )
    JOBS_DB[job_id] = job

    thread = threading.Thread(target=_worker_run_job, args=(job_id,), daemon=True)
    thread.start()
    return job


@app.get("/api/jobs/{job_id}", response_model=PipelineJob)
def get_pipeline_job(job_id: str):
    if job_id not in JOBS_DB:
        raise HTTPException(status_code=404, detail="Job not found")
    return JOBS_DB[job_id]


@app.get("/api/jobs", response_model=List[PipelineJob])
def list_pipeline_jobs():
    return list(JOBS_DB.values())[::-1]
