"""
Klipvanta Unified Multilingual Romanization (IndicXlit) & Translation (IndicTrans2) Module.

Architecture principles (Master Spec v1.0, Sections 2, 3, 6 & 9):
- ONE multilingual IndicXlit AWS Lambda container endpoint (`INDICXLIT_LAMBDA_URL`),
  never separate per-language deployments.
- Batched caption segments preserving exact start/end timestamps.
- SHA-256 transcript-hash in-memory warm cache so style edits never rerun STT or transliteration.
- Per-language colloquial Romanization normalization:
  Telugu -> Tenglish, Hindi -> Hinglish, Tamil -> Tanglish, Kannada -> Kanglish,
  Malayalam -> Manglish, Marathi -> Minglish, Bengali -> Banglish,
  Gujarati -> Gujlish, Punjabi -> Punglish, Odia -> Odlish.
"""
from __future__ import annotations

import hashlib
import json
import os
import time
import unicodedata
from collections import OrderedDict
from typing import Any, Dict, List, Optional, Tuple

import httpx

ROMANIZED_DIALECT_LABELS: Dict[str, str] = {
    "te": "Tenglish",
    "hi": "Hinglish",
    "ta": "Tanglish",
    "kn": "Kanglish",
    "ml": "Manglish",
    "mr": "Minglish",
    "bn": "Banglish",
    "gu": "Gujlish",
    "pa": "Punglish",
    "or": "Odlish",
}

# Warm-process LRU cache keyed by SHA-256(language + normalized segment batch)
_TRANSLIT_CACHE: "OrderedDict[str, List[Dict[str, Any]]]" = OrderedDict()
_TRANSLATION_CACHE: "OrderedDict[str, List[Dict[str, Any]]]" = OrderedDict()
_MAX_CACHE_ENTRIES = 512

# Unicode Indic block offsets (Devanagari=0x0900, Bengali=0x0980, Gurmukhi=0x0A00,
# Gujarati=0x0A80, Oriya=0x0B00, Tamil=0x0B80, Telugu=0x0C00, Kannada=0x0C80, Malayalam=0x0D00)
_INDIC_BLOCKS = (
    0x0900,
    0x0980,
    0x0A00,
    0x0A80,
    0x0B00,
    0x0B80,
    0x0C00,
    0x0C80,
    0x0D00,
)

# Offset -> Roman phonetic mapping shared across Brahmic Unicode layouts
_INDEPENDENT_VOWELS: Dict[int, str] = {
    0x04: "a",
    0x05: "a",
    0x06: "aa",
    0x07: "i",
    0x08: "ee",
    0x09: "u",
    0x0A: "oo",
    0x0B: "ri",
    0x0E: "e",
    0x0F: "e",
    0x10: "ai",
    0x12: "o",
    0x13: "o",
    0x14: "au",
}

_DEPENDENT_MATRAS: Dict[int, str] = {
    0x3E: "aa",
    0x3F: "i",
    0x40: "ee",
    0x41: "u",
    0x42: "oo",
    0x43: "ri",
    0x46: "e",
    0x47: "e",
    0x48: "ai",
    0x4A: "o",
    0x4B: "o",
    0x4C: "au",
}

_CONSONANT_OFFSETS: Dict[int, str] = {
    0x15: "k",
    0x16: "kh",
    0x17: "g",
    0x18: "gh",
    0x19: "ng",
    0x1A: "ch",
    0x1B: "chh",
    0x1C: "j",
    0x1D: "jh",
    0x1E: "ny",
    0x1F: "t",
    0x20: "th",
    0x21: "d",
    0x22: "dh",
    0x23: "n",
    0x24: "t",
    0x25: "th",
    0x26: "d",
    0x27: "dh",
    0x28: "n",
    0x29: "n",
    0x2A: "p",
    0x2B: "ph",
    0x2C: "b",
    0x2D: "bh",
    0x2E: "m",
    0x2F: "y",
    0x30: "r",
    0x31: "r",
    0x32: "l",
    0x33: "l",
    0x34: "zh",
    0x35: "v",
    0x36: "sh",
    0x37: "sh",
    0x38: "s",
    0x39: "h",
}

_INDIC_DIGITS: Dict[int, str] = {
    0x66 + i: str(i) for i in range(10)
}

_SCHWA_DROP_LANGS = {"hi", "mr", "gu", "bn", "pa"}


def _detect_block(cp: int) -> Optional[int]:
    for base in _INDIC_BLOCKS:
        if base <= cp <= base + 0x7F:
            return base
    return None


def _romanize_indic_token(token: str, lang: str) -> str:
    """
    Convert an Indic-script word (e.g. Telugu 'రిటెన్షన్' or Hindi 'क्रिएटर्स')
    into creator-friendly Romanized Tenglish / Hinglish / Tanglish while leaving
    Latin/English words and numbers intact.
    """
    if not any(_detect_block(ord(ch)) is not None for ch in token):
        return token

    chars = list(token)
    out: List[str] = []
    n = len(chars)
    i = 0

    while i < n:
        ch = chars[i]
        cp = ord(ch)
        base = _detect_block(cp)
        if base is None:
            if ch in ("।", "॥"):
                out.append(".")
            elif ch != "\u200c" and ch != "\u200d":
                out.append(ch)
            i += 1
            continue

        off = cp - base
        if off in _INDIC_DIGITS:
            out.append(_INDIC_DIGITS[off])
            i += 1
            continue

        if off in (0x01, 0x02):  # Chandrabindu / Anusvara
            out.append("n")
            i += 1
            continue
        if off == 0x03:  # Visarga
            out.append("h")
            i += 1
            continue

        if off in _INDEPENDENT_VOWELS:
            out.append(_INDEPENDENT_VOWELS[off])
            i += 1
            continue

        if off in _CONSONANT_OFFSETS:
            cons = _CONSONANT_OFFSETS[off]
            # Handle nukta (e.g. क़, ज़, फ़, ड़)
            if i + 1 < n and (ord(chars[i + 1]) - base) == 0x3C:
                if off == 0x1C:
                    cons = "z"
                elif off == 0x2B:
                    cons = "f"
                elif off in (0x21, 0x22):
                    cons = "r"
                i += 1

            # Inspect following character for virama (0x4D) or dependent vowel matra
            if i + 1 < n:
                next_cp = ord(chars[i + 1])
                next_base = _detect_block(next_cp)
                if next_base == base:
                    next_off = next_cp - base
                    if next_off == 0x4D:  # Virama / Halant suppresses inherent vowel
                        out.append(cons)
                        i += 2
                        continue
                    if next_off in _DEPENDENT_MATRAS:
                        out.append(cons + _DEPENDENT_MATRAS[next_off])
                        i += 2
                        continue

            # Word-final schwa deletion in Indo-Aryan languages (Hindi, Marathi, Gujarati, Punjabi, Bengali)
            is_word_end = (i == n - 1) or (_detect_block(ord(chars[i + 1])) is None)
            if is_word_end and lang in _SCHWA_DROP_LANGS and len(chars) > 2:
                out.append(cons)
            else:
                out.append(cons + "a")
            i += 1
            continue

        if off in _DEPENDENT_MATRAS:
            out.append(_DEPENDENT_MATRAS[off])
            i += 1
            continue

        i += 1

    word = "".join(out)
    # Per-language creator-friendly colloquial cleanup
    if lang == "te":
        word = word.replace("aa", "a") if len(word) > 6 else word
    elif lang in ("hi", "mr"):
        word = word.replace("aai", "ai").replace("aau", "au")
    return word


def romanize_text_fallback(text: str, lang: str) -> str:
    normalized = unicodedata.normalize("NFC", text or "")
    tokens = normalized.split(" ")
    converted = [_romanize_indic_token(tok, lang) for tok in tokens]
    result = " ".join(converted).strip()
    if result and result[0].isalpha():
        result = result[0].upper() + result[1:]
    return result


def compute_transcript_hash(lang: str, segments: List[Dict[str, Any]]) -> str:
    canonical = json.dumps(
        {
            "lang": lang.lower().strip(),
            "segments": [
                {
                    "start": round(float(s.get("start", 0.0)), 3),
                    "end": round(float(s.get("end", 0.0)), 3),
                    "text": unicodedata.normalize("NFC", str(s.get("text", "")).strip()),
                }
                for s in segments
            ],
        },
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def transliterate_segments_batch(
    segments: List[Dict[str, Any]],
    lang_code: str,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Batch-transliterate timestamped caption segments via the single multilingual
    IndicXlit Lambda container endpoint (with SHA-256 transcript-hash caching
    and deterministic local Abugida fallback).
    """
    t0 = time.perf_counter()
    norm_lang = (lang_code or "te").lower().strip()
    if norm_lang == "hinglish":
        norm_lang = "hi"

    tx_hash = compute_transcript_hash(norm_lang, segments)
    dialect_name = ROMANIZED_DIALECT_LABELS.get(norm_lang, "Romanized")

    if tx_hash in _TRANSLIT_CACHE:
        _TRANSLIT_CACHE.move_to_end(tx_hash)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        return _TRANSLIT_CACHE[tx_hash], {
            "provider": "IndicXlit Warm Cache",
            "dialect": dialect_name,
            "cache_hit": True,
            "transcript_hash": tx_hash,
            "latency_ms": elapsed_ms,
        }

    lambda_url = (os.environ.get("INDICXLIT_LAMBDA_URL") or "").strip()
    lambda_token = (os.environ.get("INDICXLIT_API_TOKEN") or "").strip()
    provider_used = "IndicXlit Local Abugida Normalizer (Fallback)"
    output_segments: List[Dict[str, Any]] = []

    if lambda_url:
        try:
            headers = {"Content-Type": "application/json"}
            if lambda_token:
                headers["Authorization"] = f"Bearer {lambda_token}"
            with httpx.Client(timeout=20.0) as client:
                resp = client.post(
                    lambda_url,
                    headers=headers,
                    json={
                        "source_language": norm_lang,
                        "segments": [
                            {
                                "id": idx + 1,
                                "start": float(s.get("start", 0.0)),
                                "end": float(s.get("end", 0.0)),
                                "text": str(s.get("text", "")),
                            }
                            for idx, s in enumerate(segments)
                        ],
                    },
                )
                if resp.status_code < 400:
                    data = resp.json()
                    remote_segs = data.get("segments") or []
                    if len(remote_segs) == len(segments):
                        output_segments = remote_segs
                        provider_used = "IndicXlit AWS Lambda Container (Multilingual)"
        except Exception:
            output_segments = []

    if not output_segments:
        for idx, seg in enumerate(segments):
            src_text = str(seg.get("text", ""))
            rom_text = romanize_text_fallback(src_text, norm_lang)
            src_words = seg.get("words") or []
            rom_words = []
            for w in src_words:
                w_txt = str(w.get("word", ""))
                rom_words.append(
                    {
                        **w,
                        "original_word": w_txt,
                        "word": _romanize_indic_token(w_txt, norm_lang),
                    }
                )
            output_segments.append(
                {
                    "id": seg.get("id", idx + 1),
                    "start": round(float(seg.get("start", 0.0)), 3),
                    "end": round(float(seg.get("end", 0.0)), 3),
                    "speaker": seg.get("speaker", "Speaker 1"),
                    "original_text": src_text,
                    "romanized_text": rom_text,
                    "text": rom_text,
                    "dialect": dialect_name,
                    "words": rom_words,
                }
            )

    _TRANSLIT_CACHE[tx_hash] = output_segments
    if len(_TRANSLIT_CACHE) > _MAX_CACHE_ENTRIES:
        _TRANSLIT_CACHE.popitem(last=False)

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    return output_segments, {
        "provider": provider_used,
        "dialect": dialect_name,
        "cache_hit": False,
        "transcript_hash": tx_hash,
        "latency_ms": elapsed_ms,
    }


def translate_segments_indictrans2(
    segments: List[Dict[str, Any]],
    source_lang: str,
    target_lang: str,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Translate timestamped segments via IndicTrans2 endpoint (`INDICTRANS2_ENDPOINT_URL`)
    with independent SHA-256 transcript-hash caching.
    """
    cache_sig = compute_transcript_hash(f"{source_lang}->{target_lang}", segments)
    if cache_sig in _TRANSLATION_CACHE:
        _TRANSLATION_CACHE.move_to_end(cache_sig)
        return _TRANSLATION_CACHE[cache_sig], {
            "provider": "IndicTrans2 Cache",
            "cache_hit": True,
            "transcript_hash": cache_sig,
        }

    endpoint = (os.environ.get("INDICTRANS2_ENDPOINT_URL") or "").strip()
    provider = "IndicTrans2 Pass-Through / API Fallback"
    translated: List[Dict[str, Any]] = []

    if endpoint:
        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(
                    endpoint,
                    json={
                        "source_language": source_lang,
                        "target_language": target_lang,
                        "texts": [str(s.get("text", "")) for s in segments],
                    },
                )
                if resp.status_code < 400:
                    payload = resp.json()
                    outs = payload.get("translations") or []
                    if len(outs) == len(segments):
                        for idx, seg in enumerate(segments):
                            translated.append({**seg, "text": str(outs[idx])})
                        provider = "IndicTrans2 Multilingual NMT"
        except Exception:
            translated = []

    if not translated:
        translated = [dict(s) for s in segments]

    _TRANSLATION_CACHE[cache_sig] = translated
    if len(_TRANSLATION_CACHE) > _MAX_CACHE_ENTRIES:
        _TRANSLATION_CACHE.popitem(last=False)

    return translated, {
        "provider": provider,
        "cache_hit": False,
        "transcript_hash": cache_sig,
    }
