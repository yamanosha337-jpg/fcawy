import { Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { Player } from "@/lib/fc-types";

/** 1 = can be sold on the market, 0 = untradeable, undefined = the source did not say. */
export const tradeState = (p: Pick<Player, "tradable">): "tradable" | "untradable" | "unknown" =>
  p.tradable === 0 ? "untradable" : p.tradable ? "tradable" : "unknown";

export const compactNumber = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : String(n));

/** Shard amount with the shard icon instead of the word "shards". */
export function ShardAmount({ value, compact, className }: { value: number; compact?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn("inline-flex items-center gap-1 font-bold tabular-nums", className)} dir="ltr" title={`${value.toLocaleString()} ${t("shards")}`}>
      <img src="/shard.png" alt={t("shards")} className="size-4 shrink-0 object-contain" />
      {compact ? compactNumber(value) : value.toLocaleString()}
    </span>
  );
}

/** Small red-ringed mark placed on the corner of an untradeable player's card. */
export function UntradeableMark({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span title={t("untradable")} aria-label={t("untradable")} className={cn("grid size-5 place-items-center rounded-full bg-background/90 text-destructive shadow ring-1 ring-destructive/60", className)}>
      <Ban className="size-3.5" />
    </span>
  );
}

/** Full label used on the player sheet. */
export function TradeStatus({ player }: { player: Player }) {
  const { t } = useI18n();
  const state = tradeState(player);
  if (state === "unknown") return <>—</>;
  return state === "untradable"
    ? <span className="inline-flex items-center gap-1.5 text-destructive"><Ban className="size-4 shrink-0" /> {t("untradable")}</span>
    : <span className="text-primary">{t("tradable")}</span>;
}
