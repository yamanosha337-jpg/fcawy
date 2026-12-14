import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import hero from "@/assets/stadium-hero.jpg";
import { useI18n } from "@/lib/i18n";
import { codesQuery } from "@/components/fc/AppShell";
import { CodeRow } from "@/components/fc/CodeRow";
import { listPlayers } from "@/lib/fc.functions";
import { PlayerCard } from "@/components/fc/PlayerCard";
import { PlayerSheet } from "@/components/fc/PlayerSheet";
import type { Player } from "@/lib/fc-types";
import { Bot, Calculator, Ticket, Users } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FC Hub 27 — FC Mobile players, codes & AI coach" },
      { name: "description", content: "Everything for FC Mobile 27: player database, comparisons, redeem codes, OVR calculator and an AI squad coach." },
      { property: "og:title", content: "FC Hub 27 — your FC Mobile companion" },
      { property: "og:description", content: "Players, codes, OVR calculator and an AI squad coach for FC Mobile 27." },
    ],
  }),
  component: Index,
});

function Index() {
  const { t, lang } = useI18n();
  const [sel, setSel] = useState<Player | null>(null);
  const codes = useQuery(codesQuery);
  const latest = useQuery({ queryKey: ["latest"], queryFn: () => listPlayers({ data: { offset: 0 } }) });
  const shownCodes = (codes.data?.filter((c) => c.active).length ? codes.data.filter((c) => c.active) : codes.data?.slice(0, 2)) ?? [];
  const tiles = [
    { to: "/players", icon: Users, label: t("players") },
    { to: "/codes", icon: Ticket, label: t("codes") },
    { to: "/coach", icon: Bot, label: t("coach") },
    { to: "/ovr-calculator", icon: Calculator, label: t("ovrCalc") },
  ] as const;

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-border">
        <img src={hero} alt="" width={1600} height={640} className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="relative bg-gradient-to-t from-background via-background/60 to-transparent px-5 pb-6 pt-14 md:px-10 md:pb-8 md:pt-36">
          <h1 className="text-5xl leading-none md:text-8xl"><span className="text-gradient-primary">FC MOBILE 27</span></h1>
          <p className="mt-2 max-w-xl text-base md:text-lg">
            {lang === "ar" ? "كل اللي محتاجه في مكان واحد: لاعبين، مقارنات، أكواد، وكوتش ذكي يحلل تشكيلتك." : "Everything in one place: players, comparisons, codes and an AI coach that reads your squad."}
          </p>
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((x) => (
          <Link key={x.to} to={x.to} className="flex items-center gap-2.5 rounded-2xl border border-border bg-gradient-card p-3 transition hover:border-primary hover:shadow-glow md:gap-3 md:p-4">
            <x.icon className="size-6 shrink-0 text-primary md:size-7" /><span className="min-w-0 truncate font-display text-xl md:text-2xl">{x.label}</span>
          </Link>
        ))}
      </section>
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl">{t("codes")}</h2>
          <Link to="/codes" className="text-sm text-primary">{t("seeAll")}</Link>
        </div>
        {codes.data && !codes.data.some((c) => c.active) && <p className="text-sm text-muted-foreground">{t("noActive")}</p>}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{shownCodes.map((c) => <CodeRow key={c.code} code={c} />)}</div>
      </section>
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl">{t("latestCards")}</h2>
          <Link to="/players" className="text-sm text-primary">{t("seeAll")}</Link>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {latest.data?.players.slice(0, 12).map((p) => <PlayerCard key={p.id} player={p} onClick={() => setSel(p)} />)}
        </div>
      </section>
      <PlayerSheet player={sel} onClose={() => setSel(null)} />
    </div>
  );
}
