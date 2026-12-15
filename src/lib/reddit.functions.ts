import { createServerFn } from "@tanstack/react-start";
import { parseRedditAtom, parseRedditListing, type RedditPost, type RedditResult, type RedditSort } from "./reddit";

const SUB = "FUTMobile";
const CACHE_MS = 5 * 60_000;
const cache = new Map<RedditSort, { at: number; result: RedditResult }>();
const UA = "web:fc-hub-27:1.0 (read-only public feed viewer)";

const SORTS: RedditSort[] = ["hot", "new", "top"];
const query = (sort: RedditSort) => `limit=30&raw_json=1${sort === "top" ? "&t=week" : ""}`;

type Source = { url: string; headers: Record<string, string>; parse: (body: string) => RedditPost[] };

/** OAuth is optional: set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET to avoid datacenter blocks on the public endpoints. */
async function oauthToken(): Promise<string | null> {
  const id = process.env["REDDIT_CLIENT_ID"];
  const secret = process.env["REDDIT_CLIENT_SECRET"];
  if (!id || !secret) return null;
  try {
    const res = await fetch("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { access_token?: string };
    return json.access_token ?? null;
  } catch {
    return null;
  }
}

export const listReddit = createServerFn({ method: "GET" })
  .inputValidator((data: { sort?: string; force?: boolean } | undefined) => ({
    sort: (SORTS.includes(data?.sort as RedditSort) ? data?.sort : "hot") as RedditSort,
    force: data?.force === true,
  }))
  .handler(async ({ data }): Promise<RedditResult> => {
    const now = Date.now();
    const hit = cache.get(data.sort);
    if (!data.force && hit && now - hit.at < CACHE_MS) return hit.result;

    const json = (body: string) => parseRedditListing(JSON.parse(body));
    const sources: Source[] = [];
    const token = await oauthToken();
    if (token) sources.push({ url: `https://oauth.reddit.com/r/${SUB}/${data.sort}?${query(data.sort)}`, headers: { Authorization: `Bearer ${token}`, "User-Agent": UA }, parse: json });
    sources.push(
      { url: `https://www.reddit.com/r/${SUB}/${data.sort}.json?${query(data.sort)}`, headers: { Accept: "application/json", "User-Agent": UA }, parse: json },
      { url: `https://old.reddit.com/r/${SUB}/${data.sort}.json?${query(data.sort)}`, headers: { Accept: "application/json", "User-Agent": UA }, parse: json },
      { url: `https://www.reddit.com/r/${SUB}/${data.sort}.rss?${data.sort === "top" ? "t=week&" : ""}limit=30`, headers: { Accept: "application/atom+xml, application/xml;q=0.9", "User-Agent": UA }, parse: parseRedditAtom },
    );

    for (const source of sources) {
      try {
        const res = await fetch(source.url, { headers: source.headers, signal: AbortSignal.timeout(12_000) });
        if (!res.ok) continue;
        const posts = source.parse(await res.text());
        if (!posts.length) continue;
        const result: RedditResult = { posts, error: null, fetchedAt: new Date().toISOString(), sort: data.sort };
        cache.set(data.sort, { at: now, result });
        return result;
      } catch {
        // Try the next endpoint; one blocked address must not empty the tab.
      }
    }
    if (hit) return { ...hit.result, error: "unavailable" };
    return { posts: [], error: "unavailable", fetchedAt: new Date().toISOString(), sort: data.sort };
  });
