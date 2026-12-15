import { describe, expect, it } from "vitest";
import { playstyleEntries, playstyleList } from "./PlayerArtwork";
import type { Player } from "@/lib/fc-types";

const base = { id: 1, playerName: "x", ovr: 100, position: "CB", stats1: 0, stats2: 0, stats3: 0, stats4: 0, stats5: 0, stats6: 0 } as Player;

describe("playstyleList", () => {
  it("keeps both playstyles from an array", () => {
    expect(playstyleList({ ...base, playstyles: ["PLAYSTYLE_BLOCK_2", "PLAYSTYLE_ANTICIPATE_1"] })).toEqual(["PLAYSTYLE_BLOCK_2", "PLAYSTYLE_ANTICIPATE_1"]);
  });
  it("accepts a delimited string and removes duplicates", () => {
    expect(playstyleList({ ...base, playstyles: "PLAYSTYLE_A_1, PLAYSTYLE_B_2,PLAYSTYLE_A_1" as unknown as string[] })).toEqual(["PLAYSTYLE_A_1", "PLAYSTYLE_B_2"]);
  });
  it("accepts objects with a name-like field", () => {
    expect(playstyleList({ ...base, playstyles: [{ id: "PLAYSTYLE_A_1" }, { name: "PLAYSTYLE_B_2" }] as unknown as string[] })).toEqual(["PLAYSTYLE_A_1", "PLAYSTYLE_B_2"]);
  });
  it("returns an empty list when there are none", () => {
    expect(playstyleList(base)).toEqual([]);
  });

  it("pairs each style with the icon URL the API returned, even when the names differ", () => {
    const p = { ...base, playstyles: ["PLAYSTYLE_STAND_TACKLE_MASTER_1", "PLAYSTYLE_AERIAL_DEFENSE_1"], playstyleIcons: ["https://cdn/x/STAND.png", "https://cdn/x/AERIAL_MASTER_1.png"] };
    expect(playstyleEntries(p)).toEqual([
      { id: "PLAYSTYLE_STAND_TACKLE_MASTER_1", icon: "https://cdn/x/STAND.png" },
      { id: "PLAYSTYLE_AERIAL_DEFENSE_1", icon: "https://cdn/x/AERIAL_MASTER_1.png" },
    ]);
  });
});
