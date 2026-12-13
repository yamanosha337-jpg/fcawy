export interface LeakPost {
  id: string;
  text: string;
  images: string[];
  url: string;
  createdAt: string;
  author: string;
  repost: boolean;
  hasVideo: boolean;
}

export interface LeaksResult {
  posts: LeakPost[];
  error: "unavailable" | null;
  fetchedAt: string;
}

function decodeEntities(value: string) {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, entity: string) => {
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return named[entity.toLowerCase()] ?? match;
  });
}

function cleanText(value: string) {
  return decodeEntities(value.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " "))
    .replace(/[ \t]+/g, " ").replace(/\n\s+/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function secureMediaUrl(value: string) {
  const url = decodeEntities(value).trim().replace(/^http:\/\//i, "https://");
  return /^https:\/\//i.test(url) ? url : "";
}

function originalPostUrl(link: string, id: string, author: string) {
  const handle = author.replace(/^@/, "") || "MadridistaaFC";
  if (id) return `https://x.com/${handle}/status/${id}`;
  return link.replace(/^http:\/\//i, "https://").replace(/#m$/, "");
}

export function parseLeaksFeed(xml: string): LeakPost[] {
  const posts: LeakPost[] = [];
  for (const match of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = match[1] ?? "";
    const field = (name: string) => item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";
    const id = cleanText(field("guid"));
    const rawTitle = cleanText(field("title"));
    const author = cleanText(field("dc:creator")) || "@MadridistaaFC";
    const repost = /^RT by @/i.test(rawTitle);
    const text = rawTitle.replace(/^(?:RT by @[^:]+|R to @[^:]+):\s*/i, "").trim();
    const description = field("description").replace(/^<!\[CDATA\[|\]\]>$/g, "");
    const images = Array.from(description.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi))
      .map((image) => secureMediaUrl(image[1] ?? ""))
      .filter((url, index, all) => Boolean(url) && all.indexOf(url) === index)
      .slice(0, 8);
    const dateValue = cleanText(field("pubDate"));
    const timestamp = Date.parse(dateValue);
    if (!id || (!text && images.length === 0)) continue;
    posts.push({
      id,
      text,
      images,
      url: originalPostUrl(cleanText(field("link")), id, author),
      createdAt: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : "",
      author,
      repost,
      hasVideo: />\s*(?:Video|GIF)\s*</i.test(description),
    });
  }
  return posts.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 30);
}
