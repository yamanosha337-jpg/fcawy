import { createServerFn } from "@tanstack/react-start";
import type { Player, RedeemCode, Short } from "./fc-types";
import { cardKey, rawModeScores } from "./mode-rating";

const BASE = "https://fcmobileforum.com";
const UA = { "User-Agent": "Mozilla/5.0 (compatible; FCAWY/1.0)" };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Source returned ${res.status}`);
  return (await res.json()) as T;
}

export const listPlayers = createServerFn({ method: "GET" })
  .inputValidator((d: { q?: string | undefined; position?: string | undefined; offset?: number | undefined; minOvr?: number | undefined }) => ({
    q: (d.q ?? "").slice(0, 60),
    position: /^[A-Z]{2,3}$/.test(d.position ?? "") ? d.position : undefined,
    offset: Math.max(0, Math.floor(d.offset ?? 0)),
    minOvr: d.minOvr,
  }))
  .handler(async ({ data }) => {
    if (data.q.trim().length >= 2) {
      const list = await getJson<Player[]>(
        `${BASE}/api/v1/player-database-search?q=${encodeURIComponent(data.q.trim())}&limit=40`,
      );
      const filtered = data.position ? list.filter((p) => p.position === data.position) : list;
      return { players: filtered, total: filtered.length };
    }
    const params = new URLSearchParams({ limit: "36", offset: String(data.offset) });
    if (data.position) params.set("position", data.position);
    if (data.minOvr) params.set("minOvr", String(data.minOvr));
    const r = await getJson<{ players: Player[]; total: number }>(`${BASE}/api/v1/player-filter?${params}`);
    return { players: r.players, total: r.total };
  });

export interface PeerScore { key: string; scores: number[] }
const peersCache = new Map<string, { at: number; value: PeerScore[] }>();

/** Model scores of the other cards that play the same position at a similar level, for ranking one card against them. */
export const getPeers = createServerFn({ method: "GET" })
  .inputValidator((d: { position: string; minOvr: number }) => ({
    position: /^[A-Z]{2,3}$/.test(d.position ?? "") ? d.position : "",
    minOvr: Math.min(130, Math.max(60, Math.floor(Number(d.minOvr) || 100))),
  }))
  .handler(async ({ data }): Promise<PeerScore[]> => {
    if (!data.position) return [];
    const cacheKey = `${data.position}-${data.minOvr}`;
    const hit = peersCache.get(cacheKey);
    if (hit && Date.now() - hit.at < 2 * 60 * 60_000) return hit.value;
    const seen = new Map<string, PeerScore>();
    try {
      let offset = 0;
      for (let page = 0; page < 6; page++) {
        const params = new URLSearchParams({ limit: "100", offset: String(offset), position: data.position, minOvr: String(data.minOvr) });
        const r = await getJson<{ players?: Player[]; total?: number }>(`${BASE}/api/v1/player-filter?${params}`);
        const players = r.players ?? [];
        for (const p of players) {
          const scores = rawModeScores(p);
          const key = cardKey(p);
          if (scores && !seen.has(key)) seen.set(key, { key, scores });
        }
        offset += players.length;
        if (!players.length || offset >= (r.total ?? 0) || seen.size >= 300) break;
      }
    } catch {
      if (!seen.size) return hit?.value ?? [];
    }
    const value = [...seen.values()];
    if (value.length) peersCache.set(cacheKey, { at: Date.now(), value });
    return value;
  });

export interface PlayerDetail {
  traitNames: string[];
  playstyleNames: string[];
  playstyleIcons: string[];
  skillPointSetId: number | null;
  skillMoveName: string | null;
  celebrationName: string | null;
}
const detailCache = new Map<number, { at: number; value: PlayerDetail | null }>();

/** Names the card list leaves out (PlayStyle and trait names as shown in the game). Returns null when the source has nothing. */
export const getPlayerDetail = createServerFn({ method: "GET" })
  .inputValidator((d: { id: number }) => ({ id: Math.floor(Number(d.id)) }))
  .handler(async ({ data }): Promise<PlayerDetail | null> => {
    if (!Number.isFinite(data.id) || data.id <= 0) return null;
    const hit = detailCache.get(data.id);
    if (hit && Date.now() - hit.at < 60 * 60_000) return hit.value;
    let value: PlayerDetail | null = null;
    try {
      const r = await getJson<{ player?: Player }>(`${BASE}/api/v1/players/${data.id}`);
      const p = r.player;
      if (p) {
        const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
        value = {
          traitNames: strings(p.traitNames),
          playstyleNames: strings(p.playstyleNames),
          playstyleIcons: strings(p.playstyleIcons),
          skillPointSetId: typeof p.skillPointSetId === "number" && Number.isFinite(p.skillPointSetId) ? p.skillPointSetId : null,
          skillMoveName: typeof p.skillMoveName === "string" ? p.skillMoveName : null,
          celebrationName: typeof p.celebrationName === "string" ? p.celebrationName : null,
        };
      }
    } catch {
      value = null;
    }
    if (value) detailCache.set(data.id, { at: Date.now(), value });
    return value;
  });

export const listStarSignings = createServerFn({ method: "GET" }).handler(async () => {
  const r = await getJson<{ results: { id: number; player_name: string; player_card: string; ovr: number; position: string; shard_value: number; event: string; createdAt: string }[] }>(
    `${BASE}/api/v1/shardiq/cards?limit=24&offset=0`,
  );
  return r.results;
});

function clean(s: string) {
  return s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}

export function parseCodes(html: string): RedeemCode[] {
  const out: RedeemCode[] = [];
  const parts = html.split(/class="RedeemCodesSection-module__[^"]*__codeBox/).slice(1);
  for (const part of parts) {
    const head = part.slice(0, 200);
    const active = !/expiredCodeBox/.test(head);
    const grab = (name: string) => {
      const m = part.match(new RegExp(`__${name}[^"]*"[^>]*>([\\s\\S]*?)</(?:div|span|p|h\\d|button|code)>`));
      return m ? clean(m[1] ?? "") : "";
    };
    const code = grab("codeDisplay");
    if (!code) continue;
    out.push({ code, reward: grab("codeReward"), date: grab("codeDate"), active });
  }
  return out;
}

export const listCodes = createServerFn({ method: "GET" }).handler(async () => {
  const res = await fetch(`${BASE}/fcmobile-redeem-codes`, { headers: UA });
  if (!res.ok) throw new Error(`Codes source returned ${res.status}`);
  return parseCodes(await res.text());
});

export const listShorts = createServerFn({ method: "GET" }).handler(async (): Promise<Short[]> => {
  const res = await fetch("https://www.youtube.com/@Piyush_GamingFC/shorts", {
    headers: { ...UA, "Accept-Language": "en-US,en;q=0.9" },
  });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}`);
  const html = await res.text();
  const seen = new Set<string>();
  const shorts: Short[] = [];
  const re = /"entityId":"shorts-shelf-item-([\w-]{11})","accessibilityText":"((?:[^"\\]|\\.)*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && shorts.length < 30) {
    const id = m[1] ?? "";
    if (seen.has(id)) continue;
    seen.add(id);
    let title = m[2] ?? "";
    try { title = JSON.parse(`"${title}"`); } catch { /* keep raw */ }
    title = title.replace(/,\s*[\d.,]+\s*(thousand|million|billion|[KMB])?\s*views?.*$/i, "");
    shorts.push({ id, title, thumbnail: `https://i.ytimg.com/vi/${id}/hq720.jpg`, url: `https://www.youtube.com/shorts/${id}` });
  }
  if (shorts.length === 0) {
    for (const mm of html.matchAll(/"reelWatchEndpoint":\{"videoId":"([\w-]{11})"/g)) {
      const vid = mm[1] ?? "";
      if (!vid || seen.has(vid) || shorts.length >= 30) continue;
      seen.add(vid);
      shorts.push({ id: vid, title: "", thumbnail: `https://i.ytimg.com/vi/${vid}/hq720.jpg`, url: `https://www.youtube.com/shorts/${vid}` });
    }
  }
  return shorts;
});
