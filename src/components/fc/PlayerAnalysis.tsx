import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Player } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  BRANCH_BONUS, BRANCH_STATS, STAT_NAMES, adviseBranches, branchSlots, overallBranches, rateModes,
  type BranchKey, type Level, type Mode, type StatNote,
} from "@/lib/mode-rating";
import { AskCoachButton } from "./AskCoachButton";

const MODE_NAMES: Record<Mode, { ar: string; en: string }> = {
  vsa: { ar: "VS Attack", en: "VS Attack" },
  h2h: { ar: "Head to Head", en: "Head to Head" },
  mm: { ar: "Manager Mode", en: "Manager Mode" },
};
const LEVEL_NAMES: Record<Level, { ar: string; en: string }> = {
  elite: { ar: "ممتاز", en: "Elite" }, strong: { ar: "قوي", en: "Strong" }, good: { ar: "كويس", en: "Good" }, ok: { ar: "مقبول", en: "Fair" }, weak: { ar: "ضعيف", en: "Weak" },
};
const LEVEL_STYLE: Record<Level, string> = {
  elite: "text-primary", strong: "text-primary", good: "text-accent", ok: "text-muted-foreground", weak: "text-muted-foreground",
};
const BRANCH_NAMES: Record<BranchKey, { ar: string; en: string }> = {
  passing: { ar: "تمرير", en: "Passing" }, dribbling: { ar: "مراوغة", en: "Dribbling" }, defending: { ar: "دفاع", en: "Defending" }, physical: { ar: "بدني", en: "Physical" },
};

const statName = (stat: string, ar: boolean) => (ar ? STAT_NAMES[stat]?.ar : STAT_NAMES[stat]?.en) ?? stat;
const notes = (list: StatNote[], ar: boolean) => list.map((x) => `${statName(x.stat, ar)} ${x.value}`).join(" · ");

/** Per-mode scores and the best skill-point branches for one card. An estimate built from the card's attributes. */
export function PlayerAnalysis({ player }: { player: Player }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [rank, setRank] = useState(5);
  const ratings = useMemo(() => rateModes(player), [player]);
  const advice = useMemo(() => adviseBranches(player, rank), [player, rank]);
  if (!ratings) return null;

  const overall = advice ? overallBranches(advice, rank) : [];
  const branchKeys = Object.keys(BRANCH_STATS) as BranchKey[];
  const skipped = branchKeys.filter((k) => !overall.includes(k));
  const branchLabel = (k: BranchKey) => (ar ? BRANCH_NAMES[k].ar : BRANCH_NAMES[k].en);

  const draft = ar
    ? `قيّم لي ${player.playerName} ${player.ovr} ${player.position}. تقديري: VSA ${ratings[0]?.score}/10، H2H ${ratings[1]?.score}/10، Manager ${ratings[2]?.score}/10.${advice ? ` وأنسب فروع الـ Skill Points في رانك ${rank}: ${overall.map(branchLabel).join(" ثم ")}.` : ""} اشرحلي نقط القوة والضعف وإزاي أستخدمه، وأي مركز وتشكيلة تناسبه؟ `
    : `Rate ${player.playerName} ${player.ovr} ${player.position}. My estimate: VSA ${ratings[0]?.score}/10, H2H ${ratings[1]?.score}/10, Manager ${ratings[2]?.score}/10.${advice ? ` Best skill-point branches at rank ${rank}: ${overall.map(branchLabel).join(", then ")}.` : ""} Explain strengths, weaknesses, how to use him, and the best position and formation. `;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-2xl">{ar ? "تقييم الأوضاع" : "Mode ratings"}</h3>
        <span className="text-xs text-muted-foreground">{player.position}</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ratings.map((r) => (
          <div key={r.mode} className="rounded-xl bg-muted p-2.5 text-center">
            <div className="text-[11px] font-semibold text-muted-foreground" dir="ltr">{MODE_NAMES[r.mode].en}</div>
            <div className={cn("font-display text-4xl leading-tight", LEVEL_STYLE[r.level])} dir="ltr">{r.score.toFixed(1)}</div>
            <div className={cn("text-xs font-bold", LEVEL_STYLE[r.level])}>{ar ? LEVEL_NAMES[r.level].ar : LEVEL_NAMES[r.level].en}</div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background" aria-hidden="true">
              <div className="h-full rounded-full bg-gradient-primary" style={{ width: `${r.score * 10}%` }} />
            </div>
          </div>
        ))}
      </div>

      <details className="rounded-xl border border-border p-3 text-sm">
        <summary className="cursor-pointer font-semibold">{ar ? "ليه الأرقام دي؟" : "Why these numbers?"}</summary>
        <div className="mt-3 space-y-3">
          {ratings.map((r) => (
            <div key={r.mode}>
              <div className="font-bold" dir="ltr">{MODE_NAMES[r.mode].en}</div>
              {r.strengths.length > 0 && <p className="text-muted-foreground"><span className="text-primary">{ar ? "قوته: " : "Strong: "}</span>{notes(r.strengths, ar)}</p>}
              {r.cautions.length > 0 && <p className="text-muted-foreground"><span className="text-accent">{ar ? "ضعفه: " : "Weak: "}</span>{notes(r.cautions, ar)}</p>}
            </div>
          ))}
        </div>
      </details>

      {advice ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xl">{ar ? "أنسب Skill Points" : "Best skill points"}</h4>
            <div className="flex gap-1" role="tablist" aria-label="Rank">
              {[3, 4, 5].map((r) => (
                <Button key={r} size="sm" role="tab" aria-selected={rank === r} variant={rank === r ? "default" : "secondary"} onClick={() => setRank(r)}>{ar ? `رانك ${r}` : `Rank ${r}`}</Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <AdviceRow label={ar ? "عموماً" : "Overall"} picks={overall} gains={null} ar={ar} />
            {advice.map((a) => <AdviceRow key={a.mode} label={MODE_NAMES[a.mode].en} picks={a.picks} gains={a.gains} ar={ar} />)}
          </div>
          <p className="text-xs leading-6 text-muted-foreground">
            {ar
              ? `نقطتين الأولانيين للمهارة الأساسية للكارت (لازم تبقى مستوى 2)، وكل نقطة بعدهم بتفتح فرع واحد بيزوّد 4 طاقات بـ ${BRANCH_BONUS}. ${skipped.length ? `اللي بيتساب: ${skipped.map(branchLabel).join("، ")}. ` : ""}دي تقديرات من طاقات الكارت مش أرقام رسمية، فراجعها في اللعبة قبل ما تصرف النقط.`
              : `The first two points go to the card's core skill (it must reach level 2); each point after that opens one branch adding ${BRANCH_BONUS} to four attributes. ${skipped.length ? `Skipped: ${skipped.map(branchLabel).join(", ")}. ` : ""}These are estimates from the card's attributes, not official numbers; check in game before spending.`}
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{ar ? "ترتيب الـ Skill Points مش متاح للحراس لسه." : "Skill-point advice is not available for goalkeepers yet."}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <AskCoachButton player={player} draft={draft} label={ar ? "اشرح بالكوتش" : "Explain with the coach"} />
      </div>
    </section>
  );
}

function AdviceRow({ label, picks, gains, ar }: { label: string; picks: BranchKey[]; gains: Record<BranchKey, number> | null; ar: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted px-3 py-2">
      <span className="w-28 shrink-0 text-xs font-bold text-muted-foreground" dir="ltr">{label}</span>
      {picks.length === 0 && <span className="text-xs text-muted-foreground">{ar ? "محتاج رانك 3 على الأقل" : "Needs rank 3 or more"}</span>}
      {picks.map((k, i) => (
        <span key={k} className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary" title={BRANCH_STATS[k].map((s) => statName(s, ar)).join("، ")}>
          <span className="text-muted-foreground">{i + 1}</span> {ar ? BRANCH_NAMES[k].ar : BRANCH_NAMES[k].en}
          {gains && <span className="text-[10px] text-muted-foreground" dir="ltr">+{gains[k].toFixed(1)}</span>}
        </span>
      ))}
    </div>
  );
}
