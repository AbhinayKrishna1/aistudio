from __future__ import annotations

import ipaddress
import os
import shutil
import socket
import subprocess
import uuid
from pathlib import Path
from typing import Tuple
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException

from .ffmpeg_utils import probe_video

MAX_DOWNLOAD_BYTES = int(os.environ.get("MAX_INGEST_BYTES", str(2 * 1024 * 1024 * 1024)))  # 2 GB cap
MAX_VIDEO_DURATION_SEC = float(os.environ.get("MAX_VIDEO_DURATION_SEC", "10800"))  # 3 hours cap

DIRECT_VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mkv", ".m4v"}


def _validate_public_url(raw_url: str) -> str:
    """Validate URL scheme and block SSRF attempts against private/internal/metadata networks."""
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in {"http", "https"}:
        raise HTTPException(status_code=400, detail="Only http:// and https:// video URLs are supported.")
    if not parsed.hostname:
        raise HTTPException(status_code=400, detail="Malformed video URL hostname.")

    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"}:
        raise HTTPException(status_code=400, detail="Internal or loopback URLs are blocked by SSRF policy.")

    try:
        addr_infos = socket.getaddrinfo(hostname, None)
        for info in addr_infos:
            ip_str = info[4][0]
            ip_obj = ipaddress.ip_address(ip_str)
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Target URL resolves to a restricted private or link-local IP range.",
                )
    except socket.gaierror as exc:
        raise HTTPException(status_code=400, detail=f"Could not resolve URL hostname '{hostname}'.") from exc

    return raw_url.strip()


def _is_direct_media_url(url: str) -> bool:
    path_lower = urlparse(url).path.lower()
    return any(path_lower.endswith(ext) for ext in DIRECT_VIDEO_EXTS)


def ingest_remote_video_url(raw_url: str, uploads_dir: Path) -> Tuple[Path, str]:
    """
    Ingest a remote video URL into `uploads_dir` and return `(local_mp4_path, resolved_title)`.

    Supports:
    1. Direct `.mp4` / `.mov` / `.webm` / presigned S3/R2/GCS links via chunked `httpx` streaming.
    2. YouTube, Vimeo, Loom, Zoom, X/Twitter, Twitch, and podcast hosts via `yt-dlp` (Python SDK or CLI).
    """
    clean_url = _validate_public_url(raw_url)
    uploads_dir.mkdir(parents=True, exist_ok=True)
    vid_uid = f"url_{uuid.uuid4().hex[:8]}"

    # Path A: Direct MP4/MOV/Presigned Object URL stream
    if _is_direct_media_url(clean_url):
        ext = Path(urlparse(clean_url).path).suffix.lower() or ".mp4"
        dest_path = uploads_dir / f"{vid_uid}{ext}"
        bytes_written = 0

        with httpx.Client(follow_redirects=True, timeout=60.0) as client:
            with client.stream("GET", clean_url) as resp:
                if resp.status_code >= 400:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Remote media server returned HTTP {resp.status_code}.",
                    )
                with dest_path.open("wb") as out_f:
                    for chunk in resp.iter_bytes(chunk_size=512 * 1024):
                        bytes_written += len(chunk)
                        if bytes_written > MAX_DOWNLOAD_BYTES:
                            dest_path.unlink(missing_ok=True)
                            raise HTTPException(
                                status_code=413,
                                detail="Remote video exceeds maximum workspace ingest size limit (2 GB).",
                            )
                        out_f.write(chunk)

        meta = probe_video(dest_path)
        if float(meta["duration"]) > MAX_VIDEO_DURATION_SEC:
            dest_path.unlink(missing_ok=True)
            raise HTTPException(status_code=413, detail="Video exceeds maximum 3-hour duration limit.")

        stem = Path(urlparse(clean_url).path).stem or "Remote Studio Stream"
        title = stem.replace("_", " ").replace("-", " ").strip().title()
        return dest_path, title

    # Path B: YouTube / Vimeo / Loom / Podcast URL via yt_dlp Python module
    out_tmpl = str(uploads_dir / f"{vid_uid}.%(ext)s")
    try:
        import yt_dlp  # type: ignore

        ydl_opts = {
            "format": "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best",
            "merge_output_format": "mp4",
            "outtmpl": out_tmpl,
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
            "max_filesize": MAX_DOWNLOAD_BYTES,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(clean_url, download=True)
            title = str(info.get("title") or "Imported URL Video")
            duration = float(info.get("duration") or 0.0)
            if duration > MAX_VIDEO_DURATION_SEC:
                raise HTTPException(status_code=413, detail="Video exceeds maximum 3-hour duration limit.")

        matches = list(uploads_dir.glob(f"{vid_uid}.*"))
        if matches:
            return matches[0], title
    except ImportError:
        pass
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"URL extraction failed: {exc}") from exc

    # Path C: Fallback to system `yt-dlp` binary if installed globally
    ytdlp_bin = shutil.which("yt-dlp")
    if ytdlp_bin:
        cmd = [
            ytdlp_bin,
            "--no-playlist",
            "-f",
            "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
            "--merge-output-format",
            "mp4",
            "-o",
            out_tmpl,
            clean_url,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        matches = list(uploads_dir.glob(f"{vid_uid}.*"))
        if proc.returncode == 0 and matches:
            return matches[0], f"Imported Stream ({urlparse(clean_url).hostname})"
        raise HTTPException(status_code=400, detail=f"yt-dlp CLI failed: {proc.stderr[:240]}")

    raise HTTPException(
        status_code=501,
        detail="Install `yt-dlp` in the Python worker environment to ingest YouTube/Vimeo/Loom links, or pass a direct .mp4 URL.",
    )
