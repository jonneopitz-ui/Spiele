import type { Flip7CardSpec, Flip7CardVariant } from '../../core/cardEngine';
import { createId } from '../../core/db';
import {
  calculateFullRound,
  isFlipmas,
  isVengeanceHard,
} from './scoring';
import type {
  Flip7Choice,
  Flip7Config,
  Flip7DigitalSeat,
  Flip7DigitalState,
  Flip7PendingAction,
  Flip7PlayerRoundInput,
  Flip7RoundData,
} from './types';

function shuffleCards<T>(cards: T[]): T[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getFlip7CardVariant(config: Flip7Config): Flip7CardVariant {
  if (config.edition === 'vengeance') return 'vengeance';
  return config.variant === 'flipmas' ? 'flipmas' : 'classic';
}

/**
 * Builds the exact official deck for Classic (94), 12 Days of Flipmas (94) or Echt fies (96).
 */
export function buildFlip7Deck(config: Flip7Config): Flip7CardSpec[] {
  const variant = getFlip7CardVariant(config);
  const deck: Flip7CardSpec[] = [];
  let seq = 0;
  const nextId = (prefix: string) => `${variant}_${prefix}_${++seq}`;

  // 1. Number cards: 1x0, 1x1, 2x2, ..., 12x12 (79 cards) + 2x13 in Vengeance
  deck.push({
    deck: 'flip7',
    id: nextId('n0'),
    variant,
    kind: 'number',
    value: 0,
  });

  for (let num = 1; num <= 12; num++) {
    for (let copy = 0; copy < num; copy++) {
      deck.push({
        deck: 'flip7',
        id: nextId(`n${num}`),
        variant,
        kind: 'number',
        value: num,
      });
    }
  }

  if (variant === 'vengeance') {
    for (let copy = 0; copy < 2; copy++) {
      deck.push({
        deck: 'flip7',
        id: nextId('n13'),
        variant,
        kind: 'number',
        value: 13,
      });
    }
  }

  // 2. 6 Modifier / Bonus cards
  if (variant === 'vengeance') {
    deck.push({
      deck: 'flip7',
      id: nextId('div2'),
      variant,
      kind: 'modifier',
      multiplier: 'div2',
    });
    for (const mod of [-2, -4, -6, -8, -10]) {
      deck.push({
        deck: 'flip7',
        id: nextId(`m${mod}`),
        variant,
        kind: 'modifier',
        value: mod,
      });
    }
  } else {
    deck.push({
      deck: 'flip7',
      id: nextId('x2'),
      variant,
      kind: 'modifier',
      multiplier: 'x2',
    });
    for (const mod of [2, 4, 6, 8, 10]) {
      deck.push({
        deck: 'flip7',
        id: nextId(`m${mod}`),
        variant,
        kind: 'modifier',
        value: mod,
      });
    }
  }

  // 3. 9 Action cards (3 of each)
  const actions =
    variant === 'flipmas'
      ? (['geschenkpapier', 'verschenke3', 'geschenkkarte'] as const)
      : (['freeze', 'flip3', 'second_chance'] as const);

  for (const act of actions) {
    for (let copy = 0; copy < 3; copy++) {
      deck.push({
        deck: 'flip7',
        id: nextId(act),
        variant,
        kind: 'action',
        action: act,
      });
    }
  }

  return shuffleCards(deck);
}

function createEmptySeat(playerId: string): Flip7DigitalSeat {
  return {
    playerId,
    status: 'active',
    numberCards: [],
    modifierCards: [],
    keptActionCards: [],
    hasSecondChance: false,
    hasGiftCard: false,
    pendingGiftWraps: 0,
  };
}

function cloneState(state: Flip7DigitalState): Flip7DigitalState {
  const seats: Record<string, Flip7DigitalSeat> = {};
  for (const [pid, s] of Object.entries(state.seats)) {
    seats[pid] = {
      ...s,
      numberCards: s.numberCards.map((c) => ({ ...c })),
      modifierCards: s.modifierCards.map((c) => ({ ...c })),
      keptActionCards: s.keptActionCards.map((c) => ({ ...c })),
    };
  }
  return {
    ...state,
    initialDealQueue: [...state.initialDealQueue],
    drawPile: [...state.drawPile],
    discardPile: [...state.discardPile],
    seats,
    pendingActions: state.pendingActions.map((a) => ({ ...a })),
    flip7Decisions: { ...state.flip7Decisions },
    eventLog: [...state.eventLog],
  };
}

function pushLog(state: Flip7DigitalState, msg: string): void {
  state.eventLog = [msg, ...state.eventLog].slice(0, 14);
}

export function getActivePlayerIds(
  state: Flip7DigitalState,
  playerIds: string[]
): string[] {
  return playerIds.filter((pid) => state.seats[pid]?.status === 'active');
}

function drawOneFromPile(
  state: Flip7DigitalState,
  config: Flip7Config
): Flip7CardSpec | null {
  if (state.drawPile.length === 0) {
    if (state.discardPile.length > 0) {
      // Official rule: reshuffle only the discarded cards; cards in front of players stay!
      const cleaned = state.discardPile.map((c) => ({
        ...c,
        wrapped: undefined,
      }));
      state.drawPile = shuffleCards(cleaned);
      state.discardPile = [];
      pushLog(state, 'Ablagestapel neu gemischt!');
    } else {
      // Safety fallback if huge player count exhausts 1 deck mid-round
      state.drawPile = buildFlip7Deck(config);
      pushLog(state, 'Zweiter Kartenstapel eingemischt!');
    }
  }
  return state.drawPile.shift() ?? null;
}

function formatCardShort(card: Flip7CardSpec): string {
  if (card.kind === 'number') return String(card.value ?? 0);
  if (card.kind === 'modifier') {
    if (card.multiplier === 'x2') return '×2';
    if (card.multiplier === 'div2') return '÷2';
    const v = card.value ?? 0;
    return v > 0 ? `+${v}` : String(v);
  }
  switch (card.action) {
    case 'freeze':
      return 'Freeze';
    case 'flip3':
      return 'Flip 3';
    case 'second_chance':
      return '2. Chance';
    case 'geschenkpapier':
      return 'Geschenkpapier';
    case 'verschenke3':
      return 'Verschenke 3';
    case 'geschenkkarte':
      return 'Geschenkkarte (+10)';
    default:
      return 'Aktion';
  }
}

/**
 * Checks whether the round has ended (someone achieved Flip 7 OR no active players remain).
 */
function checkRoundEnd(
  state: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config
): boolean {
  const flip7Seat = playerIds
    .map((pid) => state.seats[pid])
    .find((s) => s?.status === 'flip7');

  if (flip7Seat) {
    // Flip 7 ends the round immediately — clear any queued drawing/action chains
    state.initialDealQueue = [];
    const hard = isVengeanceHard(config);
    if (
      hard &&
      !state.flip7Decisions[flip7Seat.playerId] &&
      playerIds.length > 1
    ) {
      state.pendingActions = [
        {
          id: createId(),
          kind: 'vengeance_flip7_choice',
          actorId: flip7Seat.playerId,
        },
      ];
      return false;
    }
    state.pendingActions = [];
    state.phase = 'round_summary';
    return true;
  }

  const active = getActivePlayerIds(state, playerIds);
  if (active.length === 0) {
    state.initialDealQueue = [];
    state.pendingActions = [];
    state.phase = 'round_summary';
    return true;
  }

  return false;
}

/**
 * Advances turn pointer clockwise to the next still-active player.
 */
function advanceToNextActiveTurn(
  state: Flip7DigitalState,
  playerIds: string[],
  fromIdx: number
): void {
  const n = playerIds.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIdx + step) % n;
    if (state.seats[playerIds[idx]]?.status === 'active') {
      state.currentTurnIdx = idx;
      return;
    }
  }
}

/**
 * Resumes initial dealing pass once any interrupting action card has been resolved.
 */
function continueInitialDeal(
  state: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string
): void {
  while (
    state.phase === 'playing' &&
    state.pendingActions.length === 0 &&
    state.initialDealQueue.length > 0
  ) {
    const pid = state.initialDealQueue.shift()!;
    const seat = state.seats[pid];
    if (!seat || seat.status !== 'active') continue;
    dealCardToPlayer(state, pid, playerIds, config, nameOf, 'initial');
    if (checkRoundEnd(state, playerIds, config)) return;
  }

  // Once opening deal finishes with no pending actions, make sure currentTurnIdx points to an active player
  if (
    state.phase === 'playing' &&
    state.pendingActions.length === 0 &&
    state.initialDealQueue.length === 0
  ) {
    if (state.seats[playerIds[state.currentTurnIdx]]?.status !== 'active') {
      advanceToNextActiveTurn(state, playerIds, state.currentTurnIdx);
    }
  }
}

/**
 * Applies a single drawn card to `targetId` (handling duplicates, 2. Chance, Lucky 13,
 * Flipmas Geschenkpapier, Flipmas Null-Tausch, Flip 7 check, and queueing action choices).
 */
function dealCardToPlayer(
  state: Flip7DigitalState,
  targetId: string,
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string,
  context: 'initial' | 'turn' | 'flip3' | 'verschenke3'
): { outcome: 'ok' | 'busted' | 'flip7' | 'action' } {
  const seat = state.seats[targetId];
  if (!seat || seat.status !== 'active') return { outcome: 'ok' };

  const card = drawOneFromPile(state, config);
  if (!card) return { outcome: 'ok' };

  state.lastDrawnCard = card;
  state.lastDrawnByPlayerId = targetId;

  const flipmas = isFlipmas(config);
  const vengeance = config.edition === 'vengeance';

  // ---- A. NUMBER CARD ----
  if (card.kind === 'number') {
    const val = card.value ?? 0;

    // Auto-wrap if player had banked Geschenkpapier (had no number cards when they drew it)
    const autoWrap = flipmas && seat.pendingGiftWraps > 0;
    if (autoWrap) {
      seat.pendingGiftWraps -= 1;
      card.wrapped = true;
    }

    // Duplicate check
    let isDuplicate = false;
    if (vengeance && val === 13) {
      // Lucky 13 allows two 13s!
      const count13 = seat.numberCards.filter((c) => c.value === 13).length;
      isDuplicate = count13 >= 2;
    } else if (flipmas) {
      // In Flipmas, a wrapped number allows receiving another copy of the same number!
      // Only an already UNWRAPPED copy of `val` causes a bust!
      isDuplicate =
        !card.wrapped &&
        seat.numberCards.some((c) => c.value === val && !c.wrapped);
    } else {
      isDuplicate = seat.numberCards.some((c) => c.value === val);
    }

    if (isDuplicate) {
      // Check 2. Chance shield (Classic & Vengeance)
      if (seat.hasSecondChance) {
        seat.hasSecondChance = false;
        const scIdx = seat.keptActionCards.findIndex(
          (c) => c.action === 'second_chance'
        );
        if (scIdx >= 0) {
          const [scCard] = seat.keptActionCards.splice(scIdx, 1);
          state.discardPile.push(scCard);
        }
        state.discardPile.push(card);
        pushLog(
          state,
          `♥ ${nameOf(targetId)} zieht doppelte ${val} – durch 2. Chance gerettet!`
        );
        return { outcome: 'ok' };
      }

      // BUST!
      seat.status = 'busted';
      state.discardPile.push(card);
      pushLog(state, `💥 ${nameOf(targetId)} zieht doppelte ${val} und verzockt sich!`);
      return { outcome: 'busted' };
    }

    // Safe number card -> add to player's row
    seat.numberCards.push(card);
    seat.numberCards.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
    pushLog(
      state,
      `${nameOf(targetId)} zieht ${val}${card.wrapped ? ' (🎁 verpackt)' : ''}.`
    );

    // Check Flip 7 (7 number cards in row!)
    if (seat.numberCards.length >= 7) {
      seat.status = 'flip7';
      pushLog(state, `✨ FLIP 7! ${nameOf(targetId)} schafft 7 Zahlenkarten!`);
      return { outcome: 'flip7' };
    }

    // Flipmas special rule: Null (0) allows immediate swap with any unwrapped number card of another active player!
    if (flipmas && val === 0) {
      const hasSwapTarget = playerIds.some(
        (otherId) =>
          otherId !== targetId &&
          state.seats[otherId]?.status === 'active' &&
          state.seats[otherId].numberCards.some((c) => !c.wrapped)
      );
      if (hasSwapTarget) {
        const action: Flip7PendingAction = {
          id: createId(),
          kind: 'null_swap',
          actorId: targetId,
          zeroCardId: card.id,
        };
        // Interrupt immediately (even inside Verschenke 3 per PDF p. 10!)
        state.pendingActions.unshift(action);
        return { outcome: 'action' };
      }
    }

    return { outcome: 'ok' };
  }

  // ---- B. MODIFIER / BONUS CARD ----
  if (card.kind === 'modifier') {
    seat.modifierCards.push(card);
    pushLog(state, `${nameOf(targetId)} erhält ${formatCardShort(card)}.`);
    return { outcome: 'ok' };
  }

  // ---- C. ACTION CARD ----
  pushLog(state, `⚡ ${nameOf(targetId)} deckt ${formatCardShort(card)} auf!`);

  if (card.action === 'second_chance') {
    if (!seat.hasSecondChance) {
      seat.hasSecondChance = true;
      seat.keptActionCards.push(card);
      pushLog(state, `♥ ${nameOf(targetId)} behält 2. Chance als Schutz.`);
      return { outcome: 'ok' };
    }
    const eligible = getActivePlayerIds(state, playerIds).filter(
      (pid) => pid !== targetId && !state.seats[pid]?.hasSecondChance
    );
    if (eligible.length === 0) {
      state.discardPile.push(card);
      pushLog(state, `2. Chance abgelegt (alle bereits geschützt).`);
      return { outcome: 'ok' };
    }
    state.pendingActions.unshift({
      id: createId(),
      kind: 'second_chance_gift',
      actorId: targetId,
      sourceCard: card,
    });
    return { outcome: 'action' };
  }

  if (card.action === 'freeze') {
    const active = getActivePlayerIds(state, playerIds);
    if (active.length <= 1) {
      seat.status = 'stayed';
      state.discardPile.push(card);
      pushLog(state, `❄ ${nameOf(targetId)} friert sich selbst ein (ausgestiegen).`);
      return { outcome: 'ok' };
    }
    state.pendingActions.unshift({
      id: createId(),
      kind: 'freeze',
      actorId: targetId,
      sourceCard: card,
    });
    return { outcome: 'action' };
  }

  if (card.action === 'flip3') {
    const act: Flip7PendingAction = {
      id: createId(),
      kind: 'flip3_pick_target',
      actorId: targetId,
      sourceCard: card,
    };
    if (context === 'flip3') {
      state.pendingActions.push(act);
    } else {
      state.pendingActions.unshift(act);
    }
    return { outcome: 'action' };
  }

  if (card.action === 'geschenkpapier') {
    const unwrapped = seat.numberCards.filter((c) => !c.wrapped);
    if (unwrapped.length === 0) {
      seat.pendingGiftWraps += 1;
      seat.keptActionCards.push(card);
      pushLog(
        state,
        `🎁 ${nameOf(targetId)} legt Geschenkpapier bereit (verpackt nächste Zahl).`
      );
      return { outcome: 'ok' };
    }
    if (unwrapped.length === 1) {
      unwrapped[0].wrapped = true;
      seat.keptActionCards.push(card);
      pushLog(
        state,
        `🎁 ${nameOf(targetId)} verpackt die ${unwrapped[0].value} in Geschenkpapier!`
      );
      return { outcome: 'ok' };
    }
    state.pendingActions.unshift({
      id: createId(),
      kind: 'geschenkpapier_pick_card',
      actorId: targetId,
      sourceCard: card,
    });
    return { outcome: 'action' };
  }

  if (card.action === 'geschenkkarte') {
    const active = getActivePlayerIds(state, playerIds);
    if (active.length <= 1) {
      seat.status = 'stayed';
      seat.hasGiftCard = true;
      seat.keptActionCards.push(card);
      pushLog(
        state,
        `🎁 ${nameOf(targetId)} nutzt Geschenkkarte für sich (+10 & ausgestiegen).`
      );
      return { outcome: 'ok' };
    }
    state.pendingActions.unshift({
      id: createId(),
      kind: 'geschenkkarte_pick_target',
      actorId: targetId,
      sourceCard: card,
    });
    return { outcome: 'action' };
  }

  if (card.action === 'verschenke3') {
    const act: Flip7PendingAction = {
      id: createId(),
      kind: 'verschenke3_pick_target',
      actorId: targetId,
      remaining: 3,
      sourceCard: card,
    };
    // Per PDF p. 10: if another Verschenke 3 is drawn during Verschenke 3, finish first one then run next!
    if (context === 'verschenke3') {
      state.pendingActions.push(act);
    } else {
      state.pendingActions.unshift(act);
    }
    return { outcome: 'action' };
  }

  state.discardPile.push(card);
  return { outcome: 'ok' };
}

/**
 * Starts a brand-new digital Flip 7 match (Round 1 opening deal).
 */
export function createInitialFlip7DigitalState(
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string
): Flip7DigitalState {
  const deck = buildFlip7Deck(config);
  const seats: Record<string, Flip7DigitalSeat> = {};
  for (const pid of playerIds) {
    seats[pid] = createEmptySeat(pid);
  }

  const state: Flip7DigitalState = {
    roundNumber: 1,
    dealerIdx: 0,
    phase: 'playing',
    initialDealQueue: [...playerIds],
    currentTurnIdx: 0,
    drawPile: deck,
    discardPile: [],
    seats,
    pendingActions: [],
    flip7Decisions: {},
    lastDrawnCard: null,
    lastDrawnByPlayerId: null,
    eventLog: [`Runde 1 gestartet – ${nameOf(playerIds[0])} teilt aus.`],
    lastCommittedRoundNumber: 0,
  };

  continueInitialDeal(state, playerIds, config, nameOf);
  return state;
}

/**
 * Starts the next digital round: moves all cards from seats into discardPile (NOT reshuffled!),
 * rotates dealer clockwise, and deals opening cards.
 */
export function startNextFlip7DigitalRound(
  prevState: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string
): Flip7DigitalState {
  const state = cloneState(prevState);

  // Move all cards used on the table to discard pile
  for (const pid of playerIds) {
    const s = state.seats[pid];
    if (!s) continue;
    for (const c of [...s.numberCards, ...s.modifierCards, ...s.keptActionCards]) {
      state.discardPile.push({ ...c, wrapped: undefined });
    }
    state.seats[pid] = createEmptySeat(pid);
  }

  const nextDealerIdx = (state.dealerIdx + 1) % Math.max(1, playerIds.length);
  const dealOrder = [
    ...playerIds.slice(nextDealerIdx),
    ...playerIds.slice(0, nextDealerIdx),
  ];

  state.roundNumber += 1;
  state.dealerIdx = nextDealerIdx;
  state.currentTurnIdx = nextDealerIdx;
  state.phase = 'playing';
  state.initialDealQueue = dealOrder;
  state.pendingActions = [];
  state.flip7Decisions = {};
  state.lastDrawnCard = null;
  state.lastDrawnByPlayerId = null;
  pushLog(
    state,
    `Runde ${state.roundNumber} – ${nameOf(playerIds[nextDealerIdx])} gibt die Karten.`
  );

  continueInitialDeal(state, playerIds, config, nameOf);
  return state;
}

/**
 * Current player chooses NOCH EINE (Hit).
 */
export function applyDigitalHit(
  prevState: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string
): Flip7DigitalState {
  if (prevState.phase !== 'playing' || prevState.pendingActions.length > 0) {
    return prevState;
  }
  const state = cloneState(prevState);
  const curPid = playerIds[state.currentTurnIdx];
  if (!curPid || state.seats[curPid]?.status !== 'active') return prevState;

  dealCardToPlayer(state, curPid, playerIds, config, nameOf, 'turn');

  if (checkRoundEnd(state, playerIds, config)) {
    return state;
  }

  // Advance turn if no pending interactive action is waiting
  if (state.pendingActions.length === 0) {
    advanceToNextActiveTurn(state, playerIds, state.currentTurnIdx);
  }
  return state;
}

/**
 * Current player chooses STOPP (Stay).
 */
export function applyDigitalStay(
  prevState: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string
): Flip7DigitalState {
  if (prevState.phase !== 'playing' || prevState.pendingActions.length > 0) {
    return prevState;
  }
  const state = cloneState(prevState);
  const curPid = playerIds[state.currentTurnIdx];
  const seat = curPid ? state.seats[curPid] : undefined;
  if (!seat || seat.status !== 'active') return prevState;

  seat.status = 'stayed';
  pushLog(state, `🛑 ${nameOf(curPid)} steigt aus (Stopp).`);

  if (!checkRoundEnd(state, playerIds, config)) {
    advanceToNextActiveTurn(state, playerIds, state.currentTurnIdx);
  }
  return state;
}

/**
 * Resolves the top pending interactive action (Freeze, Flip 3, 2. Chance Gift,
 * Geschenkpapier wrap choice, Geschenkkarte target, Verschenke 3 gift step,
 * Flipmas Null-Tausch, or Vengeance Hard Flip 7 +15/-15 choice).
 */
export function resolveDigitalPendingAction(
  prevState: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config,
  nameOf: (pid: string) => string,
  payload: {
    targetPlayerId?: string;
    cardId?: string;
    skip?: boolean;
    flip7Choice?: Flip7Choice;
  }
): Flip7DigitalState {
  if (prevState.pendingActions.length === 0) return prevState;
  const state = cloneState(prevState);
  const action = state.pendingActions.shift()!;

  const finishActionCycle = () => {
    if (checkRoundEnd(state, playerIds, config)) return;
    if (state.pendingActions.length > 0) return;

    if (state.initialDealQueue.length > 0) {
      continueInitialDeal(state, playerIds, config, nameOf);
    } else {
      advanceToNextActiveTurn(state, playerIds, state.currentTurnIdx);
    }
  };

  switch (action.kind) {
    case 'freeze': {
      const targetId = payload.targetPlayerId ?? action.actorId;
      const target = state.seats[targetId];
      if (target && target.status === 'active') {
        target.status = 'stayed';
        state.discardPile.push(action.sourceCard);
        pushLog(
          state,
          `❄ ${nameOf(action.actorId)} friert ${nameOf(targetId)} ein!`
        );
      }
      finishActionCycle();
      return state;
    }

    case 'second_chance_gift': {
      const targetId = payload.targetPlayerId;
      const target = targetId ? state.seats[targetId] : undefined;
      if (targetId && target && target.status === 'active' && !target.hasSecondChance) {
        target.hasSecondChance = true;
        target.keptActionCards.push(action.sourceCard);
        pushLog(
          state,
          `♥ ${nameOf(action.actorId)} schenkt ${nameOf(targetId)} eine 2. Chance!`
        );
      } else {
        state.discardPile.push(action.sourceCard);
      }
      finishActionCycle();
      return state;
    }

    case 'flip3_pick_target': {
      const targetId = payload.targetPlayerId ?? action.actorId;
      state.discardPile.push(action.sourceCard);
      pushLog(
        state,
        `⚡ ${nameOf(action.actorId)} spielt Flip 3 auf ${nameOf(targetId)}!`
      );
      for (let i = 0; i < 3; i++) {
        const tSeat = state.seats[targetId];
        if (!tSeat || tSeat.status !== 'active') break;
        const res = dealCardToPlayer(
          state,
          targetId,
          playerIds,
          config,
          nameOf,
          'flip3'
        );
        if (res.outcome === 'busted' || res.outcome === 'flip7') break;
      }
      finishActionCycle();
      return state;
    }

    case 'geschenkpapier_pick_card': {
      const seat = state.seats[action.actorId];
      const targetCard = seat?.numberCards.find(
        (c) => c.id === payload.cardId && !c.wrapped
      );
      if (seat && targetCard) {
        targetCard.wrapped = true;
        seat.keptActionCards.push(action.sourceCard);
        pushLog(
          state,
          `🎁 ${nameOf(action.actorId)} verpackt die ${targetCard.value}!`
        );
      } else {
        state.discardPile.push(action.sourceCard);
      }
      finishActionCycle();
      return state;
    }

    case 'geschenkkarte_pick_target': {
      const targetId = payload.targetPlayerId ?? action.actorId;
      const target = state.seats[targetId];
      if (target && target.status === 'active') {
        target.status = 'stayed';
        target.hasGiftCard = true;
        target.keptActionCards.push(action.sourceCard);
        pushLog(
          state,
          `🎁 ${nameOf(action.actorId)} schenkt ${nameOf(targetId)} die Geschenkkarte (+10 & Stopp)!`
        );
      } else {
        state.discardPile.push(action.sourceCard);
      }
      finishActionCycle();
      return state;
    }

    case 'verschenke3_pick_target': {
      const targetId = payload.targetPlayerId;
      const target = targetId ? state.seats[targetId] : undefined;
      if (!targetId || !target || target.status !== 'active') {
        state.discardPile.push(action.sourceCard);
        finishActionCycle();
        return state;
      }

      const nextRem = action.remaining - 1;
      const res = dealCardToPlayer(
        state,
        targetId,
        playerIds,
        config,
        nameOf,
        'verschenke3'
      );

      // Per PDF p. 10:
      // - If actor gifted to self and busted -> stop gifting remaining cards
      // - If Flip 7 occurred -> stop immediately
      const actorSelfBusted =
        targetId === action.actorId && res.outcome === 'busted';
      const anyFlip7 = res.outcome === 'flip7';
      const stillActiveExist = getActivePlayerIds(state, playerIds).length > 0;

      if (nextRem > 0 && !actorSelfBusted && !anyFlip7 && stillActiveExist) {
        // Put remaining gifts right AFTER any newly triggered immediate action (like Null/Geschenkkarte/Geschenkpapier)!
        const insertIdx = res.outcome === 'action' ? 1 : 0;
        state.pendingActions.splice(insertIdx, 0, {
          ...action,
          id: createId(),
          remaining: nextRem,
        });
      } else {
        state.discardPile.push(action.sourceCard);
      }

      finishActionCycle();
      return state;
    }

    case 'null_swap': {
      if (payload.skip || !payload.targetPlayerId || !payload.cardId) {
        pushLog(state, `${nameOf(action.actorId)} behält die 0.`);
        finishActionCycle();
        return state;
      }

      const actorSeat = state.seats[action.actorId];
      const targetSeat = state.seats[payload.targetPlayerId];
      const zeroIdx = actorSeat?.numberCards.findIndex(
        (c) => c.id === action.zeroCardId
      );
      const swapIdx = targetSeat?.numberCards.findIndex(
        (c) => c.id === payload.cardId && !c.wrapped
      );

      if (
        actorSeat &&
        targetSeat &&
        zeroIdx !== undefined &&
        zeroIdx >= 0 &&
        swapIdx !== undefined &&
        swapIdx >= 0
      ) {
        const zeroCard = actorSeat.numberCards[zeroIdx];
        const takenCard = targetSeat.numberCards[swapIdx];
        actorSeat.numberCards.splice(zeroIdx, 1, takenCard);
        targetSeat.numberCards.splice(swapIdx, 1, zeroCard);
        actorSeat.numberCards.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
        targetSeat.numberCards.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
        pushLog(
          state,
          `🎁 ${nameOf(action.actorId)} tauscht 0 gegen ${takenCard.value} von ${nameOf(payload.targetPlayerId)}!`
        );
      }

      finishActionCycle();
      return state;
    }

    case 'vengeance_flip7_choice': {
      const choice: Flip7Choice = payload.flip7Choice ?? 'self';
      state.flip7Decisions[action.actorId] = {
        choice,
        targetPlayerId:
          choice === 'attack' ? payload.targetPlayerId : undefined,
      };
      if (choice === 'attack' && payload.targetPlayerId) {
        pushLog(
          state,
          `⚔️ ${nameOf(action.actorId)} nutzt Flip 7 für −15 Angriff auf ${nameOf(payload.targetPlayerId)}!`
        );
      } else {
        pushLog(state, `✨ ${nameOf(action.actorId)} nimmt +15 Flip-7-Bonus!`);
      }
      state.phase = 'round_summary';
      return state;
    }
  }
}

/**
 * Converts the finished digital round table into standard `Flip7RoundData`
 * so the exact same scoring engine, charts & statistics work seamlessly!
 */
export function scoreDigitalFlip7Round(
  state: Flip7DigitalState,
  playerIds: string[],
  config: Flip7Config
): { scores: Record<string, number>; data: Flip7RoundData } {
  const inputs: Record<string, Flip7PlayerRoundInput> = {};

  for (const pid of playerIds) {
    const seat = state.seats[pid] ?? createEmptySeat(pid);
    const hasMult = seat.modifierCards.some(
      (c) => c.multiplier === 'x2' || c.multiplier === 'div2'
    );
    const modNums = seat.modifierCards
      .filter((c) => !c.multiplier && typeof c.value === 'number')
      .map((c) => c.value as number);
    const decision = state.flip7Decisions[pid];

    inputs[pid] = {
      playerId: pid,
      entryMode: 'cards',
      isBust: seat.status === 'busted',
      numberCards: seat.numberCards.map((c) => c.value ?? 0),
      hasMultiplier: hasMult,
      modifierCards: modNums,
      hasGiftCard: seat.hasGiftCard,
      directBasePoints: 0,
      directIsFlip7: seat.status === 'flip7',
      flip7Choice: decision?.choice ?? 'self',
      flip7TargetPlayerId: decision?.targetPlayerId,
    };
  }

  return calculateFullRound(playerIds, inputs, config);
}
