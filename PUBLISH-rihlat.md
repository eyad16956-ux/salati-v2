# رحلات — نشر قسم الرحلات (SW v25)

## الملفات

- `src/lib/rihlat/` — أنواع البيانات (schema.ts)، سجل الرحلات (index.ts)، بيانات الرحلة (journeys/)، التقدم (progress.ts)، الرسومات البديلة (art.ts).
- `src/components/rihlat/` — SceneArt (الرسم بالكود)، ArtImage (صورة + fallback)، SceneView، JourneyCover.
- `src/routes/rihlat.tsx` — صفحة الرحلات. `src/routes/rihlat_.$journeyId.tsx` — القارئ.
- `src/routes/index.tsx` — إصلاح بوصلة القبلة (v23) + سطر واحد في القائمة الجانبية: «رحلات».
- `src/styles.css` — أنماط `.rh-*` في آخر الملف.
- `public/images/rihlat/` — الصور (WebP 1080 + 720 + JPG احتياطي).
- `src/assets/fonts/noto-sans-arabic-*.woff2` — خط رحلات (Noto Sans Arabic متغيّر، عربي + لاتيني) مستضاف جوه المشروع.
- `public/sw.js` — `VERSION = "v25"`.

## خطوات النشر
```bash
unzip -o rihlat-v25.zip -d .
PAGES_BASE=/salati-v2/ npm run build:pages
cp dist/client/_shell.html dist/client/index.html
cp dist/client/_shell.html dist/client/404.html
```

## جدول الصور (كلها موجودة دلوقتي)

| الملف | المقاس | المشهد | الوصف |
| --- | --- | --- | --- |
| `j1-cover.jpg` | 1200×1600 (3:4) | غلاف | مضيق جبل طارق من البحر وقت الفجر، سفن شراعية بعيدة، جبل عالٍ وضباب، وفراغ في أعلى الصورة للعنوان. |
| `j1-s01.jpg` | 1080×1440 (3:4) | j1-c1-s2 | الشاطئ بالليل، سفن راسية، نار بعيدة على الشط، موج هادئ. |
| `j1-s02.jpg` | 1080×1440 (3:4) | j1-c1-s3 | قمة جبل طارق، البحر وراء والصخور قدام، نور صبح. |
| `j1-s03.jpg` | 1080×1440 (3:4) | j1-c2-s2 | سهل وادي لكة، غبار معركة، رماح وتروس ملقاة على الأرض، من غير أي شخص. |
| `j1-s04.jpg` | 1080×1440 (3:4) | j1-c3-s2 | أبواب طليطلة القديمة وقت الغروب، حجر وضباب. |
| `j1-s05.jpg` | 1080×1440 (3:4) | j1-c4-s2 | قنطرة قرطبة وأقواسها على النهر، نور دافئ. |
| `j1-s06.jpg` | 1080×1440 (3:4) | j1-c5-s2 | مخطوطة قديمة على طاولة خشب، شمعة، قلم ريشة، خريطة باهتة. |

## الخط

قسم رحلات بس بيستخدم "Rihlat Sans" (Noto Sans Arabic variable, woff2 مستضاف في `src/assets/fonts`).
خطوط باقي التطبيق (Tajawal / Amiri) ما اتلمستش.
