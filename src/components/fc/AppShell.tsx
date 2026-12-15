import { useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Home, Users, Ticket, Bot, Flame, Newspaper, Languages, ArrowLeftRight, MessagesSquare } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { listCodes } from "@/lib/fc.functions";
import { detectNewCodes, notify } from "@/lib/code-alerts";
import { Button } from "@/components/ui/button";

export const codesQuery = { queryKey: ["codes"], queryFn: () => listCodes(), staleTime: 5 * 60_000 };

const NAV = [
  { to: "/", icon: Home, key: "home" },
  { to: "/players", icon: Users, key: "players" },
  { to: "/compare", icon: ArrowLeftRight, key: "compare" },
  { to: "/codes", icon: Ticket, key: "codes" },
  { to: "/coach", icon: Bot, key: "coach" },
  { to: "/leaks", icon: Flame, key: "leaks" },
  { to: "/reddit", icon: MessagesSquare, key: "reddit" },
  { to: "/news", icon: Newspaper, key: "news" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { data } = useQuery({ ...codesQuery, refetchInterval: 10 * 60_000 });

  useEffect(() => {
    if (!data) return;
    const fresh = detectNewCodes(data);
    for (const c of fresh) {
      toast.success(`${t("newCode")} ${c.code}`, { description: c.reward });
      notify(`${t("newCode")} ${c.code}`, c.reward);
    }
  }, [data, t]);

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/" className="font-display text-3xl leading-none text-gradient-primary">FC HUB 27</Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }}
                className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground">
                {t(n.key)}
              </Link>
            ))}
          </nav>
          <Button variant="outline" size="sm" className="ms-auto" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
            <Languages /> {lang === "ar" ? "EN" : "عربي"}
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-8 border-t border-border bg-background/95 backdrop-blur md:hidden">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }}
            className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-muted-foreground data-[status=active]:text-primary">
            <n.icon className="size-5" />
            {t(n.key)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
