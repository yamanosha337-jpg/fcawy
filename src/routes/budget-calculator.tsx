import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { listPlayers } from "@/lib/fc.functions";
import { budgetSummary, type BudgetItem } from "@/lib/budget";
import { cn } from "@/lib/utils";
import { Plus, X } from "lucide-react";

export const Route = createFileRoute("/budget-calculator")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FC Mobile 27 Shards Budget Calculator | FC Hub 27" },
      { name: "description", content: "Enter your shards budget, pick players to buy and see what is left or how many shards you still need." },
      { property: "og:title", content: "FC Mobile 27 Shards Budget Calculator" },
      { property: "og:description", content: "Plan Star Signing buys within your shards budget." },
    ],
  }),
  component: BudgetPage,
});

const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

function BudgetPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [budget, setBudget] = useState(0);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<BudgetItem[]>([]);
  const { data, isFetching } = useQuery({
    queryKey: ["budget-search", q],
    queryFn: () => listPlayers({ data: { q } }),
    enabled: q.trim().length >= 2,
  });
  const res = budgetSummary(budget, items);
  const fmt = (n: number) => n.toLocaleString("en-US");

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-5xl">{ar ? "حاسبة الميزانية" : "Budget Calculator"}</h1>
      <div className="space-y-1">
        <label className="text-sm">{ar ? "ميزانيتك بالـ Shards" : "Your budget in Shards"}</label>
        <Input inputMode="numeric" value={budget || ""} placeholder="0" className="h-12 font-display text-2xl" onChange={(e) => setBudget(num(e.target.value))} />
      </div>
      <div className={cn("sticky top-16 z-30 grid grid-cols-2 gap-3 rounded-2xl border bg-background/95 p-4 text-center backdrop-blur", res.over ? "border-destructive" : "border-primary")}>
        <div>
          <div className={cn("font-display text-4xl", res.over ? "text-destructive" : "text-primary")}>{fmt(res.total)}</div>
          <div className="text-xs text-muted-foreground">{ar ? "إجمالي السعر" : "Total cost"}</div>
        </div>
        <div>
          <div className={cn("font-display text-4xl", res.over ? "text-destructive" : "text-primary")} dir="ltr">{res.over ? `-${fmt(res.overBy)}` : fmt(res.remaining)}</div>
          <div className={cn("text-xs", res.over ? "text-destructive" : "text-muted-foreground")}>{res.over ? (ar ? "زيادة محتاجها" : "Extra needed") : (ar ? "المتبقي" : "Remaining")}</div>
        </div>
      </div>
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
              <span className="flex-1 truncate font-semibold">{it.name}</span>
              <Input inputMode="numeric" value={it.price || ""} placeholder={ar ? "السعر" : "Price"} className={cn("h-9 w-28 text-center", res.over && "text-destructive")}
                onChange={(e) => setItems((a) => a.map((x) => (x.id === it.id ? { ...x, price: num(e.target.value) } : x)))} />
              <Button size="icon" variant="ghost" aria-label="remove" onClick={() => setItems((a) => a.filter((x) => x.id !== it.id))}><X /></Button>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? "ابحث عن لاعب عايز تشتريه..." : "Search a player to buy..."} />
        {isFetching && <p className="text-sm text-muted-foreground">…</p>}
        {q.trim().length >= 2 && data?.players.slice(0, 15).map((p) => {
          const added = items.some((x) => x.id === p.id);
          return (
            <button key={p.id} type="button" disabled={added}
              onClick={() => setItems((a) => [...a, { id: p.id, name: `${p.playerName} ${p.ovr} ${p.position}`, price: p.starSigningBuyPrice ?? 0 }])}
              className="flex w-full items-center gap-2 rounded-xl border border-border bg-card p-2 text-start disabled:opacity-50">
              <Plus className="size-4" />
              <span className="flex-1 truncate">{p.playerName} <b>{p.ovr}</b> {p.position}</span>
              <span className="text-sm text-muted-foreground">{p.starSigningBuyPrice ? `${fmt(p.starSigningBuyPrice)} shards` : (ar ? "اكتب السعر" : "enter price")}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
