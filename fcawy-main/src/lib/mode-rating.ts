import type { Player } from "./fc-types";

export type Mode = "vsa" | "h2h" | "mm";
export type BranchKey = "passing" | "dribbling" | "defending" | "physical";
export type Level = "elite" | "strong" | "good" | "ok" | "weak";
type Group = "GK" | "CB" | "FB" | "CDM" | "CM" | "CAM" | "WIDE" | "ST";

export const MODES: Mode[] = ["vsa", "h2h", "mm"];

/** The four attributes each upgrade branch adds +20 to once the card's core skill is at level 2. */
export const BRANCH_STATS: Record<BranchKey, string[]> = {
  passing: ["crossing", "longPassing", "shortPassing", "vision"],
  dribbling: ["ballControl", "dribbling", "reactions", "agility"],
  defending: ["awareness", "marking", "standingTackle", "slidingTackle"],
  physical: ["aggression", "strength", "balance", "jumping"],
};
export const BRANCH_BONUS = 20;

const GROUP_BY_POSITION: Record<string, Group> = {
  GK: "GK", CB: "CB", LB: "FB", RB: "FB", LWB: "FB", RWB: "FB", CDM: "CDM", CM: "CM", CAM: "CAM",
  LM: "WIDE", RM: "WIDE", LW: "WIDE", RW: "WIDE", ST: "ST", CF: "ST",
};

/** How much each attribute matters for a position group (before the game mode adjusts it). */
const WEIGHTS: Record<Group, Record<string, number>> = {
  ST: { finishing: 3, shotPower: 2.2, positioning: 2.2, acceleration: 1.6, sprintSpeed: 1.5, ballControl: 1.2, reactions: 1, dribbling: 1, strength: 0.8, headingAccuracy: 0.6, volleys: 0.6, agility: 0.5, stamina: 0.6 },
  WIDE: { acceleration: 2, sprintSpeed: 2, dribbling: 2, ballControl: 1.6, agility: 1.4, finishing: 1.2, crossing: 1, shortPassing: 1, positioning: 1, vision: 0.8, shotPower: 0.8, stamina: 0.8 },
  CAM: { vision: 2, shortPassing: 2, ballControl: 1.8, dribbling: 1.6, positioning: 1.2, finishing: 1, longShot: 1, agility: 1, reactions: 1, longPassing: 1, curve: 0.6, acceleration: 0.8, stamina: 0.6 },
  CM: { shortPassing: 2, vision: 1.6, ballControl: 1.6, longPassing: 1.4, stamina: 1.2, awareness: 1, standingTackle: 1, dribbling: 1, reactions: 1, strength: 0.8, marking: 0.6, sprintSpeed: 0.6 },
  CDM: { awareness: 2, standingTackle: 2, marking: 1.6, strength: 1.4, aggression: 1.2, stamina: 1.2, shortPassing: 1.4, longPassing: 1, ballControl: 1, reactions: 1, slidingTackle: 0.8, sprintSpeed: 0.6 },
  CB: { marking: 2, standingTackle: 2, awareness: 2, headingAccuracy: 1.6, strength: 1.6, jumping: 1.4, aggression: 1, slidingTackle: 1, sprintSpeed: 1.2, acceleration: 1, reactions: 0.6, shortPassing: 0.4, stamina: 0.5 },
  FB: { sprintSpeed: 1.6, acceleration: 1.4, stamina: 1.4, standingTackle: 1.4, marking: 1.2, awareness: 1.2, crossing: 1.2, shortPassing: 1, slidingTackle: 1, dribbling: 0.8, ballControl: 0.8, strength: 0.6 },
  GK: { gkDiving: 2, gkReflexes: 2, gkHandling: 1.6, gkPositioning: 1.6, gkKicking: 0.5 },
};

const ATTACK = new Set(["finishing", "shotPower", "positioning", "volleys", "longShot"]);
const DEFENCE = new Set(["awareness", "marking", "standingTackle", "slidingTackle", "aggression"]);
const SPEED = new Set(["acceleration", "sprintSpeed", "agility", "balance"]);
const PASSING = new Set(["shortPassing", "longPassing", "vision", "crossing"]);

/** Game modes change what matters: Vs Attack is about finishing chances, Head to Head about control and pace, Manager Mode about stamina and awareness. */
function modeMultiplier(mode: Mode, stat: string): number {
  if (mode === "vsa") return ATTACK.has(stat) ? 1.3 : stat === "stamina" ? 0.5 : PASSING.has(stat) ? 1.1 : 1;
  if (mode === "h2h") return SPEED.has(stat) ? 1.3 : DEFENCE.has(stat) ? 1.1 : stat === "ballControl" || stat === "dribbling" ? 1.1 : stat === "strength" || stat === "jumping" ? 1.1 : 1;
  return stat === "stamina" ? 1.5 : stat === "awareness" || stat === "reactions" || stat === "positioning" ? 1.3 : SPEED.has(stat) ? 0.9 : stat === "dribbling" ? 0.8 : PASSING.has(stat) || DEFENCE.has(stat) ? 1.1 : 1;
}

const STYLES: Record<Group, string[]> = {
  ST: ["CLINICAL_FINISHER", "POWER_SHOT", "FINESSE_SHOT", "CHIP_MASTER", "PENALTY_EXPERT"],
  WIDE: ["SPEED_DRIBBLER", "TRICKSTER", "WHIPPED_CROSSER", "FINESSE_SHOT", "ACCELERATOR"],
  CAM: ["TIKI_TAKA", "INCISIVE_THROUGH", "BULLET_PASS", "TRICKSTER", "DRIVEN_LOB_THROUGH"],
  CM: ["TIKI_TAKA", "BULLET_PASS", "RELENTLESS_STAMINA", "INTIMIDATOR"],
  CDM: ["STAND_TACKLE_MASTER", "HARD_TACKLE_MASTER", "INTIMIDATOR", "BULLET_PASS", "RELENTLESS_STAMINA"],
  CB: ["STAND_TACKLE_MASTER", "HARD_TACKLE_MASTER", "AERIAL_DEFENSE", "INTIMIDATOR"],
  FB: ["ACCELERATOR", "RELENTLESS_STAMINA", "WHIPPED_CROSSER", "SLIDE_TACKLE", "STAND_TACKLE_MASTER"],
  GK: ["DEFLECTOR", "SUPER_RUSH"],
};

export const STAT_NAMES: Record<string, { ar: string; en: string }> = {
  finishing: { ar: "إنهاء", en: "Finishing" }, shotPower: { ar: "قوة التسديد", en: "Shot power" }, positioning: { ar: "التمركز الهجومي", en: "Att. positioning" },
  acceleration: { ar: "التسارع", en: "Acceleration" }, sprintSpeed: { ar: "سرعة الجري", en: "Sprint speed" }, ballControl: { ar: "التحكم", en: "Ball control" },
  reactions: { ar: "ردة الفعل", en: "Reactions" }, dribbling: { ar: "المراوغة", en: "Dribbling" }, strength: { ar: "القوة", en: "Strength" },
  headingAccuracy: { ar: "الضربات الرأسية", en: "Heading" }, volleys: { ar: "الكرات الطائرة", en: "Volleys" }, agility: { ar: "الرشاقة", en: "Agility" },
  crossing: { ar: "العرضيات", en: "Crossing" }, shortPassing: { ar: "التمرير القصير", en: "Short passing" }, vision: { ar: "الرؤية", en: "Vision" },
  stamina: { ar: "التحمل", en: "Stamina" }, longShot: { ar: "التسديد البعيد", en: "Long shots" }, longPassing: { ar: "التمرير الطويل", en: "Long passing" },
  curve: { ar: "الكرات الملتفة", en: "Curve" }, awareness: { ar: "الوعي الدفاعي", en: "Def. awareness" }, standingTackle: { ar: "الالتحام الواقف", en: "Standing tackle" },
  marking: { ar: "المراقبة", en: "Marking" }, aggression: { ar: "العدوانية", en: "Aggression" }, slidingTackle: { ar: "الانزلاق", en: "Sliding tackle" },
  jumping: { ar: "القفز", en: "Jumping" }, balance: { ar: "التوازن", en: "Balance" }, gkDiving: { ar: "الارتماء", en: "Diving" },
  gkReflexes: { ar: "ردود الفعل", en: "Reflexes" }, gkHandling: { ar: "الإمساك", en: "Handling" }, gkPositioning: { ar: "التمركز", en: "Positioning" }, gkKicking: { ar: "الركل", en: "Kicking" },
};

export interface StatNote { stat: string; value: number }
export interface ModeRating { mode: Mode; score: number; level: Level; strengths: StatNote[]; cautions: StatNote[] }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;
export const groupOf = (position: string): Group | null => GROUP_BY_POSITION[position] ?? null;

export function levelOf(score: number): Level {
  return score >= 8.5 ? "elite" : score >= 7.5 ? "strong" : score >= 6.5 ? "good" : score >= 5 ? "ok" : "weak";
}

function styleIds(p: Player): string[] {
  const raw = p.playstyles;
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
}

/** Weighted average of the card's attributes for a role and mode; extra values are added on top (used for skill branches). */
function weightedAverage(p: Player, group: Group, mode: Mode, add: Record<string, number> = {}) {
  const attrs = p.attributes ?? {};
  let sum = 0, total = 0;
  const parts: { stat: string; value: number; weight: number }[] = [];
  for (const [stat, base] of Object.entries(WEIGHTS[group])) {
    const raw = attrs[stat];
    if (typeof raw !== "number") continue;
    const weight = base * modeMultiplier(mode, stat);
    const value = raw + (add[stat] ?? 0);
    sum += weight * value;
    total += weight;
    parts.push({ stat, value, weight });
  }
  return { avg: total ? sum / total : 0, parts, known: total > 0 };
}

/**
 * Calibration from real 123-124 cards: a card whose key attributes sit about 30 above its OVR (a natural fit) lands near 8.5,
 * one about 2 above (a poor fit for the role) lands near 4, and each point of difference moves the score by 0.16.
 */
const scale = (avg: number, ovr: number) => 4 + (avg - ovr - 2) * 0.16;

function bonus(p: Player, group: Group, mode: Mode): number {
  let b = 0;
  const attacker = group === "ST" || group === "WIDE" || group === "CAM";
  if (attacker && mode !== "mm") b += clamp(((p.weakFoot ?? 3) - 3) * 0.2, -0.4, 0.4);
  if (attacker && mode === "h2h") b += clamp(((p.skillMove ?? 3) - 3) * 0.15, -0.3, 0.3);
  if (mode === "mm") {
    if (attacker) b += ((p.workRateAtt ?? 1) - 1) * 0.25;
    else if (group !== "GK") b += ((p.workRateDef ?? 1) - 1) * 0.25;
  }
  const relevant = STYLES[group];
  let styles = 0;
  for (const id of styleIds(p)) {
    const m = /^PLAYSTYLE_(.+?)_([123])$/.exec(id);
    if (m && relevant.includes(m[1] as string)) styles += 0.2 * Number(m[2]);
  }
  return b + Math.min(styles, 0.8);
}

/** Estimated 0-10 scores for Vs Attack, Head to Head and Manager Mode. A model built from the card's attributes, not an official number. */
export function rateModes(p: Player, add: Record<string, number> = {}): ModeRating[] | null {
  const group = groupOf(p.position);
  if (!group) return null;
  const out: ModeRating[] = [];
  for (const mode of MODES) {
    const { avg, parts, known } = weightedAverage(p, group, mode, add);
    if (!known) return null;
    const score = round1(clamp(scale(avg, p.ovr) + bonus(p, group, mode), 0, 10));
    const ranked = parts.map((x) => ({ stat: x.stat, value: x.value, delta: (x.value - avg) * x.weight })).sort((a, b) => b.delta - a.delta);
    out.push({
      mode, score, level: levelOf(score),
      strengths: ranked.filter((x) => x.delta > 0).slice(0, 3).map(({ stat, value }) => ({ stat, value })),
      cautions: ranked.filter((x) => x.value < avg - 10).slice(-2).reverse().map(({ stat, value }) => ({ stat, value })),
    });
  }
  return out;
}

export interface BranchAdvice { mode: Mode; picks: BranchKey[]; gains: Record<BranchKey, number> }

/** Branch slots for a rank: 1 point each for the core skill levels 1 and 2, then 1 point per branch. */
export const branchSlots = (rank: number) => clamp(Math.floor(rank) - 2, 0, 4);

/** Which upgrade branches add the most to each mode's score for this card. Outfield cards only. */
export function adviseBranches(p: Player, rank: number): BranchAdvice[] | null {
  const group = groupOf(p.position);
  if (!group || group === "GK") return null;
  const keys = Object.keys(BRANCH_STATS) as BranchKey[];
  const advice: BranchAdvice[] = [];
  for (const mode of MODES) {
    const before = weightedAverage(p, group, mode);
    if (!before.known) return null;
    const gains = {} as Record<BranchKey, number>;
    for (const key of keys) {
      const add = Object.fromEntries(BRANCH_STATS[key].map((s) => [s, BRANCH_BONUS]));
      gains[key] = round1(scale(weightedAverage(p, group, mode, add).avg, p.ovr) - scale(before.avg, p.ovr));
    }
    const picks = [...keys].sort((a, b) => gains[b] - gains[a]).slice(0, branchSlots(rank));
    advice.push({ mode, picks, gains });
  }
  return advice;
}

/** Attribute bonuses for a set of chosen branches (each branch adds BRANCH_BONUS to its four attributes). */
export function branchBonuses(picks: BranchKey[]): Record<string, number> {
  const add: Record<string, number> = {};
  for (const key of picks) for (const stat of BRANCH_STATS[key]) add[stat] = (add[stat] ?? 0) + BRANCH_BONUS;
  return add;
}

/** One combined recommendation across the three modes. */
export function overallBranches(advice: BranchAdvice[], rank: number): BranchKey[] {
  const keys = Object.keys(BRANCH_STATS) as BranchKey[];
  const total = (k: BranchKey) => advice.reduce((s, a) => s + a.gains[k], 0);
  return [...keys].sort((a, b) => total(b) - total(a)).slice(0, branchSlots(rank));
}

/** Unrounded, unclamped model scores for the three modes, used to rank cards against each other. */
export function rawModeScores(p: Player, add: Record<string, number> = {}): number[] | null {
  const group = groupOf(p.position);
  if (!group) return null;
  const out: number[] = [];
  for (const mode of MODES) {
    const { avg, known } = weightedAverage(p, group, mode, add);
    if (!known) return null;
    out.push(scale(avg, p.ovr) + bonus(p, group, mode));
  }
  return out;
}

/** Identifies one card design. The source lists a tradable and an untradable copy of many cards with identical stats. */
export const cardKey = (p: Pick<Player, "id" | "playerId" | "program" | "ovr">) => `${p.playerId ?? p.id}-${p.program ?? ""}-${p.ovr}`;

export interface PeerRank { rank: number; total: number; beats: number }

/** Where a value stands among other cards: rank 1 is best, beats is the percentage of the others it is above. */
export function rankAmong(value: number, others: number[]): PeerRank {
  const higher = others.filter((v) => v > value + 1e-9).length;
  const lower = others.filter((v) => v < value - 1e-9).length;
  const ties = others.length - higher - lower;
  return {
    rank: higher + 1,
    total: others.length + 1,
    beats: others.length ? Math.round(((lower + ties / 2) / others.length) * 100) : 0,
  };
}
