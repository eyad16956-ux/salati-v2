import { useEffect, useRef, useState } from "react";
import { assetUrl } from "@/lib/api";
import type { ArtSpec } from "@/lib/rihlat/types";
import { SceneArt } from "./SceneArt";

/**
 * صورة المشهد لو موجودة، والرسم المرسوم بالكود لو مش موجودة.
 *
 * - الرسم بيتعرض دايمًا كأساس، والصورة بتطلع فوقه لما تتحمل: مفيش وميض ولا قفزة،
 *   والصفحة ما بتبوظش لو الصورة ناقصة.
 * - الصور بتتقدم WebP (١٠٨٠ و٧٢٠) ومعاها JPG احتياطي للمتصفحات القديمة.
 */
function variants(src: string) {
  const m = /^(.*)\.(jpe?g|png)$/i.exec(src);
  if (!m) return null;
  const base = m[1];
  return { webp: `${base}.webp`, webp720: `${base}@720.webp` };
}

export function ArtImage({
  src,
  alt,
  art,
  priority = false,
  className = "",
}: {
  src?: string | null;
  alt?: string;
  art: ArtSpec;
  priority?: boolean;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const v = src ? variants(src) : null;

  /* الصورة ممكن تخلص تحميل قبل ما React يعلّق onLoad (كاش سخن أو تحميل سريع)،
     وساعتها مفيش load هيرن تاني والصورة تفضل شفافة. بنتأكد من حالتها بعد التركيب. */
  useEffect(() => {
    const el = imgRef.current;
    if (!el || !el.complete) return;
    if (el.naturalWidth > 0) setLoaded(true);
    else setFailed(true);
  }, [src]);

  return (
    <div className={`rh-artwrap ${className}`}>
      <SceneArt spec={art} />
      {src && !failed && (
        <picture>
          {v && <source type="image/webp" srcSet={`${assetUrl(v.webp720)} 720w, ${assetUrl(v.webp)} 1080w`} sizes="100vw" />}
          <img
            ref={imgRef}
            className={`rh-photo${loaded ? " is-on" : ""}`}
            src={assetUrl(src)}
            alt={alt ?? ""}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        </picture>
      )}
    </div>
  );
}

export default ArtImage;
