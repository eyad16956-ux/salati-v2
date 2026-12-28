import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.salati",
  appName: "صلاتك",
  webDir: "dist",
  server: {
    // عشان التطبيق يستخدم الموقع المنشور دايماً (مع آخر تحديثات + الإشعارات)
    url: "https://salati-peaceful-prayers.lovable.app",
    cleartext: false,
  },
  ios: {
    contentInset: "always",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;