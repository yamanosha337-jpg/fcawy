import type { Player } from "@/lib/fc-types";
import { programLabel } from "@/lib/fc-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PlayerArtwork } from "./PlayerArtwork";
import { ShardAmount, UntradeableMark, tradeState } from "./TradeBadges";

export function PlayerCard({ player, ovr, onClick, selected, className }: { player: Player; ovr?: number; onClick?: () => void; selected?: boolean; className?: string }) {
  return (
    <Button
      variant="ghost"
      type="button"
      onClick={onClick}
      className={cn(
        "group relative h-auto min-w-0 flex-col items-center justify-start whitespace-normal overflow-hidden rounded-lg border bg-gradient-card p-2 text-center transition hover:-translate-y-0.5 hover:shadow-glow",
        selected ? "border-primary" : "border-border",
        className,
      )}
    >
      <div className="relative w-full">
        <PlayerArtwork player={player} ovr={ovr} />
        {tradeState(player) === "untradable" && <UntradeableMark className="absolute right-[3%] top-[3%]" />}
      </div>
      <p className="mt-1 w-full truncate font-display text-xl leading-tight">{player.playerName}</p>
      <p className="h-4 w-full truncate text-[10px] leading-4 text-muted-foreground">{programLabel(player.program)}</p>
      <div className="flex h-5 items-center justify-center text-[11px] text-accent">
        {tradeState(player) === "untradable" && player.starSigningBuyPrice ? <ShardAmount value={player.starSigningBuyPrice} compact /> : null}
      </div>
    </Button>
  );
}
