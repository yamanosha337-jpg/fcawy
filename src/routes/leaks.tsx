import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { listLeaks } from "@/lib/leaks.functions";
import type { LeakPost } from "@/lib/leaks";
import { ExternalLink, Play, RefreshCw } from "lucide-react";

const leaksQuery = queryOptions({
  queryKey: ["madridistaa-leaks"],
  queryFn: () => listLeaks({ data: { force: false } }),
  staleTime: 10 * 60_000,
  refetchInterval: 15 * 60_000,
});

export const Route = createFileRoute("/leaks")({
  // Start loading but do not wait: the page opens at once and shows placeholders until the feed arrives.
  loader: ({ context }) => { void context.queryClient.prefetchQuery(leaksQuery); },
  head: () => ({ meta: [
    { title: "أحدث تسريبات MadridistaaFC | FC Hub 27" },
    { name: "description", content: "أحدث بوستات MadridistaaFC على X تلقائيًا: تسريبات FC Mobile بالنصوص والصور ومعاينات الفيديو." },
    { property: "og:title", content: "أحدث تسريبات MadridistaaFC" },
    { property: "og:description", content: "تابع بوستات التسريبات والصور والفيديوهات فور نزولها في فيد واحد." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  errorComponent: ({ error }) => <p role="alert" className="text-destructive">{error instanceof Error ? error.message : String(error)}</p>,
  notFoundComponent: () => <p>No leaks found.</p>,
  component: LeaksPage,
});

function PostCard({ post, ar }: { post: LeakPost; ar: boolean }) {
  const date = post.createdAt ? new Intl.DateTimeFormat(ar ? "ar-EG" : "en", { dateStyle: "medium" }).format(new Date(post.createdAt)) : "";
  return (
    <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{post.repost ? (ar ? "إعادة نشر" : "Repost") : (ar ? "تسريب" : "Leak")}</span>
          <time className="ms-auto text-xs text-muted-foreground" dateTime={post.createdAt}>{date}</time>
        </div>
        {post.text && <p dir="auto" className="mt-4 whitespace-pre-wrap break-words font-sans text-lg font-semibold leading-8">{post.text}</p>}
        {post.author !== "@MadridistaaFC" && <p className="mt-2 text-xs text-muted-foreground" dir="ltr">{ar ? "بوست من" : "Post by"} {post.author}</p>}
      </div>
      {post.images.length > 0 && (
        <a href={post.url} target="_blank" rel="noopener noreferrer" className={`mx-4 mb-4 grid gap-2 overflow-hidden sm:mx-5 sm:mb-5 ${post.images.length > 1 ? "grid-cols-2" : ""}`} aria-label={ar ? "افتح البوست الأصلي على X" : "Open the original post on X"}>
          {post.images.map((image, index) => (
            <span key={image} className="relative block overflow-hidden rounded-2xl border border-border bg-muted">
              <img src={image} alt={ar ? `صورة البوست ${index + 1}` : `Post image ${index + 1}`} loading="lazy" className={`w-full object-cover ${post.images.length === 1 ? "max-h-[36rem]" : "aspect-square"}`} />
              {post.hasVideo && index === 0 && <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-background/85 text-foreground shadow-lg"><Play className="fill-current" /></span>}
            </span>
          ))}
        </a>
      )}
      <div className="border-t border-border px-4 py-3 sm:px-5">
        <Button asChild variant="link" className="h-auto px-0 font-semibold">
          <a href={post.url} target="_blank" rel="noopener noreferrer"><ExternalLink /> {ar ? "افتح البوست على X" : "Open post on X"}</a>
        </Button>
      </div>
    </article>
  );
}

function LeaksPage() {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const { data, isLoading } = useQuery(leaksQuery);
  const queryClient = useQueryClient();
  const refreshLeaks = useServerFn(listLeaks);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const result = await refreshLeaks({ data: { force: true } });
      queryClient.setQueryData(leaksQuery.queryKey, result);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-5xl">{t("leaks")}</h1>
          <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
            {ar ? <>كل اللي بينزل على حساب <b className="text-primary" dir="ltr">@MadridistaaFC</b> — صور وفيديوهات وكروت جديدة، أول ما ينزل بوست.</> : <>Everything posted by <b className="text-primary" dir="ltr">@MadridistaaFC</b> — images, videos and new cards as soon as a post appears.</>}
          </p>
        </div>
        <Button variant="secondary" disabled={refreshing} onClick={() => void refresh()}>
          <RefreshCw className={refreshing ? "animate-spin" : ""} /> {ar ? "تحديث" : "Refresh"}
        </Button>
      </div>

      <section className="mx-auto max-w-2xl space-y-4" aria-busy={refreshing}>
        <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="font-sans text-xl font-bold">MadridistaaFC</h2>
            <p className="text-sm text-muted-foreground" dir="ltr">@MadridistaaFC · X</p>
          </div>
          <span className="text-xs text-muted-foreground">{ar ? "تحديث تلقائي كل 15 دقيقة" : "Auto-refresh every 15 minutes"}</span>
        </div>

        {isLoading && [...Array(3)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-3xl bg-muted" />)}
        {data?.error && <p role="status" className="rounded-xl border border-border bg-muted p-3 text-sm text-muted-foreground">{ar ? "المصدر مش متاح دلوقتي. جرّب تحديث بعد شوية." : "The source is unavailable right now. Try refreshing shortly."}</p>}
        {!isLoading && (data?.posts.length ?? 0) === 0 ? (
          <div className="rounded-3xl border border-dashed border-border py-12 text-center">
            <p className="text-muted-foreground">{ar ? "مفيش بوستات متاحة دلوقتي." : "No posts are available right now."}</p>
            <Button variant="outline" className="mt-4" disabled={refreshing} onClick={() => void refresh()}><RefreshCw /> {ar ? "حاول تاني" : "Try again"}</Button>
          </div>
        ) : data?.posts.map((post) => <PostCard key={post.id} post={post} ar={ar} />)}
      </section>
    </div>
  );
}
