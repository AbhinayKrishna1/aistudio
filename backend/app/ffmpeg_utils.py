from __future__ import annotations

import os
import re
import shutil
import subprocess
import wave
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np


def get_ffmpeg_bin() -> str:
    env_ffmpeg = os.environ.get("FFMPEG_BIN")
    if env_ffmpeg and os.path.exists(env_ffmpeg):
        return env_ffmpeg
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as exc:
        raise RuntimeError(
            "FFmpeg binary not found. Install ffmpeg (e.g., `brew install ffmpeg`) or set FFMPEG_BIN."
        ) from exc


def probe_video(video_path: str | Path) -> Dict[str, float | int | bool]:
    """Probe video metadata using `ffmpeg -i` stderr (no ffprobe dependency needed)."""
    ffmpeg = get_ffmpeg_bin()
    proc = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(video_path)],
        capture_output=True,
        text=True,
    )
    stderr = proc.stderr or ""

    duration = 0.0
    dur_match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", stderr)
    if dur_match:
        h, m, s = dur_match.groups()
        duration = int(h) * 3600 + int(m) * 60 + float(s)

    width, height = 1280, 720
    res_match = re.search(r"Stream #.*Video:.*?,\s*(\d{2,5})x(\d{2,5})(?:[\s,\[])", stderr)
    if res_match:
        width, height = int(res_match.group(1)), int(res_match.group(2))

    fps = 24.0
    fps_match = re.search(r"(\d+(?:\.\d+)?)\s*fps", stderr)
    if fps_match:
        fps = float(fps_match.group(1))

    has_audio = bool(re.search(r"Stream #.*Audio:", stderr))

    return {
        "duration": round(max(duration, 0.1), 2),
        "width": width,
        "height": height,
        "fps": round(min(max(fps, 12.0), 60.0), 2),
        "has_audio": has_audio,
    }


def extract_wav_mono(video_path: str | Path, wav_path: str | Path, sample_rate: int = 16000) -> Path:
    """Extract 16-bit mono PCM WAV from video, or write silent WAV if video has no audio."""
    wav_path = Path(wav_path)
    meta = probe_video(video_path)
    ffmpeg = get_ffmpeg_bin()

    if meta["has_audio"]:
        cmd = [
            ffmpeg,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(video_path),
            "-vn",
            "-ac",
            "1",
            "-ar",
            str(sample_rate),
            "-acodec",
            "pcm_s16le",
            str(wav_path),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode == 0 and wav_path.exists():
            return wav_path

    # Fallback: write silent WAV matching duration
    n_samples = max(int(float(meta["duration"]) * sample_rate), sample_rate)
    samples = np.zeros(n_samples, dtype=np.int16)
    write_wav_int16(wav_path, samples, sample_rate)
    return wav_path


def read_wav_float(wav_path: str | Path) -> Tuple[np.ndarray, int]:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
        n_channels = wf.getnchannels()
    audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if n_channels > 1:
        audio = audio.reshape(-1, n_channels).mean(axis=1)
    return audio, sr


def write_wav_int16(wav_path: str | Path, samples: np.ndarray, sample_rate: int = 16000) -> None:
    clipped = np.clip(samples, -32768, 32767).astype(np.int16)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(clipped.tobytes())


def compute_rms_envelope(wav_path: str | Path, hop_sec: float = 0.05) -> Tuple[np.ndarray, float]:
    """Return (rms_values_normalized_0_to_1, hop_sec)."""
    audio, sr = read_wav_float(wav_path)
    hop = max(int(sr * hop_sec), 1)
    if len(audio) < hop:
        return np.array([0.0], dtype=np.float32), hop_sec
    n_hops = len(audio) // hop
    frames = audio[: n_hops * hop].reshape(n_hops, hop)
    rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-9)
    p95 = float(np.percentile(rms, 95)) if len(rms) > 0 else 1.0
    norm = np.clip(rms / max(p95, 1e-4), 0.0, 1.0)
    return norm.astype(np.float32), hop_sec


def detect_speech_keep_intervals(
    wav_path: str | Path,
    clip_start: float,
    clip_end: float,
    silence_thresh: float = 0.08,
    min_silence_sec: float = 0.36,
    pad_sec: float = 0.06,
) -> List[Tuple[float, float]]:
    """
    Detect active speech intervals inside [clip_start, clip_end] (in source video seconds)
    and collapse silent gaps longer than `min_silence_sec`.
    """
    rms, hop_sec = compute_rms_envelope(wav_path, hop_sec=0.04)
    i0 = max(0, int(clip_start / hop_sec))
    i1 = min(len(rms), int(np.ceil(clip_end / hop_sec)))
    if i1 <= i0 + 4:
        return [(clip_start, clip_end)]

    sub = rms[i0:i1]
    # Adaptive threshold if clip is quiet overall
    thresh = min(silence_thresh, float(np.median(sub)) * 0.55 + 0.015)
    is_speech = sub > thresh

    # Find silent runs >= min_silence_sec
    min_silent_hops = max(1, int(min_silence_sec / hop_sec))
    keep_mask = np.ones_like(is_speech, dtype=bool)

    idx = 0
    n = len(is_speech)
    while idx < n:
        if not is_speech[idx]:
            end_idx = idx
            while end_idx < n and not is_speech[end_idx]:
                end_idx += 1
            if (end_idx - idx) >= min_silent_hops:
                pad_hops = int(pad_sec / hop_sec)
                cut_s = idx + pad_hops
                cut_e = end_idx - pad_hops
                if cut_e > cut_s:
                    keep_mask[cut_s:cut_e] = False
            idx = end_idx
        else:
            idx += 1

    intervals: List[Tuple[float, float]] = []
    idx = 0
    while idx < n:
        if keep_mask[idx]:
            end_idx = idx
            while end_idx < n and keep_mask[end_idx]:
                end_idx += 1
            s_t = max(clip_start, (i0 + idx) * hop_sec)
            e_t = min(clip_end, (i0 + end_idx) * hop_sec)
            if e_t - s_t >= 0.12:
                intervals.append((round(s_t, 3), round(e_t, 3)))
            idx = end_idx
        else:
            idx += 1

    if not intervals:
        return [(clip_start, clip_end)]
    return intervals


def load_font(size: int, bold: bool = True, lang: str = "en"):
    from PIL import ImageFont

    candidates: List[str] = []
    indic_font_map: Dict[str, List[str]] = {
        "hi": [
            "/System/Library/Fonts/Kohinoor.ttc",
            "/System/Library/Fonts/SFIndia.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf",
        ],
        "mr": [
            "/System/Library/Fonts/Kohinoor.ttc",
            "/System/Library/Fonts/SFIndia.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf",
        ],
        "te": [
            "/System/Library/Fonts/KohinoorTelugu.ttc",
            "/System/Library/Fonts/Supplemental/Telugu Sangam MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansTelugu-Bold.ttf",
        ],
        "ta": [
            "/System/Library/Fonts/Supplemental/Tamil Sangam MN.ttc",
            "/System/Library/Fonts/Supplemental/Tamil MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansTamil-Bold.ttf",
        ],
        "kn": [
            "/System/Library/Fonts/Supplemental/Kannada Sangam MN.ttc",
            "/System/Library/Fonts/Supplemental/Kannada MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansKannada-Bold.ttf",
        ],
        "ml": [
            "/System/Library/Fonts/Supplemental/Malayalam Sangam MN.ttc",
            "/System/Library/Fonts/Supplemental/Malayalam MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansMalayalam-Bold.ttf",
        ],
        "bn": [
            "/System/Library/Fonts/KohinoorBangla.ttc",
            "/System/Library/Fonts/Supplemental/Bangla Sangam MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf",
        ],
        "gu": [
            "/System/Library/Fonts/KohinoorGujarati.ttc",
            "/System/Library/Fonts/Supplemental/Gujarati Sangam MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansGujarati-Bold.ttf",
        ],
        "pa": [
            "/System/Library/Fonts/Supplemental/Gurmukhi MN.ttc",
            "/System/Library/Fonts/Supplemental/Gurmukhi Sangam MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansGurmukhi-Bold.ttf",
        ],
        "or": [
            "/System/Library/Fonts/Supplemental/Oriya Sangam MN.ttc",
            "/System/Library/Fonts/Supplemental/Oriya MN.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansOriya-Bold.ttf",
        ],
    }
    if lang in indic_font_map:
        candidates.extend(indic_font_map[lang])
    elif lang == "ja":
        candidates.extend(
            [
                "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc",
                "/System/Library/Fonts/Hiragino Sans GB.ttc",
                "/Library/Fonts/Arial Unicode.ttf",
            ]
        )

    candidates.extend(
        [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/SFNSRounded.ttf",
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/System/Library/Fonts/SFNS.ttf",
        ]
    )
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size=size)
            except Exception:
                continue
    return ImageFont.load_default()
