from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def _uuid() -> str:
    return uuid.uuid4().hex


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    password_hash: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    auth_provider: Mapped[str] = mapped_column(String(40), default="email")  # email | google | github | saml
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    memberships: Mapped[list["WorkspaceMember"]] = relationship(back_populates="user")


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    plan_tier: Mapped[str] = mapped_column(String(32), default="starter")  # free | starter | pro | enterprise

    # Metering & Dual Credit Pools (Short-Caption Credits vs Long-Video Analysis Minutes)
    minutes_quota: Mapped[float] = mapped_column(Float, default=90.0)
    minutes_used: Mapped[float] = mapped_column(Float, default=0.0)
    short_caption_credits_sec: Mapped[float] = mapped_column(Float, default=600.0)
    long_video_credits_min: Mapped[float] = mapped_column(Float, default=30.0)
    monthly_spend_cap_inr: Mapped[float] = mapped_column(Float, default=10000.0)
    monthly_spend_used_inr: Mapped[float] = mapped_column(Float, default=0.0)
    stripe_customer_id: Mapped[Optional[str]] = mapped_column(String(120), nullable=True, index=True)
    stripe_subscription_id: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)

    # Enterprise Governance & BYO Storage
    sso_domain: Mapped[Optional[str]] = mapped_column(String(160), nullable=True, index=True)
    saml_metadata_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    zero_data_retention: Mapped[bool] = mapped_column(Boolean, default=False)
    custom_s3_bucket: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    custom_s3_region: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    brand_kit_json: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    members: Mapped[list["WorkspaceMember"]] = relationship(back_populates="organization")
    projects: Mapped[list["ProjectRecord"]] = relationship(back_populates="organization")


class WorkspaceMember(Base):
    __tablename__ = "workspace_members"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    org_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(32), default="owner")  # owner | admin | editor | viewer
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    organization: Mapped["Organization"] = relationship(back_populates="members")
    user: Mapped["User"] = relationship(back_populates="memberships")


class ApiKeyRecord(Base):
    __tablename__ = "api_keys"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    org_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    key_prefix: Mapped[str] = mapped_column(String(24), nullable=False)  # e.g. cf_live_89a1
    key_sha256: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    scopes: Mapped[list] = mapped_column(JSON, default=lambda: ["videos:write", "jobs:write", "clips:read"])
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    last_used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ProjectRecord(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    org_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    created_by_id: Mapped[Optional[str]] = mapped_column(ForeignKey("users.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    source_type: Mapped[str] = mapped_column(String(32), default="upload")  # upload | url | s3
    source_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    duration_sec: Mapped[float] = mapped_column(Float, default=0.0)
    width: Mapped[int] = mapped_column(Integer, default=1920)
    height: Mapped[int] = mapped_column(Integer, default=1080)
    transcript_json: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(32), default="ready")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    organization: Mapped["Organization"] = relationship(back_populates="projects")
    clips: Mapped[list["ClipRenderRecord"]] = relationship(back_populates="project")


class ClipRenderRecord(Base):
    __tablename__ = "clip_renders"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    rank: Mapped[int] = mapped_column(Integer, default=1)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    start_sec: Mapped[float] = mapped_column(Float, nullable=False)
    end_sec: Mapped[float] = mapped_column(Float, nullable=False)
    virality_score: Mapped[int] = mapped_column(Integer, default=90)
    virality_json: Mapped[dict] = mapped_column(JSON, default=dict)
    timeline_edits_json: Mapped[dict] = mapped_column(JSON, default=dict)
    storage_mp4_key: Mapped[str] = mapped_column(String(512), nullable=False)
    storage_xml_key: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    language: Mapped[str] = mapped_column(String(16), default="en")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    project: Mapped["ProjectRecord"] = relationship(back_populates="clips")


class UsageLedger(Base):
    __tablename__ = "usage_ledger"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    org_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[str] = mapped_column(String(64), index=True)
    minutes_charged: Mapped[float] = mapped_column(Float, nullable=False)
    operation_summary: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    org_id: Mapped[str] = mapped_column(String(36), index=True)
    actor_user_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    action: Mapped[str] = mapped_column(String(120), nullable=False)  # e.g. auth.sso_login, clip.exported
    ip_address: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


# ============================================================================
# KLIPVANTA MASTER SPEC v1.0 — PRODUCT B & METERING ENTITIES
# ============================================================================
class LongVideoSource(Base):
    __tablename__ = "long_video_sources"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    tenant_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[str] = mapped_column(String(36), index=True)
    source_type: Mapped[str] = mapped_column(String(32), default="upload")  # upload | cloud_import | authorized_url
    source_reference: Mapped[str] = mapped_column(Text, nullable=False)
    rights_confirmed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    media_asset_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    transcript_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True, index=True)
    chunk_checkpoints_json: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(32), default="queued", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ReelCandidate(Base):
    __tablename__ = "reel_candidates"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    tenant_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[str] = mapped_column(String(36), index=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("long_video_sources.id", ondelete="CASCADE"), index=True)
    start_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    end_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    score: Mapped[int] = mapped_column(Integer, default=80)
    score_reasons_json: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(32), default="candidates_ready")
    model_version: Mapped[str] = mapped_column(String(64), default="klipvanta-heuristic-v1")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ReelEdit(Base):
    __tablename__ = "reel_edits"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    tenant_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    candidate_id: Mapped[str] = mapped_column(ForeignKey("reel_candidates.id", ondelete="CASCADE"), index=True)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    in_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    out_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    crop_keyframes_json: Mapped[list] = mapped_column(JSON, default=list)
    caption_track_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    caption_tracks_json: Mapped[dict] = mapped_column(JSON, default=dict)
    style_json: Mapped[dict] = mapped_column(JSON, default=dict)
    title: Mapped[str] = mapped_column(String(255), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    hashtags_json: Mapped[list] = mapped_column(JSON, default=list)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ReelExport(Base):
    __tablename__ = "reel_exports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    tenant_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    reel_edit_id: Mapped[str] = mapped_column(ForeignKey("reel_edits.id", ondelete="CASCADE"), index=True)
    render_job_id: Mapped[str] = mapped_column(String(64), index=True)
    output_asset_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    output_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    format: Mapped[str] = mapped_column(String(16), default="mp4")  # mp4 | srt | vtt
    aspect_ratio: Mapped[str] = mapped_column(String(16), default="9:16")  # 9:16 | 1:1 | 16:9
    resolution: Mapped[str] = mapped_column(String(24), default="1080x1920")
    status: Mapped[str] = mapped_column(String(32), default="queued", index=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class AiUsageEvent(Base):
    __tablename__ = "ai_usage_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    tenant_id: Mapped[str] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[str] = mapped_column(String(64), index=True)
    operation: Mapped[str] = mapped_column(String(64), nullable=False)  # stt_sarvam | indicxlit_batch | indictrans2 | reel_rank | render_mp4
    input_units: Mapped[float] = mapped_column(Float, default=0.0)
    provider: Mapped[str] = mapped_column(String(64), nullable=False)
    estimated_cost: Mapped[float] = mapped_column(Float, default=0.0)  # INR
    actual_cost: Mapped[float] = mapped_column(Float, default=0.0)  # INR
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
