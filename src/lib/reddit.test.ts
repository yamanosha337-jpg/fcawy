import { describe, expect, it } from "vitest";
import { parseRedditAtom, parseRedditListing } from "./reddit";

const listing = {
  data: {
    children: [
      { data: { id: "a1", title: "Best CM &amp; CDM?", selftext: "Looking for picks", author: "user1", score: 1520, num_comments: 87, created_utc: 1765000000, permalink: "/r/FUTMobile/comments/a1/best_cm/", link_flair_text: "Question", preview: { images: [{ source: { url: "https://preview.redd.it/x.jpg?width=640&amp;s=abc" } }] }, domain: "self.FUTMobile" } },
      { data: { id: "pin", title: "Rules", stickied: true, permalink: "/r/FUTMobile/comments/pin/rules/" } },
      { data: { id: "nsfw", title: "x", over_18: true, permalink: "/r/FUTMobile/comments/nsfw/x/" } },
      { data: { id: "g1", title: "Squad update", selftext: "", author: "user2", score: 10, num_comments: 2, created_utc: 1765000100, permalink: "/r/FUTMobile/comments/g1/squad/", is_gallery: true, gallery_data: { items: [{ media_id: "m1" }] }, media_metadata: { m1: { s: { u: "https://preview.redd.it/m1.png?a=1&amp;b=2" } } } } },
    ],
  },
};

describe("reddit parsing", () => {
  it("keeps normal posts, decodes entities and picks the preview image", () => {
    const posts = parseRedditListing(listing);
    expect(posts.map((p) => p.id)).toEqual(["a1", "g1"]);
    expect(posts[0]).toMatchObject({ title: "Best CM & CDM?", flair: "Question", score: 1520, comments: 87, url: "https://www.reddit.com/r/FUTMobile/comments/a1/best_cm/" });
    expect(posts[0]?.image).toBe("https://preview.redd.it/x.jpg?width=640&s=abc");
  });
  it("uses the first image of a gallery", () => {
    expect(parseRedditListing(listing)[1]?.image).toBe("https://preview.redd.it/m1.png?a=1&b=2");
  });
  it("returns nothing for unexpected input", () => {
    expect(parseRedditListing(null)).toEqual([]);
    expect(parseRedditListing({ data: {} })).toEqual([]);
  });
  it("reads the Atom fallback", () => {
    const xml = `<feed><entry><id>t3_zz9</id><title>Hello &amp; welcome</title><author><name>/u/someone</name></author><updated>2026-12-10T10:00:00+00:00</updated><link href="https://www.reddit.com/r/FUTMobile/comments/zz9/hello/" /><content type="html">&lt;p&gt;Body text&lt;/p&gt;</content></entry></feed>`;
    const [post] = parseRedditAtom(xml);
    expect(post).toMatchObject({ id: "zz9", title: "Hello & welcome", author: "someone", text: "Body text", url: "https://www.reddit.com/r/FUTMobile/comments/zz9/hello/" });
  });
});
