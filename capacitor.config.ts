import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.salati.prayer",
  appName: "صلاتك",
  webDir: "dist/client",
  android: {
    allowMixedContent: false,
    backgroundColor: "#073F32",
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#C6A45A",
      sound: "athan.mp3",
    },
  },
};

export default config;
