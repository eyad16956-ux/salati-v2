# Project notes

## Architecture rules
- All garden growth rules (stage thresholds, flower unlocks, merge/sanitize) live in `src/lib/garden-core.ts` (pure and unit-tested). Never duplicate thresholds or unlock logic in UI code; UI imports from `src/lib/garden.ts`, which re-exports it.
- Season-dependent garden visuals must be computed client-side (in `useEffect`) and passed as props to `GardenScene`, so SSR output stays deterministic (no hydration drift).

## Publishing to GitHub Pages
The build emits `dist/client/_shell.html` only - there is no `index.html` and no `404.html`.
Publishing the folder as-is (especially with `rsync --delete`) leaves the live site with no entry
point and it 404s. Always publish with `scripts/publish-pages.sh`, which copies the shell to both
`index.html` and `404.html` after the build.
