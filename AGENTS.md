# Project notes

## Architecture rules
- All garden growth rules (stage thresholds, flower unlocks, merge/sanitize) live in `src/lib/garden-core.ts` (pure and unit-tested). Never duplicate thresholds or unlock logic in UI code; UI imports from `src/lib/garden.ts`, which re-exports it.
- Season-dependent garden visuals must be computed client-side (in `useEffect`) and passed as props to `GardenScene`, so SSR output stays deterministic (no hydration drift).
