from __future__ import annotations

import html
import subprocess
import tempfile
import uuid
from pathlib import Path
from typing import List, Optional, Set, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from pydantic import BaseModel, Field

from .ffmpeg_utils import (
    detect_speech_keep_intervals,
    extract_wav_mono,
    get_ffmpeg_bin,
    load_font,
    probe_video,
    read_wav_float,
    write_wav_int16,
)
from .models import TranscriptSegment, WordToken


class CustomWordItem(BaseModel):
    word: str
    start: float
    end: float
    is_filler: bool = False
    is_cut: bool = False


class CustomTimelineEditRequest(BaseModel):
    clip_id: str = "custom_clip"
    title: str = "ClipForge Studio Export"
    start_time: float = 0.0
    end_time: float = 15.0
    video_style: str = "full_speaker_9_16"
    color_lut: str = "raw"
    caption_style: str = "mozi_emerald"
    custom_accent_hex: Optional[str] = None
    caption_y: float = Field(default=0.74, ge=0.15, le=0.92)
    remove_silence: bool = True
    hook_headline: Optional[str] = None
    broll_topic: Optional[str] = None
    watermark_text: Optional[str] = "@ClipForgeStudio"
    cut_word_indices: List[int] = Field(default_factory=list)
    words: List[CustomWordItem] = Field(default_factory=list)


def _hex_to_rgba(hex_str: Optional[str], alpha: int = 245) -> Tuple[int, int, int, int]:
    if not hex_str:
        return (74, 222, 128, alpha)
    h = hex_str.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        return (74, 222, 128, alpha)
    try:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)
    except ValueError:
        return (74, 222, 128, alpha)


def _resolve_dimensions(video_style: str) -> Tuple[int, int]:
    if video_style == "square_feed_1_1":
        return (720, 720)
    if video_style == "linkedin_portrait_4_5":
        return (720, 900)
    if video_style == "youtube_wide_16_9":
        return (1280, 720)
    return (720, 1280)


def _apply_color_lut(img: Image.Image, lut_id: str) -> Image.Image:
    if lut_id == "raw" or not lut_id:
        return img
    if lut_id == "bw_editorial":
        gray = img.convert("L").convert("RGB")
        return ImageEnhance.Contrast(gray).enhance(1.22)
    if lut_id == "cinema_warm":
        arr = np.asarray(img, dtype=np.float32)
        arr[:, :, 0] = np.clip(arr[:, :, 0] * 1.08 + 6, 0, 255)
        arr[:, :, 2] = np.clip(arr[:, :, 2] * 0.92, 0, 255)
        out = Image.fromarray(arr.astype(np.uint8))
        return ImageEnhance.Contrast(out).enhance(1.10)
    if lut_id == "teal_orange":
        arr = np.asarray(img, dtype=np.float32)
        luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
        shadows = (luma < 120).astype(np.float32)
        highlights = 1.0 - shadows
        arr[:, :, 0] = np.clip(arr[:, :, 0] + highlights * 14 - shadows * 10, 0, 255)
        arr[:, :, 1] = np.clip(arr[:, :, 1] + shadows * 6, 0, 255)
        arr[:, :, 2] = np.clip(arr[:, :, 2] + shadows * 16 - highlights * 10, 0, 255)
        out = Image.fromarray(arr.astype(np.uint8))
        return ImageEnhance.Contrast(out).enhance(1.15)
    if lut_id == "moody_matte":
        arr = np.asarray(img, dtype=np.float32)
        arr = arr * 0.88 + 18.0  # Lifted matte blacks
        out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
        return ImageEnhance.Color(out).enhance(0.82)
    if lut_id == "vibrant_studio":
        out = ImageEnhance.Color(img).enhance(1.24)
        return ImageEnhance.Sharpness(out).enhance(1.18)
    return img


def _compose_video_layout(
    frame_np: np.ndarray,
    video_style: str,
    out_w: int,
    out_h: int,
    cam_x_norm: float,
) -> Image.Image:
    """Render any of the 12 ClipForge NLE framing layouts at `out_w x out_h`."""
    src_h, src_w, _ = frame_np.shape
    src_pil = Image.fromarray(frame_np)

    def crop_speaker(x_center_norm: float, aspect_w: int, aspect_h: int) -> Image.Image:
        ch = src_h
        cw = max(64, int(round(ch * aspect_w / aspect_h)))
        if cw > src_w:
            cw = src_w
            ch = max(64, int(round(cw * aspect_h / aspect_w)))
        cx = int(x_center_norm * src_w)
        x0 = max(0, min(src_w - cw, cx - cw // 2))
        y0 = max(0, (src_h - ch) // 2)
        return Image.fromarray(frame_np[y0 : y0 + ch, x0 : x0 + cw]).resize(
            (aspect_w, aspect_h), Image.Resampling.BILINEAR
        )

    if video_style == "split_podcast_50_50":
        canvas = Image.new("RGB", (out_w, out_h), (9, 9, 11))
        half_h = out_h // 2 - 2
        top_p = crop_speaker(0.30, out_w, half_h)
        bot_p = crop_speaker(0.70, out_w, half_h)
        canvas.paste(top_p, (0, 0))
        canvas.paste(bot_p, (0, out_h - half_h))
        return canvas

    if video_style in {"blurred_floating_card", "polaroid_editorial"}:
        bg = src_pil.resize((out_w, out_h), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(radius=22))
        bg = ImageEnhance.Brightness(bg).enhance(0.42)
        card_w = int(out_w * 0.88)
        card_h = int(card_w * 9 / 16)
        fg = src_pil.resize((card_w, card_h), Image.Resampling.BILINEAR)
        x0 = (out_w - card_w) // 2
        y0 = (out_h - card_h) // 2 - 40
        if video_style == "polaroid_editorial":
            draw = ImageDraw.Draw(bg)
            draw.rounded_rectangle((x0 - 12, y0 - 12, x0 + card_w + 12, y0 + card_h + 44), radius=14, fill=(248, 250, 252))
        bg.paste(fg, (x0, y0))
        return bg

    if video_style == "letterbox_cinema_9_16":
        canvas = Image.new("RGB", (out_w, out_h), (5, 5, 7))
        band_h = int(out_w * 9 / 16)
        fg = src_pil.resize((out_w, band_h), Image.Resampling.BILINEAR)
        canvas.paste(fg, (0, (out_h - band_h) // 2))
        return canvas

    if video_style == "pip_creator_bubble":
        base = crop_speaker(cam_x_norm, out_w, out_h)
        pip_size = int(out_w * 0.30)
        pip = crop_speaker(0.72 if cam_x_norm < 0.5 else 0.28, pip_size, pip_size)
        mask = Image.new("L", (pip_size, pip_size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, pip_size - 1, pip_size - 1), fill=255)
        bx, by = out_w - pip_size - 28, 96
        ImageDraw.Draw(base).ellipse((bx - 3, by - 3, bx + pip_size + 3, by + pip_size + 3), fill=(250, 250, 250))
        base.paste(pip, (bx, by), mask)
        return base

    if video_style == "three_panel_grid":
        canvas = Image.new("RGB", (out_w, out_h), (9, 9, 11))
        top_h = int(out_h * 0.54)
        bot_h = out_h - top_h - 4
        half_w = out_w // 2 - 2
        canvas.paste(src_pil.resize((out_w, top_h), Image.Resampling.BILINEAR), (0, 0))
        canvas.paste(crop_speaker(0.28, half_w, bot_h), (0, top_h + 4))
        canvas.paste(crop_speaker(0.72, half_w, bot_h), (out_w - half_w, top_h + 4))
        return canvas

    # Default smart speaker crop (`full_speaker_9_16`, `square_feed_1_1`, `linkedin_portrait_4_5`, `youtube_wide_16_9`, etc.)
    return crop_speaker(cam_x_norm, out_w, out_h)


def _compute_edit_keep_intervals(
    req: CustomTimelineEditRequest,
    wav_path: Path,
) -> List[Tuple[float, float]]:
    s0 = max(0.0, req.start_time)
    e0 = max(s0 + 0.5, req.end_time)

    if req.remove_silence:
        base_spans = detect_speech_keep_intervals(
            wav_path, s0, e0, silence_thresh=0.07, min_silence_sec=0.35, pad_sec=0.06
        )
    else:
        base_spans = [(round(s0, 3), round(e0, 3))]

    cut_set: Set[int] = set(req.cut_word_indices)
    cut_windows: List[Tuple[float, float]] = []
    for idx, w in enumerate(req.words):
        if idx in cut_set or w.is_cut or (req.remove_silence and w.is_filler):
            ws = req.start_time + w.start if w.start < req.start_time else w.start
            we = req.start_time + w.end if w.end < req.start_time else w.end
            cut_windows.append((max(s0, ws - 0.02), min(e0, we + 0.05)))

    refined: List[Tuple[float, float]] = []
    for ks, ke in base_spans:
        cur = [(ks, ke)]
        for cs, ce in cut_windows:
            nxt: List[Tuple[float, float]] = []
            for a, b in cur:
                if ce <= a or cs >= b:
                    nxt.append((a, b))
                else:
                    if cs - a >= 0.10:
                        nxt.append((a, cs))
                    if b - ce >= 0.10:
                        nxt.append((ce, b))
            cur = nxt
        refined.extend(cur)

    return refined if refined else [(round(s0, 3), round(e0, 3))]


def _remap_timestamp(t: float, keep_intervals: List[Tuple[float, float]]) -> float:
    acc = 0.0
    for s, e in keep_intervals:
        if t < s:
            return acc
        if s <= t <= e:
            return acc + (t - s)
        acc += e - s
    return acc


def render_custom_edited_mp4(
    source_video: Path,
    req: CustomTimelineEditRequest,
    output_dir: Path,
) -> Path:
    """
    Re-encode a custom Studio edit into a broadcast-ready H.264/AAC MP4 applying:
    - Any of the 12 framing layouts
    - Any of the 6 color LUTs
    - Transcript word-cuts & silence tightening
    - Custom caption preset, highlight hex color, vertical Y-position, hook & watermark
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    out_id = f"export_{req.clip_id}_{uuid.uuid4().hex[:6]}"
    mp4_out = output_dir / f"{out_id}.mp4"

    meta = probe_video(source_video)
    src_w, src_h = int(meta["width"]), int(meta["height"])
    src_dur = float(meta["duration"])
    clip_start = max(0.0, min(req.start_time, max(0.0, src_dur - 0.6)))
    clip_end = max(clip_start + 0.5, min(src_dur, req.end_time))
    orig_dur = clip_end - clip_start
    fps = 24
    out_w, out_h = _resolve_dimensions(req.video_style)

    with tempfile.TemporaryDirectory() as tmp:
        wav_16k = Path(tmp) / "src_16k.wav"
        extract_wav_mono(source_video, wav_16k, sample_rate=16000)

        keep_intervals = _compute_edit_keep_intervals(req, wav_16k)
        full_audio, sr = read_wav_float(wav_16k)
        fade = int(0.012 * sr)
        slices: List[np.ndarray] = []
        for ks, ke in keep_intervals:
            i0 = max(0, int(ks * sr))
            i1 = min(len(full_audio), int(ke * sr))
            chunk = full_audio[i0:i1].copy()
            if len(chunk) > fade * 2:
                ramp = np.linspace(0.0, 1.0, fade, dtype=np.float32)
                chunk[:fade] *= ramp
                chunk[-fade:] *= ramp[::-1]
            slices.append(chunk)

        compacted = np.concatenate(slices) if slices else np.zeros(int(orig_dur * sr), dtype=np.float32)
        edit_wav = Path(tmp) / "edited_audio.wav"
        write_wav_int16(edit_wav, compacted * 31500.0, sample_rate=sr)

        # Remap surviving words onto edited timeline
        cut_set = set(req.cut_word_indices)
        active_words: List[WordToken] = []
        for idx, w in enumerate(req.words):
            if idx in cut_set or w.is_cut or (req.remove_silence and w.is_filler):
                continue
            abs_s = clip_start + w.start if w.start < clip_start else w.start
            abs_e = clip_start + w.end if w.end < clip_start else w.end
            ns = _remap_timestamp(abs_s, keep_intervals)
            ne = _remap_timestamp(abs_e, keep_intervals)
            if ne > ns + 0.02:
                active_words.append(WordToken(word=w.word, start=round(ns, 3), end=round(ne, 3)))

        caption_groups = [active_words[i : i + 3] for i in range(0, len(active_words), 3)]

        ffmpeg = get_ffmpeg_bin()
        dec_proc = subprocess.Popen(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel",
                "error",
                "-ss",
                f"{clip_start:.3f}",
                "-t",
                f"{orig_dur:.3f}",
                "-i",
                str(source_video),
                "-vf",
                f"fps={fps},scale={src_w}:{src_h}",
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                "-",
            ],
            stdout=subprocess.PIPE,
        )
        enc_proc = subprocess.Popen(
            [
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
                f"{out_w}x{out_h}",
                "-r",
                str(fps),
                "-i",
                "-",
                "-i",
                str(edit_wav),
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "20",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-b:a",
                "160k",
                "-shortest",
                "-movflags",
                "+faststart",
                str(mp4_out),
            ],
            stdin=subprocess.PIPE,
        )
        assert dec_proc.stdout is not None and enc_proc.stdin is not None

        font_cap = load_font(int(out_w * 0.055), bold=True, lang="en")
        font_meta = load_font(int(out_w * 0.026), bold=True, lang="en")
        accent_rgba = _hex_to_rgba(req.custom_accent_hex, alpha=245)

        frame_bytes = src_w * src_h * 3
        total_frames = max(1, int(orig_dur * fps))
        out_idx = 0

        for f_idx in range(total_frames):
            raw = dec_proc.stdout.read(frame_bytes)
            if len(raw) < frame_bytes:
                break
            src_t = clip_start + (f_idx / fps)
            if not any(ks <= src_t <= ke for ks, ke in keep_intervals):
                continue

            out_t = out_idx / fps
            frame_np = np.frombuffer(raw, dtype=np.uint8).reshape((src_h, src_w, 3))

            composed = _compose_video_layout(frame_np, req.video_style, out_w, out_h, cam_x_norm=0.5)
            composed = _apply_color_lut(composed, req.color_lut)
            draw = ImageDraw.Draw(composed, "RGBA")

            if req.watermark_text:
                wm = req.watermark_text[:28]
                wm_w = int(draw.textlength(wm, font=font_meta))
                draw.rounded_rectangle(
                    (out_w - wm_w - 36, 28, out_w - 20, 60),
                    radius=10,
                    fill=(9, 9, 11, 165),
                )
                draw.text((out_w - wm_w - 28, 35), wm, fill=(244, 244, 245, 225), font=font_meta)

            if req.hook_headline and out_t <= 2.8:
                draw.rounded_rectangle(
                    (28, 72, out_w - 28, 146),
                    radius=14,
                    fill=(9, 9, 11, 225),
                    outline=(250, 250, 250, 90),
                    width=2,
                )
                draw.text((46, 96), req.hook_headline.upper()[:34], fill=(250, 250, 250, 255), font=font_meta)

            active_grp = next(
                (g for g in caption_groups if g[0].start - 0.06 <= out_t <= g[-1].end + 0.14),
                None,
            )
            if active_grp:
                is_1word = "1word" in req.caption_style or "slam" in req.caption_style
                if is_1word:
                    cur_w = next((w for w in active_grp if w.start - 0.04 <= out_t <= w.end + 0.08), active_grp[0])
                    disp_tokens = [(cur_w, cur_w.word.upper())]
                else:
                    disp_tokens = [(w, w.word.upper()) for w in active_grp]

                sep_px = 14
                widths = [int(draw.textlength(t, font=font_cap)) for _, t in disp_tokens]
                line_w = sum(widths) + sep_px * max(0, len(widths) - 1)
                cx = max(20, (out_w - line_w) // 2)
                cy = int(out_h * req.caption_y)

                for (w_obj, txt), w_px in zip(disp_tokens, widths):
                    is_now = w_obj.start - 0.03 <= out_t <= w_obj.end + 0.05
                    if is_now:
                        draw.rounded_rectangle(
                            (cx - 10, cy - 8, cx + w_px + 10, cy + int(out_w * 0.068)),
                            radius=10,
                            fill=accent_rgba,
                        )
                        t_fill = (9, 9, 11, 255)
                    else:
                        t_fill = (250, 250, 250, 250)
                        for ox, oy in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
                            draw.text((cx + ox, cy + oy), txt, fill=(0, 0, 0, 230), font=font_cap)

                    draw.text((cx, cy), txt, fill=t_fill, font=font_cap)
                    cx += w_px + sep_px

            enc_proc.stdin.write(composed.tobytes())
            out_idx += 1

        dec_proc.stdout.close()
        dec_proc.wait()
        enc_proc.stdin.close()
        enc_proc.wait()

    return mp4_out


def _sec_to_srt_tc(sec: float) -> str:
    ms_total = max(0, int(round(sec * 1000)))
    hrs = ms_total // 3_600_000
    rem = ms_total % 3_600_000
    mins = rem // 60_000
    rem %= 60_000
    secs = rem // 1000
    ms = rem % 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def generate_srt_subtitles(
    segments: List[TranscriptSegment],
    clip_start: float = 0.0,
    clip_end: Optional[float] = None,
) -> str:
    """Generate frame-accurate SubRip (.srt) subtitle captions."""
    lines: List[str] = []
    cue_idx = 1
    for seg in segments:
        if clip_end is not None and (seg.end <= clip_start or seg.start >= clip_end):
            continue
        words = [w for w in seg.words if not w.is_filler]
        if words:
            for i in range(0, len(words), 4):
                grp = words[i : i + 4]
                s_rel = max(0.0, grp[0].start - clip_start)
                e_rel = max(s_rel + 0.25, grp[-1].end - clip_start)
                text = " ".join(w.word for w in grp)
                lines.append(f"{cue_idx}\n{_sec_to_srt_tc(s_rel)} --> {_sec_to_srt_tc(e_rel)}\n{text}\n")
                cue_idx += 1
        else:
            s_rel = max(0.0, seg.start - clip_start)
            e_rel = max(s_rel + 0.4, seg.end - clip_start)
            lines.append(f"{cue_idx}\n{_sec_to_srt_tc(s_rel)} --> {_sec_to_srt_tc(e_rel)}\n{seg.text}\n")
            cue_idx += 1
    return "\n".join(lines).strip() + "\n"


def generate_premiere_xmeml(
    sequence_title: str,
    media_file_url: str,
    keep_intervals: List[Tuple[float, float]],
    fps: int = 24,
    width: int = 1080,
    height: int = 1920,
    markers: Optional[List[Tuple[float, str]]] = None,
) -> str:
    """
    Generate a standards-compliant XMEML v5 project timeline importable directly into
    Adobe Premiere Pro, DaVinci Resolve, and Final Cut Pro with non-destructive jump-cuts.
    """
    safe_title = html.escape(sequence_title)
    safe_url = html.escape(media_file_url)
    seq_uuid = str(uuid.uuid4())

    video_clipitems: List[str] = []
    audio_clipitems: List[str] = []
    timeline_cursor_frames = 0

    for idx, (in_sec, out_sec) in enumerate(keep_intervals, start=1):
        in_f = max(0, int(round(in_sec * fps)))
        out_f = max(in_f + 1, int(round(out_sec * fps)))
        dur_f = out_f - in_f
        start_f = timeline_cursor_frames
        end_f = start_f + dur_f
        timeline_cursor_frames = end_f

        file_block = (
            f'<file id="file-source-1">'
            f"<name>{safe_title}_Source.mp4</name>"
            f"<pathurl>{safe_url}</pathurl>"
            f"<rate><timebase>{fps}</timebase><ntsc>FALSE</ntsc></rate>"
            f"</file>"
            if idx == 1
            else '<file id="file-source-1"/>'
        )

        video_clipitems.append(
            f"""          <clipitem id="clipitem-v-{idx}">
            <name>{safe_title} — Cut {idx}</name>
            <rate><timebase>{fps}</timebase><ntsc>FALSE</ntsc></rate>
            <start>{start_f}</start>
            <end>{end_f}</end>
            <in>{in_f}</in>
            <out>{out_f}</out>
            {file_block}
          </clipitem>"""
        )
        audio_clipitems.append(
            f"""          <clipitem id="clipitem-a-{idx}">
            <name>{safe_title} — Audio {idx}</name>
            <rate><timebase>{fps}</timebase><ntsc>FALSE</ntsc></rate>
            <start>{start_f}</start>
            <end>{end_f}</end>
            <in>{in_f}</in>
            <out>{out_f}</out>
            <file id="file-source-1"/>
          </clipitem>"""
        )

    marker_xml = ""
    for m_sec, m_name in markers or []:
        mf = max(0, int(round(m_sec * fps)))
        marker_xml += (
            f"    <marker><name>{html.escape(m_name)}</name>"
            f"<in>{mf}</in><out>-1</out></marker>\n"
        )

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
  <sequence id="seq-{seq_uuid}">
    <uuid>{seq_uuid}</uuid>
    <name>{safe_title}</name>
    <duration>{max(1, timeline_cursor_frames)}</duration>
    <rate>
      <timebase>{fps}</timebase>
      <ntsc>FALSE</ntsc>
    </rate>
    <timecode>
      <rate><timebase>{fps}</timebase><ntsc>FALSE</ntsc></rate>
      <string>00:00:00:00</string>
      <frame>0</frame>
      <displayformat>NDF</displayformat>
    </timecode>
{marker_xml}    <media>
      <video>
        <format>
          <samplecharacteristics>
            <width>{width}</width>
            <height>{height}</height>
            <pixelaspectratio>square</pixelaspectratio>
            <rate><timebase>{fps}</timebase><ntsc>FALSE</ntsc></rate>
          </samplecharacteristics>
        </format>
        <track>
{chr(10).join(video_clipitems)}
        </track>
      </video>
      <audio>
        <track>
{chr(10).join(audio_clipitems)}
        </track>
      </audio>
    </media>
  </sequence>
</xmeml>
"""
