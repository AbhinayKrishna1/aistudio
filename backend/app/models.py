from __future__ import annotations

from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class CaptionStyle(str, Enum):
    HORMOZI_POP = "hormozi_pop"
    NEON_CREATOR = "neon_creator"
    MINIMAL_CLEAN = "minimal_clean"


class TargetLanguage(str, Enum):
    EN = "en"
    HI = "hi"
    HINGLISH = "hinglish"
    TE = "te"
    TA = "ta"
    KN = "kn"
    ML = "ml"
    MR = "mr"
    BN = "bn"
    GU = "gu"
    PA = "pa"
    OR = "or"
    ES = "es"
    FR = "fr"
    JA = "ja"


class WordToken(BaseModel):
    word: str
    start: float
    end: float
    speaker: str = "Speaker 1"
    is_filler: bool = False


class TranscriptSegment(BaseModel):
    id: int
    start: float
    end: float
    speaker: str
    speaker_x_norm: float = 0.5  # Normalized horizontal position in 16:9 frame (0..1)
    text: str
    words: List[WordToken] = Field(default_factory=list)


class VideoAsset(BaseModel):
    id: str
    filename: str
    title: str
    duration: float
    width: int
    height: int
    fps: float
    video_url: str
    is_sample: bool = False
    created_at: str


class OperationsConfig(BaseModel):
    extract_viral_clips: bool = True
    smart_reframe_9_16: bool = True
    video_style: str = "full_speaker_9_16"
    color_lut: str = "raw"
    animated_captions: bool = True
    caption_style: str = "mozi_emerald"
    remove_silence_fillers: bool = True
    ai_hooks_and_broll: bool = True
    ai_dubbing_translate: bool = False
    target_language: TargetLanguage = TargetLanguage.EN
    max_clips: int = Field(default=3, ge=1, le=6)
    gemini_api_key: Optional[str] = None


class ViralityBreakdown(BaseModel):
    overall: int
    hook_strength: int
    standalone_clarity: int
    emotional_value: int
    pacing_retention: int


class ViralClipResult(BaseModel):
    id: str
    rank: int
    title: str
    hook_headline: str
    start_time: float
    end_time: float
    original_duration: float
    final_duration: float
    silence_saved_sec: float
    virality: ViralityBreakdown
    why_viral: str
    broll_topic: str
    social_caption: str
    hashtags: List[str]
    language: str
    dubbed: bool
    aspect_ratio: str
    video_url: str
    thumbnail_url: str
    transcript_preview: str
    operations_applied: List[str]


class JobStepLog(BaseModel):
    timestamp: str
    stage: str
    message: str


class PipelineJob(BaseModel):
    id: str
    video_id: str
    status: str  # queued | processing | completed | failed
    progress: int
    current_stage: str
    config: OperationsConfig
    logs: List[JobStepLog] = Field(default_factory=list)
    clips: List[ViralClipResult] = Field(default_factory=list)
    ai_engine_used: str = "Hybrid Acoustic + Heuristic Scorer"
    error: Optional[str] = None
    created_at: str
