import { ExternalLink, Flame, Clock, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

const BASE = "https://www.reddit.com/r/FUTMobile";

/**
 * Reddit closed free access to its post data for third-party apps in 2026, so the posts cannot be listed here.
 * This tab opens the community directly instead.
 */
export function RedditFeed() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const links = [
    { href: `${BASE}/hot/`, icon: Flame, label: ar ? "الأشهر الآن" : "Hot now", hint: ar ? "البوستات اللي عليها تفاعل دلوقتي" : "Posts with the most activity" },
    { href: `${BASE}/new/`, icon: Clock, label: ar ? "الأحدث" : "Newest", hint: ar ? "آخر اللي اتنشر" : "Latest posts" },
    { href: `${BASE}/top/?t=week`, icon: Trophy, label: ar ? "أفضل الأسبوع" : "Top this week", hint: ar ? "أكتر بوستات اتصوّتت الأسبوع ده" : "Most upvoted this week" },
  ];
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <div className="rounded-3xl border border-border bg-card p-5">
        <p className="text-xs text-muted-foreground" dir="ltr">r/FUTMobile</p>
        <h2 className="mt-1 text-2xl">{ar ? "مجتمع FC Mobile على Reddit" : "The FC Mobile community on Reddit"}</h2>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">
          {ar
            ? "Reddit قفل في 2026 وصول التطبيقات لبوستاته، فمش هقدر أعرضها هنا جوا الموقع. اختار أي قسم وهيفتحلك المجتمع مباشرة."
            : "Reddit closed app access to its post data in 2026, so the posts cannot be shown inside this site. Pick a section to open the community directly."}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {links.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition hover:border-primary hover:shadow-glow">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><l.icon className="size-5" /></span>
            <span className="min-w-0 flex-1"><span className="block font-bold">{l.label}</span><span className="block text-sm text-muted-foreground">{l.hint}</span></span>
            <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
          </a>
        ))}
      </div>
      <div className="text-center">
        <Button asChild variant="outline"><a href={`${BASE}/`} target="_blank" rel="noopener noreferrer"><ExternalLink /> {ar ? "افتح r/FUTMobile" : "Open r/FUTMobile"}</a></Button>
      </div>
    </section>
  );
}
