import { useState } from "react";
import type { Player } from "@/lib/fc-types";
import { cn } from "@/lib/utils";

/** Accepts the shapes the source API may return (array of strings or objects, or one delimited string) and returns unique style ids. */
export function playstyleList(player: Player): string[] {
  const raw: unknown = player.playstyles;
  const items: unknown[] = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/[,;|]/) : [];
  const names = items.map((item) => {
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      for (const key of ["id", "key", "name", "playstyle", "playStyle", "slug"]) {
        const v = o[key];
        if (typeof v === "string" && v.trim()) return v.trim();
      }
    }
    return "";
  }).filter(Boolean);
  return [...new Set(names)];
}

const readable = (style: string) => style.replace(/^PLAYSTYLE_/, "").replace(/_/g, " ");
const iconUrl = (name: string) => `https://cdn.fcmobileforum.com/icons/playstyles/playstyle_256_${name}.png`;

/** Never hides a playstyle: tries the exact icon, then the base icon without the level suffix, then a text badge. */
function PlaystyleIcon({ style }: { style: string }) {
  const [stage, setStage] = useState(0);
  const base = style.replace(/_[123]$/, "");
  const label = readable(style);
  if (stage >= 2 || (stage === 1 && base === style)) {
    return (
      <span title={label} className="grid aspect-square w-full place-items-center overflow-hidden rounded-[2px] bg-accent/25 text-[6px] font-bold leading-none text-accent">
        {readable(base).slice(0, 2)}
      </span>
    );
  }
  return (
    <img key={stage} src={iconUrl(stage === 0 ? style : base)} alt={label} title={label} className="aspect-square w-full object-contain" loading="lazy"
      onError={() => setStage((s) => s + 1)} />
  );
}

export function PlayerArtwork({ player, ovr, className }: { player: Player; ovr?: number | undefined; className?: string }) {
  const styles = playstyleList(player);
  return (
    <div dir="ltr" className={cn("player-artwork relative isolate aspect-square w-full", className)}>
      {player.cardArtBackgroundUrl && <img src={player.cardArtBackgroundUrl} alt="" className="absolute inset-0 h-full w-full object-contain" loading="lazy" />}
      <img src={player.playerImage} alt={player.playerName} loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
      <div className="card-rating absolute left-[14.06%] top-[1.56%] flex h-[31.25%] w-[31.25%] items-center justify-center font-display font-bold leading-none">{ovr ?? player.ovr}</div>
      <div className="card-position absolute left-[21.875%] top-[25%] flex h-[7.8125%] w-[15.625%] items-center justify-center font-display font-bold leading-none">{player.position}</div>
      <div className="card-player-name absolute left-[22.65%] top-[64.06%] flex h-[10.94%] w-[54.69%] items-center justify-center overflow-hidden font-display font-bold uppercase leading-none">
        <span className="block max-w-full truncate">{player.playerName}</span>
      </div>
      {player.nationFlagUrl && <img src={player.nationFlagUrl} alt={player.nation ?? ""} className="absolute left-[32.03%] top-[73.44%] size-[9.375%] object-contain" loading="lazy" />}
      {player.clubLogoUrl && <img src={player.clubLogoUrl} alt={player.club ?? ""} className="absolute left-[57.03%] top-[73.44%] size-[9.375%] object-contain" loading="lazy" />}
      {styles.length > 0 && <div aria-label="Card PlayStyles" className="absolute left-[1.6%] top-[8.15%] flex w-[16%] flex-col gap-[2%] rounded-sm border border-border bg-background/90 p-[1%]">
        {styles.map((style) => <PlaystyleIcon key={style} style={style} />)}
      </div>}
    </div>
  );
}

export function PlayerPlaystyles({ player }: { player: Player }) {
  const styles = playstyleList(player);
  if (!styles.length) return null;
  return (
    <ul aria-label="PlayStyles" className="flex flex-wrap justify-center gap-1">
      {styles.map((style) => (
        <li key={style} className="max-w-full rounded border border-accent/40 bg-accent/10 px-1.5 py-1 text-[10px] font-semibold text-accent">
          {style.replace(/^PLAYSTYLE_/, "").replace(/_([123])$/, (_, level: string) => level === "1" ? "" : level === "2" ? "+" : "++").replace(/_/g, " ")}
        </li>
      ))}
    </ul>
  );
}
