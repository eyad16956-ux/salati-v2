// شارات بتتاخد من الأرقام الحقيقية نفسها، مش من حد بيمنحها.
export interface Badge {
  id: string;
  ar: string;
  en: string;
  tint: string;
  /** القاعدة اللي بتتشرح لأي حد */
  ruleAr: string;
  ruleEn: string;
}

export const BADGES: Badge[] = [
  {
    id: "consistent", ar: "الأكثر مواظبة", en: "Most consistent", tint: "#C6A45A",
    ruleAr: "٧ أيام ورا بعض، الخمس صلوات كاملة كل يوم",
    ruleEn: "7 days in a row with all five prayers logged",
  },
  {
    id: "fajr", ar: "حافظ الفجر", en: "Fajr keeper", tint: "#2E7D5F",
    ruleAr: "الفجر مسجّل في ٦ أيام من آخر ٧",
    ruleEn: "Fajr logged on 6 of the last 7 days",
  },
  {
    id: "dhikr", ar: "أهل الذكر", en: "Dhikr keeper", tint: "#0B513B",
    ruleAr: "١٠٠٠ ذكر في عدّاد الأذكار",
    ruleEn: "1,000 dhikr on the counter",
  },
];

export function badgeOf(id?: string | null): Badge | null {
  if (!id) return null;
  return BADGES.find((b) => b.id === id) ?? null;
}

/** عمود واحد بيشيل أكتر من شارة: "fajr,dhikr" */
export function badgesOf(value?: string | null): Badge[] {
  if (!value) return [];
  return String(value).split(",").map((s) => badgeOf(s.trim())).filter(Boolean) as Badge[];
}
