import { useState } from "react";
import type { Player } from "@/lib/fc-types";
import { cn } from "@/lib/utils";
import { playstyleIconCandidates, playstyleName } from "@/lib/playstyle-icons";
import { getPlaystyleInfo, PLAYSTYLE_CATEGORY_LABELS } from "@/lib/playstyle-guide";
import { useI18n } from "@/lib/i18n";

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


/** Never hides a playstyle: tries every known icon URL, then shows a neutral glyph (the name is in the tooltip and the chips). */
function PlaystyleIcon({ style, icon }: { style: string; icon?: string | undefined }) {
  const [stage, setStage] = useState(0);
  const candidates = playstyleIconCandidates(style, icon);
  const label = playstyleName(style);
  const url = candidates[stage];
  if (!url) {
    return (
      <span title={label} className="grid aspect-square w-full place-items-center">
        <span className="size-[55%] rotate-45 rounded-[2px] border border-muted-foreground/60" />
      </span>
    );
  }
  return <img key={url} src={url} alt={label} title={label} className="aspect-square w-full object-contain" loading="lazy" onError={() => setStage((n) => n + 1)} />;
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

export function PlayerPlaystyles({ player, names }: { player: Player; names?: string[] | undefined }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [selected, setSelected] = useState<string | null>(null);
  const styles = playstyleList(player);
  if (!styles.length) return null;
  const activeInfo = selected ? getPlaystyleInfo(selected) : undefined;
  return (
    <div className="space-y-2">
      <ul aria-label="PlayStyles" className="flex flex-wrap justify-center gap-1">
        {styles.map((style, index) => {
          const given = names?.[index];
          const level = /_([123])$/.exec(style)?.[1];
          const label = given ? `${given}${level === "2" ? "+" : level === "3" ? "++" : ""}` : playstyleName(style);
          const info = getPlaystyleInfo(style) ?? (given ? getPlaystyleInfo(given) : undefined);
          const isOpen = selected === (info?.id ?? style);
          const desc = info ? (ar ? info.descAr : info.descEn) : undefined;
          return (
            <li key={style} className="max-w-full">
              {info ? (
                <button
                  type="button"
                  title={desc}
                  aria-expanded={isOpen}
                  onClick={() => setSelected((cur) => (cur === info.id ? null : info.id))}
                  className={cn(
                    "max-w-full rounded border px-1.5 py-1 text-[10px] font-semibold uppercase transition",
                    isOpen
                      ? "border-accent bg-accent/25 text-accent shadow-sm"
                      : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20",
                  )}
                >
                  {label}
                </button>
              ) : (
                <span className="inline-block max-w-full rounded border border-accent/40 bg-accent/10 px-1.5 py-1 text-[10px] font-semibold uppercase text-accent">
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {activeInfo && (
        <div className="rounded-xl border border-accent/40 bg-background/70 p-2 text-center text-[11px] leading-5">
          <div className="flex items-center justify-center gap-1.5 font-bold text-accent">
            <span dir="ltr">{activeInfo.name}</span>
            <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
              {ar ? PLAYSTYLE_CATEGORY_LABELS[activeInfo.category].ar : PLAYSTYLE_CATEGORY_LABELS[activeInfo.category].en}
            </span>
          </div>
          <p className="mt-1 text-muted-foreground">{ar ? activeInfo.descAr : activeInfo.descEn}</p>
        </div>
      )}
    </div>
  );
}
