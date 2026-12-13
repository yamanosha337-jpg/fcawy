import { describe, expect, it } from "vitest";
import { squadOvr, upgradePlayer } from "./ovr";

const slot = (ovr: number, rank = 0) => ({ ovr, rank, altPenalty: 0 });

describe("squad OVR", () => {
  it("rounds the starting XI average up", () => {
    const xi = [...Array(10)].map(() => slot(110)).concat(slot(111));
    expect(squadOvr(xi, [], 0).squadOvr).toBe(111);
  });
  it("adds badges and rank averages", () => {
    const xi = [...Array(11)].map(() => slot(110, 1));
    expect(squadOvr(xi, [], 2).squadOvr).toBe(113);
  });
  it("tells how many OVR points are needed for the next number", () => {
    const xi = [...Array(11)].map(() => slot(110));
    expect(squadOvr(xi, [], 0).playerOvrNeeded).toBe(1);
  });
  it("counts filled bench players in the average", () => {
    const xi = [...Array(11)].map(() => slot(110));
    expect(squadOvr(xi, [slot(99)], 0).count).toBe(12);
  });
});

describe("max upgrade", () => {
  it("shows all six estimated face stats at maximum rank and training", () => {
    expect(upgradePlayer(115, [100, 101, 102, 103, 104, 105], 5, 30).stats).toEqual([140, 141, 142, 143, 144, 145]);
  });
  it("max rank and training add 10 OVR", () => {
    expect(upgradePlayer(115, [100], 5, 30).ovr).toBe(125);
  });
});
