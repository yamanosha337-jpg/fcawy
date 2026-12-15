import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowBigUp, ExternalLink, MessageCircle, Play, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { listReddit } from "@/lib/reddit.functions";
import type { RedditPost, RedditSort } from "@/lib/reddit";

const redditQuery = (sort: RedditSort) => queryOptions({
  queryKey: ["reddit-futmobile", sort],
  queryFn: () => listReddit({ data: { sort, force: false } }),
  staleTime: 5 * 60_000,
  refetchInterval: 10 * 60_000,
});

export const Route = createFileRoute("/reddit")({
  loader: ({ context }) => context.queryClient.ensureQueryData(redditQuery("hot")),
  head: () => ({ meta: [
    { title: "r/FUTMobile على Reddit | FC Hub 27" },
    { name: "description", content: "أحدث وأشهر بوستات مجتمع FC Mobile على Reddit في مكان واحد." },
    { property: "og:title", content: "r/FUTMobile على Reddit" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  errorComponent: ({ error }) => <p role="alert" className="text-destructive">{error instanceof Error ? error.message : String(error)}</p>,
  component: RedditPage,
});

function ago(iso: string, ar: boolean) {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(ar ? "ar-EG" : "en", { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  return rtf.format(0, "second");
}

const compact = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : String(n));

function PostCard({ post, ar }: { post: RedditPost; ar: boolean }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {post.flair && <span className="rounded-full bg-primary/10 px-2.5 py-1 font-bold text-primary">{post.flair}</span>}
          <span dir="ltr">u/{post.author}</span>
          <time className="ms-auto" dateTime={post.createdAt}>{ago(post.createdAt, ar)}</time>
        </div>
        <h2 dir="auto" className="break-words font-sans text-lg font-bold leading-7">{post.title}</h2>
        {post.text && <p dir="auto" className="line-clamp-4 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">{post.text}</p>}
      </div>
      {post.image && (
        <a href={post.url} target="_blank" rel="noopener noreferrer" className="relative mx-4 mb-4 block overflow-hidden rounded-2xl border border-border bg-muted sm:mx-5" aria-label={ar ? "افتح البوست على Reddit" : "Open post on Reddit"}>
          <img src={post.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-[28rem] w-full object-cover" />
          {post.isVideo && <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-background/85 shadow-lg"><Play className="fill-current" /></span>}
        </a>
      )}
      <div className="flex items-center gap-4 border-t border-border px-4 py-3 text-sm sm:px-5">
        {post.score > 0 && <span className="inline-flex items-center gap-1 font-semibold" dir="ltr"><ArrowBigUp className="size-5 text-primary" />{compact(post.score)}</span>}
        {post.comments > 0 && <span className="inline-flex items-center gap-1 text-muted-foreground" dir="ltr"><MessageCircle className="size-4" />{compact(post.comments)}</span>}
        <Button asChild variant="link" className="ms-auto h-auto px-0 font-semibold">
          <a href={post.url} target="_blank" rel="noopener noreferrer"><ExternalLink /> {ar ? "افتح على Reddit" : "Open on Reddit"}</a>
        </Button>
      </div>
    </article>
  );
}

function RedditPage() {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [sort, setSort] = useState<RedditSort>("hot");
  const { data, isLoading } = useQuery(redditQuery(sort));
  const queryClient = useQueryClient();
  const refreshFeed = useServerFn(listReddit);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try {
      queryClient.setQueryData(redditQuery(sort).queryKey, await refreshFeed({ data: { sort, force: true } }));
    } finally {
      setRefreshing(false);
    }
  };
  const tabs: { key: RedditSort; label: string }[] = [
    { key: "hot", label: ar ? "الأشهر" : "Hot" },
    { key: "new", label: ar ? "الأحدث" : "New" },
    { key: "top", label: ar ? "أفضل الأسبوع" : "Top week" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-5xl">{t("reddit")}</h1>
          <p className="mt-2 text-muted-foreground" dir="ltr">r/FUTMobile</p>
        </div>
        <Button variant="secondary" disabled={refreshing} onClick={() => void refresh()}>
          <RefreshCw className={refreshing ? "animate-spin" : ""} /> {ar ? "تحديث" : "Refresh"}
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {tabs.map((x) => (
          <Button key={x.key} role="tab" aria-selected={sort === x.key} size="sm" variant={sort === x.key ? "default" : "secondary"} className="shrink-0" onClick={() => setSort(x.key)}>{x.label}</Button>
        ))}
      </div>

      <section className="mx-auto max-w-2xl space-y-4" aria-busy={isLoading || refreshing}>
        {data?.error && <p role="status" className="rounded-xl border border-border bg-muted p-3 text-sm text-muted-foreground">{ar ? "ريديت مش متاح دلوقتي. جرّب تحديث بعد شوية، أو افتح المجتمع مباشرة." : "Reddit is not available right now. Try again shortly, or open the community directly."}</p>}
        {isLoading && [...Array(3)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-3xl bg-muted" />)}
        {data && data.posts.length === 0 && !isLoading && (
          <div className="rounded-3xl border border-dashed border-border py-12 text-center">
            <p className="text-muted-foreground">{ar ? "مفيش بوستات متاحة دلوقتي." : "No posts are available right now."}</p>
            <Button asChild variant="outline" className="mt-4"><a href="https://www.reddit.com/r/FUTMobile/" target="_blank" rel="noopener noreferrer"><ExternalLink /> {ar ? "افتح r/FUTMobile" : "Open r/FUTMobile"}</a></Button>
          </div>
        )}
        {data?.posts.map((post) => <PostCard key={post.id} post={post} ar={ar} />)}
        <p className="pt-2 text-center text-xs text-muted-foreground">{ar ? "المحتوى من Reddit ولأصحابه. بتتحدث تلقائياً كل 10 دقايق." : "Content belongs to Reddit and its authors. Refreshes every 10 minutes."}</p>
      </section>
    </div>
  );
}
