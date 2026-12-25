export interface TacticsSource {
  id: string;
  title: string;
  url: string;
  /** Lower-case words and phrases that route a question to this page. */
  keywords: string[];
}

/** Public guides the coach may read at question time. Add a page here to give the coach a new reference. */
export const TACTICS_SOURCES: TacticsSource[] = [
  { id: "vs-attack", title: "Ferocious Army: VS Attack (VSA) guide", url: "https://www.ferociousarmy.in/vs-attack.html",
    keywords: ["vs attack", "vsa", "versus attack", "division rivals", "stars", "star shield", "bonus points", "chances", "weekly leaderboard", "promotion"] },
  { id: "head-to-head", title: "Ferocious Army: Head to Head (H2H) guide", url: "https://www.ferociousarmy.in/head-to-head.html",
    keywords: ["head to head", "h2h", "defending", "defense", "controls", "dribbling", "passing", "shooting", "skill moves"] },
  { id: "manager-mode", title: "Ferocious Army: Manager Mode tactics", url: "https://www.ferociousarmy.in/manager-mode-tactics.html",
    keywords: ["manager mode", "mm", "tactics", "tactic", "instructions", "formation", "mentality", "manager"] },
  { id: "strategies", title: "Ferocious Army: strategies overview", url: "https://www.ferociousarmy.in/index.html",
    keywords: ["strategies", "strategy", "overview", "guide", "tips", "beginner"] },
  { id: "game-plans", title: "FC Mobile Forum: game plans, formations and mentalities", url: "https://fcmobileforum.com/blog/fc-mobile-game-plans-guide-how-to-use-formations-and-mentalities",
    keywords: ["game plan", "game plans", "formation", "formations", "mentality", "mentalities", "tactics"] },
  { id: "manager-mode-vol1", title: "FC Mobile Forum: Manager Mode tactics, volume 1", url: "https://fcmobileforum.com/blog/manager-mode-tactic-volume-1",
    keywords: ["manager mode", "mm", "tactic", "tactics", "volume 1"] },
  { id: "gauntlet", title: "FC Mobile Forum: Gauntlet mode deep dive", url: "https://fcmobileforum.com/blog/fc-mobile-gauntlet-mode-deep-dive",
    keywords: ["gauntlet"] },
  { id: "elite-rankup", title: "FC Mobile Forum: Elite rank-up level 6", url: "https://fcmobileforum.com/blog/elite-rankup-level-6-requirements-new-currency-and-changes",
    keywords: ["elite rankup", "rank up", "rankup", "rank-up", "level 6", "rank 6", "new currency"] },
  { id: "new-modes", title: "FC Mobile Forum: 3 upcoming game modes", url: "https://fcmobileforum.com/blog/3-new-upcoming-game-modes-in-fc-mobile-revealed",
    keywords: ["new modes", "upcoming modes", "game modes", "new game mode"] },
  { id: "kahn-gk", title: "FC Mobile Forum: Kahn vs Cech vs Courtois", url: "https://fcmobileforum.com/blog/kahn-vs-cech-vs-courtois-is-the-latest-kahn-gk-worth-62k-shards",
    keywords: ["kahn", "cech", "courtois", "goalkeeper", "gk", "keeper"] },
  { id: "labo-division-rivals", title: "FC Mobile LABO: Division Rivals guide", url: "https://fcm-labo.com/fc-mobile/game-modes/division-rivals/",
    keywords: ["division rivals", "divisions", "fc champion", "vsa", "h2h", "manager mode", "rewards", "promotion", "stars"] },
  { id: "labo-training-levels", title: "FC Mobile LABO: Training levels guide", url: "https://fcm-labo.com/fc-mobile/training/training-levels/",
    keywords: ["training", "training level", "training levels", "level 30", "xp", "rank"] },
  { id: "labo-skill-points", title: "FC Mobile LABO: Skill points guide", url: "https://fcm-labo.com/fc-mobile/training/skill-points/",
    keywords: ["skill points", "skill point", "rank up", "rankup", "core skill", "branch", "branches"] },
  { id: "fcm-playstyles", title: "FCM Database: PlayStyles guide", url: "https://fcmdatabase.com/playstyles",
    keywords: ["playstyle", "playstyles", "play style", "play styles", "playstyle+", "traits"] },
];

/** Best matching pages for a topic, strongest match first. Empty when nothing matches. */
export function pickTacticsSources(topic: string, max = 2): TacticsSource[] {
  const q = ` ${topic.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim()} `;
  if (q.trim().length < 2) return [];
  const scored = TACTICS_SOURCES.map((source) => {
    let score = 0;
    for (const keyword of source.keywords) if (q.includes(` ${keyword} `)) score += keyword.includes(" ") ? 3 : 2;
    return { source, score };
  }).filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, max).map((x) => x.source);
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };

/** Plain readable text of a guide page, keeping line breaks between headings, paragraphs and list items. */
export function extractPageText(html: string): string {
  return html
    .replace(/<(script|style|nav|footer|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(h[1-6]|p|li|tr|div|section|article)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
