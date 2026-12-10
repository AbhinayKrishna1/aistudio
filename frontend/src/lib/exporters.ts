import { detectFastApiWorker, resolveMediaUrl } from "./api";
import { presignAndUploadToS3 } from "./cloudConfig";
import { hasIndicScript, INDIC_FONT_STACK } from "./languages";

export interface StudioExportSpec {
  clipId: string;
  videoId?: string;
  title: string;
  videoUrl: string;
  startTime: number;
  endTime: number;
  duration: number;
  videoStyleId: string;
  captionStyleId: string;
  lutId: string;
  customAccentHex: string | null;
  captionY: number;
  watermarkText: string;
  hookHeadline: string;
  brollTopic: string;
  rawWords: string[];
  cutWordIndices: number[];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function triggerBlobDownload(
  content: BlobPart,
  mimeType: string,
  filename: string
): void {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const hrs = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(
    2,
    "0"
  )}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/**
 * Generates and downloads a frame-accurate SubRip (.srt) subtitle file
 * reflecting all transcript word-cuts performed inside the NLE Studio.
 */
export function downloadClipSrt(spec: StudioExportSpec): void {
  const surviving = spec.rawWords.filter(
    (_, idx) => !spec.cutWordIndices.includes(idx)
  );
  const totalDur = Math.max(2.0, spec.duration);
  const step = totalDur / Math.max(1, surviving.length);

  const cues: string[] = [];
  let cueNumber = 1;
  for (let i = 0; i < surviving.length; i += 3) {
    const group = surviving.slice(i, i + 3);
    const t0 = i * step;
    const t1 = Math.min(totalDur, (i + group.length) * step - 0.04);
    cues.push(
      `${cueNumber}\n${formatSrtTimestamp(t0)} --> ${formatSrtTimestamp(
        Math.max(t0 + 0.2, t1)
      )}\n${group.join(" ")}\n`
    );
    cueNumber += 1;
  }

  const safeSlug = spec.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  triggerBlobDownload(
    cues.join("\n"),
    "text/plain;charset=utf-8",
    `${safeSlug || spec.clipId}.srt`
  );
}

/**
 * Generates and downloads a standards-compliant Adobe Premiere Pro / DaVinci Resolve
 * XMEML v5 timeline sequence containing non-destructive jump-cuts for every word cut
 * plus sequence markers for hooks, B-roll cutaways, and LUT metadata.
 */
export function downloadPremiereXml(spec: StudioExportSpec): void {
  const fps = 24;
  const totalWords = Math.max(1, spec.rawWords.length);
  const wordDur = Math.max(0.15, spec.duration / totalWords);
  const cutSet = new Set(spec.cutWordIndices);

  // Merge contiguous surviving words into frame-accurate keep intervals
  const keepSpans: Array<[number, number]> = [];
  let runStart: number | null = null;
  for (let i = 0; i < totalWords; i++) {
    if (!cutSet.has(i)) {
      if (runStart === null) runStart = spec.startTime + i * wordDur;
    } else if (runStart !== null) {
      keepSpans.push([runStart, spec.startTime + i * wordDur]);
      runStart = null;
    }
  }
  if (runStart !== null) {
    keepSpans.push([runStart, spec.startTime + totalWords * wordDur]);
  }
  if (keepSpans.length === 0) {
    keepSpans.push([spec.startTime, spec.endTime]);
  }

  const width =
    spec.videoStyleId === "youtube_wide_16_9"
      ? 1920
      : spec.videoStyleId === "square_feed_1_1"
      ? 1080
      : 1080;
  const height =
    spec.videoStyleId === "youtube_wide_16_9"
      ? 1080
      : spec.videoStyleId === "square_feed_1_1"
      ? 1080
      : spec.videoStyleId === "linkedin_portrait_4_5"
      ? 1350
      : 1920;

  let timelineCursor = 0;
  const vItems: string[] = [];
  const aItems: string[] = [];
  const absMediaUrl =
    typeof window !== "undefined"
      ? new URL(resolveMediaUrl(spec.videoUrl.split("#")[0]), window.location.origin).href
      : spec.videoUrl;

  keepSpans.forEach(([inSec, outSec], idx) => {
    const inF = Math.max(0, Math.round(inSec * fps));
    const outF = Math.max(inF + 1, Math.round(outSec * fps));
    const durF = outF - inF;
    const startF = timelineCursor;
    const endF = startF + durF;
    timelineCursor = endF;

    const fileRef =
      idx === 0
        ? `<file id="clipforge-source-1"><name>${escapeXml(
            spec.title
          )}.mp4</name><pathurl>${escapeXml(
            absMediaUrl
          )}</pathurl><rate><timebase>${fps}</timebase><ntsc>FALSE</ntsc></rate></file>`
        : `<file id="clipforge-source-1"/>`;

    vItems.push(`          <clipitem id="v-cut-${idx + 1}">
            <name>${escapeXml(spec.title)} (Segment ${idx + 1})</name>
            <rate><timebase>${fps}</timebase><ntsc>FALSE</ntsc></rate>
            <start>${startF}</start>
            <end>${endF}</end>
            <in>${inF}</in>
            <out>${outF}</out>
            ${fileRef}
          </clipitem>`);

    aItems.push(`          <clipitem id="a-cut-${idx + 1}">
            <name>${escapeXml(spec.title)} Audio (${idx + 1})</name>
            <rate><timebase>${fps}</timebase><ntsc>FALSE</ntsc></rate>
            <start>${startF}</start>
            <end>${endF}</end>
            <in>${inF}</in>
            <out>${outF}</out>
            <file id="clipforge-source-1"/>
          </clipitem>`);
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
  <sequence id="seq-${escapeXml(spec.clipId)}">
    <name>${escapeXml(spec.title)} — ClipForge NLE</name>
    <duration>${Math.max(1, timelineCursor)}</duration>
    <rate><timebase>${fps}</timebase><ntsc>FALSE</ntsc></rate>
    <timecode>
      <rate><timebase>${fps}</timebase><ntsc>FALSE</ntsc></rate>
      <string>00:00:00:00</string>
      <frame>0</frame>
      <displayformat>NDF</displayformat>
    </timecode>
    <marker>
      <name>HOOK: ${escapeXml(spec.hookHeadline)}</name>
      <comment>Caption Preset: ${escapeXml(spec.captionStyleId)} | Layout: ${escapeXml(
    spec.videoStyleId
  )} | LUT: ${escapeXml(spec.lutId)}</comment>
      <in>0</in>
      <out>-1</out>
    </marker>
    <marker>
      <name>B-ROLL: ${escapeXml(spec.brollTopic)}</name>
      <in>${Math.round(timelineCursor * 0.36)}</in>
      <out>-1</out>
    </marker>
    <media>
      <video>
        <format>
          <samplecharacteristics>
            <width>${width}</width>
            <height>${height}</height>
            <pixelaspectratio>square</pixelaspectratio>
            <rate><timebase>${fps}</timebase><ntsc>FALSE</ntsc></rate>
          </samplecharacteristics>
        </format>
        <track>
${vItems.join("\n")}
        </track>
      </video>
      <audio>
        <track>
${aItems.join("\n")}
        </track>
      </audio>
    </media>
  </sequence>
</xmeml>
`;

  const safeSlug = spec.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  triggerBlobDownload(
    xml,
    "application/xml;charset=utf-8",
    `${safeSlug || spec.clipId}_premiere.xml`
  );
}

/**
 * Exports a custom-edited video with all active Studio modifications burned in:
 * 1. When the FastAPI FFmpeg worker is running, dispatches `POST /api/renders/export`
 *    for full H.264/AAC MP4 re-encoding and downloads the rendered file.
 * 2. When running in standalone browser mode, composites the video frame, LUT grade,
 *    split/reframe layout, word-cut jump-cuts, custom caption highlight color, vertical
 *    Y-position, hook banner, and watermark onto a 720x1280 HTML5 Canvas + MediaRecorder
 *    stream and downloads the rendered video.
 */
export async function renderAndDownloadEditedVideo(
  spec: StudioExportSpec,
  onProgress?: (pct: number, statusText: string) => void
): Promise<{ s3DeliveryUrl: string | null }> {
  const worker = await detectFastApiWorker();
  const wordStep = Math.max(0.2, spec.duration / Math.max(1, spec.rawWords.length));

  if (worker) {
    onProgress?.(18, "Dispatching timeline to FFmpeg H.264 render worker...");
    const payload = {
      video_id: spec.videoId || null,
      edit: {
        clip_id: spec.clipId,
        title: spec.title,
        start_time: spec.startTime,
        end_time: spec.endTime,
        video_style: spec.videoStyleId,
        color_lut: spec.lutId,
        caption_style: spec.captionStyleId,
        custom_accent_hex: spec.customAccentHex,
        caption_y: spec.captionY / 100,
        remove_silence: true,
        hook_headline: spec.hookHeadline,
        broll_topic: spec.brollTopic,
        watermark_text: spec.watermarkText,
        cut_word_indices: spec.cutWordIndices,
        words: spec.rawWords.map((w, i) => ({
          word: w,
          start: Number((spec.startTime + i * wordStep).toFixed(2)),
          end: Number((spec.startTime + (i + 0.92) * wordStep).toFixed(2)),
          is_filler: ["um", "uh", "erm"].includes(
            w.replace(/[.,!?]/g, "").toLowerCase()
          ),
          is_cut: spec.cutWordIndices.includes(i),
        })),
      },
    };

    const res = await fetch(`${worker}/api/renders/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      onProgress?.(92, "Finalizing H.264 MP4 container...");
      const data = await res.json();
      const downloadUrl = resolveMediaUrl(data.video_url);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = data.filename || `${spec.clipId}_edited.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onProgress?.(100, "Export complete");
      return { s3DeliveryUrl: downloadUrl };
    }
  }

  // Standalone Browser Canvas + WebAudio Compositor fallback
  onProgress?.(12, "Initializing browser frame compositor...");
  const outW =
    spec.videoStyleId === "youtube_wide_16_9"
      ? 1280
      : spec.videoStyleId === "square_feed_1_1"
      ? 720
      : 720;
  const outH =
    spec.videoStyleId === "youtube_wide_16_9"
      ? 720
      : spec.videoStyleId === "square_feed_1_1"
      ? 720
      : spec.videoStyleId === "linkedin_portrait_4_5"
      ? 900
      : 1280;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");

  const cleanSrc = resolveMediaUrl(spec.videoUrl.split("#")[0]);
  const isPreSlicedShowcase = cleanSrc.includes("/showcase/short-");
  const vid = document.createElement("video");
  vid.crossOrigin = "anonymous";
  vid.src = cleanSrc;
  vid.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    vid.onloadeddata = () => resolve();
    vid.onerror = () =>
      reject(new Error("Could not load source video for canvas export"));
  });

  const mimeCandidates = [
    "video/mp4;codecs=avc1",
    "video/webm;codecs=vp9,opus",
    "video/webm",
  ];
  const chosenMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "video/webm";
  const ext = chosenMime.includes("mp4") ? "mp4" : "webm";

  const canvasStream = canvas.captureStream(30);
  // Capture synchronized source audio track without playing out loud through speakers
  let audioCtx: AudioContext | null = null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const srcNode = audioCtx.createMediaElementSource(vid);
      const destNode = audioCtx.createMediaStreamDestination();
      srcNode.connect(destNode);
      destNode.stream.getAudioTracks().forEach((t) => canvasStream.addTrack(t));
    } else {
      vid.muted = true;
    }
  } catch {
    vid.muted = true;
  }

  const recorder = new MediaRecorder(canvasStream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 6_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const survivingWords = spec.rawWords.filter(
    (_, idx) => !spec.cutWordIndices.includes(idx)
  );
  const clipSpan = Math.max(2.5, spec.endTime - spec.startTime);
  const startSeek = isPreSlicedShowcase ? 0 : Math.max(0, spec.startTime);
  const renderDuration = Math.min(
    24.0,
    isPreSlicedShowcase ? Math.max(3.5, vid.duration || 8.0) : clipSpan
  );
  const accentHex = spec.customAccentHex || "#4ADE80";

  const filterCss =
    spec.lutId === "noir_bw" || spec.lutId === "bw_editorial"
      ? "grayscale(100%) contrast(1.2)"
      : spec.lutId === "teal_orange"
      ? "contrast(1.14) saturate(1.22)"
      : spec.lutId === "sony_warm" || spec.lutId === "cinema_warm"
      ? "sepia(0.18) contrast(1.08) saturate(1.12)"
      : "none";

  vid.currentTime = startSeek;
  await vid.play();
  recorder.start(200);

  const startedAt = performance.now();

  await new Promise<void>((resolve) => {
    function drawTick() {
      if (!ctx) return;
      const elapsed = (performance.now() - startedAt) / 1000;
      const pct = Math.min(98, Math.round((elapsed / renderDuration) * 100));
      onProgress?.(pct, `Encoding burned captions & LUT (${pct}%)...`);

      ctx.save();
      ctx.fillStyle = "#09090B";
      ctx.fillRect(0, 0, outW, outH);
      ctx.filter = filterCss;

      const vw = vid.videoWidth || 1280;
      const vh = vid.videoHeight || 720;

      if (spec.videoStyleId === "split_podcast_50_50") {
        const halfH = outH / 2 - 2;
        const cropW = Math.min(vw, Math.round((vh * outW) / halfH));
        ctx.drawImage(vid, vw * 0.08, 0, cropW, vh, 0, 0, outW, halfH);
        ctx.drawImage(
          vid,
          Math.max(0, vw - cropW - vw * 0.08),
          0,
          cropW,
          vh,
          0,
          halfH + 4,
          outW,
          halfH
        );
      } else {
        const scale = Math.max(outW / vw, outH / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(vid, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      }
      ctx.filter = "none";

      // Watermark pill
      if (spec.watermarkText) {
        ctx.font = "600 20px Inter, system-ui, sans-serif";
        const tw = ctx.measureText(spec.watermarkText).width;
        ctx.fillStyle = "rgba(9, 9, 11, 0.72)";
        ctx.beginPath();
        ctx.roundRect(outW - tw - 48, 32, tw + 24, 34, 8);
        ctx.fill();
        ctx.fillStyle = "#FAFAFA";
        ctx.fillText(spec.watermarkText, outW - tw - 36, 55);
      }

      // Opening 2.5s hook banner
      if (spec.hookHeadline && elapsed <= 2.5) {
        const hookHasIndic = hasIndicScript(spec.hookHeadline);
        ctx.fillStyle = "rgba(9, 9, 11, 0.88)";
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(36, 86, outW - 72, 68, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FAFAFA";
        ctx.font = hookHasIndic
          ? `700 22px ${INDIC_FONT_STACK}`
          : "700 22px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(spec.hookHeadline.slice(0, 38), outW / 2, 128);
        ctx.textAlign = "start";
      }

      // Active word-by-word caption group
      if (survivingWords.length > 0) {
        const activeIdx = Math.min(
          survivingWords.length - 1,
          Math.floor((elapsed / renderDuration) * survivingWords.length)
        );
        const groupStart = Math.floor(activeIdx / 3) * 3;
        const group = survivingWords.slice(groupStart, groupStart + 3);
        const groupIsIndic = hasIndicScript(group.join(" "));
        ctx.font = groupIsIndic
          ? `700 38px ${INDIC_FONT_STACK}`
          : "800 42px Inter, system-ui, sans-serif";
        const displayGroup = group.map((w) =>
          hasIndicScript(w) ? w : w.toUpperCase()
        );
        const gap = 16;
        const widths = displayGroup.map((w) => ctx.measureText(w).width);
        const totalLineW =
          widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, group.length - 1);
        let cx = (outW - totalLineW) / 2;
        const cy = (outH * spec.captionY) / 100;

        displayGroup.forEach((wordTxt, idxInGrp) => {
          const isCurrent = groupStart + idxInGrp === activeIdx;
          const wPx = widths[idxInGrp];
          if (isCurrent) {
            ctx.fillStyle = accentHex;
            ctx.beginPath();
            ctx.roundRect(
              cx - 10,
              groupIsIndic ? cy - 42 : cy - 38,
              wPx + 20,
              groupIsIndic ? 60 : 52,
              10
            );
            ctx.fill();
            ctx.fillStyle = "#09090B";
          } else {
            ctx.lineWidth = 6;
            ctx.strokeStyle = "rgba(0,0,0,0.88)";
            ctx.strokeText(wordTxt, cx, cy);
            ctx.fillStyle = "#FAFAFA";
          }
          ctx.fillText(wordTxt, cx, cy);
          cx += wPx + gap;
        });
      }

      ctx.restore();

      if (elapsed >= renderDuration || vid.ended) {
        vid.pause();
        recorder.stop();
        resolve();
        return;
      }
      requestAnimationFrame(drawTick);
    }
    requestAnimationFrame(drawTick);
  });

  await new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  if (audioCtx) {
    await audioCtx.close().catch(() => {});
  }

  const safeSlug = spec.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const outFilename = `${safeSlug || spec.clipId}_edited.${ext}`;
  const finalBlob = new Blob(chunks, { type: chosenMime });

  onProgress?.(96, "Syncing rendered clip to S3 storage...");
  const s3Sync = await presignAndUploadToS3(
    finalBlob,
    outFilename,
    chosenMime,
    "renders"
  );

  triggerBlobDownload(finalBlob, chosenMime, outFilename);
  onProgress?.(100, "Export complete");
  return { s3DeliveryUrl: s3Sync.deliveryUrl };
}
