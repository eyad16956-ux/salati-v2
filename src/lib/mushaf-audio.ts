/**
 * «اسمع المصحف» — الهوك اللي بيشغّل الصوت وبيتابع الآية.
 * الحسابات النقية (صفحة ↔ آية، توقيتات، تخزين الوقفة) في `mushaf-audio-core.ts`.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_RECITERS, TIMINGS_URL, ayahCum, ayahIndexAt, globalOf, pageAyahs, pageOfAyah, pageRange,
  readAudioMark, saveAudioMark, surahUrl,
  type AudioMark, type QuranData, type Reciter, type SurahTiming, type TimingsFile,
} from "./mushaf-audio-core";

export * from "./mushaf-audio-core";

/* ------------------------------------------------------------------ */
/*  الهوك                                                              */
/* ------------------------------------------------------------------ */

export type AudioState = {
  /** فيه جلسة سماع مفتوحة */
  active: boolean;
  playing: boolean;
  buffering: boolean;
  /** القارئ الحالي */
  reciterId: string;
  /** السورة والآية اللي بتتقرا دلوقتي */
  surah: number;
  ayah: number;
  /** الآية العامة */
  g: number;
  /** لسه في البسملة (قبل أول آية) */
  bismillah: boolean;
  /** نصيحة/خطأ يظهر للمستخدم */
  note: string | null;
  /** القارئ مالوش تلاوة للسورة دي */
  missing: number | null;
  /** التوقيتات اتحمّلت خلاص */
  ready: boolean;
};

const IDLE: AudioState = {
  active: false,
  playing: false,
  buffering: false,
  reciterId: "yasser",
  surah: 1,
  ayah: 1,
  g: 1,
  bismillah: false,
  note: null,
  missing: null,
  ready: false,
};

export function useMushafAudio(opts: {
  quran: QuranData | null;
  page: number;
  /** بيتنادى لما الصوت يعدّي لصفحة تانية */
  onPage: (page: number) => void;
}) {
  const { quran, onPage } = opts;
  const [state, setState] = useState<AudioState>(IDLE);
  const [timings, setTimings] = useState<TimingsFile | null>(null);
  const [loadingTimings, setLoadingTimings] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timingsRef = useRef<TimingsFile | null>(null);
  const stateRef = useRef<AudioState>(IDLE);
  stateRef.current = state;
  const quranRef = useRef<QuranData | null>(null);
  quranRef.current = quran;
  const pageRef = useRef(opts.page);
  pageRef.current = opts.page;
  const onPageRef = useRef(onPage);
  onPageRef.current = onPage;
  const loadingRef = useRef(false);
  const seekToRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const cum = useMemo(() => (quran ? ayahCum(quran.surahs) : []), [quran]);

  /* التوقيتات بتتحمّل أول مرة حد يفتح ورقة السماع */
  const loadTimings = useCallback(async (): Promise<TimingsFile | null> => {
    if (timingsRef.current) return timingsRef.current;
    if (loadingRef.current) return null;
    loadingRef.current = true;
    setLoadingTimings(true);
    try {
      const res = await fetch(TIMINGS_URL);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as TimingsFile;
      timingsRef.current = data;
      setTimings(data);
      setState((s) => ({ ...s, ready: true }));
      return data;
    } catch {
      setState((s) => ({ ...s, note: "توقيتات التلاوة مش متحمّلة — اتأكد من النت وجرّب تاني." }));
      return null;
    } finally {
      loadingRef.current = false;
      setLoadingTimings(false);
    }
  }, []);

  useEffect(() => {
    void loadTimings();
  }, [loadTimings]);

  const reciterOf = useCallback((id: string): Reciter => {
    const list = timingsRef.current?.reciters ?? DEFAULT_RECITERS;
    return list.find((r) => r.id === id) ?? list[0];
  }, []);

  const timingFor = useCallback((rec: Reciter, surah: number): SurahTiming | null => {
    const t = timingsRef.current?.t?.[String(rec.read)]?.[String(surah)];
    return t && t.a && t.a.length >= 2 ? t : null;
  }, []);

  const markPosition = useCallback((st: AudioState) => {
    const q = quranRef.current;
    if (!q || !st.active) return;
    saveAudioMark({
      rec: st.reciterId,
      page: pageOfAyah(ayahCum(q.surahs), q.pages, st.g),
      surah: st.surah,
      ayah: st.ayah,
    });
  }, []);

  /* تحديث الآية من وقت الصوت */
  const tick = useCallback(() => {
    const el = audioRef.current;
    const st = stateRef.current;
    const q = quranRef.current;
    if (!el || !q || !st.active) return;
    const rec = reciterOf(st.reciterId);
    const t = timingFor(rec, st.surah);
    if (!t) return;
    if (seekToRef.current != null) return; // لسه بننقل المكان — الوقت مش مضبوط
    const ms = el.currentTime * 1000;
    const i = ayahIndexAt(t, ms);
    const inBismillah = t.b != null && ms < t.a[0] - 120;
    const g = globalOf(ayahCum(q.surahs), st.surah, i + 1);
    const next: AudioState = {
      ...st,
      ayah: i + 1,
      g,
      bismillah: inBismillah,
    };
    if (next.ayah !== st.ayah || next.bismillah !== st.bismillah) {
      setState(next);
      markPosition(next);
      const target = pageOfAyah(ayahCum(q.surahs), q.pages, g);
      if (target !== pageRef.current) onPageRef.current(target);
    }
  }, [markPosition, reciterOf, timingFor]);

  /* تشغيل آية معيّنة (رقم عام) */
  const playGlobal = useCallback(
    async (g: number, reciterId?: string) => {
      const q = quranRef.current;
      if (!q) return;
      const data = timingsRef.current ?? (await loadTimings());
      if (!data) return;
      const recId = reciterId ?? stateRef.current.reciterId;
      const rec = reciterOf(recId);
      const cumNow = ayahCum(q.surahs);
      // السورة اللي فيها الآية (مش بالضرورة سورة بداية الصفحة)
      let s = q.pages[pageOfAyah(cumNow, q.pages, g) - 1].first[0];
      for (let k = 1; k <= q.surahs.length; k++) {
        const start = cumNow[k - 1] + 1;
        const end = cumNow[k - 1] + q.surahs[k - 1].ayahs;
        if (g >= start && g <= end) {
          s = k;
          break;
        }
      }
      const ayah = g - cumNow[s - 1];
      const t = timingFor(rec, s);
      if (!t) {
        setState((prev) => ({
          ...prev,
          active: true,
          reciterId: recId,
          playing: false,
          buffering: false,
          surah: s,
          ayah,
          g,
          bismillah: false,
          missing: s,
          note: null,
        }));
        return;
      }
      const el = audioRef.current;
      if (!el) return;
      const src = surahUrl(rec, s);
      const ayahStart = t.a[(ayah - 1) * 2];
      // لو بنبدأ السورة من أولها وفيه بسملة، بنبدأ من البسملة نفسها
      const startMs = ayah === 1 && t.b != null ? t.b : ayahStart;
      setState((prev) => ({
        ...prev,
        active: true,
        reciterId: recId,
        playing: true,
        buffering: true,
        surah: s,
        ayah,
        g,
        bismillah: t.b != null && startMs <= (t.b ?? 0),
        missing: null,
        note: null,
      }));
      if (!el.src.endsWith(src)) {
        el.src = src;
        seekToRef.current = startMs / 1000;
        el.load();
        // بنستنى الميتاداتا قبل التشغيل، عشان ما نلعبش من أول السورة لحظة
        // (التتبع بيعتمد على الوقت، فقفزة غلط في الأول بتقلب الصفحة غلط)
        await new Promise<void>((res) => {
          const done = () => {
            el.removeEventListener("loadedmetadata", done);
            res();
          };
          el.addEventListener("loadedmetadata", done);
          window.setTimeout(done, 8000);
        });
      } else {
        el.currentTime = Math.max(0, startMs / 1000 - 0.15);
      }
      try {
        await el.play();
        setState((prev) => ({ ...prev, playing: true, buffering: false }));
      } catch {
        setState((prev) => ({
          ...prev,
          playing: false,
          buffering: false,
          note: "المتصفح منع التشغيل — دوس زرار التشغيل تاني.",
        }));
      }
    },
    [loadTimings, reciterOf, timingFor],
  );

  const toggle = useCallback(async () => {
    const el = audioRef.current;
    const st = stateRef.current;
    if (!el || !st.active) return;
    if (st.playing) {
      el.pause();
      setState((p) => ({ ...p, playing: false }));
      markPosition(st);
      return;
    }
    try {
      setState((p) => ({ ...p, buffering: true, note: null }));
      await el.play();
      setState((p) => ({ ...p, playing: true, buffering: false }));
    } catch {
      setState((p) => ({ ...p, buffering: false, note: "الصوت مش راضي يشتغل — جرّب تاني." }));
    }
  }, [markPosition]);

  const stop = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    markPosition(stateRef.current);
    setState((s) => ({ ...IDLE, reciterId: s.reciterId, ready: s.ready }));
  }, [markPosition]);

  const setReciter = useCallback(
    (id: string) => {
      const st = stateRef.current;
      if (!st.active) {
        setState((s) => ({ ...s, reciterId: id }));
        return;
      }
      void playGlobal(st.g, id);
    },
    [playGlobal],
  );

  const stepAyah = useCallback(
    (dir: 1 | -1) => {
      const st = stateRef.current;
      const q = quranRef.current;
      if (!q) return;
      const g = Math.min(
        q.surahs.reduce((a, s) => a + s.ayahs, 0),
        Math.max(1, st.g + dir),
      );
      void playGlobal(g);
    },
    [playGlobal],
  );

  /* أحداث عنصر الصوت */
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onMeta = () => {
      const seek = seekToRef.current;
      seekToRef.current = null;
      if (seek != null) {
        try {
          el.currentTime = Math.max(0, seek - 0.15);
        } catch {
          /* لا شيء */
        }
      }
    };
    const onPlaying = () => setState((s) => ({ ...s, playing: true, buffering: false }));
    const onWaiting = () => setState((s) => ({ ...s, buffering: true }));
    const onPause = () => setState((s) => (s.playing ? { ...s, playing: false } : s));
    const onError = () =>
      setState((s) => ({ ...s, playing: false, buffering: false, note: "الصوت مش متحمّل — اتأكد من النت." }));
    const onEnded = () => {
      const st = stateRef.current;
      const q = quranRef.current;
      if (!q) return;
      const total = q.surahs.reduce((a, s) => a + s.ayahs, 0);
      if (st.g >= total) {
        setState((s) => ({ ...s, playing: false, buffering: false, note: "خلصت المصحف — ربنا يتقبل." }));
        return;
      }
      void playGlobal(st.g + 1);
    };
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("playing", onPlaying);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("stalled", onWaiting);
    el.addEventListener("pause", onPause);
    el.addEventListener("error", onError);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("stalled", onWaiting);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("error", onError);
      el.removeEventListener("ended", onEnded);
    };
  }, [playGlobal]);

  /* متابعة الوقت — rAF أوضح من timeupdate على الموبايل */
  useEffect(() => {
    if (!state.active || !state.playing) return;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      tick();
      rafRef.current = window.setTimeout(loop, 120) as unknown as number;
    };
    loop();
    return () => {
      alive = false;
      if (rafRef.current) window.clearTimeout(rafRef.current);
    };
  }, [state.active, state.playing, tick]);

  /* شاشة القفل: اسم السورة والقارئ */
  useEffect(() => {
    if (!state.active || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const q = quranRef.current;
    const rec = reciterOf(state.reciterId);
    const name = q?.surahs[state.surah - 1]?.name ?? "";
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `سورة ${name}`,
        artist: rec.name,
        album: "صلاتك",
      });
    } catch {
      /* لا شيء */
    }
  }, [state.active, state.surah, state.reciterId, reciterOf]);

  return {
    state,
    loadingTimings,
    audioRef,
    reciters: timings?.reciters ?? DEFAULT_RECITERS,
    loadTimings,
    startFrom: (page: number, reciterId: string) => {
      const q = quranRef.current;
      if (!q) return;
      const [first] = pageRange(q, ayahCum(q.surahs), page);
      void playGlobal(first, reciterId);
    },
    playGlobal,
    /** المستخدم قلّب الصفحة بإيده وهو بيسمع — التلاوة تتبعه */
    followPage: (page: number) => {
      const st = stateRef.current;
      const q = quranRef.current;
      if (!st.active || !q) return;
      const [first] = pageRange(q, ayahCum(q.surahs), page);
      const wasPlaying = st.playing;
      void playGlobal(first).then(() => {
        if (!wasPlaying) {
          const el = audioRef.current;
          if (el) el.pause();
        }
      });
    },
    toggle,
    stop,
    setReciter,
    next: () => stepAyah(1),
    prev: () => stepAyah(-1),
    pageAyahs: (page: number) => (quran ? pageAyahs(quran, cum, page) : []),
  };
}
