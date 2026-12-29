// الاسم الظاهر والصورة — مشترك بين المجتمع وحسابي.
import type { JSX } from "react";

/* ============ الاسم الظاهر والصورة ============ */
// مفيش رفع صور: الحرف الأول من الاسم على لون من لوحة التطبيق.
export const AVATARS: { id: string; bg: string; fg: string; ring: string }[] = [
  { id: "emerald", bg: "#0B513B", fg: "#F8F2E5", ring: "rgba(198,164,90,.55)" },
  { id: "mihrab",  bg: "#073F32", fg: "#C6A45A", ring: "rgba(198,164,90,.6)" },
  { id: "gold",    bg: "#C6A45A", fg: "#073F32", ring: "rgba(7,63,50,.35)" },
  { id: "sage",    bg: "#2E7D5F", fg: "#F8F2E5", ring: "rgba(198,164,90,.45)" },
  { id: "ivory",   bg: "#EDE3CC", fg: "#073F32", ring: "rgba(11,81,59,.35)" },
  { id: "clay",    bg: "#8C6B45", fg: "#F8F2E5", ring: "rgba(248,242,229,.4)" },
];

export type Person = { username?: string | null; display_name?: string | null; avatar_id?: string | null };

function avatarOf(p: Person) {
  return AVATARS.find((a) => a.id === p.avatar_id) ?? AVATARS[0];
}
export function shownName(p: Person): string {
  return String(p.display_name || p.username || "—");
}
export function Avatar({ person, size = 36 }: { person: Person; size?: number }) {
  const a = avatarOf(person);
  const initial = (shownName(person).trim()[0] || "؟").toUpperCase();
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full font-black leading-none"
      style={{
        width: size, height: size, background: a.bg, color: a.fg,
        boxShadow: `inset 0 0 0 1.5px ${a.ring}`, fontSize: Math.round(size * 0.42),
      }}
    >
      {initial}
    </span>
  );
}
