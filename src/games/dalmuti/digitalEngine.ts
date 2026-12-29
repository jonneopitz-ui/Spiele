import { secureShuffle, type DalmutiCardSpec } from '../../core/cardEngine';
import type {
  DalmutiDigitalState,
  DalmutiPendingTaxReturn,
} from './types';

export function sortDalmutiHand(hand: DalmutiCardSpec[]): DalmutiCardSpec[] {
  return [...hand].sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
}

/**
 * Official 80-card Dalmuti deck:
 * 1x1, 2x2, ..., 12x12 (= 78 cards) + 2x13 (Narren) = 80 cards.
 */
export function buildDalmutiDeck(): DalmutiCardSpec[] {
  const deck: DalmutiCardSpec[] = [];
  let seq = 0;

  for (let r = 1; r <= 12; r++) {
    for (let copy = 0; copy < r; copy++) {
      deck.push({
        deck: 'dalmuti',
        id: `dm_${r}_${++seq}`,
        rank: r as DalmutiCardSpec['rank'],
      });
    }
  }
  deck.push({ deck: 'dalmuti', id: `dm_13_${++seq}`, rank: 13 });
  deck.push({ deck: 'dalmuti', id: `dm_13_${++seq}`, rank: 13 });

  return secureShuffle(deck);
}

function cloneState(state: DalmutiDigitalState): DalmutiDigitalState {
  const hands: Record<string, DalmutiCardSpec[]> = {};
  for (const [pid, cards] of Object.entries(state.hands)) {
    hands[pid] = cards.map((c) => ({ ...c }));
  }
  return {
    ...state,
    seatOrder: [...state.seatOrder],
    hands,
    tablePlay: state.tablePlay
      ? {
          ...state.tablePlay,
          cards: state.tablePlay.cards.map((c) => ({ ...c })),
        }
      : null,
    passedIds: [...state.passedIds],
    finishOrder: [...state.finishOrder],
    pendingTaxReturns: state.pendingTaxReturns.map((t) => ({
      ...t,
      receivedRanks: [...t.receivedRanks],
    })),
    eventLog: [...state.eventLog],
  };
}

function pushLog(state: DalmutiDigitalState, msg: string): void {
  state.eventLog = [msg, ...state.eventLog].slice(0, 14);
}

function dealHands(seatOrder: string[]): Record<string, DalmutiCardSpec[]> {
  const deck = buildDalmutiDeck();
  const hands: Record<string, DalmutiCardSpec[]> = {};
  for (const pid of seatOrder) {
    hands[pid] = [];
  }
  deck.forEach((card, idx) => {
    const pid = seatOrder[idx % seatOrder.length];
    hands[pid].push(card);
  });
  for (const pid of seatOrder) {
    hands[pid] = sortDalmutiHand(hands[pid]);
  }
  return hands;
}

function beginTaxPhase(
  state: DalmutiDigitalState,
  nameOf: (pid: string) => string
): void {
  const n = state.seatOrder.length;
  if (n < 3) {
    state.phase = 'playing';
    state.currentTurnIdx = 0;
    return;
  }

  const pendingReturns: DalmutiPendingTaxReturn[] = [];

  // 1. Große:r Diener:in -> Große:r Dalmuti (2 lowest/best cards)
  const gdId = state.seatOrder[0];
  const gDienerId = state.seatOrder[n - 1];
  const gDienerHand = sortDalmutiHand(state.hands[gDienerId] ?? []);
  const gBest = gDienerHand.splice(0, 2);
  state.hands[gDienerId] = gDienerHand;
  state.hands[gdId] = sortDalmutiHand([...(state.hands[gdId] ?? []), ...gBest]);
  pendingReturns.push({
    giverId: gdId,
    receiverId: gDienerId,
    count: gBest.length,
    receivedRanks: gBest.map((c) => c.rank),
  });
  pushLog(
    state,
    `Steuern: ${nameOf(gDienerId)} gibt ${gBest
      .map((c) => (c.rank === 13 ? 'Narr' : String(c.rank)))
      .join(' & ')} an ${nameOf(gdId)}.`
  );

  // 2. Kleine:r Diener:in -> Kleine:r Dalmuti (1 lowest/best card, when N >= 4)
  if (n >= 4) {
    const kdId = state.seatOrder[1];
    const kDienerId = state.seatOrder[n - 2];
    const kDienerHand = sortDalmutiHand(state.hands[kDienerId] ?? []);
    const kBest = kDienerHand.splice(0, 1);
    state.hands[kDienerId] = kDienerHand;
    state.hands[kdId] = sortDalmutiHand([...(state.hands[kdId] ?? []), ...kBest]);
    pendingReturns.push({
      giverId: kdId,
      receiverId: kDienerId,
      count: kBest.length,
      receivedRanks: kBest.map((c) => c.rank),
    });
    pushLog(
      state,
      `Steuern: ${nameOf(kDienerId)} gibt ${kBest
        .map((c) => (c.rank === 13 ? 'Narr' : String(c.rank)))
        .join('')} an ${nameOf(kdId)}.`
    );
  }

  state.pendingTaxReturns = pendingReturns;
  state.phase = pendingReturns.length > 0 ? 'taxes' : 'playing';
  state.currentTurnIdx = 0;
}

/**
 * Initializes Dalmuti in the pre-game 'seating' phase so everyone can arrange seats
 * around the digital table to match their real-world seating before Round 1 starts!
 */
export function createInitialDalmutiDigitalState(
  playerIds: string[],
  _nameOf: (pid: string) => string
): DalmutiDigitalState {
  const seatOrder = [...playerIds];
  const hands: Record<string, DalmutiCardSpec[]> = {};
  for (const pid of seatOrder) {
    hands[pid] = [];
  }
  return {
    roundNumber: 1,
    phase: 'seating',
    seatOrder,
    hands,
    currentTurnIdx: 0,
    tablePlay: null,
    passedIds: [],
    finishOrder: [],
    revolutionCandidateId: null,
    pendingTaxReturns: [],
    eventLog: [
      'Sitzordnung festlegen – Plätze kurz gedrückt halten & ziehen, dann Runde 1 starten.',
    ],
    lastCommittedRoundNumber: 0,
  };
}

/**
 * Deals Round 1 to `orderedPlayerIds` (preserving real-world seating!).
 * Official rule: whoever is dealt the 1 (Große:r Dalmuti) starts Round 1!
 */
export function startDalmutiRound1(
  prevState: DalmutiDigitalState,
  orderedPlayerIds: string[],
  nameOf: (pid: string) => string
): DalmutiDigitalState {
  const seatOrder = [...orderedPlayerIds];
  const hands = dealHands(seatOrder);

  // Find who holds rank 1 (Große:r Dalmuti card) -> they open Round 1!
  const starterIdx = Math.max(
    0,
    seatOrder.findIndex((pid) =>
      (hands[pid] ?? []).some((c) => c.rank === 1)
    )
  );
  const starterId = seatOrder[starterIdx] ?? seatOrder[0] ?? '';

  return {
    ...prevState,
    roundNumber: 1,
    phase: 'playing',
    seatOrder,
    hands,
    currentTurnIdx: starterIdx,
    tablePlay: null,
    passedIds: [],
    finishOrder: [],
    revolutionCandidateId: null,
    pendingTaxReturns: [],
    eventLog: [
      `Runde 1 gestartet (80 Karten verteilt) – ${nameOf(starterId)} hat die 1 und eröffnet!`,
    ],
  };
}

export function startNextDalmutiDigitalRound(
  prevState: DalmutiDigitalState,
  nameOf: (pid: string) => string
): DalmutiDigitalState {
  const nextOrder =
    prevState.finishOrder.length === prevState.seatOrder.length
      ? [...prevState.finishOrder]
      : [...prevState.seatOrder];

  const hands = dealHands(nextOrder);
  const nextRoundNum = prevState.roundNumber + 1;

  const revCandidate =
    nextOrder.find(
      (pid) => (hands[pid] ?? []).filter((c) => c.rank === 13).length >= 2
    ) ?? null;

  const state: DalmutiDigitalState = {
    roundNumber: nextRoundNum,
    phase: 'playing',
    seatOrder: nextOrder,
    hands,
    currentTurnIdx: 0,
    tablePlay: null,
    passedIds: [],
    finishOrder: [],
    revolutionCandidateId: revCandidate,
    pendingTaxReturns: [],
    eventLog: [
      `Runde ${nextRoundNum} – ${nameOf(nextOrder[0])} sitzt auf dem Thron!`,
    ],
    lastCommittedRoundNumber: prevState.lastCommittedRoundNumber,
  };

  if (revCandidate) {
    state.phase = 'revolution';
    pushLog(
      state,
      `⚡ ${nameOf(revCandidate)} hält beide Narren – Revolution möglich!`
    );
  } else {
    beginTaxPhase(state, nameOf);
  }

  return state;
}

export function resolveDalmutiRevolution(
  prevState: DalmutiDigitalState,
  declare: boolean,
  nameOf: (pid: string) => string
): DalmutiDigitalState {
  const candId = prevState.revolutionCandidateId;
  if (prevState.phase !== 'revolution' || !candId) {
    return prevState;
  }
  const state = cloneState(prevState);
  const isGreatPeon =
    state.seatOrder[state.seatOrder.length - 1] === candId;

  state.revolutionCandidateId = null;

  if (declare) {
    if (isGreatPeon) {
      state.seatOrder = [...state.seatOrder].reverse();
      pushLog(
        state,
        `🔥 GROSSE REVOLUTION durch ${nameOf(candId)}! Keine Steuern & die gesamte Rangfolge dreht sich um!`
      );
    } else {
      pushLog(
        state,
        `🔥 REVOLUTION durch ${nameOf(candId)}! In dieser Runde entfallen alle Steuern!`
      );
    }
    state.pendingTaxReturns = [];
    state.phase = 'playing';
    state.currentTurnIdx = 0;
  } else {
    pushLog(state, `${nameOf(candId)} verzichtet auf Revolution – Steuern folgen.`);
    beginTaxPhase(state, nameOf);
  }

  return state;
}

export function submitDalmutiTaxReturn(
  prevState: DalmutiDigitalState,
  giverId: string,
  cardIds: string[],
  nameOf: (pid: string) => string
): DalmutiDigitalState {
  if (prevState.phase !== 'taxes') return prevState;
  const taxIdx = prevState.pendingTaxReturns.findIndex(
    (t) => t.giverId === giverId
  );
  if (taxIdx < 0) return prevState;

  const tax = prevState.pendingTaxReturns[taxIdx];
  const uniqueIds = Array.from(new Set(cardIds));
  if (uniqueIds.length !== tax.count) return prevState;

  const state = cloneState(prevState);
  const giverHand = state.hands[giverId] ?? [];
  const chosenCards = giverHand.filter((c) => uniqueIds.includes(c.id));
  if (chosenCards.length !== tax.count) return prevState;

  state.hands[giverId] = sortDalmutiHand(
    giverHand.filter((c) => !uniqueIds.includes(c.id))
  );
  state.hands[tax.receiverId] = sortDalmutiHand([
    ...(state.hands[tax.receiverId] ?? []),
    ...chosenCards,
  ]);

  state.pendingTaxReturns.splice(taxIdx, 1);
  pushLog(
    state,
    `Steuern abgeschlossen: ${nameOf(giverId)} gibt ${tax.count} ${
      tax.count === 1 ? 'Karte' : 'Karten'
    } an ${nameOf(tax.receiverId)} zurück.`
  );

  if (state.pendingTaxReturns.length === 0) {
    state.phase = 'playing';
    state.currentTurnIdx = 0;
    pushLog(state, `${nameOf(state.seatOrder[0])} eröffnet die Runde!`);
  }

  return state;
}

export function validateDalmutiPlay(
  selectedCards: DalmutiCardSpec[],
  tablePlay: DalmutiDigitalState['tablePlay']
): {
  valid: boolean;
  effectiveRank?: number;
  reason?: string;
} {
  if (selectedCards.length === 0) {
    return { valid: false, reason: 'Wähle mindestens 1 Karte.' };
  }

  const nonNarren = selectedCards.filter((c) => c.rank !== 13);
  const uniqueRanks = new Set(nonNarren.map((c) => c.rank));
  if (uniqueRanks.size > 1) {
    return {
      valid: false,
      reason: 'Alle gespielten Karten müssen denselben Rang haben (+ optional Narren).',
    };
  }

  const effectiveRank =
    nonNarren.length > 0 ? nonNarren[0].rank : 13;

  if (!tablePlay) {
    return { valid: true, effectiveRank };
  }

  const count = selectedCards.length;
  const needCount = tablePlay.count;
  const tableRank = tablePlay.effectiveRank;
  const tableRankLabel = tableRank === 13 ? 'Narr' : String(tableRank);

  if (count < needCount) {
    return {
      valid: false,
      reason: `Du musst mindestens ${needCount} ${
        needCount === 1 ? 'Karte' : 'Karten'
      } spielen.`,
    };
  }

  if (count === needCount) {
    // Gleich viele Karten -> Rang muss streng niedriger (besser) sein
    if (effectiveRank >= tableRank) {
      return {
        valid: false,
        reason: `Bei ${needCount} ${
          needCount === 1 ? 'Karte' : 'Karten'
        } muss der Rang niedriger als ${tableRankLabel} sein – oder spiele mehr Karten (≤ ${tableRankLabel}).`,
      };
    }
    return { valid: true, effectiveRank };
  }

  // Mehr Karten als auf dem Tisch -> selbe Zahl oder niedriger erlaubt!
  if (effectiveRank > tableRank) {
    return {
      valid: false,
      reason: `Auch bei mehr Karten muss der Rang gleich oder niedriger als ${tableRankLabel} sein.`,
    };
  }

  return { valid: true, effectiveRank };
}

export function getLegalDalmutiQuickCombos(
  hand: DalmutiCardSpec[],
  tablePlay: DalmutiDigitalState['tablePlay']
): { label: string; cardIds: string[]; effectiveRank: number }[] {
  const narren = hand.filter((c) => c.rank === 13);
  const byRank = new Map<number, DalmutiCardSpec[]>();
  for (const c of hand) {
    if (c.rank === 13) continue;
    const list = byRank.get(c.rank) ?? [];
    list.push(c);
    byRank.set(c.rank, list);
  }

  const combos: { label: string; cardIds: string[]; effectiveRank: number }[] = [];

  if (!tablePlay) {
    const ranksDesc = Array.from(byRank.keys()).sort((a, b) => b - a);
    for (const r of ranksDesc) {
      const cards = byRank.get(r)!;
      combos.push({
        label: `${cards.length}× ${r}`,
        cardIds: cards.map((c) => c.id),
        effectiveRank: r,
      });
    }
    if (narren.length > 0 && byRank.size === 0) {
      combos.push({
        label: `${narren.length}× Narr`,
        cardIds: narren.map((c) => c.id),
        effectiveRank: 13,
      });
    }
    return combos.slice(0, 6);
  }

  const need = tablePlay.count;
  const tableRank = tablePlay.effectiveRank;
  const seenKeys = new Set<string>();
  const pushCombo = (label: string, cardIds: string[], effectiveRank: number) => {
    const key = cardIds.join(',');
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    combos.push({ label, cardIds, effectiveRank });
  };

  // 1. Same rank as table with MORE cards (need + 1, or all copies)
  if (tableRank === 13) {
    if (narren.length > need) {
      pushCombo(
        `${narren.length}× Narr`,
        narren.map((c) => c.id),
        13
      );
    }
  } else {
    const sameCards = byRank.get(tableRank) ?? [];
    const moreNeed = need + 1;
    if (sameCards.length >= moreNeed) {
      pushCombo(
        `${moreNeed}× ${tableRank}`,
        sameCards.slice(0, moreNeed).map((c) => c.id),
        tableRank
      );
      if (sameCards.length > moreNeed) {
        pushCombo(
          `${sameCards.length}× ${tableRank}`,
          sameCards.map((c) => c.id),
          tableRank
        );
      }
    } else if (
      sameCards.length > 0 &&
      sameCards.length + narren.length >= moreNeed
    ) {
      const needNarren = moreNeed - sameCards.length;
      pushCombo(
        `${sameCards.length}× ${tableRank} + ${needNarren}N`,
        [
          ...sameCards.map((c) => c.id),
          ...narren.slice(0, needNarren).map((c) => c.id),
        ],
        tableRank
      );
    }
  }

  // 2. Strictly lower rank with equal count OR more cards (dump all copies)
  const ranksDesc = Array.from(byRank.keys())
    .filter((r) => r < tableRank)
    .sort((a, b) => b - a);

  for (const r of ranksDesc) {
    const cards = byRank.get(r)!;
    if (cards.length >= need) {
      pushCombo(
        `${need}× ${r}`,
        cards.slice(0, need).map((c) => c.id),
        r
      );
      if (cards.length > need) {
        pushCombo(
          `${cards.length}× ${r}`,
          cards.map((c) => c.id),
          r
        );
      }
    } else if (cards.length + narren.length >= need) {
      const needNarren = need - cards.length;
      pushCombo(
        `${cards.length}× ${r} + ${needNarren}N`,
        [
          ...cards.map((c) => c.id),
          ...narren.slice(0, needNarren).map((c) => c.id),
        ],
        r
      );
    }
  }

  return combos.slice(0, 8);
}

function getActiveSeatIds(state: DalmutiDigitalState): string[] {
  return state.seatOrder.filter((pid) => (state.hands[pid]?.length ?? 0) > 0);
}

function findNextActiveIdx(
  state: DalmutiDigitalState,
  fromIdx: number,
  skipPassed: boolean
): number | null {
  const n = state.seatOrder.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIdx + step) % n;
    const pid = state.seatOrder[idx];
    if ((state.hands[pid]?.length ?? 0) === 0) continue;
    if (skipPassed && state.passedIds.includes(pid)) continue;
    return idx;
  }
  return null;
}

function checkDalmutiRoundEnd(
  state: DalmutiDigitalState,
  nameOf: (pid: string) => string
): boolean {
  const remaining = getActiveSeatIds(state);
  if (remaining.length <= 1) {
    if (remaining.length === 1 && !state.finishOrder.includes(remaining[0])) {
      state.finishOrder.push(remaining[0]);
    }
    state.tablePlay = null;
    state.passedIds = [];
    state.phase = 'round_summary';
    const winnerId = state.finishOrder[0];
    if (winnerId) {
      pushLog(
        state,
        `👑 Runde ${state.roundNumber} beendet! ${nameOf(winnerId)} wird Große:r Dalmuti!`
      );
    }
    return true;
  }
  return false;
}

export function applyDalmutiPlay(
  prevState: DalmutiDigitalState,
  playerId: string,
  cardIds: string[],
  nameOf: (pid: string) => string
): DalmutiDigitalState {
  if (prevState.phase !== 'playing') return prevState;
  const curPid = prevState.seatOrder[prevState.currentTurnIdx];
  if (curPid !== playerId) return prevState;

  const hand = prevState.hands[playerId] ?? [];
  const uniqueIds = Array.from(new Set(cardIds));
  const chosen = hand.filter((c) => uniqueIds.includes(c.id));
  if (chosen.length !== uniqueIds.length) return prevState;

  const check = validateDalmutiPlay(chosen, prevState.tablePlay);
  if (!check.valid || check.effectiveRank === undefined) return prevState;

  const state = cloneState(prevState);
  state.hands[playerId] = sortDalmutiHand(
    (state.hands[playerId] ?? []).filter((c) => !uniqueIds.includes(c.id))
  );
  state.tablePlay = {
    playerId,
    cards: chosen,
    effectiveRank: check.effectiveRank,
    count: chosen.length,
  };
  state.passedIds = [];

  const rankLbl = check.effectiveRank === 13 ? 'Narr' : String(check.effectiveRank);
  pushLog(state, `${nameOf(playerId)} spielt ${chosen.length}× ${rankLbl}.`);

  const wentOut = state.hands[playerId].length === 0;
  if (wentOut) {
    state.finishOrder.push(playerId);
    pushLog(
      state,
      `🎉 ${nameOf(playerId)} ist fertig (Platz ${state.finishOrder.length})!`
    );
  }

  if (checkDalmutiRoundEnd(state, nameOf)) {
    return state;
  }

  if (check.effectiveRank === 1) {
    state.tablePlay = null;
    state.passedIds = [];
    if (!wentOut) {
      pushLog(state, `👑 Rang 1 unschlagbar – ${nameOf(playerId)} eröffnet neu!`);
      return state;
    }
    const nextIdx = findNextActiveIdx(state, state.currentTurnIdx, false);
    if (nextIdx !== null) {
      state.currentTurnIdx = nextIdx;
      pushLog(
        state,
        `Stich durch – ${nameOf(state.seatOrder[nextIdx])} eröffnet neu!`
      );
    }
    return state;
  }

  const nextIdx = findNextActiveIdx(state, state.currentTurnIdx, false);
  if (nextIdx !== null) {
    state.currentTurnIdx = nextIdx;
  }
  return state;
}

export function applyDalmutiPass(
  prevState: DalmutiDigitalState,
  playerId: string,
  nameOf: (pid: string) => string
): DalmutiDigitalState {
  if (prevState.phase !== 'playing' || !prevState.tablePlay) return prevState;
  const curPid = prevState.seatOrder[prevState.currentTurnIdx];
  if (curPid !== playerId) return prevState;

  const state = cloneState(prevState);
  if (!state.passedIds.includes(playerId)) {
    state.passedIds.push(playerId);
  }
  pushLog(state, `${nameOf(playerId)} passt.`);

  const activePlay = state.tablePlay;
  if (!activePlay) return state;

  const lastOwner = activePlay.playerId;
  const activeIds = getActiveSeatIds(state);
  const nonPassedActive = activeIds.filter(
    (pid) => !state.passedIds.includes(pid)
  );
  const ownerStillActive = activeIds.includes(lastOwner);

  if (
    (ownerStillActive &&
      nonPassedActive.length === 1 &&
      nonPassedActive[0] === lastOwner) ||
    (!ownerStillActive && nonPassedActive.length === 0)
  ) {
    const ownerIdx = state.seatOrder.indexOf(lastOwner);
    state.tablePlay = null;
    state.passedIds = [];

    if (ownerStillActive && ownerIdx >= 0) {
      state.currentTurnIdx = ownerIdx;
      pushLog(state, `Stich geht an ${nameOf(lastOwner)} – neuer Anspielzug!`);
    } else {
      const nextIdx = findNextActiveIdx(state, Math.max(0, ownerIdx), false);
      if (nextIdx !== null) {
        state.currentTurnIdx = nextIdx;
        pushLog(
          state,
          `Alle gepasst – ${nameOf(state.seatOrder[nextIdx])} eröffnet neu!`
        );
      }
    }
    return state;
  }

  const nextIdx = findNextActiveIdx(state, state.currentTurnIdx, true);
  if (nextIdx !== null) {
    state.currentTurnIdx = nextIdx;
  }
  return state;
}
