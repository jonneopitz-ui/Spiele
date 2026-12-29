import {
  getNextClockwisePlayer,
  secureShuffle,
  type GermanDeckCardSpec,
  type GermanRank,
  type GermanSuit,
} from '../../core/cardEngine';
import {
  buildTournamentDokoRound,
  calculateDokoFromCalculator,
  computeDokoSeats,
} from './scoring';
import type {
  DokoCalculatorInput,
  DokoDigitalState,
  DokoGameMode,
  DokoParty,
  DokoRoundData,
  DokoTrickPlay,
  DokoVorbehaltChoice,
} from './types';

export const DOKO_SOLO_OPTIONS: readonly {
  id: Exclude<DokoGameMode, 'normal' | 'hochzeit'>;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'solo_eichel', label: 'Eichel-Solo', shortLabel: 'Eichel-Solo' },
  { id: 'solo_gruen', label: 'Grün-Solo', shortLabel: 'Grün-Solo' },
  { id: 'solo_herz', label: 'Herz-Solo', shortLabel: 'Herz-Solo' },
  { id: 'solo_schellen', label: 'Schellen-Solo', shortLabel: 'Schellen-Solo' },
  { id: 'solo_ober', label: 'Ober-Solo (Damen)', shortLabel: 'Ober-Solo' },
  { id: 'solo_unter', label: 'Unter-Solo (Buben)', shortLabel: 'Unter-Solo' },
  { id: 'solo_fleischlos', label: 'Fleischlos (Ohne Trumpf)', shortLabel: 'Fleischlos' },
];

const SUIT_LABELS: Record<GermanSuit, string> = {
  eichel: 'Eichel',
  gruen: 'Grün',
  herz: 'Herz',
  schellen: 'Schellen',
};

const SUIT_POWER: Record<GermanSuit, number> = {
  eichel: 4,
  gruen: 3,
  herz: 2,
  schellen: 1,
};

const SUIT_SORT: Record<GermanSuit, number> = {
  eichel: 1,
  gruen: 2,
  herz: 3,
  schellen: 4,
};

const FEHL_RANK_POWER: Record<GermanRank, number> = {
  A: 6,
  '10': 5,
  K: 4,
  O: 3,
  U: 2,
  '9': 1,
  '8': 0,
  '7': 0,
};

const CARD_EYES: Record<GermanRank, number> = {
  A: 11,
  '10': 10,
  K: 4,
  O: 3,
  U: 2,
  '9': 0,
  '8': 0,
  '7': 0,
};

export function getDokoCardEyes(card: GermanDeckCardSpec): number {
  return CARD_EYES[card.rank] ?? 0;
}

export function formatDokoCardShort(card: GermanDeckCardSpec): string {
  const rankLbl =
    card.rank === 'A'
      ? 'Ass'
      : card.rank === 'K'
      ? 'König'
      : card.rank === 'O'
      ? 'Ober'
      : card.rank === 'U'
      ? 'Unter'
      : card.rank;
  return `${SUIT_LABELS[card.suit]}-${rankLbl}`;
}

export function formatDokoGameMode(mode: DokoGameMode): string {
  if (mode === 'normal') return 'Normalspiel';
  if (mode === 'hochzeit') return 'Hochzeit';
  return DOKO_SOLO_OPTIONS.find((s) => s.id === mode)?.shortLabel ?? 'Solo';
}

function getTrumpSuitForMode(mode: DokoGameMode): GermanSuit | null {
  switch (mode) {
    case 'normal':
    case 'hochzeit':
    case 'solo_schellen':
      return 'schellen';
    case 'solo_eichel':
      return 'eichel';
    case 'solo_gruen':
      return 'gruen';
    case 'solo_herz':
      return 'herz';
    default:
      return null;
  }
}

export function isDokoTrump(
  card: GermanDeckCardSpec,
  mode: DokoGameMode
): boolean {
  if (mode === 'solo_fleischlos') return false;
  if (mode === 'solo_ober') return card.rank === 'O';
  if (mode === 'solo_unter') return card.rank === 'U';

  // Normal, Hochzeit, or Farbsolo: Herz-10 (Dulle), all 4 Ober, all 4 Unter, plus trump suit
  if (card.suit === 'herz' && card.rank === '10') return true;
  if (card.rank === 'O' || card.rank === 'U') return true;
  const trumpSuit = getTrumpSuitForMode(mode);
  return trumpSuit !== null && card.suit === trumpSuit;
}

/**
 * Returns strict numeric trump hierarchy strength (higher beats lower; 0 if non-trump).
 */
export function getDokoTrumpPower(
  card: GermanDeckCardSpec,
  mode: DokoGameMode
): number {
  if (!isDokoTrump(card, mode)) return 0;

  if (mode === 'solo_ober') {
    return 100 + SUIT_POWER[card.suit];
  }
  if (mode === 'solo_unter') {
    return 100 + SUIT_POWER[card.suit];
  }

  // Normal, Hochzeit, Farbsolo
  if (card.suit === 'herz' && card.rank === '10') return 300; // Dulle
  if (card.rank === 'O') return 200 + SUIT_POWER[card.suit];
  if (card.rank === 'U') return 150 + SUIT_POWER[card.suit];
  return 100 + FEHL_RANK_POWER[card.rank];
}

export function sortDokoHand(
  hand: GermanDeckCardSpec[],
  mode: DokoGameMode
): GermanDeckCardSpec[] {
  return hand
    .map((c) => ({
      ...c,
      isTrump: isDokoTrump(c, mode),
    }))
    .sort((a, b) => {
      const aT = getDokoTrumpPower(a, mode);
      const bT = getDokoTrumpPower(b, mode);
      if (aT !== bT) return bT - aT;
      if (a.suit !== b.suit) return SUIT_SORT[a.suit] - SUIT_SORT[b.suit];
      const rankDiff = FEHL_RANK_POWER[b.rank] - FEHL_RANK_POWER[a.rank];
      if (rankDiff !== 0) return rankDiff;
      return a.id.localeCompare(b.id);
    });
}

export function buildDokoDeck(withNines: boolean): GermanDeckCardSpec[] {
  const suits: GermanSuit[] = ['eichel', 'gruen', 'herz', 'schellen'];
  const ranks: GermanRank[] = withNines
    ? ['9', '10', 'U', 'O', 'K', 'A']
    : ['10', 'U', 'O', 'K', 'A'];
  const deck: GermanDeckCardSpec[] = [];
  for (let copy = 1; copy <= 2; copy++) {
    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({
          deck: 'german',
          id: `doko_${suit}_${rank}_${copy}`,
          suit,
          rank,
        });
      }
    }
  }
  return secureShuffle(deck);
}

export function hasBothEichelOber(hand: GermanDeckCardSpec[]): boolean {
  return hand.filter((c) => c.suit === 'eichel' && c.rank === 'O').length >= 2;
}

function cloneState(state: DokoDigitalState): DokoDigitalState {
  const hands: Record<string, GermanDeckCardSpec[]> = {};
  for (const [pid, cards] of Object.entries(state.hands)) {
    hands[pid] = cards.map((c) => ({ ...c }));
  }
  return {
    ...state,
    seats: {
      ...state.seats,
      activeTableIds: [...state.seats.activeTableIds],
      sittingOutIds: [...state.seats.sittingOutIds],
      pausedIds: [...state.seats.pausedIds],
    },
    activeOrder: [...state.activeOrder] as [string, string, string, string],
    hands,
    vorbehalte: { ...state.vorbehalte },
    rePlayerIds: [...state.rePlayerIds],
    revealedReIds: [...state.revealedReIds],
    currentTrick: state.currentTrick.map((p) => ({ ...p, card: { ...p.card } })),
    completedTrick: state.completedTrick
      ? {
          ...state.completedTrick,
          cards: state.completedTrick.cards.map((p) => ({
            ...p,
            card: { ...p.card },
          })),
          notes: [...state.completedTrick.notes],
        }
      : null,
    trickHistory: state.trickHistory.map((t) => ({
      ...t,
      cards: t.cards.map((p) => ({ ...p, card: { ...p.card } })),
    })),
    eyesWon: { ...state.eyesWon },
    tricksWon: { ...state.tricksWon },
    eventLog: [...state.eventLog],
  };
}

function pushLog(state: DokoDigitalState, msg: string): void {
  state.eventLog = [msg, ...state.eventLog].slice(0, 14);
}

/**
 * Deals a brand-new digital Doppelkopf hand (12 cards each with 9s, or 10 cards each without 9s).
 */
export function createDokoDigitalRoundState(params: {
  allPlayerIds: string[];
  dealerId?: string;
  pausedPlayerIds?: string[];
  withNines: boolean;
  roundNumber: number;
  lastCommittedRoundNumber: number;
  nameOf: (pid: string) => string;
}): DokoDigitalState {
  const {
    allPlayerIds,
    dealerId,
    pausedPlayerIds = [],
    withNines,
    roundNumber,
    lastCommittedRoundNumber,
    nameOf,
  } = params;

  const seats = computeDokoSeats(allPlayerIds, dealerId, pausedPlayerIds);
  const t = seats.activeTableIds;
  const activeOrder: [string, string, string, string] = [
    t[0] ?? allPlayerIds[0] ?? '',
    t[1] ?? allPlayerIds[1] ?? '',
    t[2] ?? allPlayerIds[2] ?? '',
    t[3] ?? allPlayerIds[3] ?? '',
  ];

  const deck = buildDokoDeck(withNines);
  const cardsPerPlayer = withNines ? 12 : 10;
  const hands: Record<string, GermanDeckCardSpec[]> = {};
  const eyesWon: Record<string, number> = {};
  const tricksWon: Record<string, number> = {};

  activeOrder.forEach((pid, i) => {
    hands[pid] = sortDokoHand(
      deck.slice(i * cardsPerPlayer, (i + 1) * cardsPerPlayer),
      'normal'
    );
    eyesWon[pid] = 0;
    tricksWon[pid] = 0;
  });

  const reHolders = activeOrder.filter((pid) =>
    (hands[pid] ?? []).some((c) => c.suit === 'eichel' && c.rank === 'O')
  );

  return {
    roundNumber,
    withNines,
    totalTricks: cardsPerPlayer,
    seats,
    activeOrder,
    phase: 'vorbehalt',
    hands,
    vorbehalte: {},
    gameMode: 'normal',
    declarerId: null,
    hochzeitPendingPartner: false,
    rePlayerIds: reHolders,
    revealedReIds: [],
    reAnnounced: false,
    kontraAnnounced: false,
    reMinLevel: 0,
    kontraMinLevel: 0,
    currentTrickNumber: 1,
    trickLeadPlayerId: activeOrder[0],
    activePlayerId: activeOrder[0],
    currentTrick: [],
    completedTrick: null,
    trickHistory: [],
    eyesWon,
    tricksWon,
    eventLog: [
      `Spiel ${roundNumber}: Vorbehalte – ${nameOf(activeOrder[0])} beginnt (Gesund / Hochzeit / Solo).`,
    ],
    lastCommittedRoundNumber,
  };
}

/**
 * Records a player's Vorbehalt clockwise; once all 4 have spoken, resolves Solo > Hochzeit > Normal!
 */
export function submitDokoVorbehalt(
  prevState: DokoDigitalState,
  playerId: string,
  choice: DokoVorbehaltChoice,
  nameOf: (pid: string) => string
): DokoDigitalState {
  if (prevState.phase !== 'vorbehalt' || prevState.activePlayerId !== playerId) {
    return prevState;
  }
  if (choice === 'hochzeit' && !hasBothEichelOber(prevState.hands[playerId] ?? [])) {
    return prevState;
  }

  const state = cloneState(prevState);
  state.vorbehalte[playerId] = choice;

  pushLog(
    state,
    choice === 'gesund'
      ? `${nameOf(playerId)}: Gesund.`
      : `📣 ${nameOf(playerId)} meldet Vorbehalt!`
  );

  const nextMissing = state.activeOrder.find((pid) => !state.vorbehalte[pid]);
  if (nextMissing) {
    state.activePlayerId = nextMissing;
    return state;
  }

  // All 4 have spoken! Resolve precedence: Solo > Hochzeit > Normal (earliest from Vorhand wins ties)
  const soloWinner = state.activeOrder.find((pid) => {
    const c = state.vorbehalte[pid];
    return c !== undefined && c !== 'gesund' && c !== 'hochzeit';
  });
  const hochzeitWinner = state.activeOrder.find(
    (pid) => state.vorbehalte[pid] === 'hochzeit'
  );

  if (soloWinner) {
    const mode = state.vorbehalte[soloWinner] as Exclude<
      DokoGameMode,
      'normal' | 'hochzeit'
    >;
    state.gameMode = mode;
    state.declarerId = soloWinner;
    state.rePlayerIds = [soloWinner];
    state.revealedReIds = [soloWinner];
    state.hochzeitPendingPartner = false;
    pushLog(
      state,
      `⭐ ${nameOf(soloWinner)} spielt ${formatDokoGameMode(mode)}! ${nameOf(state.activeOrder[0])} spielt aus.`
    );
  } else if (hochzeitWinner) {
    state.gameMode = 'hochzeit';
    state.declarerId = hochzeitWinner;
    state.rePlayerIds = [hochzeitWinner];
    state.revealedReIds = [hochzeitWinner];
    state.hochzeitPendingPartner = true;
    pushLog(
      state,
      `💍 ${nameOf(hochzeitWinner)} meldet Hochzeit (erster fremder Stich in Stich 1–3)!`
    );
  } else {
    state.gameMode = 'normal';
    state.declarerId = null;
    state.hochzeitPendingPartner = false;
    // Detect Re players by Eichel-Ober (1 player = Stille Hochzeit, 2 players = Normalspiel)
    state.rePlayerIds = state.activeOrder.filter((pid) =>
      (state.hands[pid] ?? []).some((c) => c.suit === 'eichel' && c.rank === 'O')
    );
    state.revealedReIds = [];
    pushLog(
      state,
      `Normalspiel! ${nameOf(state.activeOrder[0])} spielt die erste Karte aus.`
    );
  }

  for (const pid of state.activeOrder) {
    state.hands[pid] = sortDokoHand(state.hands[pid] ?? [], state.gameMode);
  }

  state.phase = 'playing';
  state.currentTrickNumber = 1;
  state.trickLeadPlayerId = state.activeOrder[0];
  state.activePlayerId = state.activeOrder[0];
  return state;
}

/**
 * Allows a player to announce Re / Kontra / Keine 90 / Keine 60 / Keine 30 / Schwarz
 * while they still hold enough cards in hand.
 */
export function submitDokoAnnouncement(
  prevState: DokoDigitalState,
  playerId: string,
  level: 'party' | 90 | 60 | 30 | 1,
  nameOf: (pid: string) => string
): DokoDigitalState {
  if (prevState.phase !== 'playing') return prevState;
  const handCount = prevState.hands[playerId]?.length ?? 0;
  const maxTricks = prevState.totalTricks;

  const isRe = prevState.rePlayerIds.includes(playerId);
  const state = cloneState(prevState);

  if (level === 'party') {
    if (handCount < maxTricks - 1) return prevState;
    if (isRe && !state.reAnnounced) {
      state.reAnnounced = true;
      if (!state.revealedReIds.includes(playerId)) {
        state.revealedReIds.push(playerId);
      }
      pushLog(state, `📣 ${nameOf(playerId)} sagt RE!`);
      return state;
    }
    if (!isRe && !state.kontraAnnounced) {
      state.kontraAnnounced = true;
      pushLog(state, `📣 ${nameOf(playerId)} sagt KONTRA!`);
      return state;
    }
    return prevState;
  }

  // Escalation announcements require party announcement first!
  const requiredCards =
    level === 90
      ? maxTricks - 2
      : level === 60
      ? maxTricks - 3
      : level === 30
      ? maxTricks - 4
      : maxTricks - 5;
  if (handCount < requiredCards) return prevState;

  const label = level === 1 ? 'Schwarz' : `Keine ${level}`;
  if (isRe) {
    if (!state.reAnnounced) state.reAnnounced = true;
    if (!state.revealedReIds.includes(playerId)) {
      state.revealedReIds.push(playerId);
    }
    state.reMinLevel = level;
    pushLog(state, `📣 ${nameOf(playerId)} (Re) sagt ${label}!`);
    return state;
  }

  if (!state.kontraAnnounced) state.kontraAnnounced = true;
  state.kontraMinLevel = level;
  pushLog(state, `📣 ${nameOf(playerId)} (Kontra) sagt ${label}!`);
  return state;
}

/**
 * Computes legal playable card IDs in Doppelkopf respecting strict Trump / Fehlfarbe Bedienpflicht.
 */
export function getLegalDokoPlayableIds(
  hand: GermanDeckCardSpec[],
  currentTrick: DokoTrickPlay[],
  mode: DokoGameMode
): string[] {
  if (currentTrick.length === 0) {
    return hand.map((c) => c.id);
  }
  const leadCard = currentTrick[0].card;
  const leadIsTrump = isDokoTrump(leadCard, mode);

  if (leadIsTrump) {
    const trumps = hand.filter((c) => isDokoTrump(c, mode));
    return trumps.length > 0 ? trumps.map((c) => c.id) : hand.map((c) => c.id);
  }

  const sameSuit = hand.filter(
    (c) => !isDokoTrump(c, mode) && c.suit === leadCard.suit
  );
  return sameSuit.length > 0
    ? sameSuit.map((c) => c.id)
    : hand.map((c) => c.id);
}

/**
 * Evaluates a completed 4-card Doppelkopf trick!
 * Standard DDV rule: first identical card wins, EXCEPT 2nd Herz-10 (Dulle) beats 1st Herz-10
 * in Normal/Hochzeit/Farbsolo!
 */
export function evaluateDokoTrick(
  plays: DokoTrickPlay[],
  mode: DokoGameMode
): { winnerId: string; eyes: number } {
  const leadCard = plays[0].card;
  const leadSuit = leadCard.suit;
  const secondDulleBeatsFirst =
    mode !== 'solo_ober' &&
    mode !== 'solo_unter' &&
    mode !== 'solo_fleischlos';

  const cardStrength = (card: GermanDeckCardSpec): number => {
    const tPow = getDokoTrumpPower(card, mode);
    if (tPow > 0) return tPow;
    if (card.suit === leadSuit) return FEHL_RANK_POWER[card.rank];
    return 0;
  };

  let best = plays[0];
  let bestPow = cardStrength(best.card);

  for (let i = 1; i < plays.length; i++) {
    const cur = plays[i];
    const pow = cardStrength(cur.card);
    const bothDullen =
      secondDulleBeatsFirst && pow === 300 && bestPow === 300;
    if (pow > bestPow || bothDullen) {
      best = cur;
      bestPow = pow;
    }
  }

  const eyes = plays.reduce((acc, p) => acc + getDokoCardEyes(p.card), 0);
  return { winnerId: best.playerId, eyes };
}

/**
 * Plays one card into the active Doppelkopf trick.
 */
export function playDokoCard(
  prevState: DokoDigitalState,
  playerId: string,
  cardId: string,
  nameOf: (pid: string) => string
): DokoDigitalState {
  if (prevState.phase !== 'playing' || prevState.activePlayerId !== playerId) {
    return prevState;
  }
  const hand = prevState.hands[playerId] ?? [];
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return prevState;

  const legal = getLegalDokoPlayableIds(
    hand,
    prevState.currentTrick,
    prevState.gameMode
  );
  if (!legal.includes(cardId)) return prevState;

  const state = cloneState(prevState);
  const myHand = state.hands[playerId] ?? [];
  const [played] = myHand.splice(idx, 1);

  // Reveal Re identity when playing an Eichel-Ober in Normalspiel!
  if (
    state.gameMode === 'normal' &&
    played.suit === 'eichel' &&
    played.rank === 'O' &&
    !state.revealedReIds.includes(playerId)
  ) {
    state.revealedReIds.push(playerId);
  }

  state.currentTrick.push({ playerId, card: played });
  pushLog(state, `${nameOf(playerId)} spielt ${formatDokoCardShort(played)}.`);

  if (state.currentTrick.length < 4) {
    state.activePlayerId = getNextClockwisePlayer(state.activeOrder, playerId);
    return state;
  }

  // Trick complete!
  const { winnerId, eyes } = evaluateDokoTrick(
    state.currentTrick,
    state.gameMode
  );
  state.eyesWon[winnerId] = (state.eyesWon[winnerId] ?? 0) + eyes;
  state.tricksWon[winnerId] = (state.tricksWon[winnerId] ?? 0) + 1;

  const notes: string[] = [];

  // Hochzeit partner finding on Tricks 1..3
  if (
    state.gameMode === 'hochzeit' &&
    state.hochzeitPendingPartner &&
    state.declarerId !== null
  ) {
    if (winnerId !== state.declarerId) {
      state.hochzeitPendingPartner = false;
      state.rePlayerIds = [state.declarerId, winnerId];
      if (!state.revealedReIds.includes(winnerId)) {
        state.revealedReIds.push(winnerId);
      }
      notes.push(`💍 ${nameOf(winnerId)} heiratet ${nameOf(state.declarerId)}!`);
      pushLog(
        state,
        `💍 Hochzeit gefunden: ${nameOf(winnerId)} spielt mit ${nameOf(state.declarerId)} (Re)!`
      );
    } else if (state.currentTrickNumber >= 3) {
      state.hochzeitPendingPartner = false;
      notes.push(`Stille Hochzeit: ${nameOf(state.declarerId)} spielt Solo!`);
      pushLog(
        state,
        `💍 Alle 3 ersten Stiche selbst gemacht – ${nameOf(state.declarerId)} spielt Solo!`
      );
    }
  }

  if (eyes >= 40 && (state.gameMode === 'normal' || state.gameMode === 'hochzeit')) {
    notes.push(`Doppelkopf (${eyes} Augen)!`);
  }

  state.trickHistory.push({
    trickNumber: state.currentTrickNumber,
    cards: state.currentTrick.map((p) => ({ ...p })),
    winnerId,
    eyes,
  });

  state.completedTrick = {
    cards: state.currentTrick.map((p) => ({ ...p })),
    winnerId,
    eyes,
    notes,
  };
  state.phase = 'trick_review';
  pushLog(state, `✨ ${nameOf(winnerId)} holt Stich ${state.currentTrickNumber} (${eyes} Augen).`);
  return state;
}

export function advanceDokoAfterTrick(
  prevState: DokoDigitalState,
  nameOf: (pid: string) => string
): DokoDigitalState {
  if (prevState.phase !== 'trick_review' || !prevState.completedTrick) {
    return prevState;
  }
  const state = cloneState(prevState);
  const winnerId = state.completedTrick!.winnerId;

  if (state.currentTrickNumber >= state.totalTricks) {
    state.currentTrick = [];
    state.completedTrick = null;
    state.phase = 'round_summary';
    pushLog(state, `Spiel ${state.roundNumber} beendet – Abrechnung erstellt!`);
    return state;
  }

  state.currentTrickNumber += 1;
  state.trickLeadPlayerId = winnerId;
  state.activePlayerId = winnerId;
  state.currentTrick = [];
  state.completedTrick = null;
  state.phase = 'playing';
  pushLog(
    state,
    `Stich ${state.currentTrickNumber}/${state.totalTricks} – ${nameOf(winnerId)} spielt an.`
  );
  return state;
}

/**
 * Computes exact official DDV Doppelkopf tournament scoring (thresholds, announcements,
 * Gegen die Alten, Fuchs gefangen, Doppelkopf 40+, Karlchen) and builds standard `DokoRoundData`!
 */
export function scoreDigitalDokoRound(
  state: DokoDigitalState,
  allPlayerIds: string[]
): { scores: Record<string, number>; data: DokoRoundData } {
  const reSet = new Set(state.rePlayerIds);
  const isSolo = state.rePlayerIds.length === 1;

  let reEyes = 0;
  let kontraEyes = 0;
  let reTricks = 0;
  let kontraTricks = 0;

  for (const pid of state.activeOrder) {
    if (reSet.has(pid)) {
      reEyes += state.eyesWon[pid] ?? 0;
      reTricks += state.tricksWon[pid] ?? 0;
    } else {
      kontraEyes += state.eyesWon[pid] ?? 0;
      kontraTricks += state.tricksWon[pid] ?? 0;
    }
  }

  // Determine winning party respecting announcements!
  let winnerParty: DokoParty;
  if (state.reMinLevel === 1) {
    winnerParty = kontraTricks === 0 ? 're' : 'kontra';
  } else if (state.reMinLevel === 30) {
    winnerParty = kontraEyes < 30 ? 're' : 'kontra';
  } else if (state.reMinLevel === 60) {
    winnerParty = kontraEyes < 60 ? 're' : 'kontra';
  } else if (state.reMinLevel === 90) {
    winnerParty = kontraEyes < 90 ? 're' : 'kontra';
  } else if (state.kontraMinLevel === 1) {
    winnerParty = reTricks === 0 ? 'kontra' : 're';
  } else if (state.kontraMinLevel === 30) {
    winnerParty = reEyes < 30 ? 'kontra' : 're';
  } else if (state.kontraMinLevel === 60) {
    winnerParty = reEyes < 60 ? 'kontra' : 're';
  } else if (state.kontraMinLevel === 90) {
    winnerParty = reEyes < 90 ? 'kontra' : 're';
  } else if (state.kontraAnnounced && !state.reAnnounced) {
    // Only Kontra announced -> Kontra needs 121, Re wins with 120!
    winnerParty = kontraEyes >= 121 ? 'kontra' : 're';
  } else {
    // Standard: Re needs 121, Kontra wins with 120!
    winnerParty = reEyes >= 121 ? 're' : 'kontra';
  }

  const loserEyes = winnerParty === 're' ? kontraEyes : reEyes;
  const loserTricks = winnerParty === 're' ? kontraTricks : reTricks;

  // Count automatic special points in Normal / matched Hochzeit games
  const reSpecials: Record<string, number> = { fuchs: 0, doppelkopf: 0, karlchen: 0 };
  const kontraSpecials: Record<string, number> = { fuchs: 0, doppelkopf: 0, karlchen: 0 };

  if (!isSolo) {
    for (const tr of state.trickHistory) {
      const winnerIsRe = reSet.has(tr.winnerId);
      const targetSpec = winnerIsRe ? reSpecials : kontraSpecials;

      // Doppelkopf (>= 40 Augen)
      if (tr.eyes >= 40) {
        targetSpec.doppelkopf += 1;
      }

      // Fuchs gefangen (Schellen-Ass from opposing party)
      for (const play of tr.cards) {
        if (play.card.suit === 'schellen' && play.card.rank === 'A') {
          const cardOwnerIsRe = reSet.has(play.playerId);
          if (cardOwnerIsRe !== winnerIsRe) {
            targetSpec.fuchs += 1;
          }
        }
      }

      // Karlchen (Eichel-Unter wins the last trick)
      if (tr.trickNumber === state.totalTricks) {
        const winPlay = tr.cards.find((p) => p.playerId === tr.winnerId);
        if (
          winPlay &&
          winPlay.card.suit === 'eichel' &&
          winPlay.card.rank === 'U'
        ) {
          targetSpec.karlchen += 1;
        }
      }
    }
  }

  const winnerSpecials = winnerParty === 're' ? reSpecials : kontraSpecials;
  const loserSpecials = winnerParty === 're' ? kontraSpecials : reSpecials;

  const calcInput: DokoCalculatorInput = {
    winnerParty,
    keine90: loserEyes < 90,
    keine60: loserEyes < 60,
    keine30: loserEyes < 30,
    schwarz: loserTricks === 0,
    reAnnounced: state.reAnnounced,
    kontraAnnounced: state.kontraAnnounced,
    keine90Announced:
      state.reMinLevel === 90 ||
      state.reMinLevel === 60 ||
      state.reMinLevel === 30 ||
      state.reMinLevel === 1 ||
      state.kontraMinLevel === 90 ||
      state.kontraMinLevel === 60 ||
      state.kontraMinLevel === 30 ||
      state.kontraMinLevel === 1,
    keine60Announced:
      state.reMinLevel === 60 ||
      state.reMinLevel === 30 ||
      state.reMinLevel === 1 ||
      state.kontraMinLevel === 60 ||
      state.kontraMinLevel === 30 ||
      state.kontraMinLevel === 1,
    keine30Announced:
      state.reMinLevel === 30 ||
      state.reMinLevel === 1 ||
      state.kontraMinLevel === 30 ||
      state.kontraMinLevel === 1,
    schwarzAnnounced: state.reMinLevel === 1 || state.kontraMinLevel === 1,
    winnerSpecials,
    loserSpecials,
  };

  const { signedWinnerPoints, formula } = calculateDokoFromCalculator(
    calcInput,
    isSolo
  );

  // Official DDV bonus: "Gegen die Alten" (+1 when Kontra wins a non-Solo game!)
  const gegenDieAlten = !isSolo && winnerParty === 'kontra' ? 1 : 0;
  const totalWinnerPts = signedWinnerPoints + gegenDieAlten;

  const summaryText = `${formatDokoGameMode(state.gameMode)} · Re ${reEyes} : ${kontraEyes} Kontra · ${formula}${
    gegenDieAlten ? ' +1 (Gegen die Alten)' : ''
  }`;

  return buildTournamentDokoRound({
    allPlayerIds,
    seats: state.seats,
    entryMode: 'calculator',
    rePlayerIds: state.rePlayerIds,
    winnerParty,
    pointsForWinner: totalWinnerPts,
    calculator: calcInput,
    summaryText,
  });
}
