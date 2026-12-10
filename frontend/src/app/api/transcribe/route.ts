import { NextRequest, NextResponse } from "next/server";

const FILLER_WORDS = new Set(["um", "uh", "umm", "uhh", "erm", "ah", "hmm"]);

function isFiller(w: string): boolean {
  return FILLER_WORDS.has(w.replace(/[.,!?:;"'()-]/g, "").toLowerCase());
}

function hydrateSegment(
  seg: {
    start?: number;
    end?: number;
    speaker?: string;
    text?: string;
    words?: unknown[];
  },
  idx: number
) {
  const start = Number(Number(seg.start ?? idx * 6).toFixed(2));
  const end = Number(
    Math.max(start + 0.8, Number(seg.end ?? start + 5.5)).toFixed(2)
  );
  const text = String(seg.text || "").trim();
  const speaker = String(seg.speaker || `Speaker ${(idx % 2) + 1}`);
  const tokens = text.split(/\s+/).filter(Boolean);
  const step = Math.max(0.12, (end - start) / Math.max(1, tokens.length));

  const words =
    Array.isArray(seg.words) && seg.words.length > 0
      ? seg.words
      : tokens.map((w, i) => ({
          word: w,
          start: Number((start + i * step).toFixed(2)),
          end: Number((start + (i + 0.92) * step).toFixed(2)),
          speaker,
          is_filler: isFiller(w),
        }));

  return {
    id: idx + 1,
    start,
    end,
    speaker,
    speaker_x_norm: idx % 2 === 0 ? 0.28 : 0.72,
    text,
    words,
  };
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const audioFile = form.get("audio") as File | null;
    if (!audioFile) {
      return NextResponse.json(
        { error: "Missing 16kHz WAV `audio` file" },
        { status: 400 }
      );
    }

    const deepgramKey = String(
      form.get("deepgramApiKey") || process.env.DEEPGRAM_API_KEY || ""
    ).trim();
    const groqKey = String(
      form.get("groqApiKey") || process.env.GROQ_API_KEY || ""
    ).trim();
    const openAiKey = String(
      form.get("openaiApiKey") || process.env.OPENAI_API_KEY || ""
    ).trim();
    const geminiKey = String(
      form.get("geminiApiKey") || process.env.GEMINI_API_KEY || ""
    ).trim();
    const llmBaseUrl = String(
      form.get("llmBaseUrl") || process.env.LLM_BASE_URL || ""
    ).trim();
    const llmApiKey = String(
      form.get("llmApiKey") || process.env.LLM_API_KEY || ""
    ).trim();

    const buf = Buffer.from(await audioFile.arrayBuffer());
    const requestedLanguage = String(form.get("language") || "")
      .trim()
      .toLowerCase();

    // 1. Deepgram Nova-3 (Multilingual + Indian Regional Auto-Detect)
    if (deepgramKey) {
      const dgLangParam =
        requestedLanguage &&
        requestedLanguage !== "auto" &&
        requestedLanguage !== "hinglish"
          ? `language=${encodeURIComponent(requestedLanguage)}`
          : "detect_language=true";
      const dgRes = await fetch(
        `https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&diarize=true&utterances=true&filler_words=true&${dgLangParam}`,
        {
          method: "POST",
          headers: {
            Authorization: `Token ${deepgramKey}`,
            "Content-Type": audioFile.type || "audio/wav",
          },
          body: buf,
        }
      );
      if (dgRes.ok) {
        const dgData = await dgRes.json();
        const utterances = dgData?.results?.utterances || [];
        if (utterances.length > 0) {
          const segments = utterances.map(
            (u: Record<string, unknown>, idx: number) => {
              const spkNum = Number(u.speaker || 0);
              const spk = `Speaker ${spkNum + 1}`;
              const words = ((u.words as Array<Record<string, unknown>>) || []).map(
                (w) => ({
                  word: String(w.punctuated_word || w.word || "").trim(),
                  start: Number(Number(w.start).toFixed(2)),
                  end: Number(Number(w.end).toFixed(2)),
                  speaker: spk,
                  is_filler: isFiller(String(w.word || "")),
                })
              );
              return {
                id: idx + 1,
                start: Number(Number(u.start).toFixed(2)),
                end: Number(Number(u.end).toFixed(2)),
                speaker: spk,
                speaker_x_norm: spkNum % 2 === 0 ? 0.28 : 0.72,
                text: String(u.transcript || "").trim(),
                words,
              };
            }
          );
          return NextResponse.json({
            provider: "Deepgram Nova-3 Diarized ASR",
            segments,
          });
        }
      }
    }

    // 2. Groq / OpenAI Whisper
    const whisperTarget = groqKey
      ? {
          url: "https://api.groq.com/openai/v1/audio/transcriptions",
          key: groqKey,
          model: "whisper-large-v3-turbo",
          label: "Groq Whisper-Large-v3-Turbo",
        }
      : openAiKey
      ? {
          url: "https://api.openai.com/v1/audio/transcriptions",
          key: openAiKey,
          model: "whisper-1",
          label: "OpenAI Whisper-1",
        }
      : llmBaseUrl && llmApiKey && llmBaseUrl.includes("groq.com")
      ? {
          url: `${llmBaseUrl.replace(/\/+$/, "")}/audio/transcriptions`,
          key: llmApiKey,
          model: "whisper-large-v3-turbo",
          label: "LLM Link Whisper",
        }
      : null;

    if (whisperTarget) {
      const wf = new FormData();
      wf.append(
        "file",
        new Blob([buf], { type: "audio/wav" }),
        "source_16k.wav"
      );
      wf.append("model", whisperTarget.model);
      wf.append("response_format", "verbose_json");
      wf.append("timestamp_granularities[]", "segment");
      wf.append("timestamp_granularities[]", "word");

      const wRes = await fetch(whisperTarget.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${whisperTarget.key}` },
        body: wf,
      });
      if (wRes.ok) {
        const wData = await wRes.json();
        const rawSegs = wData.segments || [];
        if (rawSegs.length > 0) {
          const segments = rawSegs.map(
            (s: Record<string, unknown>, idx: number) =>
              hydrateSegment(
                {
                  start: Number(s.start || 0),
                  end: Number(s.end || 5),
                  text: String(s.text || ""),
                },
                idx
              )
          );
          return NextResponse.json({
            provider: whisperTarget.label,
            segments,
          });
        }
      }
    }

    // 3. Gemini 2.5 Flash Native Audio
    if (geminiKey && buf.byteLength <= 18 * 1024 * 1024) {
      const gemRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            generationConfig: { responseMimeType: "application/json" },
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: "audio/wav",
                      data: buf.toString("base64"),
                    },
                  },
                  {
                    text: `Transcribe this spoken audio accurately into timestamped speaker segments (3 to 9 seconds each), preserving spoken language (including English, Hindi, Hinglish code-switching, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Spanish, French, or Japanese) and any filler words like "um", "uh", "matlab", or "accha". Return ONLY a JSON array of objects with keys: "start" (number, seconds), "end" (number, seconds), "speaker" (string, e.g. "Speaker 1"), "text" (string).`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (gemRes.ok) {
        const gemData = await gemRes.json();
        const txt = gemData?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
        const match = txt.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const segments = parsed
              .filter((item) => item && String(item.text || "").trim())
              .map((item, idx) => hydrateSegment(item, idx));
            return NextResponse.json({
              provider: "Gemini 2.5 Flash Native Audio ASR",
              segments,
            });
          }
        }
      }
    }

    return NextResponse.json({
      provider: "unconfigured",
      segments: [],
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Transcription failed" },
      { status: 500 }
    );
  }
}
