import type { GamePlayMode, GermanDeckCardSpec } from '../../core/cardEngine';

export type DokoEndMode = 'open' | 'games';
export type DokoEntryMode = 'direct' | 'calculator' | 'individual';
export type DokoParty = 're' | 'kontra';

export type DokoGameMode =
  | 'normal'
  | 'hochzeit'
  | 'solo_eichel'
  | 'solo_gruen'
  | 'solo_herz'
  | 'solo_schellen'
  | 'solo_ober'
  | 'solo_unter'
  | 'solo_fleischlos';

export type DokoVorbehaltChoice = 'gesund' | Exclude<DokoGameMode, 'normal'>;

export type DokoDigitalPhase =
  | 'vorbehalt'
  | 'playing'
  | 'trick_review'
  | 'round_summary'
  | 'finished';

export interface DokoTrickPlay {
  playerId: string;
  card: GermanDeckCardSpec;
}

export interface DokoCompletedTrick {
  cards: DokoTrickPlay[];
  winnerId: string;
  eyes: number;
  notes: string[];
}

export interface DokoRecordedTrick {
  trickNumber: number;
  cards: DokoTrickPlay[];
  winnerId: string;
  eyes: number;
}

export interface DokoDigitalState {
  roundNumber: number;
  withNines: boolean;
  totalTricks: number;
  seats: DokoSeatAssignment;
  /** The 4 active players clockwise starting from Vorhand */
  activeOrder: [string, string, string, string];
  phase: DokoDigitalPhase;
  hands: Record<string, GermanDeckCardSpec[]>;
  /** Vorbehalt declarations submitted clockwise by active players */
  vorbehalte: Record<string, DokoVorbehaltChoice>;
  /** Determined game mode after all 4 declared Vorbehalt */
  gameMode: DokoGameMode;
  /** Declarer for Solo or Hochzeit (null in normal game) */
  declarerId: string | null;
  /** True while Hochzeit player is still waiting for the first foreign trick (Tricks 1..3) */
  hochzeitPendingPartner: boolean;
  /** True Re player IDs (1 in Solo/Stille Hochzeit, 2 in Normal/matched Hochzeit) */
  rePlayerIds: string[];
  /** Players whose Re identity is publicly known (played Eichel-Ober, announced Re, or Solo/Hochzeit) */
  revealedReIds: string[];
  /** Announcements made during play */
  reAnnounced: boolean;
  kontraAnnounced: boolean;
  reMinLevel: 0 | 90 | 60 | 30 | 1; // 1 = Schwarz announced
  kontraMinLevel: 0 | 90 | 60 | 30 | 1;
  /** Trick play state */
  currentTrickNumber: number;
  trickLeadPlayerId: string;
  activePlayerId: string;
  currentTrick: DokoTrickPlay[];
  completedTrick: DokoCompletedTrick | null;
  trickHistory: DokoRecordedTrick[];
  eyesWon: Record<string, number>;
  tricksWon: Record<string, number>;
  eventLog: string[];
  lastCommittedRoundNumber: number;
}

export interface DokoConfig {
  playMode?: GamePlayMode;
  /** Digital option: true = 48 cards with 9s (12 tricks), false = 40 cards without 9s (10 tricks) */
  withNines?: boolean;
  endMode: DokoEndMode;
  targetGames: number;
  /** Currently designated dealer player ID */
  currentDealerId?: string;
  /** Player IDs temporarily paused (e.g., cooking / stepping away) */
  pausedPlayerIds?: string[];
  /** Live synchronized state when playMode === 'digital' */
  digitalState?: DokoDigitalState;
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
