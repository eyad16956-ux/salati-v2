/** عناصر الرسم المرسوم بالكود (البديل المؤقت لصور إياد). */
export type Motif =
  | "dunes" | "sea" | "strait" | "mountain" | "walls" | "gate" | "city"
  | "palms" | "ship" | "horseshoe" | "courtyard" | "manuscript"
  | "banners" | "spears" | "lantern" | "stars";

/** لوحة ألوان المشهد — بتتغير حسب المكان والحالة. */
export type Tone = "night" | "dawn" | "dusk" | "sand" | "sea" | "gold" | "stone" | "ember" | "verdant";

/** وصف الرسم المرسوم بالكود: سما + طبقات (بعيد/متوسط/قريب) + مصدر ضوء. */
export interface ArtSpec {
  tone: Tone;
  far?: Motif;
  mid?: Motif;
  near?: Motif;
  light?: "moon" | "sun" | "none";
  rays?: boolean;
  /** بذرة ثابتة — نفس المشهد بيرسم نفسه كل مرة */
  seed?: string;
}
