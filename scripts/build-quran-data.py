#!/usr/bin/env python3
"""يبني public/quran.json من نص المصحف العثماني (Tanzil، عن طريق api.alquran.cloud).

- ١١٤ سورة، ٦٢٣٦ آية، ٦٠٤ صفحة بترقيم المصحف المدني.
- البسملة في أول كل سورة (ما عدا الفاتحة والتوبة) تُفصل عن الآية الأولى وتُعرض
  كسطر مستقل، زي ما هي مطبوعة في المصحف. النص نفسه ما بيتغيّرش ولا حرف.
- السكربت بيتحقق من الأعداد وبيوقف لو رقم مش مطابق.
"""
import json, re, sys, urllib.request, os

SRC = "https://api.alquran.cloud/v1/quran/quran-uthmani"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "quran.json")

MARKS = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06E1\u0640]")

def norm(s):
    """حروف فقط: نشيل الحركات والتطويل، ونوحّد الألف/الهمزات/الياء.""" 
    s = MARKS.sub("", s)
    for a, b in (("\u0671", "ا"), ("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه")):
        s = s.replace(a, b)
    return s

BISM = "بسم الله الرحمن الرحيم"

COMBINING = "\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u06e1"
COMBINING_RE = re.compile("[" + COMBINING + "]")

def split_bismillah(text):
    """يرجّع (البسملة كما هي مكتوبة، بقية الآية) لو النص بيبدأ بالبسملة.

    الحركات الملتصقة بآخر حرف في البسملة بتروح معاها، وأي حركة في أول
    بقية الآية بتتشال عشان الآية تبدأ بحرف سليم.
    """
    target = norm(BISM)
    acc = ""
    for i, ch in enumerate(text):
        n = norm(ch)
        if len(n) == 1:
            acc += n
        if acc == target:
            j = i + 1
            while j < len(text) and COMBINING_RE.match(text[j]):
                j += 1
            rest = text[j:].lstrip()
            while rest and COMBINING_RE.match(rest[0]):
                rest = rest[1:].lstrip()
            return text[:j], rest
        if not target.startswith(acc):
            return None, text
    return None, text

def plain_name(s):
    s = s.replace("سُورَةُ ", "").replace("سورة ", "")
    s = s.replace("\u0627\u0653", "آ")   # ألف + مدّة = آ
    s = MARKS.sub("", s).replace("\u0671", "ا").strip()
    return s

def main():
    raw = urllib.request.urlopen(SRC, timeout=60).read()
    data = json.loads(raw)["data"]["surahs"]
    assert len(data) == 114, f"عدد السور {len(data)}"

    surahs, pages, bism_text = [], {}, None
    for s in data:
        n = s["number"]
        name = plain_name(s["name"].replace("\ufeff", ""))
        ayahs = [(a["numberInSurah"], a["text"].replace("\ufeff", "").strip(), a["page"], a["juz"]) for a in s["ayahs"]]
        if n not in (1, 9):
            bism, rest = split_bismillah(ayahs[0][1])
            assert bism and rest, f"البسملة مش متعرّفة في سورة {n}"
            if bism_text is None:
                bism_text = bism
            ayahs[0] = (ayahs[0][0], rest, ayahs[0][2], ayahs[0][3])
        surahs.append({"n": n, "name": name, "ayahs": len(ayahs), "page": ayahs[0][2],
                       "type": "مكية" if s["revelationType"] == "Meccan" else "مدنية"})
        for num, text, page, juz in ayahs:
            pages.setdefault(page, []).append([n, num, text, juz])

    assert len(pages) == 604, f"عدد الصفحات {len(pages)}"
    assert min(pages) == 1 and max(pages) == 604, "ترقيم الصفحات مش ١..٦٠٤"
    total = sum(len(v) for v in pages.values())
    assert total == 6236, f"عدد الآيات {total}"

    out = {"bismillah": bism_text, "surahs": surahs,
           "pages": [{"n": p, "juz": pages[p][0][3], "a": [[s, a, t] for s, a, t, _ in pages[p]]}
                     for p in range(1, 605)]}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"surahs=114 ayahs={total} pages=604 bytes={os.path.getsize(OUT)}")
    print("bismillah:", bism_text)

if __name__ == "__main__":
    main()
