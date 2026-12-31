/**
 * يبني ملف توقيتات الآيات اللي التطبيق بيستخدمه في «اسمع المصحف».
 *
 * المصدر: https://www.mp3quran.net/api/v3/ayat_timing — بيرجّع لكل سورة قائمة
 * فيها رقم الآية ووقت بدايتها ونهايتها (بالمللي ثانية) جوه ملف صوت السورة.
 * بناخد snapshot وقت البناء وبنحطه في public/quran-timings.json عشان التطبيق
 * ما يعتمدش على الـAPI وقت التشغيل (ولا على CORS بتاعها).
 *
 * الصوت نفسه بيتقرا من CDN بتاع mp3quran (cdn.mp3quran.net) — الرابط جوه الملف.
 *
 * التشغيل: node scripts/build-quran-timings.mjs
 */
import { writeFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "public", "quran-timings.json");
const PAGES = join(HERE, "..", "public", "quran-pages.json");

const API = "https://www.mp3quran.net/api/v3/ayat_timing";

/** القرّاء اللي التطبيق بيعرضهم. read = معرّف القارئ عند mp3quran. */
const RECITERS = [
  {
    id: "yasser",
    name: "ياسر الدوسري",
    read: 92,
    base: "https://cdn.mp3quran.net/audio/yasser-dosari/r1/",
  },
  {
    id: "sobhi",
    name: "إسلام صبحي",
    read: 253,
    base: "https://cdn.mp3quran.net/audio/islam-sobhi/r1/",
  },
];

/** عدد آيات كل سورة — من quran-pages.json نفسه عشان ما يتكررش الرقم غلط. */
const AYAHS = JSON.parse(await readFile(PAGES, "utf8")).surahs.map((s) => s.ayahs);

async function fetchTiming(read, surah) {
  const url = `${API}?surah=${surah}&read=${read}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": "salati-build/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) return data;
      throw new Error("not a list");
    } catch (err) {
      if (attempt === 2) throw err;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
}

async function main() {
  const out = {
    source: API,
    generated: new Date().toISOString().slice(0, 10),
    reciters: [],
    t: {},
  };

  for (const rec of RECITERS) {
    const bySurah = {};
    const missing = [];
    for (let s = 1; s <= 114; s++) {
      const rows = await fetchTiming(rec.read, s);
      const expected = AYAHS[s - 1];
      // بعض التسجيلات بتحط البسملة كمدخل رقم ٠ — بنستخدم رقم الآية نفسه مش الترتيب.
      const starts = new Array(expected);
      let bismillah = null;
      for (const row of rows) {
        const n = Number(row.ayah);
        const start = Math.round(Number(row.start_time));
        const end = Math.round(Number(row.end_time));
        if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
        if (n === 0) {
          bismillah = start;
          continue;
        }
        if (n >= 1 && n <= expected) starts[n - 1] = [start, end];
      }
      let complete = true;
      for (let i = 0; i < expected; i++) if (!starts[i]) complete = false;
      if (!complete) {
        missing.push(s);
        continue;
      }
      // البسملة: إما مدخل صريح، أو الوقت اللي قبل أول آية في سورة ليها بسملة.
      const first = starts[0][0];
      const b = bismillah != null ? Math.min(bismillah, first) : s !== 1 && s !== 9 && first > 400 ? 0 : null;
      const flat = [];
      for (const [st, en] of starts) flat.push(st, en);
      bySurah[s] = b === null ? { a: flat } : { b, a: flat };
      if (process.stdout.write(`\r${rec.id} ${s}/114   `)) {
        /* تقدّم */
      }
    }
    process.stdout.write("\n");
    out.t[rec.read] = bySurah;
    out.reciters.push({ ...rec, missing });
    console.log(`${rec.id}: ${Object.keys(bySurah).length}/114 سورة، ناقص: ${missing.join(", ") || "مفيش"}`);
  }

  await writeFile(OUT, JSON.stringify(out), "utf8");
  const size = (await import("node:fs")).statSync(OUT).size;
  console.log(`كتبت ${OUT} — ${(size / 1024).toFixed(0)} KB`);
}

await main();
