/** User's own Gemini keys, kept in this browser only; the coach tries them in order and moves on when one runs out. */
const KEY = "fc-coach-gemini-keys";
export function loadKeys(): string[] {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).filter((k) => typeof k === "string"); } catch { return []; }
}
export function saveKeys(keys: string[]) { try { localStorage.setItem(KEY, JSON.stringify(keys)); } catch { /* ignore */ } }
export const usableKeys = () => loadKeys().map((k) => k.trim()).filter(Boolean);
