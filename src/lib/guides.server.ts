import { coachSourceSignal } from "./coach-request";
const WP = "https://mrbelieverhub.com/wp-json/wp/v2/posts";
const strip = (s: string) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&#8211;|&#8212;/g, "-").replace(/&#038;|&amp;/g, "&").replace(/&#8217;|&#8216;/g, "'").replace(/&#8220;|&#8221;|&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&#\d+;/g, "").replace(/\s+/g, " ").trim();
type Post = { date: string; link: string; title: { rendered: string }; content?: { rendered: string }; excerpt?: { rendered: string } };
const H = { "User-Agent": "Mozilla/5.0 (compatible; FCMobileHub/1.0)" };

export async function latestGuideHeadlines() {
  try {
    const r = await fetch(`${WP}?per_page=15&_fields=date,link,title`, { headers: H, signal: coachSourceSignal() });
    if (!r.ok) return "";
    const posts = (await r.json()) as Post[];
    return posts.map((p) => `${p.date.slice(0, 10)} ${strip(p.title.rendered)}`).join("\n");
  } catch { return ""; }
}

export async function searchGuides(query: string, signal?: AbortSignal) {
  const q = query.trim().slice(0, 80);
  try {
    const r = await fetch(`${WP}?per_page=5&search=${encodeURIComponent(q)}&_fields=date,link,title,content`, { headers: H, signal: coachSourceSignal(signal) });
    if (!r.ok) return { status: "source_unavailable", guides: [] };
    const posts = (await r.json()) as Post[];
    return {
      status: posts.length ? "found" : "no_match",
      guides: posts.map((p) => ({
        title: strip(p.title.rendered), date: p.date.slice(0, 10),
        url: p.link.replace("backup.mrbelieverhub.com", "mrbelieverhub.com"),
        content: strip(p.content?.rendered ?? "").slice(0, 9000),
      })),
    };
  } catch (e) {
    if (signal?.aborted) throw e;
    return { status: "source_unavailable", guides: [] };
  }
}
