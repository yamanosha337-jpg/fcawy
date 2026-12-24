import type { UIMessage } from "ai";

export type CoachThread = { id: string; title: string; updatedAt: number; messages: UIMessage[]; pinned?: boolean; customTitle?: boolean };
const KEY = "fc-coach-threads";

export function loadThreads(): CoachThread[] {
  if (typeof window === "undefined") return [];
  try { return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as CoachThread[]).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updatedAt - a.updatedAt); } catch { return []; }
}
function save(list: CoachThread[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {
    // Quota hit (usually images): drop image data from older threads and retry.
    const slim = list.map((t, i) => i < 3 ? t : { ...t, messages: t.messages.map((m) => ({ ...m, parts: m.parts.filter((p) => p.type !== "file") })) });
    try { localStorage.setItem(KEY, JSON.stringify(slim)); } catch { /* storage full */ }
  }
}
export function newThreadId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
export function getThread(id: string) { return loadThreads().find((t) => t.id === id); }
export function saveThread(id: string, messages: UIMessage[]) {
  const list = loadThreads();
  const first = messages.find((m) => m.role === "user")?.parts.find((p) => p.type === "text");
  const title = (first && "text" in first ? first.text : "").slice(0, 40) || "محادثة جديدة";
  const rest = list.filter((t) => t.id !== id);
  const existing = list.find((t) => t.id === id);
  // A name the user chose and the pin survive every later save of the same chat.
  save([{ id, title: existing?.customTitle ? existing.title : title, updatedAt: Date.now(), messages, ...(existing?.pinned ? { pinned: true } : {}), ...(existing?.customTitle ? { customTitle: true } : {}) }, ...rest]);
}
export function renameThread(id: string, title: string) {
  const name = title.trim().slice(0, 60);
  if (!name) return;
  save(loadThreads().map((t) => (t.id === id ? { ...t, title: name, customTitle: true } : t)));
}
export function togglePin(id: string) {
  save(loadThreads().map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)));
}
export function deleteThread(id: string) { save(loadThreads().filter((t) => t.id !== id)); }

/** Compact text memory of the user's other chats, sent to the coach so it remembers past talks. */
export function buildMemory(exceptId: string, maxChars = 6000): string {
  const out: string[] = [];
  let used = 0;
  for (const t of loadThreads()) {
    if (t.id === exceptId) continue;
    const lines = t.messages.slice(-8).map((m) => {
      const txt = m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").replace(/\s+/g, " ").slice(0, 300);
      return txt ? `${m.role === "user" ? "User" : "Coach"}: ${txt}` : "";
    }).filter(Boolean);
    const block = `[${new Date(t.updatedAt).toISOString().slice(0, 10)}] ${t.title}\n${lines.join("\n")}`;
    if (used + block.length > maxChars) break;
    out.push(block); used += block.length;
  }
  return out.join("\n\n");
}

const DRAFT = "fc-coach-draft";
/** Prefill text handed from another page (e.g. "ask coach about player") to the next opened chat. */
export function setCoachDraft(text: string) { try { sessionStorage.setItem(DRAFT, text); } catch { /* ignore */ } }
export function peekCoachDraft(): string { try { return sessionStorage.getItem(DRAFT) ?? ""; } catch { return ""; } }
export function clearCoachDraft() { try { sessionStorage.removeItem(DRAFT); } catch { /* ignore */ } }
