// تشغيل الأذان: عنصر صوت واحد بنفتحه بأول لمسة وبعدها بنعيد استخدامه.
// السبب: iOS وChrome بيرفضوا play() من غير لمسة، ولو عملنا عنصر جديد كل مرة
// اللمسة الأولى مش بتنفع العنصر الجديد.
import { assetUrl } from "./api";

export const ATHAN_AUDIO_SRC = assetUrl("athan.mp3");
export const ATHAN_STATE_EVENT = "salah:athan-state";

let element: HTMLAudioElement | null = null;
let unlocked = false;
let token = 0;

function emit(isPlaying: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ATHAN_STATE_EVENT, { detail: { isPlaying } }));
}

export function athanAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!element) {
    const audio = new Audio(ATHAN_AUDIO_SRC);
    audio.preload = "auto";
    audio.setAttribute("playsinline", "");
    (audio as any).playsInline = true;
    element = audio;
  }
  return element;
}

export function isAthanUnlocked() {
  return unlocked;
}

/**
 * بيتنادى على أول لمسة/ضغطة زرار: بيفتح العنصر نفسه بصوت مقفول،
 * فبعد كده أي play() على نفس العنصر مسموح.
 */
export async function unlockAthan(): Promise<boolean> {
  const audio = athanAudio();
  if (!audio) return false;
  if (unlocked) return true;
  try {
    audio.muted = true;
    audio.currentTime = 0;
    await audio.play();
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
    unlocked = true;
    return true;
  } catch {
    audio.muted = false;
    return false;
  }
}

/** بيشغّل الأذان. بيرجّع false لو المتصفح رفض التشغيل. */
export async function playAthan(): Promise<boolean> {
  const audio = athanAudio();
  if (!audio) return false;
  stopAthan();
  const myToken = token + 1;
  token = myToken;
  audio.onended = () => { if (token === myToken) emit(false); };
  audio.onerror = () => { if (token === myToken) emit(false); };
  try {
    audio.muted = false;
    audio.volume = 1;
    audio.currentTime = 0;
    await audio.play();
    if (token === myToken) {
      unlocked = true;
      emit(true);
      return true;
    }
    return false;
  } catch {
    if (token === myToken) emit(false);
    return false;
  }
}

export function stopAthan() {
  token += 1;
  const audio = element;
  if (audio) {
    try { audio.pause(); audio.currentTime = 0; } catch {}
    audio.onended = null;
    audio.onerror = null;
  }
  emit(false);
}
