export type SkatEndMode = 'open' | 'games';
export type SkatEntryMode = 'direct' | 'calculator';
export type SkatRoundKind = 'solo' | 'ramsch';

export type SkatGameType =
  | 'karo'
  | 'herz'
  | 'pik'
  | 'kreuz'
  | 'grand'
  | 'null';

export interface SkatConfig {
  endMode: SkatEndMode;
  targetGames: number;
  /** Currently designated dealer player ID */
  currentDealerId?: string;
  /** Player IDs temporarily paused (e.g., cooking / stepping away) */
  pausedPlayerIds?: string[];
}

export interface SkatSeatAssignment {
  dealerId: string;
  vorhandId: string;
  mittelhandId: string;
  hinterhandId: string;
  sittingOutIds: string[];
  pausedIds: string[];
}

export interface SkatCalculatorInput {
  gameType: SkatGameType;
  /** 'mit' or 'ohne' (for suit & grand) */
  jacksMode: 'mit' | 'ohne';
  /** Number of consecutive jacks (1..11) */
  jacksCount: number;
  hand: boolean;
  schneider: boolean;
  schneiderAnnounced: boolean;
  schwarz: boolean;
  schwarzAnnounced: boolean;
  ouvert: boolean;
}

export interface SkatRoundData {
  kind: SkatRoundKind;
  entryMode: SkatEntryMode;
  seats: SkatSeatAssignment;
  /** For solo games: ID of the declarer (Alleinspieler:in) */
  soloPlayerId?: string;
  gameType?: SkatGameType;
  won?: boolean;
  /** Simple positive base game value (e.g. 24, 36, 23) */
  baseValue: number;
  /** Net points applied to declarer (+baseValue or -2*baseValue) */
  netPoints: number;
  /** Optional calculator details when entryMode === 'calculator' */
  calculator?: SkatCalculatorInput;
  /** For Ramsch: mode ('loser' | 'durchmarsch' | 'passed') */
  ramschMode?: 'loser' | 'durchmarsch' | 'passed';
  /** Player IDs losing the Ramsch (1 or tied) or winning Durchmarsch */
  ramschTargetIds?: string[];
  /** Eyes of the Ramsch loser(s) */
  ramschEyes?: number;
  /** Jungfrau in Ramsch (doubles loser minus points) */
  ramschJungfrau?: boolean;
  /** Human-readable summary formula */
  summaryText: string;
}

export interface SkatMatchEvaluation {
  totals: Record<string, number>;
  soloPlayed: Record<string, number>;
  soloWon: Record<string, number>;
  goalReached: boolean;
  leaderIds: string[];
  maxScore: number;
}
