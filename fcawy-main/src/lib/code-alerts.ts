import type { RedeemCode } from "./fc-types";

const KEY = "seen-codes";

/** Returns codes not seen before on this device and remembers them. First visit just records. */
export function detectNewCodes(codes: RedeemCode[]): RedeemCode[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(KEY);
  const seen = new Set<string>(raw ? JSON.parse(raw) : []);
  const fresh = raw ? codes.filter((c) => !seen.has(c.code)) : [];
  localStorage.setItem(KEY, JSON.stringify(codes.map((c) => c.code)));
  return fresh;
}

export function notify(title: string, body: string) {
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    try { new Notification(title, { body, icon: "/favicon.ico" }); } catch { /* ignore */ }
  }
}

export async function copyAndRedeem(code: string) {
  try { await navigator.clipboard.writeText(code); } catch { /* clipboard blocked */ }
  window.open("https://redeem.fcm.ea.com/", "_blank", "noopener");
}
