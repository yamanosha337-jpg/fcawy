import { afterEach, describe, expect, it, vi } from "vitest";
import { findCoachPlayers, searchCoachPlayers } from "./coach-knowledge.server";
import type { Player } from "./fc-types";

const player: Player = { id: 1, playerName: "Messi", ovr: 122, position: "RW", program: "programname_ann27", stats1: 155, stats2: 151, stats3: 152, stats4: 156, stats5: 84, stats6: 123 };
afterEach(() => vi.unstubAllGlobals());

describe("coach live player knowledge", () => {
  it("finds CM cards with verified CDM suitability within the user's 15000 shards budget", async () => {
    const cm = { ...player, position: "CM", altPositions: ["CDM"], starSigningBuyPrice: 15000 };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ players: [cm,
      { ...cm, id: 2, starSigningBuyPrice: 15001 },
      { ...cm, id: 3, starSigningBuyPrice: null },
      { ...cm, id: 4, altPositions: ["CAM"] },
      { ...cm, id: 5, position: "CDM" },
    ] })));
    const result = await findCoachPlayers({ position: "CM", alternativePosition: "CDM", maxShards: 15000 });
    expect(result.status).toBe("found");
    expect(result.players.map(p => p.id)).toEqual([1]);
    expect(result.players[0]?.shardBuyPrice).toBe(15000);
  });
  it("searches by name beyond the newest-card sample and retains exact base stats", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([player]));
    vi.stubGlobal("fetch", fetchMock);
    const result = await searchCoachPlayers({ name: "Messi", ovr: null, position: null });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("player-database-search?q=Messi");
    expect(result.status).toBe("found");
    expect(result.players[0]?.stats).toEqual({ PAC: 155, SHO: 151, PAS: 152, DRI: 156, DEF: 84, PHY: 123 });
  });

  it("does not substitute another OVR for the requested card", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([player])));
    const result = await searchCoachPlayers({ name: "Messi", ovr: 110, position: null });
    expect(result.status).toBe("no_match");
    expect(result.players).toHaveLength(0);
    expect(result.otherVersions?.[0]?.baseOvr).toBe(122);
  });

  it("preserves tradable and untradable versions separately", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([{ ...player, tradable: 1 }, { ...player, id: 2, tradable: 0, starSigningBuyPrice: 67965 }])));
    const result = await searchCoachPlayers({ name: "Messi", ovr: 122, position: "RW" });
    expect(result.players.map(p => p.tradable)).toEqual([true, false]);
    expect(result.players[1]?.shardBuyPrice).toBe(67965);
  });

  it("distinguishes unavailable sources from a missing player", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Unavailable", { status: 503 })));
    expect((await searchCoachPlayers({ name: "Messi", ovr: null, position: null })).status).toBe("source_unavailable");
  });

  it("labels goalkeeper stats correctly", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([{ ...player, playerName: "Buffon", position: "GK" }])));
    const result = await searchCoachPlayers({ name: "Buffon", ovr: null, position: "GK" });
    expect(result.players[0]?.stats['DIV']).toBe(155);
    expect(result.players[0]?.stats['PAC']).toBeUndefined();
  });
});