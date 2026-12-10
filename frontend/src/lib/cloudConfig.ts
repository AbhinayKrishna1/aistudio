export interface CloudIntegrationsConfig {
  // S3 / Cloudflare R2 / MinIO Object Storage
  s3EndpointUrl: string;
  s3Bucket: string;
  s3Region: string;
  s3AccessKeyId: string;
  s3SecretAccessKey: string;
  s3PublicDomain: string;

  // Universal OpenAI-Compatible LLM Link + Multimodal Audio ASR
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;
  geminiApiKey: string;
  deepgramApiKey: string;
  groqApiKey: string;

  // Social Media Link Extractor Bridge (Cobalt / RapidAPI / Custom yt-dlp API)
  socialExtractorUrl: string;
  socialExtractorKey: string;
  rapidApiKey: string;
}

export interface S3UploadResult {
  uploaded: boolean;
  provider: string;
  bucket?: string;
  storageKey: string;
  deliveryUrl: string | null;
}

export interface IntegrationHealthStatus {
  s3: { ok: boolean; bucket?: string; endpoint?: string; message?: string };
  llm: { ok: boolean; engine: string; message?: string };
}

const CLOUD_CONFIG_STORAGE_KEY = "clipforge_cloud_s3_llm_config_v1";

export const DEFAULT_CLOUD_CONFIG: CloudIntegrationsConfig = {
  s3EndpointUrl: "",
  s3Bucket: "",
  s3Region: "auto",
  s3AccessKeyId: "",
  s3SecretAccessKey: "",
  s3PublicDomain: "",
  llmBaseUrl: "",
  llmApiKey: "",
  llmModel: "gpt-4o-mini",
  geminiApiKey: "",
  deepgramApiKey: "",
  groqApiKey: "",
  socialExtractorUrl: "",
  socialExtractorKey: "",
  rapidApiKey: "",
};

export function loadCloudConfig(): CloudIntegrationsConfig {
  if (typeof window === "undefined") return DEFAULT_CLOUD_CONFIG;
  try {
    const raw = window.localStorage.getItem(CLOUD_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CLOUD_CONFIG;
    return { ...DEFAULT_CLOUD_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CLOUD_CONFIG;
  }
}

export function saveCloudConfig(cfg: CloudIntegrationsConfig): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLOUD_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
}

export function buildS3OverridesPayload(cfg: CloudIntegrationsConfig) {
  return {
    s3EndpointUrl: cfg.s3EndpointUrl.trim(),
    s3Bucket: cfg.s3Bucket.trim(),
    s3Region: cfg.s3Region.trim() || "auto",
    s3AccessKeyId: cfg.s3AccessKeyId.trim(),
    s3SecretAccessKey: cfg.s3SecretAccessKey.trim(),
    s3PublicDomain: cfg.s3PublicDomain.trim(),
  };
}

/**
 * Requests an AWS Signature V4 presigned PUT + GET URL from `/api/storage/presign`
 * (using server/Cloudflare secrets or workspace S3 overrides) and uploads the file
 * directly to S3 / Cloudflare R2.
 */
export async function presignAndUploadToS3(
  data: Blob | File,
  filename: string,
  contentType: string,
  folder: "uploads" | "renders" = "uploads"
): Promise<S3UploadResult> {
  const cfg = loadCloudConfig();
  try {
    const presignRes = await fetch("/api/storage/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename,
        content_type: contentType,
        folder,
        s3Overrides: buildS3OverridesPayload(cfg),
      }),
    });

    if (!presignRes.ok) {
      return {
        uploaded: false,
        provider: "local_fallback",
        storageKey: `${folder}/${filename}`,
        deliveryUrl: null,
      };
    }

    const presignData = await presignRes.json();
    if (!presignData.configured || !presignData.upload_url) {
      return {
        uploaded: false,
        provider: presignData.provider || "browser_local",
        storageKey: presignData.storage_key || `${folder}/${filename}`,
        deliveryUrl: null,
      };
    }

    const putRes = await fetch(presignData.upload_url, {
      method: "PUT",
      headers: {
        "Content-Type": contentType || "application/octet-stream",
      },
      body: data,
    });

    if (!putRes.ok) {
      throw new Error(`S3 PUT returned HTTP ${putRes.status}`);
    }

    return {
      uploaded: true,
      provider: "s3_sigv4",
      bucket: presignData.bucket,
      storageKey: presignData.storage_key,
      deliveryUrl: presignData.delivery_url,
    };
  } catch (err) {
    console.warn("[ClipForge S3 Upload] Falling back to browser memory URL:", err);
    return {
      uploaded: false,
      provider: "browser_local",
      storageKey: `${folder}/${filename}`,
      deliveryUrl: null,
    };
  }
}

export async function verifyCloudIntegrations(
  cfg: CloudIntegrationsConfig
): Promise<IntegrationHealthStatus> {
  const res = await fetch("/api/integrations/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      s3Overrides: buildS3OverridesPayload(cfg),
      llmBaseUrl: cfg.llmBaseUrl.trim(),
      llmApiKey: cfg.llmApiKey.trim(),
      llmModel: cfg.llmModel.trim(),
      geminiApiKey: cfg.geminiApiKey.trim(),
    }),
  });

  if (!res.ok) {
    throw new Error(`Verification endpoint returned HTTP ${res.status}`);
  }
  return res.json();
}
