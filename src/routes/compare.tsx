import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { compareStore, useCompare } from "@/lib/compare-store";
import { StatBars } from "@/components/fc/StatBars";
import { faceStats } from "@/components/fc/PlayerSheet";
import { programLabel } from "@/lib/fc-types";
import { ChevronUp, Plus, X } from "lucide-react";
import { PlayerPicker } from "@/components/fc/PlayerPicker";
import { PlayerArtwork, PlayerPlaystyles } from "@/components/fc/PlayerArtwork";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Compare FC Mobile 27 Players | FC Hub 27" },
      { name: "description", content: "Side-by-side comparison of FC Mobile 27 player stats, OVR and attributes." },
      { property: "og:title", content: "Compare FC Mobile 27 Players" },
      { property: "og:description", content: "Side-by-side FC Mobile player comparison." },
    ],
  }),
  component: ComparePage,
});

const ATTRS = ["acceleration", "sprintSpeed", "finishing", "shotPower", "longShot", "shortPassing", "longPassing", "vision", "dribbling", "ballControl", "agility", "reactions", "standingTackle", "slidingTackle", "marking", "strength", "stamina", "jumping"];

function ComparePage() {
  const { t, lang } = useI18n();
  const players = useCompare();
  const [open, setOpen] = useState<boolean | null>(null);
  const showPicker = open ?? players.length < 2;
  const ref = players[0];
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <h1 className="text-5xl">{t("compare")}</h1>
        <Button variant={showPicker ? "secondary" : "default"} className="ms-auto" onClick={() => setOpen(!showPicker)}>
          {showPicker ? <><ChevronUp /> {lang === "ar" ? "إخفاء البحث" : "Hide search"}</> : <><Plus /> {lang === "ar" ? "إضافة لاعب" : "Add player"}</>}
        </Button>
        {players.length > 0 && <Button variant="ghost" onClick={() => compareStore.clear()}>{t("clear")}</Button>}
      </div>
      {showPicker && <PlayerPicker />}
      {players.length === 0 && <p className="py-6 text-center text-muted-foreground">{t("pickTwo")}</p>}
      {ref && (
        <>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${players.length}, minmax(0, 1fr))` }}>
        {players.map((p, i) => (
          <div key={p.id} className="relative space-y-3 rounded-2xl border border-border bg-gradient-card p-3">
            <Button size="icon" variant="secondary" className="absolute end-2 top-2 z-10" onClick={() => compareStore.remove(p.id)} aria-label="remove"><X className="size-4" /></Button>
            <PlayerArtwork player={p} className="mx-auto max-w-48" />
            <div className="text-center">
              <div className="font-display text-4xl text-primary">{p.ovr} <span className="text-xl text-foreground">{p.position}</span></div>
              <div className="font-display text-2xl leading-none">{p.playerName}</div>
              <div className="text-[10px] text-muted-foreground">{programLabel(p.program)}</div>
            </div>
            <PlayerPlaystyles player={p} />
            {(p.upgradeRank || p.upgradeTraining) ? <p className="text-center text-xs text-muted-foreground">{t("rank")}: {p.upgradeRank ?? 0} · {t("training")}: {p.upgradeTraining ?? 0} · {t("approx")}</p> : null}
            <StatBars compact stats={faceStats(p)} position={p.position} compareTo={i > 0 ? faceStats(ref) : undefined} />
          </div>
        ))}
      </div>
      {players.every((p) => p.attributes && !p.upgradeRank && !p.upgradeTraining) && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <tbody>
              {ATTRS.map((a) => {
                const vals = players.map((p) => p.attributes?.[a] ?? 0);
                const max = Math.max(...vals);
                return (
                  <tr key={a} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 capitalize text-muted-foreground">{a.replace(/([A-Z])/g, " $1")}</td>
                    {vals.map((v, i) => (
                      <td key={i} className={v === max ? "px-3 py-2 text-center font-bold text-primary" : "px-3 py-2 text-center"}>{v}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
        </>
      )}
    </div>
  );
}
