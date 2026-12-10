export type CaptionStyle = string;
export type ShortVideoStyle = string;
export type TargetLanguage =
  | "en"
  | "hi"
  | "hinglish"
  | "te"
  | "ta"
  | "kn"
  | "ml"
  | "mr"
  | "bn"
  | "gu"
  | "pa"
  | "or"
  | "es"
  | "fr"
  | "ja";

export interface WordToken {
  word: string;
  start: number;
  end: number;
  speaker: string;
  is_filler: boolean;
}

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  speaker: string;
  speaker_x_norm: number;
  text: string;
  words: WordToken[];
}

export interface VideoAsset {
  id: string;
  filename: string;
  title: string;
  platform?: string;
  source_url?: string;
  thumbnail_url?: string;
  duration: number;
  width: number;
  height: number;
  fps: number;
  video_url: string;
  s3_url?: string | null;
  s3_key?: string | null;
  storage_provider?: string;
  asr_provider?: string;
  is_sample: boolean;
  created_at: string;
}

export interface OperationsConfig {
  extract_viral_clips: boolean;
  smart_reframe_9_16: boolean;
  video_style?: ShortVideoStyle;
  color_lut?: string;
  animated_captions: boolean;
  caption_style: CaptionStyle;
  remove_silence_fillers: boolean;
  ai_hooks_and_broll: boolean;
  ai_dubbing_translate: boolean;
  target_language: TargetLanguage;
  max_clips: number;
  gemini_api_key?: string;
}

export interface ViralityBreakdown {
  overall: number;
  hook_strength: number;
  standalone_clarity: number;
  emotional_value: number;
  pacing_retention: number;
}

export interface ViralClipResult {
  id: string;
  rank: number;
  title: string;
  hook_headline: string;
  start_time: number;
  end_time: number;
  original_duration: number;
  final_duration: number;
  silence_saved_sec: number;
  virality: ViralityBreakdown;
  why_viral: string;
  broll_topic: string;
  social_caption: string;
  hashtags: string[];
  language: string;
  dubbed: boolean;
  aspect_ratio: string;
  video_url: string;
  s3_render_url?: string | null;
  thumbnail_url: string;
  transcript_preview: string;
  operations_applied: string[];
}

export interface JobStepLog {
  timestamp: string;
  stage: string;
  message: string;
}

export interface PipelineJob {
  id: string;
  video_id: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  current_stage: string;
  config: OperationsConfig;
  logs: JobStepLog[];
  clips: ViralClipResult[];
  ai_engine_used: string;
  error?: string | null;
  created_at: string;
}
