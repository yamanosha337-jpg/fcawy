import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { listShorts } from "@/lib/fc.functions";
import { RedditFeed } from "@/components/fc/RedditFeed";
import { ExternalLink, Play } from "lucide-react";

export const Route = createFileRoute("/news")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FC Mobile 27 News Feed | FC Hub 27" },
      { name: "description", content: "FC Mobile news from Facebook pages and the latest YouTube Shorts reviews in one feed." },
      { property: "og:title", content: "FC Mobile 27 News Feed" },
      { property: "og:description", content: "Facebook posts and YouTube Shorts about FC Mobile." },
    ],
  }),
  component: NewsPage,
});

const FB_PAGES = [
  { name: "FC SUPER", href: "https://www.facebook.com/FCSUPER1" },
  { name: "FC Mobile News", href: "https://www.facebook.com/profile.php?id=61583435510082" },
];

function NewsPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState("shorts");
  const shorts = useQuery({ queryKey: ["shorts"], queryFn: () => listShorts(), staleTime: 15 * 60_000 });

  return (
    <div className="space-y-5">
      <h1 className="text-5xl">{t("news")}</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="shorts">{t("shorts")}</TabsTrigger>
          <TabsTrigger value="fb">{t("facebook")}</TabsTrigger>
          <TabsTrigger value="reddit">{t("reddit")}</TabsTrigger>
        </TabsList>
        <TabsContent value="reddit" className="mt-4"><RedditFeed /></TabsContent>
        <TabsContent value="shorts" className="mt-4">
          {shorts.isError && <p className="text-destructive">{t("error")}</p>}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shorts.data?.map((s) => (
              <div key={s.id} className="overflow-hidden rounded-xl border border-border bg-card">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="group relative block">
                  <img src={s.thumbnail} alt={s.title} loading="lazy" className="aspect-[9/14] w-full object-cover"
                    onError={(e) => { e.currentTarget.src = `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`; }} />
                  <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-90 transition group-hover:scale-110"><Play /></span>
                </a>
                <div className="space-y-1 p-2">
                  <p className="line-clamp-2 text-sm font-semibold">{s.title}</p>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-primary underline" dir="ltr">{s.url}</a>
                </div>
              </div>
            ))}
            {shorts.isLoading && [...Array(8)].map((_, i) => <div key={i} className="aspect-[9/14] animate-pulse rounded-xl bg-muted" />)}
          </div>
        </TabsContent>
        <TabsContent value="fb" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {FB_PAGES.map((p) => (
              <div key={p.href} className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="flex items-center justify-between p-3">
                  <b>{p.name}</b>
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="text-primary"><ExternalLink className="size-4" /></a>
                </div>
                <iframe
                  title={p.name}
                  src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(p.href)}&tabs=timeline&width=500&height=800&small_header=true&adapt_container_width=true&hide_cover=false`}
                  className="h-[800px] w-full border-0 bg-foreground"
                  loading="lazy"
                  allow="encrypted-media; clipboard-write; picture-in-picture; web-share"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <p className="flex-1 text-sm text-muted-foreground">{t("groupNote")}</p>
            <Button asChild variant="outline"><a href="https://www.facebook.com/groups/2624821117667745" target="_blank" rel="noopener noreferrer"><ExternalLink /> {t("openGroup")}</a></Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
