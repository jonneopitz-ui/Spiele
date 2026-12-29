import {
  getNextClockwisePlayer,
  secureShuffle,
  type GermanDeckCardSpec,
  type GermanRank,
  type GermanSuit,
} from '../../core/cardEngine';
import {
  buildClassicSoloRound,
  buildRamschRound,
  calculateSkatFromCalculator,
  computeSkatSeats,
  getSkatGameTypeMeta,
} from './scoring';
import type {
  SkatCalculatorInput,
  SkatDigitalState,
  SkatGameType,
  SkatRoundData,
  SkatTrickPlay,
} from './types';

export const SKAT_BID_VALUES: readonly number[] = [
  18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 45, 46, 48, 50, 54, 55, 59,
  60, 63, 66, 70, 72, 77, 80, 81, 84, 88, 90, 96, 99, 100, 108, 110, 117, 120,
  132, 144, 168, 192, 216, 240,
];

/** Altenburger German suit names mapped to internal SkatGameType */
export const SKAT_GERMAN_GAME_OPTIONS: readonly {
  id: SkatGameType;
  germanLabel: string;
  shortLabel: string;
  base: number;
  color: string;
}[] = [
  { id: 'kreuz', germanLabel: 'Eichel (♣)', shortLabel: 'Eichel', base: 12, color: '#92400e' },
  { id: 'pik', germanLabel: 'Grün (♠)', shortLabel: 'Grün', base: 11, color: '#15803d' },
  { id: 'herz', germanLabel: 'Herz (♥)', shortLabel: 'Herz', base: 10, color: '#dc2626' },
  { id: 'karo', germanLabel: 'Schellen (♦)', shortLabel: 'Schellen', base: 9, color: '#ca8a04' },
  { id: 'grand', germanLabel: 'Grand (4 Unter)', shortLabel: 'Grand', base: 24, color: '#f59e0b' },
  { id: 'null', germanLabel: 'Null', shortLabel: 'Null', base: 23, color: '#8b5cf6' },
];

export const GERMAN_SUIT_LABELS: Record<GermanSuit, string> = {
  eichel: 'Eichel',
  gruen: 'Grün',
  herz: 'Herz',
  schellen: 'Schellen',
};

const JACK_SUIT_ORDER: Record<GermanSuit, number> = {
  eichel: 4,
  gruen: 3,
  herz: 2,
  schellen: 1,
};

const NORMAL_RANK_POWER: Record<GermanRank, number> = {
  A: 8,
  '10': 7,
  K: 6,
  O: 5,
  U: 4,
  '9': 3,
  '8': 2,
  '7': 1,
};

const NULL_RANK_POWER: Record<GermanRank, number> = {
  A: 8,
  K: 7,
  O: 6,
  U: 5,
  '10': 4,
  '9': 3,
  '8': 2,
  '7': 1,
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

export function getSkatCardEyes(card: GermanDeckCardSpec): number {
  return CARD_EYES[card.rank] ?? 0;
}

export function formatGermanCardShort(card: GermanDeckCardSpec): string {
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
  return `${GERMAN_SUIT_LABELS[card.suit]}-${rankLbl}`;
}

export function gameTypeToGermanSuit(gameType: SkatGameType | null): GermanSuit | null {
  switch (gameType) {
    case 'kreuz':
      return 'eichel';
    case 'pik':
      return 'gruen';
    case 'herz':
      return 'herz';
    case 'karo':
      return 'schellen';
    default:
      return null;
  }
}

export function formatSkatGameLabel(
  gameType: SkatGameType | null,
  isRamsch: boolean
): string {
  if (isRamsch) return 'Ramsch';
  const opt = SKAT_GERMAN_GAME_OPTIONS.find((o) => o.id === gameType);
  return opt ? opt.shortLabel : 'Skat';
}

export function isSkatTrump(
  card: GermanDeckCardSpec,
  gameType: SkatGameType | null,
  isRamsch: boolean
): boolean {
  if (isRamsch || gameType === 'grand') {
    return card.rank === 'U';
  }
  if (gameType === 'null' || !gameType) {
    return false;
  }
  if (card.rank === 'U') return true;
  const trumpSuit = gameTypeToGermanSuit(gameType);
  return trumpSuit !== null && card.suit === trumpSuit;
}

/**
 * Annotates cards with `isTrump` badge and sorts them cleanly:
 * Trumps left (Eichel-U .. Schellen-U, then Trump suit A..7), then remaining suits high-to-low.
 */
export function sortSkatHand(
  hand: GermanDeckCardSpec[],
  gameType: SkatGameType | null,
  isRamsch: boolean
): GermanDeckCardSpec[] {
  const effectiveGame = isRamsch ? 'grand' : gameType ?? 'grand';
  const suitOrder: Record<GermanSuit, number> = {
    eichel: 1,
    gruen: 2,
    herz: 3,
    schellen: 4,
  };

  return hand
    .map((c) => ({
      ...c,
      isTrump: isSkatTrump(c, effectiveGame, isRamsch),
    }))
    .sort((a, b) => {
      if (effectiveGame === 'null') {
        if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
        return NULL_RANK_POWER[b.rank] - NULL_RANK_POWER[a.rank];
      }
      const aT = Boolean(a.isTrump);
      const bT = Boolean(b.isTrump);
      if (aT !== bT) return aT ? -1 : 1;
      if (aT && bT) {
        const aU = a.rank === 'U';
        const bU = b.rank === 'U';
        if (aU !== bU) return aU ? -1 : 1;
        if (aU && bU) return JACK_SUIT_ORDER[b.suit] - JACK_SUIT_ORDER[a.suit];
        return NORMAL_RANK_POWER[b.rank] - NORMAL_RANK_POWER[a.rank];
      }
      if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
      return NORMAL_RANK_POWER[b.rank] - NORMAL_RANK_POWER[a.rank];
    });
}

export function buildSkatDeck(): GermanDeckCardSpec[] {
  const suits: GermanSuit[] = ['eichel', 'gruen', 'herz', 'schellen'];
  const ranks: GermanRank[] = ['7', '8', '9', '10', 'U', 'O', 'K', 'A'];
  const deck: GermanDeckCardSpec[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        deck: 'german',
        id: `skat_${suit}_${rank}`,
        suit,
        rank,
      });
    }
  }
  return secureShuffle(deck);
}

function cloneState(state: SkatDigitalState): SkatDigitalState {
  const hands: Record<string, GermanDeckCardSpec[]> = {};
  for (const [pid, cards] of Object.entries(state.hands)) {
    hands[pid] = cards.map((c) => ({ ...c }));
  }
  return {
    ...state,
    seats: {
      ...state.seats,
      sittingOutIds: [...state.seats.sittingOutIds],
      pausedIds: [...state.seats.pausedIds],
    },
    activeOrder: [...state.activeOrder] as [string, string, string],
    hands,
    skatCards: state.skatCards.map((c) => ({ ...c })),
    declarerAll12Cards: state.declarerAll12Cards.map((c) => ({ ...c })),
    currentTrick: state.currentTrick.map((p) => ({ ...p, card: { ...p.card } })),
    completedTrick: state.completedTrick
      ? {
          ...state.completedTrick,
          cards: state.completedTrick.cards.map((p) => ({
            ...p,
            card: { ...p.card },
          })),
        }
      : null,
    eyesWon: { ...state.eyesWon },
    tricksWon: { ...state.tricksWon },
    eventLog: [...state.eventLog],
  };
}

function pushLog(state: SkatDigitalState, msg: string): void {
  state.eventLog = [msg, ...state.eventLog].slice(0, 14);
}

/**
 * Deals a brand-new digital Skat hand (10 cards each to Vorhand, Mittelhand, Hinterhand + 2 Skat).
 */
export function createSkatDigitalRoundState(params: {
  allPlayerIds: string[];
  dealerId?: string;
  pausedPlayerIds?: string[];
  roundNumber: number;
  lastCommittedRoundNumber: number;
  nameOf: (pid: string) => string;
}): SkatDigitalState {
  const {
    allPlayerIds,
    dealerId,
    pausedPlayerIds = [],
    roundNumber,
    lastCommittedRoundNumber,
    nameOf,
  } = params;

  const seats = computeSkatSeats(allPlayerIds, dealerId, pausedPlayerIds);
  const activeOrder: [string, string, string] = [
    seats.vorhandId,
    seats.mittelhandId,
    seats.hinterhandId,
  ];
  const deck = buildSkatDeck();
  const hands: Record<string, GermanDeckCardSpec[]> = {};
  const eyesWon: Record<string, number> = {};
  const tricksWon: Record<string, number> = {};

  activeOrder.forEach((pid, i) => {
    hands[pid] = sortSkatHand(deck.slice(i * 10, (i + 1) * 10), 'grand', false);
    eyesWon[pid] = 0;
    tricksWon[pid] = 0;
  });

  const skatCards = deck.slice(30, 32);

  return {
    roundNumber,
    seats,
    activeOrder,
    phase: 'bidding',
    hands,
    skatCards,
    declarerAll12Cards: [],
    biddingStage: 'mh_vs_vh',
    bidAskerId: seats.mittelhandId,
    bidResponderId: seats.vorhandId,
    biddingTurnRole: 'asker',
    currentBid: 0,
    nextBidIndex: 0,
    soloPlayerId: null,
    isRamsch: false,
    gameType: null,
    isHandGame: false,
    schneiderAnnounced: false,
    schwarzAnnounced: false,
    ouvert: false,
    currentTrickNumber: 1,
    trickLeadPlayerId: seats.vorhandId,
    activePlayerId: seats.mittelhandId,
    currentTrick: [],
    completedTrick: null,
    eyesWon,
    tricksWon,
    lastTrickWinnerId: null,
    eventLog: [
      `Spiel ${roundNumber}: Reizen startet – ${nameOf(seats.mittelhandId)} sagt ${nameOf(seats.vorhandId)} an.`,
    ],
    lastCommittedRoundNumber,
  };
}

/**
 * Processes one Reizen action ('bid' / 'hold' / 'pass') according to official German Skat bidding rules.
 */
export function applySkatBidAction(
  prevState: SkatDigitalState,
  actorId: string,
  action: 'bid' | 'hold' | 'pass',
  nameOf: (pid: string) => string
): SkatDigitalState {
  if (prevState.phase !== 'bidding' || prevState.activePlayerId !== actorId) {
    return prevState;
  }

  const state = cloneState(prevState);
  const [vh, _mh, hh] = state.activeOrder;

  const enterSkatDecision = (winnerId: string, winningBid: number) => {
    state.soloPlayerId = winnerId;
    state.currentBid = winningBid;
    state.phase = 'skat_decision';
    state.activePlayerId = winnerId;
    pushLog(
      state,
      `🎯 ${nameOf(winnerId)} gewinnt das Reizen bei ${winningBid}! Skat aufnehmen oder Hand spielen?`
    );
  };

  const enterRamsch = () => {
    state.soloPlayerId = null;
    state.isRamsch = true;
    state.gameType = 'grand';
    state.phase = 'playing';
    state.trickLeadPlayerId = vh;
    state.activePlayerId = vh;
    for (const pid of state.activeOrder) {
      state.hands[pid] = sortSkatHand(state.hands[pid] ?? [], 'grand', true);
    }
    pushLog(
      state,
      `Alle gepasst → RAMSCH! ${nameOf(vh)} spielt an (möglichst wenig Augen sammeln).`
    );
  };

  // Stage 3 special case: both MH & HH passed before 18 -> VH chooses 18 or Ramsch
  if (state.biddingStage === 'vh_solo_18') {
    if (action === 'bid' || action === 'hold') {
      enterSkatDecision(vh, 18);
    } else {
      enterRamsch();
    }
    return state;
  }

  const candidateValue = SKAT_BID_VALUES[state.nextBidIndex] ?? 240;

  if (state.biddingTurnRole === 'asker') {
    if (action === 'bid') {
      pushLog(state, `${nameOf(actorId)} reizt ${candidateValue}.`);
      state.biddingTurnRole = 'responder';
      state.activePlayerId = state.bidResponderId;
      return state;
    }
    // Asker passed!
    pushLog(state, `${nameOf(actorId)} passt.`);
    if (state.biddingStage === 'mh_vs_vh') {
      // MH passed -> Stage 2: HH bids against VH
      state.biddingStage = 'hh_vs_winner';
      state.bidAskerId = hh;
      state.bidResponderId = vh;
      state.biddingTurnRole = 'asker';
      state.activePlayerId = hh;
      return state;
    }
    // HH passed in Stage 2!
    if (state.currentBid > 0) {
      enterSkatDecision(state.bidResponderId, state.currentBid);
    } else {
      // Nobody bid 18 yet -> VH gets final choice: 18 or Ramsch!
      state.biddingStage = 'vh_solo_18';
      state.bidAskerId = vh;
      state.bidResponderId = vh;
      state.biddingTurnRole = 'asker';
      state.activePlayerId = vh;
      pushLog(state, `${nameOf(vh)} kann noch 18 reizen oder zum Ramsch passen.`);
    }
    return state;
  }

  // Responder's turn ('hold' or 'pass')
  if (action === 'hold') {
    state.currentBid = candidateValue;
    state.nextBidIndex = Math.min(
      SKAT_BID_VALUES.length - 1,
      state.nextBidIndex + 1
    );
    pushLog(state, `${nameOf(actorId)} hält ${candidateValue} („Ja“).`);
    state.biddingTurnRole = 'asker';
    state.activePlayerId = state.bidAskerId;
    return state;
  }

  // Responder passed -> Asker wins this duel at `candidateValue`!
  state.currentBid = candidateValue;
  state.nextBidIndex = Math.min(
    SKAT_BID_VALUES.length - 1,
    state.nextBidIndex + 1
  );
  pushLog(state, `${nameOf(actorId)} passt bei ${candidateValue}.`);

  if (state.biddingStage === 'mh_vs_vh') {
    // MH beat VH -> Stage 2: HH bids against MH!
    state.biddingStage = 'hh_vs_winner';
    state.bidAskerId = hh;
    state.bidResponderId = state.activeOrder[1]; // Mittelhand
    state.biddingTurnRole = 'asker';
    state.activePlayerId = hh;
    return state;
  }

  // HH beat Stage-1 winner -> HH wins the auction!
  enterSkatDecision(state.bidAskerId, state.currentBid);
  return state;
}

/**
 * Declarer chooses to either pick up the 2 Skat cards OR play a Hand game.
 */
export function chooseSkatPickup(
  prevState: SkatDigitalState,
  declarerId: string,
  pickUpSkat: boolean,
  nameOf: (pid: string) => string
): SkatDigitalState {
  if (
    prevState.phase !== 'skat_decision' ||
    prevState.soloPlayerId !== declarerId
  ) {
    return prevState;
  }
  const state = cloneState(prevState);
  const hand = state.hands[declarerId] ?? [];
  state.declarerAll12Cards = [...hand, ...state.skatCards].map((c) => ({ ...c }));

  if (pickUpSkat) {
    state.isHandGame = false;
    state.hands[declarerId] = sortSkatHand(
      [...hand, ...state.skatCards],
      'grand',
      false
    );
    state.skatCards = [];
    state.phase = 'skat_discard';
    state.activePlayerId = declarerId;
    pushLog(state, `${nameOf(declarerId)} nimmt den Skat auf & drückt 2 Karten.`);
  } else {
    state.isHandGame = true;
    state.phase = 'declare';
    state.activePlayerId = declarerId;
    pushLog(state, `✋ ${nameOf(declarerId)} spielt Hand!`);
  }
  return state;
}

/**
 * Declarer presses/discards 2 cards into the Skat.
 */
export function submitSkatDiscard(
  prevState: SkatDigitalState,
  declarerId: string,
  discardCardIds: string[],
  nameOf: (pid: string) => string
): SkatDigitalState {
  if (
    prevState.phase !== 'skat_discard' ||
    prevState.soloPlayerId !== declarerId
  ) {
    return prevState;
  }
  const unique = Array.from(new Set(discardCardIds));
  if (unique.length !== 2) return prevState;

  const state = cloneState(prevState);
  const hand = state.hands[declarerId] ?? [];
  const pressed = hand.filter((c) => unique.includes(c.id));
  if (pressed.length !== 2) return prevState;

  state.skatCards = pressed;
  state.hands[declarerId] = sortSkatHand(
    hand.filter((c) => !unique.includes(c.id)),
    'grand',
    false
  );
  state.phase = 'declare';
  state.activePlayerId = declarerId;
  pushLog(state, `${nameOf(declarerId)} hat gedrückt & sagt das Spiel an.`);
  return state;
}

/**
 * Declarer announces the game type (Eichel/Grün/Herz/Schellen/Grand/Null) + optional modifiers,
 * and Vorhand leads Trick 1!
 */
export function submitSkatDeclaration(
  prevState: SkatDigitalState,
  declarerId: string,
  params: {
    gameType: SkatGameType;
    schneiderAnnounced: boolean;
    schwarzAnnounced: boolean;
    ouvert: boolean;
  },
  nameOf: (pid: string) => string
): SkatDigitalState {
  if (
    prevState.phase !== 'declare' ||
    prevState.soloPlayerId !== declarerId
  ) {
    return prevState;
  }

  const state = cloneState(prevState);
  const isNull = params.gameType === 'null';
  const isHand = state.isHandGame;

  state.gameType = params.gameType;
  state.ouvert = isNull ? params.ouvert : isHand && params.ouvert;
  state.schwarzAnnounced = !isNull && isHand && (params.schwarzAnnounced || state.ouvert);
  state.schneiderAnnounced =
    !isNull && isHand && (params.schneiderAnnounced || state.schwarzAnnounced);

  for (const pid of state.activeOrder) {
    state.hands[pid] = sortSkatHand(
      state.hands[pid] ?? [],
      params.gameType,
      false
    );
  }

  const vh = state.activeOrder[0];
  state.phase = 'playing';
  state.currentTrickNumber = 1;
  state.trickLeadPlayerId = vh;
  state.activePlayerId = vh;
  state.currentTrick = [];

  const extras: string[] = [];
  if (state.isHandGame) extras.push('Hand');
  if (state.ouvert) extras.push('Ouvert');
  else if (state.schwarzAnnounced) extras.push('Schwarz ang.');
  else if (state.schneiderAnnounced) extras.push('Schneider ang.');

  pushLog(
    state,
    `📣 ${nameOf(declarerId)} spielt ${formatSkatGameLabel(params.gameType, false)}${
      extras.length ? ` (${extras.join(', ')})` : ''
    }! ${nameOf(vh)} spielt aus.`
  );
  return state;
}

/**
 * Computes legal playable card IDs in Skat respecting strict Bedienpflicht (Trump vs Led Suit).
 */
export function getLegalSkatPlayableIds(
  hand: GermanDeckCardSpec[],
  currentTrick: SkatTrickPlay[],
  gameType: SkatGameType | null,
  isRamsch: boolean
): string[] {
  if (currentTrick.length === 0) {
    return hand.map((c) => c.id);
  }

  const leadCard = currentTrick[0].card;
  const leadIsTrump = isSkatTrump(leadCard, gameType, isRamsch);

  if (leadIsTrump) {
    const trumps = hand.filter((c) => isSkatTrump(c, gameType, isRamsch));
    return trumps.length > 0 ? trumps.map((c) => c.id) : hand.map((c) => c.id);
  }

  const sameSuit = hand.filter(
    (c) => !isSkatTrump(c, gameType, isRamsch) && c.suit === leadCard.suit
  );
  return sameSuit.length > 0
    ? sameSuit.map((c) => c.id)
    : hand.map((c) => c.id);
}

/**
 * Evaluates a completed 3-card Skat trick!
 */
export function evaluateSkatTrick(
  plays: SkatTrickPlay[],
  gameType: SkatGameType | null,
  isRamsch: boolean
): { winnerId: string; eyes: number } {
  const leadCard = plays[0].card;
  const leadSuit = leadCard.suit;
  const isNull = !isRamsch && gameType === 'null';

  const cardStrength = (card: GermanDeckCardSpec): number => {
    if (isNull) {
      return card.suit === leadSuit ? NULL_RANK_POWER[card.rank] : 0;
    }
    const trump = isSkatTrump(card, gameType, isRamsch);
    if (trump) {
      if (card.rank === 'U') return 200 + JACK_SUIT_ORDER[card.suit];
      return 100 + NORMAL_RANK_POWER[card.rank];
    }
    if (card.suit === leadSuit) {
      return NORMAL_RANK_POWER[card.rank];
    }
    return 0;
  };

  let best = plays[0];
  let bestPow = cardStrength(best.card);
  for (let i = 1; i < plays.length; i++) {
    const p = cardStrength(plays[i].card);
    if (p > bestPow) {
      bestPow = p;
      best = plays[i];
    }
  }

  const eyes = plays.reduce((acc, p) => acc + getSkatCardEyes(p.card), 0);
  return { winnerId: best.playerId, eyes };
}

/**
 * Plays one card into the active Skat trick.
 */
export function playSkatCard(
  prevState: SkatDigitalState,
  playerId: string,
  cardId: string,
  nameOf: (pid: string) => string
): SkatDigitalState {
  if (prevState.phase !== 'playing' || prevState.activePlayerId !== playerId) {
    return prevState;
  }
  const hand = prevState.hands[playerId] ?? [];
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return prevState;

  const legal = getLegalSkatPlayableIds(
    hand,
    prevState.currentTrick,
    prevState.gameType,
    prevState.isRamsch
  );
  if (!legal.includes(cardId)) return prevState;

  const state = cloneState(prevState);
  const myHand = state.hands[playerId] ?? [];
  const [played] = myHand.splice(idx, 1);
  state.currentTrick.push({ playerId, card: played });
  pushLog(state, `${nameOf(playerId)} spielt ${formatGermanCardShort(played)}.`);

  if (state.currentTrick.length < 3) {
    state.activePlayerId = getNextClockwisePlayer(state.activeOrder, playerId);
    return state;
  }

  // Trick complete!
  const { winnerId, eyes } = evaluateSkatTrick(
    state.currentTrick,
    state.gameType,
    state.isRamsch
  );
  state.eyesWon[winnerId] = (state.eyesWon[winnerId] ?? 0) + eyes;
  state.tricksWon[winnerId] = (state.tricksWon[winnerId] ?? 0) + 1;
  state.lastTrickWinnerId = winnerId;
  state.completedTrick = {
    cards: state.currentTrick.map((p) => ({ ...p })),
    winnerId,
    eyes,
  };
  state.phase = 'trick_review';
  pushLog(state, `✨ ${nameOf(winnerId)} holt den Stich (${eyes} Augen).`);
  return state;
}

/**
 * Advances after trick review to the next trick OR ends the hand (also early-terminates Null if declarer took a trick!).
 */
export function advanceSkatAfterTrick(
  prevState: SkatDigitalState,
  nameOf: (pid: string) => string
): SkatDigitalState {
  if (prevState.phase !== 'trick_review' || !prevState.completedTrick) {
    return prevState;
  }
  const state = cloneState(prevState);
  const winnerId = state.completedTrick!.winnerId;

  const nullLostEarly =
    !state.isRamsch &&
    state.gameType === 'null' &&
    state.soloPlayerId !== null &&
    (state.tricksWon[state.soloPlayerId] ?? 0) > 0;

  if (state.currentTrickNumber >= 10 || nullLostEarly) {
    state.currentTrick = [];
    state.completedTrick = null;
    state.phase = 'round_summary';
    pushLog(
      state,
      nullLostEarly
        ? `Null sofort verloren – ${nameOf(state.soloPlayerId ?? '')} hat einen Stich bekommen!`
        : `Spiel ${state.roundNumber} beendet – Abrechnung erstellt!`
    );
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
    `Stich ${state.currentTrickNumber}/10 – ${nameOf(winnerId)} spielt aus.`
  );
  return state;
}

/**
 * Computes exact Skat Spitzen (`mit` / `ohne` 1..11) from the declarer's 12 cards (hand + Skat).
 */
export function computeSkatSpitzen(
  cards12: GermanDeckCardSpec[],
  gameType: SkatGameType
): { jacksMode: 'mit' | 'ohne'; jacksCount: number } {
  const hasCard = (suit: GermanSuit, rank: GermanRank) =>
    cards12.some((c) => c.suit === suit && c.rank === rank);

  const trumpChain: { suit: GermanSuit; rank: GermanRank }[] = [
    { suit: 'eichel', rank: 'U' },
    { suit: 'gruen', rank: 'U' },
    { suit: 'herz', rank: 'U' },
    { suit: 'schellen', rank: 'U' },
  ];

  const trumpSuit = gameTypeToGermanSuit(gameType);
  if (trumpSuit) {
    const restRanks: GermanRank[] = ['A', '10', 'K', 'O', '9', '8', '7'];
    for (const r of restRanks) {
      trumpChain.push({ suit: trumpSuit, rank: r });
    }
  }

  const hasFirst = hasCard(trumpChain[0].suit, trumpChain[0].rank);
  const jacksMode: 'mit' | 'ohne' = hasFirst ? 'mit' : 'ohne';
  let count = 0;
  for (const item of trumpChain) {
    if (hasCard(item.suit, item.rank) === hasFirst) {
      count += 1;
    } else {
      break;
    }
  }
  return { jacksMode, jacksCount: Math.max(1, count) };
}

/**
 * Computes exact official Skat scores for the finished digital hand, returning
 * standard `SkatRoundData` fully compatible with the existing Skat list & statistics!
 */
export function scoreDigitalSkatRound(
  state: SkatDigitalState,
  allPlayerIds: string[],
  nameOf: (pid: string) => string
): { scores: Record<string, number>; data: SkatRoundData } {
  const skatEyes = state.skatCards.reduce(
    (acc, c) => acc + getSkatCardEyes(c),
    0
  );

  // ---- RAMSCH SCORING ----
  if (state.isRamsch || !state.soloPlayerId || !state.gameType) {
    const finalEyes: Record<string, number> = {};
    for (const pid of state.activeOrder) {
      finalEyes[pid] =
        (state.eyesWon[pid] ?? 0) +
        (pid === state.lastTrickWinnerId ? skatEyes : 0);
    }

    // Check Durchmarsch (one player took all 10 tricks)
    const durchmarschWinner = state.activeOrder.find(
      (pid) => (state.tricksWon[pid] ?? 0) === 10
    );
    if (durchmarschWinner) {
      return buildRamschRound({
        allPlayerIds,
        seats: state.seats,
        entryMode: 'calculator',
        ramschMode: 'durchmarsch',
        targetIds: [durchmarschWinner],
        eyes: 120,
        jungfrau: false,
        summaryText: `Ramsch Durchmarsch: ${nameOf(durchmarschWinner)} (+120)`,
      });
    }

    const maxEyes = Math.max(...state.activeOrder.map((pid) => finalEyes[pid]));
    const losers = state.activeOrder.filter((pid) => finalEyes[pid] === maxEyes);
    const hasJungfrau = state.activeOrder.some(
      (pid) => (state.tricksWon[pid] ?? 0) === 0
    );
    return buildRamschRound({
      allPlayerIds,
      seats: state.seats,
      entryMode: 'calculator',
      ramschMode: 'loser',
      targetIds: losers,
      eyes: maxEyes,
      jungfrau: hasJungfrau,
      summaryText: `Ramsch: ${losers.map((id) => nameOf(id)).join(' & ')} (${maxEyes} Augen${
        hasJungfrau ? ', Jungfrau ×2' : ''
      })`,
    });
  }

  // ---- SOLO / SUIT / GRAND / NULL SCORING ----
  const declarerId = state.soloPlayerId;
  const gameType = state.gameType;
  const declarerTricks = state.tricksWon[declarerId] ?? 0;
  const declarerEyes = (state.eyesWon[declarerId] ?? 0) + skatEyes;

  if (gameType === 'null') {
    const wonByCards = declarerTricks === 0;
    const calcInput: SkatCalculatorInput = {
      gameType: 'null',
      jacksMode: 'mit',
      jacksCount: 1,
      hand: state.isHandGame,
      schneider: false,
      schneiderAnnounced: false,
      schwarz: false,
      schwarzAnnounced: false,
      ouvert: state.ouvert,
    };
    const { baseValue, formula } = calculateSkatFromCalculator(calcInput);
    const overbid = baseValue < state.currentBid;
    const effectiveBase = overbid ? state.currentBid : baseValue;
    const won = wonByCards && !overbid;

    return buildClassicSoloRound({
      allPlayerIds,
      seats: state.seats,
      entryMode: 'calculator',
      soloPlayerId: declarerId,
      gameType: 'null',
      won,
      baseValue: effectiveBase,
      calculator: calcInput,
      summaryText: overbid
        ? `Überreizt (${baseValue} < ${state.currentBid}) · ${formula}`
        : `${formula} · ${won ? 'Gewonnen' : 'Verloren'}`,
    });
  }

  // Suit or Grand
  const { jacksMode, jacksCount } = computeSkatSpitzen(
    state.declarerAll12Cards,
    gameType
  );
  const wonSchneider = declarerEyes >= 90;
  const wonSchwarz = declarerTricks === 10;
  const lostSchneider = declarerEyes <= 30;
  const lostSchwarz = declarerTricks === 0;

  let wonByCards = declarerEyes >= 61;
  if (state.schwarzAnnounced || state.ouvert) {
    wonByCards = wonSchwarz;
  } else if (state.schneiderAnnounced) {
    wonByCards = wonSchneider;
  }

  const calcInput: SkatCalculatorInput = {
    gameType,
    jacksMode,
    jacksCount,
    hand: state.isHandGame,
    schneider: wonByCards ? wonSchneider : lostSchneider || state.schneiderAnnounced,
    schneiderAnnounced: state.schneiderAnnounced,
    schwarz: wonByCards ? wonSchwarz : lostSchwarz || state.schwarzAnnounced,
    schwarzAnnounced: state.schwarzAnnounced,
    ouvert: state.ouvert,
  };

  const { baseValue, formula } = calculateSkatFromCalculator(calcInput);
  const overbid = baseValue < state.currentBid;
  const meta = getSkatGameTypeMeta(gameType);
  // Official Skat overbid penalty: smallest multiple of baseMultiplier >= winning bid!
  const effectiveBase = overbid
    ? Math.ceil(state.currentBid / meta.baseMultiplier) * meta.baseMultiplier
    : baseValue;
  const won = wonByCards && !overbid;

  return buildClassicSoloRound({
    allPlayerIds,
    seats: state.seats,
    entryMode: 'calculator',
    soloPlayerId: declarerId,
    gameType,
    won,
    baseValue: effectiveBase,
    calculator: calcInput,
    summaryText: overbid
      ? `Überreizt (${baseValue} < ${state.currentBid}, ${declarerEyes} Augen) → −${2 * effectiveBase}`
      : `${declarerEyes} Augen · ${formula}`,
  });
}
