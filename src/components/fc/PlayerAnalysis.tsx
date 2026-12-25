import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ClipboardList, Crosshair, Dumbbell, Footprints, Gem, RotateCcw, Send, Shield, SlidersHorizontal, Sparkles, Swords, Trophy, type LucideIcon } from "lucide-react";
import type { Player } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  BRANCH_BONUS, BRANCH_STATS, MODES, STAT_NAMES, adviseBranches, branchBonuses, branchSlots, cardKey, rankAmong, rateModes, rawModeScores,
  type BranchKey, type Level, type Mode, type StatNote,
} from "@/lib/mode-rating";
import { getPeers } from "@/lib/fc.functions";
import { coreSkillBonuses, getCoreSkillById, getCoreSkillBySetId, getCoreSkillsForPosition } from "@/lib/core-skills";
import { AskCoachButton } from "./AskCoachButton";

const MODE_META: Record<Mode, { name: string; icon: LucideIcon; hue: number }> = {
  vsa: { name: "VS Attack", icon: Crosshair, hue: 85 },
  h2h: { name: "Head to Head", icon: Swords, hue: 128 },
  mm: { name: "Manager Mode", icon: ClipboardList, hue: 200 },
};
const LEVEL_NAMES: Record<Level, { ar: string; en: string }> = {
  elite: { ar: "ممتاز", en: "Elite" }, strong: { ar: "قوي", en: "Strong" }, good: { ar: "كويس", en: "Good" }, ok: { ar: "مقبول", en: "Fair" }, weak: { ar: "ضعيف", en: "Weak" },
};
const BRANCH_META: Record<BranchKey, { ar: string; en: string; icon: LucideIcon }> = {
  passing: { ar: "تمرير", en: "Passing", icon: Send },
  dribbling: { ar: "مراوغة", en: "Dribbling", icon: Footprints },
  defending: { ar: "دفاع", en: "Defending", icon: Shield },
  physical: { ar: "بدني", en: "Physical", icon: Dumbbell },
};
const BRANCH_KEYS = Object.keys(BRANCH_STATS) as BranchKey[];
type SkillMode = "auto" | "manual" | "off";

const statName = (stat: string) => STAT_NAMES[stat]?.en ?? stat;
const notes = (list: StatNote[]) => list.map((x) => `${statName(x.stat)} ${x.value}`);
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts from the last shown number to the new one, so a changed score glides instead of restarting. */
function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setValue(target); from.current = target; return; }
    let raf = 0;
    const start = performance.now();
    const origin = from.current;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const v = origin + (target - origin) * (1 - Math.pow(1 - k, 3));
      from.current = v;
      setValue(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

function ScoreRing({ score, hue, delay }: { score: number; hue: number; delay: number }) {
  const gradient = `g${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [on, setOn] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setOn(true), 80 + delay); return () => window.clearTimeout(id); }, [delay]);
  const shown = useCountUp(on ? score : 0);
  const r = 36, c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto size-24">
      <svg viewBox="0 0 88 88" className="size-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`oklch(0.9 0.19 ${hue})`} />
            <stop offset="100%" stopColor={`oklch(0.72 0.17 ${hue + 40})`} />
          </linearGradient>
        </defs>
        <circle cx="44" cy="44" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="8" />
        <circle className="fc-ring" cx="44" cy="44" r={r} fill="none" stroke={`url(#${gradient})`} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - (on ? score / 10 : 0))} />
      </svg>
      <div className="absolute inset-0 grid place-items-center font-display text-4xl leading-none" dir="ltr">{shown.toFixed(1)}</div>
    </div>
  );
}

/** Per-mode scores and the skill-point branches for one card. An estimate built from the card's attributes. */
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
  const mappedCore = useMemo(() => getCoreSkillBySetId(player.skillPointSetId), [player.skillPointSetId]);
  const positionCores = useMemo(() => getCoreSkillsForPosition(player.position), [player.position]);
  const [selectedCoreId, setSelectedCoreId] = useState<string>("");
  const [coreLevel, setCoreLevel] = useState<1 | 2>(2);
  const [tryOpen, setTryOpen] = useState(false);
  const selectedCore = useMemo(
    () => (selectedCoreId ? getCoreSkillById(selectedCoreId) : mappedCore),
    [selectedCoreId, mappedCore],
  );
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
  // Rank against real cards of the same position at a similar level (without skill points, so everyone is on equal footing).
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
  const coreKey = selectedCore && skillMode !== "off" ? `${selectedCore.id}:${coreLevel}` : "none";
  const combinedBonuses = useMemo(() => {
    const out: Record<string, number> = { ...branchBonuses(picks) };
    if (selectedCore && skillMode !== "off") {
      for (const [stat, val] of Object.entries(coreSkillBonuses(selectedCore, coreLevel))) {
        out[stat] = (out[stat] ?? 0) + val;
      }
    }
    return out;
  }, [addKey, coreKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const after = useMemo(() => rateModes(player, combinedBonuses), [player, combinedBonuses]);
  if (!before || !after) return null;

  const branchLabel = (k: BranchKey) => (ar ? BRANCH_META[k].ar : BRANCH_META[k].en);
  const chooseMode = (m: SkillMode) => { if (m === "manual" && skillMode !== "manual") setManual(autoPicks); setSkillMode(m); };
  const toggleManual = (k: BranchKey) => {
    if (skillMode !== "manual") return;
    setManual((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : prev.length >= slots ? [...prev.slice(1), k] : [...prev, k]));
  };
  const toggleOpen = (k: BranchKey) => setExpanded((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const chosenText = picks.length ? picks.map(branchLabel).join(ar ? " ثم " : ", then ") : ar ? "من غير فروع" : "no branches";
  const draft = ar
    ? `قيّم لي ${player.playerName} ${player.ovr} ${player.position}. تقديري بعد Skill Points (${chosenText}): VSA ${after[0]?.score}/10، H2H ${after[1]?.score}/10، Manager ${after[2]?.score}/10. اشرحلي نقط القوة والضعف وإزاي أستخدمه، وأي مركز وتشكيلة تناسبه، وهل اختيار الفروع ده مناسب؟ `
    : `Rate ${player.playerName} ${player.ovr} ${player.position}. My estimate with skill points (${chosenText}): VSA ${after[0]?.score}/10, H2H ${after[1]?.score}/10, Manager ${after[2]?.score}/10. Explain strengths, weaknesses, how to use him, the best position and formation, and whether these branches fit. `;

  const skillModes: { key: SkillMode; ar: string; en: string }[] = [
    { key: "auto", ar: "تلقائي (الأنسب)", en: "Auto (best)" },
    { key: "manual", ar: "أنا أختار", en: "My pick" },
    { key: "off", ar: "بدون", en: "Off" },
  ];

  return (
    <section className="space-y-5 overflow-hidden rounded-3xl border border-border bg-gradient-card p-4 shadow-lg">
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary"><Trophy className="size-5" /></span>
        <h3 className="text-2xl">{ar ? "تقييم الأوضاع" : "Mode ratings"}</h3>
        <span className="ms-auto rounded-full bg-muted px-2.5 py-1 text-xs font-bold">{player.position}</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {after.map((r, i) => {
          const meta = MODE_META[r.mode];
          const delta = Math.round((r.score - (before[i]?.score ?? r.score)) * 10) / 10;
          return (
            <div key={r.mode} className="fc-pop rounded-2xl border border-border/70 bg-background/50 p-2 pb-3 text-center" style={{ animationDelay: `${i * 110}ms`, backgroundImage: `radial-gradient(circle at 50% 0%, oklch(0.5 0.12 ${meta.hue} / 0.22), transparent 70%)` }}>
              <span className="mx-auto mb-1 grid size-8 place-items-center rounded-full" style={{ background: `oklch(0.82 0.16 ${meta.hue} / 0.18)`, color: `oklch(0.88 0.17 ${meta.hue})` }}><meta.icon className="size-4" /></span>
              <ScoreRing score={r.score} hue={meta.hue} delay={i * 160} />
              <div className="mt-1 text-xs font-bold" style={{ color: `oklch(0.88 0.17 ${meta.hue})` }}>{ar ? LEVEL_NAMES[r.level].ar : LEVEL_NAMES[r.level].en}</div>
              <div className="text-[11px] font-semibold leading-tight text-muted-foreground" dir="ltr">{meta.name}</div>
              {peerRanks?.[i] && (
                <div className="mt-1.5 rounded-lg bg-background/60 px-1 py-1 text-[10px] font-bold leading-tight" dir="ltr" title={ar ? `أحسن من ${peerRanks[i].beats}% من نظرائه` : `Better than ${peerRanks[i].beats}% of its peers`}>
                  <span className="text-foreground">#{peerRanks[i].rank}</span><span className="text-muted-foreground"> / {peerRanks[i].total}</span>
                </div>
              )}
              <div className={cn("mx-auto mt-1 h-5 w-fit rounded-full px-2 text-[10px] font-bold leading-5 transition", delta >= 0.1 ? "bg-primary/20 text-primary" : "opacity-0")} dir="ltr" aria-hidden={delta < 0.1}>+{delta.toFixed(1)}</div>
            </div>
          );
        })}
      </div>

      {peerRanks && (
        <p className="text-xs leading-6 text-muted-foreground">
          {ar
            ? `الترتيب بين ${peerRanks[0]?.total} كارت ${player.position} أوفر ${peerMinOvr} فأكتر من المصدر (بدون Skill Points). أحسن من ${peerRanks[0]?.beats}% منهم في VSA، و${peerRanks[1]?.beats}% في H2H، و${peerRanks[2]?.beats}% في Manager.`
            : `Ranked among ${peerRanks[0]?.total} ${player.position} cards at OVR ${peerMinOvr}+ from the source (no skill points). Better than ${peerRanks[0]?.beats}% in VSA, ${peerRanks[1]?.beats}% in H2H and ${peerRanks[2]?.beats}% in Manager.`}
        </p>
      )}

      <div className="space-y-2.5 rounded-2xl border border-border/70 bg-background/40 p-3 text-sm">
        <div className="font-semibold">{ar ? "ليه الأرقام دي؟" : "Why these numbers?"}</div>
        <div className="space-y-2.5">
          {after.map((r) => (
            <div key={r.mode} className="space-y-1">
              <div className="text-xs font-bold text-foreground" dir="ltr">{MODE_META[r.mode].name}</div>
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
              onClick={() => {
                setSkillMode("auto");
                setCoreLevel(2);
                if (!selectedCoreId && !mappedCore && positionCores[0]) {
                  setSelectedCoreId(positionCores[0].id);
                }
              }}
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
                setSelectedCoreId("");
                setTryOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground"
            >
              <RotateCcw className="size-3.5" /> {ar ? "مسح" : "Clear"}
            </button>
          </div>

          {skillMode === "auto" && (
            <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Mode">
              <ViewButton active={view === "overall"} onClick={() => setView("overall")} icon={Gem} label={ar ? "عموماً" : "Overall"} />
              {MODES.map((m) => <ViewButton key={m} active={view === m} onClick={() => setView(m)} icon={MODE_META[m].icon} label={MODE_META[m].name} ltr />)}
            </div>
          )}
          {skillMode === "manual" && <p className="text-xs text-muted-foreground">{ar ? `اضغط على الفروع اللي عايزها (لحد ${slots}).` : `Tap the branches you want (up to ${slots}).`}</p>}
          {skillMode === "off" && <p className="text-xs text-muted-foreground">{ar ? "الأرقام فوق من غير أي Skill Points." : "Scores above are without any skill points."}</p>}

          <SkillPath key={`${skillMode}-${addKey}`} picks={picks} ar={ar} />

          <div className="grid grid-cols-2 gap-2">
            {BRANCH_KEYS.map((k, i) => {
              const place = picks.indexOf(k);
              const on = place >= 0;
              const Icon = BRANCH_META[k].icon;
              const open = expanded.includes(k);
              const selectable = skillMode === "manual";
              return (
                <div key={`${skillMode}-${view}-${rank}-${k}`} className={cn("fc-pop relative rounded-2xl border p-3 transition",
                  on ? "fc-glow border-primary bg-primary/10" : skillMode === "off" ? "border-border bg-muted/40" : "border-border bg-muted/40 opacity-70")} style={{ animationDelay: `${i * 90}ms` }}>
                  {on && <span className="absolute -top-2 end-3 grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow">{place + 1}</span>}
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={!selectable} onClick={() => toggleManual(k)} aria-pressed={selectable ? on : undefined}
                      className={cn("flex min-w-0 flex-1 items-center gap-2.5 text-start", selectable ? "cursor-pointer" : "cursor-default")}>
                      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl transition", on ? "bg-primary text-primary-foreground" : "bg-background/60 text-muted-foreground")}><Icon className="size-5" /></span>
                      <span className="min-w-0">
                        <span className="block font-bold">{branchLabel(k)}</span>
                        {gains && <span className="block text-xs font-semibold text-muted-foreground" dir="ltr">+{gains[k].toFixed(1)}</span>}
                      </span>
                    </button>
                    <button type="button" onClick={() => toggleOpen(k)} aria-expanded={open} aria-label={ar ? "الطاقات اللي بيزودها" : "Attributes it boosts"}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-background/60 hover:text-foreground">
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
                              <span className="font-bold">{typeof base === "number" ? <>{base} <span className="text-muted-foreground">→</span> <span className="text-primary">{base + BRANCH_BONUS}</span></> : <span className="text-primary">+{BRANCH_BONUS}</span>}</span>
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

          {picks.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-border/70 bg-background/40 p-3" dir="ltr">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{ar ? "تأثير الفروع المختارة (قبل ← بعد)" : "Selected branch boosts (Before → After)"}</span>
                <span className="text-primary">+{BRANCH_BONUS}</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {picks.flatMap((k) =>
                  BRANCH_STATS[k].map((s) => {
                    const base = player.attributes?.[s];
                    if (typeof base !== "number") return null;
                    const afterVal = base + BRANCH_BONUS;
                    const scale = Math.max(160, afterVal);
                    return (
                      <div key={`${k}-${s}`} className="space-y-1 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">{statName(s)}</span>
                          <span className="font-bold">
                            {base} <span className="text-muted-foreground">→</span> <span className="text-primary">{afterVal}</span>
                          </span>
                        </div>
                        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-primary transition-all duration-500" style={{ width: `${Math.min(100, (afterVal / scale) * 100)}%` }} />
                          <div className="absolute inset-y-0 left-0 rounded-full bg-foreground/25" style={{ width: `${Math.min(100, (base / scale) * 100)}%` }} />
                        </div>
                      </div>
                    );
                  }),
                )}
              </div>
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-border/70 bg-background/40 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-accent/15 text-accent"><Gem className="size-4" /></span>
              <span className="text-sm font-bold text-foreground">{ar ? "المهارة الأساسية (Core Skill)" : "Core Skill"}</span>
              {selectedCore && (
                <div className="ms-auto flex gap-1" role="tablist" aria-label="Core skill level">
                  {([1, 2] as const).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      role="tab"
                      aria-selected={coreLevel === lv}
                      onClick={() => setCoreLevel(lv)}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold transition",
                        coreLevel === lv ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                      dir="ltr"
                    >
                      Lv.{lv} +{lv === 1 ? selectedCore.lv1Bonus : selectedCore.lv2Bonus}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {positionCores.length > 0 && (
              <div className="flex flex-wrap gap-1.5" dir="ltr">
                {!mappedCore && (
                  <button
                    type="button"
                    onClick={() => setSelectedCoreId("")}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                      !selectedCore ? "border-accent bg-accent/15 text-accent" : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {ar ? "بدون" : "None"}
                  </button>
                )}
                {positionCores.map((skill) => {
                  const active = selectedCore?.id === skill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => setSelectedCoreId(active && skill.id !== mappedCore?.id ? "" : skill.id)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                        active ? "border-accent bg-accent/15 text-accent" : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {skill.name}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedCore ? (
              <div className="space-y-2 border-t border-border/60 pt-2" dir="ltr">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-foreground">
                    {selectedCore.name} <span className="text-muted-foreground">· {selectedCore.bestFit}</span>
                  </span>
                  <span className="font-bold text-accent">
                    Lv.1 +{selectedCore.lv1Bonus} · Lv.2 +{selectedCore.lv2Bonus}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedCore.stats.map((s) => {
                    const bonus = coreLevel === 1 ? selectedCore.lv1Bonus : selectedCore.lv2Bonus;
                    const base = player.attributes?.[s];
                    const afterVal = typeof base === "number" ? base + bonus : null;
                    const scale = Math.max(160, afterVal ?? 160);
                    const coreOnly = selectedCore.coreOnlyStats.includes(s);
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
                {selectedCore.coreOnlyStats.length > 0 && (
                  <p className="text-[10px] text-muted-foreground">
                    {ar ? "• نقطة ذهبية = طاقة بيزودها الـ Core Skill بس (مش الفرع)." : "• Gold dot = raised by the Core Skill only (not the branch)."}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs leading-6 text-muted-foreground">
                {ar
                  ? `اختر الـ Core Skill بتاعة الكارت من الأزرار فوق عشان تشوف الزيادات الدقيقة (+7/+14 أو +10/+20) وتأثيرها على التقييم.${player.skillPointSetId != null ? ` (Set ID: ${player.skillPointSetId})` : ""}`
                  : `Pick this card's Core Skill above to apply its exact stat boosts (+7/+14 or +10/+20) to the ratings.${player.skillPointSetId != null ? ` (Set ID: ${player.skillPointSetId})` : ""}`}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{ar ? "ترتيب الـ Skill Points مش متاح للحراس لسه." : "Skill-point advice is not available for goalkeepers yet."}</p>
      )}

      <AskCoachButton player={player} draft={draft} label={ar ? "اشرح بالكوتش" : "Explain with the coach"} />
    </section>
  );
}

function ViewButton({ active, onClick, icon: Icon, label, ltr }: { active: boolean; onClick: () => void; icon: LucideIcon; label: string; ltr?: boolean }) {
  return (
    <button type="button" role="tab" aria-selected={active} onClick={onClick} dir={ltr ? "ltr" : undefined}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition", active ? "border-primary bg-primary/15 text-primary" : "border-border bg-muted/50 text-muted-foreground hover:text-foreground")}>
      <Icon className="size-3.5" /> {label}
    </button>
  );
}

/** The order points are spent in: two on the core skill, then one per chosen branch. */
function SkillPath({ picks, ar }: { picks: BranchKey[]; ar: boolean }) {
  const nodes: { icon: LucideIcon; label: string; core: boolean }[] = [
    { icon: Gem, label: ar ? "أساسية 1" : "Core 1", core: true },
    { icon: Gem, label: ar ? "أساسية 2" : "Core 2", core: true },
    ...picks.map((k) => ({ icon: BRANCH_META[k].icon, label: ar ? BRANCH_META[k].ar : BRANCH_META[k].en, core: false })),
  ];
  return (
    <div className="flex items-start rounded-2xl border border-border/70 bg-background/40 px-2 py-3" aria-label={ar ? "ترتيب صرف النقط" : "Order to spend points"}>
      {nodes.map((n, i) => (
        <div key={i} className="flex min-w-0 flex-1 items-start">
          <div className="fc-pop flex w-full min-w-0 flex-col items-center gap-1" style={{ animationDelay: `${i * 130}ms` }}>
            <span className={cn("relative grid size-11 place-items-center rounded-full border-2 shadow-glow", n.core ? "border-accent bg-accent/20 text-accent" : "border-primary bg-primary text-primary-foreground")}>
              <n.icon className="size-5" />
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
