export interface SquadSlot { ovr: number; rank: number; altPenalty: number }

/** FC Mobile squad OVR: ceil(avg base OVR) + ceil(avg rank bonus) + active OVR badges. Bench players count when filled. */
export function squadOvr(starters: SquadSlot[], bench: SquadSlot[], badges: number) {
  const filledBench = bench.filter((b) => b.ovr > 0 || b.rank > 0);
  const all = [...starters, ...filledBench];
  const n = Math.max(11, 11 + filledBench.length);
  const base = all.reduce((s, p) => s + (p.ovr || 0) - (p.altPenalty || 0), 0);
  const ranks = all.reduce((s, p) => s + (p.rank || 0), 0);
  const baseAvg = Math.ceil(base / n);
  const rankAvg = Math.ceil(ranks / n);
  const playerOvrNeeded = Math.max(0, baseAvg * n - base) + 1;
  const rankNeeded = Math.max(0, rankAvg * n - ranks) + 1;
  return { squadOvr: baseAvg + rankAvg + badges, playerOvrNeeded, rankNeeded, count: n };
}

export const MAX_RANK = 5;
export const MAX_TRAINING = 30;

/**
 * Verified per-position Training 0 -> 30 face stat boosts (RenderZ Base vs Training 30, without Rank/Skill Points).
 * Outfielders order: [PAC, SHO, PAS, DRI, DEF, PHY]
 * Goalkeepers order: [DIV, HAN, KIC, REF, SPD/PHY, POS]
 */
export const TRAINING_MAX_BOOSTS: Record<string, readonly number[]> = {
  ST: [36, 29, 17, 27, 10, 32],
  CF: [36, 29, 17, 27, 10, 32],
  LW: [36, 28, 25, 33, 8, 16],
  RW: [36, 28, 25, 33, 8, 16],
  LM: [36, 20, 30, 33, 14, 9],
  RM: [36, 20, 30, 33, 14, 9],
  CAM: [24, 26, 28, 33, 9, 13],
  CM: [24, 21, 32, 30, 21, 12],
  CDM: [21, 12, 26, 26, 33, 28],
  LB: [36, 11, 24, 30, 29, 19],
  RB: [36, 11, 24, 30, 29, 19],
  LWB: [36, 11, 24, 30, 29, 19],
  RWB: [36, 11, 24, 30, 29, 19],
  CB: [21, 12, 17, 24, 36, 32],
  GK: [36, 36, 36, 36, 33, 36],
};

/**
 * Rank Up increases OVR (+1 per rank, up to 5) and grants Skill Points (handled in PlayerAnalysis).
 * Training (0..30) scales each of the 6 face stats by position and does NOT increase OVR.
 */
export function upgradePlayer(baseOvr: number, stats: number[], rank: number, training: number, position?: string) {
  const r = Math.min(Math.max(rank, 0), MAX_RANK);
  const tr = Math.min(Math.max(training, 0), MAX_TRAINING);
  const pos = (position ?? "").toUpperCase();
  const boosts = TRAINING_MAX_BOOSTS[pos] ?? [];
  return {
    ovr: baseOvr + r,
    stats: stats.map((s, i) => s + Math.round(((boosts[i] ?? 0) * tr) / MAX_TRAINING)),
  };
}

export const FORMATIONS: Record<string, string[]> = {
  "4-3-3": ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "RW", "ST"],
  "4-3-3 Attack": ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CAM", "LW", "RW", "ST"],
  "4-2-3-1": ["GK", "LB", "CB", "CB", "RB", "CDM", "CDM", "CAM", "LM", "RM", "ST"],
  "4-4-2 Flat": ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "LM", "RM", "ST", "ST"],
  "4-1-2-1-2": ["GK", "LB", "CB", "CB", "RB", "CDM", "CM", "CM", "CAM", "ST", "ST"],
  "3-4-3": ["GK", "CB", "CB", "CB", "LM", "CM", "CM", "RM", "LW", "RW", "ST"],
  "3-5-2": ["GK", "CB", "CB", "CB", "LM", "CDM", "CDM", "RM", "CAM", "ST", "ST"],
  "5-3-2": ["GK", "CB", "CB", "CB", "LWB", "RWB", "CM", "CM", "CM", "ST", "ST"],
  "5-2-1-2": ["GK", "CB", "CB", "CB", "LWB", "RWB", "CM", "CM", "CAM", "ST", "ST"],
};
