import { GK_LABELS, STAT_LABELS, type Player } from "@/lib/fc-types";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

interface StatGroup {
  short: string;
  label: string;
  index: number;
  icon?: string;
  items: { key: string; label: string }[];
}

const OUTFIELD_GROUPS: StatGroup[] = [
  {
    short: "PAC",
    label: "Pace",
    index: 0,
    icon: "/icons/skills/pace.png",
    items: [
      { key: "acceleration", label: "Acceleration" },
      { key: "sprintSpeed", label: "Sprint speed" },
    ],
  },
  {
    short: "SHO",
    label: "Shooting",
    index: 1,
    items: [
      { key: "finishing", label: "Finishing" },
      { key: "longShot", label: "Long shot" },
      { key: "shotPower", label: "Shot power" },
      { key: "positioning", label: "Att. positioning" },
      { key: "volleys", label: "Volleys" },
      { key: "penalties", label: "Penalties" },
    ],
  },
  {
    short: "PAS",
    label: "Passing",
    index: 2,
    items: [
      { key: "shortPassing", label: "Short passing" },
      { key: "longPassing", label: "Long passing" },
      { key: "vision", label: "Vision" },
      { key: "crossing", label: "Crossing" },
      { key: "curve", label: "Curve" },
      { key: "freeKick", label: "Free kick" },
    ],
  },
  {
    short: "DRI",
    label: "Dribbling",
    index: 3,
    items: [
      { key: "dribbling", label: "Dribbling" },
      { key: "ballControl", label: "Ball control" },
      { key: "agility", label: "Agility" },
      { key: "reactions", label: "Reactions" },
      { key: "balance", label: "Balance" },
    ],
  },
  {
    short: "DEF",
    label: "Defending",
    index: 4,
    items: [
      { key: "marking", label: "Marking" },
      { key: "standingTackle", label: "Standing tackle" },
      { key: "slidingTackle", label: "Sliding tackle" },
      { key: "awareness", label: "Def. awareness" },
      { key: "headingAccuracy", label: "Heading" },
    ],
  },
  {
    short: "PHY",
    label: "Physical",
    index: 5,
    items: [
      { key: "strength", label: "Strength" },
      { key: "aggression", label: "Aggression" },
      { key: "jumping", label: "Jumping" },
      { key: "stamina", label: "Stamina" },
    ],
  },
];

const GK_GROUPS: StatGroup[] = [
  { short: "DIV", label: "Diving", index: 0, items: [{ key: "gkDiving", label: "GK diving" }] },
  { short: "HAN", label: "Handling", index: 1, items: [{ key: "gkHandling", label: "GK handling" }] },
  { short: "KIC", label: "Kicking", index: 2, items: [{ key: "gkKicking", label: "GK kicking" }, { key: "shortPassing", label: "Short passing" }, { key: "longPassing", label: "Long passing" }] },
  { short: "REF", label: "Reflexes", index: 3, items: [{ key: "gkReflexes", label: "GK reflexes" }, { key: "reactions", label: "Reactions" }] },
  { short: "SPD", label: "Physical", index: 4, items: [{ key: "strength", label: "Strength" }, { key: "jumping", label: "Jumping" }, { key: "agility", label: "Agility" }] },
  { short: "POS", label: "Positioning", index: 5, items: [{ key: "gkPositioning", label: "GK positioning" }] },
];

function HexagonRadar({ labels, values }: { labels: readonly string[]; values: number[] }) {
  const cx = 100;
  const cy = 100;
  const maxR = 64;
  const maxVal = Math.max(180, ...values, 1);

  const point = (idx: number, radius: number) => {
    const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius] as const;
  };
  const ringPath = (ratio: number) =>
    labels.map((_, i) => point(i, maxR * ratio).join(",")).join(" ");
  const dataPath = values
    .map((v, i) => point(i, maxR * Math.min(1, Math.max(0.12, v / maxVal))).join(","))
    .join(" ");

  return (
    <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-[180px]" aria-label="Player attribute radar">
      {[0.33, 0.66, 1].map((ratio) => (
        <polygon
          key={ratio}
          points={ringPath(ratio)}
          fill="none"
          stroke="var(--border)"
          strokeWidth={ratio === 1 ? 1.2 : 0.8}
        />
      ))}
      {labels.map((_, i) => {
        const [x, y] = point(i, maxR);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border)" strokeWidth="0.7" />;
      })}
      <polygon
        points={dataPath}
        fill="color-mix(in oklab, var(--primary) 26%, transparent)"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      {values.map((v, i) => {
        const [px, py] = point(i, maxR * Math.min(1, Math.max(0.12, v / maxVal)));
        const [lx, ly] = point(i, maxR + 20);
        return (
          <g key={labels[i]}>
            <circle cx={px} cy={py} r="2.8" fill="var(--primary)" />
            <text x={lx} y={ly - 4} textAnchor="middle" fill="var(--muted-foreground)" fontSize="9.5" fontWeight="700">
              {labels[i]}
            </text>
            <text x={lx} y={ly + 8} textAnchor="middle" fill="var(--foreground)" fontSize="11.5" fontWeight="800">
              {v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PlayerSnapshot({
  player,
  stats,
  baseStats,
  rank,
  training,
  traitNames,
  skillMoveName,
  celebrationName,
  skillBonuses = {},
  ar,
}: {
  player: Player;
  stats: number[];
  baseStats: number[];
  rank: number;
  training: number;
  traitNames?: string[] | undefined;
  skillMoveName?: string | null | undefined;
  celebrationName?: string | null | undefined;
  skillBonuses?: Record<string, number> | undefined;
  ar: boolean;
}) {
  const isGk = player.position === "GK";
  const labels = isGk ? GK_LABELS : STAT_LABELS;
  const groups = isGk ? GK_GROUPS : OUTFIELD_GROUPS;
  const topIndices = new Set(
    stats
      .map((v, i) => ({ v, i }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 2)
      .map((x) => x.i),
  );
  const attrs = player.attributes ?? {};
  const hasAttrs = Object.keys(attrs).length > 0;
  const barMax = Math.max(180, ...stats);

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-gradient-card p-3.5 shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {ar ? "ملخص الطاقات" : "Player Snapshot"}
        </span>
        <span className="rounded-full border border-border bg-background/60 px-2.5 py-0.5 text-[11px] font-bold text-primary" dir="ltr">
          RANK {rank} · LV.{training}
        </span>
        {Object.keys(skillBonuses).length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent">
            <Sparkles className="size-3" /> {ar ? "+ نقاط مهارة" : "+ Skill Points"}
          </span>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-[195px_1fr]">
        {/* Left column: Radar + Traits */}
        <div className="flex flex-col gap-3">
          <div className="grid place-items-center rounded-2xl border border-border/70 bg-background/45 p-2">
            <HexagonRadar labels={labels} values={stats} />
          </div>

          {((traitNames && traitNames.length > 0) || skillMoveName || celebrationName) && (
            <div className="space-y-2 rounded-2xl border border-border/70 bg-background/45 p-3 text-xs">
              {traitNames && traitNames.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Traits</div>
                  <ul className="space-y-1" dir="ltr">
                    {traitNames.map((name) => (
                      <li key={name} className="font-semibold text-foreground">• {name}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(skillMoveName || celebrationName) && (
                <div className="space-y-1.5 border-t border-border/60 pt-2" dir="ltr">
                  {skillMoveName && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-muted-foreground">Skill move</div>
                      <div className="font-semibold text-foreground">{skillMoveName}</div>
                    </div>
                  )}
                  {celebrationName && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-muted-foreground">Celebration</div>
                      <div className="font-semibold text-foreground">{celebrationName}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: 6 Stat Group Cards */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3" dir="ltr">
          {groups.map((g) => {
            const val = stats[g.index] ?? 0;
            const base = baseStats[g.index] ?? val;
            const delta = val - base;
            const isTop = topIndices.has(g.index);
            return (
              <div
                key={g.short}
                className={cn(
                  "rounded-2xl border bg-background/45 p-3 transition",
                  isTop ? "border-primary/60 shadow-glow" : "border-border/70",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs font-extrabold text-muted-foreground">{g.short}</span>
                    <span className="text-[11px] text-muted-foreground">{g.label}</span>
                  </div>
                  {isTop && (
                    <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] font-extrabold text-primary">TOP</span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2 font-display text-3xl leading-none">
                  {g.icon && <img src={g.icon} alt="" className="size-7 shrink-0 object-contain" />}
                  <span className={isTop ? "text-primary" : "text-foreground"}>{val}</span>
                  {delta !== 0 && (
                    <span className="font-sans text-xs font-bold text-success">{delta > 0 ? `+${delta}` : delta}</span>
                  )}
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-gradient-primary transition-all duration-500" style={{ width: `${Math.min(100, (val / barMax) * 100)}%` }} />
                </div>

                {hasAttrs && (
                  <ul className="mt-2.5 space-y-1 text-[11px]">
                    {g.items.map((item) => {
                      const raw = attrs[item.key];
                      if (typeof raw !== "number") return null;
                      const bonus = skillBonuses[item.key] ?? 0;
                      const finalVal = raw + bonus;
                      return (
                        <li key={item.key} className="flex items-center justify-between gap-2">
                          <span className={bonus > 0 ? "text-accent" : "text-muted-foreground"}>{item.label}</span>
                          <span className="font-bold tabular-nums">
                            {finalVal}
                            {bonus > 0 && <span className="ms-1 text-[10px] text-accent">+{bonus}</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
