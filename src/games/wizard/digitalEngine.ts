import {
  getClockwiseOrderFrom,
  getNextClockwisePlayer,
  secureShuffle,
  type WizardCardSpec,
  type WizardCardSuit,
} from '../../core/cardEngine';
import {
  WIZARD_TRUMP_SUITS,
  buildWizardRoundResult,
  getBiddingOrder,
  getDealerIdForRound,
  getDefaultTrumpForRound,
  getTricksForRound,
} from './scoring';
import type {
  WizardConfig,
  WizardDigitalState,
  WizardRoundData,
  WizardSpecialCardId,
  WizardTrickCardPlay,
  WizardTrumpSuit,
} from './types';

const SUIT_SORT_ORDER: Record<WizardCardSuit, number> = {
  blue: 1,
  red: 2,
  green: 3,
  yellow: 4,
};

export const WIZARD_SUIT_LABELS: Record<WizardCardSuit, string> = {
  blue: 'Blau',
  red: 'Rot',
  green: 'Grün',
  yellow: 'Gelb',
};

export function getTrumpLabel(suit: WizardTrumpSuit): string {
  return WIZARD_TRUMP_SUITS.find((s) => s.id === suit)?.label ?? 'Ohne';
}

export function sortWizardHand(
  hand: WizardCardSpec[],
  trumpSuit: WizardTrumpSuit = 'none'
): WizardCardSpec[] {
  const rankKey = (c: WizardCardSpec): number => {
    if (c.kind === 'special') return 0;
    if (c.kind === 'wizard') return 1;
    if (c.kind === 'number' && c.suit) {
      // Put active Trump suit right after Wizards for easy scanning!
      const isTrump = trumpSuit !== 'none' && c.suit === trumpSuit;
      return isTrump ? 2 : 2 + SUIT_SORT_ORDER[c.suit];
    }
    return 9; // jester at far right
  };
  return [...hand].sort((a, b) => {
    const ka = rankKey(a);
    const kb = rankKey(b);
    if (ka !== kb) return ka - kb;
    if (a.kind === 'number' && b.kind === 'number') {
      return (b.value ?? 0) - (a.value ?? 0);
    }
    return a.id.localeCompare(b.id);
  });
}

/**
 * Builds the official 60-card Wizard deck (+ up to 9 selected Anniversary special cards),
 * shuffled with cryptographically unbiased CSPRNG Fisher-Yates.
 */
export function buildWizardDeck(config: WizardConfig): WizardCardSpec[] {
  const deck: WizardCardSpec[] = [];
  const suits: WizardCardSuit[] = ['blue', 'red', 'green', 'yellow'];

  for (const suit of suits) {
    for (let value = 1; value <= 13; value++) {
      deck.push({
        deck: 'wizard',
        id: `wiz_${suit}_${value}`,
        kind: 'number',
        suit,
        value,
      });
    }
  }
  for (let i = 1; i <= 4; i++) {
    deck.push({ deck: 'wizard', id: `wiz_wizard_${i}`, kind: 'wizard' });
    deck.push({ deck: 'wizard', id: `wiz_jester_${i}`, kind: 'jester' });
  }

  if (config.edition === 'anniversary') {
    const uniqueSpecials = Array.from(new Set(config.specialCards));
    for (const sp of uniqueSpecials) {
      deck.push({
        deck: 'wizard',
        id: `wiz_sp_${sp}`,
        kind: 'special',
        specialId: sp,
      });
    }
  }

  return secureShuffle(deck);
}

function cloneState(state: WizardDigitalState): WizardDigitalState {
  const hands: Record<string, WizardCardSpec[]> = {};
  for (const [pid, cards] of Object.entries(state.hands)) {
    hands[pid] = cards.map((c) => ({ ...c }));
  }
  return {
    ...state,
    biddingOrder: [...state.biddingOrder],
    drawPile: state.drawPile.map((c) => ({ ...c })),
    trumpCard: state.trumpCard ? { ...state.trumpCard } : null,
    hands,
    bids: { ...state.bids },
    bidSubmittedIds: [...state.bidSubmittedIds],
    wolkeDeltas: { ...state.wolkeDeltas },
    tricksWon: { ...state.tricksWon },
    currentTrick: state.currentTrick.map((p) => ({
      ...p,
      card: { ...p.card },
      vampirCopiedCard: p.vampirCopiedCard ? { ...p.vampirCopiedCard } : p.vampirCopiedCard,
    })),
    completedTrick: state.completedTrick
      ? {
          ...state.completedTrick,
          cards: state.completedTrick.cards.map((p) => ({
            ...p,
            card: { ...p.card },
            vampirCopiedCard: p.vampirCopiedCard ? { ...p.vampirCopiedCard } : p.vampirCopiedCard,
          })),
        }
      : null,
    jongleurPicks: { ...state.jongleurPicks },
    pendingPostTrick: [...state.pendingPostTrick],
    eventLog: [...state.eventLog],
  };
}

function pushLog(state: WizardDigitalState, msg: string): void {
  state.eventLog = [msg, ...state.eventLog].slice(0, 14);
}

/** Determines whether a flipped trump card automatically sets a suit, sets no trump, or requires choosing trump. */
function classifyFlippedTrumpCard(
  card: WizardCardSpec | null
): { mode: 'suit'; suit: WizardCardSuit } | { mode: 'none' } | { mode: 'choose' } {
  if (!card) return { mode: 'none' };
  if (card.kind === 'number' && card.suit) {
    return { mode: 'suit', suit: card.suit };
  }
  if (card.kind === 'jester') return { mode: 'none' };
  if (card.kind === 'wizard') return { mode: 'choose' };
  if (card.kind === 'special') {
    if (
      card.specialId === 'fee' ||
      card.specialId === 'bombe' ||
      card.specialId === 'hexe'
    ) {
      return { mode: 'none' };
    }
    // gestaltenwandler, drache, werwolf, jongleur, wolke, vampir -> choose trump!
    return { mode: 'choose' };
  }
  return { mode: 'none' };
}

export function formatWizardCardShort(card: WizardCardSpec): string {
  if (card.kind === 'wizard') return 'Wizard';
  if (card.kind === 'jester') return 'Narr';
  if (card.kind === 'number' && card.suit) {
    return `${WIZARD_SUIT_LABELS[card.suit]} ${card.value ?? 1}`;
  }
  switch (card.specialId) {
    case 'gestaltenwandler':
      return 'Gestaltenwandler';
    case 'drache':
      return 'Drache';
    case 'fee':
      return 'Fee';
    case 'bombe':
      return 'Bombe';
    case 'werwolf':
      return 'Werwolf';
    case 'jongleur':
      return 'Jongleur (7½)';
    case 'wolke':
      return 'Wolke (9¾)';
    case 'hexe':
      return 'Hexe';
    case 'vampir':
      return 'Vampir';
    default:
      return 'Karte';
  }
}

/**
 * Deals a specific round (1..totalRounds) with full trump & Werwolf detection.
 */
export function createWizardDigitalRoundState(params: {
  playerIds: string[];
  config: WizardConfig;
  roundNumber: number;
  lastCommittedRoundNumber: number;
  nameOf: (pid: string) => string;
}): WizardDigitalState {
  const { playerIds, config, roundNumber, lastCommittedRoundNumber, nameOf } =
    params;

  const tricksInRound = getTricksForRound(
    roundNumber,
    playerIds.length,
    config
  );
  const dealerId = getDealerIdForRound(
    playerIds,
    roundNumber,
    config.initialDealerIndex ?? 0
  );
  const biddingOrder = getBiddingOrder(playerIds, dealerId);

  const deck = buildWizardDeck(config);
  const hands: Record<string, WizardCardSpec[]> = {};
  const tricksWon: Record<string, number> = {};
  const wolkeDeltas: Record<string, -1 | 0 | 1> = {};

  for (const pid of playerIds) {
    hands[pid] = [];
    tricksWon[pid] = 0;
    wolkeDeltas[pid] = 0;
  }

  for (let c = 0; c < tricksInRound; c++) {
    for (const pid of biddingOrder) {
      const drawn = deck.shift();
      if (drawn) hands[pid].push(drawn);
    }
  }

  // Flip trump card unless Wizard Maximus (fixed rotation) or deck is empty
  let trumpCard: WizardCardSpec | null = null;
  let trumpSuit: WizardTrumpSuit = 'none';
  let needsTrumpChoice = false;

  if (config.variant === 'maximus') {
    trumpSuit = getDefaultTrumpForRound(roundNumber, playerIds.length, config);
  } else if (deck.length > 0) {
    trumpCard = deck.shift() ?? null;
    const cls = classifyFlippedTrumpCard(trumpCard);
    if (cls.mode === 'suit') {
      trumpSuit = cls.suit;
    } else if (cls.mode === 'none') {
      trumpSuit = 'none';
    } else {
      trumpSuit = 'none';
      needsTrumpChoice = true;
    }
  }

  // Check Anniversary Werwolf in any player's dealt hand (when a trumpCard was flipped!)
  const werwolfHolder =
    trumpCard !== null
      ? biddingOrder.find((pid) =>
          hands[pid].some(
            (c) => c.kind === 'special' && c.specialId === 'werwolf'
          )
        ) ?? null
      : null;

  for (const pid of playerIds) {
    hands[pid] = sortWizardHand(hands[pid], trumpSuit);
  }

  const firstBidder = biddingOrder[0] ?? playerIds[0] ?? '';

  const state: WizardDigitalState = {
    roundNumber,
    tricksInRound,
    dealerId,
    biddingOrder,
    phase: werwolfHolder
      ? 'werwolf_swap'
      : needsTrumpChoice
      ? 'choose_trump'
      : 'bidding',
    drawPile: deck,
    trumpCard,
    trumpSuit,
    trumpChooserId: werwolfHolder ?? (needsTrumpChoice ? dealerId : null),
    hands,
    bids: {},
    bidSubmittedIds: [],
    wolkeDeltas,
    tricksWon,
    bombePlayedInRound: false,
    currentTrickNumber: 1,
    trickLeadPlayerId: firstBidder,
    activePlayerId: firstBidder,
    ledSuit: null,
    trickOpenFree: false,
    currentTrick: [],
    completedTrick: null,
    pendingWolkePlayerId: null,
    jongleurPicks: {},
    pendingHexePlayerId: null,
    pendingPostTrick: [],
    eventLog: [],
    lastCommittedRoundNumber,
  };

  if (werwolfHolder) {
    pushLog(
      state,
      `🐺 ${nameOf(werwolfHolder)} hat den Werwolf! Tausch mit Trumpfkarte & Trumpfwahl vor dem Bieten.`
    );
  } else if (needsTrumpChoice && trumpCard) {
    pushLog(
      state,
      `Runde ${roundNumber}: ${formatWizardCardShort(trumpCard)} aufgedeckt – ${nameOf(dealerId)} wählt Trumpf.`
    );
  } else if (trumpCard) {
    pushLog(
      state,
      `Runde ${roundNumber}: Trumpf ist ${getTrumpLabel(trumpSuit)} (${formatWizardCardShort(trumpCard)}).`
    );
  } else {
    pushLog(
      state,
      `Runde ${roundNumber}: ${
        trumpSuit === 'none'
          ? 'Ohne Trumpf!'
          : `Maximus-Trumpf: ${getTrumpLabel(trumpSuit)}.`
      }`
    );
  }

  return state;
}

/**
 * Resolves either pre-bidding Werwolf swap OR dealer trump selection OR mid-trick Vampir->Werwolf trump choice!
 */
export function resolveWizardTrumpSelection(
  prevState: WizardDigitalState,
  chooserId: string,
  chosenTrump: WizardTrumpSuit,
  playerIds: string[],
  nameOf: (pid: string) => string
): WizardDigitalState {
  if (
    (prevState.phase !== 'choose_trump' && prevState.phase !== 'werwolf_swap') ||
    prevState.trumpChooserId !== chooserId
  ) {
    return prevState;
  }

  const state = cloneState(prevState);

  if (state.phase === 'werwolf_swap' && state.trumpCard) {
    const hand = state.hands[chooserId] ?? [];
    const wolfIdx = hand.findIndex(
      (c) => c.kind === 'special' && c.specialId === 'werwolf'
    );
    if (wolfIdx >= 0) {
      const [wolfCard] = hand.splice(wolfIdx, 1);
      const oldTrump = state.trumpCard;
      hand.push(oldTrump);
      state.trumpCard = wolfCard;
      pushLog(
        state,
        `🐺 ${nameOf(chooserId)} tauscht Werwolf gegen ${formatWizardCardShort(oldTrump)} & wählt ${getTrumpLabel(chosenTrump)}!`
      );
    }
  } else {
    pushLog(
      state,
      `${nameOf(chooserId)} bestimmt ${getTrumpLabel(chosenTrump)} als Trumpf.`
    );
  }

  state.trumpSuit = chosenTrump;
  state.trumpChooserId = null;

  for (const pid of playerIds) {
    state.hands[pid] = sortWizardHand(state.hands[pid] ?? [], chosenTrump);
  }

  // Mid-trick resume (when Vampir copied Werwolf and flipped a trump-choosing card!)
  if (state.currentTrick.length > 0) {
    state.phase = 'playing';
    if (state.currentTrick.length >= playerIds.length) {
      finalizeCompletedTrick(state, playerIds, nameOf);
    } else {
      state.activePlayerId = getNextClockwisePlayer(
        playerIds,
        state.currentTrick[state.currentTrick.length - 1].playerId
      );
    }
    return state;
  }

  state.phase = 'bidding';
  state.activePlayerId = state.biddingOrder[0] ?? playerIds[0] ?? '';
  return state;
}

/**
 * Returns the forbidden bid for the last bidder under Plus/Minus Eins (`forbidEqualBids`), or null.
 */
export function getForbiddenWizardBid(
  state: WizardDigitalState,
  bidderId: string,
  config: WizardConfig
): number | null {
  if (!config.forbidEqualBids || config.hiddenBids) return null;
  const lastBidder = state.biddingOrder[state.biddingOrder.length - 1];
  if (bidderId !== lastBidder) return null;
  const sumOthers = state.biddingOrder
    .slice(0, -1)
    .reduce((acc, pid) => acc + (state.bids[pid] ?? 0), 0);
  const forbidden = state.tricksInRound - sumOthers;
  if (forbidden >= 0 && forbidden <= state.tricksInRound) {
    return forbidden;
  }
  return null;
}

/**
 * Records a player's trick bid (supports both clockwise open bidding & simultaneous/pass-phone hidden bidding).
 */
export function submitWizardBid(
  prevState: WizardDigitalState,
  bidderId: string,
  bid: number,
  config: WizardConfig,
  nameOf: (pid: string) => string
): WizardDigitalState {
  if (prevState.phase !== 'bidding') return prevState;
  if (!config.hiddenBids && prevState.activePlayerId !== bidderId) {
    return prevState;
  }
  if (prevState.bidSubmittedIds.includes(bidderId)) return prevState;

  const cleanBid = Math.max(0, Math.min(prevState.tricksInRound, Math.floor(bid)));
  const forbidden = getForbiddenWizardBid(prevState, bidderId, config);
  if (forbidden !== null && cleanBid === forbidden) return prevState;

  const state = cloneState(prevState);
  state.bids[bidderId] = cleanBid;
  state.bidSubmittedIds.push(bidderId);

  if (config.hiddenBids) {
    pushLog(state, `${nameOf(bidderId)} hat verdeckt getippt.`);
  } else {
    pushLog(
      state,
      `${nameOf(bidderId)} sagt ${cleanBid} ${cleanBid === 1 ? 'Stich' : 'Stiche'} an.`
    );
  }

  if (state.bidSubmittedIds.length >= state.biddingOrder.length) {
    state.phase = 'playing';
    state.trickLeadPlayerId = state.biddingOrder[0] ?? bidderId;
    state.activePlayerId = state.trickLeadPlayerId;
    state.ledSuit = null;
    state.trickOpenFree = false;
    state.currentTrick = [];
    if (config.hiddenBids) {
      pushLog(
        state,
        `Alle Vorhersagen aufgedeckt! ${nameOf(state.trickLeadPlayerId)} spielt aus.`
      );
    }
  } else if (!config.hiddenBids) {
    const nextIdx = state.biddingOrder.indexOf(bidderId) + 1;
    state.activePlayerId = state.biddingOrder[nextIdx] ?? state.activePlayerId;
  } else {
    // Hidden bidding: point activePlayerId to next unbid player (used for Pass-the-Phone flow)
    const nextUnbid = state.biddingOrder.find(
      (pid) => !state.bidSubmittedIds.includes(pid)
    );
    if (nextUnbid) state.activePlayerId = nextUnbid;
  }

  return state;
}

/**
 * Returns the legal playable card IDs from `hand` respecting Wizard suit-following rules:
 * Wizards, Narren & ALL Anniversary special cards can ALWAYS be played!
 */
export function getLegalWizardPlayableIds(
  hand: WizardCardSpec[],
  ledSuit: WizardCardSuit | null,
  trickOpenFree: boolean
): string[] {
  if (!ledSuit || trickOpenFree) {
    return hand.map((c) => c.id);
  }
  const hasLedSuit = hand.some(
    (c) => c.kind === 'number' && c.suit === ledSuit
  );
  if (!hasLedSuit) {
    return hand.map((c) => c.id);
  }
  return hand
    .filter(
      (c) =>
        c.kind === 'wizard' ||
        c.kind === 'jester' ||
        c.kind === 'special' ||
        (c.kind === 'number' && c.suit === ledSuit)
    )
    .map((c) => c.id);
}

/**
 * Tells the UI whether playing `card` requires a quick choice (e.g. Gestaltenwandler role or Jongleur/Wolke suit).
 */
export function getWizardCardPlayPrompt(
  card: WizardCardSpec,
  trumpCard: WizardCardSpec | null
): 'role' | 'suit' | null {
  const effectiveCard =
    card.kind === 'special' && card.specialId === 'vampir' ? trumpCard : card;
  if (!effectiveCard || effectiveCard.kind !== 'special') return null;
  if (effectiveCard.specialId === 'gestaltenwandler') return 'role';
  if (
    effectiveCard.specialId === 'jongleur' ||
    effectiveCard.specialId === 'wolke'
  ) {
    return 'suit';
  }
  return null;
}

/** Resolves any played card (including Vampir & Gestaltenwandler) to its effective battle role & numeric strength. */
interface ResolvedPlay {
  playerId: string;
  playIndex: number;
  effectiveType:
    | 'drache'
    | 'fee'
    | 'wizard'
    | 'number'
    | 'jester'
    | 'hexe'
    | 'bombe';
  suit?: WizardCardSuit;
  rank?: number; // 1..13, 7.5 for Jongleur, 9.75 for Wolke
  triggersBombe: boolean;
  triggersWolke: boolean;
  triggersJongleur: boolean;
  triggersHexe: boolean;
}

function resolveTrickPlay(
  play: WizardTrickCardPlay,
  playIndex: number
): ResolvedPlay {
  const isVampir =
    play.card.kind === 'special' && play.card.specialId === 'vampir';
  const baseCard = isVampir ? play.vampirCopiedCard ?? null : play.card;

  if (!baseCard) {
    return {
      playerId: play.playerId,
      playIndex,
      effectiveType: 'jester',
      triggersBombe: false,
      triggersWolke: false,
      triggersJongleur: false,
      triggersHexe: false,
    };
  }

  if (baseCard.kind === 'wizard') {
    return {
      playerId: play.playerId,
      playIndex,
      effectiveType: 'wizard',
      triggersBombe: false,
      triggersWolke: false,
      triggersJongleur: false,
      triggersHexe: false,
    };
  }

  if (baseCard.kind === 'jester') {
    return {
      playerId: play.playerId,
      playIndex,
      effectiveType: 'jester',
      triggersBombe: false,
      triggersWolke: false,
      triggersJongleur: false,
      triggersHexe: false,
    };
  }

  if (baseCard.kind === 'number' && baseCard.suit) {
    return {
      playerId: play.playerId,
      playIndex,
      effectiveType: 'number',
      suit: baseCard.suit,
      rank: baseCard.value ?? 1,
      triggersBombe: false,
      triggersWolke: false,
      triggersJongleur: false,
      triggersHexe: false,
    };
  }

  // Special cards
  const sp: WizardSpecialCardId | undefined = baseCard.specialId;
  switch (sp) {
    case 'gestaltenwandler':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: play.declaredRole === 'wizard' ? 'wizard' : 'jester',
        triggersBombe: false,
        triggersWolke: false,
        triggersJongleur: false,
        triggersHexe: false,
      };
    case 'drache':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'drache',
        triggersBombe: false,
        triggersWolke: false,
        triggersJongleur: false,
        triggersHexe: false,
      };
    case 'fee':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'fee',
        triggersBombe: false,
        triggersWolke: false,
        triggersJongleur: false,
        triggersHexe: false,
      };
    case 'bombe':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'bombe',
        triggersBombe: true,
        triggersWolke: false,
        triggersJongleur: false,
        triggersHexe: false,
      };
    case 'jongleur':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'number',
        suit: play.declaredSuit ?? 'blue',
        rank: 7.5,
        triggersBombe: false,
        triggersWolke: false,
        triggersJongleur: true,
        triggersHexe: false,
      };
    case 'wolke':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'number',
        suit: play.declaredSuit ?? 'blue',
        rank: 9.75,
        triggersBombe: false,
        triggersWolke: true,
        triggersJongleur: false,
        triggersHexe: false,
      };
    case 'hexe':
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'hexe',
        triggersBombe: false,
        triggersWolke: false,
        triggersJongleur: false,
        triggersHexe: true,
      };
    default:
      return {
        playerId: play.playerId,
        playIndex,
        effectiveType: 'jester',
        triggersBombe: false,
        triggersWolke: false,
        triggersJongleur: false,
        triggersHexe: false,
      };
  }
}

/**
 * Evaluates a completed Wizard trick according to official AMIGO Base + Anniversary rules!
 */
export function evaluateWizardTrick(
  plays: WizardTrickCardPlay[],
  trumpSuit: WizardTrumpSuit,
  ledSuit: WizardCardSuit | null
): {
  winnerId: string | null;
  nextLeadId: string;
  bombeNullified: boolean;
  hasWolke: boolean;
  hasJongleur: boolean;
  hexePlayerId: string | null;
} {
  const resolved = plays.map((p, idx) => resolveTrickPlay(p, idx));

  const bombeNullified = resolved.some((r) => r.triggersBombe);
  const hasWolke = resolved.some((r) => r.triggersWolke);
  const hasJongleur = resolved.some((r) => r.triggersJongleur);
  const hexePlay = resolved.find((r) => r.triggersHexe);
  const hexePlayerId = hexePlay ? hexePlay.playerId : null;

  // Determine who wins (or would have won without Bombe!)
  let victor: ResolvedPlay | undefined;

  const drache = resolved.find((r) => r.effectiveType === 'drache');
  const fee = resolved.find((r) => r.effectiveType === 'fee');
  const wizard = resolved.find((r) => r.effectiveType === 'wizard');

  if (drache && fee) {
    // Fee beats Drache!
    victor = fee;
  } else if (drache) {
    victor = drache;
  } else if (wizard) {
    // First played Wizard wins
    victor = wizard;
  } else {
    // Highest Trump suit card (incl. Jongleur 7.5 & Wolke 9.75 if declared Trump!)
    const trumps =
      trumpSuit !== 'none'
        ? resolved.filter(
            (r) => r.effectiveType === 'number' && r.suit === trumpSuit
          )
        : [];
    if (trumps.length > 0) {
      victor = trumps.reduce((best, cur) =>
        (cur.rank ?? 0) > (best.rank ?? 0) ? cur : best
      );
    } else {
      // Highest led-suit card
      const ledCards = ledSuit
        ? resolved.filter(
            (r) => r.effectiveType === 'number' && r.suit === ledSuit
          )
        : [];
      if (ledCards.length > 0) {
        victor = ledCards.reduce((best, cur) =>
          (cur.rank ?? 0) > (best.rank ?? 0) ? cur : best
        );
      } else {
        // Only Narren / Fee / Hexe / Bombe: Narr > Fee > Hexe > Bombe (first played in highest tier)
        const tierOf = (t: ResolvedPlay['effectiveType']): number => {
          if (t === 'jester') return 3;
          if (t === 'fee') return 2;
          if (t === 'hexe') return 1;
          return 0;
        };
        victor = resolved.reduce((best, cur) =>
          tierOf(cur.effectiveType) > tierOf(best.effectiveType) ? cur : best
        );
      }
    }
  }

  const nextLeadId = victor?.playerId ?? plays[0]?.playerId ?? '';
  return {
    winnerId: bombeNullified ? null : nextLeadId,
    nextLeadId,
    bombeNullified,
    hasWolke,
    hasJongleur,
    hexePlayerId,
  };
}

/**
 * Transitions into the next queued post-trick special phase (Wolke -> Jongleur -> Hexe -> Trick Review).
 */
function advancePostTrickQueue(
  state: WizardDigitalState,
  nameOf: (pid: string) => string
): void {
  const nextStep = state.pendingPostTrick.shift();
  if (!nextStep) {
    state.phase = 'trick_review';
    return;
  }

  if (nextStep === 'wolke' && state.pendingWolkePlayerId) {
    state.phase = 'wolke_adjust';
    state.activePlayerId = state.pendingWolkePlayerId;
    pushLog(
      state,
      `☁️ Wolke! ${nameOf(state.pendingWolkePlayerId)} muss die Vorhersage um +1 oder −1 ändern.`
    );
    return;
  }

  if (nextStep === 'jongleur') {
    state.phase = 'jongleur_pass';
    state.jongleurPicks = {};
    state.activePlayerId = state.biddingOrder[0] ?? '';
    pushLog(
      state,
      '🤹 Jongleur! Alle wählen verdeckt 1 Handkarte zur Weitergabe im Uhrzeigersinn.'
    );
    return;
  }

  if (nextStep === 'hexe' && state.pendingHexePlayerId) {
    state.phase = 'hexe_swap';
    state.activePlayerId = state.pendingHexePlayerId;
    pushLog(
      state,
      `🧹 Hexe! ${nameOf(state.pendingHexePlayerId)} tauscht 1 Handkarte mit einer Karte aus dem Stich.`
    );
    return;
  }

  state.phase = 'trick_review';
}

function finalizeCompletedTrick(
  state: WizardDigitalState,
  playerIds: string[],
  nameOf: (pid: string) => string
): void {
  const evalRes = evaluateWizardTrick(
    state.currentTrick,
    state.trumpSuit,
    state.ledSuit
  );

  if (evalRes.bombeNullified) {
    state.bombePlayedInRound = true;
    pushLog(
      state,
      `💣 Bombe! Niemand gewinnt den Stich – ${nameOf(evalRes.nextLeadId)} spielt als Nächstes aus.`
    );
  } else if (evalRes.winnerId) {
    state.tricksWon[evalRes.winnerId] =
      (state.tricksWon[evalRes.winnerId] ?? 0) + 1;
    pushLog(
      state,
      `✨ ${nameOf(evalRes.winnerId)} gewinnt Stich ${state.currentTrickNumber}!`
    );
  }

  state.completedTrick = {
    cards: state.currentTrick.map((p) => ({ ...p })),
    winnerId: evalRes.winnerId,
    nextLeadId: evalRes.nextLeadId,
    bombeNullified: evalRes.bombeNullified,
  };

  const isLastTrick = state.currentTrickNumber >= state.tricksInRound;
  const queue: ('wolke' | 'jongleur' | 'hexe')[] = [];

  // 1. Wolke: winner adjusts bid ±1 (NOT if Bombe nullified the trick!)
  if (evalRes.hasWolke && !evalRes.bombeNullified && evalRes.winnerId) {
    state.pendingWolkePlayerId = evalRes.winnerId;
    queue.push('wolke');
  } else {
    state.pendingWolkePlayerId = null;
  }

  // 2. Jongleur: pass 1 card clockwise (even if Bombe is in trick! NOT on last trick!)
  if (
    evalRes.hasJongleur &&
    !isLastTrick &&
    playerIds.every((pid) => (state.hands[pid]?.length ?? 0) >= 1)
  ) {
    queue.push('jongleur');
  }

  // 3. Hexe: swap 1 hand card with 1 non-Hexe trick card (runs AFTER other effects! Only if hand not empty!)
  if (
    evalRes.hexePlayerId &&
    !isLastTrick &&
    (state.hands[evalRes.hexePlayerId]?.length ?? 0) >= 1
  ) {
    state.pendingHexePlayerId = evalRes.hexePlayerId;
    queue.push('hexe');
  } else {
    state.pendingHexePlayerId = null;
  }

  state.pendingPostTrick = queue;
  advancePostTrickQueue(state, nameOf);
}

/**
 * Plays a single card into the active trick for `playerId`.
 */
export function playWizardCard(
  prevState: WizardDigitalState,
  playerId: string,
  cardId: string,
  playerIds: string[],
  nameOf: (pid: string) => string,
  options?: {
    declaredRole?: 'wizard' | 'jester';
    declaredSuit?: WizardCardSuit;
  }
): WizardDigitalState {
  if (prevState.phase !== 'playing' || prevState.activePlayerId !== playerId) {
    return prevState;
  }
  const hand = prevState.hands[playerId] ?? [];
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx < 0) return prevState;

  const legalIds = getLegalWizardPlayableIds(
    hand,
    prevState.ledSuit,
    prevState.trickOpenFree
  );
  if (!legalIds.includes(cardId)) return prevState;

  const state = cloneState(prevState);
  const myHand = state.hands[playerId] ?? [];
  const [playedCard] = myHand.splice(cardIdx, 1);

  const playEntry: WizardTrickCardPlay = {
    playerId,
    card: playedCard,
    ...(options?.declaredRole ? { declaredRole: options.declaredRole } : {}),
    ...(options?.declaredSuit ? { declaredSuit: options.declaredSuit } : {}),
  };

  let needsMidTrickTrumpChoice = false;

  // Vampir special rule: copies the flipped trumpCard!
  if (playedCard.kind === 'special' && playedCard.specialId === 'vampir') {
    if (
      state.trumpCard?.kind === 'special' &&
      state.trumpCard.specialId === 'werwolf' &&
      state.drawPile.length > 0
    ) {
      // Vampir copies Werwolf -> flip a NEW trump card immediately!
      const newTrump = state.drawPile.shift() ?? null;
      state.trumpCard = newTrump;
      playEntry.vampirCopiedCard = newTrump;
      const cls = classifyFlippedTrumpCard(newTrump);
      if (cls.mode === 'suit') {
        state.trumpSuit = cls.suit;
        for (const pid of playerIds) {
          state.hands[pid] = sortWizardHand(state.hands[pid] ?? [], cls.suit);
        }
        pushLog(
          state,
          `🧛 Vampir kopiert Werwolf! Neue Trumpfkarte: ${
            newTrump ? formatWizardCardShort(newTrump) : 'Ohne'
          }.`
        );
      } else if (cls.mode === 'none') {
        state.trumpSuit = 'none';
        pushLog(state, '🧛 Vampir kopiert Werwolf – ab jetzt Kein Trumpf!');
      } else {
        needsMidTrickTrumpChoice = true;
        state.trumpChooserId = playerId;
        pushLog(
          state,
          `🧛 Vampir deckt ${
            newTrump ? formatWizardCardShort(newTrump) : 'Sonderkarte'
          } auf – ${nameOf(playerId)} bestimmt neuen Trumpf!`
        );
      }
    } else {
      playEntry.vampirCopiedCard = state.trumpCard
        ? { ...state.trumpCard }
        : null;
      pushLog(
        state,
        `🧛 ${nameOf(playerId)} spielt Vampir (kopiert ${
          state.trumpCard ? formatWizardCardShort(state.trumpCard) : 'Kein Trumpf'
        }).`
      );
    }
  } else {
    let extra = '';
    if (options?.declaredRole) {
      extra = ` als ${options.declaredRole === 'wizard' ? 'Wizard' : 'Narr'}`;
    } else if (options?.declaredSuit) {
      extra = ` (${WIZARD_SUIT_LABELS[options.declaredSuit]})`;
    }
    pushLog(
      state,
      `${nameOf(playerId)} spielt ${formatWizardCardShort(playedCard)}${extra}.`
    );
  }

  // Update ledSuit / trickOpenFree if not yet determined
  const resolved = resolveTrickPlay(playEntry, state.currentTrick.length);
  if (!state.trickOpenFree && state.ledSuit === null) {
    if (resolved.effectiveType === 'wizard' || resolved.effectiveType === 'drache') {
      state.trickOpenFree = true;
    } else if (resolved.effectiveType === 'number' && resolved.suit) {
      state.ledSuit = resolved.suit;
    }
  }

  state.currentTrick.push(playEntry);

  if (needsMidTrickTrumpChoice) {
    state.phase = 'choose_trump';
    return state;
  }

  if (state.currentTrick.length >= playerIds.length) {
    finalizeCompletedTrick(state, playerIds, nameOf);
  } else {
    state.activePlayerId = getNextClockwisePlayer(playerIds, playerId);
  }

  return state;
}

/**
 * Post-trick Anniversary Wolke: trick winner adjusts their bid by +1 or -1.
 */
export function resolveWizardWolkeAdjust(
  prevState: WizardDigitalState,
  playerId: string,
  delta: -1 | 1,
  nameOf: (pid: string) => string
): WizardDigitalState {
  if (
    prevState.phase !== 'wolke_adjust' ||
    prevState.pendingWolkePlayerId !== playerId
  ) {
    return prevState;
  }
  const state = cloneState(prevState);
  const baseBid = state.bids[playerId] ?? 0;
  const curDelta = state.wolkeDeltas[playerId] ?? 0;
  // Prevent going below 0
  if (delta === -1 && baseBid + curDelta <= 0) return prevState;

  // Store cumulative wolke adjustment clamped to -1 | 0 | 1 for scorepad compatibility
  const combined = Math.max(-1, Math.min(1, curDelta + delta)) as -1 | 0 | 1;
  state.wolkeDeltas[playerId] = combined;
  state.pendingWolkePlayerId = null;
  pushLog(
    state,
    `☁️ ${nameOf(playerId)} passt Tipp per Wolke um ${
      delta > 0 ? '+1' : '−1'
    } an.`
  );
  advancePostTrickQueue(state, nameOf);
  return state;
}

/**
 * Post-trick Anniversary Jongleur: every player chooses 1 hand card; once all chose, pass clockwise!
 */
export function submitWizardJongleurPick(
  prevState: WizardDigitalState,
  playerId: string,
  cardId: string,
  playerIds: string[],
  nameOf: (pid: string) => string
): WizardDigitalState {
  if (prevState.phase !== 'jongleur_pass') return prevState;
  const hand = prevState.hands[playerId] ?? [];
  if (!hand.some((c) => c.id === cardId)) return prevState;

  const state = cloneState(prevState);
  state.jongleurPicks[playerId] = cardId;

  const allPicked = playerIds.every((pid) => Boolean(state.jongleurPicks[pid]));
  if (!allPicked) {
    const nextMissing = state.biddingOrder.find(
      (pid) => !state.jongleurPicks[pid]
    );
    if (nextMissing) state.activePlayerId = nextMissing;
    return state;
  }

  // Execute simultaneous clockwise pass!
  const outgoing: Record<string, WizardCardSpec> = {};
  for (const pid of playerIds) {
    const chosenId = state.jongleurPicks[pid];
    const h = state.hands[pid] ?? [];
    const idx = h.findIndex((c) => c.id === chosenId);
    if (idx >= 0) {
      const [removed] = h.splice(idx, 1);
      outgoing[pid] = removed;
    }
  }

  const ring = getClockwiseOrderFrom(playerIds, playerIds[0] ?? '');
  for (let i = 0; i < ring.length; i++) {
    const fromPid = ring[i];
    const toPid = ring[(i + 1) % ring.length];
    const card = outgoing[fromPid];
    if (card) {
      state.hands[toPid] = sortWizardHand(
        [...(state.hands[toPid] ?? []), card],
        state.trumpSuit
      );
    }
  }

  state.jongleurPicks = {};
  pushLog(state, '🤹 Jongleur abgeschlossen – alle haben 1 Karte im Uhrzeigersinn erhalten!');
  advancePostTrickQueue(state, nameOf);
  return state;
}

/**
 * Post-trick Anniversary Hexe: Hexe player swaps 1 hand card with 1 non-Hexe card from the trick!
 */
export function resolveWizardHexeSwap(
  prevState: WizardDigitalState,
  playerId: string,
  handCardId: string,
  trickCardId: string,
  nameOf: (pid: string) => string
): WizardDigitalState {
  if (
    prevState.phase !== 'hexe_swap' ||
    prevState.pendingHexePlayerId !== playerId ||
    !prevState.completedTrick
  ) {
    return prevState;
  }

  const state = cloneState(prevState);
  const hand = state.hands[playerId] ?? [];
  const hIdx = hand.findIndex((c) => c.id === handCardId);
  const tIdx = state.completedTrick!.cards.findIndex(
    (p) =>
      p.card.id === trickCardId &&
      !(p.card.kind === 'special' && p.card.specialId === 'hexe')
  );
  if (hIdx < 0 || tIdx < 0) return prevState;

  const [givenCard] = hand.splice(hIdx, 1);
  const takenCard = state.completedTrick!.cards[tIdx].card;
  state.completedTrick!.cards[tIdx] = {
    ...state.completedTrick!.cards[tIdx],
    card: givenCard,
  };
  hand.push(takenCard);
  state.hands[playerId] = sortWizardHand(hand, state.trumpSuit);
  state.pendingHexePlayerId = null;

  pushLog(
    state,
    `🧹 ${nameOf(playerId)} tauscht per Hexe 1 Handkarte gegen ${formatWizardCardShort(takenCard)}!`
  );
  advancePostTrickQueue(state, nameOf);
  return state;
}

/**
 * Advances from 'trick_review' to either the next trick OR 'round_summary' after the final trick!
 */
export function advanceAfterTrickReview(
  prevState: WizardDigitalState,
  nameOf: (pid: string) => string
): WizardDigitalState {
  if (prevState.phase !== 'trick_review' || !prevState.completedTrick) {
    return prevState;
  }

  const state = cloneState(prevState);
  const nextLead = state.completedTrick!.nextLeadId;

  if (state.currentTrickNumber >= state.tricksInRound) {
    state.currentTrick = [];
    state.completedTrick = null;
    state.phase = 'round_summary';
    pushLog(state, `Runde ${state.roundNumber} abgeschlossen – Erfahrungspunkte verteilt!`);
    return state;
  }

  state.currentTrickNumber += 1;
  state.trickLeadPlayerId = nextLead;
  state.activePlayerId = nextLead;
  state.ledSuit = null;
  state.trickOpenFree = false;
  state.currentTrick = [];
  state.completedTrick = null;
  state.phase = 'playing';
  pushLog(
    state,
    `Stich ${state.currentTrickNumber}/${state.tricksInRound} – ${nameOf(nextLead)} spielt an.`
  );
  return state;
}

/**
 * Converts a finished digital Wizard round into standard `WizardRoundData`
 * so Wahrheitsblock, Stats, Hall of Fame & ScoreLineChart work seamlessly!
 */
export function scoreDigitalWizardRound(
  state: WizardDigitalState,
  playerIds: string[]
): { scores: Record<string, number>; data: WizardRoundData } {
  return buildWizardRoundResult({
    playerIds,
    roundNumber: state.roundNumber,
    tricksInRound: state.tricksInRound,
    dealerId: state.dealerId,
    trumpSuit: state.trumpSuit,
    bombePlayed: state.bombePlayedInRound,
    bids: state.bids,
    wolkeDeltas: state.wolkeDeltas,
    tricks: state.tricksWon,
  });
}
