/**
 * API base URL.
 * - Web / iOS Simulator / Android Emulator: localhost or 127.0.0.1 is fine.
 * - Real physical phone: you MUST use your computer's LAN IP
 *   (e.g. http://192.168.1.20:8000) or a public HTTPS URL.
 *   localhost will not reach your computer from a real device.
 */
const raw = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";

export const env = {
  apiBaseUrl: raw.replace(/\/+$/, ""),
};

export function assertApiBaseUrl() {
  if (!env.apiBaseUrl) {
    throw new Error("EXPO_PUBLIC_API_BASE_URL is not set. Add it to your .env file.");
  }

  // Only warn (do not throw) when using localhost.
  // This allows local development on web, simulators and emulators.
  // On a real physical device you still need a LAN IP or public URL.
  if (env.apiBaseUrl.includes("localhost") || env.apiBaseUrl.includes("127.0.0.1")) {
    if (__DEV__) {
      console.warn(
        "[Traderiser] Using localhost API. This works on web/simulator/emulator. " +
          "On a real phone set EXPO_PUBLIC_API_BASE_URL to your computer's LAN IP " +
          "(e.g. http://192.168.x.x:8000)."
      );
    }
  }
}


/**
 * Turn backend media paths into absolute URLs the app can load.
 * Handles:
 *  - full https://… URLs
 *  - /media/robots/foo.jpg
 *  - robots/foo.jpg
 *  - media/robots/foo.jpg
 * Encodes path segments so names with spaces (WhatsApp_Image_….jpeg) work.
 */
export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  const raw = String(path).trim();
  if (!raw) return null;

  // Already absolute
  if (/^https?:\/\//i.test(raw)) return raw;

  const base = (env.apiBaseUrl || "").replace(/\/+$/, "");
  if (!base) {
    // Fall back to relative — works only if app is served from same host as API
    return raw.startsWith("/") ? raw : `/media/${raw}`;
  }

  // Normalize to a path starting with /media/...
  let p = raw.replace(/\\/g, "/");
  if (p.startsWith("media/")) p = `/${p}`;
  else if (!p.startsWith("/")) p = `/media/${p}`;
  else if (!p.startsWith("/media/") && !p.startsWith("/static/")) {
    // e.g. /robots/foo.jpg from some serializers
    p = `/media${p}`;
  }

  // Encode each segment (keep / separators)
  const encoded = p
    .split("/")
    .map((seg, i) => (i === 0 ? "" : encodeURIComponent(decodeURIComponent(seg))))
    .join("/");

  return `${base}${encoded}`;
}
