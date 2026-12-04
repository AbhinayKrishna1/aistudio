import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";

interface S3Overrides {
  s3EndpointUrl?: string;
  s3Bucket?: string;
  s3Region?: string;
  s3AccessKeyId?: string;
  s3SecretAccessKey?: string;
  s3PublicDomain?: string;
}

function encodeRfc3986(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function hmacRaw(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function presignS3SigV4(params: {
  method: "PUT" | "GET";
  objectKey: string;
  bucket: string;
  region: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  expiresIn: number;
}): string {
  const endpointUrl = new URL(params.endpoint);
  const cleanKey = params.objectKey.replace(/^\/+/, "");
  const canonicalPath = `${endpointUrl.pathname.replace(/\/+$/, "")}/${encodeRfc3986(
    params.bucket
  )}/${cleanKey.split("/").map(encodeRfc3986).join("/")}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${params.region}/s3/aws4_request`;

  const queryEntries: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${params.accessKeyId}/${scope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(params.expiresIn)],
    ["X-Amz-SignedHeaders", "host"],
  ];
  queryEntries.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalQuery = queryEntries
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const canonicalRequest = [
    params.method,
    canonicalPath,
    canonicalQuery,
    `host:${endpointUrl.host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacRaw(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacRaw(kDate, params.region);
  const kService = hmacRaw(kRegion, "s3");
  const kSigning = hmacRaw(kService, "aws4_request");
  const signature = hmacRaw(kSigning, stringToSign).toString("hex");

  return `${endpointUrl.origin}${canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ov = (body.s3Overrides || {}) as S3Overrides;

    const bucket = (ov.s3Bucket || process.env.S3_BUCKET_NAME || "").trim();
    const accessKeyId = (
      ov.s3AccessKeyId ||
      process.env.AWS_ACCESS_KEY_ID ||
      ""
    ).trim();
    const secretAccessKey = (
      ov.s3SecretAccessKey ||
      process.env.AWS_SECRET_ACCESS_KEY ||
      ""
    ).trim();
    const region = (ov.s3Region || process.env.S3_REGION || "auto").trim();
    const endpoint = (
      ov.s3EndpointUrl ||
      process.env.S3_ENDPOINT_URL ||
      `https://s3.${region === "auto" ? "us-east-1" : region}.amazonaws.com`
    )
      .trim()
      .replace(/\/+$/, "");
    const publicDomain = (
      ov.s3PublicDomain ||
      process.env.CDN_PUBLIC_DOMAIN ||
      ""
    )
      .trim()
      .replace(/\/+$/, "");

    const rawName = String(body.filename || "video.mp4").replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );
    const folder = String(body.folder || "uploads").replace(
      /[^a-z0-9_-]/gi,
      ""
    );
    const objectKey = `${folder}/${new Date()
      .toISOString()
      .slice(0, 10)}/${crypto.randomBytes(6).toString("hex")}_${rawName}`;

    if (!bucket || !accessKeyId || !secretAccessKey) {
      return NextResponse.json({
        configured: false,
        provider: "browser_local",
        storage_key: objectKey,
        upload_url: null,
        delivery_url: null,
      });
    }

    const uploadUrl = presignS3SigV4({
      method: "PUT",
      objectKey,
      bucket,
      region,
      endpoint,
      accessKeyId,
      secretAccessKey,
      expiresIn: 3600,
    });

    const deliveryUrl = publicDomain
      ? `${publicDomain}/${objectKey}`
      : presignS3SigV4({
          method: "GET",
          objectKey,
          bucket,
          region,
          endpoint,
          accessKeyId,
          secretAccessKey,
          expiresIn: 604800,
        });

    return NextResponse.json({
      configured: true,
      provider: "s3_sigv4",
      bucket,
      storage_key: objectKey,
      upload_url: uploadUrl,
      delivery_url: deliveryUrl,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "S3 presign failed" },
      { status: 500 }
    );
  }
}
