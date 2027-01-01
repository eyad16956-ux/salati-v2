import { BASE } from "./api";

/**
 * رابط الرجوع بعد تسجيل الدخول بجوجل.
 *
 * لازم يفضل جوه مسار التطبيق (مش جذر الدومين)، لأن الموقع منشور تحت /salati-v2/
 * ولأن Supabase بيرجّع التوكن في الـhash على نفس الرابط.
 *
 * @param path مسار جوه التطبيق، مثال "account" أو "". الشرطة اللي في الأول بتتشال.
 * @param origin أصل الموقع (للتجربة والاختبار). افتراضيًا origin المتصفح الحالي.
 * @param base مسار النشر (BASE_URL). افتراضيًا BASE بتاع التطبيق.
 */
export function oauthRedirectTo(
  path = "",
  origin?: string,
  base: string = BASE,
): string {
  const site =
    origin ??
    (typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://eyad16956-ux.github.io");
  const cleanBase = `/${base.replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
  const cleanPath = path.replace(/^\/+/, "");
  return `${site}${cleanBase}${cleanPath}`;
}
