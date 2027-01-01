import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { BASE } from "@/lib/api";

/** صورة المشاركة: أيقونة التطبيق نفسها على دومين الموقع (مش أي دومين خارجي). */
const SITE_ORIGIN = "https://eyad16956-ux.github.io";
const OG_IMAGE = `${SITE_ORIGIN}${BASE}icon-1024.png`;
import { usePrayerAlerts } from "@/lib/prayer-alerts";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6" dir="rtl">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-soft">
          <svg viewBox="0 0 24 24" className="h-8 w-8 text-primary" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" />
          </svg>
        </div>
        <h1 className="mt-4 text-5xl font-black text-primary">404</h1>
        <h2 className="mt-3 text-lg font-black text-foreground">الصفحة مش موجودة</h2>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">
          يمكن الرابط اتغيّر أو الصفحة اتنقلت. ارجع للرئيسية ونكمّل من هناك.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground shadow transition-colors hover:bg-primary/90"
        >
          الرئيسية
        </Link>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "صلاتك — رفيقك في طاعتك" },
      { name: "description", content: "تطبيق صلاتك: مواقيت دقيقة، تذكيرات ذكية، ومتابعة يومية تساعدك على المحافظة على صلاتك في وقتها." },
      { name: "author", content: "Salah" },
      { property: "og:title", content: "صلاتك — رفيقك في طاعتك" },
      { property: "og:description", content: "تطبيق صلاتك: مواقيت دقيقة، تذكيرات ذكية، ومتابعة يومية تساعدك على المحافظة على صلاتك في وقتها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "صلاتك — رفيقك في طاعتك" },
      { name: "twitter:description", content: "تطبيق صلاتك: مواقيت دقيقة، تذكيرات ذكية، ومتابعة يومية تساعدك على المحافظة على صلاتك في وقتها." },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1024" },
      { property: "og:image:height", content: "1024" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: `${BASE}manifest.json` },
      { rel: "icon", type: "image/png", sizes: "192x192", href: `${BASE}icon-192.png` },
      { rel: "icon", type: "image/png", sizes: "512x512", href: `${BASE}icon-512.png` },
      { rel: "apple-touch-icon", sizes: "180x180", href: `${BASE}apple-touch-icon.png` },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;900&family=Amiri:wght@400;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  // الأذان والتذكيرات شغّالين على كل الشاشات، مش على الرئيسية بس
  usePrayerAlerts();
  return <Outlet />;
}
