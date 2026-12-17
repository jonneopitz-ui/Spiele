import { createId } from '../../core/db';
import {
  CODENAMES_GERMAN_WORDS,
  loadRecentCodenamesWords,
  recordRecentCodenamesWords,
} from './wordlist';
import type {
  ClassicCardColor,
  CodenamesAssignments,
  CodenamesBoardSize,
  CodenamesCard,
  CodenamesClueRecord,
  CodenamesConfig,
  CodenamesGameState,
  CodenamesGuessLog,
  CodenamesTeam,
  CodenamesVariant,
  DuetSide,
  DuetSideColor,
} from './types';

// Unambiguous alphabet (no 0/O/1/I) for clean train/offline seed codes!
const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeSeedCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/0/g, 'O')
    .replace(/1/g, 'I')
    .slice(0, 4);
}

export function generateRandomSeedCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)];
  }
  return code;
}

/** Deterministic string hash (FNV-1a 32-bit) */
function hashSeedString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Mulberry32 deterministic PRNG */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deterministically picks board words for a given seedCode + variant + boardSize + customWords.
 * Two phones offline entering the same 4-character code get 100% IDENTICAL words & keycards!
 */
function pickDeterministicWords(
  seedCode: string,
  variant: CodenamesVariant,
  boardSize: CodenamesBoardSize,
  customWords: string[]
): { words: string[]; rng: () => number } {
  const totalCards = boardSize * boardSize;
  const rng = createSeededRng(
    hashSeedString(`CN-v1|${seedCode}|${variant}|${boardSize}`)
  );

  const baseSet = new Set(CODENAMES_GERMAN_WORDS.map((w) => w.toLowerCase()));
  const extraCustom = Array.from(
    new Set(customWords.map((w) => w.trim()).filter((w) => w.length >= 2))
  )
    .filter((w) => !baseSet.has(w.toLowerCase()))
    .sort((a, b) => a.localeCompare(b, 'de'));

  const shuffledCustom = seededShuffle(extraCustom, rng);
  const shuffledBase = seededShuffle(CODENAMES_GERMAN_WORDS, rng);

  const customQuota = Math.min(
    shuffledCustom.length,
    Math.floor(totalCards * 0.4)
  );
  const picked = [
    ...shuffledCustom.slice(0, customQuota),
    ...shuffledBase.slice(0, totalCards - customQuota),
  ];

  return { words: seededShuffle(picked, rng), rng };
}

/**
 * Generates a fresh 4-char seed code that minimizes overlap with recently played words!
 */
export function generateFreshAntiRepeatSeed(
  variant: CodenamesVariant,
  boardSize: CodenamesBoardSize,
  customWords: string[]
): string {
  const recent = new Set(loadRecentCodenamesWords());
  let bestCode = generateRandomSeedCode();
  if (recent.size === 0) return bestCode;

  let bestOverlap = Infinity;
  for (let i = 0; i < 8; i++) {
    const cand = i === 0 ? bestCode : generateRandomSeedCode();
    const { words } = pickDeterministicWords(cand, variant, boardSize, customWords);
    const overlap = words.reduce((acc, w) => acc + (recent.has(w) ? 1 : 0), 0);
    if (overlap < bestOverlap) {
      bestOverlap = overlap;
      bestCode = cand;
      if (overlap === 0) break;
    }
  }
  return bestCode;
}

export function buildDefaultAssignments(
  playerIds: string[],
  variant: CodenamesVariant
): CodenamesAssignments {
  const empty: CodenamesAssignments = {
    redSpymasterIds: [],
    redOperativeIds: [],
    blueSpymasterIds: [],
    blueOperativeIds: [],
    sideAIds: [],
    sideBIds: [],
  };

  if (variant === 'duet') {
    playerIds.forEach((pid, idx) => {
      if (idx % 2 === 0) empty.sideAIds.push(pid);
      else empty.sideBIds.push(pid);
    });
    return empty;
  }

  const red: string[] = [];
  const blue: string[] = [];
  playerIds.forEach((pid, idx) => {
    if (idx % 2 === 0) red.push(pid);
    else blue.push(pid);
  });

  if (red.length > 0) {
    empty.redSpymasterIds.push(red[0]);
    empty.redOperativeIds.push(...red.slice(1));
  }
  if (blue.length > 0) {
    empty.blueSpymasterIds.push(blue[0]);
    empty.blueOperativeIds.push(...blue.slice(1));
  }
  return empty;
}

/**
 * Generates a complete, deterministic Codenames board & initial game state from config.
 */
export function createInitialCodenamesState(
  playerIds: string[],
  config: CodenamesConfig
): CodenamesGameState {
  const seedCode =
    normalizeSeedCode(config.offlineSeedCode).length === 4
      ? normalizeSeedCode(config.offlineSeedCode)
      : generateFreshAntiRepeatSeed(
          config.variant,
          config.boardSize,
          config.customWords
        );

  const { words, rng } = pickDeterministicWords(
    seedCode,
    config.variant,
    config.boardSize,
    config.customWords
  );

  recordRecentCodenamesWords(words);

  const startingTeam: CodenamesTeam = rng() < 0.5 ? 'red' : 'blue';
  const otherTeam: CodenamesTeam = startingTeam === 'red' ? 'blue' : 'red';
  let cards: CodenamesCard[];

  if (config.variant === 'classic') {
    const startCount = config.boardSize === 5 ? 9 : 6;
    const otherCount = config.boardSize === 5 ? 8 : 5;
    const neutralCount = config.boardSize === 5 ? 7 : 4;

    const colors: ClassicCardColor[] = [
      ...Array<ClassicCardColor>(startCount).fill(startingTeam),
      ...Array<ClassicCardColor>(otherCount).fill(otherTeam),
      ...Array<ClassicCardColor>(neutralCount).fill('neutral'),
      'assassin',
    ];
    const shuffledColors = seededShuffle(colors, rng);

    cards = words.map((word, index) => ({
      index,
      word,
      classicColor: shuffledColors[index],
      revealed: false,
      markedByPlayerIds: [],
    }));
  } else {
    // Official Codenames Duet keycard pair distributions!
    const pairs: [DuetSideColor, DuetSideColor][] =
      config.boardSize === 5
        ? [
            ['green', 'green'],
            ['green', 'green'],
            ['green', 'green'],
            ['green', 'neutral'],
            ['green', 'neutral'],
            ['green', 'neutral'],
            ['green', 'neutral'],
            ['green', 'neutral'],
            ['green', 'assassin'],
            ['neutral', 'green'],
            ['neutral', 'green'],
            ['neutral', 'green'],
            ['neutral', 'green'],
            ['neutral', 'green'],
            ['assassin', 'green'],
            ['assassin', 'assassin'],
            ['assassin', 'neutral'],
            ['neutral', 'assassin'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
          ]
        : [
            ['green', 'green'],
            ['green', 'green'],
            ['green', 'neutral'],
            ['green', 'neutral'],
            ['green', 'neutral'],
            ['green', 'assassin'],
            ['neutral', 'green'],
            ['neutral', 'green'],
            ['neutral', 'green'],
            ['assassin', 'green'],
            ['assassin', 'assassin'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
            ['neutral', 'neutral'],
          ];

    const shuffledPairs = seededShuffle(pairs, rng);
    cards = words.map((word, index) => ({
      index,
      word,
      duetColorA: shuffledPairs[index][0],
      duetColorB: shuffledPairs[index][1],
      revealed: false,
      markedByPlayerIds: [],
    }));
  }

  const duetTurnsTotal =
    config.duetTurnsTotal || (config.boardSize === 5 ? 9 : 7);

  return {
    seedCode,
    phase: 'playing',
    variant: config.variant,
    boardSize: config.boardSize,
    cards,
    startingTeam,
    activeTurn: config.variant === 'classic' ? startingTeam : 'A',
    turnNumber: 1,
    duetTurnsTotal,
    duetTurnsLeft: duetTurnsTotal,
    currentClue: null,
    currentTurnGuesses: [],
    clueHistory: [],
    assignments: buildDefaultAssignments(playerIds, config.variant),
    winner: null,
  };
}

export function getClassicRemainingCounts(cards: CodenamesCard[]): {
  red: number;
  blue: number;
} {
  let red = 0;
  let blue = 0;
  for (const c of cards) {
    if (c.revealed) continue;
    if (c.classicColor === 'red') red += 1;
    else if (c.classicColor === 'blue') blue += 1;
  }
  return { red, blue };
}

export function getDuetProgress(cards: CodenamesCard[]): {
  found: number;
  total: number;
  remainingA: number;
  remainingB: number;
} {
  let found = 0;
  let total = 0;
  let remainingA = 0;
  let remainingB = 0;
  for (const c of cards) {
    const isAnyGreen = c.duetColorA === 'green' || c.duetColorB === 'green';
    if (isAnyGreen) {
      total += 1;
      if (c.revealed) {
        found += 1;
      } else {
        if (c.duetColorA === 'green') remainingA += 1;
        if (c.duetColorB === 'green') remainingB += 1;
      }
    }
  }
  return { found, total, remainingA, remainingB };
}

export function getTeamPlayerIds(
  assignments: CodenamesAssignments,
  team: CodenamesTeam
): string[] {
  return team === 'red'
    ? [...assignments.redSpymasterIds, ...assignments.redOperativeIds]
    : [...assignments.blueSpymasterIds, ...assignments.blueOperativeIds];
}

export function toggleCardMark(
  state: CodenamesGameState,
  cardIndex: number,
  playerId: string
): CodenamesGameState {
  const nextCards = state.cards.map((c) => {
    if (c.index !== cardIndex || c.revealed) return c;
    const prev = c.markedByPlayerIds ?? [];
    const exists = prev.includes(playerId);
    return {
      ...c,
      markedByPlayerIds: exists
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId],
    };
  });
  return { ...state, cards: nextCards };
}

function finalizeTurnRecord(
  state: CodenamesGameState,
  guesses: CodenamesGuessLog[]
): CodenamesClueRecord | null {
  if (!state.currentClue && guesses.length === 0) return null;
  return {
    id: createId(),
    turnNumber: state.turnNumber,
    actor: state.activeTurn,
    spymasterId: state.currentClue?.spymasterId ?? null,
    word: state.currentClue?.word?.trim() || 'Mündlicher Hinweis',
    count: state.currentClue ? state.currentClue.count : null,
    guesses,
    timestamp: Date.now(),
  };
}

export function setTurnClue(
  state: CodenamesGameState,
  word: string,
  count: number | 'unlimited' | null,
  spymasterId?: string | null
): CodenamesGameState {
  return {
    ...state,
    currentClue: {
      word: word.trim(),
      count,
      guessesUsed: state.currentClue?.guessesUsed ?? 0,
      hitsThisTurn: state.currentClue?.hitsThisTurn ?? 0,
      spymasterId: spymasterId ?? null,
    },
  };
}

export function endCurrentTurn(state: CodenamesGameState): {
  nextState: CodenamesGameState;
  closedRecord: CodenamesClueRecord | null;
} {
  if (state.phase !== 'playing') {
    return { nextState: state, closedRecord: null };
  }

  const closedRecord = finalizeTurnRecord(state, state.currentTurnGuesses);
  const nextHistory = closedRecord
    ? [...state.clueHistory, closedRecord]
    : state.clueHistory;

  const cleanCards = state.cards.map((c) =>
    c.markedByPlayerIds && c.markedByPlayerIds.length > 0
      ? { ...c, markedByPlayerIds: [] }
      : c
  );

  if (state.variant === 'classic') {
    const nextTeam: CodenamesTeam = state.activeTurn === 'red' ? 'blue' : 'red';
    return {
      nextState: {
        ...state,
        cards: cleanCards,
        activeTurn: nextTeam,
        turnNumber: state.turnNumber + 1,
        currentClue: null,
        currentTurnGuesses: [],
        clueHistory: nextHistory,
      },
      closedRecord,
    };
  }

  const nextTurnsLeft = Math.max(0, state.duetTurnsLeft - 1);
  const prog = getDuetProgress(cleanCards);
  let nextSide: DuetSide = state.activeTurn === 'A' ? 'B' : 'A';
  if (nextSide === 'A' && prog.remainingA === 0 && prog.remainingB > 0) {
    nextSide = 'B';
  } else if (nextSide === 'B' && prog.remainingB === 0 && prog.remainingA > 0) {
    nextSide = 'A';
  }

  return {
    nextState: {
      ...state,
      cards: cleanCards,
      activeTurn: nextSide,
      turnNumber: state.turnNumber + 1,
      duetTurnsLeft: nextTurnsLeft,
      currentClue: null,
      currentTurnGuesses: [],
      clueHistory: nextHistory,
    },
    closedRecord,
  };
}

export function applyCardGuess(
  state: CodenamesGameState,
  cardIndex: number,
  allPlayerIds: string[],
  guesserId?: string | null
): {
  nextState: CodenamesGameState;
  outcome: 'hit' | 'opponent' | 'neutral' | 'assassin';
  turnEnded: boolean;
  closedRecord: CodenamesClueRecord | null;
} {
  const card = state.cards[cardIndex];
  if (!card || card.revealed || state.phase !== 'playing') {
    return {
      nextState: state,
      outcome: 'neutral',
      turnEnded: false,
      closedRecord: null,
    };
  }

  if (state.variant === 'classic') {
    const activeTeam = state.activeTurn as CodenamesTeam;
    const otherTeam: CodenamesTeam = activeTeam === 'red' ? 'blue' : 'red';
    const color = card.classicColor ?? 'neutral';

    const outcome: 'hit' | 'opponent' | 'neutral' | 'assassin' =
      color === activeTeam
        ? 'hit'
        : color === otherTeam
        ? 'opponent'
        : color === 'assassin'
        ? 'assassin'
        : 'neutral';

    const nextCards = state.cards.map((c) =>
      c.index === cardIndex
        ? {
            ...c,
            revealed: true,
            revealedBy: activeTeam,
            markedByPlayerIds: [],
          }
        : c
    );

    const guessLog: CodenamesGuessLog = {
      word: card.word,
      outcome,
      guesserId: guesserId ?? null,
    };
    const nextGuesses = [...state.currentTurnGuesses, guessLog];
    const nextClue = state.currentClue
      ? {
          ...state.currentClue,
          guessesUsed: state.currentClue.guessesUsed + 1,
          hitsThisTurn:
            state.currentClue.hitsThisTurn + (outcome === 'hit' ? 1 : 0),
        }
      : null;

    if (outcome === 'assassin') {
      const closedRecord = finalizeTurnRecord(
        { ...state, currentClue: nextClue },
        nextGuesses
      );
      const otherLabel = otherTeam === 'red' ? 'Team Rot' : 'Team Blau';
      const activeLabel = activeTeam === 'red' ? 'Team Rot' : 'Team Blau';
      const winnerIds = getTeamPlayerIds(state.assignments, otherTeam);
      return {
        nextState: {
          ...state,
          cards: nextCards,
          phase: 'finished',
          currentClue: null,
          currentTurnGuesses: [],
          clueHistory: closedRecord
            ? [...state.clueHistory, closedRecord]
            : state.clueHistory,
          winner: {
            outcome: otherTeam,
            reason: 'assassin',
            title: `${otherLabel} gewinnt!`,
            subtitle: `${activeLabel} hat den Attentäter („${card.word}“) aufgedeckt!`,
            winnerIds,
            assassinTriggeredBy: activeTeam,
          },
        },
        outcome,
        turnEnded: true,
        closedRecord,
      };
    }

    const rem = getClassicRemainingCounts(nextCards);
    if (rem.red === 0 || rem.blue === 0) {
      const winningTeam: CodenamesTeam = rem.red === 0 ? 'red' : 'blue';
      const winLabel = winningTeam === 'red' ? 'Team Rot' : 'Team Blau';
      const closedRecord = finalizeTurnRecord(
        { ...state, currentClue: nextClue },
        nextGuesses
      );
      return {
        nextState: {
          ...state,
          cards: nextCards,
          phase: 'finished',
          currentClue: null,
          currentTurnGuesses: [],
          clueHistory: closedRecord
            ? [...state.clueHistory, closedRecord]
            : state.clueHistory,
          winner: {
            outcome: winningTeam,
            reason: 'all_found',
            title: `${winLabel} gewinnt!`,
            subtitle: `Alle Begriffe von ${winLabel} wurden erfolgreich aufgedeckt.`,
            winnerIds: getTeamPlayerIds(state.assignments, winningTeam),
          },
        },
        outcome,
        turnEnded: true,
        closedRecord,
      };
    }

    const hitLimitReached =
      nextClue !== null &&
      typeof nextClue.count === 'number' &&
      nextClue.count > 0 &&
      nextClue.guessesUsed >= nextClue.count + 1;

    if (outcome === 'hit' && !hitLimitReached) {
      return {
        nextState: {
          ...state,
          cards: nextCards,
          currentClue: nextClue,
          currentTurnGuesses: nextGuesses,
        },
        outcome,
        turnEnded: false,
        closedRecord: null,
      };
    }

    const closedRecord = finalizeTurnRecord(
      { ...state, currentClue: nextClue },
      nextGuesses
    );
    const cleanCards = nextCards.map((c) =>
      c.markedByPlayerIds && c.markedByPlayerIds.length > 0
        ? { ...c, markedByPlayerIds: [] }
        : c
    );
    return {
      nextState: {
        ...state,
        cards: cleanCards,
        activeTurn: otherTeam,
        turnNumber: state.turnNumber + 1,
        currentClue: null,
        currentTurnGuesses: [],
        clueHistory: closedRecord
          ? [...state.clueHistory, closedRecord]
          : state.clueHistory,
      },
      outcome,
      turnEnded: true,
      closedRecord,
    };
  }

  // ==================== DUET (CO-OP) VARIANT ====================
  const activeClueSide = state.activeTurn as DuetSide;
  const isSuddenDeath = state.duetTurnsLeft <= 0;

  let duetOutcomeColor: DuetSideColor;
  if (isSuddenDeath) {
    if (card.duetColorA === 'green' || card.duetColorB === 'green') {
      duetOutcomeColor = 'green';
    } else if (card.duetColorA === 'assassin' || card.duetColorB === 'assassin') {
      duetOutcomeColor = 'assassin';
    } else {
      duetOutcomeColor = 'neutral';
    }
  } else {
    duetOutcomeColor =
      (activeClueSide === 'A' ? card.duetColorA : card.duetColorB) ?? 'neutral';
  }

  const outcome: 'hit' | 'neutral' | 'assassin' =
    duetOutcomeColor === 'green'
      ? 'hit'
      : duetOutcomeColor === 'assassin'
      ? 'assassin'
      : 'neutral';

  const nextCards = state.cards.map((c) => {
    if (c.index !== cardIndex) return c;
    if (outcome === 'hit' || outcome === 'assassin') {
      return {
        ...c,
        revealed: true,
        revealedBy: activeClueSide,
        markedByPlayerIds: [],
      };
    }
    return {
      ...c,
      duetNeutralByB: activeClueSide === 'A' ? true : c.duetNeutralByB,
      duetNeutralByA: activeClueSide === 'B' ? true : c.duetNeutralByA,
      markedByPlayerIds: [],
    };
  });

  const guessLog: CodenamesGuessLog = {
    word: card.word,
    outcome,
    guesserId: guesserId ?? null,
  };
  const nextGuesses = [...state.currentTurnGuesses, guessLog];
  const nextClue = state.currentClue
    ? {
        ...state.currentClue,
        guessesUsed: state.currentClue.guessesUsed + 1,
        hitsThisTurn:
          state.currentClue.hitsThisTurn + (outcome === 'hit' ? 1 : 0),
      }
    : null;

  if (outcome === 'assassin' || (isSuddenDeath && outcome !== 'hit')) {
    const closedRecord = finalizeTurnRecord(
      { ...state, currentClue: nextClue },
      nextGuesses
    );
    return {
      nextState: {
        ...state,
        cards: nextCards,
        phase: 'finished',
        currentClue: null,
        currentTurnGuesses: [],
        clueHistory: closedRecord
          ? [...state.clueHistory, closedRecord]
          : state.clueHistory,
        winner: {
          outcome: 'duet_loss',
          reason: outcome === 'assassin' ? 'assassin' : 'out_of_turns',
          title: 'Mission gescheitert!',
          subtitle:
            outcome === 'assassin'
              ? `Der Attentäter („${card.word}“) wurde aufgedeckt.`
              : `Sudden Death verloren – „${card.word}“ war kein grüner Begriff.`,
          winnerIds: [],
          assassinTriggeredBy: outcome === 'assassin' ? activeClueSide : undefined,
        },
      },
      outcome,
      turnEnded: true,
      closedRecord,
    };
  }

  const prog = getDuetProgress(nextCards);
  if (prog.found >= prog.total) {
    const closedRecord = finalizeTurnRecord(
      { ...state, currentClue: nextClue },
      nextGuesses
    );
    return {
      nextState: {
        ...state,
        cards: nextCards,
        phase: 'finished',
        currentClue: null,
        currentTurnGuesses: [],
        clueHistory: closedRecord
          ? [...state.clueHistory, closedRecord]
          : state.clueHistory,
        winner: {
          outcome: 'duet_win',
          reason: 'all_found',
          title: 'Mission erfolgreich!',
          subtitle: `Alle ${prog.total} Begriffe gemeinsam gefunden (${state.duetTurnsLeft} Zeitmarker übrig)!`,
          winnerIds: [...allPlayerIds],
        },
      },
      outcome,
      turnEnded: true,
      closedRecord,
    };
  }

  if (outcome === 'hit') {
    const activeSideDone =
      !isSuddenDeath &&
      ((activeClueSide === 'A' && prog.remainingA === 0) ||
        (activeClueSide === 'B' && prog.remainingB === 0));

    if (!activeSideDone) {
      return {
        nextState: {
          ...state,
          cards: nextCards,
          currentClue: nextClue,
          currentTurnGuesses: nextGuesses,
        },
        outcome,
        turnEnded: false,
        closedRecord: null,
      };
    }

    const closedRecord = finalizeTurnRecord(
      { ...state, currentClue: nextClue },
      nextGuesses
    );
    return {
      nextState: {
        ...state,
        cards: nextCards,
        activeTurn: activeClueSide === 'A' ? 'B' : 'A',
        turnNumber: state.turnNumber + 1,
        duetTurnsLeft: Math.max(0, state.duetTurnsLeft - 1),
        currentClue: null,
        currentTurnGuesses: [],
        clueHistory: closedRecord
          ? [...state.clueHistory, closedRecord]
          : state.clueHistory,
      },
      outcome,
      turnEnded: true,
      closedRecord,
    };
  }

  const closedRecord = finalizeTurnRecord(
    { ...state, currentClue: nextClue },
    nextGuesses
  );
  const nextTurnsLeft = Math.max(0, state.duetTurnsLeft - 1);
  let nextSide: DuetSide = activeClueSide === 'A' ? 'B' : 'A';
  if (nextSide === 'A' && prog.remainingA === 0 && prog.remainingB > 0) {
    nextSide = 'B';
  } else if (nextSide === 'B' && prog.remainingB === 0 && prog.remainingA > 0) {
    nextSide = 'A';
  }

  const cleanCards = nextCards.map((c) =>
    c.markedByPlayerIds && c.markedByPlayerIds.length > 0
      ? { ...c, markedByPlayerIds: [] }
      : c
  );

  return {
    nextState: {
      ...state,
      cards: cleanCards,
      activeTurn: nextSide,
      turnNumber: state.turnNumber + 1,
      duetTurnsLeft: nextTurnsLeft,
      currentClue: null,
      currentTurnGuesses: [],
      clueHistory: closedRecord
        ? [...state.clueHistory, closedRecord]
        : state.clueHistory,
    },
    outcome,
    turnEnded: true,
    closedRecord,
  };
}
