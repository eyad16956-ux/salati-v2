import { defineConfig } from "@lovable.dev/vite-tanstack-config";

/**
 * Static build for GitHub Pages: a client-rendered SPA with no server bundle.
 * Server-only endpoints (/api/*) do not exist on Pages — see README.
 * PAGES_BASE sets the sub-path the site is served from (e.g. /salati-v2/).
 */
export default defineConfig({
  nitro: false,
  tanstackStart: { spa: { enabled: true } },
  vite: { base: process.env.PAGES_BASE ?? "/" },
});
