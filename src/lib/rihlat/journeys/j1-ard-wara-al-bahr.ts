import type { JourneyData } from "../schema";

/**
 * «أرض وراء البحر» — فتح الأندلس وطارق بن زياد. نسخة v1 (مسودة للمراجعة).
 *
 * الملف ده بيانات بس: نص، مشاهد، فصول، مصادر. أي رحلة تانية = ملف بنفس الشكل.
 * الرسومات البديلة (لصفحات الفصول اللي من غير صورة) في src/lib/rihlat/art.ts.
 * المصادر: مجمّعة من فصول السيناريو، وبتظهر في الشاشة الختامية.
 */
export const ardWaraAlBahr: JourneyData = {
  "id": "j1",
  "slug": "ard-wara-al-bahr",
  "category": "history",
  "title": "أرض وراء البحر",
  "subtitle": "فتح الأندلس وطارق بن زياد",
  "period": "٩١–٩٦ هـ / ٧١٠–٧١٥ م",
  "summary": "في رجب سنة ٩٢هـ عبر رجال قلائل مضيقًا عرضه أربعة عشر كيلومترًا، فسقطت بعدهم مملكة، وقامت أرض جديدة. هذه رحلة في المصادر: ما قالته، وما سكتت عنه، وما كبر في الحكاية بعدهم.",
  "cover": {
    "image": "/images/rihlat/j1-cover.jpg",
    "size": "1200x1600",
    "imageDescription": "غلاف رأسي: مضيق عند الغسق، ضفة داكنة في الأمام وضفة أخرى في الأفق، ماء يعكس ضوءًا نحاسيًا، سحاب منخفض، ولا أشخاص.",
    "imagePrompt": "Cinematic 2D illustration, vertical 3:4 book cover composition, no people, no faces, no text: a narrow sea strait at dusk seen from a dark rocky shore, a faint far shoreline on the horizon, water reflecting muted copper light, low clouds, deep navy and bronze palette, painterly, subtle film grain, empty space at the top for a title."
  },
  "sources": [
    {
      "id": "s1",
      "author": "ابن عبد الحكم (ت ٢٥٧هـ / ٨٧١م)",
      "title": "فتوح مصر والمغرب",
      "note": "أقدم رواية عربية باقية: سفن يُليان تعود كل ليلة حتى يعبر الجميع، ولا ذكر لحرق سفن ولا لخطبة."
    },
    {
      "id": "s2",
      "author": "الطبري (ت ٣١٠هـ / ٩٢٣م)",
      "title": "تاريخ الرسل والملوك",
      "note": "خبر مختصر تحت سنة ٩٢هـ: غزو طارق للأندلس ومقتل ملكها."
    },
    {
      "id": "s3",
      "author": "ابن القوطية (ت ٣٦٧هـ / ٩٧٧م)",
      "title": "تاريخ افتتاح الأندلس",
      "note": "من أبناء البيت الملكي القوطي، يهم في تفاصيل الشقاق الداخلي."
    },
    {
      "id": "s4",
      "author": "مجهول أندلسي (القرنان الرابع/الخامس الهجريان)",
      "title": "أخبار مجموعة",
      "note": "رواية أندلسية مبكرة للفتح."
    },
    {
      "id": "s5",
      "author": "المقري التلمساني (ت ١٠٤١هـ / ١٦٣٢م)",
      "title": "نفح الطيب من غصن الأندلس الرطيب",
      "note": "يجمع روايات متقدمة كثيرة، ومنه تاريخ خامس رجب، ومنه أيضًا الروايات المتأخرة (الخطبة، السفن)."
    },
    {
      "id": "s6",
      "author": "مؤلف لاتيني مجهول في الأندلس",
      "title": "تاريخ ٧٥٤ (Chronicle of 754)",
      "note": "أقرب شاهد زمنيًا (نحو ٤٠ سنة بعد الحدث)، لكنه لا يسمّي موضع المعركة."
    },
    {
      "id": "s7",
      "author": "Roger Collins",
      "title": "The Arab Conquest of Spain 710–797",
      "note": "مراجعة نقدية للمصادر اللاتينية والعربية."
    },
    {
      "id": "s8",
      "author": "Hugh Kennedy",
      "title": "Muslim Spain and Portugal",
      "note": "سياق الفتح وأولاية الأندلس."
    },
    {
      "id": "s9",
      "author": "حسين مؤنس",
      "title": "فجر الأندلس",
      "note": "مرجع عربي حديث في تاريخ الفتح."
    },
    {
      "id": "s10",
      "author": "ابن عبد الحكم (ت ٢٥٧هـ)",
      "title": "فتوح مصر والمغرب",
      "note": "أقدم سرد عربي للمعركة، ويسمي الموضع شذونة."
    },
    {
      "id": "s11",
      "author": "الطبري (ت ٣١٠هـ)",
      "title": "تاريخ الرسل والملوك",
      "note": "خبر سنة ٩٢هـ: اثنا عشر ألفًا ومقتل الملك؛ وسنة ٩٣هـ: غضب موسى ورضاه."
    },
    {
      "id": "s12",
      "author": "ابن القوطية (ت ٣٦٧هـ)",
      "title": "تاريخ افتتاح الأندلس",
      "note": "أبناء غيطشة والانقسام داخل الجيش القوطي."
    },
    {
      "id": "s13",
      "author": "مجهول أندلسي",
      "title": "أخبار مجموعة",
      "note": "تفاصيل التقدّم بعد المعركة."
    },
    {
      "id": "s14",
      "author": "ابن عذاري (ت نحو ٧٠٠هـ)",
      "title": "البيان المغرب",
      "note": "يجمع روايات الرازي وغيرها في موضع المعركة واللقاء."
    },
    {
      "id": "s15",
      "author": "مؤلف لاتيني مجهول",
      "title": "تاريخ ٧٥٤ (Chronicle of 754)",
      "note": "أقرب شاهد زمنيًا؛ يذكر الهزيمة ولا يسمّي الموضع."
    },
    {
      "id": "s16",
      "author": "المقري (ت ١٠٤١هـ)",
      "title": "نفح الطيب",
      "note": "يجمع روايات ابن حيان والرازي في فتح المدن."
    },
    {
      "id": "s17",
      "author": "الحميري (ت نحو ٩٠٠هـ)",
      "title": "الروض المعطار",
      "note": "أخبار المدن الأندلسية ومواضعها."
    },
    {
      "id": "s18",
      "author": "ابن خلدون (ت ٨٠٨هـ)",
      "title": "العبر",
      "note": "يجمع أخبار الفتح وولاية موسى."
    },
    {
      "id": "s19",
      "author": "الضبي (ت ٥٩٩هـ)",
      "title": "بغية الملتمس في تاريخ رجال أهل الأندلس",
      "note": "يحفظ نص عهد تدمير (رجب ٩٤هـ)."
    },
    {
      "id": "s20",
      "author": "الحميري (ت نحو ٩٠٠هـ)",
      "title": "الروض المعطار في خبر الأقطار",
      "note": "نص عهد تدمير وأخبار المدن."
    },
    {
      "id": "s21",
      "author": "العُذري (ت ٤٧٨هـ)",
      "title": "ترصيع الأخبار",
      "note": "من أقدم من حفظ نص العهد."
    },
    {
      "id": "s22",
      "author": "المقري (ت ١٠٤١هـ)",
      "title": "نفح الطيب من غصن الأندلس الرطيب",
      "note": "الخطبة المنسوبة لطارق، وروايات حرق السفن المتأخرة."
    },
    {
      "id": "s23",
      "author": "عمر فروخ",
      "title": "تاريخ الأدب العربي",
      "note": "مناقشة نحل الخطبة والأشعار المنسوبة لطارق."
    }
  ],
  "chapters": [
    {
      "id": "ch1",
      "order": 1,
      "title": "المضيق",
      "subtitle": "سبتة، ويُليان، والعبور الأول",
      "summary": "من أين جاء العبور: مملكة متشققة، وجار له سفن، وسرية صغيرة تختبر الطريق، ثم أربع سفن تعود كل ليلة حتى يعبر الجميع.",
      "scenes": [
        {
          "id": "ch1-s01",
          "order": 1,
          "title": "المضيق",
          "text": "بين ضفتين، أربعة عشر كيلومترًا من الماء. على الضفة الجنوبية مدينة سبتة، وعلى الشمالية جبل لم يكن له اسم بعد. كل ما في هذه الرحلة يبدأ من هذه المسافة الصغيرة.",
          "imageDescription": "منظر علوي ليلي لمضيق ضيق بين ضفتين، ماء داكن يعكس القمر، سحاب خفيف، جبال بعيدة.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: aerial night view of a narrow sea strait between two dark shores, moonlight on deep teal water, thin clouds, distant mountain silhouettes, painterly, muted bronze and navy palette, film grain.",
          "layout": "chapter-title"
        },
        {
          "id": "ch1-s02",
          "order": 2,
          "title": "مملكة على شفا شقاق",
          "text": "كانت الأندلس مملكة قوط غربية، جلس على عرشها لذريق بعد موت الملك قبله. تذكر المصادر أن العرش لم يستقر له، وأن أنصاره وأنصار من سبقه تنازعوا. مملكة متشققة من الداخل، على الضفة الأخرى من الماء.",
          "imageDescription": "سور حجري قوطي قديم متهدم جزئيًا على تلة، ضباب صباحي، أعلام ممزقة.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an old Visigothic stone wall on a hill, partly crumbled, torn banners hanging limp, morning fog, cold grey-green palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "الشقاق داخل المملكة القوطية يذكره «تاريخ ٧٥٤» اللاتيني، وابن القوطية في «تاريخ افتتاح الأندلس»."
        },
        {
          "id": "ch1-s03",
          "order": 3,
          "title": "يُليان صاحب سبتة",
          "text": "على الضفة الجنوبية كان يُليان صاحب سبتة، بينه وبين الأندلس تجارة وسفن. تختلف الروايات في سبب ميله إلى المسلمين: بعضها يتحدث عن خلاف مع لذريق، وبعضها عن أمر آخر لم تثبته المصادر الأولى. الثابت أنه صار همزة الوصل: سفن تعبر، وأدلاء يعرفون الطريق.",
          "imageDescription": "ميناء صغير عند الغروب: أرصفة خشبية، حبال ملفوفة، مراكب شراعية راسية، حصن حجري على الجرف.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a small old harbour at sunset, wooden piers, coiled ropes, a few lateen-sail boats moored, a stone fort on the cliff behind, warm bronze light, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "يُليان والسفن في ابن عبد الحكم؛ أما قصة ابنته فمن الروايات المتأخرة، ولذلك لم تُدرج."
        },
        {
          "id": "ch1-s04",
          "order": 4,
          "title": "سرية طريف",
          "text": "قبل العبور الكبير عبرت سرية صغيرة في سنة ٩١هـ، ونزلت على الساحل ثم رجعت بالخبر والغنيمة. نُسب الموضع بعدها إلى قائدها طريف، فبقي اسمه على الخريطة. كان ذلك اختبارًا قبل الخطوة الكبيرة: هل تصلح الأرض للنزول؟",
          "imageDescription": "ساحل صخري ضيق عند الفجر، قارب صغير مسحوب على الرمل، آثار أقدام في الطين المبلل، ضباب منخفض.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a narrow rocky coastline at dawn, a small boat pulled up on wet sand, footprints leading to the water, low mist, pale gold and slate palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "سرية طريف سنة ٩١هـ في المصادر؛ الأعداد المذكورة لها تختلف من رواية إلى أخرى."
        },
        {
          "id": "ch1-s05",
          "order": 5,
          "title": "خامس رجب",
          "text": "في خامس رجب سنة ٩٢هـ عبر طارق بن زياد، مولى موسى بن نصير والي إفريقية، في سفن يُليان. تقول أقدم رواية عربية إن السفن كانت تعود كل ليلة فتحمل بقية الجيش، حتى لم يبقَ أحد، وأهل الأندلس يحسبونها سفن تجارة.",
          "image": "/images/rihlat/j1-s01.jpg",
          "imageDescription": "ليل على المضيق: أربع سفن شراعية صغيرة ظلالًا على ماء فضي، الضفة الأخرى جبل داكن، قمر خلف سحاب، ضباب على الماء.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: night on a narrow strait, four small lateen-sail ships as dark silhouettes on silver water, a dark mountain on the far shore, moon behind thin cloud, mist over the water, muted teal, navy and bronze palette, painterly, film grain.",
          "layout": "text-over-image",
          "sourceNote": "تاريخ العبور «يوم الاثنين خامس رجب سنة ٩٢هـ» عند المقري نقلًا عن ابن بشكوال؛ ورواية السفن تعود كل ليلة عند ابن عبد الحكم."
        },
        {
          "id": "ch1-s06",
          "order": 6,
          "title": "الجبل الذي حمل الاسم",
          "text": "نزل الجيش عند جبل في أقصى الجنوب، عُرف بعد ذلك بجبل طارق. وأُخذت الجزيرة الخضراء، فصار للمسلمين مرسى على الضفة الأخرى. ثم جاءت إمدادات من إفريقية، وبقي الجيش في انتظار الملك.",
          "imageDescription": "جبل صخري ضخم يطل على البحر عند الشروق، سفن صغيرة راسية في الخليج تحته، ضباب، ضوء ذهبي على الحجر.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a huge rocky mountain headland at sunrise above a calm bay, a few small ships anchored below, sea mist, warm gold light on stone, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "نزول الجبل وأخذ الجزيرة الخضراء والإمدادات في ابن عبد الحكم وابن حيان (نقلًا عن المقري)."
        }
      ]
    },
    {
      "id": "ch2",
      "order": 2,
      "title": "وادي لكة",
      "subtitle": "رمضان ٩٢هـ / يوليو ٧١١م",
      "summary": "المعركة التي سقطت فيها مملكة القوط: جيشان على ضفة نهر، أيام من القتال، وملك اختفى فلم يبقَ من يحمل الأمر.",
      "scenes": [
        {
          "id": "ch2-s01",
          "order": 1,
          "title": "وادي لكة",
          "text": "بين بحيرة ونهر، في حرّ يوليو، التقى الجيشان. المصادر العربية تسميها وادي لكة، وتسميها أيضًا معركة شذونة، وبعضها يذكر سهل البرباط. الاسم يختلف، والنتيجة واحدة.",
          "imageDescription": "وادٍ عشبي جاف بين تلال منخفضة عند الغروب، نهر ضيق يعكس السماء، غبار خفيف في الهواء.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a dry grassy river valley between low hills at dusk, a narrow river reflecting an orange sky, dust haze in the air, olive and copper palette, painterly.",
          "layout": "chapter-title",
          "sourceNote": "الاسم والموضع: ابن عبد الحكم يذكر «شذونة على وادٍ يقال له اليوم وادي أم حكيم»، والمعركة تُعرف بوادي لكة."
        },
        {
          "id": "ch2-s02",
          "order": 2,
          "title": "الجيشان",
          "text": "جمع لذريق جيشه وسار جنوبًا. وكان جيش طارق أصغر، أغلبه من البربر والموالي، ثم أمده موسى بعدد آخر. الأرقام في المصادر متضاربة: اثنا عشر ألفًا عند الطبري، وسبعة آلاف ثم خمسة آلاف في روايات أخرى. الأكيد أن أحد الجيشين كان يفوق الآخر عددًا.",
          "imageDescription": "سهل واسع عند الفجر، صفوف رماح مغروزة في الأرض على غير انتظام، آثار حوافر في الطين.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a wide plain at dawn, irregular rows of spears planted in the ground, hoofprints in mud, cold blue light, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "الأعداد مضطربة بين المصادر، فلا يُبنى عليها مشهد رقمي."
        },
        {
          "id": "ch2-s03",
          "order": 3,
          "title": "ثمانية أيام",
          "text": "في الثامن والعشرين من رمضان سنة ٩٢هـ، الموافق يوليو سنة ٧١١م، بدأ القتال. أكثر الروايات تجعله يستمر أيامًا، وبعضها يذكره في يوم واحد. وتذكر روايات أخرى أن جناحين في جيش لذريق انسحبا في أثناء المعركة بعد مراسلات مع طارق.",
          "image": "/images/rihlat/j1-s02.jpg",
          "imageDescription": "ضفة نهر بعد معركة: رماح مكسورة، دروع مهملة في العشب، دخان بعيد، سماء رمادية.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: a riverbank after a battle, broken spears and abandoned shields in the grass, distant smoke on the horizon, grey sky, dark red and ash palette, somber, painterly, film grain.",
          "layout": "text-over-image",
          "sourceNote": "التاريخ: ٢٨ رمضان ٩٢هـ / ١٩ يوليو ٧١١م عند أكثر المصادر؛ مدة القتال بين يوم وثمانية أيام؛ وانسحاب ابني غيطشة رواية في مصادر متأخرة."
        },
        {
          "id": "ch2-s04",
          "order": 4,
          "title": "مصير الملك",
          "text": "اختُرق الجيش، واختفى لذريق. تقول رواية إنهم لم يجدوا منه إلا فرسًا غاصت قوائمه في الطين. سقطت معه مملكة القوط، ولم يبقَ في الأرض من يحمل أمرها.",
          "imageDescription": "سرج فاخر فارغ على حجر عند حافة الماء، لجام ملقى على الأرض، ضباب كثيف.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an empty ornate saddle resting on a stone at the water's edge, a bridle on the ground, thick fog, muted bronze and grey palette, painterly.",
          "layout": "quiet-text",
          "sourceNote": "غياب جثمان لذريق ورواية الفرس من الروايات المتأخرة؛ أقدم المصادر تكتفي بمقتله."
        },
        {
          "id": "ch2-s05",
          "order": 5,
          "title": "الطريق يتفتح",
          "text": "بعد الكسرة لم يبقَ أمام طارق حائط. تذكر المصادر أنه لاحق الفلول إلى استجة، ثم توجّه إلى العاصمة. وكان موسى قد كتب إليه أن يتوقف عند قرطبة، لكن الأدلاء نصحوه ألا يمنح القوط وقتًا للاجتماع، فمضى.",
          "imageDescription": "طريق روماني حجري مستقيم يقطع سهلًا جافًا، أعمدة أميال قديمة على الجانبين، شمس عالية.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an old straight Roman stone road crossing a dry plain, weathered milestone columns along the sides, harsh midday sun, dusty gold palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "أمر موسى لطارق بالتوقف، ومخالفة طارق له، في ابن عبد الحكم."
        }
      ]
    },
    {
      "id": "ch3",
      "order": 3,
      "title": "طليطلة",
      "subtitle": "قرطبة، والمائدة، والعاصمة التي لم تقاتل",
      "summary": "سقوط المدن بعد المعركة: قرطبة بثغرة في السور، وطليطلة بلا قتال، وخزائن المملكة ومائدتها، وحكاية البيت المقفول.",
      "scenes": [
        {
          "id": "ch3-s01",
          "order": 1,
          "title": "طليطلة",
          "text": "بعد أن انكسر الجيش، بقيت المدن. كانت طليطلة عاصمة المملكة، وفيها التاج والخزائن. لكن الطريق إليها كان يمر بقرطبة، فلم تكن طليطلة وحدها هي الغنيمة.",
          "imageDescription": "مدينة قديمة على تلة عالية عند الغروب، أسوار وأبراج حجرية، نهر بعيد في الأسفل، ضوء ذهبي.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an ancient walled city on a high hill at sunset, stone walls and towers, a distant river below, warm golden light, painterly.",
          "layout": "chapter-title"
        },
        {
          "id": "ch3-s02",
          "order": 2,
          "title": "قرطبة",
          "text": "ترك طارق حول قرطبة سبعمائة فارس بقيادة مغيث الرومي. طالت المرابطة، ثم وُجد ثغر في السور، فدخل الجيش المدينة. كانت قرطبة أول ما سقط بعد المعركة، وفيها بدأ الحكم الجديد يستقر.",
          "imageDescription": "سور مدينة قديم عند الفجر، ثغرة ضيقة في الحجارة، سلالم خشبية مسندة إلى السور، غبار في الهواء.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an old city wall at dawn with a narrow breach in the stonework, wooden ladders leaning against it, dust in the air, cool grey-blue palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "اسم القائد «مغيث» في أكثر الروايات، و«معتب» في بعض نسخ ابن عبد الحكم؛ والأمان الذي كُتب لأهل قرطبة مذكور في المصادر."
        },
        {
          "id": "ch3-s03",
          "order": 3,
          "title": "المائدة",
          "text": "في حصن قريب من طليطلة كانت مائدة يُقال إنها مائدة سليمان. جاء بها صاحب الحصن بأمان، فوجد طارق فيها ذهبًا وجوهرًا لم يُرَ مثله. وروى ابن عبد الحكم أنه قلع رجلًا من أرجلها ليعلم أنها ليست كاملة.",
          "image": "/images/rihlat/j1-s03.jpg",
          "imageDescription": "طاولة ذهبية مزخرفة بالجواهر وحدها في قاعة حجرية مظلمة، شعاع ضوء واحد من شمعة، ظلال عميقة.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: an ornate golden table inlaid with jewels standing alone in a dark stone hall, a single shaft of candlelight, deep shadows, bronze and black palette, painterly, film grain.",
          "layout": "full-bleed",
          "sourceNote": "الخبر في «فتوح مصر والمغرب»؛ وفي رواية أخرى أن موسى هو من أمر بصنع رجل ذهبية لها وأدخلها في سفط."
        },
        {
          "id": "ch3-s04",
          "order": 4,
          "title": "بيت الأقفال",
          "text": "يحكي ابن عبد الحكم، عن أبيه وعن غيره، أن في الأندلس بيتًا كانت الملوك تضع عليه قفلًا كلما ملكت. فلما جاء الملك الأخير أبى أن يزيد قفلًا، وأمر بفتحه، فوجد فيه صورًا لقوم، وكتابًا يقول: إذا فُتح هذا الباب دخل هؤلاء القوم البلد. رواية قديمة يتناقلها الناس، تُروى ولا تُثبت وحدها حدثًا.",
          "imageDescription": "باب خشبي ضخم عليه أقفال حديدية كثيرة متراكمة، في ممر حجري ضيق، ضوء شعلة خافت.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a massive wooden door with many iron locks stacked on it, in a narrow stone corridor, faint torchlight, dust motes, deep shadows, painterly.",
          "layout": "quiet-text",
          "sourceNote": "رواية بإسناد داخلي في «فتوح مصر والمغرب»؛ تُقدَّم كرواية لا كخبر مؤكد."
        },
        {
          "id": "ch3-s05",
          "order": 5,
          "title": "بلا قتال",
          "text": "وصل طارق إلى طليطلة فلم يجد من يقاتله. دخل المدينة، وفيها ما تركه البلاط: التاج، والخزائن، وكنيسة كانت أعظم ما في المملكة. لم يكن فتح العاصمة معركة، بل لحظة تسليم.",
          "imageDescription": "قاعة كاتدرائية قوطية فارغة بأقواس حجرية عالية وأعمدة، شعاع ضوء يمر من نافذة ضيقة.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an empty Visigothic cathedral hall with tall stone arches and columns, a single beam of light through a narrow window, dust motes, cool grey palette with gold light, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "دخول طليطلة دون قتال في المصادر العربية؛ تفاصيل ما وُجد فيها تختلف بين الروايات."
        },
        {
          "id": "ch3-s06",
          "order": 6,
          "title": "ما بعد العاصمة",
          "text": "لم يتوقف عند طليطلة. سار شمالًا حتى وادي الحجارة، ثم عاد إليها في السنة التالية. وفي هذه الأثناء كان موسى بن نصير يستعد للعبور هو الآخر: الرحلة لم تكن رحلة رجل واحد.",
          "imageDescription": "سهل بارد تحت سماء رمادية، جبال بعيدة، حقول فارغة، طريق ترابي يتعرج.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a cold plain under a grey sky, distant mountains, empty fields, a dirt road winding through, muted green and grey palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "مسير طارق إلى وادي الحجارة وعودته إلى طليطلة في المصادر."
        }
      ]
    },
    {
      "id": "ch4",
      "order": 4,
      "title": "موسى بن نصير",
      "subtitle": "رجب ٩٣هـ / ٧١٢م — العبور الثاني",
      "summary": "الوالي يعبر بنفسه: جيش آخر وطريق آخر، ثم ماردة، ثم لقاء القائدين، وأخيرًا الخلاف على الأرض نفسها.",
      "scenes": [
        {
          "id": "ch4-s01",
          "order": 1,
          "title": "موسى بن نصير",
          "text": "كان موسى بن نصير والي إفريقية، ومنه جاء الأمر، وإليه رجع الخبر. بقي في القيروان سنة كاملة يقرأ رسائل طارق، ثم قرر أن يعبر بنفسه.",
          "imageDescription": "قاعة ديوان قديمة: صناديق أوراق، ولفائف رق، وأقلام قصب، ومصباح زيت على طاولة خشبية.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an old governor's room with a wooden table, stacks of parchment rolls, reed pens, an oil lamp, warm dim light, deep shadows, painterly.",
          "layout": "chapter-title"
        },
        {
          "id": "ch4-s02",
          "order": 2,
          "title": "رسالة الغضب",
          "text": "كتب موسى إلى طارق ألا يجاوز قرطبة حتى يقدم عليه. لكن الفتح كان قد سبق الرسالة. تذكر المصادر أن موسى غضب لتقدّم طارق دون رأيه، وأنه عاتبه حين التقيا؛ وروايات أخرى تزيد في العتاب ما يضعّفه الباحثون.",
          "imageDescription": "رسالة مخطوطة ملفوفة بخيط موضوع على حجر بجانب طريق ترابي، ظل شجرة، ضوء عصر.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a rolled parchment tied with string resting on a stone beside a dirt road, tree shadow, dusty afternoon light, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "العتاب في ابن عبد الحكم؛ تفاصيل الضرب وحلق الرأس في روايات متأخرة ضعّفها باحثون معاصرون."
        },
        {
          "id": "ch4-s03",
          "order": 3,
          "title": "رجب ٩٣",
          "text": "في رجب سنة ٩٣هـ عبر موسى إلى الأندلس بجيش أكبر، أغلبه من العرب، واختار طريقًا غير طريق طارق. أخذ شذونة وقرمونة، ثم إشبيلية. صار للمسلمين طريقان في الأرض، لا طريق واحد.",
          "image": "/images/rihlat/j1-s04.jpg",
          "imageDescription": "فجر على المضيق: أسطول من السفن الشراعية يعبر، ضباب على الماء، ضوء وردي على الأفق، بحر أزرق داكن.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: dawn on a narrow strait with a fleet of lateen-sail ships crossing, mist over the water, pink and gold horizon, dark blue sea, painterly, film grain.",
          "layout": "full-bleed",
          "sourceNote": "«رجب سنة ٩٣هـ» عند ابن عبد الحكم؛ وأعداد جيشه تختلف بين الروايات."
        },
        {
          "id": "ch4-s04",
          "order": 4,
          "title": "ماردة",
          "text": "كانت ماردة أمنع حصن في الغرب، وفيها فلول الجيش المنكسر. طال الحصار شهورًا، وتذكر المصادر أنه سقط في رمضان سنة ٩٤هـ بعد قتال شديد وصلح. بمثل هذه الحصون كان الفتح يُبنى: معركة، ثم حصار، ثم عهد.",
          "imageDescription": "أسوار مدينة قديمة عالية بأبراج تحت سماء شتوية، أرض موحلة أمامها، لا أعلام.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: tall ancient city walls with towers under a winter sky, muddy ground in front, cold grey and brown palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "فتح ماردة في رمضان ٩٤هـ عند عدد من المصادر؛ تفاصيل الصلح تختلف."
        },
        {
          "id": "ch4-s05",
          "order": 5,
          "title": "اللقاء",
          "text": "التقى الرجلان. أكثر الروايات تجعل اللقاء عند طليطلة، وبعضها عند قرطبة أو قرب طلبيرة. سلّم طارق ما غنمه، وفيها المائدة التي قلع رجلها، فأمر موسى بصنع رجل ذهبية لها. خلاف على الغنيمة، ثم سارا معًا.",
          "imageDescription": "طاولة خشبية عليها خريطة مرسومة بالحبر وأحجار صغيرة تمثل مدنًا، مصباح زيت، ضوء دافئ خافت.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a wooden table with an ink-drawn map and small stones marking towns, an oil lamp, dim warm light, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "موضع اللقاء مختلف فيه: طليطلة (الأكثرون)، قرطبة (الطبري)، قرب طلبيرة (الرازي)."
        },
        {
          "id": "ch4-s06",
          "order": 6,
          "title": "الأرض والغنيمة",
          "text": "كان الخلاف الحقيقي على الأرض نفسها: هل تُقسم غنيمة، أم تُترك لأهلها مقابل جزية وعهد؟ اختار موسى أن تُقرّ الأرض في أيدي أهلها ويُفرض عليهم ما يُفرض، ليبقى الناس ويُدافعوا. وهذا القرار هو ما بقي بعد رحيله.",
          "imageDescription": "حقل زيتون قديم بجذوع ملتوية، وأكوام حجارة على حدوده، ضوء عصر طويل الظلال.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an old olive grove with twisted trunks and dry-stone boundary walls, long late-afternoon shadows, dusty green and gold palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "سياسة موسى في إقرار الأرض في المصادر المتأخرة (الرازي نقلًا عن ابن عذاري)، والروايات تختلف."
        }
      ]
    },
    {
      "id": "ch5",
      "order": 5,
      "title": "أرض وراء البحر",
      "subtitle": "ما بُني، وما رُوي",
      "summary": "بعد المعركة: عهود وصلح، وولاية جديدة، ثم استدعاء إلى دمشق ونهاية غامضة، وأخيرًا حكاية كبرت في المصادر بعد قرون.",
      "scenes": [
        {
          "id": "ch5-s01",
          "order": 1,
          "title": "أرض وراء البحر",
          "text": "بعد سنتين من العبور صارت الأندلس ولاية. الأرض التي كانت تُرى من الضفة الأخرى صار لها والٍ، ومسجد، وعهود مكتوبة. هذا الفصل عمّا بُني بعد المعركة، وعمّا بقي من الحكاية.",
          "imageDescription": "ساحل عند الفجر يُرى من البحر: خط أرض طويل، ضباب، ضوء أول النهار على الماء.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: a long coastline seen from the sea at dawn, mist over the water, first light on the horizon, teal and pale gold palette, painterly.",
          "layout": "chapter-title"
        },
        {
          "id": "ch5-s02",
          "order": 2,
          "title": "عهد تدمير",
          "text": "لم يكن كل الفتح بالسيف. في رجب سنة ٩٤هـ عقد عبد العزيز بن موسى صلحًا مع تدمير صاحب الشرق، على سبع مدن، بأمان على الأنفس والنساء والأولاد والكنائس، وجزية معلومة على كل حرّ وعبد. نص هذا العهد بقي محفوظًا، وهو الصلح الوحيد الذي وصلنا نصه من عصر الفتح.",
          "imageDescription": "رقعة رق قديمة عليها كتابة عربية، على طاولة خشبية، ضوء نافذة جانبي، حبر داكن.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no readable text, no people: an old parchment with faint Arabic-style calligraphy on a wooden table, side light from a window, dust, sepia and bronze palette, painterly.",
          "layout": "image-plus-text",
          "sourceNote": "نص العهد محفوظ عند الضبي في «بغية الملتمس» والحُميري في «الروض المعطار» والعُذري؛ تاريخه رجب ٩٤هـ."
        },
        {
          "id": "ch5-s03",
          "order": 3,
          "title": "الأرض التي بقيت",
          "text": "بقيت الأرض لأهلها في مقابل الجزية، وبقيت معاقل في الشمال لم تُفتح. وبقي المهاجرون: بربر في الثغور والجبال، وعرب في الجنوب والمدن. ومع الوقت صار لهذه الأرض اسم: الأندلس، ولاية تُدار من إفريقية ثم من دمشق.",
          "image": "/images/rihlat/j1-s05.jpg",
          "imageDescription": "سهل أندلسي عند الفجر: حقول زيتون وكروم، جبال في الأفق، ضباب منخفض، ضوء ذهبي بارد.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: an Andalusian plain at dawn with olive groves and vineyards, mountains on the horizon, low mist, cool golden light, painterly, film grain.",
          "layout": "full-bleed",
          "sourceNote": "الإدارة والولايات في المصادر؛ أما توزيع القبائل على المناطق فتفاصيله تختلف بين الروايات."
        },
        {
          "id": "ch5-s04",
          "order": 4,
          "title": "النداء إلى دمشق",
          "text": "في أواخر سنة ٩٥هـ جاء أمر الخليفة الوليد بن عبد الملك. استخلف موسى ابنه عبد العزيز على الأندلس، وجعل مقرّه إشبيلية، ثم قفل راجعًا ومعه طارق والغنائم. رحل الرجلان، وبقيت الأرض.",
          "image": "/images/rihlat/j1-s06.jpg",
          "imageDescription": "طريق طويل يقطع سهلًا عند الغروب، غبار خفيف، جبال بعيدة، ظل قافلة غير مرئية، لا أشخاص.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people, no text: a long road crossing a plain at sunset, faint dust in the air, distant mountains, long shadows, amber and umber palette, painterly, film grain.",
          "layout": "full-bleed",
          "sourceNote": "استخلاف عبد العزيز والرحيل في أواخر ٩٥هـ عند ابن عبد الحكم وغيره."
        },
        {
          "id": "ch5-s05",
          "order": 5,
          "title": "دمشق",
          "text": "وصل موسى إلى المشرق، ومات الوليد بن عبد الملك في تلك الأيام؛ فرواية تجعل وصوله قبل موت الخليفة، وأخرى بعده. تولّى سليمان بن عبد الملك، فغضب على موسى ونكّبه، ومات موسى في الحجاز. أما طارق فيغيب ذكره بعد ذلك، ولا تُعرف نهايته بيقين: هكذا ينتهي الفاتحان، لا في ساحة، بل في ديوان.",
          "imageDescription": "قاعة قصر خالية بأعمدة رخامية عالية، ستارة ثقيلة، ضوء ضيق من الأعلى، أرض رخامية تعكس الضوء.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: an empty palace hall with tall marble columns, a heavy curtain, a narrow shaft of light from above, polished floor reflecting light, cold stone palette, painterly.",
          "layout": "quiet-text",
          "sourceNote": "الروايات تختلف في وصول موسى: قبل وفاة الوليد (ابن عبد الحكم) أو بعدها (ابن الأثير، ابن خلدون)؛ ونكبة سليمان ووفاة موسى في الحجاز في المصادر؛ ونهاية طارق غامضة."
        },
        {
          "id": "ch5-s06",
          "order": 6,
          "title": "الحكاية التي كبرت",
          "text": "في المصادر الأولى كانت السفن تعود كل ليلة لتحمل البقية، ولا حريق ولا خطبة. بعد قرون ظهرت رواية السفن المحروقة، وظهرت خطبة كاملة منسوبة إلى طارق. صارت أشهر من الحدث نفسه، ويراها الباحثون اليوم أدبًا متأخرًا أكثر منها خبرًا. هذه الرحلة تُروى كما قالها الأقدمون، وتذكر ما أضافه المتأخرون.",
          "imageDescription": "ماء هادئ عند الغروب، بقايا خشب محترق ملقى على الشاطئ، دخان رفيع، سماء برتقالية باهتة.",
          "imagePrompt": "Cinematic 2D illustration, vertical 9:16, no people: calm water at sunset with charred wooden planks washed up on the shore, thin smoke rising, pale orange sky, ash and ember palette, painterly.",
          "layout": "quiet-text",
          "sourceNote": "أقدم ذكر لحرق السفن متأخر بأربعة قرون تقريبًا؛ والخطبة لا توجد كاملة إلا عند المقري في «نفح الطيب» (١: ٢٤٠–٢٤١) نقلًا عن بعض المؤرخين، وقد حكم الباحثون المعاصرون بأنها منحولة.",
          "sourcesShort": [
            "ابن عبد الحكم (ت ٢٥٧هـ / ٨٧١م)، فتوح مصر والمغرب",
            "الطبري (ت ٣١٠هـ / ٩٢٣م)، تاريخ الرسل والملوك",
            "ابن القوطية (ت ٣٦٧هـ / ٩٧٧م)، تاريخ افتتاح الأندلس",
            "مجهول أندلسي (القرنان الرابع/الخامس الهجريان)، أخبار مجموعة",
            "المقري التلمساني (ت ١٠٤١هـ / ١٦٣٢م)، نفح الطيب من غصن الأندلس الرطيب",
            "مؤلف لاتيني مجهول في الأندلس، تاريخ ٧٥٤ (Chronicle of 754)",
            "Roger Collins، The Arab Conquest of Spain 710–797",
            "Hugh Kennedy، Muslim Spain and Portugal",
            "حسين مؤنس، فجر الأندلس",
            "ابن عبد الحكم (ت ٢٥٧هـ)، فتوح مصر والمغرب",
            "الطبري (ت ٣١٠هـ)، تاريخ الرسل والملوك",
            "ابن القوطية (ت ٣٦٧هـ)، تاريخ افتتاح الأندلس",
            "مجهول أندلسي، أخبار مجموعة",
            "ابن عذاري (ت نحو ٧٠٠هـ)، البيان المغرب",
            "مؤلف لاتيني مجهول، تاريخ ٧٥٤ (Chronicle of 754)",
            "المقري (ت ١٠٤١هـ)، نفح الطيب",
            "الحميري (ت نحو ٩٠٠هـ)، الروض المعطار",
            "ابن خلدون (ت ٨٠٨هـ)، العبر",
            "الضبي (ت ٥٩٩هـ)، بغية الملتمس في تاريخ رجال أهل الأندلس",
            "الحميري (ت نحو ٩٠٠هـ)، الروض المعطار في خبر الأقطار",
            "العُذري (ت ٤٧٨هـ)، ترصيع الأخبار",
            "المقري (ت ١٠٤١هـ)، نفح الطيب من غصن الأندلس الرطيب",
            "عمر فروخ، تاريخ الأدب العربي"
          ]
        }
      ]
    }
  ],
  "version": "v1",
  "sceneCount": 29
};
