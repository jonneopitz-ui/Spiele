import type { Match } from '../../core/types';
import type {
  WizardConfig,
  WizardPlayerRoundEntry,
  WizardRoundData,
  WizardSpecialCardId,
  WizardTrumpSuit,
} from './types';

export interface WizardSpecialCardDef {
  id: WizardSpecialCardId;
  name: string;
  shortRule: string;
  group: 'classic6' | 'new30';
}

export const WIZARD_SPECIAL_CARDS: readonly WizardSpecialCardDef[] = [
  {
    id: 'gestaltenwandler',
    name: 'Gestaltenwandler',
    shortRule: 'Wird beim Ausspielen als Narr oder Wizard angesagt.',
    group: 'classic6',
  },
  {
    id: 'drache',
    name: 'Drache',
    shortRule: 'Höchste Karte (schlägt Wizard) – verliert nur gegen die Fee!',
    group: 'classic6',
  },
  {
    id: 'fee',
    name: 'Fee',
    shortRule: 'Niedriger als Narr – gewinnt aber gegen den Drachen!',
    group: 'classic6',
  },
  {
    id: 'bombe',
    name: 'Bombe',
    shortRule: 'Niemand gewinnt diesen Stich (1 Stich weniger in der Runde).',
    group: 'classic6',
  },
  {
    id: 'werwolf',
    name: 'Werwolf',
    shortRule: 'Wird vor dem Bieten mit der Trumpfkarte getauscht; neue Trumpffarbe wählen.',
    group: 'classic6',
  },
  {
    id: 'jongleur',
    name: 'Jongleur (7½)',
    shortRule: 'Farbe ansagen; nach dem Stich geben alle 1 Handkarte im Uhrzeigersinn weiter.',
    group: 'classic6',
  },
  {
    id: 'wolke',
    name: 'Wolke (9¾)',
    shortRule: 'Farbe ansagen; Stichgewinner:in ändert eigene Vorhersage um +1 oder −1.',
    group: 'classic6',
  },
  {
    id: 'hexe',
    name: 'Hexe',
    shortRule: 'Niedriger als Narr & Fee; tauscht nach Stichwertung 1 Handkarte mit dem Stich.',
    group: 'new30',
  },
  {
    id: 'vampir',
    name: 'Vampir',
    shortRule: 'Kopiert die aufgedeckte Trumpfkarte inklusive aller Effekte.',
    group: 'new30',
  },
];

export const ALL_WIZARD_SPECIAL_IDS: WizardSpecialCardId[] =
  WIZARD_SPECIAL_CARDS.map((c) => c.id);

export const WIZARD_TRUMP_SUITS: readonly {
  id: WizardTrumpSuit;
  label: string;
  shortLabel: string;
  color: string;
}[] = [
  { id: 'blue', label: 'Blau', shortLabel: 'Blau', color: '#3b82f6' },
  { id: 'red', label: 'Rot', shortLabel: 'Rot', color: '#ef4444' },
  { id: 'green', label: 'Grün', shortLabel: 'Grün', color: '#10b981' },
  { id: 'yellow', label: 'Gelb', shortLabel: 'Gelb', color: '#eab308' },
  { id: 'none', label: 'Kein Trumpf', shortLabel: 'Ohne', color: '#94a3b8' },
];

const MAXIMUS_TRUMP_ORDER: readonly WizardTrumpSuit[] = [
  'blue',
  'red',
  'green',
  'yellow',
  'none',
];

export function getStandardTotalRounds(playerCount: number): number {
  const safe = Math.max(3, Math.min(6, playerCount));
  return Math.floor(60 / safe);
}

export function getWizardTotalRounds(
  playerCount: number,
  config: WizardConfig
): number {
  if (config.variant === 'maximus') return 5;
  const std = getStandardTotalRounds(playerCount);
  if (config.variant === 'custom' && config.customTotalRounds) {
    return Math.max(1, Math.min(std, Math.floor(config.customTotalRounds)));
  }
  return std;
}

export function getTricksForRound(
  roundNumber: number,
  playerCount: number,
  config: WizardConfig
): number {
  const safePlayers = Math.max(3, Math.min(6, playerCount));
  if (config.variant === 'maximus') {
    return Math.floor(60 / safePlayers);
  }
  return roundNumber;
}

export function getDefaultTrumpForRound(
  roundNumber: number,
  playerCount: number,
  config: WizardConfig
): WizardTrumpSuit {
  if (config.variant === 'maximus') {
    return MAXIMUS_TRUMP_ORDER[(roundNumber - 1) % MAXIMUS_TRUMP_ORDER.length];
  }
  const totalRounds = getWizardTotalRounds(playerCount, config);
  const totalDeckCards =
    60 + (config.edition === 'anniversary' ? config.specialCards.length : 0);
  // Final round has no trump card left ONLY when all cards are dealt!
  if (
    roundNumber === totalRounds &&
    roundNumber * playerCount >= totalDeckCards
  ) {
    return 'none';
  }
  return 'blue';
}

export function getDealerIdForRound(
  playerIds: string[],
  roundNumber: number,
  initialDealerIndex = 0
): string {
  if (playerIds.length === 0) return '';
  const idx = (initialDealerIndex + roundNumber - 1) % playerIds.length;
  return playerIds[idx];
}

/**
 * Clockwise bidding & playing order: starts with the player left of the dealer; dealer bids LAST!
 */
export function getBiddingOrder(
  playerIds: string[],
  dealerId: string
): string[] {
  const idx = playerIds.indexOf(dealerId);
  if (idx < 0) return [...playerIds];
  return [
    ...playerIds.slice(idx + 1),
    ...playerIds.slice(0, idx + 1),
  ];
}

export function getEffectiveBid(
  bid: number,
  wolkeDelta: -1 | 0 | 1 = 0
): number {
  return Math.max(0, bid + wolkeDelta);
}

/**
 * Official Wizard scoring formula:
 * Exact hit -> +20 + 10 * tricks
 * Missed    -> -10 * |tricks - effectiveBid|
 */
export function calculateWizardPlayerPoints(
  effectiveBid: number,
  tricks: number
): { points: number; hit: boolean } {
  if (tricks === effectiveBid) {
    return { points: 20 + tricks * 10, hit: true };
  }
  return { points: -10 * Math.abs(tricks - effectiveBid), hit: false };
}

export function buildWizardRoundResult(params: {
  playerIds: string[];
  roundNumber: number;
  tricksInRound: number;
  dealerId: string;
  trumpSuit: WizardTrumpSuit;
  bombePlayed: boolean;
  bids: Record<string, number>;
  wolkeDeltas: Record<string, -1 | 0 | 1>;
  tricks: Record<string, number>;
}): { scores: Record<string, number>; data: WizardRoundData } {
  const scores: Record<string, number> = {};
  const entries: Record<string, WizardPlayerRoundEntry> = {};

  for (const pid of params.playerIds) {
    const bid = Math.max(0, Math.floor(params.bids[pid] ?? 0));
    const wolkeDelta = params.wolkeDeltas[pid] ?? 0;
    const effectiveBid = getEffectiveBid(bid, wolkeDelta);
    const actualTricks = Math.max(0, Math.floor(params.tricks[pid] ?? 0));
    const { points, hit } = calculateWizardPlayerPoints(
      effectiveBid,
      actualTricks
    );
    scores[pid] = points;
    entries[pid] = {
      playerId: pid,
      bid,
      ...(wolkeDelta !== 0 ? { wolkeDelta } : {}),
      tricks: actualTricks,
      points,
      hit,
    };
  }

  return {
    scores,
    data: {
      roundNumber: params.roundNumber,
      tricksInRound: params.tricksInRound,
      dealerId: params.dealerId,
      trumpSuit: params.trumpSuit,
      ...(params.bombePlayed ? { bombePlayed: true } : {}),
      entries,
    },
  };
}

export function evaluateWizardMatch(
  match: Match<WizardConfig, WizardRoundData>
): {
  totals: Record<string, number>;
  totalRounds: number;
  isComplete: boolean;
  winnerIds: string[];
} {
  const totals: Record<string, number> = {};
  for (const pid of match.playerIds) {
    totals[pid] = match.initialScores?.[pid] ?? 0;
  }
  for (const r of match.rounds) {
    for (const pid of match.playerIds) {
      totals[pid] = (totals[pid] ?? 0) + (r.scores[pid] ?? 0);
    }
  }

  const totalRounds = getWizardTotalRounds(match.playerIds.length, match.config);
  const isComplete = match.rounds.length >= totalRounds;
  let winnerIds: string[] = [];

  if (isComplete && match.playerIds.length > 0) {
    const maxScore = Math.max(...match.playerIds.map((pid) => totals[pid] ?? 0));
    winnerIds = match.playerIds.filter((pid) => (totals[pid] ?? 0) === maxScore);
  }

  return { totals, totalRounds, isComplete, winnerIds };
}
