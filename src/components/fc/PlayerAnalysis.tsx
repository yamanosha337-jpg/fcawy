import { useEffect, useId, useMemo, useState } from "react";
import { ClipboardList, Crosshair, Dumbbell, Footprints, Gem, Send, Shield, Swords, Trophy, type LucideIcon } from "lucide-react";
import type { Player } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  BRANCH_BONUS, BRANCH_STATS, MODES, STAT_NAMES, adviseBranches, branchSlots, rateModes,
  type BranchKey, type Level, type Mode, type StatNote,
} from "@/lib/mode-rating";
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

const statName = (stat: string, ar: boolean) => (ar ? STAT_NAMES[stat]?.ar : STAT_NAMES[stat]?.en) ?? stat;
const notes = (list: StatNote[], ar: boolean) => list.map((x) => `${statName(x.stat, ar)} ${x.value}`).join(" · ");
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts up to a number so a score feels like it is being measured. */
function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduced()) { setValue(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      setValue(target * (1 - Math.pow(1 - k, 3)));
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

/** Per-mode scores and the best skill-point branches for one card. An estimate built from the card's attributes. */
export function PlayerAnalysis({ player }: { player: Player }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [rank, setRank] = useState(5);
  const [view, setView] = useState<"overall" | Mode>("overall");
  const ratings = useMemo(() => rateModes(player), [player]);
  const advice = useMemo(() => adviseBranches(player, rank), [player, rank]);
  if (!ratings) return null;

  const gainsOf = (v: "overall" | Mode): Record<BranchKey, number> | null => {
    if (!advice) return null;
    if (v !== "overall") return advice.find((a) => a.mode === v)?.gains ?? null;
    return Object.fromEntries(BRANCH_KEYS.map((k) => [k, advice.reduce((s, a) => s + a.gains[k], 0) / advice.length])) as Record<BranchKey, number>;
  };
  const gains = gainsOf(view);
  const slots = branchSlots(rank);
  const picks = gains ? [...BRANCH_KEYS].sort((a, b) => gains[b] - gains[a]).slice(0, slots) : [];
  const branchLabel = (k: BranchKey) => (ar ? BRANCH_META[k].ar : BRANCH_META[k].en);
  const overallPicks = (() => { const g = gainsOf("overall"); return g ? [...BRANCH_KEYS].sort((a, b) => g[b] - g[a]).slice(0, slots) : []; })();

  const draft = ar
    ? `قيّم لي ${player.playerName} ${player.ovr} ${player.position}. تقديري: VSA ${ratings[0]?.score}/10، H2H ${ratings[1]?.score}/10، Manager ${ratings[2]?.score}/10.${advice ? ` وأنسب فروع الـ Skill Points في رانك ${rank}: ${overallPicks.map(branchLabel).join(" ثم ")}.` : ""} اشرحلي نقط القوة والضعف وإزاي أستخدمه، وأي مركز وتشكيلة تناسبه؟ `
    : `Rate ${player.playerName} ${player.ovr} ${player.position}. My estimate: VSA ${ratings[0]?.score}/10, H2H ${ratings[1]?.score}/10, Manager ${ratings[2]?.score}/10.${advice ? ` Best skill-point branches at rank ${rank}: ${overallPicks.map(branchLabel).join(", then ")}.` : ""} Explain strengths, weaknesses, how to use him, and the best position and formation. `;

  return (
    <section className="space-y-5 overflow-hidden rounded-3xl border border-border bg-gradient-card p-4 shadow-lg">
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary"><Trophy className="size-5" /></span>
        <h3 className="text-2xl">{ar ? "تقييم الأوضاع" : "Mode ratings"}</h3>
        <span className="ms-auto rounded-full bg-muted px-2.5 py-1 text-xs font-bold">{player.position}</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ratings.map((r, i) => {
          const meta = MODE_META[r.mode];
          return (
            <div key={r.mode} className="fc-pop rounded-2xl border border-border/70 bg-background/50 p-2 pb-3 text-center" style={{ animationDelay: `${i * 110}ms`, backgroundImage: `radial-gradient(circle at 50% 0%, oklch(0.5 0.12 ${meta.hue} / 0.22), transparent 70%)` }}>
              <span className="mx-auto mb-1 grid size-8 place-items-center rounded-full" style={{ background: `oklch(0.82 0.16 ${meta.hue} / 0.18)`, color: `oklch(0.88 0.17 ${meta.hue})` }}><meta.icon className="size-4" /></span>
              <ScoreRing score={r.score} hue={meta.hue} delay={i * 160} />
              <div className="mt-1 text-xs font-bold" style={{ color: `oklch(0.88 0.17 ${meta.hue})` }}>{ar ? LEVEL_NAMES[r.level].ar : LEVEL_NAMES[r.level].en}</div>
              <div className="text-[11px] font-semibold leading-tight text-muted-foreground" dir="ltr">{meta.name}</div>
            </div>
          );
        })}
      </div>

      <details className="rounded-2xl border border-border/70 bg-background/40 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">{ar ? "ليه الأرقام دي؟" : "Why these numbers?"}</summary>
        <div className="mt-3 space-y-3">
          {ratings.map((r) => (
            <div key={r.mode}>
              <div className="font-bold" dir="ltr">{MODE_META[r.mode].name}</div>
              {r.strengths.length > 0 && <p className="text-muted-foreground"><span className="text-primary">{ar ? "قوته: " : "Strong: "}</span>{notes(r.strengths, ar)}</p>}
              {r.cautions.length > 0 && <p className="text-muted-foreground"><span className="text-accent">{ar ? "ضعفه: " : "Weak: "}</span>{notes(r.cautions, ar)}</p>}
            </div>
          ))}
        </div>
      </details>

      {advice && gains ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent"><Gem className="size-5" /></span>
            <h4 className="text-2xl">{ar ? "أنسب Skill Points" : "Best skill points"}</h4>
            <div className="ms-auto flex gap-1" role="tablist" aria-label="Rank">
              {[3, 4, 5].map((n) => (
                <button key={n} type="button" role="tab" aria-selected={rank === n} onClick={() => setRank(n)}
                  className={cn("rounded-full px-3 py-1 text-xs font-bold transition", rank === n ? "bg-primary text-primary-foreground shadow-glow" : "bg-muted text-muted-foreground hover:text-foreground")}>
                  {ar ? `رانك ${n}` : `Rank ${n}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Mode">
            <ViewButton active={view === "overall"} onClick={() => setView("overall")} icon={Gem} label={ar ? "عموماً" : "Overall"} />
            {MODES.map((m) => <ViewButton key={m} active={view === m} onClick={() => setView(m)} icon={MODE_META[m].icon} label={MODE_META[m].name} ltr />)}
          </div>

          <SkillPath key={`${view}-${rank}`} picks={picks} ar={ar} />

          <div className="grid grid-cols-2 gap-2">
            {BRANCH_KEYS.map((k, i) => {
              const place = picks.indexOf(k);
              const on = place >= 0;
              const Icon = BRANCH_META[k].icon;
              return (
                <div key={`${view}-${rank}-${k}`} className={cn("fc-pop relative rounded-2xl border p-3 transition", on ? "fc-glow border-primary bg-primary/10" : "border-border bg-muted/40 opacity-60 grayscale")} style={{ animationDelay: `${i * 90}ms` }}>
                  {on && <span className="absolute -top-2 end-3 grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow">{place + 1}</span>}
                  <div className="flex items-center gap-2.5">
                    <span className={cn("grid size-11 place-items-center rounded-xl", on ? "bg-primary text-primary-foreground" : "bg-background/60 text-muted-foreground")}><Icon className="size-5" /></span>
                    <div className="min-w-0">
                      <div className="font-bold">{ar ? BRANCH_META[k].ar : BRANCH_META[k].en}</div>
                      <div className="text-xs font-semibold text-muted-foreground" dir="ltr">+{gains[k].toFixed(1)}</div>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{BRANCH_STATS[k].map((s) => statName(s, ar)).join(" · ")}</p>
                  {!on && <span className="mt-1 inline-block rounded-full bg-background/60 px-2 py-0.5 text-[10px] font-bold">{ar ? "يتساب" : "Skip"}</span>}
                </div>
              );
            })}
          </div>

          <p className="text-xs leading-6 text-muted-foreground">
            {ar
              ? `أول نقطتين للمهارة الأساسية (لازم توصل مستوى 2)، وكل نقطة بعدهم تفتح فرع بيزوّد 4 طاقات بـ ${BRANCH_BONUS}. الأرقام تقدير من طاقات الكارت، مش أرقام اللعبة الرسمية.`
              : `The first two points go to the core skill (it must reach level 2); each point after that opens a branch adding ${BRANCH_BONUS} to four attributes. Estimates from the card's attributes, not official game numbers.`}
          </p>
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

/** The order points are spent in: two on the core skill, then one per recommended branch. */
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
          {i < nodes.length - 1 && <span className="mt-5 h-0.5 w-3 shrink-0 bg-primary/50 sm:w-5" aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
}
