/** User's own Gemini keys, kept in this browser only; the coach tries them in order and moves on when one runs out. */
const KEY = "fc-coach-gemini-keys";
export function loadKeys(): string[] {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).filter((k) => typeof k === "string"); } catch { return []; }
}
export function saveKeys(keys: string[]) { try { localStorage.setItem(KEY, JSON.stringify(keys)); } catch { /* ignore */ } }
export const usableKeys = () => loadKeys().map((k) => k.trim()).filter(Boolean);

export type KeyStatus = "ok" | "bad" | "unknown";

/** Asks Google whether a key is accepted (lists one model). "unknown" means the check itself could not run, e.g. offline. */
export async function checkKey(key: string): Promise<KeyStatus> {
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {
      headers: { "x-goog-api-key": key.trim() },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return "ok";
    return res.status === 400 || res.status === 401 || res.status === 403 ? "bad" : "unknown";
  } catch {
    return "unknown";
  }
}
