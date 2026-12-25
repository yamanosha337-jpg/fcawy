import { MAX_RANK } from "./ovr";

export type CompareInput = {
  label: string;
  /** OVR of the card before any rank-up (what a freshly bought card shows). */
  baseOvr?: number | null;
  /** OVR currently shown on the user's card, including rank-ups. */
  displayedOvr?: number | null;
  /** Current rank, 0 to 5. */
  rank?: number | null;
};

export type ComparedCard = {
  label: string;
  baseOvr: number | null;
  rank: number | null;
  currentOvr: number | null;
  ovrAtMaxRank: number | null;
  note?: string;
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Works out base, rank, current and max-rank OVR for each card so the model never has to do this arithmetic itself. */
export function compareCards(cards: CompareInput[]) {
  const rows: ComparedCard[] = cards.map((c) => {
    let base = isNum(c.baseOvr) ? c.baseOvr : null;
    let rank = isNum(c.rank) ? Math.min(Math.max(Math.round(c.rank), 0), MAX_RANK) : null;
    const shown = isNum(c.displayedOvr) ? c.displayedOvr : null;
    let note: string | undefined;

    if (base !== null && rank === null && shown !== null) {
      const derived = shown - base;
      if (derived >= 0 && derived <= MAX_RANK) rank = derived;
      else note = `Displayed ${shown} and base ${base} do not match a rank between 0 and ${MAX_RANK}; check the numbers.`;
    } else if (base === null && rank !== null && shown !== null) {
      base = shown - rank;
    } else if (base !== null && rank !== null && shown !== null && base + rank !== shown) {
      note = `Base ${base} + rank ${rank} = ${base + rank}, which differs from the displayed ${shown}.`;
    }
    if (base === null && shown !== null && rank === null) {
      note = `Only the displayed OVR ${shown} is known. It may already include rank-ups, so the base OVR and rank are needed for a fair comparison.`;
    }
    const current = base !== null && rank !== null ? base + rank : null;
    return { label: c.label, baseOvr: base, rank, currentOvr: current, ovrAtMaxRank: base !== null ? base + MAX_RANK : null, ...(note ? { note } : {}) };
  });

  const best = (key: "ovrAtMaxRank" | "currentOvr") => {
    if (rows.length < 2 || rows.some((r) => r[key] === null)) return null;
    const sorted = [...rows].sort((a, b) => (b[key] as number) - (a[key] as number));
    const top = sorted[0]!, next = sorted[1]!;
    const gap = (top[key] as number) - (next[key] as number);
    return gap === 0 ? { winner: "tie", gap: 0 } : { winner: top.label, gap };
  };

  return {
    maxRank: MAX_RANK,
    cards: rows,
    atMaxRank: best("ovrAtMaxRank"),
    atCurrentRank: best("currentOvr"),
    rule: "Compare cards at the same rank. Each rank-up adds +1 OVR up to rank 5, so a card's potential is baseOvr + 5.",
  };
}
