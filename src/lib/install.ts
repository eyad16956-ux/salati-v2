// تثبيت التطبيق على الشاشة الرئيسية: بنمسك حدث beforeinstallprompt
// وبنعرض زرار التثبيت بس لما المتصفح يقول إنه متاح فعلاً.
type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: PromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function initInstall() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export function subscribeInstall(cb: () => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function installAvailable() {
  return !!deferred;
}

export function alreadyInstalled() {
  if (typeof window === "undefined") return false;
  if (installed) return true;
  return window.matchMedia?.("(display-mode: standalone)")?.matches || (navigator as any).standalone === true;
}

export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferred) return "unavailable";
  const ev = deferred;
  try {
    await ev.prompt();
    const choice = await ev.userChoice;
    deferred = null;
    notify();
    return choice?.outcome === "accepted" ? "accepted" : "dismissed";
  } catch {
    deferred = null;
    notify();
    return "unavailable";
  }
}
