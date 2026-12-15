import { createFileRoute } from "@tanstack/react-router";
import { RedditFeed } from "@/components/fc/RedditFeed";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/reddit")({
  head: () => ({ meta: [
    { title: "r/FUTMobile على Reddit | FC Hub 27" },
    { name: "description", content: "أحدث وأشهر بوستات مجتمع FC Mobile على Reddit في مكان واحد." },
    { property: "og:title", content: "r/FUTMobile على Reddit" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RedditPage,
});

function RedditPage() {
  const { t } = useI18n();
  return (
    <div className="space-y-5">
      <h1 className="text-5xl">{t("reddit")}</h1>
      <RedditFeed />
    </div>
  );
}
