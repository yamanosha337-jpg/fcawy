import { describe, expect, it } from "vitest";
import { coreSkillBonuses, getAllCoreSkills, getCoreSkillById, getCoreSkillsForPosition } from "./core-skills";
import { STAT_NAMES } from "./mode-rating";

describe("core-skills", () => {
  it("loads all 31 unique Core Skills with valid STAT_NAMES keys", () => {
    const all = getAllCoreSkills();
    expect(all).toHaveLength(31);
    const ids = new Set(all.map((s) => s.id));
    expect(ids.size).toBe(31);

    for (const skill of all) {
      expect(skill.stats.length).toBe(skill.tier === "modern" ? (skill.positions.includes("GK") ? 7 : 8) : 3);
      for (const stat of skill.stats) {
        expect(STAT_NAMES[stat], `Unknown stat key "${stat}" in ${skill.name}`).toBeDefined();
      }
      for (const coreOnly of skill.coreOnlyStats) {
        expect(skill.stats, `coreOnly stat "${coreOnly}" missing from stats in ${skill.name}`).toContain(coreOnly);
      }
    }
  });

  it("filters Core Skills by position with modern skills first", () => {
    const st = getCoreSkillsForPosition("ST");
    expect(st.some((s) => s.id === "advance-forward")).toBe(true);
    expect(st.some((s) => s.id === "poacher")).toBe(true);
    expect(st.some((s) => s.id === "striker")).toBe(true);
    expect(st[st.length - 1]?.tier).toBe("classic");

    const gk = getCoreSkillsForPosition("GK");
    expect(gk.map((s) => s.id)).toEqual(["shot-stopper", "sweeper-keeper", "goal-keeper"]);
  });

  it("computes Lv.1 and Lv.2 bonuses accurately", () => {
    const poacher = getCoreSkillById("poacher");
    expect(poacher).not.toBeNull();
    expect(coreSkillBonuses(poacher, 1)).toMatchObject({ finishing: 10, acceleration: 10 });
    expect(coreSkillBonuses(poacher, 2)).toMatchObject({ finishing: 20, acceleration: 20 });

    const striker = getCoreSkillById("striker");
    expect(coreSkillBonuses(striker, 1)).toEqual({ finishing: 7, volleys: 7, shotPower: 7 });
    expect(coreSkillBonuses(striker, 2)).toEqual({ finishing: 14, volleys: 14, shotPower: 14 });
  });
});
