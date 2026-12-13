import type { Player } from "@/lib/fc-types";
import { programLabel } from "@/lib/fc-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PlayerArtwork, PlayerPlaystyles } from "./PlayerArtwork";

export function PlayerCard({ player, ovr, onClick, selected }: { player: Player; ovr?: number; onClick?: () => void; selected?: boolean }) {
  return (
    <Button
      variant="ghost"
      type="button"
      onClick={onClick}
      className={cn(
        "group relative h-auto min-w-0 flex-col items-center whitespace-normal overflow-hidden rounded-lg border bg-gradient-card p-2 text-center transition hover:-translate-y-0.5 hover:shadow-glow",
        selected ? "border-primary" : "border-border",
      )}
    >
      <PlayerArtwork player={player} ovr={ovr} />
      <p className="mt-1 w-full truncate font-display text-xl leading-tight">{player.playerName}</p>
      <p className="w-full truncate text-[10px] text-muted-foreground">{programLabel(player.program)}</p>
      <PlayerPlaystyles player={player} />
    </Button>
  );
}
