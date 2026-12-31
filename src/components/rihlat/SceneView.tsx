import { useEffect, useRef } from "react";
import { ArrowUp, Info, RotateCcw, Sparkles } from "lucide-react";
import { tone as paletteOf } from "@/lib/rihlat/palette";
import { artForScene } from "@/lib/rihlat/art";
import { imagePath, type FlatScene, type JourneyData } from "@/lib/rihlat";
import { ArtImage } from "./ArtImage";
import { SceneArt } from "./SceneArt";

/**
 * مشهد واحد. كل layout في البيانات ليه تخطيط مختلف:
 * chapter-title / full-bleed / text-over-image / image-plus-text / quiet-text.
 *
 * v26: كل مشهد صفحة عادية بتتسكرول لتحت. الصورة ٣:٤، وتحتها العنوان والنص
 * كامل من غير أي صندوق جوّه بيتقص. شريط التنقل تحت بره الصفحة، فمفيش حاجة
 * بتغطي الكلام. الحركة (parallax) بقت على طبقة الصورة بس.
 */
interface Props {
  flat: FlatScene;
  journey: JourneyData;
  offset: number;
  active: boolean;
  motion: boolean;
  onRestart: () => void;
}

/** المشاهد اللي بنسمح فيها بقص الصورة على طول الشاشة (٤:٣ بتتقص من الجناب). */
const COVER_CROP = new Set(["j1-c1-s3"]);

function arabicIndex(n: number) {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

function Body({ flat, active, motion, size = "normal" }: { flat: FlatScene; active: boolean; motion: boolean; size?: "normal" | "large" }) {
  const s = flat.scene;
  const paras = s.text.split(/\n{2,}/).filter(Boolean);
  return (
    <div className={`rh-text rh-text-${size}`}>
      <h2 className="rh-h2">{s.title}</h2>
      {paras.map((p, i) => (
        <p key={i} className={`rh-p${active && motion ? " rh-in" : ""}`} style={{ ["--i" as string]: i }}>
          {p}
        </p>
      ))}
      {s.sourceNote && (
        <p className="rh-srcnote">
          <Info className="rh-srcnote-i" aria-hidden="true" />
          {s.sourceNote}
        </p>
      )}
    </div>
  );
}

export function SceneView({ flat, journey, offset, active, motion, onRestart }: Props) {
  const s = flat.scene;
  const art = artForScene(s, flat.chapterOrder);
  const p = paletteOf(art.tone);
  const near = Math.abs(offset) <= 1;
  const pageRef = useRef<HTMLDivElement | null>(null);
  const style = {
    ["--o" as string]: offset,
    opacity: near ? 1 : 0,
    pointerEvents: active ? ("auto" as const) : ("none" as const),
  };
  const img = imagePath(s.image);
  // الخاتمة: مشهد فيه دروس أو مصادر (المصادر وحدها كفاية تبقى شاشة ختامية)
  const isEnding = !!(s.lessons?.length || s.sourcesShort?.length);
  // الصور جاية ٤:٣ بالعرض: مشهد واحد بس بيتقص full-bleed، والباقي صورة + نص تحتها.
  const coverCrop = COVER_CROP.has(s.id);

  /* كل مشهد جديد يبدأ من أول صفحته */
  useEffect(() => {
    if (active && pageRef.current) pageRef.current.scrollTop = 0;
  }, [active]);

  return (
    <section
      className={`rh-scene rh-l-${s.layout}${active ? " is-active" : ""}${motion ? " rh-motion" : ""}`}
      style={style}
      aria-hidden={!active}
      data-scene={s.id}
    >
      {s.layout === "quiet-text" ? (
        <>
          <div
            className="rh-quiet-bg"
            style={{ background: `radial-gradient(125% 85% at 50% 12%, ${p.sky[2]} 0%, ${p.sky[1]} 46%, ${p.sky[0]} 100%)` }}
          />
          <div className="rh-quiet-art" aria-hidden="true">
            {near && <SceneArt spec={art} />}
          </div>
          <div className="rh-page" data-scroll="1" ref={pageRef}>
            <div className={`rh-body rh-center${isEnding ? " rh-end" : ""}`}>
              {isEnding && <span className="rh-badge">الخاتمة</span>}
              <Body flat={flat} active={active} motion={motion} size="large" />

              {isEnding && !!s.lessons?.length && (
                <div className="rh-card">
                  <h3 className="rh-card-t">
                    <Sparkles className="h-4 w-4" aria-hidden="true" /> أهم الدروس
                  </h3>
                  <ul className="rh-list">
                    {s.lessons.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>
              )}

              {isEnding && !!s.sourcesShort?.length && (
                <div className="rh-card">
                  <h3 className="rh-card-t">المصادر</h3>
                  <ul className="rh-sources">
                    {s.sourcesShort.map((src, i) => (
                      <li key={i}>{src}</li>
                    ))}
                  </ul>
                  {journey.disclaimer && <p className="rh-caution">{journey.disclaimer}</p>}
                </div>
              )}

              {isEnding && (
                <div className="rh-outro-actions">
                  <button type="button" className="rh-btn-primary" onClick={onRestart}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> أعد الرحلة
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      ) : s.layout === "chapter-title" ? (
        <>
          <div className="rh-artlayer">
            {near && <ArtImage src={img} alt={s.imageDescription} art={art} priority />}
          </div>
          <div className="rh-scrim-full" />
          <div className="rh-page" data-scroll="1" ref={pageRef}>
            <div className="rh-chapter-body">
              <span className="rh-ch-num">{arabicIndex(flat.chapterOrder)}</span>
              <h2 className="rh-ch-title">{flat.chapterTitle}</h2>
              <span className="rh-rule" aria-hidden="true" />
              {flat.chapterSubtitle && <p className="rh-ch-sub">{flat.chapterSubtitle}</p>}
              <p className={`rh-ch-line${active && motion ? " rh-in" : ""}`}>{s.text}</p>
            </div>
          </div>
        </>
      ) : coverCrop ? (
        <>
          <div className="rh-artlayer">
            {near && <ArtImage src={img} alt={s.imageDescription} art={art} priority={active} />}
          </div>
          <div className="rh-scrim-full" />
          <div className="rh-page" data-scroll="1" ref={pageRef}>
            <div className="rh-body rh-center">
              <Body flat={flat} active={active} motion={motion} />
            </div>
          </div>
        </>
      ) : (
        /* الشكل الأساسي: صورة ٣:٤ فوق، وتحتها العنوان والنص كامل، والصفحة كلها بتتسكرول */
        <div className="rh-page" data-scroll="1" ref={pageRef}>
          <div
            className="rh-stack"
            style={{ background: `linear-gradient(180deg, ${p.sky[2]} 0%, ${p.sky[1]} 26%, ${p.sky[0]} 100%)` }}
          >
            <div className="rh-shot">
              {near && <ArtImage src={img} alt={s.imageDescription} art={art} priority={active} />}
            </div>
            <div className="rh-shot-text">
              <Body flat={flat} active={active} motion={motion} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default SceneView;
