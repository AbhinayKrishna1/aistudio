export interface ShortVideoStyleSpec {
  id: string;
  name: string;
  aspect: "9:16" | "1:1" | "16:9";
  badge?: string;
  description: string;
}

export const SHORT_VIDEO_STYLES: ShortVideoStyleSpec[] = [
  {
    id: "full_speaker_9_16",
    name: "9:16 Active Speaker Lock",
    aspect: "9:16",
    badge: "Default",
    description: "Full-bleed vertical cinema crop with EMA active face tracking.",
  },
  {
    id: "split_podcast_50_50",
    name: "50/50 Podcast Split",
    aspect: "9:16",
    badge: "Popular",
    description: "Host top + Guest bottom stacked vertical dual-camera layout.",
  },
  {
    id: "blurred_floating_card",
    name: "Blurred Canvas + 16:9 Card",
    aspect: "9:16",
    badge: "Viral",
    description: "Floating 16:9 studio card centered over ambient blurred motion backdrop.",
  },
  {
    id: "pip_creator_bubble",
    name: "B-Roll Stage + Face Bubble",
    aspect: "9:16",
    description: "Full-screen visual B-roll stage with circular speaker facecam overlay.",
  },
  {
    id: "asymmetric_70_30",
    name: "70/30 Speaker + Reaction",
    aspect: "9:16",
    description: "Primary speaker occupies top 70% with live co-host reaction strip below.",
  },
  {
    id: "viral_meme_header",
    name: "Viral Headline Top-Bar",
    aspect: "9:16",
    badge: "High CTR",
    description: "Persistent white hook header bar above video for maximum scroll-stop.",
  },
  {
    id: "corner_cam_demo",
    name: "SaaS Demo + Corner Cam",
    aspect: "9:16",
    description: "Rounded speaker cam docked bottom-right over product/keynote visuals.",
  },
  {
    id: "dual_floating_cards",
    name: "Dual Rounded Studio Cards",
    aspect: "9:16",
    description: "Two rounded speaker frames floating over a dark prism gradient.",
  },
  {
    id: "audiogram_wave_9_16",
    name: "Studio Audiogram Equalizer",
    aspect: "9:16",
    description: "Vertical portrait video paired with a reactive 24-band audio waveform.",
  },
  {
    id: "cinema_letterbox_9_16",
    name: "Anamorphic Film Grade",
    aspect: "9:16",
    description: "2.39:1 cinema matte framing with subtle film grain and warm contrast.",
  },
  {
    id: "linkedin_square_1_1",
    name: "1:1 LinkedIn / X Feed",
    aspect: "1:1",
    badge: "B2B",
    description: "Square feed framing with top hook banner and bottom progress bar.",
  },
  {
    id: "youtube_highlight_16_9",
    name: "16:9 YouTube Chapter Clip",
    aspect: "16:9",
    description: "Widescreen highlight export with burned-in studio captions.",
  },
];

export interface ColorGradeLUT {
  id: string;
  name: string;
  cssFilter: string;
}

export const COLOR_GRADE_LUTS: ColorGradeLUT[] = [
  { id: "raw", name: "Raw Studio", cssFilter: "none" },
  {
    id: "sony_warm",
    name: "Sony FX3 Warm",
    cssFilter: "contrast(1.08) saturate(1.18) sepia(0.08)",
  },
  {
    id: "teal_orange",
    name: "Cinema Teal & Gold",
    cssFilter: "contrast(1.14) saturate(1.26) hue-rotate(-6deg)",
  },
  {
    id: "moody_dark",
    name: "Moody Founder",
    cssFilter: "contrast(1.22) brightness(0.92) saturate(0.88)",
  },
  {
    id: "crisp_day",
    name: "Crisp Broadcast",
    cssFilter: "brightness(1.06) contrast(1.08) saturate(1.12)",
  },
  {
    id: "noir_bw",
    name: "Editorial Noir B&W",
    cssFilter: "grayscale(1) contrast(1.28)",
  },
];
