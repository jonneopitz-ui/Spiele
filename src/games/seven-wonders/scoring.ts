import type {
  PlayerWonderAssignment,
  SevenWondersConfig,
  SevenWondersMilitaryTokens,
  SevenWondersPlayerResult,
  SevenWondersPlayerScoreInput,
  SevenWondersRoundData,
  SevenWondersScienceInput,
  WonderId,
  WonderSide,
  WonderSidePolicy,
} from './types';

export interface WonderDef {
  id: WonderId;
  name: string;
  shortName: string;
  startResource: string;
  accentColor: string;
}

export const SEVEN_WONDERS_LIST: readonly WonderDef[] = [
  {
    id: 'alexandria',
    name: 'Alexandria',
    shortName: 'Alexandria',
    startResource: 'Glas',
    accentColor: '#0ea5e9',
  },
  {
    id: 'babylon',
    name: 'Babylon',
    shortName: 'Babylon',
    startResource: 'Ziegel',
    accentColor: '#10b981',
  },
  {
    id: 'ephesos',
    name: 'Ephesos',
    shortName: 'Ephesos',
    startResource: 'Papyrus',
    accentColor: '#f59e0b',
  },
  {
    id: 'gizah',
    name: 'Gizeh',
    shortName: 'Gizeh',
    startResource: 'Stein',
    accentColor: '#d97706',
  },
  {
    id: 'halikarnassos',
    name: 'Halikarnassos',
    shortName: 'Halikarn.',
    startResource: 'Stoff',
    accentColor: '#8b5cf6',
  },
  {
    id: 'olympia',
    name: 'Olympia',
    shortName: 'Olympia',
    startResource: 'Holz',
    accentColor: '#2563eb',
  },
  {
    id: 'rhodos',
    name: 'Rhodos',
    shortName: 'Rhodos',
    startResource: 'Erz',
    accentColor: '#dc2626',
  },
];

export const WONDER_MAP = new Map<WonderId, WonderDef>(
  SEVEN_WONDERS_LIST.map((w) => [w.id, w])
);

export const SEVEN_WONDERS_CATEGORIES = [
  { key: 'wonderPoints', label: 'Weltwunder', shortLabel: 'Wunder', color: '#d97706' },
  { key: 'treasuryPoints', label: 'Vermögen (3🪙 = 1)', shortLabel: 'Münzen', color: '#eab308' },
  { key: 'militaryPoints', label: 'Militärkonflikte', shortLabel: 'Militär', color: '#ef4444' },
  { key: 'civilianPoints', label: 'Blaue Karten', shortLabel: 'Blau', color: '#3b82f6' },
  { key: 'commercialPoints', label: 'Gelbe Karten', shortLabel: 'Gelb', color: '#f59e0b' },
  { key: 'sciencePoints', label: 'Grüne Karten', shortLabel: 'Grün', color: '#10b981' },
  { key: 'guildPoints', label: 'Violette Karten', shortLabel: 'Violett', color: '#8b5cf6' },
] as const;

export function getWonderDef(id?: WonderId): WonderDef | undefined {
  return id ? WONDER_MAP.get(id) : undefined;
}

export function createEmptyPlayerScoreInput(
  playerId: string,
  assignment?: PlayerWonderAssignment
): SevenWondersPlayerScoreInput {
  return {
    playerId,
    wonderId: assignment?.wonderId,
    wonderSide: assignment?.side ?? 'day',
    wonderPoints: 0,
    coins: 0,
    militaryPoints: 0,
    civilianPoints: 0,
    commercialPoints: 0,
    science: {
      mode: 'symbols',
      compass: 0,
      tablet: 0,
      gear: 0,
      jokers: 0,
      directPoints: 0,
    },
    guildPoints: 0,
  };
}

export function assignRandomWonders(
  playerIds: string[],
  sidePolicy: WonderSidePolicy
): Record<string, PlayerWonderAssignment> {
  const pool = [...SEVEN_WONDERS_LIST];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const map: Record<string, PlayerWonderAssignment> = {};
  playerIds.forEach((pid, idx) => {
    const w = pool[idx % pool.length];
    const side: WonderSide =
      sidePolicy === 'day_only'
        ? 'day'
        : sidePolicy === 'random'
        ? Math.random() < 0.5
          ? 'day'
          : 'night'
        : 'day';
    map[pid] = { wonderId: w.id, side };
  });
  return map;
}

export function computeMilitaryFromTokens(
  tokens: SevenWondersMilitaryTokens
): number {
  return (
    tokens.age1Wins * 1 +
    tokens.age2Wins * 3 +
    tokens.age3Wins * 5 -
    tokens.defeats
  );
}

/**
 * Exact 7 Wonders Science scorer with globally optimal Joker assignment!
 * Formula: a² + b² + c² + 7 * min(a, b, c)
 */
export function calculateOptimalScienceScore(
  sci: SevenWondersScienceInput
): {
  points: number;
  bestA: number;
  bestB: number;
  bestC: number;
  sets: number;
  breakdown: string;
} {
  if (sci.mode === 'direct') {
    const pts = Math.max(0, Math.floor(sci.directPoints || 0));
    return {
      points: pts,
      bestA: 0,
      bestB: 0,
      bestC: 0,
      sets: 0,
      breakdown: `Direkt: ${pts} Pkt.`,
    };
  }

  const baseA = Math.max(0, Math.floor(sci.compass || 0));
  const baseB = Math.max(0, Math.floor(sci.tablet || 0));
  const baseC = Math.max(0, Math.floor(sci.gear || 0));
  const jokers = Math.max(0, Math.min(4, Math.floor(sci.jokers || 0)));

  let bestPts = -1;
  let bestA = baseA;
  let bestB = baseB;
  let bestC = baseC;

  for (let da = 0; da <= jokers; da++) {
    for (let db = 0; db <= jokers - da; db++) {
      const dc = jokers - da - db;
      const a = baseA + da;
      const b = baseB + db;
      const c = baseC + dc;
      const sets = Math.min(a, b, c);
      const pts = a * a + b * b + c * c + sets * 7;
      if (pts > bestPts) {
        bestPts = pts;
        bestA = a;
        bestB = b;
        bestC = c;
      }
    }
  }

  const sets = Math.min(bestA, bestB, bestC);
  if (bestPts <= 0) {
    return {
      points: 0,
      bestA,
      bestB,
      bestC,
      sets: 0,
      breakdown: '0 Symbole',
    };
  }

  const sqParts: string[] = [];
  if (bestA > 0) sqParts.push(`${bestA}²`);
  if (bestB > 0) sqParts.push(`${bestB}²`);
  if (bestC > 0) sqParts.push(`${bestC}²`);
  const setPart = sets > 0 ? ` + ${sets}×7` : '';
  const jokerHint = jokers > 0 ? ` (inkl. ${jokers} Joker)` : '';

  return {
    points: bestPts,
    bestA,
    bestB,
    bestC,
    sets,
    breakdown: `${sqParts.join(' + ')}${setPart} = ${bestPts}${jokerHint}`,
  };
}

export function calculatePlayerSevenWondersResult(
  input: SevenWondersPlayerScoreInput
): SevenWondersPlayerResult {
  const wonderPoints = Math.max(0, Math.floor(input.wonderPoints || 0));
  const coins = Math.max(0, Math.floor(input.coins || 0));
  const treasuryPoints = Math.floor(coins / 3);
  const militaryPoints = Math.trunc(input.militaryPoints || 0);
  const civilianPoints = Math.max(0, Math.floor(input.civilianPoints || 0));
  const commercialPoints = Math.max(0, Math.floor(input.commercialPoints || 0));
  const sciEval = calculateOptimalScienceScore(input.science);
  const guildPoints = Math.max(0, Math.floor(input.guildPoints || 0));

  const totalPoints =
    wonderPoints +
    treasuryPoints +
    militaryPoints +
    civilianPoints +
    commercialPoints +
    sciEval.points +
    guildPoints;

  return {
    playerId: input.playerId,
    wonderId: input.wonderId,
    wonderSide: input.wonderSide,
    wonderPoints,
    coins,
    treasuryPoints,
    militaryPoints,
    civilianPoints,
    commercialPoints,
    sciencePoints: sciEval.points,
    scienceBreakdown: sciEval.breakdown,
    guildPoints,
    totalPoints,
  };
}

/**
 * Evaluates a full 7 Wonders scoring sheet with official coin tiebreaker:
 * 1. Highest totalPoints
 * 2. On tie: highest coins!
 * 3. Still tied: shared victory.
 */
export function evaluateSevenWondersGame(
  playerIds: string[],
  inputs: Record<string, SevenWondersPlayerScoreInput>,
  config: SevenWondersConfig
): {
  scores: Record<string, number>;
  winnerIds: string[];
  rankedIds: string[];
  data: SevenWondersRoundData;
} {
  const results: Record<string, SevenWondersPlayerResult> = {};
  const scores: Record<string, number> = {};

  for (const pid of playerIds) {
    const assignment = config.wonderAssignments?.[pid];
    const raw = inputs[pid] ?? createEmptyPlayerScoreInput(pid, assignment);
    const merged: SevenWondersPlayerScoreInput = {
      ...raw,
      wonderId: raw.wonderId ?? assignment?.wonderId,
      wonderSide: raw.wonderSide ?? assignment?.side ?? 'day',
    };
    const res = calculatePlayerSevenWondersResult(merged);
    results[pid] = res;
    scores[pid] = res.totalPoints;
  }

  const rankedIds = [...playerIds].sort((a, b) => {
    const rA = results[a];
    const rB = results[b];
    if (rB.totalPoints !== rA.totalPoints) return rB.totalPoints - rA.totalPoints;
    return rB.coins - rA.coins;
  });

  let winnerIds: string[] = [];
  let tiebreakUsedByCoins = false;

  if (rankedIds.length > 0) {
    const topPts = results[rankedIds[0]].totalPoints;
    const ptsTied = rankedIds.filter((pid) => results[pid].totalPoints === topPts);
    if (ptsTied.length === 1) {
      winnerIds = ptsTied;
    } else {
      const topCoins = Math.max(...ptsTied.map((pid) => results[pid].coins));
      const coinLeaders = ptsTied.filter((pid) => results[pid].coins === topCoins);
      winnerIds = coinLeaders;
      tiebreakUsedByCoins = coinLeaders.length < ptsTied.length;
    }
  }

  return {
    scores,
    winnerIds,
    rankedIds,
    data: {
      inputs,
      results,
      tiebreakUsedByCoins,
    },
  };
}
