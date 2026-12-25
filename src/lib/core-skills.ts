import rawData from "@/data/skill-point-sets.json";

export interface CoreSkill {
  id: string;
  name: string;
  positions: string[];
  tier: "modern" | "classic";
  lv1Bonus: number;
  lv2Bonus: number;
  stats: string[];
  coreOnlyStats: string[];
  hasBranch: boolean;
  bestFit: string;
}

interface SkillPointSetsFile {
  source: string;
  bySetId: Record<string, string>;
  coreSkills: CoreSkill[];
}

const data = rawData as SkillPointSetsFile;
const byId = new Map<string, CoreSkill>(data.coreSkills.map((skill) => [skill.id, skill]));

/** All 29 verified Core Skills transcribed from the Rank Skill Library. */
export function getAllCoreSkills(): CoreSkill[] {
  return data.coreSkills;
}

/** Look up a Core Skill by its slug ID. */
export function getCoreSkillById(id: string | null | undefined): CoreSkill | null {
  if (!id) return null;
  return byId.get(id) ?? null;
}

/** Look up a Core Skill when its numeric fcmobileforum skillPointSetId is mapped. */
export function getCoreSkillBySetId(setId: number | null | undefined): CoreSkill | null {
  if (typeof setId !== "number" || !Number.isFinite(setId)) return null;
  const slug = data.bySetId[String(setId)];
  return slug ? getCoreSkillById(slug) : null;
}

/** Core Skills matching a card's position, with modern (+10/+20) skills first. */
export function getCoreSkillsForPosition(position: string): CoreSkill[] {
  const pos = position.toUpperCase();
  return data.coreSkills
    .filter((s) => s.positions.includes(pos))
    .sort((a, b) => (a.tier === b.tier ? a.name.localeCompare(b.name) : a.tier === "modern" ? -1 : 1));
}

/** Attribute bonus map for a Core Skill at level 1 or level 2. */
export function coreSkillBonuses(skill: CoreSkill | null, level: 0 | 1 | 2 = 2): Record<string, number> {
  if (!skill || level === 0) return {};
  const bonus = level === 1 ? skill.lv1Bonus : skill.lv2Bonus;
  const out: Record<string, number> = {};
  for (const stat of skill.stats) out[stat] = bonus;
  return out;
}
