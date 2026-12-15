/**
 * Icons that the source CDN does not have can be added here by hand: put the image in public/playstyles/
 * and map the playstyle id (with or without its level suffix) to its path, e.g.
 *   PLAYSTYLE_AERIAL_DEFENSE: "/playstyles/aerial-defense.png"
 */
export const LOCAL_PLAYSTYLE_ICONS: Record<string, string> = {
  PLAYSTYLE_AERIAL_DEFENSE: "/playstyles/precision-header.png",
};

/** In-game names that differ from the id the source API sends. Add more here as you confirm them. */
export const PLAYSTYLE_NAMES: Record<string, string> = {
  PLAYSTYLE_AERIAL_DEFENSE: "Precision Header",
};

const CDN = "https://cdn.fcmobileforum.com/icons/playstyles";
const stripLevel = (id: string) => id.replace(/_[0-3]$/, "");

/** Display name with + / ++ for levels 2 and 3. */
export function playstyleName(id: string): string {
  const base = stripLevel(id);
  const name = PLAYSTYLE_NAMES[base] ?? base.replace(/^PLAYSTYLE_/, "").replace(/_/g, " ");
  const level = /_([123])$/.exec(id)?.[1];
  return name + (level === "2" ? "+" : level === "3" ? "++" : "");
}

/** Every URL worth trying for one playstyle icon, best guess first. */
export function playstyleIconCandidates(id: string, apiIcon?: string | null): string[] {
  const base = stripLevel(id);
  const out: string[] = [];
  const local = LOCAL_PLAYSTYLE_ICONS[id] ?? LOCAL_PLAYSTYLE_ICONS[base];
  if (local) out.push(local);
  if (apiIcon) {
    out.push(apiIcon);
    for (const size of ["128", "64"]) out.push(apiIcon.replace("_256_", `_${size}_`));
    const m = /^(.*)_[0-3](\.png)$/.exec(apiIcon);
    if (m) for (const level of [0, 1, 2, 3]) out.push(`${m[1]}_${level}${m[2]}`);
  }
  for (const name of [id, `${base}_0`, `${base}_1`, `${base}_2`, `${base}_3`, base]) out.push(`${CDN}/playstyle_256_${name}.png`);
  return [...new Set(out)].slice(0, 12);
}
