import type { ExpoConfig } from "expo/config";

// All runtime config comes from EXPO_PUBLIC_* variables (see .env.example).
// ANDROID_PACKAGE must be a unique id you own before uploading to Google Play (com.example.* is rejected).
const ANDROID_PACKAGE = process.env.ANDROID_PACKAGE || "com.traderiser.demo";
const config: ExpoConfig = {
  name: "Traderiser App",
  slug: "traderiser-app",
  scheme: "traderiserapp",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  ios: {
    supportsTablet: true,
    bundleIdentifier: ANDROID_PACKAGE,
  },
  android: {
    package: ANDROID_PACKAGE,
    // Only notifications are used; no location, camera, contacts or storage.
    blockedPermissions: ["android.permission.RECORD_AUDIO", "android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE", "android.permission.SYSTEM_ALERT_WINDOW"],
    adaptiveIcon: {
      backgroundColor: "#FFFFFF",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
  },
  web: { favicon: "./assets/favicon.png", bundler: "metro" },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-video",
    // Playback only: no microphone permission, matching the blocked RECORD_AUDIO above.
    ["expo-audio", { microphonePermission: false, recordAudioAndroid: false }],
    ["expo-notifications", { color: "#EC4899" }],
    ["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 200, resizeMode: "contain", backgroundColor: "#09090B" }],
  ],
  extra: {
  // Fill in after running `npx eas-cli init`.
      eas: { projectId: "cf1cdaf9-c0a7-49b9-903b-3d0bcb486d6b" },
    },
};

export default config;
