from __future__ import annotations

import json
import os
import re
import shutil
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .ai_pipeline import build_transcript_for_video, execute_pipeline_job
from .auth import (
    AuthenticatedPrincipal,
    AuthTokenResponse,
    LoginRequest,
    RegisterRequest,
    SsoInitiateRequest,
    create_access_token,
    generate_workspace_api_key,
    get_current_principal,
    hash_password,
    require_role,
    verify_password,
    write_audit_log,
)
from .billing import (
    PLAN_QUOTAS_MINUTES,
    check_and_deduct_minutes,
    create_stripe_checkout_session,
    handle_stripe_webhook_event,
)
from .database import Base, engine, get_db
from .db_models import (
    ApiKeyRecord,
    AuditLog,
    Organization,
    UsageLedger,
    User,
    WorkspaceMember,
)
from .ffmpeg_utils import extract_wav_mono, get_ffmpeg_bin, probe_video
from .models import (
    JobStepLog,
    OperationsConfig,
    PipelineJob,
    TranscriptSegment,
    VideoAsset,
    ViralClipResult,
)
from .nle_exporter import (
    CustomTimelineEditRequest,
    generate_premiere_xmeml,
    generate_srt_subtitles,
    render_custom_edited_mp4,
)
from .sample_generator import ensure_sample_podcast
from .storage import ObjectStorageAdapter
from .url_ingest import ingest_remote_video_url

BASE_DIR = Path(__file__).resolve().parent.parent
MEDIA_DIR = BASE_DIR / "media"
UPLOADS_DIR = MEDIA_DIR / "uploads"
RENDERS_DIR = MEDIA_DIR / "renders"
SAMPLES_DIR = MEDIA_DIR / "samples"

for d in (MEDIA_DIR, UPLOADS_DIR, RENDERS_DIR, SAMPLES_DIR):
    d.mkdir(parents=True, exist_ok=True)

storage_adapter = ObjectStorageAdapter(local_root=MEDIA_DIR)

# Initialize database schema cleanly if Postgres/SQLite is reachable
try:
    Base.metadata.create_all(bind=engine)
except Exception:
    pass

app = FastAPI(
    title="ClipForge Enterprise AI Video Engine",
    description="Multi-Tenant AI Video Repurposing, NLE Export, S3 Storage, RBAC & Stripe Usage API",
    version="1.0.0",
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
CLIPS_INDEX: Dict[str, tuple[str, ViralClipResult]] = {}  # clip_id -> (video_id, clip)


class CreateJobRequest(BaseModel):
    video_id: str
    config: OperationsConfig = OperationsConfig()
    webhook_url: Optional[str] = None


class IngestUrlRequest(BaseModel):
    url: str


class CreateApiKeyRequest(BaseModel):
    name: str


class CheckoutSessionRequest(BaseModel):
    plan_key: str  # starter_monthly | starter_annual | pro_monthly | pro_annual


class PresignUploadRequest(BaseModel):
    filename: str
    content_type: str = "video/mp4"


class ExportCustomRenderPayload(BaseModel):
    video_id: Optional[str] = None
    edit: CustomTimelineEditRequest


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")


def _time_hms() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M:%S")


def _slugify(value: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "workspace"
    return f"{base}-{uuid.uuid4().hex[:6]}"


# ============================================================================
# SYSTEM HEALTH & CAPABILITIES
# ============================================================================
@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "ClipForge AI Video Engine",
        "version": "1.0.0-enterprise",
        "ffmpeg_ready": bool(get_ffmpeg_bin()),
        "supported_languages": [
            "en",
            "hi",
            "hinglish",
            "te",
            "ta",
            "kn",
            "ml",
            "mr",
            "bn",
            "gu",
            "pa",
            "or",
            "es",
            "fr",
            "ja",
        ],
        "exports": ["mp4_h264", "premiere_xmeml", "srt", "vtt"],
        "operations": [
            "extract_viral_clips",
            "smart_reframe_9_16",
            "animated_captions",
            "remove_silence_fillers",
            "ai_hooks_and_broll",
            "ai_dubbing_translate",
        ],
    }


# ============================================================================
# AUTHENTICATION, MULTI-TENANT WORKSPACES, SAML SSO & API KEYS
# ============================================================================
@app.post("/api/auth/register", response_model=AuthTokenResponse)
def register_workspace(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == req.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        email=req.email.lower(),
        full_name=req.full_name.strip(),
        password_hash=hash_password(req.password),
        auth_provider="email",
    )
    org = Organization(
        name=req.organization_name.strip(),
        slug=_slugify(req.organization_name),
        plan_tier="free",
        minutes_quota=PLAN_QUOTAS_MINUTES["free"],
        minutes_used=0.0,
    )
    db.add_all([user, org])
    db.flush()

    membership = WorkspaceMember(org_id=org.id, user_id=user.id, role="owner")
    db.add(membership)
    db.commit()

    write_audit_log(db, org.id, "auth.register_workspace", actor_user_id=user.id, request=request)
    token = create_access_token(sub=user.id, org_id=org.id, role="owner")
    return AuthTokenResponse(
        access_token=token,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        org_id=org.id,
        org_name=org.name,
        plan_tier=org.plan_tier,
        role="owner",
    )


@app.post("/api/auth/login", response_model=AuthTokenResponse)
def login_workspace(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower()).first()
    if not user or not user.password_hash or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    membership = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == user.id).first()
    if not membership:
        raise HTTPException(status_code=403, detail="User is not assigned to an active workspace.")

    org = db.query(Organization).filter(Organization.id == membership.org_id).first()
    assert org is not None
    write_audit_log(db, org.id, "auth.login", actor_user_id=user.id, request=request)
    token = create_access_token(sub=user.id, org_id=org.id, role=membership.role)
    return AuthTokenResponse(
        access_token=token,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        org_id=org.id,
        org_name=org.name,
        plan_tier=org.plan_tier,
        role=membership.role,
    )


@app.post("/api/auth/sso")
def initiate_saml_sso(req: SsoInitiateRequest, db: Session = Depends(get_db)):
    domain = req.work_email.split("@")[-1].lower()
    org = db.query(Organization).filter(Organization.sso_domain == domain).first()
    if not org or not org.saml_metadata_url:
        raise HTTPException(
            status_code=404,
            detail=f"No SAML 2.0 Identity Provider configured for @{domain}. Contact your workspace administrator.",
        )
    return {
        "sso_redirect_url": org.saml_metadata_url,
        "org_name": org.name,
        "protocol": "SAML_2.0",
    }


@app.get("/api/auth/me")
def current_workspace_profile(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == principal.org_id).first()
    user = db.query(User).filter(User.id == principal.user_id).first() if principal.user_id else None
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return {
        "user_id": user.id if user else None,
        "email": user.email if user else "api-key@workspace",
        "full_name": user.full_name if user else "Headless API Key",
        "org_id": org.id,
        "org_name": org.name,
        "plan_tier": org.plan_tier,
        "role": principal.role,
        "minutes_quota": org.minutes_quota,
        "minutes_used": org.minutes_used,
        "zero_data_retention": org.zero_data_retention,
    }


@app.post("/api/keys")
def create_api_key(
    req: CreateApiKeyRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    raw_secret, rec = generate_workspace_api_key(principal.org_id, req.name.strip(), db)
    write_audit_log(
        db,
        principal.org_id,
        "api_key.created",
        actor_user_id=principal.user_id,
        request=request,
        metadata={"key_prefix": rec.key_prefix, "name": rec.name},
    )
    return {
        "id": rec.id,
        "name": rec.name,
        "key_prefix": rec.key_prefix,
        "secret_key_once": raw_secret,
        "created_at": rec.created_at.isoformat(),
    }


@app.get("/api/keys")
def list_api_keys(
    principal: AuthenticatedPrincipal = Depends(require_role("editor")),
    db: Session = Depends(get_db),
):
    keys = (
        db.query(ApiKeyRecord)
        .filter(ApiKeyRecord.org_id == principal.org_id, ApiKeyRecord.revoked.is_(False))
        .order_by(ApiKeyRecord.created_at.desc())
        .all()
    )
    return [
        {
            "id": k.id,
            "name": k.name,
            "key_prefix": k.key_prefix,
            "scopes": k.scopes,
            "last_used_at": k.last_used_at.isoformat() if k.last_used_at else None,
            "created_at": k.created_at.isoformat(),
        }
        for k in keys
    ]


@app.delete("/api/keys/{key_id}")
def revoke_api_key(
    key_id: str,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    rec = (
        db.query(ApiKeyRecord)
        .filter(ApiKeyRecord.id == key_id, ApiKeyRecord.org_id == principal.org_id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="API key not found")
    rec.revoked = True
    db.commit()
    write_audit_log(db, principal.org_id, "api_key.revoked", actor_user_id=principal.user_id, request=request)
    return {"status": "revoked", "id": key_id}


# ============================================================================
# STRIPE SUBSCRIPTION BILLING, USAGE METERING & S3 PRESIGNED STORAGE
# ============================================================================
@app.post("/api/billing/checkout")
async def start_billing_checkout(
    req: CheckoutSessionRequest,
    principal: AuthenticatedPrincipal = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == principal.org_id).first()
    user = db.query(User).filter(User.id == principal.user_id).first() if principal.user_id else None
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return await create_stripe_checkout_session(
        org=org,
        plan_key=req.plan_key,
        customer_email=user.email if user else "billing@enterprise.local",
    )


@app.post("/api/billing/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(default="", alias="Stripe-Signature"),
    db: Session = Depends(get_db),
):
    raw = await request.body()
    return handle_stripe_webhook_event(raw, stripe_signature, db)


@app.get("/api/billing/usage")
def workspace_usage_ledger(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == principal.org_id).first()
    entries = (
        db.query(UsageLedger)
        .filter(UsageLedger.org_id == principal.org_id)
        .order_by(UsageLedger.created_at.desc())
        .limit(50)
        .all()
    )
    return {
        "plan_tier": org.plan_tier if org else "free",
        "minutes_quota": org.minutes_quota if org else 90.0,
        "minutes_used": org.minutes_used if org else 0.0,
        "ledger": [
            {
                "id": e.id,
                "job_id": e.job_id,
                "minutes_charged": e.minutes_charged,
                "operation_summary": e.operation_summary,
                "created_at": e.created_at.isoformat(),
            }
            for e in entries
        ],
    }


@app.get("/api/governance/audit-logs")
def list_workspace_audit_logs(
    principal: AuthenticatedPrincipal = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    logs = (
        db.query(AuditLog)
        .filter(AuditLog.org_id == principal.org_id)
        .order_by(AuditLog.created_at.desc())
        .limit(100)
        .all()
    )
    return [
        {
            "id": l.id,
            "action": l.action,
            "actor_user_id": l.actor_user_id,
            "ip_address": l.ip_address,
            "metadata": l.metadata_json,
            "created_at": l.created_at.isoformat(),
        }
        for l in logs
    ]


@app.post("/api/storage/presign")
def presign_direct_upload(
    req: PresignUploadRequest,
    principal: AuthenticatedPrincipal = Depends(require_role("editor")),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == principal.org_id).first()
    ext = Path(req.filename).suffix.lower() or ".mp4"
    obj_key = f"uploads/{principal.org_id}/{uuid.uuid4().hex[:10]}{ext}"
    return storage_adapter.create_presigned_upload_url(
        object_key=obj_key,
        content_type=req.content_type,
        custom_bucket=org.custom_s3_bucket if org else None,
    )


# ============================================================================
# VIDEO INGESTION (SAMPLE, MULTIPART UPLOAD & REMOTE URL INGESTION)
# ============================================================================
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

    delivery_url = storage_adapter.upload_file(dest_path, f"uploads/{safe_name}")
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
        video_url=delivery_url,
        is_sample=False,
        created_at=_utc_now(),
    )
    VIDEOS_DB[vid_id] = asset
    VIDEO_PATHS[vid_id] = dest_path
    return asset


@app.post("/api/videos/ingest-url", response_model=VideoAsset)
def ingest_video_from_url(req: IngestUrlRequest):
    local_path, resolved_title = ingest_remote_video_url(req.url, UPLOADS_DIR)
    vid_id = f"vid_{uuid.uuid4().hex[:8]}"
    delivery_url = storage_adapter.upload_file(local_path, f"uploads/{local_path.name}")
    meta = probe_video(local_path)
    asset = VideoAsset(
        id=vid_id,
        filename=local_path.name,
        title=resolved_title,
        duration=float(meta["duration"]),
        width=int(meta["width"]),
        height=int(meta["height"]),
        fps=float(meta["fps"]),
        video_url=delivery_url,
        is_sample=False,
        created_at=_utc_now(),
    )
    VIDEOS_DB[vid_id] = asset
    VIDEO_PATHS[vid_id] = local_path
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


# ============================================================================
# MULTIMODAL PIPELINE JOBS & CUSTOM NLE EXPORTS (MP4, PREMIERE XML, SRT)
# ============================================================================
def _worker_run_job(job_id: str, webhook_url: Optional[str] = None):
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
        for c in clips:
            CLIPS_INDEX[c.id] = (job.video_id, c)
        job.clips = clips
        job.ai_engine_used = engine_name
        job.status = "completed"
        job.progress = 100

        if webhook_url:
            import hashlib
            import hmac
            import httpx

            secret = os.environ.get("WEBHOOK_SIGNING_SECRET", "whsec_clipforge_default")
            body = json.dumps({"event": "job.completed", "job": job.model_dump()}).encode("utf-8")
            sig = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
            try:
                httpx.post(
                    webhook_url,
                    content=body,
                    headers={"Content-Type": "application/json", "X-ClipForge-Signature": f"sha256={sig}"},
                    timeout=10.0,
                )
            except Exception:
                pass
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

    thread = threading.Thread(target=_worker_run_job, args=(job_id, req.webhook_url), daemon=True)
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


@app.post("/api/renders/export")
def export_custom_timeline_mp4(payload: ExportCustomRenderPayload):
    source_path: Optional[Path] = None
    if payload.video_id and payload.video_id in VIDEO_PATHS:
        source_path = VIDEO_PATHS[payload.video_id]
    elif payload.edit.clip_id in CLIPS_INDEX:
        vid_id, _ = CLIPS_INDEX[payload.edit.clip_id]
        source_path = VIDEO_PATHS.get(vid_id)
    else:
        mp4_path, _, _ = ensure_sample_podcast(SAMPLES_DIR)
        source_path = mp4_path

    if not source_path or not source_path.exists():
        raise HTTPException(status_code=404, detail="Source media file not found for custom render.")

    rendered_mp4 = render_custom_edited_mp4(
        source_video=source_path,
        req=payload.edit,
        output_dir=RENDERS_DIR,
    )
    delivery_url = storage_adapter.upload_file(rendered_mp4, f"renders/{rendered_mp4.name}")
    return {
        "status": "rendered",
        "filename": rendered_mp4.name,
        "video_url": delivery_url,
    }


@app.get("/api/renders/{clip_id}/xml")
def download_premiere_xml(clip_id: str):
    if clip_id in CLIPS_INDEX:
        vid_id, clip = CLIPS_INDEX[clip_id]
        media_url = VIDEOS_DB[vid_id].video_url if vid_id in VIDEOS_DB else clip.video_url
        xml_str = generate_premiere_xmeml(
            sequence_title=clip.title,
            media_file_url=media_url,
            keep_intervals=[(clip.start_time, clip.end_time)],
            fps=24,
            width=1080 if clip.aspect_ratio == "9:16" else 1920,
            height=1920 if clip.aspect_ratio == "9:16" else 1080,
            markers=[(0.0, f"HOOK: {clip.hook_headline}"), (clip.final_duration * 0.36, f"B-ROLL: {clip.broll_topic}")],
        )
    else:
        xml_str = generate_premiere_xmeml(
            sequence_title=f"ClipForge Sequence {clip_id}",
            media_file_url="/media/samples/sample_podcast.mp4",
            keep_intervals=[(0.0, 14.6)],
            fps=24,
        )
    return Response(
        content=xml_str,
        media_type="application/xml",
        headers={"Content-Disposition": f'attachment; filename="{clip_id}_premiere.xml"'},
    )


@app.get("/api/renders/{clip_id}/srt")
def download_clip_srt(clip_id: str):
    if clip_id in CLIPS_INDEX:
        vid_id, clip = CLIPS_INDEX[clip_id]
        segs = get_video_transcript(vid_id)
        srt_str = generate_srt_subtitles(segs, clip_start=clip.start_time, clip_end=clip.end_time)
    else:
        srt_str = "1\n00:00:00,000 --> 00:00:03,200\nClipForge AI Studio Subtitle Track\n"
    return Response(
        content=srt_str,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{clip_id}.srt"'},
    )
