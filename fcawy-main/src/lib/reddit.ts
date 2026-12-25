export type RedditSort = "hot" | "new" | "top";

export interface RedditPost {
  id: string;
  title: string;
  text: string;
  author: string;
  score: number;
  comments: number;
  createdAt: string;
  /** Permalink on reddit.com */
  url: string;
  flair: string | null;
  image: string | null;
  isVideo: boolean;
  domain: string;
}

export interface RedditResult {
  posts: RedditPost[];
  error: "unavailable" | null;
  fetchedAt: string;
  sort: RedditSort;
}

const decode = (value: string) => value.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const secure = (value: unknown) => {
  if (typeof value !== "string") return null;
  const url = decode(value).trim().replace(/^http:\/\//i, "https://");
  return /^https:\/\//i.test(url) ? url : null;
};
const str = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

function firstImage(d: Record<string, unknown>): string | null {
  const preview = (d["preview"] as { images?: { source?: { url?: unknown } }[] } | undefined)?.images?.[0]?.source?.url;
  const fromPreview = secure(preview);
  if (fromPreview) return fromPreview;
  const gallery = (d["gallery_data"] as { items?: { media_id?: string }[] } | undefined)?.items?.[0]?.media_id;
  const meta = d["media_metadata"] as Record<string, { s?: { u?: unknown } }> | undefined;
  if (gallery && meta?.[gallery]?.s?.u) return secure(meta[gallery]?.s?.u);
  const direct = secure(d["url_overridden_by_dest"]);
  if (direct && /\.(png|jpe?g|gif|webp)(\?|$)/i.test(direct)) return direct;
  return null;
}

/** Turns Reddit's public listing JSON into posts. Pinned and 18+ posts are left out. */
export function parseRedditListing(json: unknown): RedditPost[] {
  const children = (json as { data?: { children?: { data?: Record<string, unknown> }[] } } | null)?.data?.children;
  if (!Array.isArray(children)) return [];
  const posts: RedditPost[] = [];
  for (const child of children) {
    const d = child?.data;
    if (!d || d["stickied"] === true || d["over_18"] === true) continue;
    const id = str(d["id"]);
    const permalink = str(d["permalink"]);
    const title = decode(str(d["title"])).trim();
    if (!id || !permalink || !title) continue;
    const text = decode(str(d["selftext"])).replace(/\s+\n/g, "\n").trim();
    const flair = decode(str(d["link_flair_text"])).trim();
    posts.push({
      id,
      title,
      text: text.length > 360 ? `${text.slice(0, 360).trimEnd()}…` : text,
      author: str(d["author"]) || "[deleted]",
      score: num(d["score"]),
      comments: num(d["num_comments"]),
      createdAt: new Date(num(d["created_utc"]) * 1000).toISOString(),
      url: `https://www.reddit.com${permalink}`,
      flair: flair || null,
      image: firstImage(d),
      isVideo: d["is_video"] === true,
      domain: str(d["domain"]),
    });
  }
  return posts;
}

/** Fallback for the public Atom feed (no scores or comment counts there). */
export function parseRedditAtom(xml: string): RedditPost[] {
  const posts: RedditPost[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)) {
    const entry = m[1] ?? "";
    const tag = (name: string) => entry.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";
    const link = entry.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? "";
    const id = tag("id").replace(/^t3_/, "").trim();
    const title = decode(tag("title")).trim();
    if (!id || !link || !title) continue;
    const content = decode(tag("content"));
    const image = secure(content.match(/<img[^>]*src="([^"]+)"/i)?.[1]);
    const body = decode(content.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
    posts.push({
      id, title,
      text: body.length > 360 ? `${body.slice(0, 360).trimEnd()}…` : body,
      author: decode(tag("name")).replace(/^\/u\//, "") || "[deleted]",
      score: 0, comments: 0,
      createdAt: tag("updated").trim() || new Date().toISOString(),
      url: secure(link) ?? link,
      flair: null, image, isVideo: false, domain: "reddit.com",
    });
  }
  return posts;
}

/**
 * Runs in the visitor's browser. Reddit blocks many server addresses but accepts normal phone and home connections,
 * so this is tried first; the server function is only the fallback.
 */
export async function fetchRedditDirect(sort: RedditSort): Promise<RedditResult | null> {
  const query = `limit=30&raw_json=1${sort === "top" ? "&t=week" : ""}`;
  for (const host of ["www.reddit.com", "old.reddit.com"]) {
    try {
      const res = await fetch(`https://${host}/r/FUTMobile/${sort}.json?${query}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) continue;
      const posts = parseRedditListing(await res.json());
      if (posts.length) return { posts, error: null, fetchedAt: new Date().toISOString(), sort };
    } catch {
      // Blocked or offline: try the next host, then fall back to the server.
    }
  }
  return null;
}
