import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Edit3,
  Flag,
  Hash,
  Infinity as InfinityIcon,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { GameIcon } from '../../components/GameIcon';
import { CozyOnlyAvatar, PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { ScoreLineChart } from '../../components/ScoreLineChart';
import { useDesign } from '../../core/designContext';
import { createId, pickNextColor } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, Player, RoundRecord } from '../../core/types';
import { DoppelkopfDigitalMatchView } from './DoppelkopfDigitalMatchView';
import { DoppelkopfRoundEntry } from './DoppelkopfRoundEntry';
import { DOKO_GAME_PRESETS } from './DoppelkopfSetupForm';
import {
  computeDokoSeats,
  evaluateDokoMatch,
  getNextDokoDealerId,
} from './scoring';
import type { DokoConfig, DokoEndMode, DokoRoundData } from './types';

export const DoppelkopfMatchView: React.FC<
  MatchViewProps<DokoConfig, DokoRoundData>
> = (props) => {
  if (props.match.config.playMode === 'digital') {
    return <DoppelkopfDigitalMatchView {...props} />;
  }
  return <DoppelkopfScoringMatchView {...props} />;
};

const DoppelkopfScoringMatchView: React.FC<
  MatchViewProps<DokoConfig, DokoRoundData>
> = ({ match, players, onSaveMatch, onAddPlayer, onBack, onRematch, readOnly = false }) => {
  const { designStyle, resolvedTheme } = useDesign();
  const [entryMode, setEntryMode] = useState<'closed' | 'new' | 'edit'>('closed');
  const [editingRoundIndex, setEditingRoundIndex] = useState<number | null>(null);
  const [showChart, setShowChart] = useState(false);
  const [showSeatControls, setShowSeatControls] = useState(false);

  // Editable game length modal state
  const [showLengthModal, setShowLengthModal] = useState(false);
  const [draftEndMode, setDraftEndMode] = useState<DokoEndMode>(
    match.config.endMode
  );
  const [draftTargetGames, setDraftTargetGames] = useState<number>(
    match.config.targetGames
  );

  // Mid-game player join modal
  const [showAddPlayer, setShowAddPlayer] = useState(false);

  useEffect(() => {
    if (readOnly) {
      if (entryMode !== 'closed') {
        setEntryMode('closed');
        setEditingRoundIndex(null);
      }
      if (showAddPlayer) setShowAddPlayer(false);
      if (showSeatControls) setShowSeatControls(false);
      if (showLengthModal) setShowLengthModal(false);
    }
  }, [readOnly, entryMode, showAddPlayer, showSeatControls, showLengthModal]);
  const [joinSource, setJoinSource] = useState<'pool' | 'new'>('pool');
  const [selectedPoolId, setSelectedPoolId] = useState<string>('');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [joinStartPoints, setJoinStartPoints] = useState<number>(0);

  const evaluation = useMemo(() => evaluateDokoMatch(match), [match]);
  const pausedIds = match.config.pausedPlayerIds ?? [];

  const currentSeats = useMemo(
    () =>
      computeDokoSeats(
        match.playerIds,
        match.config.currentDealerId ?? match.playerIds[0],
        pausedIds
      ),
    [match.playerIds, match.config.currentDealerId, pausedIds]
  );

  const availablePoolPlayers = useMemo(
    () => players.filter((p) => !match.playerIds.includes(p.id)),
    [players, match.playerIds]
  );

  const sortedPlayers = useMemo(() => {
    return [...match.playerIds].sort(
      (a, b) => (evaluation.totals[b] ?? 0) - (evaluation.totals[a] ?? 0)
    );
  }, [match.playerIds, evaluation.totals]);

  const activeNonPausedCount = match.playerIds.filter(
    (pid) => !pausedIds.includes(pid)
  ).length;

  const openLengthSettings = () => {
    setDraftEndMode(match.config.endMode);
    setDraftTargetGames(
      Math.max(match.config.targetGames || 24, match.rounds.length + 4)
    );
    setShowLengthModal(true);
  };

  const handleSaveLengthSettings = async () => {
    const cleanTarget = Math.max(1, Math.trunc(draftTargetGames || 24));
    const updatedConfig: DokoConfig = {
      ...match.config,
      endMode: draftEndMode,
      targetGames: cleanTarget,
    };

    const draft: Match<DokoConfig, DokoRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: updatedConfig,
    };

    const nextEval = evaluateDokoMatch(draft);
    const shouldFinish = nextEval.goalReached;

    await onSaveMatch({
      ...draft,
      status: shouldFinish ? 'finished' : 'active',
      winnerIds: shouldFinish ? nextEval.leaderIds : [],
      finishedAt: shouldFinish ? Date.now() : undefined,
    });
    setShowLengthModal(false);
  };

  const togglePausePlayer = async (pid: string) => {
    const isCurrentlyPaused = pausedIds.includes(pid);
    if (!isCurrentlyPaused && activeNonPausedCount <= 4) {
      window.alert('Mindestens 4 Personen müssen aktiv am Tisch bleiben.');
      return;
    }
    const nextPaused = isCurrentlyPaused
      ? pausedIds.filter((id) => id !== pid)
      : [...pausedIds, pid];

    await onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: {
        ...match.config,
        pausedPlayerIds: nextPaused,
      },
    });
  };

  const shiftDealer = async (delta: -1 | 1) => {
    const active = match.playerIds.filter((pid) => !pausedIds.includes(pid));
    if (active.length === 0) return;
    const curIdx = Math.max(0, active.indexOf(currentSeats.dealerId));
    const nextIdx = (curIdx + delta + active.length) % active.length;
    await onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: {
        ...match.config,
        currentDealerId: active[nextIdx],
      },
    });
  };

  const openAddPlayerModal = () => {
    setJoinSource(availablePoolPlayers.length > 0 ? 'pool' : 'new');
    setSelectedPoolId(availablePoolPlayers[0]?.id ?? '');
    setNewPlayerName('');
    setJoinStartPoints(0);
    setShowAddPlayer(true);
  };

  const handleConfirmAddPlayer = async () => {
    let targetPlayer: Player | undefined;

    if (joinSource === 'pool') {
      targetPlayer = availablePoolPlayers.find((p) => p.id === selectedPoolId);
    } else {
      const trimmed = newPlayerName.trim();
      if (!trimmed) return;
      const existing = players.find(
        (p) => p.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        if (match.playerIds.includes(existing.id)) {
          window.alert(`„${existing.name}“ sitzt bereits am Tisch.`);
          return;
        }
        targetPlayer = existing;
      } else {
        targetPlayer = {
          id: createId(),
          name: trimmed,
          color: pickNextColor(players),
          createdAt: Date.now(),
        };
        if (onAddPlayer) {
          await onAddPlayer(targetPlayer);
        }
      }
    }

    if (!targetPlayer) return;

    const startPts = Number.isFinite(joinStartPoints)
      ? Math.trunc(joinStartPoints)
      : 0;

    await onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      playerIds: [...match.playerIds, targetPlayer.id],
      playerNamesSnapshot: {
        ...match.playerNamesSnapshot,
        [targetPlayer.id]: targetPlayer.name,
      },
      initialScores: {
        ...(match.initialScores ?? {}),
        [targetPlayer.id]: startPts,
      },
      joinedAtRound: {
        ...(match.joinedAtRound ?? {}),
        [targetPlayer.id]: match.rounds.length,
      },
    });
    setShowAddPlayer(false);
  };

  const persistRounds = async (
    nextRounds: RoundRecord<DokoRoundData>[],
    advanceDealer: boolean
  ) => {
    const normalizedRounds = nextRounds.map((r, i) => ({
      ...r,
      roundNumber: i + 1,
    }));

    const nextDealerId = advanceDealer
      ? getNextDokoDealerId(match.playerIds, currentSeats.dealerId, pausedIds)
      : match.config.currentDealerId;

    const draft: Match<DokoConfig, DokoRoundData> = {
      ...match,
      rounds: normalizedRounds,
      updatedAt: Date.now(),
      config: {
        ...match.config,
        currentDealerId: nextDealerId,
      },
    };

    const nextEval = evaluateDokoMatch(draft);
    const shouldFinish = nextEval.goalReached;

    await onSaveMatch({
      ...draft,
      status: shouldFinish ? 'finished' : 'active',
      winnerIds: shouldFinish ? nextEval.leaderIds : [],
      finishedAt: shouldFinish ? Date.now() : undefined,
    });
  };

  const handleCommitRound = async (
    scores: Record<string, number>,
    data: DokoRoundData
  ) => {
    if (entryMode === 'edit' && editingRoundIndex !== null) {
      const nextRounds = [...match.rounds];
      nextRounds[editingRoundIndex] = {
        ...nextRounds[editingRoundIndex],
        scores,
        data,
      };
      await persistRounds(nextRounds, false);
    } else {
      const newRound: RoundRecord<DokoRoundData> = {
        id: createId(),
        roundNumber: match.rounds.length + 1,
        timestamp: Date.now(),
        scores,
        data,
      };
      await persistRounds([...match.rounds, newRound], true);
    }
    setEntryMode('closed');
    setEditingRoundIndex(null);
  };

  const handleFinishManually = async () => {
    if (match.rounds.length === 0) return;
    if (!window.confirm('Diese Doppelkopf-Liste jetzt beenden und die Sieger:innen festlegen?')) {
      return;
    }
    await onSaveMatch({
      ...match,
      status: 'finished',
      winnerIds: evaluation.leaderIds,
      finishedAt: Date.now(),
      updatedAt: Date.now(),
    });
  };

  const handleContinuePlaying = async () => {
    await onSaveMatch({
      ...match,
      status: 'active',
      winnerIds: [],
      finishedAt: undefined,
      updatedAt: Date.now(),
      config: {
        ...match.config,
        endMode: 'open',
      },
    });
  };

  const handleUndoLastRound = async () => {
    if (match.rounds.length === 0) return;
    if (!window.confirm(`Letztes Spiel (Spiel ${match.rounds.length}) wirklich rückgängig machen?`)) {
      return;
    }
    const lastRound = match.rounds[match.rounds.length - 1];
    const restoredDealer = lastRound?.data?.seats?.dealerId ?? match.config.currentDealerId;
    const nextRounds = match.rounds.slice(0, -1).map((r, i) => ({
      ...r,
      roundNumber: i + 1,
    }));
    await onSaveMatch({
      ...match,
      rounds: nextRounds,
      updatedAt: Date.now(),
      status: 'active',
      winnerIds: [],
      finishedAt: undefined,
      config: {
        ...match.config,
        currentDealerId: restoredDealer,
      },
    });
  };

  const handleDeleteRound = async (idx: number) => {
    if (!window.confirm(`Spiel ${idx + 1} wirklich löschen?`)) return;
    await persistRounds(
      match.rounds.filter((_, i) => i !== idx),
      false
    );
  };

  // Full-screen round entry
  if (entryMode !== 'closed') {
    const isEdit = entryMode === 'edit' && editingRoundIndex !== null;
    const roundIdx = isEdit ? editingRoundIndex : match.rounds.length;
    const editRound = isEdit ? match.rounds[editingRoundIndex] : undefined;

    return (
      <DoppelkopfRoundEntry
        match={match}
        players={players}
        roundNumber={roundIdx + 1}
        seats={isEdit && editRound?.data?.seats ? editRound.data.seats : currentSeats}
        initialData={editRound?.data}
        isEditing={isEdit}
        initialScoresForEdit={editRound?.scores}
        onCancel={() => {
          setEntryMode('closed');
          setEditingRoundIndex(null);
        }}
        onCommit={handleCommitRound}
      />
    );
  }

  const winnerNames = (match.winnerIds.length > 0
    ? match.winnerIds
    : evaluation.leaderIds
  ).map((pid) => getPlayerName(pid, players, match));

  const subtitle =
    match.config.endMode === 'games'
      ? `Spiel ${match.rounds.length}/${match.config.targetGames} · Turnier`
      : `Spiel ${match.rounds.length} · Offen`;

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>
        <div className="top-bar-title">
          <div className="top-bar-title-row">
            <GameIcon
              gameId={match.gameId}
              designStyle={designStyle}
              resolvedTheme={resolvedTheme}
              size={22}
            />
            <strong>Doppelkopf</strong>
          </div>
          {readOnly ? (
            <span className="muted-xs">{subtitle}</span>
          ) : (
            <button
              type="button"
              className="text-btn"
              style={{ padding: 0, fontSize: '0.78rem' }}
              onClick={openLengthSettings}
              title="Spiellänge anpassen"
            >
              <span>{subtitle}</span>
              <SlidersHorizontal size={12} />
            </button>
          )}
        </div>
        <div className="row-actions">
          {!readOnly && match.status === 'active' && (
            <button
              type="button"
              className="icon-btn"
              onClick={openAddPlayerModal}
              aria-label="Spieler:in hinzufügen"
              title="Spieler:in hinzufügen"
            >
              <UserPlus size={19} />
            </button>
          )}
          <button
            type="button"
            className={`icon-btn ${showChart ? 'icon-btn-active' : ''}`}
            onClick={() => setShowChart((s) => !s)}
            aria-label="Diagramm umschalten"
            title="Punkteverlauf anzeigen"
          >
            <TrendingUp size={19} />
          </button>
        </div>
      </div>

      {/* Finished Banner */}
      {match.status === 'finished' && (
        <div
          className="banner banner-winner stack-xs"
          style={{ flexDirection: 'column', alignItems: 'stretch' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Trophy size={24} />
            <div className="banner-content">
              <strong>
                {winnerNames.join(' & ')}{' '}
                {winnerNames.length > 1 ? 'gewinnen!' : 'gewinnt!'}
              </strong>
              <span>
                Endstand nach {match.rounds.length}{' '}
                {match.rounds.length === 1 ? 'Spiel' : 'Spielen'}: {evaluation.maxScore} Punkte.
              </span>
            </div>
          </div>
          <div className="inline-form">
            {!readOnly && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={handleContinuePlaying}
              >
                <Play size={15} />
                <span>Weiterspielen</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => onRematch(match)}
            >
              Revanche
            </button>
          </div>
        </div>
      )}

      {/* Active Seating & Pause / Skip Card */}
      {match.status === 'active' && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <div className="player-ident">
              <span className="tag tag-gold">
                Geber:in: {getPlayerName(currentSeats.dealerId, players, match)}
              </span>
              {pausedIds.length > 0 && (
                <span className="tag tag-danger">
                  <Coffee size={11} /> {pausedIds.length} pausiert
                </span>
              )}
            </div>
            {!readOnly && (
              <button
                type="button"
                className="text-btn"
                onClick={() => setShowSeatControls((s) => !s)}
              >
                {showSeatControls ? 'Fertig' : 'Tisch / Pause'}
              </button>
            )}
          </div>

          <div className="doko-seats-strip">
            {currentSeats.activeTableIds.map((pid, idx) => {
              const sName = getPlayerName(pid, players, match);
              const sColor = getPlayerColor(pid, players, match.playerIds.indexOf(pid));
              return (
                <div key={pid} className="seat-chip">
                  <span className="muted-xs">Platz {idx + 1}</span>
                  <div className="cozy-seat-player">
                    <CozyOnlyAvatar
                      playerId={pid}
                      players={players}
                      name={sName}
                      color={sColor}
                      size={18}
                    />
                    <strong>{sName}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          {currentSeats.sittingOutIds.length > 0 && (
            <div className="muted-xs">
              Setzt aus:{' '}
              <strong>
                {currentSeats.sittingOutIds
                  .map((pid) => getPlayerName(pid, players, match))
                  .join(', ')}
              </strong>
            </div>
          )}

          {showSeatControls && (
            <div className="skat-seat-controls stack-sm">
              <div className="section-row-head">
                <span className="muted-xs">Geber:in manuell schieben:</span>
                <div className="row-actions">
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => shiftDealer(-1)}
                    aria-label="Vorherige Geber:in"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => shiftDealer(1)}
                    aria-label="Nächste Geber:in"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="stack-xs">
                <span className="muted-xs">
                  Person pausieren / überspringen (z. B. kocht gerade):
                </span>
                <div className="chip-row">
                  {match.playerIds.map((pid) => {
                    const isPaused = pausedIds.includes(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        className={`pill-btn ${isPaused ? 'danger-pill active' : ''}`}
                        onClick={() => togglePausePlayer(pid)}
                      >
                        <CozyOnlyAvatar
                          playerId={pid}
                          players={players}
                          name={getPlayerName(pid, players, match)}
                          color={getPlayerColor(pid, players, match.playerIds.indexOf(pid))}
                          size={18}
                        />
                        {isPaused && <Coffee size={13} />}
                        <StyledPlayerName playerId={pid} players={players} name={getPlayerName(pid, players, match)} />
                        <span style={{ fontSize: '0.7rem', opacity: 0.85 }}>
                          {isPaused ? '(Pausiert)' : '(Aktiv)'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Scoreboard */}
      <div className="scoreboard-list">
        {sortedPlayers.map((pid, rankIdx) => {
          const name = getPlayerName(pid, players, match);
          const color = getPlayerColor(pid, players, match.playerIds.indexOf(pid));
          const total = evaluation.totals[pid] ?? 0;
          const reP = evaluation.rePlayed[pid] ?? 0;
          const kP = evaluation.kontraPlayed[pid] ?? 0;
          const sP = evaluation.soloPlayed[pid] ?? 0;
          const isPaused = pausedIds.includes(pid);
          const isWinner =
            match.status === 'finished' && match.winnerIds.includes(pid);

          return (
            <div key={pid} className={`score-row-card ${isWinner ? 'winner-card' : ''}`}>
              <div className="score-row-top">
                <div className="player-ident" style={{ flexWrap: 'wrap' }}>
                  <span className="rank-num">#{rankIdx + 1}</span>
                  <PlayerAvatarDot
                    playerId={pid}
                    players={players}
                    name={name}
                    color={color}
                    size={28}
                  />
                  <StyledPlayerName playerId={pid} players={players} name={name} as="strong" />
                  {isWinner && <Trophy size={15} className="gold-icon" />}
                  {isPaused && match.status === 'active' && (
                    <span className="tag tag-danger">
                      <Coffee size={10} /> Pausiert
                    </span>
                  )}
                </div>

                <div className="score-row-right">
                  <strong className={`total-score mono ${total < 0 ? 'neg-text' : ''}`}>
                    {total}
                  </strong>
                  <span className="muted-xs">
                    {reP}R · {kP}K{sP > 0 ? ` · ${sP}S` : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Action CTA */}
      <div className="stack-xs">
        {match.status === 'active' ? (
          !readOnly ? (
            <>
              <button
                type="button"
                className="btn btn-primary btn-full btn-lg"
                onClick={() => {
                  setEditingRoundIndex(null);
                  setEntryMode('new');
                }}
              >
                <Plus size={20} />
                <span>Spiel {match.rounds.length + 1} eintragen</span>
              </button>

              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={openLengthSettings}
                >
                  <SlidersHorizontal size={15} />
                  <span>Spiellänge ändern</span>
                </button>
                {match.rounds.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={handleFinishManually}
                  >
                    <Flag size={15} />
                    <span>Liste beenden</span>
                  </button>
                )}
              </div>
            </>
          ) : null
        ) : (
          <div className="inline-form">
            {!readOnly && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={openLengthSettings}
              >
                <SlidersHorizontal size={15} />
                <span>Spiellänge anpassen</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => onRematch(match)}
            >
              <Plus size={15} />
              <span>Neue Liste</span>
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Chart */}
      {showChart && (
        <div className="surface-card">
          <h3 className="card-title">Punkteverlauf</h3>
          <ScoreLineChart match={match} players={players} />
        </div>
      )}

      {/* Round History Table */}
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <h3 className="card-title">Spielverlauf ({match.rounds.length})</h3>
          {!readOnly && match.rounds.length > 0 && (
            <button
              type="button"
              className="text-btn"
              onClick={handleUndoLastRound}
            >
              <RotateCcw size={14} />
              <span>Letztes rückgängig</span>
            </button>
          )}
        </div>

        {match.rounds.length === 0 ? (
          <p className="muted-sm">
            Noch kein Spiel eingetragen. Tippe oben auf „Spiel 1 eintragen“.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="rounds-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Typ</th>
                  {match.playerIds.map((pid, idx) => {
                    const pName = getPlayerName(pid, players, match);
                    return (
                      <th key={pid}>
                        <span className="cozy-th-player">
                          <CozyOnlyAvatar
                            playerId={pid}
                            players={players}
                            name={pName}
                            color={getPlayerColor(pid, players, idx)}
                            size={18}
                          />
                          <StyledPlayerName playerId={pid} players={players} name={pName} />
                        </span>
                      </th>
                    );
                  })}
                  {!readOnly && <th aria-label="Aktionen" />}
                </tr>
              </thead>
              <tbody>
                {[...match.rounds].reverse().map((round) => {
                  const realIdx = round.roundNumber - 1;
                  const d = round.data;
                  const typeLabel =
                    d?.entryMode === 'individual'
                      ? 'Einzeln'
                      : d?.isSolo
                      ? 'Solo'
                      : 'Normal';

                  return (
                    <tr key={round.id}>
                      <td className="mono muted-xs">{round.roundNumber}</td>
                      <td>
                        <span className="muted-xs">{typeLabel}</span>
                      </td>
                      {match.playerIds.map((pid) => {
                        const pts = round.scores[pid] ?? 0;
                        const wasRe = d?.rePlayerIds?.includes(pid);
                        return (
                          <td key={pid} className="mono">
                            {pts === 0 ? (
                              <span className="muted-xs">0</span>
                            ) : (
                              <span className={pts > 0 ? 'pos-text' : 'neg-text'}>
                                {pts > 0 ? `+${pts}` : pts}
                              </span>
                            )}
                            {wasRe && (
                              <span
                                className="mini-badge gold"
                                title="Re-Partei"
                              >
                                R
                              </span>
                            )}
                          </td>
                        );
                      })}
                      {!readOnly && (
                        <td className="row-actions">
                          <button
                            type="button"
                            className="mini-icon-btn"
                            onClick={() => {
                              setEditingRoundIndex(realIdx);
                              setEntryMode('edit');
                            }}
                            aria-label={`Spiel ${round.roundNumber} bearbeiten`}
                            title="Spiel bearbeiten"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="mini-icon-btn danger"
                            onClick={() => handleDeleteRound(realIdx)}
                            aria-label={`Spiel ${round.roundNumber} löschen`}
                            title="Spiel löschen"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Game Length Modal */}
      {showLengthModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Spiellänge ändern"
        >
          <div className="modal-sheet stack-md">
            <div className="section-row-head">
              <h3 className="card-title">Spiellänge anpassen</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowLengthModal(false)}
                aria-label="Schließen"
              >
                <X size={18} />
              </button>
            </div>

            <div className="segmented-control">
              <button
                type="button"
                className={draftEndMode === 'open' ? 'active' : ''}
                onClick={() => setDraftEndMode('open')}
              >
                <InfinityIcon size={15} />
                <span>Offenes Ende</span>
              </button>
              <button
                type="button"
                className={draftEndMode === 'games' ? 'active' : ''}
                onClick={() => setDraftEndMode('games')}
              >
                <Hash size={15} />
                <span>Feste Spielzahl</span>
              </button>
            </div>

            {draftEndMode === 'games' && (
              <div className="stack-xs">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  Ziel-Spielzahl (aktuell gespielt: {match.rounds.length})
                </span>
                <div className="chip-row">
                  {DOKO_GAME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`pill-btn ${
                        draftTargetGames === preset ? 'active' : ''
                      }`}
                      onClick={() => setDraftTargetGames(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="inline-input-row">
                  <span className="muted-sm">Eigener Wert:</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={400}
                    className="input-field compact-num"
                    value={draftTargetGames}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setDraftTargetGames(
                        Number.isFinite(val) && val > 0 ? val : 24
                      );
                    }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={handleSaveLengthSettings}
            >
              <Check size={18} />
              <span>Übernehmen</span>
            </button>
          </div>
        </div>
      )}

      {/* Add Player Modal */}
      {showAddPlayer && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Spieler:in hinzufügen"
        >
          <div className="modal-sheet stack-md">
            <div className="section-row-head">
              <h3 className="card-title">Spieler:in an den Tisch holen</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowAddPlayer(false)}
                aria-label="Schließen"
              >
                <X size={18} />
              </button>
            </div>

            <div className="segmented-control">
              <button
                type="button"
                className={joinSource === 'pool' ? 'active' : ''}
                onClick={() => setJoinSource('pool')}
              >
                Aus Pool ({availablePoolPlayers.length})
              </button>
              <button
                type="button"
                className={joinSource === 'new' ? 'active' : ''}
                onClick={() => setJoinSource('new')}
              >
                Neuer Name
              </button>
            </div>

            {joinSource === 'pool' ? (
              availablePoolPlayers.length > 0 ? (
                <div className="chip-row">
                  {availablePoolPlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`player-chip ${selectedPoolId === p.id ? 'selected' : ''} ${designStyle !== 'minimal' ? 'cozy-avatar-chip' : ''}`}
                      onClick={() => setSelectedPoolId(p.id)}
                    >
                      <PlayerAvatarDot player={p} name={p.name} color={p.color} size={22} />
                      <StyledPlayerName player={p} name={p.name} />
                      {selectedPoolId === p.id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted-xs">
                  Alle gespeicherten Spieler:innen sitzen bereits am Tisch.
                </p>
              )
            ) : (
              <input
                type="text"
                className="input-field"
                placeholder="Name der neuen Person…"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                maxLength={28}
                autoFocus
              />
            )}

            <div className="inline-input-row">
              <span className="muted-sm">Startpunkte:</span>
              <input
                type="number"
                inputMode="numeric"
                className="input-field compact-num"
                value={joinStartPoints}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setJoinStartPoints(Number.isFinite(val) ? val : 0);
                }}
              />
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={
                joinSource === 'pool'
                  ? !selectedPoolId || availablePoolPlayers.length === 0
                  : !newPlayerName.trim()
              }
              onClick={handleConfirmAddPlayer}
            >
              <UserPlus size={18} />
              <span>Hinzufügen</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
