export type DokoEndMode = 'open' | 'games';
export type DokoEntryMode = 'direct' | 'calculator' | 'individual';
export type DokoParty = 're' | 'kontra';

export interface DokoConfig {
  endMode: DokoEndMode;
  targetGames: number;
  /** Currently designated dealer player ID */
  currentDealerId?: string;
  /** Player IDs temporarily paused (e.g., cooking / stepping away) */
  pausedPlayerIds?: string[];
}

export interface DokoSeatAssignment {
  dealerId: string;
  /** The 4 active players at the table in clockwise seating order */
  activeTableIds: string[];
  sittingOutIds: string[];
  pausedIds: string[];
}

export interface DokoCalculatorInput {
  /** Which party won the hand by card points (>= 121, or >= 120 for Kontra without announcements) */
  winnerParty: DokoParty;
  keine90: boolean;
  keine60: boolean;
  keine30: boolean;
  schwarz: boolean;
  reAnnounced: boolean;
  kontraAnnounced: boolean;
  keine90Announced: boolean;
  keine60Announced: boolean;
  keine30Announced: boolean;
  schwarzAnnounced: boolean;
  /** Special point counts per rule ID for the winning party (normal games only) */
  winnerSpecials: Record<string, number>;
  /** Special point counts per rule ID for the losing party (normal games only) */
  loserSpecials: Record<string, number>;
}

export interface DokoRoundData {
  entryMode: DokoEntryMode;
  seats: DokoSeatAssignment;
  /** Player IDs on the Re side (2 players = normal/wedding, 1 player = solo / 1v3) */
  rePlayerIds: string[];
  /** Player IDs on the Kontra side (2 players = normal, 3 players = solo / 1v3) */
  kontraPlayerIds: string[];
  isSolo: boolean;
  winnerParty?: DokoParty;
  /** Base point value per seat (Re gets +baseValue/-baseValue; in Solo, declarer gets 3x) */
  baseValue: number;
  calculator?: DokoCalculatorInput;
  summaryText: string;
}

export interface DokoMatchEvaluation {
  totals: Record<string, number>;
  rePlayed: Record<string, number>;
  reWon: Record<string, number>;
  kontraPlayed: Record<string, number>;
  kontraWon: Record<string, number>;
  soloPlayed: Record<string, number>;
  soloWon: Record<string, number>;
  goalReached: boolean;
  leaderIds: string[];
  maxScore: number;
}
