import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Gem, Lock, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import type { Player } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  BRANCH_BONUS, BRANCH_STATS, MODES, STAT_NAMES, adviseBranches, branchBonuses, branchSlots, cardKey, rankAmong, rateModes, rawModeScores,
  type BranchKey, type Mode, type StatNote,
} from "@/lib/mode-rating";
import { getPeers } from "@/lib/fc.functions";
import { coreSkillBonuses, getCoreSkillBySetId } from "@/lib/core-skills";
import { AskCoachButton } from "./AskCoachButton";

const MODE_META: Record<Mode, { name: string; icon: string }> = {
  vsa: { name: "VS Attack", icon: "/icons/modes/vsa.png" },
  h2h: { name: "Head to Head", icon: "/icons/modes/h2h.png" },
  mm: { name: "Manager Mode", icon: "/icons/modes/mm.png" },
};

const BRANCH_META: Record<BranchKey, { ar: string; en: string; icon: string }> = {
  passing: { ar: "تمرير", en: "Passing", icon: "/icons/skills/passing.png" },
  dribbling: { ar: "مراوغة", en: "Dribbling", icon: "/icons/skills/dribbling.png" },
  defending: { ar: "دفاع", en: "Defending", icon: "/icons/skills/defending.png" },
  physical: { ar: "بدني", en: "Physical", icon: "/icons/skills/physical.png" },
};

const CORE_SKILL_ICONS: Record<string, string> = {
  "advance-forward": "/icons/skills/advance-forward.png",
  "attacking-midfielder": "/icons/skills/attacking-midfielder.png",
  "ball-playing-defender": "/icons/skills/ball-playing-defender.png",
  "box-to-box": "/icons/skills/box-to-box.png",
  "central-midfielder": "/icons/skills/central-midfielder.png",
  "centre-back": "/icons/skills/centre-back.png",
  "complete-fullback": "/icons/skills/complete-fullback.png",
  "complete-wide-midfielder": "/icons/skills/complete-wide-midfielder.png",
  "deep-lying-playmaker": "/icons/skills/deep-lying-playmaker.png",
  "defender": "/icons/skills/defender.png",
  "defensive-midfielder": "/icons/skills/defensive-midfielder.png",
  "false-nine": "/icons/skills/false-nine.png",
  "falseback": "/icons/skills/falseback.png",
  "fullback": "/icons/skills/fullback.png",
  "goal-keeper": "/icons/skills/goal-keeper.png",
  "half-winger": "/icons/skills/half-winger.png",
  "holding": "/icons/skills/holding.png",
  "inverted-winger": "/icons/skills/inverted-winger.png",
  "playmaker": "/icons/skills/playmaker.png",
  "poacher": "/icons/skills/poacher.png",
  "shadow-striker": "/icons/skills/shadow-striker.png",
  "shot-stopper": "/icons/skills/shot-stopper.png",
  "stopper": "/icons/skills/stopper.png",
  "striker": "/icons/skills/striker.png",
  "sweeper-keeper": "/icons/skills/sweeper-keeper.png",
  "target-forward": "/icons/skills/target-forward.png",
  "traditional-winger": "/icons/skills/traditional-winger.png",
  "wide-midfielder": "/icons/skills/wide-midfielder.png",
  "wide-playmaker": "/icons/skills/wide-playmaker.png",
  "wingback": "/icons/skills/wingback.png",
  "winger": "/icons/skills/winger.png",
};

const BRANCH_KEYS = Object.keys(BRANCH_STATS) as BranchKey[];
type SkillMode = "auto" | "manual" | "off";

const statName = (stat: string) => STAT_NAMES[stat]?.en ?? stat;
const notes = (list: StatNote[]) => list.map((x) => `${statName(x.stat)} ${x.value}`);

/** Skill points advisor, locked Core Skill display, and "Why these numbers?" breakdown. */
export function PlayerAnalysis({
  player,
  onSkillBonusesChange,
}: {
  player: Player;
  onSkillBonusesChange?: (bonuses: Record<string, number>) => void;
}) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [rank, setRank] = useState(5);
  const [view, setView] = useState<"overall" | Mode>("overall");
  const [skillMode, setSkillMode] = useState<SkillMode>("auto");
  const [manual, setManual] = useState<BranchKey[]>([]);
  const [expanded, setExpanded] = useState<BranchKey[]>([]);
  const [tryOpen, setTryOpen] = useState(false);

  // Core Skill is locked to the card's actual Core Skill (cannot be swapped by the user).
  const coreSkill = useMemo(() => getCoreSkillBySetId(player.skillPointSetId), [player.skillPointSetId]);
  const advice = useMemo(() => adviseBranches(player, rank), [player, rank]);
  const slots = branchSlots(rank);

  const gainsOf = (v: "overall" | Mode): Record<BranchKey, number> | null => {
    if (!advice) return null;
    if (v !== "overall") return advice.find((a) => a.mode === v)?.gains ?? null;
    return Object.fromEntries(BRANCH_KEYS.map((k) => [k, advice.reduce((s, a) => s + a.gains[k], 0) / advice.length])) as Record<BranchKey, number>;
  };
  const gains = gainsOf(view);
  const rankBy = (g: Record<BranchKey, number> | null) => (g ? [...BRANCH_KEYS].sort((a, b) => g[b] - g[a]).slice(0, slots) : []);
  const autoPicks = rankBy(gains);
  const picks: BranchKey[] = skillMode === "off" ? [] : skillMode === "manual" ? manual.slice(0, slots) : autoPicks;

  const before = useMemo(() => rateModes(player), [player]);
  const peerMinOvr = Math.max(100, player.ovr - 6);
  const { data: peers } = useQuery({
    queryKey: ["peers", player.position, peerMinOvr],
    queryFn: () => getPeers({ data: { position: player.position, minOvr: peerMinOvr } }),
    staleTime: 60 * 60_000,
  });
  const own = useMemo(() => rawModeScores(player), [player]);
  const peerRanks = useMemo(() => {
    if (!own || !peers) return null;
    const others = peers.filter((x) => x.key !== cardKey(player));
    return others.length >= 5 ? own.map((v, i) => rankAmong(v, others.map((x) => x.scores[i] ?? 0))) : null;
  }, [own, peers, player]);

  const addKey = picks.join(",");
  const coreKey = coreSkill && skillMode !== "off" ? coreSkill.id : "none";
  const combinedBonuses = useMemo(() => {
    const out: Record<string, number> = { ...branchBonuses(picks) };
    if (coreSkill && skillMode !== "off") {
      for (const [stat, val] of Object.entries(coreSkillBonuses(coreSkill, 2))) {
        out[stat] = (out[stat] ?? 0) + val;
      }
    }
    return out;
  }, [addKey, coreKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    onSkillBonusesChange?.(combinedBonuses);
  }, [combinedBonuses, onSkillBonusesChange]);

  const after = useMemo(() => rateModes(player, combinedBonuses), [player, combinedBonuses]);
  if (!before || !after) return null;

  const branchLabel = (k: BranchKey) => (ar ? BRANCH_META[k].ar : BRANCH_META[k].en);
  const toggleManual = (k: BranchKey) => {
    if (skillMode !== "manual") return;
    setManual((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : prev.length >= slots ? [...prev.slice(1), k] : [...prev, k]));
  };
  const toggleOpen = (k: BranchKey) => setExpanded((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const chosenText = picks.length ? picks.map(branchLabel).join(ar ? " ثم " : ", then ") : ar ? "من غير فروع" : "no branches";
  const draft = ar
    ? `قيّم لي ${player.playerName} ${player.ovr} ${player.position}. تقديري بعد Skill Points (${chosenText}): VSA ${after[0]?.score}/10، H2H ${after[1]?.score}/10، Manager ${after[2]?.score}/10. اشرحلي نقط القوة والضعف وإزاي أستخدمه، وأي مركز وتشكيلة تناسبه، وهل اختيار الفروع ده مناسب؟ `
    : `Rate ${player.playerName} ${player.ovr} ${player.position}. My estimate with skill points (${chosenText}): VSA ${after[0]?.score}/10, H2H ${after[1]?.score}/10, Manager ${after[2]?.score}/10. Explain strengths, weaknesses, how to use him, the best position and formation, and whether these branches fit. `;

  const coreIcon = coreSkill ? CORE_SKILL_ICONS[coreSkill.id] : undefined;

  return (
    <section className="space-y-4 overflow-hidden rounded-3xl border border-border bg-gradient-card p-4 shadow-lg">
      {advice && gains ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent"><Gem className="size-5" /></span>
            <h4 className="text-2xl">Skill Points</h4>
            <div className="ms-auto flex gap-1" role="tablist" aria-label="Rank">
              {[3, 4, 5].map((n) => (
                <button key={n} type="button" role="tab" aria-selected={rank === n} onClick={() => setRank(n)}
                  className={cn("rounded-full px-3 py-1 text-xs font-bold transition", rank === n ? "bg-primary text-primary-foreground shadow-glow" : "bg-muted text-muted-foreground hover:text-foreground")}>
                  {ar ? `رانك ${n}` : `Rank ${n}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSkillMode("auto")}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition",
                skillMode === "auto"
                  ? "border-primary bg-primary text-primary-foreground shadow-glow"
                  : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20",
              )}
            >
              <Sparkles className="size-3.5" /> {ar ? "مسار الذكاء (AI Path)" : "AI Path"}
            </button>
            <button
              type="button"
              onClick={() => {
                const nextOpen = !tryOpen;
                setTryOpen(nextOpen);
                if (nextOpen && skillMode !== "manual") {
                  setManual(autoPicks);
                  setSkillMode("manual");
                }
              }}
              aria-expanded={tryOpen}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition",
                tryOpen || skillMode === "manual"
                  ? "border-accent bg-accent/20 text-accent"
                  : "border-border bg-muted/60 text-foreground hover:bg-muted",
              )}
            >
              <SlidersHorizontal className="size-3.5" /> {ar ? "جرّب النقط" : "Try Skill Points"}
            </button>
            <button
              type="button"
              onClick={() => {
                setSkillMode("off");
                setTryOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground"
            >
              <RotateCcw className="size-3.5" /> {ar ? "مسح" : "Clear"}
            </button>
          </div>

          {skillMode === "auto" && (
            <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Mode">
              <button
                type="button"
                role="tab"
                aria-selected={view === "overall"}
                onClick={() => setView("overall")}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                  view === "overall" ? "border-primary bg-primary/15 text-primary" : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                )}
              >
                <Gem className="size-3.5" /> {ar ? "عموماً" : "Overall"}
              </button>
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={view === m}
                  onClick={() => setView(m)}
                  dir="ltr"
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                    view === m ? "border-primary bg-primary/15 text-primary" : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <img src={MODE_META[m].icon} alt="" className="size-4 object-contain" />
                  {MODE_META[m].name}
                </button>
              ))}
            </div>
          )}
          {skillMode === "manual" && (
            <p className="text-xs text-muted-foreground">
              {ar ? `اضغط على الفروع اللي عايزها (لحد ${slots}).` : `Tap the branches you want (up to ${slots}).`}
            </p>
          )}
          {skillMode === "off" && (
            <p className="text-xs text-muted-foreground">
              {ar ? "التقييم فوق من غير أي Skill Points." : "Ratings above are without any skill points."}
            </p>
          )}

          <SkillPath key={`${skillMode}-${addKey}-${coreSkill?.id ?? "none"}`} picks={picks} coreName={coreSkill?.name} coreIcon={coreIcon} ar={ar} />

          <div className="grid grid-cols-2 gap-2">
            {BRANCH_KEYS.map((k, i) => {
              const place = picks.indexOf(k);
              const on = place >= 0;
              const open = expanded.includes(k);
              const selectable = skillMode === "manual";
              return (
                <div
                  key={`${skillMode}-${view}-${rank}-${k}`}
                  className={cn(
                    "fc-pop relative rounded-2xl border p-3 transition",
                    on ? "fc-glow border-primary bg-primary/10" : skillMode === "off" ? "border-border bg-muted/40" : "border-border bg-muted/40 opacity-75",
                  )}
                  style={{ animationDelay: `${i * 75}ms` }}
                >
                  {on && (
                    <span className="absolute -top-2 end-3 grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow">
                      {place + 1}
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!selectable}
                      onClick={() => toggleManual(k)}
                      aria-pressed={selectable ? on : undefined}
                      className={cn("flex min-w-0 flex-1 items-center gap-2.5 text-start", selectable ? "cursor-pointer" : "cursor-default")}
                    >
                      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl transition", on ? "bg-primary/20 ring-1 ring-primary/50" : "bg-background/60")}>
                        <img src={BRANCH_META[k].icon} alt="" className="size-7 object-contain" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold">{branchLabel(k)}</span>
                        {gains && <span className="block text-xs font-semibold text-muted-foreground" dir="ltr">+{gains[k].toFixed(1)}</span>}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleOpen(k)}
                      aria-expanded={open}
                      aria-label={ar ? "الطاقات اللي بيزودها" : "Attributes it boosts"}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-background/60 hover:text-foreground"
                    >
                      <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
                    </button>
                  </div>
                  {open && (
                    <ul className="mt-2 space-y-1.5 border-t border-border/60 pt-2 text-[11px]" dir="ltr">
                      {BRANCH_STATS[k].map((s) => {
                        const base = player.attributes?.[s];
                        const maxVal = Math.max(150, typeof base === "number" ? base + BRANCH_BONUS : 150);
                        const beforePct = typeof base === "number" ? Math.min(100, (base / maxVal) * 100) : 0;
                        const afterPct = typeof base === "number" ? Math.min(100, ((base + BRANCH_BONUS) / maxVal) * 100) : 0;
                        return (
                          <li key={s} className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-muted-foreground">{statName(s)}</span>
                              <span className="font-bold">
                                {typeof base === "number" ? (
                                  <>{base} <span className="text-muted-foreground">→</span> <span className="text-primary">{base + BRANCH_BONUS}</span></>
                                ) : (
                                  <span className="text-primary">+{BRANCH_BONUS}</span>
                                )}
                              </span>
                            </div>
                            {typeof base === "number" && (
                              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-primary transition-all duration-500" style={{ width: `${on ? afterPct : beforePct}%` }} />
                                <div className="absolute inset-y-0 left-0 rounded-full bg-foreground/25 transition-all duration-300" style={{ width: `${beforePct}%` }} />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {/* Locked Core Skill (read-only — cannot be changed by user) */}
          <div className="space-y-2.5 rounded-2xl border border-border/70 bg-background/40 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-accent/15 text-accent">
                {coreIcon ? <img src={coreIcon} alt="" className="size-6 object-contain" /> : <Gem className="size-4" />}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <span>{coreSkill ? coreSkill.name : ar ? "المهارة الأساسية (Core Skill)" : "Core Skill"}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
                    <Lock className="size-2.5" /> {ar ? "ثابتة" : "Locked"}
                  </span>
                </div>
                {coreSkill && (
                  <div className="text-[11px] text-muted-foreground" dir="ltr">
                    {coreSkill.bestFit} · Lv.1 +{coreSkill.lv1Bonus} · Lv.2 +{coreSkill.lv2Bonus}
                  </div>
                )}
              </div>
            </div>

            {coreSkill ? (
              <div className="grid gap-2 border-t border-border/60 pt-2 sm:grid-cols-2" dir="ltr">
                {coreSkill.stats.map((s) => {
                  const bonus = coreSkill.lv2Bonus;
                  const base = player.attributes?.[s];
                  const afterVal = typeof base === "number" ? base + bonus : null;
                  const scale = Math.max(160, afterVal ?? 160);
                  const coreOnly = coreSkill.coreOnlyStats.includes(s);
                  return (
                    <div key={s} className="space-y-1 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("inline-flex items-center gap-1", coreOnly ? "text-accent" : "text-muted-foreground")}>
                          {coreOnly && <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />}
                          {statName(s)}
                        </span>
                        <span className="font-bold">
                          {typeof base === "number" && afterVal != null ? (
                            <>{base} <span className="text-muted-foreground">→</span> <span className="text-accent">{afterVal}</span></>
                          ) : (
                            <span className="text-accent">+{bonus}</span>
                          )}
                        </span>
                      </div>
                      {typeof base === "number" && afterVal != null && (
                        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-primary transition-all duration-500" style={{ width: `${Math.min(100, (afterVal / scale) * 100)}%` }} />
                          <div className="absolute inset-y-0 left-0 rounded-full bg-foreground/25" style={{ width: `${Math.min(100, (base / scale) * 100)}%` }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs leading-6 text-muted-foreground">
                {ar
                  ? `المهارة الأساسية ثابتة لكل كارت ومش بتتغير — لسه بنربطها تلقائياً للكارت ده.${player.skillPointSetId != null ? ` (Set ID: ${player.skillPointSetId})` : ""}`
                  : `Each card's Core Skill is fixed and cannot be changed — mapping is pending for this card.${player.skillPointSetId != null ? ` (Set ID: ${player.skillPointSetId})` : ""}`}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{ar ? "ترتيب الـ Skill Points مش متاح للحراس لسه." : "Skill-point advice is not available for goalkeepers yet."}</p>
      )}

      {/* Why these numbers? + Peer Rank summary */}
      <div className="space-y-2.5 rounded-2xl border border-border/70 bg-background/40 p-3 text-sm">
        <div className="font-semibold">{ar ? "ليه الأرقام دي؟" : "Why these numbers?"}</div>
        {peerRanks && (
          <p className="text-xs leading-6 text-muted-foreground">
            {ar
              ? `الترتيب بين ${peerRanks[0]?.total} كارت ${player.position} أوفر ${peerMinOvr} فأكتر (بدون Skill Points): #${peerRanks[0]?.rank} في VSA، و#${peerRanks[1]?.rank} في H2H، و#${peerRanks[2]?.rank} في Manager.`
              : `Ranked among ${peerRanks[0]?.total} ${player.position} cards at OVR ${peerMinOvr}+ (no skill points): #${peerRanks[0]?.rank} VSA, #${peerRanks[1]?.rank} H2H, #${peerRanks[2]?.rank} Manager.`}
          </p>
        )}
        <div className="space-y-2">
          {after.map((r) => (
            <div key={r.mode} className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground" dir="ltr">
                <img src={MODE_META[r.mode].icon} alt="" className="size-4 object-contain" />
                {MODE_META[r.mode].name}
              </div>
              <div className="flex flex-wrap gap-1.5" dir="ltr">
                {notes(r.strengths).map((chip) => (
                  <span key={`s-${chip}`} className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    {chip}
                  </span>
                ))}
                {notes(r.cautions).map((chip) => (
                  <span key={`c-${chip}`} className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <AskCoachButton player={player} draft={draft} label={ar ? "اشرح بالكوتش" : "Explain with the coach"} />
    </section>
  );
}

/** The order points are spent in: two on the locked core skill, then one per chosen branch. */
function SkillPath({
  picks,
  coreName,
  coreIcon,
  ar,
}: {
  picks: BranchKey[];
  coreName?: string | undefined;
  coreIcon?: string | undefined;
  ar: boolean;
}) {
  const nodes: { icon?: string | undefined; label: string; core: boolean }[] = [
    { icon: coreIcon, label: coreName ? `${coreName} 1` : ar ? "أساسية 1" : "Core 1", core: true },
    { icon: coreIcon, label: coreName ? `${coreName} 2` : ar ? "أساسية 2" : "Core 2", core: true },
    ...picks.map((k) => ({ icon: BRANCH_META[k].icon, label: ar ? BRANCH_META[k].ar : BRANCH_META[k].en, core: false })),
  ];
  return (
    <div className="flex items-start rounded-2xl border border-border/70 bg-background/40 px-2 py-3" aria-label={ar ? "ترتيب صرف النقط" : "Order to spend points"}>
      {nodes.map((n, i) => (
        <div key={i} className="flex min-w-0 flex-1 items-start">
          <div className="fc-pop flex w-full min-w-0 flex-col items-center gap-1" style={{ animationDelay: `${i * 110}ms` }}>
            <span className={cn("relative grid size-11 place-items-center rounded-full border-2 shadow-glow", n.core ? "border-accent bg-accent/20 text-accent" : "border-primary bg-primary/20 text-primary")}>
              {n.icon ? <img src={n.icon} alt="" className="size-7 object-contain" /> : <Gem className="size-5" />}
              <span className="absolute -bottom-1 -end-1 grid size-4 place-items-center rounded-full bg-background text-[9px] font-bold text-foreground ring-1 ring-border">{i + 1}</span>
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold text-muted-foreground">{n.label}</span>
          </div>
          {i < nodes.length - 1 && (
            <span
              className="mt-5 h-0.5 w-3 shrink-0 rounded-full sm:w-5"
              style={{
                background: n.core
                  ? "linear-gradient(90deg, var(--accent), var(--primary))"
                  : "var(--primary)",
                boxShadow: n.core ? "0 0 8px var(--accent)" : "0 0 8px var(--primary)",
              }}
              aria-hidden="true"
            />
          )}
        </div>
      ))}
    </div>
  );
}
