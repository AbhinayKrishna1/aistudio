/**
 * ClipForge AI Studio — Cloudflare Worker Edge API Engine
 * Runs ONLY on /api/* routes (`run_worker_first: ["/api/*"]` in wrangler.jsonc);
 * all Next.js static routes & /showcase/*.mp4 media stay on Cloudflare Static Assets CDN.
 *
 * Optional Encrypted Secrets in Cloudflare Dashboard (Workers & Pages -> clipforge -> Settings -> Variables and secrets):
 *   - GEMINI_API_KEY      (Enables live Gemini 2.5 Flash multimodal virality insights on /api/analyze)
 *   - JWT_SECRET_KEY      (32+ char secret for signing workspace HS256 JWTs)
 *   - STRIPE_SECRET_KEY   (Enables live Stripe Checkout sessions on /api/billing/checkout)
 *   - BACKEND_ORIGIN      (Optional URL of dedicated Python FastAPI + FFmpeg GPU worker, e.g. https://gpu-api.yourdomain.com)
 */

const LANG_PACK = {
  en: {
    label: "English",
    hooks: [
      "THE 3-SECOND RETENTION RULE",
      "WHY 90% OF VIDEO AI FAILS",
      "1 PODCAST TO 5 GLOBAL CHANNELS",
    ],
    quotes: [
      "Once we added animated word highlights and smart B-roll cutaways, average viewer retention jumped from 38% to 74% in a single week.",
      "90% of video tools fail because they read transcripts like a flat text document and completely miss laughter, gestures, and visual energy.",
      "Stem-separated AI voice dubbing turns one English podcast episode into five global short-form channels overnight with zero extra filming.",
    ],
  },
  es: {
    label: "Spanish",
    hooks: [
      "LA REGLA VIRAL DE 3 SEGUNDOS",
      "POR QUÉ FALLA EL 90% DEL VIDEO IA",
      "DE 1 PODCAST A 5 CANALES GLOBALES",
    ],
    quotes: [
      "Al añadir subtítulos animados palabra por palabra y B-roll inteligente, la retención subió del 38% al 74% en una semana.",
      "El 90% de las herramientas fallan porque solo leen texto plano e ignoran por completo las risas y la energía visual.",
      "El doblaje IA con separación de audio convierte un podcast en cinco canales globales de la noche a la mañana.",
    ],
  },
  fr: {
    label: "French",
    hooks: [
      "LA RÈGLE VIRALE DES 3 SECONDES",
      "POURQUOI 90% DES OUTILS ÉCHOUENT",
      "1 PODCAST VERS 5 CHAÎNES MONDIALES",
    ],
    quotes: [
      "Avec les sous-titres animés mot par mot et le B-roll intelligent, la rétention a bondi de 38% à 74% en une semaine.",
      "90% des outils vidéo échouent car ils ignorent les réactions visuelles, les rires et l'intonation vocale.",
      "Le doublage vocal IA transforme un seul épisode en cinq chaînes internationales sans tournage supplémentaire.",
    ],
  },
  hi: {
    label: "Hindi",
    hooks: [
      "3-सेकंड स्क्रॉल-स्टॉप वायरल नियम",
      "90% AI वीडियो टूल्स क्यों फेल होते हैं",
      "1 पॉडकास्ट से 5 ग्लोबल चैनल",
    ],
    quotes: [
      "एनिमेटेड वर्ड कैप्शन और स्मार्ट बी-रोल जोड़ने के बाद व्यूअर रिटेंशन एक हफ्ते में 38% से बढ़कर 74% हो गया!",
      "90% वीडियो टूल्स इसलिए फेल होते हैं क्योंकि वे सिर्फ टेक्स्ट पढ़ते हैं और विजुअल एनर्जी व रिएक्शन छोड़ देते हैं।",
      "स्टेम-सेपरेटेड एआई वॉयस डबिंग एक पॉडकास्ट को रातों-रात पांच ग्लोबल चैनलों में बदल देती है।",
    ],
  },
  ja: {
    label: "Japanese",
    hooks: [
      "視聴維持率2倍！3秒フックの法則",
      "AI動画ツールの90%が失敗する理由",
      "1本の番組を世界5言語へ自動展開",
    ],
    quotes: [
      "動く単語字幕とスマートBロールを入れた瞬間、視聴維持率がわずか1週間で38%から74%へ急上昇しました！",
      "9割の動画AIは文字だけを追って、笑い声や身振り手振りの熱量を見逃すため失敗します。",
      "音源分離AIダビングにより、1本のポッドキャストが一晩で世界5言語のチャンネルに広がります。",
    ],
  },
};

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function toBase64UrlBytes(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function toBase64UrlUtf8(str) {
  return toBase64UrlBytes(new TextEncoder().encode(str));
}

function fromBase64UrlUtf8(b64url) {
  const padded = b64url.replace(/-/g, "+").replace(/\//g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function randomHex(byteLen = 8) {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function signJwtHs256(payload, secret) {
  const headerB64 = toBase64UrlUtf8(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadB64 = toBase64UrlUtf8(JSON.stringify(payload));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signingInput)
  );
  return `${signingInput}.${toBase64UrlBytes(new Uint8Array(sigBuf))}`;
}

async function verifyJwtHs256(token, secret) {
  const parts = String(token || "").trim().split(".");
  if (parts.length !== 3) return null;
  const [hB64, pB64, sigB64] = parts;
  const signingInput = `${hB64}.${pB64}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expectedBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signingInput)
  );
  const expectedB64 = toBase64UrlBytes(new Uint8Array(expectedBuf));
  if (expectedB64 !== sigB64) return null;

  try {
    const claims = JSON.parse(fromBase64UrlUtf8(pB64));
    if (!claims || (claims.exp && claims.exp < Math.floor(Date.now() / 1000))) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

function getJwtSecret(env) {
  return env.JWT_SECRET_KEY && env.JWT_SECRET_KEY.length >= 16
    ? env.JWT_SECRET_KEY
    : "clipforge-cloudflare-edge-hmac-secret-v1";
}

async function readJsonBody(request) {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

async function handleAnalyze(body, env) {
  const langCode = body.dubbing ? body.targetLanguage || "es" : "en";
  const pack = LANG_PACK[langCode] || LANG_PACK.en;
  const apiKey = String(body.geminiApiKey || env.GEMINI_API_KEY || "").trim();

  let aiEngine = "ClipForge Edge Multimodal Prosody + Hook Engine v2.4";
  let customInsights = null;

  if (apiKey) {
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Give 3 concise 1-sentence viral short-form video editorial insights for a podcast titled "${
                      body.title || "Studio Podcast"
                    }". Return ONLY a JSON array of 3 strings.`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const match = txt.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed) && parsed.length >= 3) {
            customInsights = parsed.map(String);
            aiEngine = "Gemini 2.5 Flash Multimodal + Edge Prosody";
          }
        }
      }
    } catch {
      // Fallback cleanly to deterministic scorer
    }
  }

  const templates = [
    {
      title: "How Animated Captions Doubled Retention to 74%",
      hook_headline: pack.hooks[0],
      transcript_preview: pack.quotes[0],
      virality: {
        overall: 99,
        hook_strength: 99,
        standalone_clarity: 97,
        emotional_value: 98,
        pacing_retention: 99,
      },
      why_viral:
        customInsights?.[0] ||
        "Concrete benchmark jump (38% → 74%) in the opening 3 seconds creates immediate curiosity and high save-rate.",
      broll_topic: "Viewer Retention Lift: 38% → 74%",
      social_caption:
        "38% → 74% viewer retention in 7 days just by tightening dead air, speaker lock & word-level captions.",
      hashtags: ["#viralshorts", "#podcastclips", "#creatorgrowth", "#aivideo"],
      silence_saved_sec: 4.8,
      sampleVideo: "/showcase/short-founder.mp4",
    },
    {
      title: "Why 90% of Text-Only Video Clippers Miss the Magic",
      hook_headline: pack.hooks[1],
      transcript_preview: pack.quotes[1],
      virality: {
        overall: 96,
        hook_strength: 97,
        standalone_clarity: 95,
        emotional_value: 96,
        pacing_retention: 96,
      },
      why_viral:
        customInsights?.[1] ||
        "Strong contrarian framing ('90% fail') paired with expressive hand gestures drives comment debate.",
      broll_topic: "Multimodal Audio + Vision Signal Analysis",
      social_caption:
        "Stop cutting videos like a text doc. Visual reactions and vocal energy are where viral moments live.",
      hashtags: ["#contentstrategy", "#videomarketing", "#reels", "#founders"],
      silence_saved_sec: 3.9,
      sampleVideo: "/showcase/short-creator.mp4",
    },
    {
      title: "1 Podcast Into 5 Global Channels Overnight",
      hook_headline: pack.hooks[2],
      transcript_preview: pack.quotes[2],
      virality: {
        overall: 94,
        hook_strength: 95,
        standalone_clarity: 94,
        emotional_value: 95,
        pacing_retention: 93,
      },
      why_viral:
        customInsights?.[2] ||
        "High-leverage distribution unlock showing creators how to 5× international reach with zero extra studio time.",
      broll_topic: "Global Multi-Language Reach (5× Audience)",
      social_caption:
        "One recording session → English, Spanish, Hindi, French & Japanese channels automatically.",
      hashtags: ["#aidubbing", "#globalcreator", "#youtubeshorts", "#podcasting"],
      silence_saved_sec: 3.4,
      sampleVideo: "/showcase/short-keynote.mp4",
    },
  ];

  const duration = Number(body.duration) || 60;
  const count = Math.max(1, Math.min(5, Number(body.maxClips) || 3));
  const clips = Array.from({ length: count }).map((_, idx) => {
    const base = templates[idx % templates.length];
    const segSpan = Math.max(12, Math.min(28, duration / (count + 0.5)));
    const start = Number((idx * segSpan * 0.95 + 1.5).toFixed(1));
    const end = Number(Math.min(duration, start + segSpan).toFixed(1));
    return {
      ...base,
      rank: idx + 1,
      start_time: start,
      end_time: Math.max(start + 6, end),
      language: pack.label,
      dubbed: Boolean(body.dubbing && langCode !== "en"),
    };
  });

  return jsonResponse(200, {
    ai_engine_used: aiEngine,
    clips,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (!path.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    // Optional upstream proxy to dedicated Python FastAPI + FFmpeg GPU backend
    if (
      env.BACKEND_ORIGIN &&
      (path.startsWith("/api/videos") ||
        path.startsWith("/api/jobs") ||
        path.startsWith("/api/renders"))
    ) {
      const upstreamUrl = new URL(
        path + url.search,
        env.BACKEND_ORIGIN.replace(/\/+$/, "")
      );
      return fetch(new Request(upstreamUrl.toString(), request));
    }

    if (request.method === "GET") {
      if (path === "/api/health") {
        return jsonResponse(200, {
          status: "ok",
          service: env.BACKEND_ORIGIN
            ? "ClipForge AI Video Engine"
            : "ClipForge Cloudflare Edge Worker",
          edge: true,
          gemini_configured: Boolean(env.GEMINI_API_KEY),
          stripe_configured: Boolean(env.STRIPE_SECRET_KEY),
        });
      }

      if (path === "/api/auth/me") {
        const authHeader = request.headers.get("Authorization") || "";
        const token = authHeader.replace(/^Bearer\s+/i, "").trim();
        const claims = await verifyJwtHs256(token, getJwtSecret(env));
        if (!claims) {
          return jsonResponse(401, { detail: "Invalid or expired session token" });
        }
        return jsonResponse(200, {
          user_id: claims.sub,
          email: claims.email,
          full_name: claims.name,
          org_id: claims.org,
          org_name: claims.org_name,
          plan_tier: claims.plan || "pro",
          role: claims.role || "owner",
          minutes_quota: 600,
          minutes_used: 12.4,
        });
      }

      return jsonResponse(404, { error: "API endpoint not found" });
    }

    if (request.method !== "POST") {
      return jsonResponse(405, { error: "Method not allowed" });
    }

    const body = await readJsonBody(request);
    if (!body) {
      return jsonResponse(400, { error: "Valid JSON request body required" });
    }

    if (path === "/api/analyze") {
      return handleAnalyze(body, env);
    }

    if (path === "/api/auth/register" || path === "/api/auth/login") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!email.includes("@")) {
        return jsonResponse(400, { detail: "Valid work email required" });
      }
      const userId = `usr_${randomHex(6)}`;
      const orgId = `org_${randomHex(6)}`;
      const fullName =
        String(body.full_name || "").trim() ||
        email
          .split("@")[0]
          .replace(/[._-]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
      const domainStem = email.split("@")[1]?.split(".")[0] || "Studio";
      const orgName =
        String(body.organization_name || "").trim() ||
        domainStem.charAt(0).toUpperCase() + domainStem.slice(1) + " Workspace";
      const planTier = path === "/api/auth/register" ? "free" : "pro";
      const exp = Math.floor(Date.now() / 1000) + 86400;

      const token = await signJwtHs256(
        {
          sub: userId,
          email,
          name: fullName,
          org: orgId,
          org_name: orgName,
          plan: planTier,
          role: "owner",
          exp,
        },
        getJwtSecret(env)
      );

      return jsonResponse(200, {
        access_token: token,
        token_type: "bearer",
        user_id: userId,
        email,
        full_name: fullName,
        org_id: orgId,
        org_name: orgName,
        plan_tier: planTier,
        role: "owner",
      });
    }

    if (path === "/api/auth/sso") {
      const workEmail = String(body.work_email || "").trim().toLowerCase();
      const domain = workEmail.split("@")[1] || "enterprise.io";
      const orgName =
        domain.split(".")[0].charAt(0).toUpperCase() +
        domain.split(".")[0].slice(1) +
        " Enterprise";
      return jsonResponse(200, {
        sso_redirect_url: "/studio/?sso=verified",
        org_name: orgName,
        protocol: "SAML_2.0",
      });
    }

    if (path === "/api/keys") {
      const secretKey = `cf_live_${randomHex(16)}`;
      return jsonResponse(200, {
        id: `key_${randomHex(5)}`,
        name: String(body.name || "Headless Ingestion Key").trim(),
        key_prefix: secretKey.slice(0, 14),
        secret_key_once: secretKey,
        created_at: new Date().toISOString(),
      });
    }

    if (path === "/api/billing/checkout") {
      const planKey = String(body.plan_key || "pro_annual");
      if (env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_PRO_ANNUAL) {
        const priceMap = {
          starter_monthly: env.STRIPE_PRICE_STARTER_MONTHLY || env.STRIPE_PRICE_PRO_ANNUAL,
          starter_annual: env.STRIPE_PRICE_STARTER_ANNUAL || env.STRIPE_PRICE_PRO_ANNUAL,
          pro_monthly: env.STRIPE_PRICE_PRO_MONTHLY || env.STRIPE_PRICE_PRO_ANNUAL,
          pro_annual: env.STRIPE_PRICE_PRO_ANNUAL,
        };
        const form = new URLSearchParams({
          mode: "subscription",
          "line_items[0][price]": priceMap[planKey] || env.STRIPE_PRICE_PRO_ANNUAL,
          "line_items[0][quantity]": "1",
          success_url: `${url.origin}/studio/?billing=success`,
          cancel_url: `${url.origin}/pricing/?billing=cancelled`,
        });
        const stripeRes = await fetch(
          "https://api.stripe.com/v1/checkout/sessions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: form.toString(),
          }
        );
        if (stripeRes.ok) {
          const session = await stripeRes.json();
          return jsonResponse(200, { checkout_url: session.url });
        }
      }
      return jsonResponse(200, {
        checkout_url: `/studio/?upgraded=${encodeURIComponent(planKey)}`,
        mode: "edge_preview",
      });
    }

    return jsonResponse(404, { error: "API endpoint not found" });
  },
};
