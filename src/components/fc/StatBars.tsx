import { GK_LABELS, STAT_LABELS } from "@/lib/fc-types";

export function StatBars({ stats, position, compareTo, compact = false }: { stats: number[]; position: string; compareTo?: number[] | undefined; compact?: boolean }) {
  const labels = position === "GK" ? GK_LABELS : STAT_LABELS;
  return (
    <div className={compact ? "grid grid-cols-1 gap-y-2 sm:grid-cols-2 sm:gap-x-4" : "grid grid-cols-2 gap-x-4 gap-y-2"}>
      {stats.map((v, i) => {
        const diff = compareTo ? v - (compareTo[i] ?? v) : 0;
        return (
          <div key={labels[i]}>
            <div className="flex flex-wrap justify-between gap-x-1 text-xs">
              <span className="font-bold text-muted-foreground">{labels[i]}</span>
              <span className="font-bold">
                {v}
                {compareTo && diff !== 0 && (
                  <span className={diff > 0 ? "ms-1 text-success" : "ms-1 text-destructive"}>{diff > 0 ? `+${diff}` : diff}</span>
                )}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-primary" style={{ width: `${Math.min(100, (v / 180) * 100)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
