import { coachSourceSignal } from "./coach-request";
import { extractPageText, pickTacticsSources, TACTICS_SOURCES } from "./tactics-sources";

const CACHE_MS = 6 * 60 * 60_000;
const MAX_CHARS = 7000;
const cache = new Map<string, { at: number; text: string }>();
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; FCMobileHub/1.0)", Accept: "text/html,application/xhtml+xml" };

async function pageText(url: string, signal?: AbortSignal): Promise<string | null> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.text;
  try {
    const res = await fetch(url, { headers: HEADERS, signal: coachSourceSignal(signal) });
    if (!res.ok) return null;
    const text = extractPageText(await res.text()).slice(0, MAX_CHARS);
    if (text.length < 200) return null;
    cache.set(url, { at: Date.now(), text });
    return text;
  } catch (e) {
    if (signal?.aborted) throw e;
    return null;
  }
}

/** Reads the best matching public tactics guides at question time; nothing is stored in the repo. */
export async function readTacticsGuide(topic: string, signal?: AbortSignal) {
  const picked = pickTacticsSources(topic.slice(0, 80));
  const available = TACTICS_SOURCES.map((s) => s.title);
  if (!picked.length) return { status: "no_match", sources: [], availableGuides: available };
  const results = await Promise.all(picked.map(async (s) => ({ source: s, text: await pageText(s.url, signal) })));
  const sources = results.filter((r) => r.text).map((r) => ({ title: r.source.title, url: r.source.url, content: r.text as string }));
  return { status: sources.length ? "found" : "source_unavailable", sources, availableGuides: available };
}
