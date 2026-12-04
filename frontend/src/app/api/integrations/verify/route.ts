import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ov = body.s3Overrides || {};
    const bucket = String(ov.s3Bucket || process.env.S3_BUCKET_NAME || "").trim();
    const accessKeyId = String(
      ov.s3AccessKeyId || process.env.AWS_ACCESS_KEY_ID || ""
    ).trim();
    const secretAccessKey = String(
      ov.s3SecretAccessKey || process.env.AWS_SECRET_ACCESS_KEY || ""
    ).trim();
    const endpoint = String(
      ov.s3EndpointUrl ||
        process.env.S3_ENDPOINT_URL ||
        "https://s3.us-east-1.amazonaws.com"
    ).trim();

    const s3Status =
      bucket && accessKeyId && secretAccessKey
        ? { ok: true, bucket, endpoint }
        : { ok: false, message: "Provide S3 Bucket, Access Key, and Secret Key" };

    const llmBaseUrl = String(
      body.llmBaseUrl || process.env.LLM_BASE_URL || ""
    ).trim();
    const llmApiKey = String(
      body.llmApiKey || process.env.LLM_API_KEY || ""
    ).trim();
    const llmModel = String(
      body.llmModel || process.env.LLM_MODEL || "gpt-4o-mini"
    ).trim();
    const geminiKey = String(
      body.geminiApiKey || process.env.GEMINI_API_KEY || ""
    ).trim();

    let llmStatus: { ok: boolean; engine: string; message?: string } = {
      ok: false,
      engine: "none",
      message: "Provide LLM Base URL + Key or Gemini API Key",
    };

    if (llmBaseUrl && llmApiKey) {
      const cleanBase = llmBaseUrl.replace(/\/+$/, "");
      const chatUrl = cleanBase.endsWith("/chat/completions")
        ? cleanBase
        : `${cleanBase}/chat/completions`;
      const res = await fetch(chatUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${llmApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: llmModel,
          max_tokens: 16,
          messages: [{ role: "user", content: 'Reply only with: {"ok":true}' }],
        }),
      });
      if (res.ok) {
        llmStatus = { ok: true, engine: `LLM Link (${llmModel})` };
      } else {
        llmStatus = {
          ok: false,
          engine: "error",
          message: `LLM endpoint returned HTTP ${res.status}`,
        };
      }
    } else if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Reply OK" }] }],
          }),
        }
      );
      if (res.ok) {
        llmStatus = { ok: true, engine: "Gemini 2.5 Flash" };
      } else {
        llmStatus = {
          ok: false,
          engine: "error",
          message: `Gemini API returned HTTP ${res.status}`,
        };
      }
    }

    return NextResponse.json({ s3: s3Status, llm: llmStatus });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification error" },
      { status: 500 }
    );
  }
}
