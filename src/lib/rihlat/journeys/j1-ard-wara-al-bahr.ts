import type { JourneyData } from "../schema";

/**
 * «أرض وراء البحر» — فتح الأندلس وطارق بن زياد. نسخة v1 (مسودة للمراجعة).
 *
 * الملف ده بيانات بس: نص، مشاهد، فصول، مصادر. أي رحلة تانية = ملف بنفس الشكل.
 * الرسومات البديلة (لحد ما صور إياد تيجي) في src/lib/rihlat/art.ts.
 */
export const ardWaraAlBahr: JourneyData = {
  "id": "j1",
  "slug": "ard-wara-al-bahr",
  "category": "history",
  "title": "أرض وراء البحر",
  "subtitle": "فتح الأندلس وطارق بن زياد",
  "period": "٩٢–٩٧ هـ / ٧١١–٧١٦ م",
  "summary": "في سنة ٩٢ هـ عبر طارق بن زياد المضيق بجيشٍ معظمه من البربر، فسقطت مملكة القوط في معركة واحدة. رحلة في خمسة فصول وست صور: العبور، والمعركة، والعاصمة، والوالي، وما بقي.",
  "readingMinutes": 14,
  "cover": {
    "image": "/images/rihlat/j1-cover.jpg",
    "size": "1200x1600",
    "imageDescription": "مضيق جبل طارق من البحر وقت الفجر، سفن شراعية بعيدة، جبل عالٍ وضباب، وفراغ في أعلى الصورة للعنوان.",
    "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. The Strait of Gibraltar at dawn seen from the water: two towering rock mountains facing each other across a dark narrow sea, the nearer one wrapped in low fog, distant lateen-rigged sailing ships small and silhouetted, warm orange light breaking behind the eastern ridge, gulls in the middle distance, deep open sky at the top left left empty for a title."
  },
  "disclaimer": "الروايات التي تُنسب إلى طارق بن زياد من خطبةٍ وحرق سفن ليست في المصادر الأولى، وقد ذُكرت في القصة على هذا الأساس.",
  "sources": [
    {
      "id": "ibn-abd-al-hakam",
      "author": "ابن عبد الحكم",
      "died": "٢٥٧ هـ",
      "title": "فتوح مصر والمغرب",
      "note": "أقدم رواية مفصّلة عن الفتح: يُليان والسفن، العبور ليلًا، وادي لكة، قرطبة، طليطلة، المائدة، وغضب موسى وحبسه لطارق."
    },
    {
      "id": "al-tabari",
      "author": "الطبري",
      "died": "٣١٠ هـ",
      "title": "تاريخ الرسل والملوك",
      "note": "غضب موسى على طارق سنة ٩٣ هـ وعزله عن الأندلس ومسيره إليه."
    },
    {
      "id": "al-baladhuri",
      "author": "البلاذري",
      "died": "٢٧٩ هـ",
      "title": "فتوح البلدان",
      "note": "كتاب موسى إلى طارق وعتابه، ودخول موسى بالمائدة على الخليفة."
    },
    {
      "id": "al-yaqubi",
      "author": "اليعقوبي",
      "died": "٢٩٢ هـ",
      "title": "التاريخ",
      "note": "لقاء موسى وطارق وترضية طارق لمولاه، والمائدة في طليطلة."
    },
    {
      "id": "akhbar-majmua",
      "author": "مجهول المؤلف",
      "died": "القرن الرابع الهجري",
      "title": "أخبار مجموعة في فتح الأندلس",
      "note": "مشهد نزول طارق عن فرسه لموسى ووضع موسى السوط على رأسه. (التاريخ على الأرجح)."
    },
    {
      "id": "ibn-idhari",
      "author": "ابن عذاري المراكشي",
      "died": "بعد ٧١٢ هـ",
      "title": "البيان المغرب في أخبار الأندلس والمغرب",
      "note": "اجتماع موسى وطارق على طليطلة، وأخبار الولاة."
    },
    {
      "id": "ibn-khallikan",
      "author": "ابن خلكان",
      "died": "٦٨١ هـ",
      "title": "وفيات الأعيان",
      "note": "أقدم نصّ معروف للخطبة المنسوبة إلى طارق."
    },
    {
      "id": "al-idrisi",
      "author": "الشريف الإدريسي",
      "died": "القرن السادس الهجري",
      "title": "نزهة المشتاق في اختراق الآفاق",
      "note": "من أوائل من ذكر حرق السفن."
    },
    {
      "id": "ibn-al-kardabus",
      "author": "ابن الكردبوس",
      "died": "القرن السادس الهجري",
      "title": "الاكتفاء في أخبار الخلفاء",
      "note": "ذكر حرق السفن باختصار."
    },
    {
      "id": "al-himyari",
      "author": "الحميري",
      "died": "٧٢٧ هـ",
      "title": "الروض المعطار في خبر الأقطار",
      "note": "رواية حرق السفن. (سنة الوفاة على الأرجح)."
    },
    {
      "id": "al-maqqari",
      "author": "المقري التلمساني",
      "died": "١٠٤١ هـ",
      "title": "نفح الطيب من غصن الأندلس الرطيب",
      "note": "الخطبة المشهورة بنصّها، وروايات أصل المائدة، وجمهرة الأخبار المتأخرة."
    },
    {
      "id": "ibn-khaldun",
      "author": "ابن خلدون",
      "died": "٨٠٨ هـ",
      "title": "العبر",
      "note": "للإطار العام فقط؛ لم يُبنَ عليه تفصيل بعينه في المشاهد."
    },
    {
      "id": "chronicle-754",
      "author": "مؤلف لاتيني مجهول",
      "died": "حوالي ٧٥٤ م",
      "title": "الكرونيكون الموزارابي (Chronicle of 754)",
      "note": "مصدر لاتيني قريب من الحدث، يذكر أن كثيرًا من القوط جاءوا وهم ينوون الخيانة."
    },
    {
      "id": "shawara-2022",
      "author": "فتحي يوسف الشاورة",
      "died": "٢٠٢٢ م",
      "title": "خطبة طارق بن زياد وحرق السفن في المصادر التاريخية بين الحقيقة والأسطورة",
      "note": "دراسة تحليلية محكّمة، DOI 10.21608/dram.2022.218124: تعرض نصوص الخطبة وحرق السفن عند المتأخرين، وترجّح أنهما روايتان أسطوريتان."
    },
    {
      "id": "faroq",
      "author": "عمر فروخ",
      "died": "١٩٨٧ م",
      "title": "تاريخ الأدب العربي",
      "note": "ينبّه إلى أن الخطبة لم ترد في مصدر معروف قبل نفح الطيب."
    },
    {
      "id": "collins",
      "author": "Roger Collins",
      "died": "١٩٨٩ م",
      "title": "The Arab Conquest of Spain 710–797",
      "note": "قراءة نقدية للمصادر وتقديرات حديثة لأعداد الجيوش."
    },
    {
      "id": "islamqa-296812",
      "author": "الإسلام سؤال وجواب",
      "died": "٢٠١٨ م",
      "title": "هل توجد أحاديث صحيحة في فضل الأندلس؟",
      "note": "لا تُعرف أحاديث صحيحة في فضل الأندلس؛ ولذلك لم يُدرج أي حديث في نص القصة."
    }
  ],
  "chapters": [
    {
      "id": "j1-c1",
      "order": 1,
      "title": "المضيق",
      "subtitle": "من سبتة إلى الصخرة — ٩١–٩٢ هـ",
      "summary": "آخر نقطة في بلاد المسلمين، ورجلٌ يقف على طرف الماء، وسفنٌ تعبر ليلًا إلى ضفةٍ لم يدخلها مسلم.",
      "sourceIds": [
        "ibn-abd-al-hakam",
        "al-tabari",
        "al-idrisi",
        "ibn-al-kardabus",
        "al-himyari",
        "ibn-khallikan",
        "al-maqqari",
        "shawara-2022"
      ],
      "scenes": [
        {
          "id": "j1-c1-s1",
          "order": 1,
          "title": "المضيق",
          "text": "في سنة إحدى وتسعين للهجرة ينتهي الطريق عند سبتة، وأمامها ماءٌ ينفتح على بحر. وعلى الضفة الأخرى أرضٌ لم يدخلها مسلم بعد.",
          "image": null,
          "imageDescription": "",
          "imagePrompt": null,
          "layout": "chapter-title"
        },
        {
          "id": "j1-c1-s2",
          "order": 2,
          "title": "الليل على الشط",
          "text": "عبر طارق بسبعة آلاف رجل، أكثرهم من البربر، على سفن يُليان، ليلةً بعد ليلة. كان الجند يُخفون المراكب نهارًا على الشاطئ، وترجع السفن لتأتي بالبقية. وفي الخامس من رجب سنة اثنتين وتسعين وطئ الجيش الصخرة التي ستُعرف باسمه.",
          "image": "/images/rihlat/j1-s01.jpg",
          "imageDescription": "الشاطئ بالليل، سفن راسية، نار بعيدة على الشط، موج هادئ.",
          "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. A dark shoreline at night seen from the water: several wooden sailing ships anchored close to a shallow beach, ropes and gangplanks trailing into the surf, a single distant campfire glowing on the sand, calm black water reflecting faint stars, low mist, cold blue palette with one warm accent.",
          "layout": "full-bleed",
          "size": "1080x1920"
        },
        {
          "id": "j1-c1-s3",
          "order": 3,
          "title": "الجبل",
          "text": "من قمّة الجبل الذي حمل اسمه، يُرى الماء الذي عبروه خطًّا ضيقًا، ويُرى على الضفة الأخرى جبلٌ آخر. وأما الحكاية المشهورة عن إحراق السفن فلا ترد عند أقدم من كتب عن الفتح، مثل ابن عبد الحكم والطبري، وأول من ذكرها الإدريسي والحميري وابن الكردبوس بعد الحدث بقرون.",
          "image": "/images/rihlat/j1-s02.jpg",
          "imageDescription": "قمة جبل طارق، البحر وراء والصخور قدام، نور صبح.",
          "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. The summit of a great rock mountain at sunrise: jagged pale limestone in the foreground, a thin path of dry grass, the sea far below with a second mountain on the horizon across the strait, morning haze, gold and cool blue sky.",
          "layout": "text-over-image",
          "size": "1080x1920",
          "sourceNote": "حرق السفن رواية متأخرة (الإدريسي والحميري وابن الكردبوس، ق٦–٧ هـ) وليست عند ابن عبد الحكم ولا الطبري."
        }
      ]
    },
    {
      "id": "j1-c2",
      "order": 2,
      "title": "وادي لكة",
      "subtitle": "٢٨ رمضان ٩٢ هـ / ١٩ يوليو ٧١١ م",
      "summary": "ملك القوط يعود من الشمال بجيشه، وجناحان ينقلبان في اليوم الرابع، ومملكة تنتهي في سهلٍ واحد.",
      "sourceIds": [
        "ibn-abd-al-hakam",
        "al-tabari",
        "chronicle-754",
        "collins"
      ],
      "scenes": [
        {
          "id": "j1-c2-s1",
          "order": 1,
          "title": "وادي لكة",
          "text": "كان لذريق في الشمال يقمع حركةً في جبال البشكنس حين وصلته الأخبار، فعاد جنوبًا بجيشٍ جمع فيه أشراف القوط ونبلاءهم.",
          "image": null,
          "imageDescription": "",
          "imagePrompt": null,
          "layout": "chapter-title"
        },
        {
          "id": "j1-c2-s2",
          "order": 2,
          "title": "السهل بعد الغبار",
          "text": "التقى الجيشان في الثامن والعشرين من رمضان سنة اثنتين وتسعين على ضفاف وادي لكة، ودام القتال أيامًا. اختفى لذريق في المعركة ولم يُعرف له جسدٌ ولا قبر. وبعد أن سكن الغبار بقي السهل كما هو: رماح مكسورة وتروس ملقاة، وأمام المسلمين طريق مفتوح إلى قلب البلاد.",
          "image": "/images/rihlat/j1-s03.jpg",
          "imageDescription": "سهل وادي لكة، غبار معركة، رماح وتروس ملقاة على الأرض، من غير أي شخص.",
          "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. A wide river plain after a battle at dusk: churned earth, broken spears standing at angles, abandoned round shields and helmets half sunk in mud, torn cloth caught on a bush, dust hanging in low orange light, deep long shadows.",
          "layout": "full-bleed",
          "size": "1080x1920"
        }
      ]
    },
    {
      "id": "j1-c3",
      "order": 3,
      "title": "طليطلة",
      "subtitle": "باب الأندلس — ٩٢ هـ",
      "summary": "المفارز تنطلق، وطارق يدخل عاصمة القوط فيجد فيها ما لم يتوقعه.",
      "sourceIds": [
        "ibn-abd-al-hakam",
        "al-yaqubi",
        "al-tabari"
      ],
      "scenes": [
        {
          "id": "j1-c3-s1",
          "order": 1,
          "title": "طليطلة",
          "text": "من ميدان المعركة تفرّق الجيش إلى مفارز: مفرزة نحو قرطبة، وطارق نفسه يأخذ الطريق الأطول نحو العاصمة.",
          "image": null,
          "imageDescription": "",
          "imagePrompt": null,
          "layout": "chapter-title"
        },
        {
          "id": "j1-c3-s2",
          "order": 2,
          "title": "أبواب طليطلة",
          "text": "دخل طارق طليطلة، عاصمة القوط، وقت المغرب، ولم تكن المدينة قد استعدّت لقتال. ويذكر ابن عبد الحكم أن همّه كان مائدةً تُنسب إلى سليمان بن داود كانت تُحفظ في كنيسة المدينة، فقلع إحدى أرجلها وأبقى الأصلية عنده. ولم يكن يعلم أنها ستكون بعد سنوات حجّةً في يده أمام الخليفة.",
          "image": "/images/rihlat/j1-s04.jpg",
          "imageDescription": "أبواب طليطلة القديمة وقت الغروب، حجر وضباب.",
          "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. An ancient Visigothic city gate at sunset: a heavy stone arch and weathered walls, iron-studded wooden doors half open, mist on the cobbles, cypress trees beyond, warm amber light raking the stone.",
          "layout": "full-bleed",
          "size": "1080x1920",
          "sourceNote": "خبر المائدة عند ابن عبد الحكم واليعقوبي."
        }
      ]
    },
    {
      "id": "j1-c4",
      "order": 4,
      "title": "موسى بن نصير",
      "subtitle": "الوالي يعبر — ٩٣ هـ",
      "summary": "والي إفريقية يعبر بنفسه بطريقٍ آخر، ويفتح مدنًا لا معارك، ثم يلتقي مولاه في طليطلة.",
      "sourceIds": [
        "ibn-abd-al-hakam",
        "al-tabari",
        "al-baladhuri",
        "al-yaqubi",
        "akhbar-majmua"
      ],
      "scenes": [
        {
          "id": "j1-c4-s1",
          "order": 1,
          "title": "موسى بن نصير",
          "text": "في سنة ثلاث وتسعين للهجرة يعبر والي إفريقية بنفسه، ولا يعبر على طريق مولاه.",
          "image": null,
          "imageDescription": "",
          "imagePrompt": null,
          "layout": "chapter-title"
        },
        {
          "id": "j1-c4-s2",
          "order": 2,
          "title": "المدن",
          "text": "في سنة ثلاث وتسعين عبر موسى بن نصير بجيشٍ أكبر، ففتح شذونة وقرمونة وإشبيلية وباجة وحاصر ماردة حتى فتحها. لم يكن الفتح معركة واحدة بل مدنًا تُفتح وحامياتٍ تُقيم وعقودَ أمانٍ تُكتب، وكانت قرطبة قد أُخذت قبل سنة وبقي جسرها على النهر كما كان. وفي طليطلة التقى الرجلان: نزل طارق عن فرسه احترامًا لموسى، ووضع موسى سوطه على رأسه ووبّخه لأنه تجاوز أمره، كما تقول «أخبار مجموعة».",
          "image": "/images/rihlat/j1-s05.jpg",
          "imageDescription": "قنطرة قرطبة وأقواسها على النهر، نور دافئ.",
          "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. A long Roman stone bridge with many arches crossing a wide slow river at golden hour: warm light on the stone, long reflections in the water, an old mill wheel at one end, distant rooftops and palm trees, soft golden haze.",
          "layout": "image-plus-text",
          "size": "1080x1920",
          "sourceNote": "ثلاث روايات للقاء: أخبار مجموعة (السوط)، وابن عبد الحكم (الحبس)، والبلاذري (عتاب في كتاب ثم صلح)."
        }
      ]
    },
    {
      "id": "j1-c5",
      "order": 5,
      "title": "أرض وراء البحر",
      "subtitle": "ما بقي بعد الرجلين — ٩٥ هـ وما بعدها",
      "summary": "الأرض صار لها اسم، والرجلان إلى دمشق، وأحدهما يُعزل ويُغرم، والآخر يختفي من كتب المؤرخين.",
      "sourceIds": [
        "ibn-abd-al-hakam",
        "al-baladhuri",
        "al-tabari",
        "ibn-idhari",
        "al-maqqari"
      ],
      "scenes": [
        {
          "id": "j1-c5-s1",
          "order": 1,
          "title": "أرض وراء البحر",
          "text": "بعد ثلاث سنوات من العبور الأول لم تبقَ مملكة القوط، وبقي سؤال واحد: ماذا جرى للرجلين؟",
          "image": null,
          "imageDescription": "",
          "imagePrompt": null,
          "layout": "chapter-title"
        },
        {
          "id": "j1-c5-s2",
          "order": 2,
          "title": "الورق",
          "text": "كل ما نعرفه عن هذه السنوات جاء من كتبٍ كُتبت بعدها بقرن أو أكثر: أقدمها ابن عبد الحكم، ثم البلاذري والطبري واليعقوبي، ثم ابن عذاري. وأما الخطبة المنسوبة إلى طارق فأول نصٍّ معروف لها عند ابن خلكان ثم في نفح الطيب للمقري في القرن الحادي عشر الهجري. ومن هنا تبدأ مسؤولية القارئ: أن يفرّق بين ما نقله الأقدمون وما أضافه المتأخرون.",
          "image": "/images/rihlat/j1-s06.jpg",
          "imageDescription": "مخطوطة قديمة على طاولة خشب، شمعة، قلم ريشة، خريطة باهتة.",
          "imagePrompt": "Cinematic 2D illustrated storybook, painterly digital illustration, dramatic lighting, rich environmental detail, no human figures, no faces, no text, no watermark. A close still life on a dark wooden table: an old Arabic manuscript with worn pages, a brass inkwell and reed pen, a candle burning low, a faded hand-drawn map partly unrolled, dust motes in the candlelight, deep shadows.",
          "layout": "text-over-image",
          "size": "1080x1920"
        },
        {
          "id": "j1-c5-s3",
          "order": 3,
          "title": "الخاتمة",
          "text": "خلاصة الرحلة: في نحو ثلاث سنوات خرجت مملكة القوط من الخريطة، وصارت الأندلس ولايةً في الدولة الأموية، وبقيت دارًا للمسلمين نحو ثمانية قرون حتى سقطت غرناطة سنة ١٤٩٢ م. وفي دمشق، بعد موت الوليد، عُزل موسى واتُّهَم بالمال، وأخرج طارق أمام الخليفة الرِّجل التي قلعها من المائدة. وثلاثة دروس تخرج بها من القصة: أن الفتح قام على مدنٍ وعقودِ أمان أكثر مما قام على معركة، وأن الرجلين اللذين نجحا اختلفا على الغنيمة والسلطة بعد النجاح، وأن أشهر ما يُروى عن طارق من خطبةٍ وحرق سفنٍ لم يرد عند أقدم من كتب عن الفتح. المصادر التي بُني عليها النص: ابن عبد الحكم في «فتوح مصر والمغرب»، والبلاذري في «فتوح البلدان»، والطبري في «تاريخ الرسل والملوك»، واليعقوبي، وابن عذاري في «البيان المغرب»، و«أخبار مجموعة في فتح الأندلس»، وابن خلكان في «وفيات الأعيان»، والمقري في «نفح الطيب»، مع دراسة فتحي الشاورة (٢٠٢٢) عن الخطبة وحرق السفن.",
          "image": null,
          "imageDescription": "مشهد ختامي بلا صورة: ملخص ودروس ومصادر.",
          "imagePrompt": null,
          "layout": "quiet-text",
          "lessons": [
            "الفتح قام على مدنٍ وعقودِ أمان أكثر مما قام على معركة.",
            "الرجلان اللذان نجحا اختلفا على الغنيمة والسلطة بعد النجاح.",
            "أشهر ما يُروى عن طارق من خطبةٍ وحرق سفن لم يرد عند أقدم من كتب عن الفتح."
          ],
          "sourcesShort": [
            "ابن عبد الحكم، فتوح مصر والمغرب",
            "البلاذري، فتوح البلدان",
            "الطبري، تاريخ الرسل والملوك",
            "اليعقوبي، التاريخ",
            "ابن عذاري، البيان المغرب",
            "أخبار مجموعة في فتح الأندلس",
            "ابن خلكان، وفيات الأعيان",
            "المقري، نفح الطيب",
            "الشاورة، خطبة طارق وحرق السفن (٢٠٢٢)"
          ]
        }
      ]
    }
  ],
  "version": "v1",
  "sceneCount": 12
};
