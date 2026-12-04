export interface ExtractedAudioResult {
  wavBlob: Blob;
  durationSec: number;
  speechWindows: Array<[number, number]>;
}

function encodeMono16BitWav(samples: Float32Array, sampleRate: number): Blob {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, 1, true); // Mono = 1 channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // 16-bit
  writeAscii(36, "data");
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function detectSpeechSpansFromPcm(
  samples: Float32Array,
  sampleRate: number
): Array<[number, number]> {
  const hopSamples = Math.floor(sampleRate * 0.1); // 100ms hop
  const frameCount = Math.floor(samples.length / hopSamples);
  if (frameCount === 0) return [[0, Math.max(1, samples.length / sampleRate)]];

  const energies = new Float32Array(frameCount);
  let maxRms = 0.0001;
  for (let f = 0; f < frameCount; f++) {
    let sumSq = 0;
    const base = f * hopSamples;
    for (let i = 0; i < hopSamples; i++) {
      const v = samples[base + i];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / hopSamples);
    energies[f] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  const thresh = maxRms * 0.12;
  const rawSpans: Array<[number, number]> = [];
  let inSpeech = false;
  let spanStart = 0;

  for (let f = 0; f < frameCount; f++) {
    const t = f * 0.1;
    if (energies[f] >= thresh) {
      if (!inSpeech) {
        inSpeech = true;
        spanStart = Math.max(0, t - 0.08);
      }
    } else if (inSpeech) {
      if (t - spanStart >= 0.45) {
        rawSpans.push([Number(spanStart.toFixed(2)), Number((t + 0.08).toFixed(2))]);
      }
      inSpeech = false;
    }
  }
  if (inSpeech) {
    rawSpans.push([
      Number(spanStart.toFixed(2)),
      Number(((frameCount * 0.1)).toFixed(2)),
    ]);
  }

  // Merge speech spans separated by < 0.8s into 4–9s conversational utterances
  const merged: Array<[number, number]> = [];
  for (const [s, e] of rawSpans) {
    if (
      merged.length > 0 &&
      s - merged[merged.length - 1][1] < 0.85 &&
      e - merged[merged.length - 1][0] < 9.0
    ) {
      merged[merged.length - 1][1] = e;
    } else {
      merged.push([s, e]);
    }
  }

  return merged.length > 0
    ? merged
    : [[0, Number((samples.length / sampleRate).toFixed(2))]];
}

/**
 * Decodes the audio track from a browser Video `File` / `Blob` in memory,
 * resamples to 8 kHz mono PCM WAV (keeping 10-minute recordings under ~9.5 MB
 * for fast edge upload & Gemini/Whisper/Deepgram ASR), and extracts real speech windows.
 */
export async function extractBrowserAudioWav(
  file: File | Blob,
  maxSeconds = 420
): Promise<ExtractedAudioResult | null> {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  try {
    const arrayBuf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const targetSr = 8000;
    const clippedDur = Math.min(decoded.duration, maxSeconds);
    const frameLength = Math.max(1, Math.floor(clippedDur * targetSr));

    const offline = new OfflineAudioContext(1, frameLength, targetSr);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0);

    const rendered = await offline.startRendering();
    const monoPcm = rendered.getChannelData(0);
    const speechWindows = detectSpeechSpansFromPcm(monoPcm, targetSr);
    const wavBlob = encodeMono16BitWav(monoPcm, targetSr);

    return {
      wavBlob,
      durationSec: Number(decoded.duration.toFixed(2)),
      speechWindows,
    };
  } catch (err) {
    console.warn("[ClipForge Audio Extractor] Browser decode skipped:", err);
    return null;
  } finally {
    await ctx.close().catch(() => {});
  }
}
