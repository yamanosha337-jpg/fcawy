import { describe, expect, it } from "vitest";
import { compareCards } from "./coach-compare";

describe("compareCards", () => {
  it("prefers the 123 keeper (max 128) over the 120 keeper upgraded to 125", () => {
    const r = compareCards([
      { label: "starter", baseOvr: 120, displayedOvr: 125, rank: null },
      { label: "bench", baseOvr: 123, displayedOvr: 123, rank: null },
    ]);
    expect(r.cards[0]).toMatchObject({ baseOvr: 120, rank: 5, currentOvr: 125, ovrAtMaxRank: 125 });
    expect(r.cards[1]).toMatchObject({ baseOvr: 123, rank: 0, currentOvr: 123, ovrAtMaxRank: 128 });
    expect(r.atMaxRank).toEqual({ winner: "bench", gap: 3 });
    expect(r.atCurrentRank).toEqual({ winner: "starter", gap: 2 });
  });

  it("derives base from displayed OVR and rank", () => {
    const r = compareCards([{ label: "a", baseOvr: null, displayedOvr: 118, rank: 3 }, { label: "b", baseOvr: 112, displayedOvr: null, rank: 5 }]);
    expect(r.cards[0]).toMatchObject({ baseOvr: 115, ovrAtMaxRank: 120 });
    expect(r.atMaxRank).toEqual({ winner: "a", gap: 3 });
  });

  it("does not guess when only a displayed OVR is known", () => {
    const r = compareCards([{ label: "a", baseOvr: null, displayedOvr: 125, rank: null }, { label: "b", baseOvr: 123, displayedOvr: null, rank: null }]);
    expect(r.cards[0]?.ovrAtMaxRank).toBeNull();
    expect(r.cards[0]?.note).toContain("base OVR and rank are needed");
    expect(r.atMaxRank).toBeNull();
  });

  it("reports a tie", () => {
    const r = compareCards([{ label: "a", baseOvr: 120, displayedOvr: null, rank: 0 }, { label: "b", baseOvr: 120, displayedOvr: 125, rank: 5 }]);
    expect(r.atMaxRank).toEqual({ winner: "tie", gap: 0 });
  });
});
