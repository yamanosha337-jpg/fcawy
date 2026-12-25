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
  it("scales all six face stats by position at training 30 (without flat rank bonuses)", () => {
    expect(upgradePlayer(115, [100, 100, 100, 100, 100, 100], 5, 30, "ST").stats).toEqual([136, 129, 117, 127, 110, 132]);
    expect(upgradePlayer(115, [100, 100, 100, 100, 100, 100], 0, 30, "GK").stats).toEqual([136, 136, 136, 136, 133, 136]);
    expect(upgradePlayer(115, [100, 100, 100, 100, 100, 100], 5, 15, "CB").stats).toEqual([111, 106, 109, 112, 118, 116]);
  });
  it("only rank up increases OVR (+5 at max rank, 0 from training)", () => {
    expect(upgradePlayer(115, [100], 5, 30, "ST").ovr).toBe(120);
    expect(upgradePlayer(115, [100], 0, 30, "ST").ovr).toBe(115);
  });
});
