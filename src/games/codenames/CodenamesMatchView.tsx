import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Handshake,
  Hash,
  Infinity as InfinityIcon,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shield,
  Skull,
  SkipForward,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  applyCardGuess,
  createInitialCodenamesState,
  endCurrentTurn,
  generateFreshAntiRepeatSeed,
  getClassicRemainingCounts,
  getDuetProgress,
  setTurnClue,
  toggleCardMark,
} from './engine';
import type {
  ClassicCardColor,
  CodenamesAssignments,
  CodenamesCard,
  CodenamesConfig,
  CodenamesGameState,
  CodenamesRoundData,
  CodenamesTeam,
  DuetSide,
  DuetSideColor,
} from './types';

type LocalViewMode =
  | { kind: 'table' }
  | { kind: 'classic'; playerId: string | null; team: CodenamesTeam; role: 'operative' | 'spymaster' }
  | { kind: 'duet'; playerId: string | null; side: DuetSide };

const LOCAL_VIEW_KEY_PREFIX = 'spieleblock_cn_view_v1_';

function loadLocalView(matchId: string): LocalViewMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_VIEW_KEY_PREFIX}${matchId}`);
    if (!raw) return null;
    return JSON.parse(raw) as LocalViewMode;
  } catch {
    return null;
  }
}

function saveLocalView(matchId: string, view: LocalViewMode | null): void {
  if (typeof window === 'undefined') return;
  const key = `${LOCAL_VIEW_KEY_PREFIX}${matchId}`;
  if (!view) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, JSON.stringify(view));
  }
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatClueCount(count: number | 'unlimited' | null): string {
  if (count === null) return '';
  if (count === 'unlimited') return '∞';
  return String(count);
}

function getWordSizeClass(word: string): string {
  if (word.length >= 13) return 'word-xs';
  if (word.length >= 10) return 'word-sm';
  return '';
}

export const CodenamesMatchView: React.FC<
  MatchViewProps<CodenamesConfig, CodenamesRoundData>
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

  const [viewMode, setViewMode] = useState<LocalViewMode | null>(() =>
    loadLocalView(match.id)
  );
  const [privacyVeil, setPrivacyVeil] = useState(false);
  const [confirmSpymasterSwitch, setConfirmSpymasterSwitch] = useState(false);
  const [selectedCardIdx, setSelectedCardIdx] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showTeamPanel, setShowTeamPanel] = useState(false);
  const [saving, setSaving] = useState(false);

  // Optional Clue input draft
  const [clueWordDraft, setClueWordDraft] = useState('');
  const [clueCountDraft, setClueCountDraft] = useState<number | 'unlimited'>(2);
  const [showClueForm, setShowClueForm] = useState(false);

  // Optional Timer
  const [timerSec, setTimerSec] = useState<number>(config.timerSeconds || 120);
  const [timerRunning, setTimerRunning] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  // Initialize deterministic board on first open
  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current || readOnly) return;
    initRef.current = true;
    const fresh = createInitialCodenamesState(match.playerIds, config);
    const updated: Match<CodenamesConfig, CodenamesRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: {
        ...config,
        offlineSeedCode: fresh.seedCode,
        liveState: fresh,
      },
    };
    void onSaveMatch(updated);
  }, [state, readOnly, match, config, onSaveMatch]);

  // Reset timer when turn changes
  const prevTurnRef = useRef<number>(state?.turnNumber ?? 1);
  useEffect(() => {
    if (!state) return;
    if (prevTurnRef.current !== state.turnNumber) {
      prevTurnRef.current = state.turnNumber;
      setSelectedCardIdx(null);
      setShowClueForm(false);
      setClueWordDraft('');
      if (config.timerSeconds > 0) {
        setTimerSec(config.timerSeconds);
        setTimerRunning(false);
      }
    }
  }, [state?.turnNumber, config.timerSeconds, state]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const commitState = async (
    nextState: CodenamesGameState,
    roundRecord?: RoundRecord<CodenamesRoundData>
  ) => {
    if (saving) return;
    setSaving(true);
    try {
      const nextRounds = roundRecord
        ? [...match.rounds, roundRecord]
        : match.rounds;
      const isFinished =
        nextState.phase === 'finished' && Boolean(nextState.winner);
      const updated: Match<CodenamesConfig, CodenamesRoundData> = {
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
          offlineSeedCode: nextState.seedCode,
          liveState: nextState,
        },
      };
      await onSaveMatch(updated);
    } finally {
      setSaving(false);
    }
  };

  const applyViewChoice = async (
    nextView: LocalViewMode,
    updateAssignments?: CodenamesAssignments
  ) => {
    setViewMode(nextView);
    setPrivacyVeil(false);
    setConfirmSpymasterSwitch(false);
    saveLocalView(match.id, nextView);
    if (state && updateAssignments && !readOnly) {
      await commitState({ ...state, assignments: updateAssignments });
    }
  };

  const assignPlayerToClassicSlot = (
    assignments: CodenamesAssignments,
    playerId: string,
    team: CodenamesTeam,
    role: 'spymaster' | 'operative'
  ): CodenamesAssignments => {
    const clean: CodenamesAssignments = {
      ...assignments,
      redSpymasterIds: assignments.redSpymasterIds.filter((id) => id !== playerId),
      redOperativeIds: assignments.redOperativeIds.filter((id) => id !== playerId),
      blueSpymasterIds: assignments.blueSpymasterIds.filter((id) => id !== playerId),
      blueOperativeIds: assignments.blueOperativeIds.filter((id) => id !== playerId),
    };
    if (team === 'red' && role === 'spymaster') clean.redSpymasterIds.push(playerId);
    else if (team === 'red') clean.redOperativeIds.push(playerId);
    else if (role === 'spymaster') clean.blueSpymasterIds.push(playerId);
    else clean.blueOperativeIds.push(playerId);
    return clean;
  };

  const assignPlayerToDuetSide = (
    assignments: CodenamesAssignments,
    playerId: string,
    side: DuetSide
  ): CodenamesAssignments => {
    const clean: CodenamesAssignments = {
      ...assignments,
      sideAIds: assignments.sideAIds.filter((id) => id !== playerId),
      sideBIds: assignments.sideBIds.filter((id) => id !== playerId),
    };
    if (side === 'A') clean.sideAIds.push(playerId);
    else clean.sideBIds.push(playerId);
    return clean;
  };

  const handleCopySeed = async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(state.seedCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const classicRem = useMemo(
    () => (state ? getClassicRemainingCounts(state.cards) : { red: 0, blue: 0 }),
    [state]
  );
  const duetProg = useMemo(
    () =>
      state
        ? getDuetProgress(state.cards)
        : { found: 0, total: 15, remainingA: 0, remainingB: 0 },
    [state]
  );

  if (!state) {
    return (
      <div className="page-stack">
        <div className="surface-card empty-box">
          Codenames-Spielfeld wird erzeugt…
        </div>
      </div>
    );
  }

  const isFinished = state.phase === 'finished';
  const isClassic = state.variant === 'classic';
  const isDuet = state.variant === 'duet';

  // =========================================================================
  // 1. ROLE / SIDE PICKER GATE (before seeing any secret keycard!)
  // =========================================================================
  if (!viewMode && !isFinished) {
    return (
      <div className="page-stack">
        <div className="top-bar">
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
            <ArrowLeft size={20} />
          </button>
          <div className="top-bar-title">
            <strong>Codenames · {isClassic ? 'Klassisch' : 'Duett (Koop)'}</strong>
            <span className="muted-xs">
              Offline-Code: <strong className="mono">{state.seedCode}</strong> ·{' '}
              {state.boardSize}×{state.boardSize}
            </span>
          </div>
          <div style={{ width: 40 }} />
        </div>

        <div className="surface-card stack-md">
          <div className="stack-xs">
            <h3 className="card-title">Welche Ansicht nutzt dieses Handy?</h3>
            <p className="muted-xs" style={{ margin: 0 }}>
              {isClassic
                ? 'Erklärer:innen sehen die farbige Schlüsselkarte; Ermittler:innen & der Tisch-Modus sehen nur die Wörter.'
                : 'Seite A und Seite B sehen jeweils ihre eigene geheime Schlüsselkarte (9 grüne Wörter + 3 Attentäter).'}
            </p>
          </div>

          {isClassic ? (
            <div className="stack-sm">
              <div className="cn-role-entry-grid">
                <button
                  type="button"
                  className="cn-role-entry-btn red"
                  onClick={() =>
                    void applyViewChoice({
                      kind: 'classic',
                      playerId: null,
                      team: 'red',
                      role: 'operative',
                    })
                  }
                >
                  <Users size={20} />
                  <strong>Team Rot · Ermittler:in</strong>
                  <span className="muted-xs">Ohne Schlüsselkarte</span>
                </button>

                <button
                  type="button"
                  className="cn-role-entry-btn blue"
                  onClick={() =>
                    void applyViewChoice({
                      kind: 'classic',
                      playerId: null,
                      team: 'blue',
                      role: 'operative',
                    })
                  }
                >
                  <Users size={20} />
                  <strong>Team Blau · Ermittler:in</strong>
                  <span className="muted-xs">Ohne Schlüsselkarte</span>
                </button>

                <button
                  type="button"
                  className="cn-role-entry-btn red spymaster"
                  onClick={() =>
                    void applyViewChoice({
                      kind: 'classic',
                      playerId: null,
                      team: 'red',
                      role: 'spymaster',
                    })
                  }
                >
                  <Eye size={20} />
                  <strong>Team Rot · Erklärer:in</strong>
                  <span className="muted-xs">Mit geheimer Schlüsselkarte</span>
                </button>

                <button
                  type="button"
                  className="cn-role-entry-btn blue spymaster"
                  onClick={() =>
                    void applyViewChoice({
                      kind: 'classic',
                      playerId: null,
                      team: 'blue',
                      role: 'spymaster',
                    })
                  }
                >
                  <Eye size={20} />
                  <strong>Team Blau · Erklärer:in</strong>
                  <span className="muted-xs">Mit geheimer Schlüsselkarte</span>
                </button>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => void applyViewChoice({ kind: 'table' })}
              >
                <Shield size={16} />
                <span>Tisch-Modus (nur öffentliches Spielfeld für die Mitte)</span>
              </button>

              {/* Quick direct identity link from match players */}
              {match.playerIds.length > 0 && (
                <div className="stack-xs">
                  <span className="field-label" style={{ marginBottom: 0 }}>
                    Oder direkt mit deinem Namen beitreten (für Statistik &amp; Vormerken):
                  </span>
                  <div className="chip-row">
                    {match.playerIds.map((pid, idx) => {
                      const inRedSpy = state.assignments.redSpymasterIds.includes(pid);
                      const inRedOp = state.assignments.redOperativeIds.includes(pid);
                      const inBlueSpy = state.assignments.blueSpymasterIds.includes(pid);
                      const team: CodenamesTeam = inRedSpy || inRedOp ? 'red' : 'blue';
                      const role: 'spymaster' | 'operative' =
                        inRedSpy || inBlueSpy ? 'spymaster' : 'operative';
                      return (
                        <button
                          key={pid}
                          type="button"
                          className="player-chip"
                          onClick={() =>
                            void applyViewChoice({
                              kind: 'classic',
                              playerId: pid,
                              team,
                              role,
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
                          <span>
                            <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} /> (
                            {team === 'red' ? 'Rot' : 'Blau'}
                            {role === 'spymaster' ? ' · Erkl.' : ''})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="stack-sm">
              <div className="cn-role-entry-grid">
                <button
                  type="button"
                  className="cn-role-entry-btn duet-a"
                  onClick={() =>
                    void applyViewChoice({
                      kind: 'duet',
                      playerId: state.assignments.sideAIds[0] ?? null,
                      side: 'A',
                    })
                  }
                >
                  <Handshake size={20} />
                  <strong>Seite A (Schlüsselkarte A)</strong>
                  <span className="muted-xs">
                    {state.assignments.sideAIds.map(nameOf).join(', ') || 'Team A'}
                  </span>
                </button>

                <button
                  type="button"
                  className="cn-role-entry-btn duet-b"
                  onClick={() =>
                    void applyViewChoice({
                      kind: 'duet',
                      playerId: state.assignments.sideBIds[0] ?? null,
                      side: 'B',
                    })
                  }
                >
                  <Handshake size={20} />
                  <strong>Seite B (Schlüsselkarte B)</strong>
                  <span className="muted-xs">
                    {state.assignments.sideBIds.map(nameOf).join(', ') || 'Team B'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => void applyViewChoice({ kind: 'table' })}
              >
                <Shield size={16} />
                <span>Tisch-Modus (nur öffentliches Spielfeld)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Determine keycard visibility on this device
  const hasSecretKeycard =
    !isFinished &&
    ((viewMode?.kind === 'classic' && viewMode.role === 'spymaster') ||
      viewMode?.kind === 'duet');

  const showKeycardColors = isFinished || (hasSecretKeycard && !privacyVeil);
  const myPlayerId =
    viewMode && viewMode.kind !== 'table' ? viewMode.playerId : null;

  const myRoleLabel = !viewMode
    ? 'Übersicht'
    : viewMode.kind === 'table'
    ? 'Tisch-Modus'
    : viewMode.kind === 'classic'
    ? `${viewMode.team === 'red' ? 'Rot' : 'Blau'} · ${
        viewMode.role === 'spymaster' ? 'Erklärer:in' : 'Ermittler:in'
      }`
    : `Duett · Seite ${viewMode.side}`;

  const selectedCard: CodenamesCard | null =
    selectedCardIdx !== null ? state.cards[selectedCardIdx] ?? null : null;

  const isSuddenDeath = isDuet && state.duetTurnsLeft <= 0 && !isFinished;

  // Handle committing a guess (2nd step confirmation!)
  const handleConfirmReveal = async (cardIndex: number) => {
    if (readOnly || saving || isFinished) return;
    const { nextState, closedRecord } = applyCardGuess(
      state,
      cardIndex,
      match.playerIds,
      myPlayerId
    );
    setSelectedCardIdx(null);

    let roundRec: RoundRecord<CodenamesRoundData> | undefined;
    if (closedRecord) {
      const hits = closedRecord.guesses.filter((g) => g.outcome === 'hit').length;
      const scores: Record<string, number> = {};
      for (const pid of match.playerIds) {
        scores[pid] = nextState.winner?.winnerIds.includes(pid) ? 1 : 0;
      }
      roundRec = {
        id: createId(),
        roundNumber: match.rounds.length + 1,
        timestamp: Date.now(),
        scores,
        data: {
          turnNumber: closedRecord.turnNumber,
          actor: closedRecord.actor,
          clueWord: closedRecord.word,
          clueCount: closedRecord.count,
          hits,
          summary: `${closedRecord.word}${
            closedRecord.count !== null ? ` (${formatClueCount(closedRecord.count)})` : ''
          }: ${hits} Treffer`,
        },
      };
    }

    await commitState(nextState, roundRec);
  };

  const handleEndTurn = async () => {
    if (readOnly || saving || isFinished) return;
    const { nextState, closedRecord } = endCurrentTurn(state);
    setSelectedCardIdx(null);

    let roundRec: RoundRecord<CodenamesRoundData> | undefined;
    if (closedRecord) {
      const hits = closedRecord.guesses.filter((g) => g.outcome === 'hit').length;
      const scores: Record<string, number> = {};
      for (const pid of match.playerIds) scores[pid] = 0;
      roundRec = {
        id: createId(),
        roundNumber: match.rounds.length + 1,
        timestamp: Date.now(),
        scores,
        data: {
          turnNumber: closedRecord.turnNumber,
          actor: closedRecord.actor,
          clueWord: closedRecord.word,
          clueCount: closedRecord.count,
          hits,
          summary: `${closedRecord.word}: ${hits} Treffer`,
        },
      };
    }

    await commitState(nextState, roundRec);
  };

  const handleSubmitClue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving || isFinished) return;
    const next = setTurnClue(
      state,
      clueWordDraft,
      clueCountDraft,
      myPlayerId
    );
    setShowClueForm(false);
    setClueWordDraft('');
    await commitState(next);
  };

  const handleToggleMark = async (cardIndex: number) => {
    if (readOnly || saving || isFinished) return;
    const markerId = myPlayerId || (viewMode?.kind === 'classic' ? `team_${viewMode.team}` : 'table');
    const next = toggleCardMark(state, cardIndex, markerId);
    await commitState(next);
  };

  // Compute CSS class for a single card
  const getCardVisualClass = (card: CodenamesCard): string => {
    const classes = ['cn-card'];
    if (selectedCardIdx === card.index) classes.push('is-selected');

    if (isClassic) {
      const col: ClassicCardColor = card.classicColor ?? 'neutral';
      if (card.revealed) {
        classes.push('revealed', `color-${col}`);
      } else if (showKeycardColors) {
        classes.push('keycard-hint', `hint-${col}`);
      }
      return classes.join(' ');
    }

    // Duet mode
    if (card.revealed) {
      const isAssassin =
        card.duetColorA === 'assassin' || card.duetColorB === 'assassin';
      const isAnyGreen =
        card.duetColorA === 'green' || card.duetColorB === 'green';
      classes.push(
        'revealed',
        isAnyGreen ? 'color-green' : isAssassin ? 'color-assassin' : 'color-neutral'
      );
      return classes.join(' ');
    }

    if (isFinished) {
      // Reveal all unfound greens & assassins at game end!
      if (card.duetColorA === 'green' || card.duetColorB === 'green') {
        classes.push('keycard-hint', 'hint-green');
      } else if (card.duetColorA === 'assassin' || card.duetColorB === 'assassin') {
        classes.push('keycard-hint', 'hint-assassin');
      } else {
        classes.push('keycard-hint', 'hint-neutral');
      }
      return classes.join(' ');
    }

    if (showKeycardColors && viewMode?.kind === 'duet') {
      const myCol: DuetSideColor =
        (viewMode.side === 'A' ? card.duetColorA : card.duetColorB) ?? 'neutral';
      classes.push('keycard-hint', `hint-${myCol}`);
    }
    return classes.join(' ');
  };

  const canEnterClue =
    !isFinished &&
    !readOnly &&
    !isSuddenDeath &&
    ((isClassic &&
      viewMode?.kind === 'classic' &&
      viewMode.role === 'spymaster' &&
      viewMode.team === state.activeTurn) ||
      (isDuet &&
        viewMode?.kind === 'duet' &&
        viewMode.side === state.activeTurn) ||
      viewMode?.kind === 'table');

  const canGuessCards =
    !isFinished &&
    !readOnly &&
    !(viewMode?.kind === 'classic' && viewMode.role === 'spymaster');

  return (
    <div className="page-stack cn-match-root">
      {/* 1. Top Bar with Offline Seed Code + 1-Click Privacy Veil */}
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>

        <div className="top-bar-title">
          <div className="top-bar-title-row">
            <strong>Codenames</strong>
            <button
              type="button"
              className="cn-seed-pill"
              onClick={() => void handleCopySeed()}
              title="Offline-Spielcode kopieren"
            >
              <Hash size={11} />
              <span className="mono">{state.seedCode}</span>
              {copiedCode ? <Check size={11} /> : <Copy size={11} />}
            </button>
          </div>
          <span className="muted-xs">{myRoleLabel}</span>
        </div>

        <div className="row-actions" style={{ gap: 6 }}>
          {hasSecretKeycard && (
            <button
              type="button"
              className={`icon-btn ${privacyVeil ? 'cn-veil-active' : ''}`}
              onClick={() => setPrivacyVeil((v) => !v)}
              aria-label="Sichtschutz für Schlüsselkarte"
              title={
                privacyVeil
                  ? 'Schlüsselkarte wieder zeigen'
                  : 'Sichtschutz (Farben kurz verstecken)'
              }
            >
              {privacyVeil ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowTeamPanel((v) => !v)}
            aria-label="Rolle oder Team wechseln"
            title="Ansicht / Teams wechseln"
          >
            <Users size={18} />
          </button>
        </div>
      </div>

      {/* 2. Victory / Defeat Banner */}
      {isFinished && state.winner && (
        <div
          className={`surface-card stack-sm ${
            state.winner.outcome === 'duet_loss'
              ? 'banner-warn'
              : 'banner-winner'
          }`}
        >
          <div className="player-ident">
            {state.winner.outcome === 'duet_loss' ? (
              <Skull size={25} color="#ef4444" />
            ) : (
              <Trophy size={25} className="gold-icon" />
            )}
            <div>
              <h2 style={{ margin: 0 }}>{state.winner.title}</h2>
              <span className="muted-xs">{state.winner.subtitle}</span>
            </div>
          </div>

          <div className="inline-form">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() =>
                onRematch({
                  ...match,
                  config: {
                    ...config,
                    offlineSeedCode: generateFreshAntiRepeatSeed(
                      config.variant,
                      config.boardSize,
                      config.customWords
                    ),
                    liveState: undefined,
                  },
                })
              }
            >
              <RotateCcw size={15} />
              <span>Neue Runde</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onBack}
            >
              Beenden
            </button>
          </div>
        </div>
      )}

      {/* 3. Scoreboard & Active Turn HUD */}
      <div className="surface-card cn-hud-card stack-xs">
        {isClassic ? (
          <div className="cn-score-bar">
            <div
              className={`cn-team-pill red ${
                !isFinished && state.activeTurn === 'red' ? 'active' : ''
              }`}
            >
              <span>Rot</span>
              <strong className="mono">{classicRem.red}</strong>
            </div>

            <div className="cn-turn-center">
              <span className="muted-xs">Zug {state.turnNumber}</span>
              <strong>
                {isFinished
                  ? 'Beendet'
                  : state.activeTurn === 'red'
                  ? 'Rot am Zug'
                  : 'Blau am Zug'}
              </strong>
            </div>

            <div
              className={`cn-team-pill blue ${
                !isFinished && state.activeTurn === 'blue' ? 'active' : ''
              }`}
            >
              <strong className="mono">{classicRem.blue}</strong>
              <span>Blau</span>
            </div>
          </div>
        ) : (
          <div className="cn-score-bar">
            <div className="cn-team-pill green active">
              <span>Gefunden</span>
              <strong className="mono">
                {duetProg.found}/{duetProg.total}
              </strong>
            </div>

            <div className="cn-turn-center">
              <span className="muted-xs">
                {isSuddenDeath ? 'SUDDEN DEATH!' : `Zug ${state.turnNumber}`}
              </span>
              <strong>
                {isFinished
                  ? 'Beendet'
                  : isSuddenDeath
                  ? 'Ohne Hinweis raten!'
                  : state.activeTurn === 'A'
                  ? 'A erklärt → B rät'
                  : 'B erklärt → A rät'}
              </strong>
            </div>

            <div
              className={`cn-team-pill ${
                state.duetTurnsLeft <= 2 ? 'red' : 'blue'
              }`}
            >
              <span>Züge</span>
              <strong className="mono">{state.duetTurnsLeft}</strong>
            </div>
          </div>
        )}

        {/* Active Clue Strip + Optional Clue Entry + Optional Timer */}
        {!isFinished && (
          <div className="cn-hud-subrow">
            {state.currentClue ? (
              <div className="cn-active-clue-badge">
                <span className="muted-xs">Hinweis:</span>
                <strong>{state.currentClue.word || 'Mündlich'}</strong>
                {state.currentClue.count !== null && (
                  <span className="cn-clue-num-pill mono">
                    {formatClueCount(state.currentClue.count)}
                  </span>
                )}
                {typeof state.currentClue.count === 'number' &&
                  state.currentClue.count > 0 && (
                    <span className="muted-xs mono">
                      ({state.currentClue.guessesUsed}/{state.currentClue.count}+1)
                    </span>
                  )}
              </div>
            ) : (
              <span className="muted-xs">
                {isSuddenDeath
                  ? 'Jeder Fehlgriff beendet das Spiel!'
                  : 'Hinweis mündlich sagen oder optional eintippen'}
              </span>
            )}

            <div className="row-actions" style={{ gap: 6 }}>
              {config.timerSeconds > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 30, padding: '3px 8px' }}
                  onClick={() => setTimerRunning((r) => !r)}
                >
                  {timerRunning ? <Pause size={13} /> : <Clock size={13} />}
                  <span className="mono">{formatTimer(timerSec)}</span>
                </button>
              )}

              {canEnterClue && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 30, padding: '3px 8px' }}
                  onClick={() => setShowClueForm((v) => !v)}
                >
                  <Send size={13} />
                  <span>{state.currentClue ? 'Ändern' : 'Hinweis'}</span>
                </button>
              )}

              {!readOnly && !isSuddenDeath && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 30, padding: '3px 8px' }}
                  disabled={saving}
                  onClick={() => void handleEndTurn()}
                  title="Zug beenden und weitergeben"
                >
                  <SkipForward size={13} />
                  <span>Weiter</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Optional Clue Entry Drawer */}
        {showClueForm && canEnterClue && (
          <form className="cn-clue-form stack-xs" onSubmit={handleSubmitClue}>
            <div className="inline-form">
              <input
                type="text"
                className="input-field"
                placeholder="Hinweis-Wort (oder leer für mündlich)…"
                value={clueWordDraft}
                onChange={(e) => setClueWordDraft(e.target.value)}
                maxLength={28}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} />
                <span>Senden</span>
              </button>
            </div>
            <div className="cn-count-pills">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`cn-count-btn mono ${
                    clueCountDraft === num ? 'active' : ''
                  }`}
                  onClick={() => setClueCountDraft(num)}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                className={`cn-count-btn ${
                  clueCountDraft === 'unlimited' ? 'active' : ''
                }`}
                onClick={() => setClueCountDraft('unlimited')}
                aria-label="Unbegrenzt"
              >
                <InfinityIcon size={14} />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 4. Role / Team Switcher Drawer */}
      {showTeamPanel && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <strong>Ansicht &amp; Rollen wechseln</strong>
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowTeamPanel(false)}
            >
              Schließen
            </button>
          </div>

          {isClassic ? (
            <div className="stack-xs">
              <div className="chip-row">
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    void applyViewChoice({
                      kind: 'classic',
                      playerId: myPlayerId,
                      team: 'red',
                      role: 'operative',
                    });
                    setShowTeamPanel(false);
                  }}
                >
                  Rot · Ermittler:in
                </button>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    void applyViewChoice({
                      kind: 'classic',
                      playerId: myPlayerId,
                      team: 'blue',
                      role: 'operative',
                    });
                    setShowTeamPanel(false);
                  }}
                >
                  Blau · Ermittler:in
                </button>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    void applyViewChoice({ kind: 'table' });
                    setShowTeamPanel(false);
                  }}
                >
                  Tisch-Modus
                </button>
              </div>

              {!confirmSpymasterSwitch ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmSpymasterSwitch(true)}
                >
                  <Eye size={14} />
                  <span>Zu Erklärer:in (Schlüsselkarte) wechseln…</span>
                </button>
              ) : (
                <div className="inline-hint hint-warn stack-xs">
                  <span>Achtung: Zeigt sofort die geheime Schlüsselkarte!</span>
                  <div className="inline-form">
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        const nextAss = myPlayerId
                          ? assignPlayerToClassicSlot(
                              state.assignments,
                              myPlayerId,
                              'red',
                              'spymaster'
                            )
                          : undefined;
                        void applyViewChoice(
                          {
                            kind: 'classic',
                            playerId: myPlayerId,
                            team: 'red',
                            role: 'spymaster',
                          },
                          nextAss
                        );
                        setShowTeamPanel(false);
                      }}
                    >
                      Rot Erklärer:in
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        const nextAss = myPlayerId
                          ? assignPlayerToClassicSlot(
                              state.assignments,
                              myPlayerId,
                              'blue',
                              'spymaster'
                            )
                          : undefined;
                        void applyViewChoice(
                          {
                            kind: 'classic',
                            playerId: myPlayerId,
                            team: 'blue',
                            role: 'spymaster',
                          },
                          nextAss
                        );
                        setShowTeamPanel(false);
                      }}
                    >
                      Blau Erklärer:in
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Team Assignment list for Stats */}
              {match.playerIds.length > 0 && !readOnly && (
                <div className="stack-xs" style={{ marginTop: 4 }}>
                  <span className="muted-xs">Team-Zuordnung (für Statistiken):</span>
                  {match.playerIds.map((pid) => {
                    const isRS = state.assignments.redSpymasterIds.includes(pid);
                    const isRO = state.assignments.redOperativeIds.includes(pid);
                    const isBS = state.assignments.blueSpymasterIds.includes(pid);
                    return (
                      <div key={pid} className="cn-assign-row">
                        <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                          <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                        </span>
                        <div className="row-actions" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className={`cozy-avatar-cat-pill ${isRS ? 'active' : ''}`}
                            onClick={() =>
                              void commitState({
                                ...state,
                                assignments: assignPlayerToClassicSlot(
                                  state.assignments,
                                  pid,
                                  'red',
                                  'spymaster'
                                ),
                              })
                            }
                          >
                            R-Erkl.
                          </button>
                          <button
                            type="button"
                            className={`cozy-avatar-cat-pill ${isRO ? 'active' : ''}`}
                            onClick={() =>
                              void commitState({
                                ...state,
                                assignments: assignPlayerToClassicSlot(
                                  state.assignments,
                                  pid,
                                  'red',
                                  'operative'
                                ),
                              })
                            }
                          >
                            R-Erm.
                          </button>
                          <button
                            type="button"
                            className={`cozy-avatar-cat-pill ${isBS ? 'active' : ''}`}
                            onClick={() =>
                              void commitState({
                                ...state,
                                assignments: assignPlayerToClassicSlot(
                                  state.assignments,
                                  pid,
                                  'blue',
                                  'spymaster'
                                ),
                              })
                            }
                          >
                            B-Erkl.
                          </button>
                          <button
                            type="button"
                            className={`cozy-avatar-cat-pill ${
                              !isRS && !isRO && !isBS ? 'active' : ''
                            }`}
                            onClick={() =>
                              void commitState({
                                ...state,
                                assignments: assignPlayerToClassicSlot(
                                  state.assignments,
                                  pid,
                                  'blue',
                                  'operative'
                                ),
                              })
                            }
                          >
                            B-Erm.
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="chip-row">
              <button
                type="button"
                className="pill-btn"
                onClick={() => {
                  const nextAss = myPlayerId
                    ? assignPlayerToDuetSide(state.assignments, myPlayerId, 'A')
                    : undefined;
                  void applyViewChoice(
                    { kind: 'duet', playerId: myPlayerId, side: 'A' },
                    nextAss
                  );
                  setShowTeamPanel(false);
                }}
              >
                Seite A (Schlüssel A)
              </button>
              <button
                type="button"
                className="pill-btn"
                onClick={() => {
                  const nextAss = myPlayerId
                    ? assignPlayerToDuetSide(state.assignments, myPlayerId, 'B')
                    : undefined;
                  void applyViewChoice(
                    { kind: 'duet', playerId: myPlayerId, side: 'B' },
                    nextAss
                  );
                  setShowTeamPanel(false);
                }}
              >
                Seite B (Schlüssel B)
              </button>
              <button
                type="button"
                className="pill-btn"
                onClick={() => {
                  void applyViewChoice({ kind: 'table' });
                  setShowTeamPanel(false);
                }}
              >
                Tisch-Modus
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. Privacy Veil Notice (when Spymaster / Duet hides keycard colors) */}
      {privacyVeil && hasSecretKeycard && (
        <div className="inline-hint hint-success" style={{ justifyContent: 'space-between' }}>
          <span>Sichtschutz aktiv – Schlüsselkarten-Farben sind ausgeblendet.</span>
          <button
            type="button"
            className="text-btn"
            onClick={() => setPrivacyVeil(false)}
          >
            Anzeigen
          </button>
        </div>
      )}

      {/* 6. THE 5×5 / 4×4 CODENAMES BOARD */}
      <div
        className={`cn-board-grid size-${state.boardSize}`}
        role="grid"
        aria-label="Codenames-Spielfeld"
      >
        {state.cards.map((card) => {
          const marks = card.markedByPlayerIds ?? [];
          const isAssassinKey =
            showKeycardColors &&
            ((isClassic && card.classicColor === 'assassin') ||
              (isDuet &&
                viewMode?.kind === 'duet' &&
                (viewMode.side === 'A'
                  ? card.duetColorA === 'assassin'
                  : card.duetColorB === 'assassin')) ||
              (isDuet &&
                isFinished &&
                (card.duetColorA === 'assassin' ||
                  card.duetColorB === 'assassin')));

          const showDuetNeutralBadge =
            isDuet && !card.revealed && (card.duetNeutralByA || card.duetNeutralByB);

          return (
            <button
              key={card.index}
              type="button"
              className={getCardVisualClass(card)}
              onClick={() => {
                if (card.revealed || isFinished) return;
                setSelectedCardIdx((prev) =>
                  prev === card.index ? null : card.index
                );
              }}
            >
              {/* Assassin Skull Corner Indicator (on revealed or keycard) */}
              {((card.revealed &&
                ((isClassic && card.classicColor === 'assassin') ||
                  (isDuet &&
                    (card.duetColorA === 'assassin' ||
                      card.duetColorB === 'assassin') &&
                    card.duetColorA !== 'green' &&
                    card.duetColorB !== 'green'))) ||
                isAssassinKey) && (
                <span className="cn-card-skull" aria-hidden="true">
                  <Skull size={11} />
                </span>
              )}

              {/* Duet Neutral Bystander Chips (tracks which side already hit neutral!) */}
              {showDuetNeutralBadge && (
                <span className="cn-duet-neutral-chip" aria-label="Neutral markiert">
                  {card.duetNeutralByA && card.duetNeutralByB
                    ? 'A·B'
                    : card.duetNeutralByA
                    ? 'A'
                    : 'B'}
                </span>
              )}

              <span className={`cn-card-word ${getWordSizeClass(card.word)}`}>
                {card.word}
              </span>

              {/* Unverbindliches Vormerken Dots / Avatars */}
              {!card.revealed && marks.length > 0 && (
                <span className="cn-card-marks" aria-hidden="true">
                  {marks.slice(0, 3).map((mid, i) => {
                    const isRealPlayer = match.playerIds.includes(mid);
                    return isRealPlayer ? (
                      <PlayerAvatarDot
                        key={mid}
                        playerId={mid}
                        players={players}
                        name={nameOf(mid)}
                        color={colorOf(mid, i)}
                        size={14}
                      />
                    ) : (
                      <span
                        key={mid}
                        className="cn-mark-dot"
                        style={{
                          backgroundColor:
                            mid === 'team_red'
                              ? '#ef4444'
                              : mid === 'team_blue'
                              ? '#3b82f6'
                              : '#f59e0b',
                        }}
                      />
                    );
                  })}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 7. 2-STEP ANTI-MISCLICK CONFIRMATION BAR (Word Zoom + Vormerken + Aufdecken) */}
      {selectedCard && !selectedCard.revealed && !isFinished && (
        <div className="surface-card cn-confirm-bar stack-xs">
          <div className="section-row-head">
            <div className="stack-xs" style={{ gap: 1 }}>
              <span className="muted-xs">Ausgewählte Karte</span>
              <strong style={{ fontSize: '1.15rem' }}>{selectedCard.word}</strong>
            </div>
            <button
              type="button"
              className="mini-icon-btn"
              onClick={() => setSelectedCardIdx(null)}
              aria-label="Auswahl schließen"
            >
              <X size={16} />
            </button>
          </div>

          {canGuessCards ? (
            <div className="inline-form">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                disabled={saving}
                onClick={() => void handleToggleMark(selectedCard.index)}
              >
                <Bookmark size={15} />
                <span>Vormerken</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={saving}
                onClick={() => void handleConfirmReveal(selectedCard.index)}
              >
                <Check size={15} />
                <span>Aufdecken</span>
              </button>
            </div>
          ) : (
            <span className="muted-xs">
              Als Erklärer:in deckst du keine Karten auf – deine Ermittler:innen tippen (oder wechsle in den Tisch-Modus).
            </span>
          )}
        </div>
      )}

      {/* Duet Give-Up Button during Sudden Death */}
      {isSuddenDeath && !readOnly && (
        <button
          type="button"
          className="btn btn-secondary btn-sm btn-full"
          disabled={saving}
          onClick={() =>
            void commitState({
              ...state,
              phase: 'finished',
              winner: {
                outcome: 'duet_loss',
                reason: 'out_of_turns',
                title: 'Mission beendet',
                subtitle: `${duetProg.found} von ${duetProg.total} Begriffen gefunden.`,
                winnerIds: [],
              },
            })
          }
        >
          <Flag size={14} />
          <span>Sudden Death aufgeben &amp; Lösung zeigen</span>
        </button>
      )}

      {/* 8. Collapsible Clue & Guess History */}
      <div className="surface-card stack-xs">
        <button
          type="button"
          className="admin-collapse-trigger"
          onClick={() => setShowHistory((v) => !v)}
        >
          <div className="player-ident">
            <Play size={14} />
            <strong>Hinweis-Verlauf ({state.clueHistory.length})</strong>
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
            {state.clueHistory.length === 0 ? (
              <span className="muted-xs">Noch keine abgeschlossenen Züge.</span>
            ) : (
              [...state.clueHistory].reverse().map((rec) => (
                <div key={rec.id} className="cn-history-row">
                  <div className="section-row-head">
                    <span className="player-ident" style={{ gap: 6 }}>
                      <span className={`cn-actor-dot actor-${rec.actor}`} />
                      <strong>
                        {rec.word}
                        {rec.count !== null ? ` · ${formatClueCount(rec.count)}` : ''}
                      </strong>
                    </span>
                    <span className="muted-xs">Zug {rec.turnNumber}</span>
                  </div>
                  {rec.guesses.length > 0 && (
                    <div className="chip-row" style={{ marginTop: 4 }}>
                      {rec.guesses.map((g, gi) => (
                        <span
                          key={`${rec.id}-${gi}`}
                          className={`cn-guess-pill outcome-${g.outcome}`}
                        >
                          {g.word}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Team Members Recap Footer (Finished) */}
      {isFinished && state.winner && state.winner.winnerIds.length > 0 && (
        <div className="surface-card stack-xs">
          <span className="field-label" style={{ marginBottom: 0 }}>
            Sieger:innen dieser Partie
          </span>
          <div className="chip-row">
            {state.winner.winnerIds.map((pid, idx) => (
              <span key={pid} className="cozy-inline-player-pill">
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
                  as="strong"
                />
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
