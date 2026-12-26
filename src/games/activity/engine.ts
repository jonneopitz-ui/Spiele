import { createId } from '../../core/db';
import type {
  ActivityActiveTurn,
  ActivityConfig,
  ActivityDifficulty,
  ActivityDiscipline,
  ActivityGameState,
  ActivityTeam,
  ActivityTurnLogEntry,
} from './types';
import { drawActivityWord } from './words';

export const ACTIVITY_TEAM_PRESETS: readonly { name: string; color: string }[] = [
  { name: 'Team Rot', color: '#ef4444' },
  { name: 'Team Blau', color: '#3b82f6' },
  { name: 'Team Grün', color: '#10b981' },
  { name: 'Team Gold', color: '#f59e0b' },
];

export const DISCIPLINE_META: Record<
  ActivityDiscipline,
  { label: string; shortLabel: string; ruleHint: string; color: string }
> = {
  explain: {
    label: 'Erklären',
    shortLabel: 'Erkl.',
    ruleHint: 'Umschreibe das Wort ohne Wortstamm, Wortteile oder Übersetzungen.',
    color: '#0ea5e9',
  },
  pantomime: {
    label: 'Pantomime',
    shortLabel: 'Panto',
    ruleHint: 'Komplett stumm darstellen – keine Geräusche und nicht auf Gegenstände zeigen.',
    color: '#a855f7',
  },
  draw: {
    label: 'Zeichnen',
    shortLabel: 'Zeich.',
    ruleHint: 'Nur zeichnen – keine Buchstaben, Zahlen, Symbole-Schrift oder Sprechen.',
    color: '#f59e0b',
  },
};

const DISCIPLINE_CYCLE: readonly ActivityDiscipline[] = [
  'explain',
  'pantomime',
  'draw',
];

/**
 * Deterministic board-space discipline prescription (classic Activity loop).
 */
export function getBoardFieldDiscipline(
  position: number,
  turnNumber: number
): ActivityDiscipline {
  // Space 0 uses turnNumber so all 3 disciplines show up right from round 1
  if (position <= 0) {
    return DISCIPLINE_CYCLE[(Math.max(1, turnNumber) - 1) % 3];
  }
  return DISCIPLINE_CYCLE[(position - 1) % 3];
}

/**
 * Returns true if the current board position triggers an Offene Runde!
 * Every 8th field (8, 16, 24, 32, 40, 48) OR every 6th turn in FFA when enabled.
 */
export function isFieldOpenRound(
  position: number,
  turnNumber: number,
  openRoundsEnabled: boolean
): boolean {
  if (!openRoundsEnabled) return false;
  if (position > 0 && position % 8 === 0) return true;
  if (turnNumber > 1 && turnNumber % 7 === 0) return true;
  return false;
}

export function buildInitialTeams(
  playerIds: string[],
  requestedTeamCount: 2 | 3 | 4
): ActivityTeam[] {
  const maxPossible = Math.max(2, Math.min(requestedTeamCount, Math.floor(playerIds.length / 2) || 2));
  const count = Math.min(maxPossible, Math.max(2, playerIds.length));

  const teams: ActivityTeam[] = [];
  for (let i = 0; i < count; i++) {
    const preset = ACTIVITY_TEAM_PRESETS[i % ACTIVITY_TEAM_PRESETS.length];
    teams.push({
      id: `team_${i + 1}`,
      name: preset.name,
      color: preset.color,
      playerIds: [],
      nextActorIdx: 0,
      score: 0,
    });
  }

  playerIds.forEach((pid, idx) => {
    teams[idx % teams.length].playerIds.push(pid);
  });

  return teams.filter((t) => t.playerIds.length > 0);
}

function buildTurnObject(
  stateBase: {
    mode: 'teams' | 'ffa';
    teams: ActivityTeam[];
    ffaScores: Record<string, number>;
    activePlayerIds: string[];
    activeTurnIdx: number;
    turnNumber: number;
  },
  config: ActivityConfig
): ActivityActiveTurn {
  let teamId: string | null = null;
  let actorPlayerId = stateBase.activePlayerIds[0] ?? '';
  let currentPos = 0;

  if (stateBase.mode === 'teams' && stateBase.teams.length > 0) {
    const team = stateBase.teams[stateBase.activeTurnIdx % stateBase.teams.length];
    teamId = team.id;
    actorPlayerId =
      team.playerIds[team.nextActorIdx % team.playerIds.length] ?? actorPlayerId;
    currentPos = team.score;
  } else if (stateBase.activePlayerIds.length > 0) {
    actorPlayerId =
      stateBase.activePlayerIds[
        stateBase.activeTurnIdx % stateBase.activePlayerIds.length
      ];
    currentPos = stateBase.ffaScores[actorPlayerId] ?? 0;
  }

  return {
    turnNumber: stateBase.turnNumber,
    teamId,
    actorPlayerId,
    discipline: getBoardFieldDiscipline(currentPos, stateBase.turnNumber),
    isOpenRound: isFieldOpenRound(
      currentPos,
      stateBase.turnNumber,
      config.openRoundsEnabled
    ),
    stage: 'handoff',
    difficulty: null,
    word: null,
    wordEra: null,
    timerStartedAt: null,
    timerRemainingSec: config.turnDurationSec,
    timerPaused: true,
    wordsSolvedInTurn: 0,
    pointsInTurn: 0,
  };
}

export function createInitialActivityState(
  playerIds: string[],
  config: ActivityConfig
): ActivityGameState {
  const effectiveMode =
    config.mode === 'teams' && playerIds.length < 4 ? 'ffa' : config.mode;
  const teams =
    effectiveMode === 'teams'
      ? buildInitialTeams(playerIds, config.teamCount)
      : [];
  const ffaScores: Record<string, number> = {};
  for (const pid of playerIds) {
    ffaScores[pid] = 0;
  }

  const base = {
    mode: effectiveMode,
    teams,
    ffaScores,
    activePlayerIds: [...playerIds],
    activeTurnIdx: 0,
    turnNumber: 1,
  };

  return {
    ...base,
    phase: 'playing',
    targetScore: config.targetScore,
    currentTurn: buildTurnObject(base, config),
    drawingStrokes: [],
    usedWords: [],
    history: [],
    winner: null,
  };
}

/**
 * Actor picks difficulty (3 / 4 / 5) -> draws a secret single-word term!
 */
export function selectDifficultyAndDrawCard(
  state: ActivityGameState,
  config: ActivityConfig,
  difficulty: ActivityDifficulty,
  overrideDiscipline?: ActivityDiscipline
): ActivityGameState {
  const picked = drawActivityWord(
    difficulty,
    config.wordPool,
    config.customWords,
    state.usedWords
  );

  return {
    ...state,
    drawingStrokes: [],
    usedWords: [...state.usedWords, picked.word],
    currentTurn: {
      ...state.currentTurn,
      discipline: overrideDiscipline ?? state.currentTurn.discipline,
      difficulty,
      word: picked.word,
      wordEra: picked.era,
      stage: 'ready',
      timerStartedAt: null,
      timerRemainingSec: config.turnDurationSec,
      timerPaused: true,
    },
  };
}

/**
 * Reassign a player to another team (only clean in Team mode).
 */
export function movePlayerToTeam(
  state: ActivityGameState,
  playerId: string,
  targetTeamId: string
): ActivityGameState {
  if (state.mode !== 'teams') return state;
  const sourceTeam = state.teams.find((t) => t.playerIds.includes(playerId));
  if (!sourceTeam || sourceTeam.id === targetTeamId) return state;
  // Never leave a team completely empty
  if (sourceTeam.playerIds.length <= 1) return state;

  const nextTeams = state.teams.map((t) => {
    if (t.id === sourceTeam.id) {
      const nextPids = t.playerIds.filter((id) => id !== playerId);
      return {
        ...t,
        playerIds: nextPids,
        nextActorIdx: t.nextActorIdx % Math.max(1, nextPids.length),
      };
    }
    if (t.id === targetTeamId) {
      return {
        ...t,
        playerIds: [...t.playerIds, playerId],
      };
    }
    return t;
  });

  // Update active actor if current team lost the active actor
  const curTeam = nextTeams.find((t) => t.id === state.currentTurn.teamId);
  const nextActor =
    curTeam && !curTeam.playerIds.includes(state.currentTurn.actorPlayerId)
      ? curTeam.playerIds[0] ?? state.currentTurn.actorPlayerId
      : state.currentTurn.actorPlayerId;

  return {
    ...state,
    teams: nextTeams,
    currentTurn: {
      ...state.currentTurn,
      actorPlayerId: nextActor,
    },
  };
}

/**
 * Resolves the active turn (Solved by own team / Open Round stealing team / FFA guesser / Not solved),
 * awards points, checks victory condition, clears live drawing canvas, and advances to next actor!
 */
/**
 * Picks a fresh random discipline for consecutive words inside the same running turn
 * (prefers switching to one of the other 2 disciplines for variety!).
 */
export function pickNextRunningDiscipline(
  current: ActivityDiscipline
): ActivityDiscipline {
  const others = DISCIPLINE_CYCLE.filter((d) => d !== current);
  return others[Math.floor(Math.random() * others.length)] ?? current;
}

/**
 * Draws the next single-word card WHILE the timer is already running (multi-word streak!).
 */
export function drawNextWordWhileRunning(
  state: ActivityGameState,
  config: ActivityConfig,
  difficulty: ActivityDifficulty,
  overrideDiscipline?: ActivityDiscipline
): ActivityGameState {
  const picked = drawActivityWord(
    difficulty,
    config.wordPool,
    config.customWords,
    state.usedWords
  );

  return {
    ...state,
    drawingStrokes: [],
    usedWords: [...state.usedWords, picked.word],
    currentTurn: {
      ...state.currentTurn,
      discipline: overrideDiscipline ?? state.currentTurn.discipline,
      difficulty,
      word: picked.word,
      wordEra: picked.era,
      stage: 'running',
    },
  };
}

/**
 * Finishes the active turn cleanly (e.g. once timer expires or actor ends turn early),
 * advancing team/player rotation and handing off to the next actor.
 */
export function finishActiveTurn(
  state: ActivityGameState,
  config: ActivityConfig
): ActivityGameState {
  if (state.phase === 'finished') return state;

  const turn = state.currentTurn;
  const nextTeams = state.teams.map((t) => ({ ...t }));

  if (state.mode === 'teams') {
    const playingTeamIdx = nextTeams.findIndex((t) => t.id === turn.teamId);
    if (playingTeamIdx >= 0) {
      const pt = nextTeams[playingTeamIdx];
      pt.nextActorIdx = (pt.nextActorIdx + 1) % Math.max(1, pt.playerIds.length);
    }
  }

  const nextTurnIdx =
    state.mode === 'teams'
      ? (state.activeTurnIdx + 1) % Math.max(1, nextTeams.length)
      : (state.activeTurnIdx + 1) % Math.max(1, state.activePlayerIds.length);
  const nextTurnNumber = state.turnNumber + 1;

  const nextTurn = buildTurnObject(
    {
      mode: state.mode,
      teams: nextTeams,
      ffaScores: state.ffaScores,
      activePlayerIds: state.activePlayerIds,
      activeTurnIdx: nextTurnIdx,
      turnNumber: nextTurnNumber,
    },
    config
  );

  return {
    ...state,
    teams: nextTeams,
    activeTurnIdx: nextTurnIdx,
    turnNumber: nextTurnNumber,
    currentTurn: nextTurn,
    drawingStrokes: [],
  };
}

/**
 * Records a solved or skipped word WHILE the countdown timer keeps running!
 * Credits points immediately, checks victory, clears the canvas, and lets the actor
 * pick the next 3 / 4 / 5 word right away (with random discipline in board mode,
 * or free discipline choice in free mode).
 */
export function recordWordDuringRunningTurn(
  state: ActivityGameState,
  config: ActivityConfig,
  resolution: {
    solved: boolean;
    solvedByTeamId?: string | null;
    solvedByPlayerId?: string | null;
  },
  nameLookup: (pid: string) => string
): {
  nextState: ActivityGameState;
  logEntry: ActivityTurnLogEntry;
  roundScores: Record<string, number>;
  summary: string;
} {
  const turn = state.currentTurn;
  const pts = turn.difficulty ?? 3;
  const word = turn.word ?? 'Begriff';

  const roundScores: Record<string, number> = {};
  for (const pid of state.activePlayerIds) {
    roundScores[pid] = 0;
  }

  const nextTeams = state.teams.map((t) => ({ ...t }));
  const nextFfaScores = { ...state.ffaScores };
  let pointsAwarded = 0;
  let winner = state.winner;
  let summary = '';

  if (state.mode === 'teams') {
    if (resolution.solved) {
      const winnerTeamId = resolution.solvedByTeamId || turn.teamId;
      const winTeam = nextTeams.find((t) => t.id === winnerTeamId);
      if (winTeam) {
        winTeam.score += pts;
        pointsAwarded = pts;
        for (const pid of winTeam.playerIds) {
          roundScores[pid] = pts;
        }
        const stolen =
          turn.isOpenRound && turn.teamId && winTeam.id !== turn.teamId;
        summary = stolen
          ? `Offene Runde! ${winTeam.name} schnappt „${word}“ (+${pts})`
          : `${winTeam.name} löst „${word}“ (+${pts})`;

        if (winTeam.score >= state.targetScore) {
          winner = {
            title: `${winTeam.name} gewinnt!`,
            subtitle: `Mit ${winTeam.score} Punkten als Erstes die Ziellinie (${state.targetScore}) erreicht!`,
            winnerIds: [...winTeam.playerIds],
            winningTeamId: winTeam.id,
          };
        }
      }
    } else {
      summary = `„${word}“ (${DISCIPLINE_META[turn.discipline].label}) übersprungen.`;
    }
  } else {
    if (resolution.solved) {
      pointsAwarded = pts;
      nextFfaScores[turn.actorPlayerId] =
        (nextFfaScores[turn.actorPlayerId] ?? 0) + pts;
      roundScores[turn.actorPlayerId] = pts;

      if (
        resolution.solvedByPlayerId &&
        resolution.solvedByPlayerId !== turn.actorPlayerId
      ) {
        nextFfaScores[resolution.solvedByPlayerId] =
          (nextFfaScores[resolution.solvedByPlayerId] ?? 0) + pts;
        roundScores[resolution.solvedByPlayerId] = pts;
        summary = `${nameLookup(turn.actorPlayerId)} & ${nameLookup(
          resolution.solvedByPlayerId
        )} knacken „${word}“ (+${pts})`;
      } else {
        summary = `${nameLookup(turn.actorPlayerId)} löst „${word}“ (+${pts})`;
      }

      const topScore = Math.max(...Object.values(nextFfaScores), 0);
      if (topScore >= state.targetScore) {
        const winners = state.activePlayerIds.filter(
          (pid) => (nextFfaScores[pid] ?? 0) === topScore
        );
        winner = {
          title:
            winners.length === 1
              ? `${nameLookup(winners[0])} gewinnt!`
              : 'Geteilter Sieg!',
          subtitle: `Mit ${topScore} Punkten das Ziel (${state.targetScore}) erreicht!`,
          winnerIds: winners,
        };
      }
    } else {
      summary = `„${word}“ (${DISCIPLINE_META[turn.discipline].label}) übersprungen.`;
    }
  }

  const logEntry: ActivityTurnLogEntry = {
    id: createId(),
    turnNumber: turn.turnNumber,
    actorPlayerId: turn.actorPlayerId,
    teamId: turn.teamId,
    discipline: turn.discipline,
    difficulty: pts,
    word,
    isOpenRound: turn.isOpenRound,
    solved: resolution.solved,
    solvedByTeamId: resolution.solved
      ? resolution.solvedByTeamId ?? turn.teamId
      : null,
    solvedByPlayerId: resolution.solved
      ? resolution.solvedByPlayerId ?? null
      : null,
    pointsAwarded,
    timestamp: Date.now(),
  };

  const nextDiscipline =
    config.disciplineSelection === 'board'
      ? pickNextRunningDiscipline(turn.discipline)
      : turn.discipline;

  return {
    nextState: {
      ...state,
      phase: winner ? 'finished' : 'playing',
      teams: nextTeams,
      ffaScores: nextFfaScores,
      currentTurn: winner
        ? turn
        : {
            ...turn,
            discipline: nextDiscipline,
            difficulty: null,
            word: null,
            wordEra: null,
            stage: 'running',
            wordsSolvedInTurn:
              (turn.wordsSolvedInTurn ?? 0) + (resolution.solved ? 1 : 0),
            pointsInTurn: (turn.pointsInTurn ?? 0) + pointsAwarded,
          },
      drawingStrokes: [],
      history: [...state.history, logEntry],
      winner,
    },
    logEntry,
    roundScores,
    summary,
  };
}

export function resolveActivityTurn(
  state: ActivityGameState,
  config: ActivityConfig,
  resolution: {
    solved: boolean;
    solvedByTeamId?: string | null;
    solvedByPlayerId?: string | null;
  },
  nameLookup: (pid: string) => string
): {
  nextState: ActivityGameState;
  logEntry: ActivityTurnLogEntry;
  roundScores: Record<string, number>;
  summary: string;
} {
  const turn = state.currentTurn;
  const pts = turn.difficulty ?? 3;
  const word = turn.word ?? 'Begriff';

  const roundScores: Record<string, number> = {};
  for (const pid of state.activePlayerIds) {
    roundScores[pid] = 0;
  }

  let nextTeams = state.teams.map((t) => ({ ...t }));
  const nextFfaScores = { ...state.ffaScores };
  let pointsAwarded = 0;
  let winner = state.winner;
  let summary = '';

  if (state.mode === 'teams') {
    // Advance actor rotation for the team that just played
    const playingTeamIdx = nextTeams.findIndex((t) => t.id === turn.teamId);
    if (playingTeamIdx >= 0) {
      const pt = nextTeams[playingTeamIdx];
      pt.nextActorIdx = (pt.nextActorIdx + 1) % Math.max(1, pt.playerIds.length);
    }

    if (resolution.solved) {
      const winnerTeamId = resolution.solvedByTeamId || turn.teamId;
      const winTeam = nextTeams.find((t) => t.id === winnerTeamId);
      if (winTeam) {
        winTeam.score += pts;
        pointsAwarded = pts;
        for (const pid of winTeam.playerIds) {
          roundScores[pid] = pts;
        }
        const stolen =
          turn.isOpenRound && turn.teamId && winTeam.id !== turn.teamId;
        summary = stolen
          ? `Offene Runde! ${winTeam.name} schnappt „${word}“ (+${pts})`
          : `${winTeam.name} löst „${word}“ (+${pts})`;

        if (winTeam.score >= state.targetScore) {
          winner = {
            title: `${winTeam.name} gewinnt!`,
            subtitle: `Mit ${winTeam.score} Punkten als Erstes die Ziellinie (${state.targetScore}) erreicht!`,
            winnerIds: [...winTeam.playerIds],
            winningTeamId: winTeam.id,
          };
        }
      }
    } else {
      summary = `„${word}“ (${DISCIPLINE_META[turn.discipline].label}) nicht erraten.`;
    }
  } else {
    // FFA mode: Both actor AND guesser receive points!
    if (resolution.solved) {
      pointsAwarded = pts;
      nextFfaScores[turn.actorPlayerId] =
        (nextFfaScores[turn.actorPlayerId] ?? 0) + pts;
      roundScores[turn.actorPlayerId] = pts;

      if (
        resolution.solvedByPlayerId &&
        resolution.solvedByPlayerId !== turn.actorPlayerId
      ) {
        nextFfaScores[resolution.solvedByPlayerId] =
          (nextFfaScores[resolution.solvedByPlayerId] ?? 0) + pts;
        roundScores[resolution.solvedByPlayerId] = pts;
        summary = `${nameLookup(turn.actorPlayerId)} & ${nameLookup(
          resolution.solvedByPlayerId
        )} knacken „${word}“ (+${pts})`;
      } else {
        summary = `${nameLookup(turn.actorPlayerId)} löst „${word}“ (+${pts})`;
      }

      // Check FFA victory (highest score >= targetScore)
      const topScore = Math.max(...Object.values(nextFfaScores), 0);
      if (topScore >= state.targetScore) {
        const winners = state.activePlayerIds.filter(
          (pid) => (nextFfaScores[pid] ?? 0) === topScore
        );
        winner = {
          title:
            winners.length === 1
              ? `${nameLookup(winners[0])} gewinnt!`
              : 'Geteilter Sieg!',
          subtitle: `Mit ${topScore} Punkten das Ziel (${state.targetScore}) erreicht!`,
          winnerIds: winners,
        };
      }
    } else {
      summary = `„${word}“ (${DISCIPLINE_META[turn.discipline].label}) nicht erraten.`;
    }
  }

  const logEntry: ActivityTurnLogEntry = {
    id: createId(),
    turnNumber: turn.turnNumber,
    actorPlayerId: turn.actorPlayerId,
    teamId: turn.teamId,
    discipline: turn.discipline,
    difficulty: pts,
    word,
    isOpenRound: turn.isOpenRound,
    solved: resolution.solved,
    solvedByTeamId: resolution.solved
      ? resolution.solvedByTeamId ?? turn.teamId
      : null,
    solvedByPlayerId: resolution.solved
      ? resolution.solvedByPlayerId ?? null
      : null,
    pointsAwarded,
    timestamp: Date.now(),
  };

  const nextTurnIdx =
    state.mode === 'teams'
      ? (state.activeTurnIdx + 1) % Math.max(1, nextTeams.length)
      : (state.activeTurnIdx + 1) % Math.max(1, state.activePlayerIds.length);
  const nextTurnNumber = state.turnNumber + 1;

  const nextTurn = buildTurnObject(
    {
      mode: state.mode,
      teams: nextTeams,
      ffaScores: nextFfaScores,
      activePlayerIds: state.activePlayerIds,
      activeTurnIdx: nextTurnIdx,
      turnNumber: nextTurnNumber,
    },
    config
  );

  return {
    nextState: {
      ...state,
      phase: winner ? 'finished' : 'playing',
      teams: nextTeams,
      ffaScores: nextFfaScores,
      activeTurnIdx: nextTurnIdx,
      turnNumber: nextTurnNumber,
      currentTurn: winner ? turn : nextTurn,
      drawingStrokes: [], // Always clear canvas after turn so Firestore stays super light!
      history: [...state.history, logEntry],
      winner,
    },
    logEntry,
    roundScores,
    summary,
  };
}
