from __future__ import annotations

import os
from pathlib import Path

from celery import Celery

from .ai_pipeline import execute_pipeline_job
from .models import OperationsConfig
from .nle_exporter import CustomTimelineEditRequest, render_custom_edited_mp4

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "clipforge_worker",
    broker=REDIS_URL,
    backend=REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    task_routes={
        "clipforge.ingest_url": {"queue": "ingest_cpu"},
        "clipforge.run_multimodal_dag": {"queue": "gpu_ai"},
        "clipforge.render_custom_edit": {"queue": "render_nvenc"},
    },
    worker_prefetch_multiplier=1,
    task_acks_late=True,
)


@celery_app.task(bind=True, name="clipforge.run_multimodal_dag")
def run_multimodal_dag_task(
    self,
    video_path_str: str,
    sidecar_json_str: str | None,
    config_dict: dict,
    renders_dir_str: str,
) -> dict:
    config = OperationsConfig(**config_dict)
    video_path = Path(video_path_str)
    sidecar = Path(sidecar_json_str) if sidecar_json_str else None
    renders_dir = Path(renders_dir_str)

    def _on_progress(pct: int, stage: str, message: str):
        self.update_state(
            state="PROGRESS",
            meta={"progress": pct, "stage": stage, "message": message},
        )

    clips, engine_name = execute_pipeline_job(
        video_path=video_path,
        sidecar_json=sidecar,
        config=config,
        renders_dir=renders_dir,
        on_progress=_on_progress,
    )
    return {
        "engine": engine_name,
        "clips": [c.model_dump() for c in clips],
    }


@celery_app.task(bind=True, name="clipforge.render_custom_edit")
def render_custom_edit_task(
    self,
    video_path_str: str,
    edit_req_dict: dict,
    output_dir_str: str,
) -> dict:
    req = CustomTimelineEditRequest(**edit_req_dict)
    mp4_path = render_custom_edited_mp4(
        source_video=Path(video_path_str),
        req=req,
        output_dir=Path(output_dir_str),
    )
    return {"video_url": f"/media/renders/{mp4_path.name}"}
