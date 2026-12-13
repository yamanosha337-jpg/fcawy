import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { squadOvr, type SquadSlot } from "@/lib/ovr";

export const Route = createFileRoute("/ovr-calculator")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FC Mobile 27 Squad OVR Calculator | FC Hub 27" },
      { name: "description", content: "Type your 11 players' OVR and rank to instantly get your FC Mobile squad OVR." },
      { property: "og:title", content: "FC Mobile 27 Squad OVR Calculator" },
      { property: "og:description", content: "Simple squad OVR calculator for FC Mobile 27." },
    ],
  }),
  component: OvrPage,
});

const empty = (): SquadSlot => ({ ovr: 0, rank: 0, altPenalty: 0 });

function OvrPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [xi, setXi] = useState<SquadSlot[]>(() => [...Array(11)].map(empty));
  const [badges, setBadges] = useState(0);
  const res = useMemo(() => squadOvr(xi, [], badges), [xi, badges]);
  const set = (i: number, patch: Partial<SquadSlot>) => setXi((a) => a.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const filled = xi.filter((s) => s.ovr > 0).length;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-5xl">{ar ? "حاسبة OVR" : "OVR Calculator"}</h1>
      <p className="text-muted-foreground">{ar ? "اكتب OVR كل لاعب من الـ 11 أساسي، واختار الرانك بتاعه (0 لو مش مترقي). النتيجة بتظهر فورًا." : "Type each starter's OVR and pick their rank (0 if not ranked up). The result updates instantly."}</p>
      <div className="sticky top-16 z-30 rounded-2xl border border-primary bg-background/95 p-4 text-center shadow-glow backdrop-blur">
        <div className="font-display text-7xl leading-none text-primary">{filled === 11 ? res.squadOvr : "—"}</div>
        <div className="text-sm text-muted-foreground">{filled === 11 ? (ar ? "OVR التشكيلة" : "Squad OVR") : (ar ? `املأ ${11 - filled} لاعب كمان` : `Fill ${11 - filled} more players`)}</div>
        {filled === 11 && <div className="mt-2 text-xs text-muted-foreground">{ar ? `عشان تزود نقطة: محتاج +${res.playerOvrNeeded} OVR إجمالي أو +${res.rankNeeded} رانك` : `Next point: +${res.playerOvrNeeded} total OVR or +${res.rankNeeded} ranks`}</div>}
      </div>
      <div className="space-y-2">
        {xi.map((s, i) => (
          <div key={i} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
            <span className="w-8 text-center font-bold text-muted-foreground">{i + 1}</span>
            <Input inputMode="numeric" value={s.ovr || ""} placeholder="OVR" className="h-10 w-24 text-center font-display text-xl"
              onChange={(e) => set(i, { ovr: Math.min(150, Number(e.target.value.replace(/\D/g, "")) || 0) })} />
            <span className="ms-auto text-xs text-muted-foreground">{ar ? "رانك" : "Rank"}</span>
            <select value={s.rank} onChange={(e) => set(i, { rank: Number(e.target.value) })} className="h-10 rounded-md border border-input bg-background px-2">
              {[0, 1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-3">
        <span>{ar ? "بادجات OVR" : "OVR badges"}</span>
        <select value={badges} onChange={(e) => setBadges(Number(e.target.value))} className="ms-auto h-10 rounded-md border border-input bg-background px-2">
          {[0, 1, 2, 3].map((b) => <option key={b} value={b}>+{b}</option>)}
        </select>
      </div>
      <Button variant="ghost" onClick={() => { setXi([...Array(11)].map(empty)); setBadges(0); }}>{ar ? "مسح الكل" : "Reset"}</Button>
    </div>
  );
}
