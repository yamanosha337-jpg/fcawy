import { createServerFn } from "@tanstack/react-start";
import { parseLeaksFeed, type LeaksResult } from "./leaks";

const FEEDS = [
  "https://nitter.mie.foundation/MadridistaaFC/rss",
  "https://ruf.st/MadridistaaFC/rss",
];
const CACHE_MS = 10 * 60_000;
let cache: { at: number; result: LeaksResult } | null = null;

export const listLeaks = createServerFn({ method: "GET" })
  .inputValidator((data: { force?: boolean } | undefined) => ({ force: data?.force === true }))
  .handler(async ({ data }): Promise<LeaksResult> => {
    const now = Date.now();
    if (!data.force && cache && now - cache.at < CACHE_MS) return cache.result;

    for (const feed of FEEDS) {
      try {
        const response = await fetch(feed, {
          headers: { Accept: "application/rss+xml, application/xml;q=0.9, text/xml;q=0.8", "User-Agent": "FCMobileHub/1.0" },
          signal: AbortSignal.timeout(12_000),
        });
        if (!response.ok) continue;
        const posts = parseLeaksFeed(await response.text());
        if (!posts.length) continue;
        const result: LeaksResult = { posts, error: null, fetchedAt: new Date().toISOString() };
        cache = { at: now, result };
        return result;
      } catch {
        // Try the next public feed; a single mirror must not empty the leaks tab.
      }
    }

    if (cache) return { ...cache.result, error: "unavailable" };
    return { posts: [], error: "unavailable", fetchedAt: new Date().toISOString() };
  });
