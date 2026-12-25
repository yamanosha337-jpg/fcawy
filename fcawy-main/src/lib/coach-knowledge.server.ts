import { GK_LABELS, STAT_LABELS, programLabel, type Player } from "./fc-types";
import { faceStats } from "./face-stats";
import { coachSourceSignal } from "./coach-request";
import { MAX_RANK } from "./ovr";
import { adviseBranches, overallBranches, rateModes } from "./mode-rating";
import { playstyleName } from "./playstyle-icons";

const BASE = "https://fcmobileforum.com";

export function describeCoachPlayer(p: Player) {
  const ratings = rateModes(p);
  const advice = adviseBranches(p, 5);
  return {
    id: p.id,
    name: p.playerName,
    fullName: p.fullName ?? p.playerName,
    baseOvr: p.ovr,
    // Each rank-up adds +1 OVR (max rank 5): this is the card's OVR once fully ranked up, for like-for-like comparisons.
    ovrAtMaxRank: p.ovr + MAX_RANK,
    position: p.position,
    alternativePositions: p.altPositions ?? [],
    program: programLabel(p.program),
    club: p.club ?? null,
    nation: p.nation ?? null,
    stats: Object.fromEntries((p.position === "GK" ? GK_LABELS : STAT_LABELS).map((label, index) =>
      [label, faceStats(p)[index] ?? null])),
    attributes: p.attributes ?? {},
    playstyles: (Array.isArray(p.playstyles) ? p.playstyles : []).filter((x): x is string => typeof x === "string").map(playstyleName),
    // Estimates from the card's attributes by this site's own model, 0-10. Not official ratings.
    modeEstimates: ratings ? { vsAttack: ratings[0]?.score ?? null, headToHead: ratings[1]?.score ?? null, managerMode: ratings[2]?.score ?? null } : null,
    bestSkillBranchesAtRank5: advice ? overallBranches(advice, 5) : null,
    skillMoves: p.skillMove ?? null,
    weakFoot: p.weakFoot ?? null,
    strongFoot: p.strongFoot ?? null,
    heightCm: p.height ?? null,
    shardBuyPrice: p.starSigningBuyPrice ?? null,
    tradable: p.tradable === undefined ? null : Boolean(p.tradable),
  };
}

export async function searchCoachPlayers(
  input: { name: string; ovr: number | null; position: string | null },
  signal?: AbortSignal,
) {
  const name = input.name.trim().slice(0, 60);
  if (name.length < 2) return { status: "invalid_query", players: [] };
  try {
    const response = await fetch(`${BASE}/api/v1/player-database-search?q=${encodeURIComponent(name)}&limit=100`, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; FCAWY/1.0)" },
      signal: coachSourceSignal(signal),
    });
    if (!response.ok) return { status: "source_unavailable", players: [] };
    const rows = await response.json() as Player[];
    if (!Array.isArray(rows)) return { status: "source_unavailable", players: [] };
    const valid = rows.filter(p => typeof p.playerName === "string" && Number.isFinite(p.ovr));
    const matches = valid.filter(p => (input.ovr === null || p.ovr === input.ovr)
      && (input.position === null || p.position === input.position.toUpperCase()));
    return {
      status: matches.length ? "found" : "no_match",
      source: `${BASE}/players`,
      checkedAt: new Date().toISOString(),
      totalMatches: matches.length,
      players: matches.sort((a, b) => b.ovr - a.ovr).slice(0, 15).map(describeCoachPlayer),
      // Other versions are alternatives, never silently substituted for the requested card.
      otherVersions: matches.length ? [] : valid.slice(0, 8).map(describeCoachPlayer),
      marketPrice: "Not supplied by this source. Shard prices are not coin market prices.",
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { status: "source_unavailable", players: [] };
  }
}

export async function findCoachPlayers(input: { position: string; alternativePosition: string | null; maxShards: number | null }, signal?: AbortSignal) {
  const position = input.position.toUpperCase();
  if (!/^[A-Z]{2,3}$/.test(position)) return { status: "invalid_query", players: [] };
  const params = new URLSearchParams({ position, limit: "100", offset: "0" });
  try {
    const response = await fetch(`${BASE}/api/v1/player-filter?${params}`, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; FCAWY/1.0)" },
      signal: coachSourceSignal(signal),
    });
    if (!response.ok) return { status: "source_unavailable", players: [] };
    const data = await response.json() as { players?: Player[] };
    if (!Array.isArray(data.players)) return { status: "source_unavailable", players: [] };
    const matches = data.players.filter(p => p.position === position && Number.isFinite(p.ovr)
      && (input.alternativePosition === null || p.altPositions?.includes(input.alternativePosition.toUpperCase()))
      && (input.maxShards === null || (typeof p.starSigningBuyPrice === "number" && p.starSigningBuyPrice > 0 && p.starSigningBuyPrice <= input.maxShards)));
    return {
      status: matches.length ? "found" : "no_match",
      source: `${BASE}/players`,
      checkedAt: new Date().toISOString(),
      scope: "Latest 100 cards for this main position, not an exhaustive all-time ranking. Missing shard prices are excluded when a budget is given.",
      players: matches.sort((a, b) => b.ovr - a.ovr || b.stats5 - a.stats5).slice(0, 12).map(describeCoachPlayer),
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { status: "source_unavailable", players: [] };
  }
}