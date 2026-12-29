/**
 * Where the app talks to its backend.
 *
 * The GitHub Pages build is a static SPA with no server, so /api/* lives on the
 * Cloudflare Worker instead. Set VITE_API_BASE_URL to the worker URL at build
 * time (for example https://salati-v2.<account>.workers.dev). Left empty, the
 * app keeps calling its own origin, exactly as it did before.
 */
const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

export const API_BASE = raw.replace(/\/+$/, "");

export function apiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${p}`;
}
