export interface Player {
  id: number;
  playerName: string;
  fullName?: string;
  ovr: number;
  position: string;
  altPositions?: string[];
  club?: string;
  league?: string;
  nation?: string;
  program?: string;
  skillMove?: number;
  weakFoot?: number;
  strongFoot?: string;
  height?: number;
  weight?: number;
  stats1: number;
  stats2: number;
  stats3: number;
  stats4: number;
  stats5: number;
  stats6: number;
  attributes?: Record<string, number>;
  gkStats?: Record<string, number | null> | null;
  playerId?: number;
  traitNames?: string[] | null;
  playstyleNames?: string[] | null;
  skillMoveName?: string | null;
  celebrationName?: string | null;
  workRateAtt?: number | null;
  workRateDef?: number | null;
  playstyles?: string[];
  starSigningBuyPrice?: number | null;
  starSigningSellPrice?: number | null;
  playstyleIcons?: string[] | null;
  skillPointSetId?: number | null;
  tradable?: number;
  playerImage?: string;
  cardArtBackgroundUrl?: string;
  clubLogoUrl?: string;
  nationFlagUrl?: string;
  createdAt?: string;
  upgradeRank?: number;
  upgradeTraining?: number;
}

export interface RedeemCode {
  code: string;
  reward: string;
  date: string;
  active: boolean;
}

export interface Short {
  id: string;
  title: string;
  thumbnail: string;
  url: string;
}

export const STAT_LABELS = ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"] as const;
export const GK_LABELS = ["DIV", "HAN", "KIC", "REF", "SPD", "POS"] as const;

export function programLabel(p?: string) {
  if (!p) return "";
  return p.replace(/^pro?t?gramname_/i, "").replace(/_/g, " ").toUpperCase();
}
