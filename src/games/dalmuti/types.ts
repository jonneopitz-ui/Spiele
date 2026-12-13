export type DalmutiScoringMode = 'points' | 'ranks';
export type DalmutiEndMode = 'open' | 'rounds' | 'target';

export type DalmutiRoleId =
  | 'grosser_dalmuti'
  | 'kleiner_dalmuti'
  | 'haendler'
  | 'kleiner_diener'
  | 'grosser_diener';

export interface DalmutiConfig {
  scoringMode: DalmutiScoringMode;
  endMode: DalmutiEndMode;
  targetRounds: number;
  targetScore: number;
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
