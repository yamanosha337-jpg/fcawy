import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Check, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listPlayers } from "@/lib/fc.functions";
import { useI18n } from "@/lib/i18n";
import { compareStore, useCompare } from "@/lib/compare-store";
import { PlayerCard } from "./PlayerCard";

const POSITIONS = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST"];
const OVR_STEPS = [115, 120, 125];
const MAX = 3;

/** Search and filter players right inside the compare page; tap a card to add or remove it. */
export function PlayerPicker() {
  const { t, lang } = useI18n();
  const picked = useCompare();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [position, setPosition] = useState<string | undefined>();
  const [minOvr, setMinOvr] = useState<number | undefined>();
  useEffect(() => { const id = setTimeout(() => setDq(q), 350); return () => clearTimeout(id); }, [q]);

  const query = useInfiniteQuery({
    queryKey: ["picker", dq, position, minOvr],
    queryFn: ({ pageParam }) => listPlayers({ data: { q: dq, position, minOvr, offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      if (dq.trim().length >= 2) return undefined;
      const loaded = pages.reduce((s, p) => s + p.players.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
  });
  const players = (query.data?.pages.flatMap((p) => p.players) ?? []).filter((p) => !minOvr || p.ovr >= minOvr);

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl">{lang === "ar" ? "ضيف لاعبين للمقارنة" : "Add players to compare"}</h2>
        <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary">{picked.length}/{MAX}</span>
      </div>
      <div className="relative">
        <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-11 ps-10 text-base" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Button size="sm" variant={!position ? "default" : "secondary"} className="shrink-0" onClick={() => setPosition(undefined)}>{t("allPositions")}</Button>
        {POSITIONS.map((p) => (
          <Button key={p} size="sm" variant={position === p ? "default" : "secondary"} className="shrink-0" onClick={() => setPosition(p)}>{p}</Button>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Button size="sm" variant={!minOvr ? "default" : "secondary"} className="shrink-0" onClick={() => setMinOvr(undefined)}>{lang === "ar" ? "كل الأوفر" : "Any OVR"}</Button>
        {OVR_STEPS.map((v) => (
          <Button key={v} size="sm" variant={minOvr === v ? "default" : "secondary"} className="shrink-0" onClick={() => setMinOvr(v)}>{v}+</Button>
        ))}
      </div>
      {picked.length >= MAX && (
        <p className="text-xs text-muted-foreground">{lang === "ar" ? "وصلت للحد الأقصى (3). إضافة لاعب جديد هتشيل أقدم واحد." : "Max 3 players. Adding another replaces the oldest."}</p>
      )}
      {query.isError && <p className="text-destructive">{t("error")}</p>}
      <div className="grid max-h-[55dvh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6">
        {players.map((p) => {
          const on = picked.some((c) => c.id === p.id);
          return (
            <div key={p.id} className="relative flex min-w-0">
              <PlayerCard player={p} selected={on} className="w-full" onClick={() => compareStore.toggle(p)} />
              {on && <span className="pointer-events-none absolute end-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow"><Check className="size-3.5" /></span>}
            </div>
          );
        })}
        {query.isLoading && [...Array(9)].map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />)}
      </div>
      {!query.isLoading && players.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{lang === "ar" ? "مفيش نتايج. جرّب اسم تاني أو شيل الفلتر." : "No results. Try another name or clear a filter."}</p>}
      {query.hasNextPage && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
            {query.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </section>
  );
}
