import type { GamePlayMode, GermanDeckCardSpec } from '../../core/cardEngine';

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

export type SkatDigitalPhase =
  | 'bidding'
  | 'skat_decision'
  | 'skat_discard'
  | 'declare'
  | 'playing'
  | 'trick_review'
  | 'round_summary'
  | 'finished';

export type SkatBiddingStage =
  | 'mh_vs_vh'
  | 'hh_vs_winner'
  | 'vh_solo_18';

export interface SkatTrickPlay {
  playerId: string;
  card: GermanDeckCardSpec;
}

export interface SkatCompletedTrick {
  cards: SkatTrickPlay[];
  winnerId: string;
  eyes: number;
}

export interface SkatDigitalState {
  roundNumber: number;
  seats: SkatSeatAssignment;
  /** The 3 active players at the table in play order: [vorhand, mittelhand, hinterhand] */
  activeOrder: [string, string, string];
  phase: SkatDigitalPhase;
  /** 10 cards per active player (12 temporarily during skat_discard) */
  hands: Record<string, GermanDeckCardSpec[]>;
  /** The 2 Skat cards (initial dealt Skat, or the 2 pressed/discarded cards) */
  skatCards: GermanDeckCardSpec[];
  /** Snapshot of declarer's original 10 hand cards + 2 Skat cards for exact Spitzen calculation */
  declarerAll12Cards: GermanDeckCardSpec[];
  /** Bidding state */
  biddingStage: SkatBiddingStage;
  bidAskerId: string;
  bidResponderId: string;
  /** Whose turn it is right now in bidding (either asker offers/passes, or responder holds/passes) */
  biddingTurnRole: 'asker' | 'responder';
  /** Current highest accepted bid value (0 before 18 is accepted) */
  currentBid: number;
  /** Next candidate bid value being offered (index into SKAT_BID_VALUES) */
  nextBidIndex: number;
  /** Player who won the bidding (null in Ramsch) */
  soloPlayerId: string | null;
  /** True when all 3 passed -> Ramsch */
  isRamsch: boolean;
  /** Declared game parameters */
  gameType: SkatGameType | null;
  isHandGame: boolean;
  schneiderAnnounced: boolean;
  schwarzAnnounced: boolean;
  ouvert: boolean;
  /** Trick play state */
  currentTrickNumber: number;
  trickLeadPlayerId: string;
  activePlayerId: string;
  currentTrick: SkatTrickPlay[];
  completedTrick: SkatCompletedTrick | null;
  /** Accumulated eyes & tricks won per active player in this round */
  eyesWon: Record<string, number>;
  tricksWon: Record<string, number>;
  lastTrickWinnerId: string | null;
  /** Event ticker */
  eventLog: string[];
  /** Round number already saved into match.rounds */
  lastCommittedRoundNumber: number;
}

export interface SkatConfig {
  playMode?: GamePlayMode;
  endMode: SkatEndMode;
  targetGames: number;
  /** Currently designated dealer player ID */
  currentDealerId?: string;
  /** Player IDs temporarily paused (e.g., cooking / stepping away) */
  pausedPlayerIds?: string[];
  /** Live synchronized state when playMode === 'digital' */
  digitalState?: SkatDigitalState;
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
