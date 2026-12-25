import { useEffect, useRef, useState } from "react";
import type { Level, Mode, ModeRating } from "@/lib/mode-rating";
import { cn } from "@/lib/utils";

const MODE_DISPLAY: Record<Mode, { label: string; icon: string }> = {
  vsa: { label: "VSA", icon: "/icons/modes/vsa.png" },
  h2h: { label: "H2H", icon: "/icons/modes/h2h.png" },
  mm: { label: "MANAGER", icon: "/icons/modes/mm.png" },
};

const LEVEL_NAMES: Record<Level, { ar: string; en: string }> = {
  elite: { ar: "ممتاز", en: "Elite" },
  strong: { ar: "قوي", en: "Very strong" },
  good: { ar: "كويس", en: "Strong" },
  ok: { ar: "مقبول", en: "Fair" },
  weak: { ar: "ضعيف", en: "Weak" },
};

const reduced = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function useCountUp(target: number, ms = 750) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) {
      setValue(target);
      from.current = target;
      return;
    }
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

function ModePill({
  rating,
  delta,
  ar,
  delay,
}: {
  rating: ModeRating;
  delta: number;
  ar: boolean;
  delay: number;
}) {
  const meta = MODE_DISPLAY[rating.mode];
  const shown = useCountUp(rating.score);
  return (
    <div
      className="fc-pop flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border/60 bg-background/55 px-2.5 py-1.5"
      style={{ animationDelay: `${delay}ms` }}
      dir="ltr"
    >
      <img src={meta.icon} alt={meta.label} className="size-8 shrink-0 object-contain drop-shadow" />
      <div className="min-w-0 leading-tight">
        <div className="text-[10px] font-bold tracking-wide text-muted-foreground">{meta.label}</div>
        <div className="flex items-baseline gap-1">
          <span className="font-display text-2xl leading-none text-foreground">{shown.toFixed(1)}</span>
          <span className="truncate text-[10px] font-semibold text-primary">
            {ar ? LEVEL_NAMES[rating.level].ar : LEVEL_NAMES[rating.level].en}
          </span>
          {delta >= 0.1 && (
            <span className={cn("text-[10px] font-bold text-success")}>+{delta.toFixed(1)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function CompactModeRatings({
  after,
  before,
  ar,
}: {
  after: ModeRating[] | null;
  before: ModeRating[] | null;
  ar: boolean;
}) {
  if (!after || !before) return null;
  return (
    <div className="space-y-1.5 rounded-2xl border border-border/70 bg-background/40 p-2.5">
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {ar ? "تقييم الأطوار" : "Modes"}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {after.map((r, i) => {
          const delta = Math.round((r.score - (before[i]?.score ?? r.score)) * 10) / 10;
          return <ModePill key={r.mode} rating={r} delta={delta} ar={ar} delay={i * 90} />;
        })}
      </div>
    </div>
  );
}
