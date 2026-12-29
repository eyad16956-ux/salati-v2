// Flower + growth-stage artwork. Ids match FLOWERS in garden-core.ts, so the
// art maps onto the existing unlock progression without touching any rule.
import { FLOWERS } from "./garden-core";

/* ---- growth stages (seed / sprout / bud) ---- */
import stageSeed from "@/assets/flowers/hero/stage-1-seed.png";
import stageSprout from "@/assets/flowers/hero/stage-2-sprout.png";
import stageBud from "@/assets/flowers/hero/stage-3-bud.png";

/* ---- hero art (560px, for the arch and the big plates) ---- */
import wildflowerHero from "@/assets/flowers/hero/wildflower.png";
import jasmineHero from "@/assets/flowers/hero/jasmine.png";
import lavenderHero from "@/assets/flowers/hero/lavender.png";
import tulipHero from "@/assets/flowers/hero/tulip.png";
import lilyHero from "@/assets/flowers/hero/lily.png";
import roseHero from "@/assets/flowers/hero/rose.png";
import sunflowerHero from "@/assets/flowers/hero/sunflower.png";
import cherryHero from "@/assets/flowers/hero/cherry.png";
import daffodilHero from "@/assets/flowers/hero/daffodil.png";
import chrysanthemumHero from "@/assets/flowers/hero/chrysanthemum.png";
import peonyHero from "@/assets/flowers/hero/peony.png";

/* ---- grid tiles (160px) ---- */
import wildflowerU from "@/assets/flowers/tile/wildflower-u160.png";
import jasmineU from "@/assets/flowers/tile/jasmine-u160.png";
import lavenderU from "@/assets/flowers/tile/lavender-u160.png";
import tulipU from "@/assets/flowers/tile/tulip-u160.png";
import lilyU from "@/assets/flowers/tile/lily-u160.png";
import roseU from "@/assets/flowers/tile/rose-u160.png";
import sunflowerU from "@/assets/flowers/tile/sunflower-u160.png";
import cherryU from "@/assets/flowers/tile/cherry-u160.png";
import daffodilU from "@/assets/flowers/tile/daffodil-u160.png";
import chrysanthemumU from "@/assets/flowers/tile/chrysanthemum-u160.png";
import peonyU from "@/assets/flowers/tile/peony-u160.png";

import wildflowerL from "@/assets/flowers/tile/wildflower-l160.png";
import jasmineL from "@/assets/flowers/tile/jasmine-l160.png";
import lavenderL from "@/assets/flowers/tile/lavender-l160.png";
import tulipL from "@/assets/flowers/tile/tulip-l160.png";
import lilyL from "@/assets/flowers/tile/lily-l160.png";
import roseL from "@/assets/flowers/tile/rose-l160.png";
import sunflowerL from "@/assets/flowers/tile/sunflower-l160.png";
import cherryL from "@/assets/flowers/tile/cherry-l160.png";
import daffodilL from "@/assets/flowers/tile/daffodil-l160.png";
import chrysanthemumL from "@/assets/flowers/tile/chrysanthemum-l160.png";
import peonyL from "@/assets/flowers/tile/peony-l160.png";

export interface FlowerArt {
  hero: string;
  tile: string;
  tileLocked: string;
}

export const FLOWER_ART: Record<string, FlowerArt> = {
  wildflower: { hero: wildflowerHero, tile: wildflowerU, tileLocked: wildflowerL },
  jasmine: { hero: jasmineHero, tile: jasmineU, tileLocked: jasmineL },
  lavender: { hero: lavenderHero, tile: lavenderU, tileLocked: lavenderL },
  tulip: { hero: tulipHero, tile: tulipU, tileLocked: tulipL },
  lily: { hero: lilyHero, tile: lilyU, tileLocked: lilyL },
  rose: { hero: roseHero, tile: roseU, tileLocked: roseL },
  sunflower: { hero: sunflowerHero, tile: sunflowerU, tileLocked: sunflowerL },
  cherry: { hero: cherryHero, tile: cherryU, tileLocked: cherryL },
  daffodil: { hero: daffodilHero, tile: daffodilU, tileLocked: daffodilL },
  chrysanthemum: { hero: chrysanthemumHero, tile: chrysanthemumU, tileLocked: chrysanthemumL },
  peony: { hero: peonyHero, tile: peonyU, tileLocked: peonyL },
};

/** Garden growth stages 1-3 have their own plate; 4-6 are shown as the newest open bloom. */
export const STAGE_ART: Record<number, string> = {
  1: stageSeed,
  2: stageSprout,
  3: stageBud,
};

/** The most advanced flower the user has opened — the "open flower" end of the growth strip. */
export function newestBloom(unlocked: string[]): { id: string; src: string } {
  const owned = FLOWERS.filter((f) => unlocked.includes(f.id));
  const top = owned.length
    ? owned.reduce((a, b) => (b.unlockStage > a.unlockStage ? b : a))
    : FLOWERS[0];
  return { id: top.id, src: FLOWER_ART[top.id]?.hero ?? wildflowerHero };
}
