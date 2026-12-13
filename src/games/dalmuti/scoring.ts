import type { Match } from '../../core/types';
import type {
  DalmutiConfig,
  DalmutiMatchEvaluation,
  DalmutiRoleId,
  DalmutiRoundData,
} from './types';

export interface DalmutiRoleMeta {
  id: DalmutiRoleId;
  label: string;
  shortLabel: string;
  color: string;
}

export const DALMUTI_ROLES: DalmutiRoleMeta[] = [
  {
    id: 'grosser_dalmuti',
    label: 'Große:r Dalmuti',
    shortLabel: 'Gr. Dal.',
    color: '#f59e0b',
  },
  {
    id: 'kleiner_dalmuti',
    label: 'Kleine:r Dalmuti',
    shortLabel: 'Kl. Dal.',
    color: '#0ea5e9',
  },
  {
    id: 'haendler',
    label: 'Händler:in',
    shortLabel: 'Händl.',
    color: '#10b981',
  },
  {
    id: 'kleiner_diener',
    label: 'Kleine:r Diener:in',
    shortLabel: 'Kl. Dien.',
    color: '#f97316',
  },
  {
    id: 'grosser_diener',
    label: 'Große:r Diener:in',
    shortLabel: 'Gr. Dien.',
    color: '#f43f5e',
  },
];

export function getDalmutiRoleMeta(roleId: DalmutiRoleId): DalmutiRoleMeta {
  return DALMUTI_ROLES.find((r) => r.id === roleId) ?? DALMUTI_ROLES[2];
}

/**
 * Assigns official Dalmuti roles based on finish position (0-indexed) and active player count.
 * - N >= 4: 1st Große:r Dalmuti, 2nd Kleine:r Dalmuti, middle Händler:in, (N-1) Kleine:r Diener:in, N Große:r Diener:in
 * - N == 3: 1st Große:r Dalmuti, 2nd Händler:in, 3rd Große:r Diener:in
 */
export function getRoleForPosition(
  index: number,
  totalPlayers: number
): DalmutiRoleId {
  if (index <= 0) return 'grosser_dalmuti';
  if (index >= totalPlayers - 1) return 'grosser_diener';
  if (totalPlayers >= 4) {
    if (index === 1) return 'kleiner_dalmuti';
    if (index === totalPlayers - 2) return 'kleiner_diener';
  }
  return 'haendler';
}

/**
 * Calculates points (1 per player finishing behind you in points mode) and roles for one round.
 */
export function calculateDalmutiRound(
  ranking: string[],
  config: DalmutiConfig
): {
  scores: Record<string, number>;
  data: DalmutiRoundData;
} {
  const n = ranking.length;
  const scores: Record<string, number> = {};
  const roles: Record<string, DalmutiRoleId> = {};
  const pointsAwarded: Record<string, number> = {};

  ranking.forEach((pid, idx) => {
    const role = getRoleForPosition(idx, n);
    const pts = config.scoringMode === 'points' ? Math.max(0, n - 1 - idx) : 0;
    roles[pid] = role;
    pointsAwarded[pid] = pts;
    scores[pid] = pts;
  });

  return {
    scores,
    data: {
      ranking: [...ranking],
      roles,
      pointsAwarded,
    },
  };
}

/**
 * Evaluates cumulative scores (incl. initialScores), average ranks, current roles, and win/end status.
 */
export function evaluateDalmutiMatch(
  match: Match<DalmutiConfig, DalmutiRoundData>
): DalmutiMatchEvaluation {
  const totals: Record<string, number> = {};
  const rankSums: Record<string, number> = {};
  const roundsPlayedByPlayer: Record<string, number> = {};
  const gdCounts: Record<string, number> = {};

  for (const pid of match.playerIds) {
    totals[pid] = match.initialScores?.[pid] ?? 0;
    rankSums[pid] = 0;
    roundsPlayedByPlayer[pid] = 0;
    gdCounts[pid] = 0;
  }

  for (const round of match.rounds) {
    const ranking = round.data?.ranking ?? [];
    ranking.forEach((pid, idx) => {
      if (totals[pid] === undefined) totals[pid] = match.initialScores?.[pid] ?? 0;
      totals[pid] += round.scores[pid] ?? 0;
      rankSums[pid] = (rankSums[pid] ?? 0) + (idx + 1);
      roundsPlayedByPlayer[pid] = (roundsPlayedByPlayer[pid] ?? 0) + 1;
      if (round.data?.roles?.[pid] === 'grosser_dalmuti') {
        gdCounts[pid] = (gdCounts[pid] ?? 0) + 1;
      }
    });
  }

  const avgRanks: Record<string, number | null> = {};
  for (const pid of match.playerIds) {
    const cnt = roundsPlayedByPlayer[pid] ?? 0;
    avgRanks[pid] = cnt > 0 ? rankSums[pid] / cnt : null;
  }

  const latestRound = match.rounds[match.rounds.length - 1];
  const currentRoles: Record<string, DalmutiRoleId> = latestRound?.data?.roles ?? {};

  let maxScore = -Infinity;
  for (const pid of match.playerIds) {
    if ((totals[pid] ?? 0) > maxScore) maxScore = totals[pid] ?? 0;
  }
  if (!Number.isFinite(maxScore)) maxScore = 0;

  let goalReached = false;
  if (match.rounds.length > 0) {
    if (
      match.config.endMode === 'rounds' &&
      match.rounds.length >= match.config.targetRounds
    ) {
      goalReached = true;
    } else if (
      match.config.endMode === 'target' &&
      match.config.scoringMode === 'points' &&
      maxScore >= match.config.targetScore
    ) {
      goalReached = true;
    }
  }

  // Determine leaders
  let leaderIds: string[] = [];
  if (match.rounds.length > 0 && match.playerIds.length > 0) {
    if (match.config.scoringMode === 'points') {
      leaderIds = match.playerIds.filter((pid) => (totals[pid] ?? 0) === maxScore);
    } else {
      // Rank-only mode: lowest average rank among players who played >= 1 round, tiebreak by Große:r Dalmuti count
      const active = match.playerIds.filter((pid) => avgRanks[pid] !== null);
      if (active.length > 0) {
        const bestAvg = Math.min(...active.map((pid) => avgRanks[pid] as number));
        const tiedAvg = active.filter(
          (pid) => Math.abs((avgRanks[pid] as number) - bestAvg) < 1e-6
        );
        const bestGd = Math.max(...tiedAvg.map((pid) => gdCounts[pid] ?? 0));
        leaderIds = tiedAvg.filter((pid) => (gdCounts[pid] ?? 0) === bestGd);
      }
    }
  }

  return {
    totals,
    avgRanks,
    roundsPlayedByPlayer,
    currentRoles,
    gdCounts,
    goalReached,
    leaderIds,
    maxScore,
  };
}
