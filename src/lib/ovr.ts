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

/** Approximate upgrade: each rank = +1 OVR & +2 face stats, every 6 training levels = +1 OVR, each level +1 face stat. */
export function upgradePlayer(baseOvr: number, stats: number[], rank: number, training: number) {
  const r = Math.min(Math.max(rank, 0), MAX_RANK);
  const tr = Math.min(Math.max(training, 0), MAX_TRAINING);
  return {
    ovr: baseOvr + r + Math.floor(tr / 6),
    stats: stats.map((s) => s + r * 2 + tr),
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
