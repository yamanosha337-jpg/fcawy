import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listPlayers } from "@/lib/fc.functions";
import type { Player } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { PlayerCard } from "@/components/fc/PlayerCard";
import { PlayerSheet } from "@/components/fc/PlayerSheet";
import { useCompare } from "@/lib/compare-store";
import { Search } from "lucide-react";

export const Route = createFileRoute("/players")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FC Mobile 27 Players Database | FC Hub 27" },
      { name: "description", content: "Search every FC Mobile 27 card with full stats, Star Signing prices and a max upgrade simulator." },
      { property: "og:title", content: "FC Mobile 27 Players Database" },
      { property: "og:description", content: "Search, compare and max out FC Mobile 27 cards." },
    ],
  }),
  component: PlayersPage,
});

const POSITIONS = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST"];

function PlayersPage() {
  const { t } = useI18n();
  const compare = useCompare();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [position, setPosition] = useState<string | undefined>();
  const [selected, setSelected] = useState<Player | null>(null);
  useEffect(() => { const id = setTimeout(() => setDq(q), 350); return () => clearTimeout(id); }, [q]);

  const query = useInfiniteQuery({
    queryKey: ["players", dq, position],
    queryFn: ({ pageParam }) => listPlayers({ data: { q: dq, position, offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      if (dq.trim().length >= 2) return undefined;
      const loaded = pages.reduce((s, p) => s + p.players.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
  });
  const players = query.data?.pages.flatMap((p) => p.players) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-5xl">{t("players")}</h1>
        <Button asChild variant={compare.length > 0 ? "default" : "secondary"} className="ms-auto"><Link to="/compare">{t("compare")}{compare.length > 0 ? ` (${compare.length})` : ""}</Link></Button>
      </div>
      <div className="relative">
        <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-12 ps-10 text-base" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Button size="sm" variant={!position ? "default" : "secondary"} onClick={() => setPosition(undefined)}>{t("allPositions")}</Button>
        {POSITIONS.map((p) => (
          <Button key={p} size="sm" variant={position === p ? "default" : "secondary"} onClick={() => setPosition(p)}>{p}</Button>
        ))}
      </div>
      {query.isError && <p className="text-destructive">{t("error")}</p>}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {players.map((p) => (
          <PlayerCard key={p.id} player={p} onClick={() => setSelected(p)} selected={compare.some((c) => c.id === p.id)} />
        ))}
        {query.isLoading && [...Array(12)].map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />)}
      </div>
      {query.hasNextPage && (
        <div className="text-center">
          <Button variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
            {query.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
      <PlayerSheet player={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
