import { describe, expect, it } from "vitest";
import { parseLeaksFeed } from "./leaks";

const feed = `<?xml version="1.0"?><rss xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<item><title>Positions rewritten. &amp; rules broken.</title><dc:creator>@MadridistaaFC</dc:creator>
<description><![CDATA[<p>Positions rewritten &amp; rules broken.</p><img src="http://nitter.mie.foundation/pic/media%2Fabc.jpg" /><img src="http://nitter.mie.foundation/pic/media%2Fabc.jpg" />]]></description>
<pubDate>Fri, 04 Dec 2026 11:55:36 GMT</pubDate><guid>2128820510993850490</guid><link>http://nitter.mie.foundation/MadridistaaFC/status/2128820510993850490#m</link></item>
<item><title>RT by @MadridistaaFC: Upcoming exchanges!</title><dc:creator>@FCMHub</dc:creator>
<description><![CDATA[<p>Upcoming exchanges!</p><a href="http://nitter.mie.foundation/FCMHub/status/99"><br>Video<br><img src="http://nitter.mie.foundation/pic/media%2Fvideo.jpg" /></a>]]></description>
<pubDate>Thu, 03 Dec 2026 06:28:56 GMT</pubDate><guid>2128375917324214482</guid><link>http://nitter.mie.foundation/FCMHub/status/2128375917324214482#m</link></item>
</channel></rss>`;

describe("X leaks feed", () => {
  it("extracts real text, secure unique images, dates and original X links", () => {
    const posts = parseLeaksFeed(feed);
    expect(posts).toHaveLength(2);
    expect(posts[0]).toMatchObject({
      id: "2128820510993850490",
      text: "Positions rewritten. & rules broken.",
      images: ["https://nitter.mie.foundation/pic/media%2Fabc.jpg"],
      url: "https://x.com/MadridistaaFC/status/2128820510993850490",
      repost: false,
    });
  });

  it("keeps reposts and video previews without labelling them as original posts", () => {
    const post = parseLeaksFeed(feed)[1];
    expect(post?.text).toBe("Upcoming exchanges!");
    expect(post?.repost).toBe(true);
    expect(post?.hasVideo).toBe(true);
    expect(post?.url).toBe("https://x.com/FCMHub/status/2128375917324214482");
  });
});
