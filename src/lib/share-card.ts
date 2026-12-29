// كارت السلسلة: صورة جاهزة للمشاركة، مرسومة بنفس هوية التطبيق
// (عاجي، زمردي، ذهبي) على canvas — مفيش أي مكتبة خارجية.
import { AVATARS, shownName, type Person } from "./social-ui";

export interface CardInput {
  person: Person;
  streakDays: number;
  totalDays?: number;
}

const IVORY = "#F8F2E5";
const EMERALD = "#073F32";
const FOREST = "#0B513B";
const GOLD = "#C6A45A";
const BEIGE = "#EDE3CC";

const W = 1080;
const H = 1350;

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** قوس المحراب: العمود اللي بيتقوّس من فوق — نفس موتيف التطبيق. */
function arch(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  const half = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx - half, cy + h);
  ctx.lineTo(cx - half, cy + h * 0.42);
  ctx.bezierCurveTo(cx - half, cy + h * 0.1, cx - half * 0.62, cy, cx, cy);
  ctx.bezierCurveTo(cx + half * 0.62, cy, cx + half, cy + h * 0.1, cx + half, cy + h * 0.42);
  ctx.lineTo(cx + half, cy + h);
  ctx.closePath();
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.35, -len * 0.42, len * 0.9, -len * 0.3, len, 0);
  ctx.bezierCurveTo(len * 0.9, len * 0.3, len * 0.35, len * 0.42, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

async function fontReady() {
  try {
    await (document as any).fonts?.ready;
  } catch {
    /* الخط جاهز أو المتصفح مش بيدعم — بنكمل بالخط الافتراضي */
  }
}

/** يرسم الكارت ويرجّع blob جاهز للمشاركة أو التنزيل. */
export async function buildStreakCard({ person, streakDays, totalDays }: CardInput): Promise<Blob> {
  await fontReady();
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  // الخلفية العاجية + إطار ذهبي رفيع
  ctx.fillStyle = IVORY;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  roundedRect(ctx, 40, 40, W - 80, H - 80, 28);
  ctx.stroke();

  // لوحة زمردية داخل الإطار
  const px = 88;
  const py = 88;
  const pw = W - px * 2;
  const ph = H - py * 2;
  const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  grad.addColorStop(0, FOREST);
  grad.addColorStop(0.58, EMERALD);
  grad.addColorStop(1, "#06362B");
  roundedRect(ctx, px, py, pw, ph, 22);
  ctx.fillStyle = grad;
  ctx.fill();

  // هالة ذهبية خفيفة فوق
  const glow = ctx.createRadialGradient(W / 2, py + 120, 10, W / 2, py + 120, 420);
  glow.addColorStop(0, "rgba(198,164,90,.22)");
  glow.addColorStop(1, "rgba(198,164,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(px, py, pw, ph);

  // فروع نباتية على الجناب — مرسومة، مش أيقونة
  ctx.globalAlpha = 0.5;
  leaf(ctx, px + 40, py + ph - 70, 210, -1.15, "rgba(198,164,90,.35)");
  leaf(ctx, px + 40, py + ph - 40, 165, -0.75, "rgba(198,164,90,.22)");
  leaf(ctx, px + pw - 40, py + ph - 70, 210, Math.PI + 1.15, "rgba(198,164,90,.35)");
  leaf(ctx, px + pw - 40, py + ph - 40, 165, Math.PI + 0.75, "rgba(198,164,90,.22)");
  ctx.globalAlpha = 1;

  // قوس المحراب فوق اسم التطبيق
  const archW = 250;
  const archH = 250;
  const archCx = W / 2;
  const archCy = py + 120;
  arch(ctx, archCx, archCy, archW, archH);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.restore();

  // الأفاتار داخل القوس
  const av = AVATARS.find((a) => a.id === person.avatar_id) ?? AVATARS[0];
  const avR = 78;
  const avCy = archCy + archH * 0.5;
  ctx.beginPath();
  ctx.arc(archCx, avCy, avR, 0, Math.PI * 2);
  ctx.fillStyle = av.bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = av.ring;
  ctx.stroke();
  const initial = (shownName(person).trim()[0] || "؟").toUpperCase();
  ctx.fillStyle = av.fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 74px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.fillText(initial, archCx, avCy + 4);

  // اسم التطبيق
  ctx.fillStyle = GOLD;
  ctx.font = '600 34px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.fillText("صلاتك", archCx, py + 70);

  // الاسم
  const name = shownName(person).slice(0, 24);
  ctx.fillStyle = IVORY;
  ctx.font = '700 62px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.fillText(name, archCx, avCy + avR + 96);

  // رقم السلسلة
  ctx.fillStyle = GOLD;
  ctx.font = '700 232px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.fillText(String(streakDays), archCx, avCy + avR + 360);

  // كلمة «يوم مواظبة»
  ctx.fillStyle = BEIGE;
  ctx.font = '600 46px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.fillText(
    streakDays === 1 ? "يوم مواظبة"
      : streakDays === 2 ? "يومين مواظبة"
      : streakDays >= 3 && streakDays <= 10 ? "أيام مواظبة"
      : "يوم مواظبة",
    archCx, avCy + avR + 492);

  // خط ذهبي فاصل
  const lineY = avCy + avR + 566;
  const lg = ctx.createLinearGradient(px + 120, lineY, px + pw - 120, lineY);
  lg.addColorStop(0, "rgba(198,164,90,0)");
  lg.addColorStop(0.5, GOLD);
  lg.addColorStop(1, "rgba(198,164,90,0)");
  ctx.strokeStyle = lg;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 120, lineY);
  ctx.lineTo(px + pw - 120, lineY);
  ctx.stroke();

  // سطر تحت: إجمالي الأيام المسجّلة — الرقم بيتكتب لوحده عشان الترتيب العربي
  if (typeof totalDays === "number") {
    const n = totalDays;
    const label = n === 0 ? "لسه مفيش أيام مسجّلة"
      : n === 1 ? "يوم واحد مسجّل في حديقتي"
      : n === 2 ? "يومين مسجّلين في حديقتي"
      : n <= 10 ? "أيام مسجّلة في حديقتي"
      : "يوم مسجّل في حديقتي";
    ctx.font = '500 34px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
    ctx.fillStyle = "rgba(248,242,229,.78)";
    if (n === 0) {
      ctx.fillText(label, archCx, lineY + 70);
    } else {
      const gap = 12;
      const numText = String(n);
      ctx.font = '700 38px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
      const numW = ctx.measureText(numText).width;
      ctx.font = '500 34px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
      const labelW = ctx.measureText(label).width;
      const total = numW + gap + labelW;
      const startX = archCx + total / 2;
      ctx.textAlign = "right";
      ctx.fillStyle = GOLD;
      ctx.font = '700 38px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
      ctx.fillText(numText, startX, lineY + 70);
      ctx.fillStyle = "rgba(248,242,229,.78)";
      ctx.font = '500 34px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
      ctx.fillText(label, startX - numW - gap, lineY + 70);
      ctx.textAlign = "center";
    }
  }

  // توقيع التطبيق
  ctx.fillStyle = "rgba(198,164,90,.85)";
  ctx.font = '500 28px "IBM Plex Sans Arabic", "Segoe UI", sans-serif';
  ctx.fillText("حديقة المواظبة", archCx, py + ph - 54);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
  });
}

function fileName(streakDays: number) {
  return `salati-streak-${streakDays}.png`;
}

function download(blob: Blob, streakDays: number) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName(streakDays);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * مشاركة عبر Web Share API، ولو مش متاحة أو رفض المستخدم بننزّل الصورة.
 * بيرجّع اللي حصل فعلاً عشان الشاشة تقول الحقيقة.
 */
export async function shareStreakCard(input: CardInput): Promise<"shared" | "downloaded" | "failed"> {
  try {
    const blob = await buildStreakCard(input);
    const file = new File([blob], fileName(input.streakDays), { type: "image/png" });
    const nav = navigator as any;
    if (nav.canShare?.({ files: [file] }) && nav.share) {
      try {
        await nav.share({
          files: [file],
          title: "سلسلتي في صلاتك",
          text: `سلسلتي في صلاتك: ${input.streakDays} يوم مواظبة 🌿`,
        });
        return "shared";
      } catch (err: any) {
        if (err?.name === "AbortError") return "failed";
        // مشاركة فشلت لأي سبب تاني — بننزّل
        download(blob, input.streakDays);
        return "downloaded";
      }
    }
    download(blob, input.streakDays);
    return "downloaded";
  } catch {
    return "failed";
  }
}

/**
 * بيجيب اسم المستخدم وصورته من حسابه لو مسجّل دخول، وبعدها يشارك الكارت.
 * الشاشات بتنادي الدالة دي وبس.
 */
export async function shareMyStreakCard(streakDays: number, totalDays?: number): Promise<"shared" | "downloaded" | "failed"> {
  let person: Person = { username: "صديق" };
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (uid) {
      const { data: p } = await supabase.from("profiles").select("username, display_name, avatar_id").eq("id", uid).maybeSingle();
      if (p) person = p as Person;
    }
  } catch {
    /* من غير حساب: الكارت بيتعمل باسم افتراضي */
  }
  return shareStreakCard({ person, streakDays, totalDays });
}
