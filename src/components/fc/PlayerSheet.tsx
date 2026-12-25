import type { ReactNode } from "react";
import { ShardAmount, TradeStatus } from "./TradeBadges";
import { faceStats } from "@/lib/face-stats";
import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { getPlayerDetail } from "@/lib/fc.functions";
import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import type { Player } from "@/lib/fc-types";
import { programLabel } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { compareStore, useCompare } from "@/lib/compare-store";
import { MAX_RANK, MAX_TRAINING, upgradePlayer } from "@/lib/ovr";
import { StatBars } from "./StatBars";
import { ArrowLeftRight, Zap } from "lucide-react";
import { PlayerArtwork, PlayerPlaystyles } from "./PlayerArtwork";
import { AskCoachButton } from "./AskCoachButton";
import { PlayerAnalysis } from "./PlayerAnalysis";

export { faceStats };

export function PlayerSheet({ player, onClose }: { player: Player | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const compare = useCompare();
  const [rank, setRank] = useState(0);
  const [training, setTraining] = useState(0);
  useEffect(() => { setRank(0); setTraining(0); }, [player?.id]);
  const { data: detail } = useQuery({
    queryKey: ["player-detail", player?.id],
    queryFn: () => getPlayerDetail({ data: { id: player?.id ?? 0 } }),
    enabled: !!player,
    staleTime: 30 * 60_000,
  });
  const isOpen = !!player;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const prevState = window.history.state && typeof window.history.state === "object" ? window.history.state : {};
    window.history.pushState({ ...prevState, fcawyPlayerSheet: true }, "");
    pushedRef.current = true;
    const onPopState = () => {
      if (!pushedRef.current) return;
      pushedRef.current = false;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      pushedRef.current = false;
    };
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (pushedRef.current && typeof window !== "undefined") {
      pushedRef.current = false;
      window.history.back();
    }
    onCloseRef.current();
  }, []);

  if (!player) return null;
  const base = faceStats(player);
  const up = upgradePlayer(player.ovr, base, rank, training, player.position);
  const inCompare = compare.some((p) => p.id === player.id);

  return (
    <Sheet open={!!player} onOpenChange={(o) => !o && handleClose()}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-3xl border-border bg-background">
        <SheetHeader>
          <SheetTitle className="font-display text-3xl">{player.fullName || player.playerName}</SheetTitle>
        </SheetHeader>
        <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 px-4 pb-8 md:grid-cols-[220px_1fr]">
          <div className="relative rounded-2xl bg-gradient-card p-3">
            <PlayerArtwork player={detail?.playstyleIcons?.length ? { ...player, playstyleIcons: detail.playstyleIcons } : player} ovr={up.ovr} />
            <div className="mt-2 flex flex-wrap justify-center gap-1">
              <Badge variant="secondary">{programLabel(player.program)}</Badge>
              {player.altPositions?.map((a) => <Badge key={a} variant="outline">{a}</Badge>)}
            </div>
            <div className="mt-3"><PlayerPlaystyles player={player} names={detail?.playstyleNames} /></div>
            {detail && detail.traitNames.length > 0 && (
              <ul aria-label="Traits" className="mt-2 flex flex-wrap justify-center gap-1">
                {detail.traitNames.map((n) => <li key={n} className="rounded border border-border bg-muted px-1.5 py-1 text-[10px] font-semibold">{n}</li>)}
              </ul>
            )}
          </div>
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Button variant={inCompare ? "secondary" : "default"} onClick={() => compareStore.add({ ...player, ovr: up.ovr, stats1: up.stats[0] ?? player.stats1, stats2: up.stats[1] ?? player.stats2, stats3: up.stats[2] ?? player.stats3, stats4: up.stats[3] ?? player.stats4, stats5: up.stats[4] ?? player.stats5, stats6: up.stats[5] ?? player.stats6, upgradeRank: rank, upgradeTraining: training })}>
                <ArrowLeftRight /> {inCompare ? (lang === "ar" ? "تحديث المقارنة" : "Update comparison") : t("addCompare")}
              </Button>
              <AskCoachButton player={player} />
              {compare.length > 0 && (
                <Button variant="outline" asChild><Link to="/compare">{t("compare")} ({compare.length})</Link></Button>
              )}
            </div>
            <div className="space-y-3">
              <h3 className="text-xl">{rank === MAX_RANK && training === MAX_TRAINING ? (lang === "ar" ? "الطاقات بعد الماكس (تقديرية)" : "Maxed stats (estimated)") : (lang === "ar" ? "الطاقات الحالية" : "Current stats")}</h3>
              {base.some(Boolean)
                ? <StatBars stats={up.stats} position={player.position} compareTo={rank || training ? base : undefined} />
                : <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">{lang === "ar" ? "المصدر مبعتش طاقات للاعب ده." : "The source did not send stats for this player."}</p>}
            </div>
            <PlayerAnalysis key={player.id} player={detail?.skillPointSetId != null ? { ...player, skillPointSetId: detail.skillPointSetId } : player} />
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Info k="Club" v={player.club} /><Info k="Nation" v={player.nation} />
              <Info k="Skill / WF" v={`${player.skillMove ?? "-"}★ / ${player.weakFoot ?? "-"}★${detail?.skillMoveName ? ` · ${detail.skillMoveName}` : ""}`} />
              <Info k="Foot" v={player.strongFoot} />
              <Info k={t("starSigning")} v={player.starSigningBuyPrice ? <ShardAmount value={player.starSigningBuyPrice} /> : "—"} />
              <Info k={lang === "ar" ? "سعر بيع الشاردز" : "Shard sell value"} v={player.starSigningSellPrice ? <ShardAmount value={player.starSigningSellPrice} /> : "—"} />
              <Info k="Market" v={<TradeStatus player={player} />} />
            </div>
            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl">{t("upgrade")}</h3>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => { setRank(0); setTraining(0); }}>{t("reset")}</Button>
                  <Button size="sm" onClick={() => { setRank(MAX_RANK); setTraining(MAX_TRAINING); }}><Zap /> {t("maxOut")}</Button>
                </div>
              </div>
              <div>
                <div className="mb-2 flex justify-between text-sm"><span>{t("rank")}</span><b>{rank}/{MAX_RANK}</b></div>
                <Slider aria-label={t("rank")} value={[rank]} max={MAX_RANK} step={1} onValueChange={(v) => setRank(v[0] ?? 0)} />
              </div>
              <div>
                <div className="mb-2 flex justify-between text-sm"><span>{t("training")}</span><b>{training}/{MAX_TRAINING}</b></div>
                <Slider aria-label={t("training")} value={[training]} max={MAX_TRAINING} step={1} onValueChange={(v) => setTraining(v[0] ?? 0)} />
              </div>
              <p className="text-xs text-muted-foreground">{t("approx")}</p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Info({ k, v }: { k: string; v?: ReactNode }) {
  return (
    <div className="rounded-lg bg-muted px-3 py-2">
      <div className="text-[10px] uppercase text-muted-foreground">{k}</div>
      <div className="break-words font-semibold">{v ?? "—"}</div>
    </div>
  );
}
