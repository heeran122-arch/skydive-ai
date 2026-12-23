import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ai.vexa.mobile",
  appName: "Vexa AI",
  webDir: "dist",
  bundledWebRuntime: false,
  ios: { contentInset: "automatic" },
  android: { allowMixedContent: false }
};

export default config;
