import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Hand,
  MessageSquare,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import { ActivityCanvas } from './ActivityCanvas';
import {
  DISCIPLINE_META,
  createInitialActivityState,
  drawNextWordWhileRunning,
  finishActiveTurn,
  movePlayerToTeam,
  recordWordDuringRunningTurn,
  resolveActivityTurn,
  selectDifficultyAndDrawCard,
} from './engine';
import {
  playCountdownTick,
  playSuccessChime,
  playTimeUpGong,
} from './sound';
import type {
  ActivityConfig,
  ActivityDifficulty,
  ActivityDiscipline,
  ActivityGameState,
  ActivityRoundData,
  ActivityStroke,
} from './types';

const ACT_IDENTITY_PREFIX = 'spieleblock_act_identity_v1_';

function loadLocalActIdentity(matchId: string): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(`${ACT_IDENTITY_PREFIX}${matchId}`);
}

function saveLocalActIdentity(matchId: string, val: string | null): void {
  if (typeof window === 'undefined') return;
  const key = `${ACT_IDENTITY_PREFIX}${matchId}`;
  if (val) localStorage.setItem(key, val);
  else localStorage.removeItem(key);
}

function renderDisciplineIcon(
  discipline: ActivityDiscipline,
  size = 16
): React.ReactNode {
  switch (discipline) {
    case 'explain':
      return <MessageSquare size={size} />;
    case 'pantomime':
      return <Hand size={size} />;
    case 'draw':
      return <Pencil size={size} />;
  }
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.ceil(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const ActivityMatchView: React.FC<
  MatchViewProps<ActivityConfig, ActivityRoundData>
> = ({
  match,
  players,
  onSaveMatch,
  onBack,
  onRematch,
  readOnly = false,
}) => {
  const config = match.config;
  const state = config.liveState;

  // '__shared__' = Ein-Handy / Pass-the-Phone mode; or specific playerId for Multi-Handy Anti-Spoiler!
  const [identity, setIdentity] = useState<string>(
    () => loadLocalActIdentity(match.id) || '__shared__'
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [wordHidden, setWordHidden] = useState(false);
  const activeStageRef = useRef<HTMLDivElement | null>(null);
  const [showIdentityDrawer, setShowIdentityDrawer] = useState(false);
  const [showTeamsDrawer, setShowTeamsDrawer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [freeDisciplineDraft, setFreeDisciplineDraft] =
    useState<ActivityDiscipline>('explain');
  const [saving, setSaving] = useState(false);

  // Local smooth countdown display synced to turn.timerStartedAt
  const [displaySec, setDisplaySec] = useState<number>(config.turnDurationSec);
  const lastBeepSecRef = useRef<number>(-1);
  const timeUpPlayedRef = useRef<string>('');

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  // Initialize liveState on first open
  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current || readOnly) return;
    initRef.current = true;
    const fresh = createInitialActivityState(match.playerIds, config);
    const updated: Match<ActivityConfig, ActivityRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: { ...config, liveState: fresh },
    };
    void onSaveMatch(updated);
  }, [state, readOnly, match, config, onSaveMatch]);

  // Sync draft discipline & hide toggle when turn changes
  const prevTurnNumRef = useRef<number>(state?.turnNumber ?? 1);
  useEffect(() => {
    if (!state) return;
    if (prevTurnNumRef.current !== state.turnNumber) {
      prevTurnNumRef.current = state.turnNumber;
      setWordHidden(false);
      setFreeDisciplineDraft(state.currentTurn.discipline);
      lastBeepSecRef.current = -1;
    }
  }, [state?.turnNumber, state?.currentTurn.discipline, state]);

  // Auto-scroll straight to active drawing stage so Canvas + "Erraten / Weiter" button are immediately visible!
  const activeDrawKey =
    state?.currentTurn.stage === 'running' &&
    state?.currentTurn.discipline === 'draw' &&
    state?.currentTurn.word
      ? `${state.turnNumber}:${state.currentTurn.word}`
      : null;

  useEffect(() => {
    if (!activeDrawKey) return;
    const timer = window.setTimeout(() => {
      activeStageRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeDrawKey]);

  const commitState = useCallback(
    async (
      nextState: ActivityGameState,
      roundRecord?: RoundRecord<ActivityRoundData>
    ) => {
      const nextRounds = roundRecord
        ? [...match.rounds, roundRecord]
        : match.rounds;
      const isFinished =
        nextState.phase === 'finished' && Boolean(nextState.winner);
      const updated: Match<ActivityConfig, ActivityRoundData> = {
        ...match,
        status: isFinished ? 'finished' : 'active',
        updatedAt: Date.now(),
        ...(isFinished
          ? {
              finishedAt: Date.now(),
              winnerIds: nextState.winner?.winnerIds ?? [],
            }
          : {}),
        rounds: nextRounds,
        config: {
          ...config,
          liveState: nextState,
        },
      };
      await onSaveMatch(updated);
    },
    [match, config, onSaveMatch]
  );

  // Live Countdown Tick Effect (works smoothly across all synced phones!)
  useEffect(() => {
    if (!state || state.phase !== 'playing') return;
    const turn = state.currentTurn;

    const computeRemaining = (): number => {
      if (turn.stage !== 'running' || turn.timerPaused || !turn.timerStartedAt) {
        return turn.timerRemainingSec;
      }
      const elapsedSec = (Date.now() - turn.timerStartedAt) / 1000;
      return Math.max(0, turn.timerRemainingSec - elapsedSec);
    };

    const initialRem = computeRemaining();
    setDisplaySec(initialRem);

    if (turn.stage !== 'running' || turn.timerPaused || !turn.timerStartedAt) {
      return;
    }

    const id = window.setInterval(() => {
      const rem = computeRemaining();
      setDisplaySec(rem);

      const ceilRem = Math.ceil(rem);
      if (
        soundEnabled &&
        ceilRem >= 1 &&
        ceilRem <= 5 &&
        lastBeepSecRef.current !== ceilRem
      ) {
        lastBeepSecRef.current = ceilRem;
        playCountdownTick();
      }

      if (rem <= 0) {
        window.clearInterval(id);
        const turnKey = `${state.turnNumber}-end`;
        if (soundEnabled && timeUpPlayedRef.current !== turnKey) {
          timeUpPlayedRef.current = turnKey;
          playTimeUpGong();
        }
      }
    }, 200);

    return () => window.clearInterval(id);
  }, [
    state?.phase,
    state?.turnNumber,
    state?.currentTurn.stage,
    state?.currentTurn.timerPaused,
    state?.currentTurn.timerStartedAt,
    state?.currentTurn.timerRemainingSec,
    soundEnabled,
    state,
  ]);

  // Synchronized Canvas stroke handler (throttled inside ActivityCanvas)
  const handleSyncStrokes = useCallback(
    (nextStrokes: ActivityStroke[]) => {
      if (!state || readOnly) return;
      void commitState({
        ...state,
        drawingStrokes: nextStrokes,
      });
    },
    [state, readOnly, commitState]
  );

  const activeTeam = useMemo(() => {
    if (!state || state.mode !== 'teams') return null;
    return state.teams.find((t) => t.id === state.currentTurn.teamId) ?? null;
  }, [state]);

  if (!state) {
    return (
      <div className="page-stack">
        <div className="surface-card empty-box">
          Activity-Spielfeld wird vorbereitet…
        </div>
      </div>
    );
  }

  const turn = state.currentTurn;
  const isFinished = state.phase === 'finished';
  const discMeta = DISCIPLINE_META[turn.discipline];

  // Anti-Spoiler permission: only the active actor's phone (or Shared Pass-the-Phone device) sees the secret word!
  const isMyActorTurn =
    identity === '__shared__' || identity === turn.actorPlayerId;
  const canControlTurn = !readOnly && isMyActorTurn;
  const timeExpired = turn.stage === 'running' && displaySec <= 0;

  const handleSetIdentity = (val: string) => {
    setIdentity(val);
    saveLocalActIdentity(match.id, val);
    setShowIdentityDrawer(false);
  };

  const handleOpenDifficultyPicker = async () => {
    if (saving || !canControlTurn) return;
    setSaving(true);
    try {
      setFreeDisciplineDraft(turn.discipline);
      await commitState({
        ...state,
        currentTurn: { ...turn, stage: 'pick_difficulty' },
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePickDifficulty = async (diff: ActivityDifficulty) => {
    if (saving || !canControlTurn) return;
    setSaving(true);
    try {
      const chosenDisc =
        config.disciplineSelection === 'free'
          ? freeDisciplineDraft
          : turn.discipline;
      const next =
        turn.stage === 'running'
          ? drawNextWordWhileRunning(state, config, diff, chosenDisc)
          : selectDifficultyAndDrawCard(state, config, diff, chosenDisc);
      setWordHidden(false);
      await commitState(next);
    } finally {
      setSaving(false);
    }
  };

  const handleFinishTurn = async () => {
    if (saving || readOnly) return;
    setSaving(true);
    try {
      const next = finishActiveTurn(state, config);
      await commitState(next);
    } finally {
      setSaving(false);
    }
  };

  const handleStartTimer = async () => {
    if (saving || !canControlTurn) return;
    setSaving(true);
    try {
      await commitState({
        ...state,
        currentTurn: {
          ...turn,
          stage: 'running',
          timerStartedAt: Date.now(),
          timerRemainingSec: config.turnDurationSec,
          timerPaused: false,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePause = async () => {
    if (saving || readOnly || turn.stage !== 'running') return;
    setSaving(true);
    try {
      if (turn.timerPaused) {
        await commitState({
          ...state,
          currentTurn: {
            ...turn,
            timerStartedAt: Date.now(),
            timerPaused: false,
          },
        });
      } else {
        await commitState({
          ...state,
          currentTurn: {
            ...turn,
            timerStartedAt: null,
            timerRemainingSec: Math.max(0, Math.ceil(displaySec)),
            timerPaused: true,
          },
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (
    resolution: {
      solved: boolean;
      solvedByTeamId?: string | null;
      solvedByPlayerId?: string | null;
    },
    forceEndTurn = false
  ) => {
    if (saving || readOnly) return;
    setSaving(true);
    try {
      if (resolution.solved && soundEnabled) {
        playSuccessChime();
      }
      const keepRunning =
        !forceEndTurn && turn.stage === 'running' && displaySec > 0;
      const { nextState, logEntry, roundScores, summary } = keepRunning
        ? recordWordDuringRunningTurn(state, config, resolution, nameOf)
        : resolveActivityTurn(state, config, resolution, nameOf);
      const roundRec: RoundRecord<ActivityRoundData> = {
        id: createId(),
        roundNumber: match.rounds.length + 1,
        timestamp: Date.now(),
        scores: roundScores,
        data: {
          turnNumber: logEntry.turnNumber,
          actorPlayerId: logEntry.actorPlayerId,
          discipline: logEntry.discipline,
          difficulty: logEntry.difficulty,
          word: logEntry.word,
          isOpenRound: logEntry.isOpenRound,
          solved: logEntry.solved,
          solvedByPlayerId: logEntry.solvedByPlayerId,
          pointsAwarded: logEntry.pointsAwarded,
          summary,
        },
      };
      await commitState(nextState, roundRec);
    } finally {
      setSaving(false);
    }
  };

  const timerPct = Math.max(
    0,
    Math.min(100, (displaySec / Math.max(1, config.turnDurationSec)) * 100)
  );

  return (
    <div className="page-stack">
      {/* 1. Top Bar */}
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>

        <div className="top-bar-title">
          <strong>Activity</strong>
          <span className="muted-xs">
            {state.mode === 'teams' ? `${state.teams.length} Teams` : 'Jeder gegen jeden'} · Ziel {state.targetScore}
            {identity !== '__shared__' ? ` · ${nameOf(identity)}` : ' · Ein Handy'}
          </span>
        </div>

        <div className="row-actions" style={{ gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Ton stummschalten' : 'Ton einschalten'}
            title={soundEnabled ? 'Timer-Ton AN' : 'Timer-Ton AUS'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowIdentityDrawer((v) => !v)}
            aria-label="Handy-Modus wechseln"
            title="Ein-Handy / Multi-Handy wählen"
          >
            <UserCheck size={18} />
          </button>
          {state.mode === 'teams' && !isFinished && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowTeamsDrawer((v) => !v)}
              aria-label="Teams anpassen"
              title="Teams anpassen"
            >
              <Users size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Optional Multi-Handy / Pass-the-Phone Identity Drawer */}
      {showIdentityDrawer && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <strong>Handy-Modus (Anti-Spoiler)</strong>
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowIdentityDrawer(false)}
            >
              Schließen
            </button>
          </div>
          <p className="muted-xs" style={{ margin: 0 }}>
            Im <strong>Multi-Handy-Modus</strong> wählst du unten deinen Namen: Dein Bildschirm zeigt geheime Begriffe nur, wenn du selbst dran bist – alle anderen sehen live das Zeichenbrett &amp; den Timer!
          </p>
          <div className="chip-row">
            <button
              type="button"
              className={`pill-btn ${identity === '__shared__' ? 'active' : ''}`}
              onClick={() => handleSetIdentity('__shared__')}
            >
              Ein Handy (rumgeben)
            </button>
            {state.activePlayerIds.map((pid, idx) => (
              <button
                key={pid}
                type="button"
                className={`pill-btn ${identity === pid ? 'active' : ''}`}
                onClick={() => handleSetIdentity(pid)}
              >
                <PlayerAvatarDot
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  color={colorOf(pid, idx)}
                  size={16}
                />
                <span>{nameOf(pid)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Optional Team Reassignment Drawer */}
      {showTeamsDrawer && state.mode === 'teams' && !readOnly && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <strong>Teams flexibel umsetzen</strong>
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowTeamsDrawer(false)}
            >
              Fertig
            </button>
          </div>
          <div className="stack-xs">
            {state.activePlayerIds.map((pid, idx) => {
              const currentTeam = state.teams.find((t) => t.playerIds.includes(pid));
              return (
                <div key={pid} className="act-team-assign-row">
                  <div className="player-ident" style={{ gap: 6 }}>
                    <PlayerAvatarDot
                      playerId={pid}
                      players={players}
                      name={nameOf(pid)}
                      color={colorOf(pid, idx)}
                      size={20}
                    />
                    <StyledPlayerName
                      playerId={pid}
                      players={players}
                      name={nameOf(pid)}
                      as="strong"
                    />
                  </div>
                  <div className="row-actions" style={{ gap: 4 }}>
                    {state.teams.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`cozy-avatar-cat-pill ${
                          currentTeam?.id === t.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          void commitState(movePlayerToTeam(state, pid, t.id))
                        }
                      >
                        {t.name.replace('Team ', '')}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Victory Banner */}
      {isFinished && state.winner && (
        <div className="surface-card banner-winner stack-md">
          <div className="player-ident">
            <Trophy size={26} className="gold-icon" />
            <div>
              <h2 style={{ margin: 0 }}>{state.winner.title}</h2>
              <span className="muted-xs">{state.winner.subtitle}</span>
            </div>
          </div>

          <div className="chip-row">
            {state.winner.winnerIds.map((pid, idx) => (
              <span key={pid} className="cozy-inline-player-pill">
                <PlayerAvatarDot
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  color={colorOf(pid, idx)}
                  size={20}
                />
                <StyledPlayerName
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  as="strong"
                />
              </span>
            ))}
          </div>

          <div className="inline-form">
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() =>
                onRematch({
                  ...match,
                  config: { ...config, liveState: undefined },
                })
              }
            >
              <RotateCcw size={16} />
              <span>Neue Runde</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onBack}>
              Beenden
            </button>
          </div>
        </div>
      )}

      {/* 3. Virtual Board Track / Race Progress */}
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <span className="field-label" style={{ marginBottom: 0 }}>
            <Flag size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Spielfeld-Fortschritt (Ziel: {state.targetScore})
          </span>
          <span className="muted-xs">Zug {state.turnNumber}</span>
        </div>

        {state.mode === 'teams' ? (
          <div className="stack-xs">
            {state.teams.map((t) => {
              const pct = Math.min(100, Math.round((t.score / state.targetScore) * 100));
              const isCurrent = !isFinished && turn.teamId === t.id;
              return (
                <div
                  key={t.id}
                  className={`act-track-row ${isCurrent ? 'current' : ''}`}
                >
                  <div className="section-row-head">
                    <div className="player-ident" style={{ gap: 6 }}>
                      <span
                        className="dot"
                        style={{ backgroundColor: t.color }}
                      />
                      <strong>{t.name}</strong>
                      <span className="muted-xs">
                        (
                        {t.playerIds.map((pid, idx) => (
                          <React.Fragment key={pid}>
                            {idx > 0 ? ', ' : ''}
                            <StyledPlayerName
                              playerId={pid}
                              players={players}
                              name={nameOf(pid)}
                            />
                          </React.Fragment>
                        ))}
                        )
                      </span>
                    </div>
                    <strong className="mono">
                      {t.score}/{state.targetScore}
                    </strong>
                  </div>
                  <div className="act-progress-track">
                    <div
                      className="act-progress-fill"
                      style={{ width: `${pct}%`, backgroundColor: t.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="stack-xs">
            {state.activePlayerIds.map((pid, idx) => {
              const sc = state.ffaScores[pid] ?? 0;
              const pct = Math.min(100, Math.round((sc / state.targetScore) * 100));
              const isCurrent = !isFinished && turn.actorPlayerId === pid;
              const pCol = colorOf(pid, idx);
              return (
                <div
                  key={pid}
                  className={`act-track-row ${isCurrent ? 'current' : ''}`}
                >
                  <div className="section-row-head">
                    <div className="player-ident" style={{ gap: 6 }}>
                      <PlayerAvatarDot
                        playerId={pid}
                        players={players}
                        name={nameOf(pid)}
                        color={pCol}
                        size={20}
                      />
                      <StyledPlayerName
                        playerId={pid}
                        players={players}
                        name={nameOf(pid)}
                        as="strong"
                      />
                    </div>
                    <strong className="mono">
                      {sc}/{state.targetScore}
                    </strong>
                  </div>
                  <div className="act-progress-track">
                    <div
                      className="act-progress-fill"
                      style={{ width: `${pct}%`, backgroundColor: pCol }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. ACTIVE TURN STAGE */}
      {!isFinished && (
        <div className="surface-card act-turn-card stack-md">
          {/* Active Turn Header */}
          <div className="section-row-head">
            <div className="player-ident" style={{ gap: 8 }}>
              <PlayerAvatarDot
                playerId={turn.actorPlayerId}
                players={players}
                name={nameOf(turn.actorPlayerId)}
                color={colorOf(turn.actorPlayerId)}
                size={30}
              />
              <div>
                <div className="act-actor-line">
                  <StyledPlayerName
                    playerId={turn.actorPlayerId}
                    players={players}
                    name={nameOf(turn.actorPlayerId)}
                    as="strong"
                  />
                  {activeTeam && (
                    <span
                      className="tag"
                      style={{
                        borderColor: activeTeam.color,
                        color: activeTeam.color,
                      }}
                    >
                      {activeTeam.name}
                    </span>
                  )}
                </div>
                <span className="muted-xs">ist jetzt an der Reihe</span>
              </div>
            </div>

            <div className="row-actions" style={{ gap: 5 }}>
              {turn.isOpenRound && (
                <span className="tag tag-gold">
                  <Sparkles size={11} /> Offene Runde!
                </span>
              )}
              <span
                className="act-disc-pill"
                style={{
                  borderColor: discMeta.color,
                  color: discMeta.color,
                }}
              >
                {renderDisciplineIcon(turn.discipline, 13)}
                <span>{discMeta.label}</span>
              </span>
            </div>
          </div>

          {turn.isOpenRound && (
            <div className="inline-hint hint-warn">
              <Sparkles size={15} />
              <span>
                <strong>Offene Runde:</strong> Alle Teams dürfen gleichzeitig mitraten! Wer zuerst richtig liegt, kassiert die Punkte.
              </span>
            </div>
          )}

          {/* STAGE A: HANDOFF (Anti-Spoiler Screen before actor starts!) */}
          {turn.stage === 'handoff' && (
            <div className="act-handoff-box stack-md">
              <div className="stack-xs" style={{ textAlign: 'center' }}>
                <div className="act-disc-circle" style={{ color: discMeta.color }}>
                  {renderDisciplineIcon(turn.discipline, 28)}
                </div>
                <h3 style={{ margin: '4px 0 0' }}>
                  {identity === '__shared__'
                    ? `Handy an ${nameOf(turn.actorPlayerId)} geben`
                    : isMyActorTurn
                    ? 'Du bist an der Reihe!'
                    : `${nameOf(turn.actorPlayerId)} bereitet den Zug vor…`}
                </h3>
                <p className="muted-xs" style={{ margin: 0 }}>
                  {config.disciplineSelection === 'free'
                    ? 'Freie Wahl aktiv: Disziplin & Schwierigkeitsstufe (3 / 4 / 5) gleich selbst aussuchen.'
                    : `${discMeta.label}: ${discMeta.ruleHint}`}
                </p>
              </div>

              {canControlTurn ? (
                <button
                  type="button"
                  className="btn btn-primary btn-full btn-lg"
                  disabled={saving}
                  onClick={() => void handleOpenDifficultyPicker()}
                >
                  <Play size={18} />
                  <span>Bereit – Schwierigkeit wählen</span>
                </button>
              ) : (
                <span className="muted-xs" style={{ textAlign: 'center' }}>
                  Warte, bis {nameOf(turn.actorPlayerId)} eine Karte zieht…
                </span>
              )}
            </div>
          )}

          {/* STAGE B: PICK DIFFICULTY (3 / 4 / 5 Points + Optional Free Discipline) */}
          {turn.stage === 'pick_difficulty' && (
            <div className="stack-md">
              {canControlTurn ? (
                <>
                  {config.disciplineSelection === 'free' && (
                    <div className="stack-xs">
                      <span className="field-label" style={{ marginBottom: 0 }}>
                        Disziplin wählen:
                      </span>
                      <div className="act-disc-choice-grid">
                        {(['explain', 'pantomime', 'draw'] as const).map((d) => {
                          const meta = DISCIPLINE_META[d];
                          const active = freeDisciplineDraft === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              className={`act-disc-choice-btn ${
                                active ? 'active' : ''
                              }`}
                              style={
                                active
                                  ? {
                                      borderColor: meta.color,
                                      color: meta.color,
                                    }
                                  : undefined
                              }
                              onClick={() => setFreeDisciplineDraft(d)}
                            >
                              {renderDisciplineIcon(d, 18)}
                              <strong>{meta.label}</strong>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="stack-xs">
                    <span className="field-label" style={{ marginBottom: 0 }}>
                      Risiko wählen (Begriff erscheint erst danach!):
                    </span>
                    <div className="act-diff-grid">
                      {(
                        [
                          [3, 'Leicht', 'Alltag & Klassiker'],
                          [4, 'Mittel', 'Kniffliger & modern'],
                          [5, 'Schwer', 'Hohes Risiko!'],
                        ] as const
                      ).map(([pts, label, sub]) => (
                        <button
                          key={pts}
                          type="button"
                          disabled={saving}
                          className={`act-diff-card diff-${pts}`}
                          onClick={() => void handlePickDifficulty(pts)}
                        >
                          <strong className="mono act-diff-num">{pts}</strong>
                          <strong>{label}</strong>
                          <span className="muted-xs">{sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="empty-box">
                  {nameOf(turn.actorPlayerId)} wählt gerade die Schwierigkeit (3, 4 oder 5 Punkte)…
                </div>
              )}
            </div>
          )}

          {/* STAGE C & D: READY / RUNNING (Continuous Multi-Word Timer Streak + Live Canvas!) */}
          {(turn.stage === 'ready' || turn.stage === 'running') && (
            <div
              ref={activeStageRef}
              className={`act-active-stage ${
                turn.stage === 'running' && turn.discipline === 'draw' && turn.word
                  ? 'act-draw-compact stack-xs'
                  : 'stack-md'
              }`}
            >
              {/* Countdown Timer Strip (ALWAYS at top during active turn!) */}
              <div className="act-timer-panel stack-xs">
                <div className="section-row-head">
                  <div className="player-ident" style={{ gap: 7 }}>
                    <Clock size={18} />
                    <strong
                      className={`mono act-timer-digits ${
                        displaySec <= 10 && turn.stage === 'running' ? 'urgent' : ''
                      }`}
                    >
                      {formatSec(displaySec)}
                    </strong>
                    {timeExpired && (
                      <span className="tag tag-danger">Zeit abgelaufen!</span>
                    )}
                    {(turn.pointsInTurn ?? 0) > 0 && (
                      <span className="tag tag-live">
                        +{turn.pointsInTurn} Pkt. ({turn.wordsSolvedInTurn ?? 0}✓)
                      </span>
                    )}
                  </div>

                  {turn.stage === 'ready' && canControlTurn ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={saving}
                      onClick={() => void handleStartTimer()}
                    >
                      <Play size={15} />
                      <span>Timer starten!</span>
                    </button>
                  ) : turn.stage === 'running' && !readOnly && !timeExpired ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={saving}
                      onClick={() => void handleTogglePause()}
                    >
                      {turn.timerPaused ? <Play size={14} /> : <Pause size={14} />}
                      <span>{turn.timerPaused ? 'Weiter' : 'Pause'}</span>
                    </button>
                  ) : null}
                </div>

                <div className="act-timer-bar-track">
                  <div
                    className={`act-timer-bar-fill ${
                      displaySec <= 10 && turn.stage === 'running' ? 'urgent' : ''
                    }`}
                    style={{ width: `${timerPct}%` }}
                  />
                </div>
              </div>

              {/* SUB-STATE 1: RUNNING BETWEEN WORDS (turn.word === null -> pick next word immediately!) */}
              {turn.stage === 'running' && !turn.word ? (
                timeExpired ? (
                  <div className="act-handoff-box stack-md">
                    <div className="stack-xs" style={{ textAlign: 'center' }}>
                      <h3 style={{ margin: 0 }}>Zeit abgelaufen!</h3>
                      <p className="muted-xs" style={{ margin: 0 }}>
                        Ausbeute in diesem Zug:{' '}
                        <strong>+{turn.pointsInTurn ?? 0} Punkte</strong> (
                        {turn.wordsSolvedInTurn ?? 0}{' '}
                        {(turn.wordsSolvedInTurn ?? 0) === 1 ? 'Wort' : 'Wörter'}{' '}
                        erraten).
                      </p>
                    </div>
                    {!readOnly && (
                      <button
                        type="button"
                        className="btn btn-primary btn-full"
                        disabled={saving}
                        onClick={() => void handleFinishTurn()}
                      >
                        <Check size={17} />
                        <span>Weiter zum nächsten Zug</span>
                      </button>
                    )}
                  </div>
                ) : canControlTurn ? (
                  <div className="act-next-word-box stack-sm">
                    <div className="section-row-head">
                      <strong>Nächstes Wort ziehen!</strong>
                      <span
                        className="act-disc-pill"
                        style={{ borderColor: discMeta.color, color: discMeta.color }}
                      >
                        {renderDisciplineIcon(
                          config.disciplineSelection === 'free'
                            ? freeDisciplineDraft
                            : turn.discipline,
                          13
                        )}
                        <span>
                          {
                            DISCIPLINE_META[
                              config.disciplineSelection === 'free'
                                ? freeDisciplineDraft
                                : turn.discipline
                            ].label
                          }
                        </span>
                      </span>
                    </div>

                    {config.disciplineSelection === 'free' && (
                      <div className="act-disc-choice-grid">
                        {(['explain', 'pantomime', 'draw'] as const).map((d) => {
                          const meta = DISCIPLINE_META[d];
                          const active = freeDisciplineDraft === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              className={`act-disc-choice-btn compact ${
                                active ? 'active' : ''
                              }`}
                              style={
                                active
                                  ? { borderColor: meta.color, color: meta.color }
                                  : undefined
                              }
                              onClick={() => setFreeDisciplineDraft(d)}
                            >
                              {renderDisciplineIcon(d, 15)}
                              <strong>{meta.label}</strong>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="act-diff-grid">
                      {(
                        [
                          [3, 'Leicht'],
                          [4, 'Mittel'],
                          [5, 'Schwer'],
                        ] as const
                      ).map(([pts, label]) => (
                        <button
                          key={pts}
                          type="button"
                          disabled={saving}
                          className={`act-diff-card compact diff-${pts}`}
                          onClick={() => void handlePickDifficulty(pts)}
                        >
                          <strong className="mono act-diff-num">{pts}</strong>
                          <strong>{label}</strong>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="text-btn"
                      style={{ alignSelf: 'center' }}
                      disabled={saving}
                      onClick={() => void handleFinishTurn()}
                    >
                      Zug vorzeitig beenden →
                    </button>
                  </div>
                ) : (
                  <div className="empty-box">
                    {nameOf(turn.actorPlayerId)} zieht gerade das nächste Wort…
                  </div>
                )
              ) : (
                /* SUB-STATE 2: ACTIVE WORD ON SCREEN */
                <>
                  {/* Secret Word Card: ONLY visible to the active actor! */}
                  {isMyActorTurn ? (
                    <button
                      type="button"
                      className={`act-secret-word-card ${
                        wordHidden ? 'masked' : ''
                      } ${
                        turn.discipline === 'draw' && turn.stage === 'running'
                          ? 'compact-draw'
                          : ''
                      }`}
                      onClick={() => setWordHidden((h) => !h)}
                    >
                      <div className="section-row-head" style={{ width: '100%' }}>
                        <span className="tag">
                          {turn.difficulty} Punkte ·{' '}
                          {turn.wordEra === 'modern'
                            ? 'Modern'
                            : turn.wordEra === 'custom'
                            ? 'Eigenes Wort'
                            : 'Klassik'}
                        </span>
                        <span className="muted-xs">
                          {wordHidden ? (
                            <>
                              <Eye size={13} style={{ verticalAlign: '-2px' }} /> Zeigen
                            </>
                          ) : (
                            <>
                              <EyeOff size={13} style={{ verticalAlign: '-2px' }} /> Verdecken
                            </>
                          )}
                        </span>
                      </div>

                      <div className="act-secret-word-text">
                        {wordHidden ? '••••••••' : turn.word}
                      </div>
                      <span className="muted-xs">{discMeta.ruleHint}</span>
                    </button>
                  ) : (
                    <div className="act-spectator-banner">
                      <div className="section-row-head">
                        <strong>
                          Begriff geheim ({turn.difficulty} Punkte)
                        </strong>
                        <span className="tag">{discMeta.label}</span>
                      </div>
                      <span className="muted-xs">
                        Rate mit! {nameOf(turn.actorPlayerId)} stellt gerade dar
                        {turn.discipline === 'draw' ? ' – Zeichnung erscheint live unten.' : '.'}
                      </span>
                    </div>
                  )}

                  {/* Integrated Digital Drawing Canvas (shown automatically on Zeichnen rounds!) */}
                  {turn.discipline === 'draw' && (
                    <ActivityCanvas
                      strokes={state.drawingStrokes}
                      canDraw={canControlTurn && turn.stage === 'running' && !timeExpired}
                      liveSyncEnabled={config.liveCanvasSync}
                      onSyncStrokes={handleSyncStrokes}
                    />
                  )}

                  {/* Resolution Buttons (keeps timer running while time left; ends turn on buzzer!) */}
                  {!readOnly && turn.stage === 'running' && (
                    <div className="stack-xs">
                      {state.mode === 'teams' ? (
                        turn.isOpenRound ? (
                          <>
                            <span className="field-label" style={{ marginBottom: 0 }}>
                              Offene Runde – welches Team hat es erraten? (+{turn.difficulty} Pkt.)
                            </span>
                            <div className="act-resolve-grid">
                              {state.teams.map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  disabled={saving}
                                  className="btn btn-secondary btn-sm"
                                  style={{ borderColor: t.color }}
                                  onClick={() =>
                                    void handleResolve({
                                      solved: true,
                                      solvedByTeamId: t.id,
                                    })
                                  }
                                >
                                  <span
                                    className="dot"
                                    style={{ backgroundColor: t.color }}
                                  />
                                  <span>{t.name}</span>
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              className={`btn btn-sm btn-full ${
                                timeExpired ? 'btn-danger' : 'btn-secondary'
                              }`}
                              disabled={saving}
                              onClick={() =>
                                void handleResolve({ solved: false }, timeExpired)
                              }
                            >
                              {timeExpired ? <X size={15} /> : <SkipForward size={15} />}
                              <span>
                                {timeExpired
                                  ? 'Zeit um – Zug beenden'
                                  : 'Überspringen (0 Pkt. · nächstes Wort)'}
                              </span>
                            </button>
                          </>
                        ) : (
                          <div className="inline-form">
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ flex: 1 }}
                              disabled={saving}
                              onClick={() =>
                                void handleResolve({
                                  solved: true,
                                  solvedByTeamId: turn.teamId,
                                })
                              }
                            >
                              <Check size={17} />
                              <span>
                                {timeExpired
                                  ? `Noch erraten! (+${turn.difficulty})`
                                  : `Erraten! (+${turn.difficulty} · weiter)`}
                              </span>
                            </button>
                            <button
                              type="button"
                              className={`btn ${timeExpired ? 'btn-danger' : 'btn-secondary'}`}
                              disabled={saving}
                              onClick={() =>
                                void handleResolve({ solved: false }, timeExpired)
                              }
                            >
                              {timeExpired ? <X size={17} /> : <SkipForward size={17} />}
                              <span>{timeExpired ? 'Zug beenden' : 'Überspringen'}</span>
                            </button>
                          </div>
                        )
                      ) : (
                        /* FFA Resolution: tap who guessed it (+pts for BOTH actor & guesser!) */
                        <>
                          <span className="field-label" style={{ marginBottom: 0 }}>
                            Wer hat es erraten? (+{turn.difficulty} Pkt. für beide!)
                          </span>
                          <div className="act-resolve-grid">
                            {state.activePlayerIds
                              .filter((pid) => pid !== turn.actorPlayerId)
                              .map((pid, idx) => (
                                <button
                                  key={pid}
                                  type="button"
                                  disabled={saving}
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    void handleResolve({
                                      solved: true,
                                      solvedByPlayerId: pid,
                                    })
                                  }
                                >
                                  <PlayerAvatarDot
                                    playerId={pid}
                                    players={players}
                                    name={nameOf(pid)}
                                    color={colorOf(pid, idx)}
                                    size={18}
                                  />
                                  <StyledPlayerName
                                    playerId={pid}
                                    players={players}
                                    name={nameOf(pid)}
                                  />
                                </button>
                              ))}
                          </div>
                          <button
                            type="button"
                            className={`btn btn-sm btn-full ${
                              timeExpired ? 'btn-danger' : 'btn-secondary'
                            }`}
                            disabled={saving}
                            onClick={() =>
                              void handleResolve({ solved: false }, timeExpired)
                            }
                          >
                            {timeExpired ? <X size={15} /> : <SkipForward size={15} />}
                            <span>
                              {timeExpired
                                ? 'Zeit um – Zug beenden'
                                : 'Überspringen (0 Pkt. · nächstes Wort)'}
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. Collapsible Turn History */}
      <div className="surface-card stack-xs">
        <button
          type="button"
          className="admin-collapse-trigger"
          onClick={() => setShowHistory((v) => !v)}
        >
          <div className="player-ident">
            <Flag size={14} />
            <strong>Runden-Verlauf ({state.history.length})</strong>
          </div>
          <ChevronDown
            size={15}
            style={{
              transform: showHistory ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.16s ease',
            }}
          />
        </button>

        {showHistory && (
          <div className="stack-xs" style={{ paddingTop: 6 }}>
            {state.history.length === 0 ? (
              <span className="muted-xs">Noch keine abgeschlossenen Züge.</span>
            ) : (
              [...state.history].reverse().map((h) => (
                <div key={h.id} className="act-history-row">
                  <div className="section-row-head">
                    <span className="player-ident" style={{ gap: 6 }}>
                      <strong>{h.word}</strong>
                      <span className="muted-xs">
                        ({DISCIPLINE_META[h.discipline].shortLabel} · {h.difficulty})
                      </span>
                    </span>
                    <span className={`tag ${h.solved ? 'tag-live' : ''}`}>
                      {h.solved ? `+${h.pointsAwarded}` : '0 Pkt.'}
                    </span>
                  </div>
                  <div className="muted-xs">
                    Darstellung:{' '}
                    <StyledPlayerName
                      playerId={h.actorPlayerId}
                      players={players}
                      name={nameOf(h.actorPlayerId)}
                    />
                    {h.solvedByPlayerId ? (
                      <>
                        {' · '}Erraten von{' '}
                        <StyledPlayerName
                          playerId={h.solvedByPlayerId}
                          players={players}
                          name={nameOf(h.solvedByPlayerId)}
                        />
                      </>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
