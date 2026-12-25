import { describe, expect, it } from "vitest";
import { adviseBranches, branchBonuses, branchSlots, levelOf, overallBranches, rateModes } from "./mode-rating";
import type { Player } from "./fc-types";

const striker = { position: "ST", ovr: 124, weakFoot: 3, skillMove: 3, workRateAtt: 2, workRateDef: 0, playstyles: ["PLAYSTYLE_CLINICAL_FINISHER_2"],
  attributes: { acceleration: 153, aggression: 136, awareness: 95, ballControl: 146, crossing: 105, dribbling: 145, headingAccuracy: 150, longPassing: 125, marking: 77, sprintSpeed: 149, shortPassing: 128, finishing: 158, shotPower: 157, stamina: 72, strength: 152, positioning: 155, reactions: 150, longShot: 152, agility: 139, balance: 143, jumping: 158, standingTackle: 92, slidingTackle: 77, volleys: 152, vision: 130 } } as unknown as Player;
const centreBack = { position: "CB", ovr: 123, weakFoot: 3, skillMove: 2, workRateAtt: 0, workRateDef: 2, playstyles: ["PLAYSTYLE_STAND_TACKLE_MASTER_1"],
  attributes: { acceleration: 143, aggression: 156, awareness: 159, ballControl: 139, crossing: 129, dribbling: 110, headingAccuracy: 159, longPassing: 129, marking: 158, sprintSpeed: 146, shortPassing: 132, finishing: 108, shotPower: 125, stamina: 89, strength: 159, positioning: 141, reactions: 156, longShot: 116, agility: 130, balance: 136, jumping: 153, standingTackle: 158, slidingTackle: 160, volleys: 76, vision: 114 } } as unknown as Player;

describe("rateModes", () => {
  it("gives a natural fit a high score and a poor fit a low one", () => {
    const fit = rateModes(centreBack)!;
    const poor = rateModes({ ...centreBack, position: "ST" } as Player)!;
    expect(fit[0]?.score).toBeGreaterThan(8);
    expect(poor[0]?.score).toBeLessThan(6);
  });
  it("keeps scores between 0 and 10 and explains them", () => {
    for (const r of rateModes(striker)!) {
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(10);
      expect(r.strengths.length).toBeGreaterThan(0);
    }
  });
  it("returns nothing for unknown positions", () => {
    expect(rateModes({ ...striker, position: "XX" } as Player)).toBeNull();
  });
  it("maps scores to levels", () => {
    expect(levelOf(8.6)).toBe("elite");
    expect(levelOf(4.9)).toBe("weak");
  });
});

describe("skill branches", () => {
  it("gives one branch per point after the first two", () => {
    expect([2, 3, 4, 5, 9].map(branchSlots)).toEqual([0, 1, 2, 3, 4]);
  });
  it("keeps defending away from a striker and prefers it for a centre-back", () => {
    const st = adviseBranches(striker, 5)!;
    expect(st[0]?.picks).not.toContain("defending");
    const cb = adviseBranches(centreBack, 5)!;
    expect(cb[0]?.picks[0]).toBe("defending");
    expect(overallBranches(cb, 5)).toHaveLength(3);
  });
  it("is not offered for goalkeepers", () => {
    expect(adviseBranches({ ...centreBack, position: "GK" } as Player, 5)).toBeNull();
  });
});

describe("skill branch bonuses", () => {
  it("adds 20 to the four attributes of each chosen branch", () => {
    expect(branchBonuses(["passing"])).toEqual({ crossing: 20, longPassing: 20, shortPassing: 20, vision: 20 });
    expect(Object.keys(branchBonuses(["passing", "physical"]))).toHaveLength(8);
    expect(branchBonuses([])).toEqual({});
  });
  it("raises the mode scores when a useful branch is chosen and leaves them alone for none", () => {
    const before = rateModes(striker)!;
    const withBranch = rateModes(striker, branchBonuses(["dribbling"]))!;
    const without = rateModes(striker, branchBonuses([]))!;
    expect(without.map((r) => r.score)).toEqual(before.map((r) => r.score));
    withBranch.forEach((r, i) => expect(r.score).toBeGreaterThan(before[i]!.score));
  });
});

describe("peer ranking", () => {
  it("ranks a value among others and counts ties as half", async () => {
    const { rankAmong } = await import("./mode-rating");
    expect(rankAmong(9, [8, 7, 6, 5])).toEqual({ rank: 1, total: 5, beats: 100 });
    expect(rankAmong(5.5, [8, 7, 6, 5])).toEqual({ rank: 4, total: 5, beats: 25 });
    expect(rankAmong(7, [8, 7, 6, 5]).beats).toBe(63);
    expect(rankAmong(7, [])).toEqual({ rank: 1, total: 1, beats: 0 });
  });
  it("gives the tradable and untradable copies of one card the same key", async () => {
    const { cardKey } = await import("./mode-rating");
    const a = { id: 1, playerId: 261278, program: "programname_icons", ovr: 124 };
    expect(cardKey(a)).toBe(cardKey({ ...a, id: 2 }));
    expect(cardKey(a)).not.toBe(cardKey({ ...a, ovr: 120 }));
  });
});
