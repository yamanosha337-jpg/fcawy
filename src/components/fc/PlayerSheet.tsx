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
import { cn } from "@/lib/utils";
import { ArrowLeftRight, Zap } from "lucide-react";
import { PlayerArtwork, PlayerPlaystyles } from "./PlayerArtwork";
import { AskCoachButton } from "./AskCoachButton";
import { PlayerAnalysis } from "./PlayerAnalysis";
import { PlayerSnapshot } from "./PlayerSnapshot";

export { faceStats };

function workRateLabel(v?: number | null): string {
  if (v === 2) return "High";
  if (v === 1) return "Med";
  if (v === 0) return "Low";
  return "—";
}

export function PlayerSheet({ player, onClose }: { player: Player | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const compare = useCompare();
  const [rank, setRank] = useState(0);
  const [training, setTraining] = useState(0);
  const [skillBonuses, setSkillBonuses] = useState<Record<string, number>>({});
  useEffect(() => {
    setRank(0);
    setTraining(0);
    setSkillBonuses({});
  }, [player?.id]);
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

  const handleSkillBonusesChange = useCallback((b: Record<string, number>) => {
    setSkillBonuses(b);
  }, []);

  if (!player) return null;
  const base = faceStats(player);
  const up = upgradePlayer(player.ovr, base, rank, training, player.position);
  const inCompare = compare.some((p) => p.id === player.id);
  const isMaxed = rank === MAX_RANK && training === MAX_TRAINING;
  const playerWithDetail = detail?.skillPointSetId != null ? { ...player, skillPointSetId: detail.skillPointSetId } : player;

  return (
    <Sheet open={!!player} onOpenChange={(o) => !o && handleClose()}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-3xl border-border bg-background">
        <SheetHeader>
          <SheetTitle className="font-display text-3xl">{player.fullName || player.playerName}</SheetTitle>
        </SheetHeader>

        <div className="mx-auto max-w-4xl space-y-5 px-4 pb-8">
          {/* Organized Hero Header */}
          <div className="grid grid-cols-1 gap-4 rounded-3xl border border-border bg-gradient-card p-4 shadow-lg md:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center">
              <div className="w-full max-w-[190px]">
                <PlayerArtwork
                  player={detail?.playstyleIcons?.length ? { ...player, playstyleIcons: detail.playstyleIcons } : player}
                  ovr={up.ovr}
                />
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-1">
                <Badge variant="secondary">{programLabel(player.program)}</Badge>
                {player.altPositions?.map((a) => <Badge key={a} variant="outline">{a}</Badge>)}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-xl bg-primary/15 px-3 py-1 font-display text-2xl leading-none text-primary" dir="ltr">
                    OVR {up.ovr}
                  </span>
                  <span className="rounded-xl bg-muted px-3 py-1 text-sm font-extrabold">{player.position}</span>
                  {/* Instant Rank 5 / LV.30 toggle switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isMaxed}
                    onClick={() => {
                      if (isMaxed) {
                        setRank(0);
                        setTraining(0);
                      } else {
                        setRank(MAX_RANK);
                        setTraining(MAX_TRAINING);
                      }
                    }}
                    className={cn(
                      "ms-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-extrabold transition",
                      isMaxed
                        ? "border-primary bg-primary text-primary-foreground shadow-glow"
                        : "border-border bg-background/60 text-foreground hover:border-primary/50",
                    )}
                    dir="ltr"
                  >
                    <Zap className="size-3.5" />
                    <span>Rank 5 / LV.30</span>
                    <span
                      className={cn(
                        "inline-block h-3.5 w-6 rounded-full p-0.5 transition",
                        isMaxed ? "bg-primary-foreground/30" : "bg-muted",
                      )}
                      aria-hidden="true"
                    >
                      <span
                        className={cn(
                          "block size-2.5 rounded-full bg-current transition-transform",
                          isMaxed ? "translate-x-2.5" : "translate-x-0",
                        )}
                      />
                    </span>
                  </button>
                </div>

                {/* Compact Meta Strip */}
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5" dir="ltr">
                  <MetaCell k="Strong foot" v={player.strongFoot || "—"} />
                  <MetaCell k="Weak foot" v={player.weakFoot ? `${player.weakFoot}★` : "—"} />
                  <MetaCell k="Skill moves" v={player.skillMove ? `${player.skillMove}★` : "—"} />
                  <MetaCell k="Height" v={player.height ? `${player.height} cm` : "—"} />
                  <MetaCell k="Work rate" v={`${workRateLabel(player.workRateAtt)} / ${workRateLabel(player.workRateDef)}`} />
                </div>

                {/* PlayStyles Row */}
                <div className="space-y-1.5 rounded-2xl border border-border/70 bg-background/40 p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">PlayStyles</div>
                  <PlayerPlaystyles player={player} names={detail?.playstyleNames} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={inCompare ? "secondary" : "default"}
                  onClick={() =>
                    compareStore.add({
                      ...player,
                      ovr: up.ovr,
                      stats1: up.stats[0] ?? player.stats1,
                      stats2: up.stats[1] ?? player.stats2,
                      stats3: up.stats[2] ?? player.stats3,
                      stats4: up.stats[3] ?? player.stats4,
                      stats5: up.stats[4] ?? player.stats5,
                      stats6: up.stats[5] ?? player.stats6,
                      upgradeRank: rank,
                      upgradeTraining: training,
                    })
                  }
                >
                  <ArrowLeftRight /> {inCompare ? (ar ? "تحديث المقارنة" : "Update comparison") : t("addCompare")}
                </Button>
                <AskCoachButton player={player} />
                {compare.length > 0 && (
                  <Button variant="outline" asChild>
                    <Link to="/compare">{t("compare")} ({compare.length})</Link>
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Player Snapshot: Radar + 6 Stat Group Cards + Traits */}
          {base.some(Boolean) ? (
            <PlayerSnapshot
              player={player}
              stats={up.stats}
              baseStats={base}
              rank={rank}
              training={training}
              traitNames={detail?.traitNames}
              skillMoveName={detail?.skillMoveName}
              celebrationName={detail?.celebrationName}
              skillBonuses={skillBonuses}
              ar={ar}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">
              {ar ? "المصدر مبعتش طاقات للاعب ده." : "The source did not send stats for this player."}
            </p>
          )}

          {/* Mode Ratings + AI Path + Try Skill Points + Core Skill */}
          <PlayerAnalysis key={player.id} player={playerWithDetail} onSkillBonusesChange={handleSkillBonusesChange} />

          {/* Manual Upgrade Sliders & Market Info */}
          <div className="grid gap-4 md:grid-cols-2">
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

            <div className="grid grid-cols-2 gap-2 self-start text-sm">
              <Info k="Club" v={player.club} />
              <Info k="Nation" v={player.nation} />
              <Info k={t("starSigning")} v={player.starSigningBuyPrice ? <ShardAmount value={player.starSigningBuyPrice} /> : "—"} />
              <Info k={ar ? "سعر بيع الشاردز" : "Shard sell value"} v={player.starSigningSellPrice ? <ShardAmount value={player.starSigningSellPrice} /> : "—"} />
              <div className="col-span-2"><Info k="Market" v={<TradeStatus player={player} />} /></div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MetaCell({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/45 px-2.5 py-1.5 text-center">
      <div className="text-[9px] uppercase text-muted-foreground">{k}</div>
      <div className="font-bold text-foreground">{v}</div>
    </div>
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
