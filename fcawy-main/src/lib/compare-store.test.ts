import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { compareStore, useCompare } from "./compare-store";
import type { Player } from "./fc-types";

describe("comparison upgrade snapshot", () => {
  it("adds and updates the player's selected upgrades without duplicating the player", () => {
    const player: Player = { id: 1, playerName: "Test", ovr: 115, position: "ST", stats1: 100, stats2: 101, stats3: 102, stats4: 103, stats5: 104, stats6: 105 };
    compareStore.clear();
    const { result } = renderHook(() => useCompare());
    act(() => compareStore.add(player));
    act(() => compareStore.add({ ...player, ovr: 125, stats1: 140, upgradeRank: 5, upgradeTraining: 30 }));
    expect(result.current).toHaveLength(1);
    expect(result.current[0]).toMatchObject({ ovr: 125, stats1: 140, upgradeRank: 5, upgradeTraining: 30 });
  });
});