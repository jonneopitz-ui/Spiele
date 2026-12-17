import { createId } from '../../core/db';
import {
  getRoleDef,
  isWolfPackRole,
} from './roles';
import type {
  WerwolfConfig,
  WerwolfDeathCause,
  WerwolfDeathEvent,
  WerwolfFaction,
  WerwolfGameState,
  WerwolfNightStep,
  WerwolfPhase,
  WerwolfRoleId,
  WerwolfWinnerInfo,
} from './types';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getEffectiveFaction(
  playerId: string,
  state: WerwolfGameState,
  config: WerwolfConfig
): WerwolfFaction {
  if (state.infectedIds.includes(playerId)) return 'werwolf';
  const roleId = state.roles[playerId];
  if (!roleId) return 'dorf';
  if (roleId === 'engel' && state.dayNumber > 1) return 'dorf';
  return getRoleDef(roleId, config.customRoles).faction;
}

export function isPlayerInWolfPack(
  playerId: string,
  state: WerwolfGameState
): boolean {
  if (state.infectedIds.includes(playerId)) return true;
  const roleId = state.roles[playerId];
  return roleId ? isWolfPackRole(roleId) : false;
}

export function getDeathCauseLabel(cause: WerwolfDeathCause): string {
  switch (cause) {
    case 'werwolf':
      return 'Von den Werwölfen gefressen';
    case 'grosser_boeser_wolf':
      return 'Vom Großen Bösen Wolf gefressen';
    case 'weisser_werwolf':
      return 'Vom Weißen Werwolf gerissen';
    case 'hexe_gift':
      return 'Vom Gifttrank der Hexe vergiftet';
    case 'bettmatratze_mitgestorben':
      return 'Bei der Übernachtung mitgestorben';
    case 'lynch':
      return 'Vom Dorf gelyncht';
    case 'jaeger':
      return 'Vom letzten Schuss (Jäger:in) getroffen';
    case 'liebeskummer':
      return 'An Liebeskummer gestorben';
  }
}

/**
 * Builds the ordered list of night wake-up steps for a given night.
 * Dead special roles stay in the queue as `isDecoy: true` so nobody can tell by the rhythm who died!
 */
export function buildNightSteps(
  state: WerwolfGameState,
  config: WerwolfConfig,
  nightNumber: number
): WerwolfNightStep[] {
  const steps: WerwolfNightStep[] = [];
  const allActive = state.activePlayerIds;
  const aliveSet = new Set(state.aliveIds);

  const hasRoleInMatch = (roleId: WerwolfRoleId) =>
    allActive.some((pid) => state.roles[pid] === roleId);
  const aliveHolders = (roleId: WerwolfRoleId) =>
    state.aliveIds.filter((pid) => state.roles[pid] === roleId);

  // 1. Amor (Night 1 only)
  if (nightNumber === 1 && hasRoleInMatch('amor')) {
    const actors = aliveHolders('amor');
    steps.push({
      id: `n${nightNumber}-amor`,
      kind: 'amor',
      title: 'Amor',
      subtitle: 'Verkuppelt zwei Personen als Verliebte.',
      speechWake: 'Amor wacht auf und wählt zwei Verliebte.',
      speechSleep: 'Amor schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 2. Beschützer:in (every night)
  if (hasRoleInMatch('beschuetzer')) {
    const actors = aliveHolders('beschuetzer');
    steps.push({
      id: `n${nightNumber}-beschuetzer`,
      kind: 'beschuetzer',
      title: 'Beschützer:in',
      subtitle: 'Schützt eine Person vor Werwolf-Angriffen (nicht 2× in Folge dieselbe).',
      speechWake: 'Beschützerin oder Beschützer wacht auf und wählt eine Person, die geschützt wird.',
      speechSleep: 'Beschützerin oder Beschützer schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 3. Bettmatratze (every night)
  if (hasRoleInMatch('bettmatratze')) {
    const actors = aliveHolders('bettmatratze');
    steps.push({
      id: `n${nightNumber}-bettmatratze`,
      kind: 'bettmatratze',
      title: 'Bettmatratze',
      subtitle: 'Wählt jede Nacht bei jemand anderem ihren Schlafplatz.',
      speechWake: 'Die Bettmatratze wacht auf und sucht sich einen Schlafplatz.',
      speechSleep: 'Die Bettmatratze schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 4. Werwölfe (every night) — Blinzelmädchen may peek ONLY here!
  const aliveWolves = state.aliveIds.filter((pid) =>
    isPlayerInWolfPack(pid, state)
  );
  const hasBlinzelAlive = aliveHolders('blinzelmaedchen').length > 0;
  steps.push({
    id: `n${nightNumber}-werwoelfe`,
    kind: 'werwoelfe',
    title: 'Werwölfe',
    subtitle: hasBlinzelAlive
      ? 'Wählen gemeinsam ein Opfer. (Hinweis: Das Blinzelmädchen darf NUR jetzt blinzeln!)'
      : 'Wählen gemeinsam ein Opfer aus dem Dorf.',
    speechWake: 'Die Werwölfe wachen auf und wählen gemeinsam ein Opfer.',
    speechSleep: 'Die Werwölfe schlafen wieder ein.',
    actorIds: aliveWolves,
    isDecoy: aliveWolves.length === 0,
    blinzelAllowed: true,
  });

  // 5. Urwolf (if in game & infection not yet used)
  if (hasRoleInMatch('urwolf') && !state.urwolfUsed) {
    const actors = aliveHolders('urwolf');
    steps.push({
      id: `n${nightNumber}-urwolf`,
      kind: 'urwolf',
      title: 'Urwolf',
      subtitle: 'Darf das Wolfsopfer einmalig infizieren statt es zu töten.',
      speechWake: 'Der Urwolf wacht auf und entscheidet, ob das Opfer infiziert wird.',
      speechSleep: 'Der Urwolf schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 6. Großer Böser Wolf (while no wolf-pack member has died)
  const anyWolfDead = state.deadIds.some((pid) => isPlayerInWolfPack(pid, state));
  if (hasRoleInMatch('grosser_boeser_wolf') && !anyWolfDead) {
    const actors = aliveHolders('grosser_boeser_wolf');
    steps.push({
      id: `n${nightNumber}-gbw`,
      kind: 'grosser_boeser_wolf',
      title: 'Großer Böser Wolf',
      subtitle: 'Darf ein zweites Opfer wählen, solange kein Werwolf gestorben ist.',
      speechWake: 'Der Große Böse Wolf wacht auf und wählt ein zweites Opfer.',
      speechSleep: 'Der Große Böse Wolf schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 7. Weißer Werwolf (every 2nd night: Night 2, 4, 6...)
  if (nightNumber % 2 === 0 && hasRoleInMatch('weisser_werwolf')) {
    const actors = aliveHolders('weisser_werwolf');
    steps.push({
      id: `n${nightNumber}-weiss`,
      kind: 'weisser_werwolf',
      title: 'Weißer Werwolf',
      subtitle: 'Darf in jeder zweiten Nacht einen anderen Werwolf fressen (optional).',
      speechWake: 'Der Weiße Werwolf wacht auf.',
      speechSleep: 'Der Weiße Werwolf schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 8. Seher:in (every night)
  if (hasRoleInMatch('seherin')) {
    const actors = aliveHolders('seherin');
    steps.push({
      id: `n${nightNumber}-seherin`,
      kind: 'seherin',
      title: 'Seher:in',
      subtitle: 'Deckt die Rolle einer lebenden Person auf.',
      speechWake: 'Seherin oder Seher wacht auf und betrachtet eine Person.',
      speechSleep: 'Seherin oder Seher schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 9. Hexe (every night — single-use heal & poison, never refills)
  if (hasRoleInMatch('hexe')) {
    const actors = aliveHolders('hexe');
    steps.push({
      id: `n${nightNumber}-hexe`,
      kind: 'hexe',
      title: 'Hexe',
      subtitle: 'Sieht das Werwolf-Opfer; kann einmalig heilen und/oder vergiften.',
      speechWake: 'Die Hexe wacht auf und prüft ihre Tränke.',
      speechSleep: 'Die Hexe schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 10. Goethe (every night — enchants 1 or 2 players forever in rhymes!)
  if (hasRoleInMatch('goethe')) {
    const actors = aliveHolders('goethe');
    const count = config.goetheTargetsPerNight;
    steps.push({
      id: `n${nightNumber}-goethe`,
      kind: 'goethe',
      title: 'Goethe',
      subtitle: `Verzaubert ${count} ${count === 1 ? 'Person' : 'Personen'} (spricht ab sofort für immer in Reimen!).`,
      speechWake: `Goethe wacht auf und verzaubert ${count === 1 ? 'eine Person' : 'zwei Personen'}.`,
      speechSleep: 'Goethe schläft wieder ein.',
      actorIds: actors,
      isDecoy: actors.length === 0,
    });
  }

  // 11. Custom Roles with night wake-ups
  for (const custom of config.customRoles) {
    if (!hasRoleInMatch(custom.id)) continue;
    if (custom.wakeFrequency === 'never') continue;
    if (custom.wakeFrequency === 'night1' && nightNumber !== 1) continue;
    const actors = allActive.filter(
      (pid) => state.roles[pid] === custom.id && aliveSet.has(pid)
    );
    steps.push({
      id: `n${nightNumber}-custom-${custom.id}`,
      kind: 'custom',
      title: custom.name,
      subtitle: custom.wakePrompt || custom.description,
      speechWake: `${custom.name} wacht auf.`,
      speechSleep: `${custom.name} schläft wieder ein.`,
      actorIds: actors,
      isDecoy: actors.length === 0,
      customRoleId: custom.id,
    });
  }

  return steps;
}

/**
 * Deals roles randomly to all active players (excluding narrator if narrator is in match.playerIds)
 * and creates the initial lobby state.
 */
export function createInitialWerwolfState(
  matchPlayerIds: string[],
  config: WerwolfConfig
): WerwolfGameState {
  const activePlayerIds =
    config.playMode === 'host' && config.narratorPlayerId
      ? matchPlayerIds.filter((pid) => pid !== config.narratorPlayerId)
      : [...matchPlayerIds];

  // Build role pool from config.roleCounts
  const pool: WerwolfRoleId[] = [];
  for (const [roleId, count] of Object.entries(config.roleCounts)) {
    const n = Math.max(0, Math.floor(count));
    for (let i = 0; i < n; i++) {
      pool.push(roleId);
    }
  }

  // Normalize pool size to exact activePlayerIds.length
  while (pool.length < activePlayerIds.length) {
    pool.push('dorfbewohner');
  }
  const trimmedPool = shuffleArray(pool).slice(0, activePlayerIds.length);

  const roles: Record<string, WerwolfRoleId> = {};
  activePlayerIds.forEach((pid, idx) => {
    roles[pid] = trimmedPool[idx] ?? 'dorfbewohner';
  });

  return {
    phase: 'lobby',
    nightNumber: 0,
    dayNumber: 0,
    activePlayerIds,
    roles,
    infectedIds: [],
    aliveIds: [...activePlayerIds],
    deadIds: [],
    deathCauses: {},
    diedInNight: {},
    lovers: null,
    mayorId: null,
    enchantedIds: [],
    hexeHealUsed: false,
    hexePoisonUsed: false,
    urwolfUsed: false,
    baumShieldUsed: false,
    lastBeschuetzerTargetId: null,
    lastBettmatratzeHostId: null,
    nightSteps: [],
    nightStepIndex: 0,
    currentNight: {},
    lastMorningDeaths: [],
    pendingHunterId: null,
    pendingMayorSuccessionFromId: null,
    returnPhaseAfterReaction: 'day_discussion',
    deviceClaims: {},
    chronicle: [
      {
        id: createId(),
        phaseLabel: 'Start',
        timestamp: Date.now(),
        summary: `Partie mit ${activePlayerIds.length} Spieler:innen gestartet (${
          config.playMode === 'host' ? 'Mit Erzähler:in' : 'Ohne Erzähler:in'
        }).`,
      },
    ],
    winner: null,
  };
}

export function startNextNight(
  state: WerwolfGameState,
  config: WerwolfConfig
): WerwolfGameState {
  const nextNightNumber = state.nightNumber + 1;
  const steps = buildNightSteps(state, config, nextNightNumber);
  return {
    ...state,
    phase: 'night',
    nightNumber: nextNightNumber,
    nightSteps: steps,
    nightStepIndex: 0,
    currentNight: {},
    lastMorningDeaths: [],
  };
}

/**
 * Checks all victory conditions in priority order.
 */
export function evaluateWerwolfWinner(
  state: WerwolfGameState,
  config: WerwolfConfig,
  lynchedDay1Id?: string
): WerwolfWinnerInfo | null {
  // 1. Engel wins immediately if lynched on Day 1
  if (
    lynchedDay1Id &&
    state.dayNumber === 1 &&
    state.roles[lynchedDay1Id] === 'engel'
  ) {
    return {
      faction: 'engel',
      title: 'Der Engel gewinnt!',
      subtitle: 'Direkt an Tag 1 vom Dorf gelyncht – perfekter Plan!',
      winnerIds: [lynchedDay1Id],
    };
  }

  const alive = state.aliveIds;

  // 2. Mixed Lovers couple wins alone when only the two of them remain alive
  if (state.lovers && alive.length === 2) {
    const [a, b] = state.lovers;
    if (alive.includes(a) && alive.includes(b)) {
      const fA = getEffectiveFaction(a, state, config);
      const fB = getEffectiveFaction(b, state, config);
      if (fA !== fB) {
        return {
          faction: 'verliebte',
          title: 'Das Liebespaar gewinnt!',
          subtitle: 'Die beiden Verliebten aus verschiedenen Lagern überleben gemeinsam.',
          winnerIds: [a, b],
        };
      }
    }
  }

  // 3. Weißer Werwolf wins solo if he is the last survivor
  if (alive.length === 1 && state.roles[alive[0]] === 'weisser_werwolf') {
    return {
      faction: 'weisser_werwolf',
      title: 'Der Weiße Werwolf gewinnt!',
      subtitle: 'Allein im Dorf überlebt – weder Mensch noch Rudel blieb übrig.',
      winnerIds: [alive[0]],
    };
  }

  // 4. Goethe wins if alive and ALL other living players are enchanted!
  const aliveGoethe = alive.find((pid) => state.roles[pid] === 'goethe');
  if (aliveGoethe) {
    const others = alive.filter((pid) => pid !== aliveGoethe);
    if (
      others.length > 0 &&
      others.every((pid) => state.enchantedIds.includes(pid))
    ) {
      return {
        faction: 'goethe',
        title: 'Goethe gewinnt!',
        subtitle: 'Das ganze lebende Dorf spricht nur noch in Reimen!',
        winnerIds: [aliveGoethe],
      };
    }
  }

  // Count wolf-pack members (regular wolves + infected; white wolf counts as wolf-pack until solo)
  const aliveWolves = alive.filter((pid) => isPlayerInWolfPack(pid, state));
  const aliveNonWolves = alive.filter((pid) => !isPlayerInWolfPack(pid, state));

  // 5. Dorf wins when NO wolves remain (and Goethe isn't still threatening—if Goethe is alive with villagers, game continues!)
  if (aliveWolves.length === 0 && !aliveGoethe) {
    const dorfWinners = state.activePlayerIds.filter((pid) => {
      if (state.infectedIds.includes(pid)) return false;
      const roleId = state.roles[pid];
      if (!roleId) return false;
      if (roleId === 'engel') return state.dayNumber > 1;
      return getRoleDef(roleId, config.customRoles).faction === 'dorf';
    });
    return {
      faction: 'dorf',
      title: 'Das Dorf gewinnt!',
      subtitle: 'Alle Werwölfe wurden enttarnt und beseitigt.',
      winnerIds: dorfWinners,
    };
  }

  // 6. Werwölfe win when wolves >= non-wolves (and no solo threat blocks them, e.g. white wolf is only wolf)
  if (aliveWolves.length > 0 && aliveNonWolves.length === 0) {
    // Check if ONLY white wolf survived (already caught above) or mixed wolves remain
    const nonWhiteWolves = aliveWolves.filter(
      (pid) => state.roles[pid] !== 'weisser_werwolf'
    );
    if (nonWhiteWolves.length > 0) {
      const allWolvesInMatch = state.activePlayerIds.filter(
        (pid) =>
          isPlayerInWolfPack(pid, state) &&
          state.roles[pid] !== 'weisser_werwolf'
      );
      return {
        faction: 'werwolf',
        title: 'Die Werwölfe gewinnen!',
        subtitle: 'Das Rudel hat das Dorf vollständig übernommen.',
        winnerIds: allWolvesInMatch,
      };
    }
  }

  // Also standard majority victory for Werwölfe when wolves >= non-wolves and no witch poison/hunter/goethe left
  if (
    aliveWolves.length > 0 &&
    aliveWolves.length >= aliveNonWolves.length &&
    !aliveGoethe &&
    !alive.some((pid) => state.roles[pid] === 'weisser_werwolf')
  ) {
    const allWolvesInMatch = state.activePlayerIds.filter(
      (pid) =>
        isPlayerInWolfPack(pid, state) &&
        state.roles[pid] !== 'weisser_werwolf'
    );
    return {
      faction: 'werwolf',
      title: 'Die Werwölfe gewinnen!',
      subtitle: 'Die Werwölfe sind in der Überzahl – das Dorf ist machtlos.',
      winnerIds: allWolvesInMatch,
    };
  }

  return null;
}

/**
 * Applies a set of deaths + automatic Lovers heartbreak chain reaction,
 * and checks for pending Jäger:in shot & Bürgermeister:in succession!
 */
export function applyDeathsAndReactions(
  state: WerwolfGameState,
  config: WerwolfConfig,
  initialDeaths: { playerId: string; cause: WerwolfDeathCause }[],
  phaseLabel: string,
  cycleNumber: number,
  returnPhase: WerwolfPhase,
  lynchedDay1Id?: string
): { nextState: WerwolfGameState; appliedDeaths: WerwolfDeathEvent[] } {
  const aliveSet = new Set(state.aliveIds);
  const deadIds = [...state.deadIds];
  const deathCauses = { ...state.deathCauses };
  const diedInNight = { ...state.diedInNight };
  const applied: WerwolfDeathEvent[] = [];

  const killOne = (playerId: string, cause: WerwolfDeathCause) => {
    if (!aliveSet.has(playerId)) return;
    aliveSet.delete(playerId);
    deadIds.push(playerId);
    deathCauses[playerId] = cause;
    diedInNight[playerId] = cycleNumber;
    applied.push({
      playerId,
      cause,
      nightOrDay: phaseLabel,
      revealedRoleId: config.revealRoleOnDeath
        ? state.roles[playerId]
        : undefined,
    });
  };

  for (const d of initialDeaths) {
    killOne(d.playerId, d.cause);
  }

  // Lovers heartbreak chain reaction
  if (state.lovers) {
    const [a, b] = state.lovers;
    const aDead = !aliveSet.has(a);
    const bDead = !aliveSet.has(b);
    if (aDead && !bDead) {
      killOne(b, 'liebeskummer');
    } else if (bDead && !aDead) {
      killOne(a, 'liebeskummer');
    }
  }

  let pendingHunterId = state.pendingHunterId;
  let pendingMayorSuccessionFromId = state.pendingMayorSuccessionFromId;
  let mayorId = state.mayorId;

  for (const ev of applied) {
    if (state.roles[ev.playerId] === 'jaeger') {
      pendingHunterId = ev.playerId;
    }
    if (mayorId === ev.playerId) {
      mayorId = null;
      pendingMayorSuccessionFromId = ev.playerId;
    }
  }

  const nextState: WerwolfGameState = {
    ...state,
    aliveIds: state.aliveIds.filter((pid) => aliveSet.has(pid)),
    deadIds,
    deathCauses,
    diedInNight,
    mayorId,
    pendingHunterId,
    pendingMayorSuccessionFromId,
    returnPhaseAfterReaction: returnPhase,
  };

  // Check Engel Day-1 lynch win BEFORE hunter/mayor reactions
  if (
    lynchedDay1Id &&
    state.dayNumber === 1 &&
    state.roles[lynchedDay1Id] === 'engel'
  ) {
    const winner = evaluateWerwolfWinner(nextState, config, lynchedDay1Id);
    if (winner) {
      return {
        nextState: {
          ...nextState,
          phase: 'finished',
          winner,
          pendingHunterId: null,
          pendingMayorSuccessionFromId: null,
        },
        appliedDeaths: applied,
      };
    }
  }

  // If Hunter died and there are still living targets, resolve Hunter shot first
  if (nextState.pendingHunterId && nextState.aliveIds.length > 0) {
    return {
      nextState: { ...nextState, phase: 'hunter_shot' },
      appliedDeaths: applied,
    };
  }

  // Check victory before asking for Mayor succession
  const winner = evaluateWerwolfWinner(nextState, config);
  if (winner) {
    return {
      nextState: {
        ...nextState,
        phase: 'finished',
        winner,
        pendingMayorSuccessionFromId: null,
      },
      appliedDeaths: applied,
    };
  }

  if (nextState.pendingMayorSuccessionFromId && nextState.aliveIds.length > 0) {
    return {
      nextState: { ...nextState, phase: 'mayor_succession' },
      appliedDeaths: applied,
    };
  }

  return {
    nextState: { ...nextState, phase: returnPhase },
    appliedDeaths: applied,
  };
}

/**
 * Resolves all actions collected during a night according to the exact house rules:
 * - Beschützer:in blocks wolf attacks on protected player.
 * - Baum survives its 1st werewolf attack (shield consumed), dies on 2nd.
 * - Bettmatratze:
 *     - Direct werewolf attacks & Hexe poison on Bettmatratze MISS because she is not home!
 *     - If her chosen sleep-host dies (by wolves OR Hexe poison), Bettmatratze dies too!
 *     - Sleeping at a werewolf's house is safe unless that werewolf gets killed!
 *     - If Hexe heals her sleep-host, BOTH survive!
 * - Urwolf: 1x infects wolf victim instead of killing.
 * - Hexe: 1x heal (saves wolf victim), 1x poison (kills target unless target is away Bettmatratze).
 * - Goethe: permanently adds target(s) to enchantedIds.
 */
export function resolveNightPhase(
  state: WerwolfGameState,
  config: WerwolfConfig,
  nameLookup: (pid: string) => string
): { nextState: WerwolfGameState; morningDeaths: WerwolfDeathEvent[]; summary: string } {
  const act = state.currentNight;
  const aliveSet = new Set(state.aliveIds);
  const secretNotes: string[] = [];

  let lovers = state.lovers;
  if (state.nightNumber === 1 && act.amorPair) {
    lovers = act.amorPair;
    secretNotes.push(
      `Amor verkuppelt ${nameLookup(act.amorPair[0])} & ${nameLookup(act.amorPair[1])}.`
    );
  }

  const protectedId =
    act.beschuetzerTargetId && aliveSet.has(act.beschuetzerTargetId)
      ? act.beschuetzerTargetId
      : null;
  if (protectedId) {
    secretNotes.push(`Beschützer:in schützt ${nameLookup(protectedId)}.`);
  }

  // Alive Bettmatratze & her sleep host this night
  const bettmatratzeId =
    state.aliveIds.find((pid) => state.roles[pid] === 'bettmatratze') ?? null;
  const bettmatratzeHostId =
    bettmatratzeId &&
    act.bettmatratzeHostId &&
    act.bettmatratzeHostId !== bettmatratzeId &&
    aliveSet.has(act.bettmatratzeHostId)
      ? act.bettmatratzeHostId
      : null;
  if (bettmatratzeId && bettmatratzeHostId) {
    secretNotes.push(
      `Bettmatratze (${nameLookup(bettmatratzeId)}) schläft bei ${nameLookup(bettmatratzeHostId)}.`
    );
  }

  let baumShieldUsed = state.baumShieldUsed;
  let urwolfUsed = state.urwolfUsed;
  const infectedIds = [...state.infectedIds];
  let hexeHealUsed = state.hexeHealUsed;
  let hexePoisonUsed = state.hexePoisonUsed;

  const deathQueue: { playerId: string; cause: WerwolfDeathCause }[] = [];
  const markedDead = new Set<string>();

  const queueKill = (pid: string, cause: WerwolfDeathCause) => {
    if (!aliveSet.has(pid) || markedDead.has(pid)) return;
    markedDead.add(pid);
    deathQueue.push({ playerId: pid, cause });
  };

  // Helper to process any werewolf-family attack
  const processWolfAttack = (
    targetId: string,
    cause: 'werwolf' | 'grosser_boeser_wolf' | 'weisser_werwolf',
    canBeHealedByWitch: boolean
  ) => {
    if (!aliveSet.has(targetId)) return;

    // 1. Bettmatratze is NOT home if she sleeps at someone else's place!
    if (targetId === bettmatratzeId && bettmatratzeHostId) {
      secretNotes.push(
        `Angriff auf Bettmatratze (${nameLookup(targetId)}) geht ins Leere – sie war nicht zu Hause!`
      );
      return;
    }

    // 2. Beschützer:in protection blocks wolf attacks
    if (protectedId === targetId) {
      secretNotes.push(
        `Angriff auf ${nameLookup(targetId)} wurde durch Beschützer:in abgewehrt.`
      );
      return;
    }

    // 3. Hexe heal potion (on primary wolf victim)
    if (canBeHealedByWitch && act.hexeHeal && !hexeHealUsed) {
      hexeHealUsed = true;
      secretNotes.push(`Hexe heilt ${nameLookup(targetId)}!`);
      return;
    }

    // 4. Baum absorbs 1st werewolf attack!
    if (state.roles[targetId] === 'baum' && !baumShieldUsed) {
      baumShieldUsed = true;
      secretNotes.push(
        `Baum (${nameLookup(targetId)}) hält den 1. Werwolf-Angriff aus!`
      );
      return;
    }

    queueKill(targetId, cause);
  };

  // Primary Werwolf attack (or Urwolf infection!)
  if (act.wolfTargetId && aliveSet.has(act.wolfTargetId)) {
    if (act.urwolfInfect && !urwolfUsed) {
      urwolfUsed = true;
      if (!infectedIds.includes(act.wolfTargetId)) {
        infectedIds.push(act.wolfTargetId);
      }
      secretNotes.push(
        `Urwolf infiziert ${nameLookup(act.wolfTargetId)} heimlich zum Werwolf!`
      );
    } else {
      secretNotes.push(`Werwölfe greifen ${nameLookup(act.wolfTargetId)} an.`);
      processWolfAttack(act.wolfTargetId, 'werwolf', true);
    }
  }

  // Großer Böser Wolf 2nd victim
  if (act.gbwTargetId && aliveSet.has(act.gbwTargetId)) {
    secretNotes.push(`Großer Böser Wolf greift ${nameLookup(act.gbwTargetId)} an.`);
    processWolfAttack(act.gbwTargetId, 'grosser_boeser_wolf', false);
  }

  // Weißer Werwolf (even nights)
  if (act.whiteWolfTargetId && aliveSet.has(act.whiteWolfTargetId)) {
    secretNotes.push(`Weißer Werwolf greift ${nameLookup(act.whiteWolfTargetId)} an.`);
    processWolfAttack(act.whiteWolfTargetId, 'weisser_werwolf', false);
  }

  // Hexe Poison potion (never refills; misses Bettmatratze if not home, kills both if used on her host!)
  if (act.hexePoisonTargetId && !hexePoisonUsed && aliveSet.has(act.hexePoisonTargetId)) {
    hexePoisonUsed = true;
    if (act.hexePoisonTargetId === bettmatratzeId && bettmatratzeHostId) {
      secretNotes.push(
        `Hexen-Gifttrank auf Bettmatratze (${nameLookup(act.hexePoisonTargetId)}) geht ins Leere – nicht zu Hause!`
      );
    } else {
      secretNotes.push(`Hexe vergiftet ${nameLookup(act.hexePoisonTargetId)}.`);
      queueKill(act.hexePoisonTargetId, 'hexe_gift');
    }
  }

  // Bettmatratze collateral death: if her sleep-host dies (by wolves OR witch poison!), she dies too!
  if (bettmatratzeId && bettmatratzeHostId && markedDead.has(bettmatratzeHostId)) {
    secretNotes.push(
      `Bettmatratze (${nameLookup(bettmatratzeId)}) stirbt bei ${nameLookup(bettmatratzeHostId)} mit!`
    );
    queueKill(bettmatratzeId, 'bettmatratze_mitgestorben');
  }

  // Goethe permanent enchantments
  const enchantedIds = [...state.enchantedIds];
  if (act.goetheTargetIds && act.goetheTargetIds.length > 0) {
    const newlyEnchanted: string[] = [];
    for (const tid of act.goetheTargetIds) {
      if (aliveSet.has(tid) && !enchantedIds.includes(tid)) {
        enchantedIds.push(tid);
        newlyEnchanted.push(nameLookup(tid));
      }
    }
    if (newlyEnchanted.length > 0) {
      secretNotes.push(
        `Goethe verzaubert dauerhaft: ${newlyEnchanted.join(', ')}.`
      );
    }
  }

  if (act.seherinTargetId) {
    const inspectedRole = state.roles[act.seherinTargetId];
    secretNotes.push(
      `Seher:in prüft ${nameLookup(act.seherinTargetId)} (${
        inspectedRole ? getRoleDef(inspectedRole, config.customRoles).name : '?'
      }).`
    );
  }

  const nextDayNumber = state.dayNumber + 1;
  const intermediateState: WerwolfGameState = {
    ...state,
    dayNumber: nextDayNumber,
    lovers,
    infectedIds,
    enchantedIds,
    hexeHealUsed,
    hexePoisonUsed,
    urwolfUsed,
    baumShieldUsed,
    lastBeschuetzerTargetId: protectedId,
    lastBettmatratzeHostId: bettmatratzeHostId,
    currentNight: {},
  };

  const phaseLabel = `Nacht ${state.nightNumber}`;
  const { nextState, appliedDeaths } = applyDeathsAndReactions(
    intermediateState,
    config,
    deathQueue,
    phaseLabel,
    state.nightNumber,
    'morning'
  );

  const publicSummary =
    appliedDeaths.length === 0
      ? `Nacht ${state.nightNumber}: Das Dorf erwacht friedlich – niemand ist gestorben!`
      : `Nacht ${state.nightNumber}: ${appliedDeaths
          .map((d) => nameLookup(d.playerId))
          .join(', ')} ${appliedDeaths.length === 1 ? 'ist' : 'sind'} gestorben.`;

  const withLog: WerwolfGameState = {
    ...nextState,
    lastMorningDeaths: appliedDeaths,
    chronicle: [
      ...nextState.chronicle,
      {
        id: createId(),
        phaseLabel,
        timestamp: Date.now(),
        summary: publicSummary,
        secretDetail: secretNotes.join(' '),
      },
    ],
  };

  return {
    nextState: withLog,
    morningDeaths: appliedDeaths,
    summary: publicSummary,
  };
}

/**
 * Resolves the daytime Lynch vote (or "Niemanden lynchen").
 */
export function resolveDayLynch(
  state: WerwolfGameState,
  config: WerwolfConfig,
  targetId: string | null,
  nameLookup: (pid: string) => string
): { nextState: WerwolfGameState; deaths: WerwolfDeathEvent[]; summary: string } {
  const phaseLabel = `Tag ${state.dayNumber}`;
  if (!targetId) {
    const summary = `${phaseLabel}: Das Dorf einigt sich – heute wird niemand gelyncht.`;
    const nextState: WerwolfGameState = {
      ...state,
      chronicle: [
        ...state.chronicle,
        {
          id: createId(),
          phaseLabel,
          timestamp: Date.now(),
          summary,
        },
      ],
    };
    return { nextState: startNextNight(nextState, config), deaths: [], summary };
  }

  const { nextState, appliedDeaths } = applyDeathsAndReactions(
    state,
    config,
    [{ playerId: targetId, cause: 'lynch' }],
    phaseLabel,
    state.dayNumber,
    'night',
    targetId
  );

  const summary = `${phaseLabel}: Das Dorf lyncht ${nameLookup(targetId)}${
    appliedDeaths.length > 1
      ? ` (zudem gestorben: ${appliedDeaths
          .slice(1)
          .map((d) => nameLookup(d.playerId))
          .join(', ')})`
      : ''
  }.`;

  let finalState: WerwolfGameState = {
    ...nextState,
    chronicle: [
      ...nextState.chronicle,
      {
        id: createId(),
        phaseLabel,
        timestamp: Date.now(),
        summary,
      },
    ],
  };

  // If no pending reaction & not finished, smoothly transition into next night
  if (finalState.phase === 'night') {
    finalState = startNextNight(finalState, config);
  }

  return { nextState: finalState, deaths: appliedDeaths, summary };
}

/**
 * Resolves the Jäger:in revenge shot.
 */
export function resolveHunterShot(
  state: WerwolfGameState,
  config: WerwolfConfig,
  targetId: string,
  nameLookup: (pid: string) => string
): WerwolfGameState {
  const hunterName = state.pendingHunterId
    ? nameLookup(state.pendingHunterId)
    : 'Jäger:in';
  const cleared: WerwolfGameState = {
    ...state,
    pendingHunterId: null,
  };

  const { nextState, appliedDeaths } = applyDeathsAndReactions(
    cleared,
    config,
    [{ playerId: targetId, cause: 'jaeger' }],
    `Letzter Schuss (Jäger:in)`,
    Math.max(1, state.nightNumber),
    state.returnPhaseAfterReaction
  );

  let finalState: WerwolfGameState = {
    ...nextState,
    chronicle: [
      ...nextState.chronicle,
      {
        id: createId(),
        phaseLabel: 'Jäger:in',
        timestamp: Date.now(),
        summary: `${hunterName} schießt im letzten Moment auf ${nameLookup(targetId)}${
          appliedDeaths.length > 1
            ? ` (nimmt außerdem ${appliedDeaths
                .slice(1)
                .map((d) => nameLookup(d.playerId))
                .join(', ')} mit)`
            : ''
        }.`,
      },
    ],
  };

  if (finalState.phase === 'night') {
    finalState = startNextNight(finalState, config);
  }
  return finalState;
}

/**
 * Resolves Bürgermeister:in succession after death.
 */
export function resolveMayorSuccession(
  state: WerwolfGameState,
  config: WerwolfConfig,
  successorId: string | null,
  nameLookup: (pid: string) => string
): WerwolfGameState {
  let nextState: WerwolfGameState = {
    ...state,
    mayorId: successorId,
    pendingMayorSuccessionFromId: null,
    phase: state.returnPhaseAfterReaction,
    chronicle: [
      ...state.chronicle,
      {
        id: createId(),
        phaseLabel: 'Bürgermeister:in',
        timestamp: Date.now(),
        summary: successorId
          ? `${nameLookup(successorId)} übernimmt das Bürgermeister:innen-Amt.`
          : 'Das Bürgermeister:innen-Amt bleibt vorerst unbesetzt.',
      },
    ],
  };

  if (nextState.phase === 'night') {
    nextState = startNextNight(nextState, config);
  }
  return nextState;
}
