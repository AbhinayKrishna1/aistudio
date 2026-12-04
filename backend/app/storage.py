from __future__ import annotations

import os
from pathlib import Path
from typing import Optional

import boto3
from botocore.client import Config

S3_BUCKET = os.environ.get("S3_BUCKET_NAME", "")
S3_ENDPOINT_URL = os.environ.get("S3_ENDPOINT_URL")  # Supports AWS S3, Cloudflare R2, MinIO, GCS S3-interop
S3_REGION = os.environ.get("S3_REGION", "us-east-1")


class ObjectStorageAdapter:
    """
    Hybrid Object Storage Adapter supporting AWS S3 / Cloudflare R2 presigned URLs,
    Enterprise Bring-Your-Own-Bucket (BYOB), and local filesystem fallback.
    """

    def __init__(self, local_root: Path):
        self.local_root = local_root
        self.local_root.mkdir(parents=True, exist_ok=True)
        self._s3 = None
        if S3_BUCKET and os.environ.get("AWS_ACCESS_KEY_ID"):
            self._s3 = boto3.client(
                "s3",
                endpoint_url=S3_ENDPOINT_URL or None,
                region_name=S3_REGION,
                config=Config(signature_version="s3v4"),
            )

    def create_presigned_upload_url(
        self,
        object_key: str,
        content_type: str = "video/mp4",
        custom_bucket: Optional[str] = None,
        expires_in: int = 3600,
    ) -> dict:
        bucket = custom_bucket or S3_BUCKET
        if self._s3 and bucket:
            url = self._s3.generate_presigned_url(
                ClientMethod="put_object",
                Params={
                    "Bucket": bucket,
                    "Key": object_key,
                    "ContentType": content_type,
                },
                ExpiresIn=expires_in,
            )
            return {"upload_url": url, "storage_key": object_key, "provider": "s3"}

        return {
            "upload_url": "/api/videos/upload",
            "storage_key": object_key,
            "provider": "local_disk",
        }

    def upload_file(
        self,
        local_path: Path,
        object_key: str,
        content_type: str = "video/mp4",
        custom_bucket: Optional[str] = None,
    ) -> str:
        bucket = custom_bucket or S3_BUCKET
        if self._s3 and bucket:
            self._s3.upload_file(
                str(local_path),
                bucket,
                object_key,
                ExtraArgs={"ContentType": content_type},
            )
            return self.get_delivery_url(object_key, custom_bucket=bucket)
        return f"/media/{object_key}"

    def get_delivery_url(
        self,
        object_key: str,
        custom_bucket: Optional[str] = None,
        expires_in: int = 86400,
    ) -> str:
        bucket = custom_bucket or S3_BUCKET
        cdn_domain = os.environ.get("CDN_PUBLIC_DOMAIN")
        if cdn_domain:
            return f"https://{cdn_domain.rstrip('/')}/{object_key.lstrip('/')}"
        if self._s3 and bucket:
            return self._s3.generate_presigned_url(
                ClientMethod="get_object",
                Params={"Bucket": bucket, "Key": object_key},
                ExpiresIn=expires_in,
            )
        return f"/media/{object_key}"
