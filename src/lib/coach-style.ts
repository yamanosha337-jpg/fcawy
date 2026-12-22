export type AnswerStyle = "short" | "detailed";
const KEY = "fc-coach-answer-style";

/** Short answers by default; the choice is remembered on this device. */
export function loadStyle(): AnswerStyle {
  try { return localStorage.getItem(KEY) === "detailed" ? "detailed" : "short"; } catch { return "short"; }
}
export function saveStyle(style: AnswerStyle) { try { localStorage.setItem(KEY, style); } catch { /* ignore */ } }
