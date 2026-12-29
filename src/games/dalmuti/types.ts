import type { DalmutiCardSpec, GamePlayMode } from '../../core/cardEngine';

export type DalmutiScoringMode = 'points' | 'ranks';
export type DalmutiEndMode = 'open' | 'rounds' | 'target';

export type DalmutiRoleId =
  | 'grosser_dalmuti'
  | 'kleiner_dalmuti'
  | 'haendler'
  | 'kleiner_diener'
  | 'grosser_diener';

export interface DalmutiTablePlay {
  playerId: string;
  cards: DalmutiCardSpec[];
  /** Effective rank played (1..12, or 13 if pure Narren led) */
  effectiveRank: number;
  count: number;
}

export interface DalmutiPendingTaxReturn {
  /** Große:r or Kleine:r Dalmuti who must return `count` cards */
  giverId: string;
  /** Große:r or Kleine:r Diener:in receiving the returned cards */
  receiverId: string;
  /** 2 for Große:r Dalmuti, 1 for Kleine:r Dalmuti */
  count: number;
  /** Ranks already taken automatically from Diener:in (shown as context!) */
  receivedRanks: number[];
}

export interface DalmutiDigitalState {
  roundNumber: number;
  phase: 'seating' | 'revolution' | 'taxes' | 'playing' | 'round_summary' | 'finished';
  /** Current seating order from Große:r Dalmuti (index 0) down to Große:r Diener:in */
  seatOrder: string[];
  /** Cards currently held in each player's private hand (sorted ascending by rank) */
  hands: Record<string, DalmutiCardSpec[]>;
  /** Index into seatOrder for whose turn it is during 'playing' */
  currentTurnIdx: number;
  /** Current cards on top of the active trick (null when leader may start fresh) */
  tablePlay: DalmutiTablePlay | null;
  /** Players who passed during the current trick (resets when someone beats or trick clears) */
  passedIds: string[];
  /** Players who emptied their hand this round, in exact finishing order */
  finishOrder: string[];
  /** Player holding both Narren who may declare Revolution / Große Revolution before taxes */
  revolutionCandidateId: string | null;
  /** Pending tax return selections (Große:r Dalmuti gives 2 back, Kleine:r Dalmuti gives 1 back) */
  pendingTaxReturns: DalmutiPendingTaxReturn[];
  /** Recent event ticker */
  eventLog: string[];
  /** Round number already saved to match.rounds */
  lastCommittedRoundNumber: number;
}

export interface DalmutiConfig {
  playMode?: GamePlayMode;
  scoringMode: DalmutiScoringMode;
  endMode: DalmutiEndMode;
  targetRounds: number;
  targetScore: number;
  /** Live synchronized state when playMode === 'digital' */
  digitalState?: DalmutiDigitalState;
}

export interface DalmutiRoundData {
  /** Player IDs ordered from 1st out (Große:r Dalmuti) to last (Große:r Diener:in) */
  ranking: string[];
  /** Assigned role per player in this round */
  roles: Record<string, DalmutiRoleId>;
  /** Points awarded per player in this round (N-1 down to 0, or 0 in rank-only mode) */
  pointsAwarded: Record<string, number>;
}

export interface DalmutiMatchEvaluation {
  totals: Record<string, number>;
  avgRanks: Record<string, number | null>;
  roundsPlayedByPlayer: Record<string, number>;
  currentRoles: Record<string, DalmutiRoleId>;
  gdCounts: Record<string, number>;
  goalReached: boolean;
  leaderIds: string[];
  maxScore: number;
}
