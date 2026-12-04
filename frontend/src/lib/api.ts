import {
  OperationsConfig,
  PipelineJob,
  TranscriptSegment,
  VideoAsset,
} from "@/types/clipforge";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export function resolveMediaUrl(relativePath: string): string {
  if (relativePath.startsWith("http://") || relativePath.startsWith("https://")) {
    return relativePath;
  }
  return `${API_BASE}${relativePath}`;
}

export async function loadSampleVideo(): Promise<VideoAsset> {
  const res = await fetch(`${API_BASE}/api/videos/sample`, { method: "POST" });
  if (!res.ok) {
    throw new Error(`Failed to load sample video (${res.status})`);
  }
  return res.json();
}

export async function uploadVideoFile(file: File): Promise<VideoAsset> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/api/videos/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Upload failed (${res.status})`);
  }
  return res.json();
}

export async function fetchTranscript(
  videoId: string
): Promise<TranscriptSegment[]> {
  const res = await fetch(`${API_BASE}/api/videos/${videoId}/transcript`);
  if (!res.ok) {
    throw new Error(`Failed to fetch transcript (${res.status})`);
  }
  return res.json();
}

export async function startPipelineJob(
  videoId: string,
  config: OperationsConfig
): Promise<PipelineJob> {
  const res = await fetch(`${API_BASE}/api/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video_id: videoId, config }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to start job (${res.status})`);
  }
  return res.json();
}

export async function pollPipelineJob(jobId: string): Promise<PipelineJob> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}`);
  if (!res.ok) {
    throw new Error(`Failed to poll job (${res.status})`);
  }
  return res.json();
}
