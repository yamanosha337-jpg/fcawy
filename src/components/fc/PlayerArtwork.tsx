import { useState } from "react";
import type { Player } from "@/lib/fc-types";
import { cn } from "@/lib/utils";

export type PlaystyleEntry = { id: string; icon?: string };

/** Accepts the shapes the source API may return and pairs each style id with the icon URL the API gave for the same position. */
export function playstyleEntries(player: Player): PlaystyleEntry[] {
  const raw: unknown = player.playstyles;
  const items: unknown[] = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/[,;|]/) : [];
  const icons: unknown[] = Array.isArray(player.playstyleIcons) ? player.playstyleIcons : [];
  const seen = new Set<string>();
  const out: PlaystyleEntry[] = [];
  items.forEach((item, index) => {
    let id = "";
    if (typeof item === "string") id = item.trim();
    else if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      for (const key of ["id", "key", "name", "playstyle", "playStyle", "slug"]) {
        const v = o[key];
        if (typeof v === "string" && v.trim()) { id = v.trim(); break; }
      }
    }
    if (!id || seen.has(id)) return;
    seen.add(id);
    const icon = icons[index];
    out.push(typeof icon === "string" && icon ? { id, icon } : { id });
  });
  return out;
}

export const playstyleList = (player: Player): string[] => playstyleEntries(player).map((e) => e.id);

const readable = (style: string) => style.replace(/^PLAYSTYLE_/, "").replace(/_/g, " ");
const iconUrl = (name: string) => `https://cdn.fcmobileforum.com/icons/playstyles/playstyle_256_${name}.png`;

/** Never hides a playstyle: tries the exact icon, then other level variants of the same style, then a text badge. */
function PlaystyleIcon({ style, icon }: { style: string; icon?: string | undefined }) {
  const [stage, setStage] = useState(0);
  const base = style.replace(/_[0-3]$/, "");
  const candidates = [...new Set([...(icon ? [icon] : []), ...[style, `${base}_0`, `${base}_1`, `${base}_2`, `${base}_3`, base].map(iconUrl)])];
  const label = readable(style);
  const name = candidates[stage];
  if (!name) {
    return (
      <span title={label} className="grid aspect-square w-full place-items-center overflow-hidden rounded-[2px] bg-accent/25 text-[6px] font-bold leading-none text-accent">
        {readable(base).slice(0, 2)}
      </span>
    );
  }
  return (
    <img key={name} src={name} alt={label} title={label} className="aspect-square w-full object-contain" loading="lazy"
      onError={() => setStage((n) => n + 1)} />
  );
}

export function PlayerArtwork({ player, ovr, className }: { player: Player; ovr?: number | undefined; className?: string }) {
  const styles = playstyleEntries(player);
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
        {styles.map((e) => <PlaystyleIcon key={e.id} style={e.id} icon={e.icon} />)}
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
