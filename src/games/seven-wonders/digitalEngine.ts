import { secureShuffle } from '../../core/cardEngine';
import {
  SW_CARDS_CATALOG,
  getSwCardDef,
  getWonderStages,
} from './catalog';
import {
  checkCardBuildability,
  checkWonderStageBuildability,
  summarizeCityResources,
} from './resourceSolver';
import {
  assignRandomWonders,
  computeMilitaryFromTokens,
  evaluateSevenWondersGame,
} from './scoring';
import type {
  PlayerWonderAssignment,
  SevenWondersConfig,
  SevenWondersDigitalState,
  SevenWondersPlayerScoreInput,
  SevenWondersRoundData,
  SwAgeConflictSummary,
  SwCardInstance,
  SwCityState,
  SwPendingDraftAction,
  SwTurnLogEntry,
} from './types';

function cloneState(
  state: SevenWondersDigitalState
): SevenWondersDigitalState {
  const cities: Record<string, SwCityState> = {};
  for (const [pid, c] of Object.entries(state.cities)) {
    cities[pid] = {
      ...c,
      wonderCardsUsed: [...c.wonderCardsUsed],
      builtCardDefIds: [...c.builtCardDefIds],
      militaryTokens: { ...c.militaryTokens },
      olympiaDayUsedColors: [...c.olympiaDayUsedColors],
    };
  }
  const hands: Record<string, SwCardInstance[]> = {};
  for (const [pid, h] of Object.entries(state.hands)) {
    hands[pid] = h.map((x) => ({ ...x }));
  }
  const pendingActions: Record<string, SwPendingDraftAction> = {};
  for (const [pid, act] of Object.entries(state.pendingActions)) {
    pendingActions[pid] = {
      ...act,
      ...(act.payment ? { payment: { ...act.payment } } : {}),
    };
  }
  const babylonHeldCards: Record<string, SwCardInstance> = {};
  for (const [pid, card] of Object.entries(state.babylonHeldCards)) {
    babylonHeldCards[pid] = { ...card };
  }

  return {
    ...state,
    seatOrder: [...state.seatOrder],
    cities,
    hands,
    pendingActions,
    discardPile: state.discardPile.map((c) => ({ ...c })),
    halikarnassosQueue: [...state.halikarnassosQueue],
    babylonLastCardQueue: [...state.babylonLastCardQueue],
    babylonHeldCards,
    lastAgeConflict: state.lastAgeConflict
      ? {
          ...state.lastAgeConflict,
          entries: state.lastAgeConflict.entries.map((e) => ({ ...e })),
        }
      : null,
    lastTurnSummary: state.lastTurnSummary.map((x) => ({ ...x })),
    eventLog: [...state.eventLog],
  };
}

function pushLog(state: SevenWondersDigitalState, msg: string): void {
  state.eventLog = [msg, ...state.eventLog].slice(0, 18);
}

export function getNeighborIds(
  seatOrder: readonly string[],
  playerId: string
): { leftId: string; rightId: string } {
  const n = seatOrder.length;
  const idx = seatOrder.indexOf(playerId);
  if (idx < 0 || n === 0) return { leftId: '', rightId: '' };
  return {
    leftId: seatOrder[(idx - 1 + n) % n],
    rightId: seatOrder[(idx + 1) % n],
  };
}

/**
 * Builds the exact official 7*N card deck for Age I, II or III (incl. N+2 random Guilds in Age III!).
 */
export function buildSevenWondersAgeDeck(
  age: 1 | 2 | 3,
  playerCount: number
): SwCardInstance[] {
  const safeN = Math.max(3, Math.min(7, playerCount));
  const deck: SwCardInstance[] = [];

  if (age === 1 || age === 2) {
    for (const def of SW_CARDS_CATALOG) {
      if (def.age !== age) continue;
      def.playerCounts.forEach((minP, copyIdx) => {
        if (minP <= safeN) {
          deck.push({
            instanceId: `${def.id}_${minP}_${copyIdx}`,
            defId: def.id,
          });
        }
      });
    }
    return secureShuffle(deck);
  }

  // Age III: all non-guild cards for <= safeN PLUS (safeN + 2) random Guilds!
  const guilds: SwCardInstance[] = [];
  for (const def of SW_CARDS_CATALOG) {
    if (def.age !== 3) continue;
    if (def.color === 'purple') {
      guilds.push({ instanceId: `${def.id}_g`, defId: def.id });
    } else {
      def.playerCounts.forEach((minP, copyIdx) => {
        if (minP <= safeN) {
          deck.push({
            instanceId: `${def.id}_${minP}_${copyIdx}`,
            defId: def.id,
          });
        }
      });
    }
  }

  const chosenGuilds = secureShuffle(guilds).slice(0, safeN + 2);
  return secureShuffle([...deck, ...chosenGuilds]);
}

function createEmptyCity(
  playerId: string,
  assignment: PlayerWonderAssignment
): SwCityState {
  return {
    playerId,
    wonderId: assignment.wonderId,
    wonderSide: assignment.side,
    wonderStagesBuilt: 0,
    wonderCardsUsed: [],
    builtCardDefIds: [],
    coins: 3, // Official starting wealth: 3 coins!
    militaryTokens: { age1Wins: 0, age2Wins: 0, age3Wins: 0, defeats: 0 },
    olympiaDayUsedColors: [],
    olympiaNightUsedFirstInAge: false,
    olympiaNightUsedLastInAge: false,
  };
}

/**
 * Creates a new Digital 7 Wonders match in the pre-game 'seating' phase
 * so players can arrange real-world neighbors via Hold & Drag and adjust Wonders before Age I!
 */
export function createInitialSevenWondersDigitalState(
  playerIds: string[],
  config: SevenWondersConfig
): SevenWondersDigitalState {
  const assignments =
    config.wonderAssignments &&
    playerIds.every((pid) => Boolean(config.wonderAssignments?.[pid]))
      ? config.wonderAssignments
      : assignRandomWonders(playerIds, config.wonderSidePolicy);

  const cities: Record<string, SwCityState> = {};
  const hands: Record<string, SwCardInstance[]> = {};
  for (const pid of playerIds) {
    const a = assignments[pid] ?? { wonderId: 'alexandria', side: 'day' };
    cities[pid] = createEmptyCity(pid, a);
    hands[pid] = [];
  }

  return {
    phase: 'seating',
    selectionMode: config.selectionMode ?? 'simultaneous',
    seatOrder: [...playerIds],
    age: 1,
    turnInAge: 1,
    cities,
    hands,
    pendingActions: {},
    activeSelectorId: playerIds[0] ?? '',
    discardPile: [],
    halikarnassosQueue: [],
    babylonLastCardQueue: [],
    babylonHeldCards: {},
    lastAgeConflict: null,
    lastTurnSummary: [],
    eventLog: [
      'Sitzordnung & Weltwunder prüfen – Plätze kurz gedrückt halten & ziehen, dann Zeitalter I starten!',
    ],
    finalCommitted: false,
  };
}

export function updatePreGameWonderAssignment(
  prevState: SevenWondersDigitalState,
  assignments: Record<string, PlayerWonderAssignment>
): SevenWondersDigitalState {
  if (prevState.phase !== 'seating') return prevState;
  const state = cloneState(prevState);
  for (const pid of state.seatOrder) {
    const a = assignments[pid];
    if (a && state.cities[pid]) {
      state.cities[pid].wonderId = a.wonderId;
      state.cities[pid].wonderSide = a.side;
    }
  }
  return state;
}

/**
 * Deals 7 cards per player for Age I, II or III and starts drafting!
 */
export function startSevenWondersAge(
  prevState: SevenWondersDigitalState,
  age: 1 | 2 | 3,
  seatOrderOverride?: string[]
): SevenWondersDigitalState {
  const state = cloneState(prevState);
  if (seatOrderOverride && seatOrderOverride.length === state.seatOrder.length) {
    state.seatOrder = [...seatOrderOverride];
  }

  const deck = buildSevenWondersAgeDeck(age, state.seatOrder.length);
  const hands: Record<string, SwCardInstance[]> = {};
  state.seatOrder.forEach((pid, idx) => {
    hands[pid] = deck.slice(idx * 7, (idx + 1) * 7);
    const city = state.cities[pid];
    if (city) {
      city.olympiaNightUsedFirstInAge = false;
      city.olympiaNightUsedLastInAge = false;
    }
  });

  state.phase = 'drafting';
  state.age = age;
  state.turnInAge = 1;
  state.hands = hands;
  state.pendingActions = {};
  state.activeSelectorId = state.seatOrder[0] ?? '';
  state.halikarnassosQueue = [];
  state.babylonLastCardQueue = [];
  state.babylonHeldCards = {};
  state.lastAgeConflict = null;

  const dirLabel = age === 2 ? 'nach rechts (→)' : 'nach links (←)';
  pushLog(
    state,
    `🏛️ Zeitalter ${age === 1 ? 'I' : age === 2 ? 'II' : 'III'} gestartet – Handkarten wandern ${dirLabel}.`
  );
  return state;
}

function cityHasBabylonPlay7th(city: SwCityState): boolean {
  const stages = getWonderStages(city.wonderId, city.wonderSide);
  for (let i = 0; i < Math.min(city.wonderStagesBuilt, stages.length); i++) {
    if (stages[i].bonuses.some((b) => b.kind === 'play_7th_card')) {
      return true;
    }
  }
  return false;
}

function countCardsOfColor(city: SwCityState, color: string): number {
  let count = 0;
  for (const defId of city.builtCardDefIds) {
    if (getSwCardDef(defId)?.color === color) count += 1;
  }
  return count;
}

/**
 * Applies immediate coin gains for a card built this turn (runs AFTER all cities have placed
 * their built cards so Weinberg & Basar count neighbor cards built in the SAME turn!).
 */
function computeImmediateCardCoins(
  city: SwCityState,
  leftNeighbor: SwCityState,
  rightNeighbor: SwCityState,
  cardDefId: string
): number {
  const def = getSwCardDef(cardDefId);
  if (!def) return 0;
  const eff = def.effect;
  if (eff.kind === 'coins') return eff.amount;
  if (eff.kind === 'coins_per_color_all3') {
    const total =
      countCardsOfColor(city, eff.targetColor) +
      countCardsOfColor(leftNeighbor, eff.targetColor) +
      countCardsOfColor(rightNeighbor, eff.targetColor);
    return total * eff.coinsPerCard;
  }
  if (eff.kind === 'coins_and_vp_own_color') {
    return countCardsOfColor(city, eff.targetColor) * eff.coinsPerCard;
  }
  if (eff.kind === 'coins_and_vp_own_wonders') {
    return city.wonderStagesBuilt * eff.coinsPerStage;
  }
  return 0;
}

function resolveEndOfAgeMilitary(
  state: SevenWondersDigitalState,
  nameOf: (pid: string) => string
): void {
  const winPoints = state.age === 1 ? 1 : state.age === 2 ? 3 : 5;
  const shieldsByPlayer: Record<string, number> = {};
  for (const pid of state.seatOrder) {
    shieldsByPlayer[pid] = summarizeCityResources(state.cities[pid]).shields;
  }

  const entries: SwAgeConflictSummary['entries'] = [];
  for (const pid of state.seatOrder) {
    const city = state.cities[pid];
    const { leftId, rightId } = getNeighborIds(state.seatOrder, pid);
    const myS = shieldsByPlayer[pid] ?? 0;
    const leftS = shieldsByPlayer[leftId] ?? 0;
    const rightS = shieldsByPlayer[rightId] ?? 0;

    let leftDelta = 0;
    let rightDelta = 0;

    if (myS > leftS) {
      leftDelta = winPoints;
      if (state.age === 1) city.militaryTokens.age1Wins += 1;
      else if (state.age === 2) city.militaryTokens.age2Wins += 1;
      else city.militaryTokens.age3Wins += 1;
    } else if (myS < leftS) {
      leftDelta = -1;
      city.militaryTokens.defeats += 1;
    }

    if (myS > rightS) {
      rightDelta = winPoints;
      if (state.age === 1) city.militaryTokens.age1Wins += 1;
      else if (state.age === 2) city.militaryTokens.age2Wins += 1;
      else city.militaryTokens.age3Wins += 1;
    } else if (myS < rightS) {
      rightDelta = -1;
      city.militaryTokens.defeats += 1;
    }

    entries.push({
      playerId: pid,
      shields: myS,
      leftNeighborId: leftId,
      leftShields: leftS,
      leftDelta,
      rightNeighborId: rightId,
      rightShields: rightS,
      rightDelta,
      netDelta: leftDelta + rightDelta,
    });
  }

  state.lastAgeConflict = {
    age: state.age,
    entries,
  };
  state.phase = 'age_summary';
  const topMil = [...entries].sort((a, b) => b.netDelta - a.netDelta)[0];
  pushLog(
    state,
    `⚔️ Militärkonflikte Zeitalter ${
      state.age === 1 ? 'I' : state.age === 2 ? 'II' : 'III'
    } ausgewertet${
      topMil && topMil.netDelta > 0
        ? ` – stärkster Ertrag: ${nameOf(topMil.playerId)} (+${topMil.netDelta}).`
        : '.'
    }`
  );
}

/**
 * After all pending Halikarnassos / Babylon-7th sub-steps complete, either advances
 * to the next turn (passing hands left/right) OR resolves End-of-Age Military!
 */
function advanceAfterTurnEffects(
  state: SevenWondersDigitalState,
  nameOf: (pid: string) => string
): void {
  // 1. Check Halikarnassos queue first (only if discard pile has at least 1 card not yet built by that player!)
  while (state.halikarnassosQueue.length > 0) {
    const pid = state.halikarnassosQueue[0];
    const city = state.cities[pid];
    const mySum = summarizeCityResources(city);
    const buildableDiscard = state.discardPile.some((inst) => {
      const d = getSwCardDef(inst.defId);
      return Boolean(d && !mySum.builtNames.has(d.name.toLowerCase()));
    });
    if (buildableDiscard) {
      state.phase = 'halikarnassos';
      state.activeSelectorId = pid;
      pushLog(
        state,
        `🏺 Halikarnassos: ${nameOf(pid)} darf 1 Karte kostenlos aus dem Ablagestapel bauen!`
      );
      return;
    }
    state.halikarnassosQueue.shift();
  }

  // 2. Check Babylon Night 7th-card queue (at end of Turn 6!)
  while (state.babylonLastCardQueue.length > 0) {
    const pid = state.babylonLastCardQueue[0];
    if (state.babylonHeldCards[pid]) {
      state.phase = 'babylon_last_card';
      state.activeSelectorId = pid;
      pushLog(
        state,
        `🌿 Babylon: ${nameOf(pid)} darf jetzt seine 7. Karte dieses Zeitalters spielen!`
      );
      return;
    }
    state.babylonLastCardQueue.shift();
  }

  // 3. End of Age (after Turn 6) -> Military Conflicts!
  if (state.turnInAge >= 6) {
    resolveEndOfAgeMilitary(state, nameOf);
    return;
  }

  // 4. Pass remaining hands! Age I & III -> left neighbor (idx-1); Age II -> right neighbor (idx+1)
  const n = state.seatOrder.length;
  const nextHands: Record<string, SwCardInstance[]> = {};
  for (let i = 0; i < n; i++) {
    const fromPid = state.seatOrder[i];
    const toIdx = state.age === 2 ? (i + 1) % n : (i - 1 + n) % n;
    const toPid = state.seatOrder[toIdx];
    nextHands[toPid] = (state.hands[fromPid] ?? []).map((c) => ({ ...c }));
  }

  state.hands = nextHands;
  state.turnInAge += 1;
  state.pendingActions = {};
  state.phase = 'drafting';
  state.activeSelectorId = state.seatOrder[0] ?? '';
}

/**
 * Resolves all N submitted draft actions simultaneously (exact 7 Wonders timing rules!).
 */
function resolveSimultaneousTurn(
  state: SevenWondersDigitalState,
  nameOf: (pid: string) => string
): void {
  const logs: SwTurnLogEntry[] = [];
  const newlyBuiltCards: { playerId: string; defId: string }[] = [];
  const pendingCoinDeltas: Record<string, number> = {};
  for (const pid of state.seatOrder) pendingCoinDeltas[pid] = 0;

  const halikarnassosTriggered: string[] = [];

  // Phase A: Remove chosen cards from hands, pay trade/bank costs, place buildings & Wonder stages!
  for (const pid of state.seatOrder) {
    const action = state.pendingActions[pid];
    if (!action) continue;
    const city = state.cities[pid];
    const hand = state.hands[pid] ?? [];
    const cardIdx = hand.findIndex(
      (c) => c.instanceId === action.cardInstanceId
    );
    if (cardIdx < 0) continue;
    const [chosenCard] = hand.splice(cardIdx, 1);

    const { leftId, rightId } = getNeighborIds(state.seatOrder, pid);
    const pay = action.payment;

    if (action.kind === 'sell') {
      state.discardPile.push(chosenCard);
      pendingCoinDeltas[pid] += 3;
      logs.push({
        age: state.age,
        turn: state.turnInAge,
        playerId: pid,
        kind: 'sell',
        coinsDelta: 3,
        summary: `${nameOf(pid)} verkauft eine Karte (+3🪙).`,
      });
    } else if (action.kind === 'build') {
      const def = getSwCardDef(chosenCard.defId);
      if (pay) {
        pendingCoinDeltas[pid] -= pay.totalCoins;
        if (pay.leftCoins > 0 && leftId) pendingCoinDeltas[leftId] += pay.leftCoins;
        if (pay.rightCoins > 0 && rightId) pendingCoinDeltas[rightId] += pay.rightCoins;
      }
      city.builtCardDefIds.push(chosenCard.defId);
      if (def) {
        // Track Olympia Day / Night usage
        if (!city.olympiaDayUsedColors.includes(def.color)) {
          city.olympiaDayUsedColors.push(def.color);
        }
        if (action.useOlympiaFree || pay?.viaOlympia) {
          if (state.turnInAge === 1) city.olympiaNightUsedFirstInAge = true;
          if (state.turnInAge === 6) city.olympiaNightUsedLastInAge = true;
        }
        newlyBuiltCards.push({ playerId: pid, defId: chosenCard.defId });
        logs.push({
          age: state.age,
          turn: state.turnInAge,
          playerId: pid,
          kind: 'build',
          cardDefId: chosenCard.defId,
          summary: `${nameOf(pid)} baut ${def.name}${
            pay?.viaChain
              ? ' (Kette gratis)'
              : pay?.viaOlympia
              ? ' (Olympia gratis)'
              : pay && pay.totalCoins > 0
              ? ` (${pay.totalCoins}🪙)`
              : ''
          }.`,
        });
      }
    } else if (action.kind === 'wonder') {
      const stages = getWonderStages(city.wonderId, city.wonderSide);
      const stageDef = stages[city.wonderStagesBuilt];
      if (stageDef) {
        if (pay) {
          pendingCoinDeltas[pid] -= pay.totalCoins;
          if (pay.leftCoins > 0 && leftId) pendingCoinDeltas[leftId] += pay.leftCoins;
          if (pay.rightCoins > 0 && rightId) pendingCoinDeltas[rightId] += pay.rightCoins;
        }
        city.wonderStagesBuilt += 1;
        city.wonderCardsUsed.push(chosenCard.defId);

        for (const bonus of stageDef.bonuses) {
          if (bonus.kind === 'coins') {
            pendingCoinDeltas[pid] += bonus.amount;
          } else if (bonus.kind === 'build_from_discard') {
            halikarnassosTriggered.push(pid);
          }
        }
        logs.push({
          age: state.age,
          turn: state.turnInAge,
          playerId: pid,
          kind: 'wonder',
          wonderStageIndex: stageDef.stageNumber,
          summary: `${nameOf(pid)} vollendet Wunder-Abschnitt ${stageDef.stageNumber} (${stageDef.shortLabel}).`,
        });
      }
    }
  }

  // Phase B: Immediate coin effects from newly built cards (Weinberg/Basar count same-turn neighbor cards!)
  for (const built of newlyBuiltCards) {
    const city = state.cities[built.playerId];
    const { leftId, rightId } = getNeighborIds(state.seatOrder, built.playerId);
    const gained = computeImmediateCardCoins(
      city,
      state.cities[leftId],
      state.cities[rightId],
      built.defId
    );
    if (gained > 0) {
      pendingCoinDeltas[built.playerId] += gained;
    }
  }

  // Apply all coin deltas simultaneously
  for (const pid of state.seatOrder) {
    state.cities[pid].coins = Math.max(
      0,
      state.cities[pid].coins + (pendingCoinDeltas[pid] ?? 0)
    );
  }

  // Phase C: On Turn 6, handle the 7th leftover card (discard OR hold for Babylon Night!)
  if (state.turnInAge === 6) {
    for (const pid of state.seatOrder) {
      const leftover = state.hands[pid]?.[0];
      state.hands[pid] = [];
      if (!leftover) continue;
      if (cityHasBabylonPlay7th(state.cities[pid])) {
        state.babylonHeldCards[pid] = leftover;
        state.babylonLastCardQueue.push(pid);
      } else {
        state.discardPile.push(leftover);
      }
    }
  }

  state.halikarnassosQueue = halikarnassosTriggered;
  state.lastTurnSummary = logs;
  state.pendingActions = {};
  if (logs.length > 0) {
    pushLog(
      state,
      `Zug ${state.turnInAge} (ZA ${state.age}): ${logs
        .map((l) => l.summary)
        .slice(0, 3)
        .join(' ')}`
    );
  }

  advanceAfterTurnEffects(state, nameOf);
}

/**
 * Submits a player's draft choice (Build / Wonder / Sell) in the current turn.
 * Automatically validates payment legality and resolves the turn once all N players have chosen!
 */
export function submitSevenWondersDraftAction(
  prevState: SevenWondersDigitalState,
  action: SwPendingDraftAction,
  nameOf: (pid: string) => string
): SevenWondersDigitalState {
  if (prevState.phase !== 'drafting') return prevState;
  if (
    prevState.selectionMode === 'sequential' &&
    prevState.activeSelectorId !== action.playerId
  ) {
    return prevState;
  }

  const city = prevState.cities[action.playerId];
  const hand = prevState.hands[action.playerId] ?? [];
  const card = hand.find((c) => c.instanceId === action.cardInstanceId);
  if (!city || !card) return prevState;

  const { leftId, rightId } = getNeighborIds(
    prevState.seatOrder,
    action.playerId
  );
  const leftCity = prevState.cities[leftId];
  const rightCity = prevState.cities[rightId];

  let resolvedPayment = action.payment;

  if (action.kind === 'build') {
    const check = checkCardBuildability({
      city,
      leftNeighbor: leftCity,
      rightNeighbor: rightCity,
      cardDefId: card.defId,
      turnInAge: prevState.turnInAge,
    });
    if (!check.canBuild) return prevState;
    if (action.useOlympiaFree && check.canUseOlympia) {
      resolvedPayment = {
        bankCoins: 0,
        leftCoins: 0,
        rightCoins: 0,
        totalCoins: 0,
        viaOlympia: true,
      };
    } else if (!resolvedPayment) {
      resolvedPayment = check.payments[0];
    }
  } else if (action.kind === 'wonder') {
    const wCheck = checkWonderStageBuildability({
      city,
      leftNeighbor: leftCity,
      rightNeighbor: rightCity,
    });
    if (!wCheck.canBuild) return prevState;
    if (!resolvedPayment) {
      resolvedPayment = wCheck.payments[0];
    }
  } else {
    resolvedPayment = undefined;
  }

  const state = cloneState(prevState);
  state.pendingActions[action.playerId] = {
    ...action,
    payment: resolvedPayment,
  };

  const allChosen = state.seatOrder.every((pid) =>
    Boolean(state.pendingActions[pid])
  );
  if (allChosen) {
    resolveSimultaneousTurn(state, nameOf);
    return state;
  }

  // Advance activeSelectorId to next unchosen player (used by sequential & Pass-the-Phone)
  const nextMissing = state.seatOrder.find((pid) => !state.pendingActions[pid]);
  if (nextMissing) {
    state.activeSelectorId = nextMissing;
  }
  return state;
}

/**
 * Allows retracting own hidden choice in simultaneous mode before the last player submits!
 */
export function retractSevenWondersDraftAction(
  prevState: SevenWondersDigitalState,
  playerId: string
): SevenWondersDigitalState {
  if (
    prevState.phase !== 'drafting' ||
    prevState.selectionMode !== 'simultaneous' ||
    !prevState.pendingActions[playerId]
  ) {
    return prevState;
  }
  const state = cloneState(prevState);
  delete state.pendingActions[playerId];
  return state;
}

/**
 * Resolves Halikarnassos free-build from the discard pile (pass cardInstanceId=null to skip).
 */
export function resolveHalikarnassosChoice(
  prevState: SevenWondersDigitalState,
  playerId: string,
  cardInstanceId: string | null,
  nameOf: (pid: string) => string
): SevenWondersDigitalState {
  if (
    prevState.phase !== 'halikarnassos' ||
    prevState.halikarnassosQueue[0] !== playerId
  ) {
    return prevState;
  }
  const state = cloneState(prevState);
  state.halikarnassosQueue.shift();

  if (cardInstanceId) {
    const idx = state.discardPile.findIndex(
      (c) => c.instanceId === cardInstanceId
    );
    if (idx >= 0) {
      const city = state.cities[playerId];
      const def = getSwCardDef(state.discardPile[idx].defId);
      const mySum = summarizeCityResources(city);
      if (def && !mySum.builtNames.has(def.name.toLowerCase())) {
        const [picked] = state.discardPile.splice(idx, 1);
        city.builtCardDefIds.push(picked.defId);
        if (!city.olympiaDayUsedColors.includes(def.color)) {
          city.olympiaDayUsedColors.push(def.color);
        }
        const { leftId, rightId } = getNeighborIds(state.seatOrder, playerId);
        const gained = computeImmediateCardCoins(
          city,
          state.cities[leftId],
          state.cities[rightId],
          picked.defId
        );
        city.coins += gained;
        pushLog(
          state,
          `🏺 ${nameOf(playerId)} baut ${def.name} kostenlos aus dem Ablagestapel!`
        );
      }
    }
  } else {
    pushLog(state, `🏺 ${nameOf(playerId)} verzichtet auf den Ablagestapel.`);
  }

  advanceAfterTurnEffects(state, nameOf);
  return state;
}

/**
 * Resolves Babylon Night's extra turn to play the 7th card of the Age (Build / Wonder / Sell).
 */
export function resolveBabylonLastCardAction(
  prevState: SevenWondersDigitalState,
  action: SwPendingDraftAction,
  nameOf: (pid: string) => string
): SevenWondersDigitalState {
  if (
    prevState.phase !== 'babylon_last_card' ||
    prevState.babylonLastCardQueue[0] !== action.playerId
  ) {
    return prevState;
  }
  const pid = action.playerId;
  const heldCard = prevState.babylonHeldCards[pid];
  if (!heldCard || heldCard.instanceId !== action.cardInstanceId) {
    return prevState;
  }

  const state = cloneState(prevState);
  state.babylonLastCardQueue.shift();
  delete state.babylonHeldCards[pid];

  const city = state.cities[pid];
  const { leftId, rightId } = getNeighborIds(state.seatOrder, pid);
  const leftCity = state.cities[leftId];
  const rightCity = state.cities[rightId];

  if (action.kind === 'sell') {
    state.discardPile.push(heldCard);
    city.coins += 3;
    pushLog(state, `🌿 Babylon: ${nameOf(pid)} verkauft die 7. Karte (+3🪙).`);
  } else if (action.kind === 'build') {
    const check = checkCardBuildability({
      city,
      leftNeighbor: leftCity,
      rightNeighbor: rightCity,
      cardDefId: heldCard.defId,
      turnInAge: 6,
    });
    if (!check.canBuild) return prevState;
    const pay = action.payment ?? check.payments[0];
    if (pay) {
      city.coins = Math.max(0, city.coins - pay.totalCoins);
      if (pay.leftCoins > 0) leftCity.coins += pay.leftCoins;
      if (pay.rightCoins > 0) rightCity.coins += pay.rightCoins;
    }
    city.builtCardDefIds.push(heldCard.defId);
    const def = getSwCardDef(heldCard.defId);
    if (def) {
      city.coins += computeImmediateCardCoins(
        city,
        leftCity,
        rightCity,
        heldCard.defId
      );
      pushLog(state, `🌿 Babylon: ${nameOf(pid)} baut ${def.name} als 7. Karte!`);
    }
  } else if (action.kind === 'wonder') {
    const wCheck = checkWonderStageBuildability({
      city,
      leftNeighbor: leftCity,
      rightNeighbor: rightCity,
    });
    if (!wCheck.canBuild) return prevState;
    const pay = action.payment ?? wCheck.payments[0];
    if (pay) {
      city.coins = Math.max(0, city.coins - pay.totalCoins);
      if (pay.leftCoins > 0) leftCity.coins += pay.leftCoins;
      if (pay.rightCoins > 0) rightCity.coins += pay.rightCoins;
    }
    const stages = getWonderStages(city.wonderId, city.wonderSide);
    const stageDef = stages[city.wonderStagesBuilt];
    if (stageDef) {
      city.wonderStagesBuilt += 1;
      city.wonderCardsUsed.push(heldCard.defId);
      for (const b of stageDef.bonuses) {
        if (b.kind === 'coins') city.coins += b.amount;
        if (b.kind === 'build_from_discard') state.halikarnassosQueue.push(pid);
      }
      pushLog(
        state,
        `🌿 Babylon: ${nameOf(pid)} nutzt die 7. Karte für Wunder-Abschnitt ${stageDef.stageNumber}!`
      );
    }
  }

  advanceAfterTurnEffects(state, nameOf);
  return state;
}

/**
 * Advances from 'age_summary' to Age II, Age III, or Final End-of-Game Scoring!
 */
export function advanceFromAgeSummary(
  prevState: SevenWondersDigitalState
): SevenWondersDigitalState {
  if (prevState.phase !== 'age_summary') return prevState;
  if (prevState.age === 1) {
    return startSevenWondersAge(prevState, 2);
  }
  if (prevState.age === 2) {
    return startSevenWondersAge(prevState, 3);
  }
  const state = cloneState(prevState);
  state.phase = 'finished';
  pushLog(state, '🏆 Zeitalter III beendet – Endwertung berechnet!');
  return state;
}

/**
 * Converts the completed digital 7 Wonders state into standard `SevenWondersRoundData`
 * so the existing Scorepad Table, Hall of Fame & ExtraStats work automatically!
 */
export function buildFinalDigitalSevenWondersScore(
  state: SevenWondersDigitalState
): {
  scores: Record<string, number>;
  winnerIds: string[];
  data: SevenWondersRoundData;
} {
  const inputs: Record<string, SevenWondersPlayerScoreInput> = {};

  for (const pid of state.seatOrder) {
    const city = state.cities[pid];
    const { leftId, rightId } = getNeighborIds(state.seatOrder, pid);
    const leftCity = state.cities[leftId];
    const rightCity = state.cities[rightId];

    // 1. Wonder points + Wonder science wildcards
    const stages = getWonderStages(city.wonderId, city.wonderSide);
    let wonderPoints = 0;
    let scienceJokers = 0;
    for (let i = 0; i < Math.min(city.wonderStagesBuilt, stages.length); i++) {
      for (const b of stages[i].bonuses) {
        if (b.kind === 'vp') wonderPoints += b.points;
        if (b.kind === 'science_wildcard') scienceJokers += 1;
      }
    }

    // 2. Military points
    const militaryPoints = computeMilitaryFromTokens(city.militaryTokens);

    // 3. Civilian (Blue), Commercial (Yellow), Science (Green) & Guild (Purple)
    let civilianPoints = 0;
    let commercialPoints = 0;
    let guildPoints = 0;
    let compass = 0;
    let tablet = 0;
    let gear = 0;

    for (const defId of city.builtCardDefIds) {
      const def = getSwCardDef(defId);
      if (!def) continue;
      const eff = def.effect;

      if (eff.kind === 'vp') {
        civilianPoints += eff.points;
      } else if (eff.kind === 'science') {
        if (eff.symbol === 'compass') compass += 1;
        else if (eff.symbol === 'tablet') tablet += 1;
        else gear += 1;
      } else if (eff.kind === 'coins_and_vp_own_color') {
        commercialPoints +=
          countCardsOfColor(city, eff.targetColor) * eff.vpPerCard;
      } else if (eff.kind === 'coins_and_vp_own_wonders') {
        commercialPoints += city.wonderStagesBuilt * eff.vpPerStage;
      } else if (eff.kind === 'guild_neighbors_color') {
        guildPoints +=
          (countCardsOfColor(leftCity, eff.targetColor) +
            countCardsOfColor(rightCity, eff.targetColor)) *
          eff.vpPerCard;
      } else if (eff.kind === 'guild_builders') {
        guildPoints +=
          city.wonderStagesBuilt +
          leftCity.wonderStagesBuilt +
          rightCity.wonderStagesBuilt;
      } else if (eff.kind === 'guild_decorators') {
        if (city.wonderStagesBuilt >= stages.length) {
          guildPoints += 7;
        }
      } else if (eff.kind === 'guild_scientists') {
        scienceJokers += 1;
      } else if (eff.kind === 'guild_shipowners') {
        guildPoints +=
          countCardsOfColor(city, 'brown') +
          countCardsOfColor(city, 'grey') +
          countCardsOfColor(city, 'purple');
      }
    }

    inputs[pid] = {
      playerId: pid,
      wonderId: city.wonderId,
      wonderSide: city.wonderSide,
      wonderPoints,
      coins: city.coins,
      militaryPoints,
      militaryTokens: { ...city.militaryTokens },
      civilianPoints,
      commercialPoints,
      science: {
        mode: 'symbols',
        compass,
        tablet,
        gear,
        jokers: scienceJokers,
        directPoints: 0,
      },
      guildPoints,
    };
  }

  return evaluateSevenWondersGame(state.seatOrder, inputs);
}
