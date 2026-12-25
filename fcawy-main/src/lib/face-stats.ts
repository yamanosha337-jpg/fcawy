import type { Player } from "./fc-types";

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * The six numbers shown on a card. Outfield players use stats1 to stats6 (PAC to PHY).
 * Goalkeepers use DIV, HAN, KIC, REF, SPD, POS; when the source leaves stats1 to stats6 at zero for a keeper,
 * the values come from its goalkeeper block, then from the detailed attributes.
 */
export function faceStats(p: Player): number[] {
  const base = [p.stats1, p.stats2, p.stats3, p.stats4, p.stats5, p.stats6].map((v) => (isNum(v) ? v : 0));
  if (p.position !== "GK" || base.some(Boolean)) return base;

  const g = p.gkStats;
  if (g) {
    const fromBlock = [g["diving"], g["handling"], g["kicking"], g["reflexes"], g["physical"] ?? g["speed"], g["positioning"]];
    if (fromBlock.some((v) => isNum(v) && v > 0)) return fromBlock.map((v) => (isNum(v) ? v : 0));
  }
  const a = p.attributes;
  if (a && isNum(a["gkDiving"]) && a["gkDiving"] > 20) {
    const speed = isNum(a["acceleration"]) && isNum(a["sprintSpeed"]) ? Math.round(a["acceleration"] * 0.45 + a["sprintSpeed"] * 0.55) : 0;
    return [a["gkDiving"], a["gkHandling"] ?? 0, a["gkKicking"] ?? 0, a["gkReflexes"] ?? 0, speed, a["gkPositioning"] ?? 0];
  }
  return base;
}
