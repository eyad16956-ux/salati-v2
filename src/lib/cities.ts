// محافظات مصر بإحداثياتها — بديل لما المستخدم يرفض إذن الموقع
export interface City {
  id: string;
  ar: string;
  en: string;
  lat: number;
  lon: number;
}

export const EGYPT_CITIES: City[] = [
  { id: "cairo", ar: "القاهرة", en: "Cairo", lat: 30.0444, lon: 31.2357 },
  { id: "giza", ar: "الجيزة", en: "Giza", lat: 30.0131, lon: 31.2089 },
  { id: "alexandria", ar: "الإسكندرية", en: "Alexandria", lat: 31.2001, lon: 29.9187 },
  { id: "qalyubia", ar: "القليوبية", en: "Qalyubia", lat: 30.4596, lon: 31.1837 },
  { id: "port-said", ar: "بورسعيد", en: "Port Said", lat: 31.2653, lon: 32.3019 },
  { id: "suez", ar: "السويس", en: "Suez", lat: 29.9668, lon: 32.5498 },
  { id: "ismailia", ar: "الإسماعيلية", en: "Ismailia", lat: 30.5965, lon: 32.2715 },
  { id: "damietta", ar: "دمياط", en: "Damietta", lat: 31.4165, lon: 31.8133 },
  { id: "dakahlia", ar: "الدقهلية", en: "Dakahlia", lat: 31.0409, lon: 31.3785 },
  { id: "sharqia", ar: "الشرقية", en: "Sharqia", lat: 30.7327, lon: 31.7195 },
  { id: "gharbia", ar: "الغربية", en: "Gharbia", lat: 30.8754, lon: 31.0335 },
  { id: "monufia", ar: "المنوفية", en: "Monufia", lat: 30.5972, lon: 30.9876 },
  { id: "beheira", ar: "البحيرة", en: "Beheira", lat: 30.8481, lon: 30.3436 },
  { id: "kafr-elsheikh", ar: "كفر الشيخ", en: "Kafr El Sheikh", lat: 31.1107, lon: 30.9388 },
  { id: "fayoum", ar: "الفيوم", en: "Fayoum", lat: 29.3084, lon: 30.8428 },
  { id: "beni-suef", ar: "بني سويف", en: "Beni Suef", lat: 29.0661, lon: 31.0994 },
  { id: "minya", ar: "المنيا", en: "Minya", lat: 28.1099, lon: 30.7503 },
  { id: "asyut", ar: "أسيوط", en: "Asyut", lat: 27.1783, lon: 31.1859 },
  { id: "sohag", ar: "سوهاج", en: "Sohag", lat: 26.5591, lon: 31.6957 },
  { id: "qena", ar: "قنا", en: "Qena", lat: 26.1551, lon: 32.7160 },
  { id: "luxor", ar: "الأقصر", en: "Luxor", lat: 25.6872, lon: 32.6396 },
  { id: "aswan", ar: "أسوان", en: "Aswan", lat: 24.0889, lon: 32.8998 },
  { id: "red-sea", ar: "البحر الأحمر", en: "Red Sea", lat: 26.1570, lon: 34.0467 },
  { id: "new-valley", ar: "الوادي الجديد", en: "New Valley", lat: 25.4390, lon: 30.5586 },
  { id: "matrouh", ar: "مطروح", en: "Matrouh", lat: 31.3543, lon: 27.2373 },
  { id: "north-sinai", ar: "شمال سيناء", en: "North Sinai", lat: 31.1300, lon: 33.7984 },
  { id: "south-sinai", ar: "جنوب سيناء", en: "South Sinai", lat: 28.4920, lon: 33.9530 },
];
