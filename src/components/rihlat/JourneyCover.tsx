import { artForCover } from "@/lib/rihlat/cover";
import { imagePath, type JourneyData } from "@/lib/rihlat";
import { ArtImage } from "./ArtImage";

/** غلاف الرحلة 3:4 — نفس فكرة الصورة/الرسم البديل. */
export function JourneyCover({ journey, className = "" }: { journey: JourneyData; className?: string }) {
  return (
    <ArtImage
      src={imagePath(journey.cover.image)}
      alt={`غلاف ${journey.title}`}
      art={artForCover(journey)}
      className={`rh-cover-art ${className}`}
    />
  );
}

export default JourneyCover;
