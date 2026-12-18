import { describe, expect, it } from "vitest";
import { faceStats } from "./face-stats";
import type { Player } from "./fc-types";

const gk = (extra: Partial<Player>) => ({ id: 1, playerName: "Keeper", ovr: 120, position: "GK", stats1: 0, stats2: 0, stats3: 0, stats4: 0, stats5: 0, stats6: 0, ...extra }) as Player;

describe("faceStats", () => {
  it("keeps the normal six numbers when they exist", () => {
    expect(faceStats({ ...gk({}), position: "CB", stats1: 144, stats2: 115, stats3: 123, stats4: 131, stats5: 158, stats6: 156 })).toEqual([144, 115, 123, 131, 158, 156]);
    expect(faceStats(gk({ stats1: 120, stats2: 118, stats3: 90, stats4: 121, stats5: 70, stats6: 119 }))).toEqual([120, 118, 90, 121, 70, 119]);
  });
  it("uses the goalkeeper block when a keeper's six numbers are zero", () => {
    const p = gk({ gkStats: { diving: 125, positioning: 124, handling: 122, reflexes: 126, kicking: 100, physical: 90 } });
    expect(faceStats(p)).toEqual([125, 122, 100, 126, 90, 124]);
  });
  it("falls back to the detailed attributes", () => {
    const p = gk({ attributes: { gkDiving: 120, gkHandling: 119, gkKicking: 95, gkReflexes: 123, gkPositioning: 121, acceleration: 60, sprintSpeed: 62 } });
    expect(faceStats(p)).toEqual([120, 119, 95, 123, 61, 121]);
  });
  it("does not invent numbers for an outfielder or a keeper with no data", () => {
    expect(faceStats({ ...gk({}), position: "ST" })).toEqual([0, 0, 0, 0, 0, 0]);
    expect(faceStats(gk({ attributes: { gkDiving: 8 } }))).toEqual([0, 0, 0, 0, 0, 0]);
  });
});
