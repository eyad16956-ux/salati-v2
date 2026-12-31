import type { Tone } from "./types";

export interface TonePalette {
  /** تدرج السما (من فوق لتحت) */
  sky: [string, string, string];
  /** لون الطبقات: بعيد، متوسط، قريب */
  far: string;
  mid: string;
  near: string;
  /** هالة الضوء (شمس/قمر) */
  glow: string;
  /** لون اللمسة الذهبية */
  accent: string;
}

/**
 * لوحات ألوان المشاهد. كل لوحة متدرجة من سما غامقة لتحت عشان النص الأبيض
 * يبان فوقها، والذهبي ثابت عشان الهوية تفضل متسقة مع باقي التطبيق.
 */
export const TONES: Record<Tone, TonePalette> = {
  night: {
    sky: ["#070E1A", "#0D1B2E", "#14263C"],
    far: "#1B3350",
    mid: "#122238",
    near: "#070F1B",
    glow: "#F2D79B",
    accent: "#D8B45F",
  },
  dawn: {
    sky: ["#231A2E", "#5B3446", "#C07A4E"],
    far: "#6B4A52",
    mid: "#3B2A38",
    near: "#1A131E",
    glow: "#F6C98A",
    accent: "#E8B96A",
  },
  dusk: {
    sky: ["#1A1526", "#3D2B45", "#8A4B52"],
    far: "#5B3B4E",
    mid: "#332338",
    near: "#150F1C",
    glow: "#E7A97A",
    accent: "#D8B45F",
  },
  sand: {
    sky: ["#2A2219", "#6B5233", "#C2A06A"],
    far: "#8C7048",
    mid: "#5C472C",
    near: "#241C13",
    glow: "#F3D9A4",
    accent: "#E0BE72",
  },
  sea: {
    sky: ["#05141B", "#0B2A35", "#14485A"],
    far: "#1C5A6B",
    mid: "#0E3A48",
    near: "#04141B",
    glow: "#BFE6E0",
    accent: "#D8B45F",
  },
  gold: {
    sky: ["#1B1710", "#4A3A1C", "#9C7C34"],
    far: "#7A5E27",
    mid: "#4A3819",
    near: "#1A1409",
    glow: "#F7DFA6",
    accent: "#E6C274",
  },
  stone: {
    sky: ["#151A1B", "#2E3A3A", "#6E7A72"],
    far: "#55625C",
    mid: "#333E3A",
    near: "#12181A",
    glow: "#DDE6DC",
    accent: "#C9A44D",
  },
  ember: {
    sky: ["#1A0F0C", "#4A1F16", "#A34B24"],
    far: "#7A3520",
    mid: "#421D14",
    near: "#180B08",
    glow: "#FFB877",
    accent: "#E8A25A",
  },
  verdant: {
    sky: ["#08160F", "#123024", "#2A6047"],
    far: "#2F6B50",
    mid: "#194534",
    near: "#071510",
    glow: "#D6E8C6",
    accent: "#D8B45F",
  },
};

export function tone(name: Tone): TonePalette {
  return TONES[name] ?? TONES.night;
}
