/**
 * Icons that the source CDN does not have can be added here by hand: put the image in public/playstyles/
 * and map the playstyle id (with or without its level suffix) to its path, e.g.
 *   PLAYSTYLE_AERIAL_DEFENSE: "/playstyles/aerial-defense.png"
 */
export const LOCAL_PLAYSTYLE_ICONS: Record<string, string> = {
  PLAYSTYLE_AERIAL_DEFENSE: "/playstyles/precision-header.png",
  PLAYSTYLE_FINESSE_SHOT: "/playstyles/finesse-expert.png",
};

/** In-game names for the ids the source API sends (the ids are internal and often differ from the names players see). */
export const PLAYSTYLE_NAMES: Record<string, string> = {
  PLAYSTYLE_DEFLECTOR: "Deflector",
  PLAYSTYLE_SUPER_RUSH: "Rush Out",
  PLAYSTYLE_CLINICAL_FINISHER: "Clinical Finisher",
  PLAYSTYLE_PENALTY_EXPERT: "Penalty Expert",
  PLAYSTYLE_POWER_SHOT: "Power Shot",
  PLAYSTYLE_FINESSE_SHOT: "Finesse Expert",
  PLAYSTYLE_CHIP_MASTER: "Chip Shot",
  PLAYSTYLE_DEAD_BALL: "Dead Ball",
  PLAYSTYLE_TIKI_TAKA: "Tiki Taka",
  PLAYSTYLE_BULLET_PASS: "Bullet Pass",
  PLAYSTYLE_WHIPPED_CROSSER: "Whipped Cross",
  PLAYSTYLE_INCISIVE_THROUGH: "Incisive Through Pass",
  PLAYSTYLE_DRIVEN_LOB_THROUGH: "Driven Lob Through",
  PLAYSTYLE_STAND_TACKLE_MASTER: "Anticipate",
  PLAYSTYLE_HARD_TACKLE_MASTER: "Guardian",
  PLAYSTYLE_SLIDE_TACKLE: "Slide Tackle",
  PLAYSTYLE_SPEED_DRIBBLER: "Rapid",
  PLAYSTYLE_TRICKSTER: "Trickster",
  PLAYSTYLE_INTIMIDATOR: "Bruiser",
  PLAYSTYLE_ACCELERATOR: "Accelerator",
  PLAYSTYLE_RELENTLESS_STAMINA: "Relentless",
  PLAYSTYLE_AERIAL_DEFENSE: "Precision Header",
};

const CDN = "https://cdn.fcmobileforum.com/icons/playstyles";
const stripLevel = (id: string) => id.replace(/_[0-3]$/, "");

/** Internal API ids whose CDN filenames use a different slug (verified HTTP 200 for levels 1, 2, 3). */
export const CDN_PLAYSTYLE_ALIASES: Record<string, string> = {
  PLAYSTYLE_FINESSE_SHOT: "PLAYSTYLE_POWER_FINESSE",
  PLAYSTYLE_AERIAL_DEFENSE: "PLAYSTYLE_AERIAL_MASTER",
};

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
  const level = /_([0-3])$/.exec(id)?.[1];
  const cdnBase = CDN_PLAYSTYLE_ALIASES[base] ?? base;
  const cdnId = level ? `${cdnBase}_${level}` : cdnBase;
  const out: string[] = [];
  const local = LOCAL_PLAYSTYLE_ICONS[id] ?? LOCAL_PLAYSTYLE_ICONS[base];
  if (apiIcon) {
    out.push(apiIcon);
    for (const size of ["128", "64"]) out.push(apiIcon.replace("_256_", `_${size}_`));
    const m = /^(.*)_[0-3](\.png)$/.exec(apiIcon);
    if (m) for (const lv of [0, 1, 2, 3]) out.push(`${m[1]}_${lv}${m[2]}`);
  }
  for (const name of [cdnId, `${cdnBase}_0`, `${cdnBase}_1`, `${cdnBase}_2`, `${cdnBase}_3`, cdnBase]) {
    out.push(`${CDN}/playstyle_256_${name}.png`);
  }
  if (local) out.push(local);
  if (cdnBase !== base) {
    for (const name of [id, `${base}_0`, `${base}_1`, `${base}_2`, `${base}_3`, base]) {
      out.push(`${CDN}/playstyle_256_${name}.png`);
    }
  }
  return [...new Set(out)].slice(0, 16);
}
