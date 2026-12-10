from __future__ import annotations

import os
from pathlib import Path
from typing import List, Optional, Tuple

import httpx

from .models import TranscriptSegment, WordToken

FILLER_LEXICON = {"um", "uh", "umm", "uhh", "erm", "ah", "hmm", "matlab", "accha"}

SARVAM_LOCALE_MAP = {
    "te": "te-IN",
    "hi": "hi-IN",
    "hinglish": "hi-IN",
    "ta": "ta-IN",
    "kn": "kn-IN",
    "ml": "ml-IN",
    "mr": "mr-IN",
    "bn": "bn-IN",
    "gu": "gu-IN",
    "pa": "pa-IN",
    "or": "od-IN",
    "en": "en-IN",
}


def transcribe_with_sarvam_ai(
    wav_path: Path,
    language_code: Optional[str] = None,
) -> Optional[Tuple[List[TranscriptSegment], str]]:
    """
    Primary Indian-language & code-mixed STT candidate (Klipvanta Spec Section 2):
    Calls Sarvam AI `saarika:v2` speech-to-text with word/segment timestamps.
    """
    sarvam_key = (os.environ.get("SARVAM_API_KEY") or "").strip()
    if not sarvam_key:
        return None

    sarvam_url = os.environ.get(
        "SARVAM_STT_URL", "https://api.sarvam.ai/speech-to-text"
    )
    bcp47 = SARVAM_LOCALE_MAP.get((language_code or "").lower(), "unknown")

    try:
        with wav_path.open("rb") as audio_f, httpx.Client(timeout=90.0) as client:
            data = {
                "model": os.environ.get("SARVAM_MODEL", "saarika:v2"),
                "with_timestamps": "true",
                "with_diarization": "true",
            }
            if bcp47 != "unknown":
                data["language_code"] = bcp47

            resp = client.post(
                sarvam_url,
                headers={"api-subscription-key": sarvam_key},
                data=data,
                files={"file": (wav_path.name, audio_f, "audio/wav")},
            )
            if resp.status_code >= 400:
                return None
            payload = resp.json()

        entries = payload.get("timestamps", {}).get("words") or payload.get("entries") or []
        transcript_text = str(payload.get("transcript") or "").strip()
        if not entries and not transcript_text:
            return None

        segments: List[TranscriptSegment] = []
        if entries:
            # Group timestamped entries into 4-8s readable caption segments
            bucket: List[dict] = []
            seg_start = float(entries[0].get("start_time_seconds", entries[0].get("start", 0.0)))
            for item in entries:
                w_start = float(item.get("start_time_seconds", item.get("start", seg_start)))
                w_end = float(item.get("end_time_seconds", item.get("end", w_start + 0.3)))
                bucket.append({"word": str(item.get("word") or item.get("transcript") or "").strip(), "start": w_start, "end": w_end})
                if (w_end - seg_start >= 5.5) or bucket[-1]["word"].endswith((".", "?", "!", "।")):
                    spk_idx = len(segments) % 2
                    spk_label = f"Speaker {spk_idx + 1}"
                    words = [
                        WordToken(
                            word=w["word"],
                            start=round(w["start"], 3),
                            end=round(w["end"], 3),
                            speaker=spk_label,
                            is_filler=_clean_is_filler(w["word"]),
                        )
                        for w in bucket
                        if w["word"]
                    ]
                    if words:
                        segments.append(
                            TranscriptSegment(
                                id=len(segments) + 1,
                                start=round(words[0].start, 3),
                                end=round(words[-1].end, 3),
                                speaker=spk_label,
                                speaker_x_norm=0.32 if spk_idx == 0 else 0.68,
                                text=" ".join(w.word for w in words),
                                words=words,
                            )
                        )
                    bucket = []
                    seg_start = w_end

            if bucket:
                spk_idx = len(segments) % 2
                spk_label = f"Speaker {spk_idx + 1}"
                words = [
                    WordToken(
                        word=w["word"],
                        start=round(w["start"], 3),
                        end=round(w["end"], 3),
                        speaker=spk_label,
                        is_filler=_clean_is_filler(w["word"]),
                    )
                    for w in bucket
                    if w["word"]
                ]
                if words:
                    segments.append(
                        TranscriptSegment(
                            id=len(segments) + 1,
                            start=round(words[0].start, 3),
                            end=round(words[-1].end, 3),
                            speaker=spk_label,
                            speaker_x_norm=0.32 if spk_idx == 0 else 0.68,
                            text=" ".join(w.word for w in words),
                            words=words,
                        )
                    )
        elif transcript_text:
            tokens = transcript_text.split()
            words = [
                WordToken(
                    word=tok,
                    start=round(i * 0.32, 3),
                    end=round((i + 0.9) * 0.32, 3),
                    speaker="Speaker 1",
                    is_filler=_clean_is_filler(tok),
                )
                for i, tok in enumerate(tokens)
            ]
            segments.append(
                TranscriptSegment(
                    id=1,
                    start=0.0,
                    end=round(max(1.5, len(tokens) * 0.32), 3),
                    speaker="Speaker 1",
                    speaker_x_norm=0.5,
                    text=transcript_text,
                    words=words,
                )
            )

        return (segments, "Sarvam AI Saarika v2 (Indian Multilingual ASR)") if segments else None
    except Exception:
        return None


def _clean_is_filler(token: str) -> bool:
    stripped = token.strip(".,!?:;\"'()-").lower()
    return stripped in FILLER_LEXICON


def transcribe_with_faster_whisper(
    wav_path: Path,
    model_size: Optional[str] = None,
) -> Optional[Tuple[List[TranscriptSegment], str]]:
    """
    Run local CTranslate2 `faster-whisper` ASR with Silero VAD and word-level timestamps.
    """
    try:
        from faster_whisper import WhisperModel  # type: ignore
    except ImportError:
        return None

    chosen_model = model_size or os.environ.get("WHISPER_MODEL_SIZE", "large-v3-turbo")
    device = os.environ.get("WHISPER_DEVICE", "auto")
    compute_type = os.environ.get("WHISPER_COMPUTE_TYPE", "int8")

    model = WhisperModel(chosen_model, device=device, compute_type=compute_type)
    raw_segments, _info = model.transcribe(
        str(wav_path),
        word_timestamps=True,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 350},
    )

    segments: List[TranscriptSegment] = []
    speaker_idx = 0
    prev_end = 0.0

    for idx, seg in enumerate(raw_segments):
        # Heuristic turn-taking switch on >0.85s conversational pause when pyannote isn't attached
        if idx > 0 and (float(seg.start) - prev_end) > 0.85:
            speaker_idx = (speaker_idx + 1) % 2
        prev_end = float(seg.end)
        speaker_label = f"Speaker {speaker_idx + 1}"

        words: List[WordToken] = []
        for w in seg.words or []:
            txt = (w.word or "").strip()
            if not txt:
                continue
            words.append(
                WordToken(
                    word=txt,
                    start=round(float(w.start), 3),
                    end=round(float(w.end), 3),
                    speaker=speaker_label,
                    is_filler=_clean_is_filler(txt),
                )
            )

        seg_text = (seg.text or "").strip()
        if not seg_text:
            continue

        segments.append(
            TranscriptSegment(
                id=len(segments) + 1,
                start=round(float(seg.start), 3),
                end=round(float(seg.end), 3),
                speaker=speaker_label,
                speaker_x_norm=0.32 if speaker_idx == 0 else 0.68,
                text=seg_text,
                words=words,
            )
        )

    if not segments:
        return None
    return segments, f"Faster-Whisper ({chosen_model})"


def transcribe_with_deepgram(wav_path: Path) -> Optional[Tuple[List[TranscriptSegment], str]]:
    """
    Run cloud Deepgram Nova-3 ASR with native multi-speaker diarization and filler word detection.
    """
    dg_key = (os.environ.get("DEEPGRAM_API_KEY") or "").strip()
    if not dg_key:
        return None

    try:
        audio_bytes = wav_path.read_bytes()
        with httpx.Client(timeout=90.0) as client:
            resp = client.post(
                "https://api.deepgram.com/v1/listen",
                params={
                    "model": "nova-3",
                    "smart_format": "true",
                    "diarize": "true",
                    "utterances": "true",
                    "filler_words": "true",
                },
                headers={
                    "Authorization": f"Token {dg_key}",
                    "Content-Type": "audio/wav",
                },
                content=audio_bytes,
            )
            if resp.status_code >= 400:
                return None
            payload = resp.json()

        utterances = payload.get("results", {}).get("utterances") or []
        segments: List[TranscriptSegment] = []
        for idx, utt in enumerate(utterances):
            spk_num = int(utt.get("speaker") or 0)
            speaker_label = f"Speaker {spk_num + 1}"
            words = [
                WordToken(
                    word=str(w.get("punctuated_word") or w.get("word") or "").strip(),
                    start=round(float(w["start"]), 3),
                    end=round(float(w["end"]), 3),
                    speaker=speaker_label,
                    is_filler=_clean_is_filler(str(w.get("word") or "")),
                )
                for w in (utt.get("words") or [])
                if str(w.get("word") or "").strip()
            ]
            segments.append(
                TranscriptSegment(
                    id=idx + 1,
                    start=round(float(utt["start"]), 3),
                    end=round(float(utt["end"]), 3),
                    speaker=speaker_label,
                    speaker_x_norm=0.32 if (spk_num % 2 == 0) else 0.68,
                    text=str(utt.get("transcript") or "").strip(),
                    words=words,
                )
            )
        return (segments, "Deepgram Nova-3 Diarized ASR") if segments else None
    except Exception:
        return None


def transcribe_with_openai_whisper(wav_path: Path) -> Optional[Tuple[List[TranscriptSegment], str]]:
    """
    Run OpenAI Whisper-1 word-granularity transcription when `OPENAI_API_KEY` is configured.
    """
    oa_key = (os.environ.get("OPENAI_API_KEY") or "").strip()
    if not oa_key:
        return None

    try:
        from openai import OpenAI

        client = OpenAI(api_key=oa_key)
        with wav_path.open("rb") as audio_f:
            tr = client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_f,
                response_format="verbose_json",
                timestamp_granularities=["word", "segment"],
            )

        raw_words = getattr(tr, "words", None) or []
        raw_segs = getattr(tr, "segments", None) or []
        segments: List[TranscriptSegment] = []

        for idx, seg in enumerate(raw_segs):
            s_start = float(seg["start"] if isinstance(seg, dict) else seg.start)
            s_end = float(seg["end"] if isinstance(seg, dict) else seg.end)
            s_text = str(seg["text"] if isinstance(seg, dict) else seg.text).strip()
            speaker_label = f"Speaker {(idx % 2) + 1}"

            seg_words: List[WordToken] = []
            for w in raw_words:
                w_start = float(w["start"] if isinstance(w, dict) else w.start)
                w_end = float(w["end"] if isinstance(w, dict) else w.end)
                w_txt = str(w["word"] if isinstance(w, dict) else w.word).strip()
                if s_start - 0.05 <= w_start <= s_end + 0.05 and w_txt:
                    seg_words.append(
                        WordToken(
                            word=w_txt,
                            start=round(w_start, 3),
                            end=round(w_end, 3),
                            speaker=speaker_label,
                            is_filler=_clean_is_filler(w_txt),
                        )
                    )

            segments.append(
                TranscriptSegment(
                    id=idx + 1,
                    start=round(s_start, 3),
                    end=round(s_end, 3),
                    speaker=speaker_label,
                    speaker_x_norm=0.32 if (idx % 2 == 0) else 0.68,
                    text=s_text,
                    words=seg_words,
                )
            )
        return (segments, "OpenAI Whisper-1 Word-Timestamp ASR") if segments else None
    except Exception:
        return None


def transcribe_audio_multi_provider(wav_path: Path) -> Optional[Tuple[List[TranscriptSegment], str]]:
    """
    Cascade through configured enterprise ASR providers:
    1. Deepgram Nova-3 (if `DEEPGRAM_API_KEY` set)
    2. Local Faster-Whisper CTranslate2 (if `faster-whisper` installed)
    3. OpenAI Whisper-1 (if `OPENAI_API_KEY` set)
    """
    for provider_fn in (
        transcribe_with_deepgram,
        transcribe_with_faster_whisper,
        transcribe_with_openai_whisper,
    ):
        res = provider_fn(wav_path)
        if res is not None:
            return res
    return None
