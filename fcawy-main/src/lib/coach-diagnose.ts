import { DEFAULT_COACH_MODELS } from "./coach-models";

export interface DiagLine { label: string; ok: boolean | null; detail: string }

const GOOGLE = "https://generativelanguage.googleapis.com/v1beta";
const short = (s: string, n = 160) => s.replace(/\s+/g, " ").trim().slice(0, n);

/** Checks, from this device, which models answer for each saved key, then what the site's own coach endpoint returns. */
export async function diagnoseCoach(keys: string[], onLine: (line: DiagLine) => void): Promise<void> {
  if (!keys.length) onLine({ label: "المفاتيح", ok: null, detail: "مفيش مفاتيح محفوظة على الجهاز ده. الكوتش هيعتمد على مفاتيح السيرفر لو موجودة." });
  for (const key of keys.slice(0, 2)) {
    for (const model of DEFAULT_COACH_MODELS) {
      const started = performance.now();
      const label = `…${key.slice(-4)} · ${model}`;
      try {
        const res = await fetch(`${GOOGLE}/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Reply with the single word OK" }] }], generationConfig: { maxOutputTokens: 64 } }),
          signal: AbortSignal.timeout(30_000),
        });
        const ms = Math.round(performance.now() - started);
        const json = (await res.json().catch(() => null)) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message?: string } } | null;
        const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
        if (res.ok && text.trim()) onLine({ label, ok: true, detail: `رد "${short(text, 20)}" في ${ms}ms` });
        else if (res.ok) onLine({ label, ok: false, detail: `الرد فاضي (${ms}ms)` });
        else onLine({ label, ok: false, detail: `${res.status}: ${short(json?.error?.message ?? "")}` });
      } catch (e) {
        onLine({ label, ok: false, detail: e instanceof Error && e.name === "TimeoutError" ? "ماردّش خلال 30 ثانية" : `ماقدرتش أوصل (${e instanceof Error ? e.name : "خطأ"})` });
      }
    }
  }

  const started = performance.now();
  try {
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ id: "diag", role: "user", parts: [{ type: "text", text: "Reply with the single word OK" }] }], keys, style: "short", memory: "" }),
      signal: AbortSignal.timeout(90_000),
    });
    const body = await res.text();
    const ms = Math.round(performance.now() - started);
    const hasText = /"type":"text-delta"|"delta"/.test(body);
    const errorPart = /"type":"error"[^}]*"errorText":"([^"]{0,200})/.exec(body)?.[1];
    onLine({
      label: "كوتش الموقع (/api/coach)",
      ok: res.ok && hasText && !errorPart,
      detail: `HTTP ${res.status} في ${ms}ms. ${hasText ? "فيه نص في الرد." : "مفيش نص في الرد."}${errorPart ? ` الخطأ: ${errorPart}` : ""} ${hasText ? "" : `أول الرد: ${short(body, 200)}`}`.trim(),
    });
  } catch (e) {
    onLine({ label: "كوتش الموقع (/api/coach)", ok: false, detail: e instanceof Error && e.name === "TimeoutError" ? "ماردّش خلال 90 ثانية" : `الاتصال فشل (${e instanceof Error ? e.name : "خطأ"})` });
  }
}
