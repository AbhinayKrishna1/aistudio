from __future__ import annotations

import json
import math
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw

from .ffmpeg_utils import get_ffmpeg_bin, load_font, read_wav_float, write_wav_int16
from .models import TranscriptSegment, WordToken


PODCAST_SCRIPT: List[Dict] = [
    {
        "speaker": "Alex (Host)",
        "x_norm": 0.27,
        "voice": "Daniel",
        "pitch_hz": 132.0,
        "pause_after": 0.9,
        "text": "Welcome back to Founders Uncut. um Today Maya is sharing how they scaled creator video AI to two million clips.",
    },
    {
        "speaker": "Maya (Founder)",
        "x_norm": 0.73,
        "voice": "Samantha",
        "pitch_hz": 205.0,
        "pause_after": 1.1,
        "text": "Here is the brutal truth: ninety percent of AI video tools fail because they only read text transcripts and ignore visual energy.",
    },
    {
        "speaker": "Maya (Founder)",
        "x_norm": 0.73,
        "voice": "Samantha",
        "pitch_hz": 210.0,
        "pause_after": 1.0,
        "text": "uh When someone laughs, slams the desk, or reveals a chart, pure text models miss the magic moment completely.",
    },
    {
        "speaker": "Alex (Host)",
        "x_norm": 0.27,
        "voice": "Daniel",
        "pitch_hz": 136.0,
        "pause_after": 0.85,
        "text": "So what actually makes a thirty second vertical short go viral on Reels and YouTube Shorts right now?",
    },
    {
        "speaker": "Maya (Founder)",
        "x_norm": 0.73,
        "voice": "Samantha",
        "pitch_hz": 212.0,
        "pause_after": 1.15,
        "text": "It comes down to the three second scroll stop rule: open with a bold visual hook, cut every dead pause, and track the speaker's eyes.",
    },
    {
        "speaker": "Maya (Founder)",
        "x_norm": 0.73,
        "voice": "Samantha",
        "pitch_hz": 208.0,
        "pause_after": 0.95,
        "text": "um Once we added animated word highlights and smart B-roll cutaways, average viewer retention jumped from thirty eight percent to seventy four percent!",
    },
    {
        "speaker": "Alex (Host)",
        "x_norm": 0.27,
        "voice": "Daniel",
        "pitch_hz": 135.0,
        "pause_after": 0.8,
        "text": "And now creators are dubbing those exact shorts into Spanish, Hindi, and Japanese automatically?",
    },
    {
        "speaker": "Maya (Founder)",
        "x_norm": 0.73,
        "voice": "Samantha",
        "pitch_hz": 214.0,
        "pause_after": 0.6,
        "text": "Exactly! Stem-separated AI voice dubbing turns one English podcast into five global channels overnight with zero extra filming.",
    },
]

FILLER_SET = {"um", "uh", "erm", "ah"}


def _synthesize_utterance_audio(text: str, voice: str, pitch_hz: float, sr: int = 16000) -> np.ndarray:
    """Try macOS `say` TTS for real speech; fall back to natural syllable-modulated harmonic synth."""
    say_bin = shutil.which("say")
    ffmpeg = get_ffmpeg_bin()
    if say_bin:
        with tempfile.TemporaryDirectory() as tmp:
            aiff_path = Path(tmp) / "line.aiff"
            wav_path = Path(tmp) / "line.wav"
            r1 = subprocess.run(
                [say_bin, "-v", voice, "-r", "192", "-o", str(aiff_path), text],
                capture_output=True,
            )
            if r1.returncode == 0 and aiff_path.exists():
                r2 = subprocess.run(
                    [
                        ffmpeg,
                        "-y",
                        "-hide_banner",
                        "-loglevel",
                        "error",
                        "-i",
                        str(aiff_path),
                        "-ac",
                        "1",
                        "-ar",
                        str(sr),
                        "-acodec",
                        "pcm_s16le",
                        str(wav_path),
                    ],
                    capture_output=True,
                )
                if r2.returncode == 0 and wav_path.exists():
                    samples, _ = read_wav_float(wav_path)
                    if len(samples) > sr // 4:
                        return samples

    # Fallback: syllable-cadenced harmonic speech-like waveform
    words = text.split()
    chunks: List[np.ndarray] = []
    for idx, w in enumerate(words):
        clean = w.strip(".,!?:;").lower()
        dur = max(0.16, min(0.46, 0.09 + 0.042 * len(clean)))
        n = int(sr * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        f0 = pitch_hz * (1.0 + 0.06 * math.sin(idx * 1.3))
        sig = (
            0.55 * np.sin(2 * np.pi * f0 * t)
            + 0.25 * np.sin(2 * np.pi * 2.0 * f0 * t)
            + 0.12 * np.sin(2 * np.pi * 3.0 * f0 * t)
        )
        env = np.sin(np.pi * np.linspace(0, 1, n)) ** 0.65
        if clean in FILLER_SET:
            sig *= 0.6
        chunks.append((sig * env * 0.42).astype(np.float32))
        if clean in FILLER_SET:
            chunks.append(np.zeros(int(sr * 0.35), dtype=np.float32))
        else:
            chunks.append(np.zeros(int(sr * 0.045), dtype=np.float32))
    return np.concatenate(chunks) if chunks else np.zeros(sr, dtype=np.float32)


def ensure_sample_podcast(media_dir: Path) -> Tuple[Path, Path, List[TranscriptSegment]]:
    """
    Generate (or return cached) 1280x720 16:9 multi-speaker founder podcast MP4 + transcript JSON.
    """
    media_dir.mkdir(parents=True, exist_ok=True)
    mp4_path = media_dir / "sample_founder_podcast.mp4"
    json_path = media_dir / "sample_founder_podcast.json"

    if mp4_path.exists() and json_path.exists():
        raw = json.loads(json_path.read_text())
        segments = [TranscriptSegment(**seg) for seg in raw]
        return mp4_path, json_path, segments

    sr = 16000
    audio_parts: List[np.ndarray] = [np.zeros(int(0.35 * sr), dtype=np.float32)]
    cursor = 0.35
    segments: List[TranscriptSegment] = []

    for seg_idx, item in enumerate(PODCAST_SCRIPT):
        utterance = _synthesize_utterance_audio(item["text"], item["voice"], item["pitch_hz"], sr=sr)
        utt_dur = len(utterance) / sr
        seg_start = cursor
        seg_end = cursor + utt_dur

        raw_words = item["text"].split()
        weights = [max(1.2, len(w.strip(".,!?:;"))) for w in raw_words]
        total_w = sum(weights)
        w_cursor = seg_start
        word_tokens: List[WordToken] = []

        for w, weight in zip(raw_words, weights):
            w_dur = utt_dur * (weight / total_w)
            clean = w.strip(".,!?:;").lower()
            word_tokens.append(
                WordToken(
                    word=w,
                    start=round(w_cursor, 3),
                    end=round(w_cursor + w_dur * 0.92, 3),
                    speaker=item["speaker"],
                    is_filler=(clean in FILLER_SET),
                )
            )
            w_cursor += w_dur

        segments.append(
            TranscriptSegment(
                id=seg_idx + 1,
                start=round(seg_start, 3),
                end=round(seg_end, 3),
                speaker=item["speaker"],
                speaker_x_norm=item["x_norm"],
                text=item["text"],
                words=word_tokens,
            )
        )

        audio_parts.append(utterance.astype(np.float32))
        pause_samples = np.zeros(int(item["pause_after"] * sr), dtype=np.float32)
        audio_parts.append(pause_samples)
        cursor = seg_end + item["pause_after"]

    full_audio = np.concatenate(audio_parts)
    # Add subtle studio ambient bed (-38 dB warm hum/chord so stem bed is continuous)
    t_all = np.linspace(0, len(full_audio) / sr, len(full_audio), endpoint=False)
    ambient = 0.012 * (np.sin(2 * np.pi * 110.0 * t_all) + 0.5 * np.sin(2 * np.pi * 165.0 * t_all))
    mixed_audio = np.clip((full_audio + ambient) * 30000.0, -32767, 32767)

    wav_tmp = media_dir / "_sample_audio.wav"
    write_wav_int16(wav_tmp, mixed_audio, sample_rate=sr)

    total_dur = len(full_audio) / sr
    fps = 24
    width, height = 1280, 720
    total_frames = int(total_dur * fps)

    font_title = load_font(26, bold=True)
    font_name = load_font(22, bold=True)
    font_sub = load_font(18, bold=False)

    ffmpeg = get_ffmpeg_bin()
    cmd = [
        ffmpeg,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{width}x{height}",
        "-r",
        str(fps),
        "-i",
        "-",
        "-i",
        str(wav_tmp),
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-shortest",
        "-movflags",
        "+faststart",
        str(mp4_path),
    ]

    # Pre-build studio background gradient
    yy = np.linspace(0, 1, height, dtype=np.float32)[:, None]
    xx = np.linspace(0, 1, width, dtype=np.float32)[None, :]
    bg = np.zeros((height, width, 3), dtype=np.uint8)
    bg[:, :, 0] = np.clip(14 + 18 * (1 - yy) + 12 * xx, 0, 255).astype(np.uint8)
    bg[:, :, 1] = np.clip(17 + 22 * (1 - yy), 0, 255).astype(np.uint8)
    bg[:, :, 2] = np.clip(32 + 38 * (1 - yy) + 20 * (1 - xx), 0, 255).astype(np.uint8)
    base_img = Image.fromarray(bg, mode="RGB")
    base_draw = ImageDraw.Draw(base_img)
    # Studio divider & header bar
    base_draw.rounded_rectangle((36, 26, 440, 74), radius=14, fill=(24, 30, 52), outline=(79, 98, 168), width=2)
    base_draw.text((56, 36), "FOUNDERS UNCUT  •  EP. 42", fill=(226, 232, 255), font=font_title)
    base_draw.line([(width // 2, 110), (width // 2, height - 80)], fill=(45, 55, 88), width=2)

    # Precompute audio amplitude per video frame
    samples_per_frame = max(1, int(sr / fps))
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    seg_ptr = 0
    for f_idx in range(total_frames):
        t = f_idx / fps
        while seg_ptr + 1 < len(segments) and t > segments[seg_ptr].end + 0.4:
            seg_ptr += 1
        active_seg = segments[seg_ptr] if segments else None
        speaking_now = bool(active_seg and active_seg.start <= t <= active_seg.end)
        active_left = bool(speaking_now and active_seg and active_seg.speaker_x_norm < 0.5)
        active_right = bool(speaking_now and active_seg and active_seg.speaker_x_norm >= 0.5)

        s0 = min(len(full_audio) - 1, f_idx * samples_per_frame)
        s1 = min(len(full_audio), s0 + samples_per_frame)
        amp = float(np.sqrt(np.mean(full_audio[s0:s1] ** 2) + 1e-9)) if s1 > s0 else 0.0
        pulse = min(1.0, amp * 4.2)

        frame = base_img.copy()
        draw = ImageDraw.Draw(frame)

        # Left Speaker Card: Alex (Host) centered at x = 0.27 * 1280 = 345
        lx, ly = int(0.27 * width), int(0.47 * height)
        l_ring = int(108 + (22 * pulse if active_left else 0))
        if active_left:
            draw.ellipse((lx - l_ring - 12, ly - l_ring - 12, lx + l_ring + 12, ly + l_ring + 12), outline=(56, 189, 248), width=5)
        draw.ellipse((lx - 98, ly - 98, lx + 98, ly + 98), fill=(30, 58, 95), outline=(96, 165, 250), width=4)
        # Stylized avatar head & shoulders
        draw.ellipse((lx - 34, ly - 50, lx + 34, ly + 18), fill=(241, 194, 155))
        draw.pieslice((lx - 58, ly + 18, lx + 58, ly + 108), start=180, end=360, fill=(59, 130, 246))
        # Animated mouth movement when speaking
        m_h = int(4 + (12 * pulse if active_left else 1))
        draw.rounded_rectangle((lx - 12, ly - 4, lx + 12, ly - 4 + m_h), radius=4, fill=(120, 45, 45))
        draw.rounded_rectangle((lx - 115, ly + 118, lx + 115, ly + 162), radius=12, fill=(20, 28, 48), outline=(56, 189, 248) if active_left else (55, 65, 95), width=2)
        draw.text((lx - 68, ly + 128), "Alex  •  Host", fill=(240, 246, 255), font=font_name)

        # Right Speaker Card: Maya (Founder) centered at x = 0.73 * 1280 = 934
        rx, ry = int(0.73 * width), int(0.47 * height)
        r_ring = int(108 + (24 * pulse if active_right else 0))
        if active_right:
            draw.ellipse((rx - r_ring - 12, ry - r_ring - 12, rx + r_ring + 12, ry + r_ring + 12), outline=(168, 85, 247), width=5)
        draw.ellipse((rx - 98, ry - 98, rx + 98, ry + 98), fill=(64, 34, 98), outline=(192, 132, 252), width=4)
        draw.ellipse((rx - 34, ry - 50, rx + 34, ry + 18), fill=(236, 186, 148))
        draw.pieslice((rx - 58, ry + 18, rx + 58, ry + 108), start=180, end=360, fill=(168, 85, 247))
        rm_h = int(4 + (13 * pulse if active_right else 1))
        draw.rounded_rectangle((rx - 12, ry - 4, rx + 12, ry - 4 + rm_h), radius=4, fill=(135, 40, 65))
        draw.rounded_rectangle((rx - 135, ry + 118, rx + 135, ry + 162), radius=12, fill=(28, 20, 50), outline=(192, 132, 252) if active_right else (55, 65, 95), width=2)
        draw.text((rx - 92, ry + 128), "Maya  •  AI Founder", fill=(248, 240, 255), font=font_name)

        # Studio waveform bar at bottom
        bar_y = height - 42
        for b in range(32):
            bx = 340 + b * 19
            wave_v = abs(math.sin(t * 9.0 + b * 0.45)) * (26 * pulse if speaking_now else 3)
            bh = max(3, int(wave_v))
            color = (168, 85, 247) if active_right else ((56, 189, 248) if active_left else (65, 75, 105))
            draw.rounded_rectangle((bx, bar_y - bh, bx + 11, bar_y + bh), radius=3, fill=color)

        # Timecode indicator top-right
        draw.text((width - 210, 40), f"REC  00:{int(t // 60):02d}:{int(t % 60):02d}", fill=(248, 113, 113), font=font_sub)

        proc.stdin.write(frame.tobytes())

    proc.stdin.close()
    proc.wait()
    if wav_tmp.exists():
        wav_tmp.unlink()

    json_path.write_text(json.dumps([seg.model_dump() for seg in segments], indent=2))
    return mp4_path, json_path, segments
