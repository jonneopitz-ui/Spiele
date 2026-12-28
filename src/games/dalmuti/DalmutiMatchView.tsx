import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  Flag,
  Play,
  Plus,
  RotateCcw,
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
import type { MatchViewProps, Player, RoundRecord } from '../../core/types';
import { DalmutiDigitalMatchView } from './DalmutiDigitalMatchView';
import { DalmutiRoundEntry } from './DalmutiRoundEntry';
import { evaluateDalmutiMatch, getDalmutiRoleMeta } from './scoring';
import type { DalmutiConfig, DalmutiRoundData } from './types';

export const DalmutiMatchView: React.FC<
  MatchViewProps<DalmutiConfig, DalmutiRoundData>
> = (props) => {
  if (props.match.config.playMode === 'digital') {
    return <DalmutiDigitalMatchView {...props} />;
  }
  return <DalmutiScoringMatchView {...props} />;
};

const DalmutiScoringMatchView: React.FC<
  MatchViewProps<DalmutiConfig, DalmutiRoundData>
> = ({ match, players, onSaveMatch, onAddPlayer, onBack, onRematch, readOnly = false }) => {
  const [entryMode, setEntryMode] = useState<'closed' | 'new' | 'edit'>('closed');
  const [editingRoundIndex, setEditingRoundIndex] = useState<number | null>(null);
  const [showChart, setShowChart] = useState(false);

  // Mid-game player join modal state
  const [showAddPlayer, setShowAddPlayer] = useState(false);

  useEffect(() => {
    if (readOnly) {
      if (entryMode !== 'closed') {
        setEntryMode('closed');
        setEditingRoundIndex(null);
      }
      if (showAddPlayer) setShowAddPlayer(false);
    }
  }, [readOnly, entryMode, showAddPlayer]);
  const [joinSource, setJoinSource] = useState<'pool' | 'new'>('pool');
  const [selectedPoolId, setSelectedPoolId] = useState<string>('');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [joinStartPoints, setJoinStartPoints] = useState<number>(0);

  const evaluation = useMemo(() => evaluateDalmutiMatch(match), [match]);
  const { designStyle, resolvedTheme } = useDesign();
  const isPointsMode = match.config.scoringMode === 'points';

  const availablePoolPlayers = useMemo(
    () => players.filter((p) => !match.playerIds.includes(p.id)),
    [players, match.playerIds]
  );

  // Suggested starting point presets for mid-game joiners
  const joinPresets = useMemo(() => {
    const vals = match.playerIds.map((pid) => evaluation.totals[pid] ?? 0);
    if (vals.length === 0) return { min: 0, avg: 0 };
    const min = Math.min(...vals);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    return { min, avg };
  }, [match.playerIds, evaluation.totals]);

  const sortedPlayers = useMemo(() => {
    return [...match.playerIds].sort((a, b) => {
      if (isPointsMode) {
        const diff = (evaluation.totals[b] ?? 0) - (evaluation.totals[a] ?? 0);
        if (diff !== 0) return diff;
      }
      const avgA = evaluation.avgRanks[a] ?? 999;
      const avgB = evaluation.avgRanks[b] ?? 999;
      if (Math.abs(avgA - avgB) > 1e-6) return avgA - avgB;
      return (evaluation.gdCounts[b] ?? 0) - (evaluation.gdCounts[a] ?? 0);
    });
  }, [match.playerIds, evaluation, isPointsMode]);

  const openAddPlayerModal = () => {
    setJoinSource(availablePoolPlayers.length > 0 ? 'pool' : 'new');
    setSelectedPoolId(availablePoolPlayers[0]?.id ?? '');
    setNewPlayerName('');
    setJoinStartPoints(match.rounds.length > 0 && isPointsMode ? joinPresets.min : 0);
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
          window.alert(`„${existing.name}“ spielt bereits in dieser Partie mit.`);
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

    const startPts = isPointsMode && Number.isFinite(joinStartPoints)
      ? Math.trunc(joinStartPoints)
      : 0;

    const nextMatch = {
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
    };

    await onSaveMatch(nextMatch);
    setShowAddPlayer(false);
  };

  const persistRounds = async (nextRounds: RoundRecord<DalmutiRoundData>[]) => {
    const normalizedRounds = nextRounds.map((r, i) => ({
      ...r,
      roundNumber: i + 1,
    }));
    const draft = {
      ...match,
      rounds: normalizedRounds,
      updatedAt: Date.now(),
    };
    const nextEval = evaluateDalmutiMatch(draft);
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
    data: DalmutiRoundData
  ) => {
    if (entryMode === 'edit' && editingRoundIndex !== null) {
      const nextRounds = [...match.rounds];
      nextRounds[editingRoundIndex] = {
        ...nextRounds[editingRoundIndex],
        scores,
        data,
      };
      await persistRounds(nextRounds);
    } else {
      const newRound: RoundRecord<DalmutiRoundData> = {
        id: createId(),
        roundNumber: match.rounds.length + 1,
        timestamp: Date.now(),
        scores,
        data,
      };
      await persistRounds([...match.rounds, newRound]);
    }
    setEntryMode('closed');
    setEditingRoundIndex(null);
  };

  const handleFinishManually = async () => {
    if (match.rounds.length === 0) return;
    if (!window.confirm('Diese Partie jetzt beenden und die Sieger:innen festlegen?')) {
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
    if (!window.confirm(`Letzte Runde (Runde ${match.rounds.length}) wirklich rückgängig machen?`)) {
      return;
    }
    await persistRounds(match.rounds.slice(0, -1));
  };

  const handleDeleteRound = async (idx: number) => {
    if (!window.confirm(`Runde ${idx + 1} wirklich löschen?`)) return;
    await persistRounds(match.rounds.filter((_, i) => i !== idx));
  };

  // Add-player modal overlay (can open from both MatchView and RoundEntry)
  const addPlayerModal = showAddPlayer ? (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Spieler:in hinzufügen">
      <div className="modal-sheet stack-md">
        <div className="section-row-head">
          <h3 className="card-title">Spieler:in zur Partie hinzufügen</h3>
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
              Alle gespeicherten Spieler:innen sind bereits in dieser Partie. Wechsle auf „Neuer Name“.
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

        {isPointsMode && (
          <div className="stack-xs">
            <label className="field-label" htmlFor="join-start-points">
              Einstiegspunkte (ab Runde {match.rounds.length + 1})
            </label>
            <div className="chip-row">
              <button
                type="button"
                className={`pill-btn ${joinStartPoints === 0 ? 'active' : ''}`}
                onClick={() => setJoinStartPoints(0)}
              >
                0 Pkt.
              </button>
              {match.rounds.length > 0 && (
                <>
                  <button
                    type="button"
                    className={`pill-btn ${
                      joinStartPoints === joinPresets.min ? 'active' : ''
                    }`}
                    onClick={() => setJoinStartPoints(joinPresets.min)}
                  >
                    Minimum ({joinPresets.min})
                  </button>
                  <button
                    type="button"
                    className={`pill-btn ${
                      joinStartPoints === joinPresets.avg ? 'active' : ''
                    }`}
                    onClick={() => setJoinStartPoints(joinPresets.avg)}
                  >
                    Ø Schnitt ({joinPresets.avg})
                  </button>
                </>
              )}
            </div>
            <div className="inline-input-row">
              <span className="muted-sm">Eigener Wert:</span>
              <input
                id="join-start-points"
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
          </div>
        )}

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
          <span>Zur Partie hinzufügen</span>
        </button>
      </div>
    </div>
  ) : null;

  // Full-screen tap-to-rank entry view
  if (entryMode !== 'closed') {
    const isEdit = entryMode === 'edit' && editingRoundIndex !== null;
    const roundIdx = isEdit ? editingRoundIndex : match.rounds.length;
    const editRound = isEdit ? match.rounds[editingRoundIndex] : undefined;
    const activeIdsForRound =
      isEdit && editRound?.data?.ranking?.length
        ? editRound.data.ranking
        : match.playerIds;
    const prevRoles =
      roundIdx > 0 ? match.rounds[roundIdx - 1]?.data?.roles ?? {} : {};

    return (
      <>
        <DalmutiRoundEntry
          match={match}
          players={players}
          roundNumber={roundIdx + 1}
          activePlayerIds={activeIdsForRound}
          previousRoles={prevRoles}
          initialRanking={editRound?.data?.ranking}
          isEditing={isEdit}
          onOpenAddPlayer={!isEdit ? openAddPlayerModal : undefined}
          onCancel={() => {
            setEntryMode('closed');
            setEditingRoundIndex(null);
          }}
          onCommit={handleCommitRound}
        />
        {addPlayerModal}
      </>
    );
  }

  const winnerNames = (match.winnerIds.length > 0
    ? match.winnerIds
    : evaluation.leaderIds
  ).map((pid) => getPlayerName(pid, players, match));

  const subtitleParts: string[] = [];
  if (match.config.endMode === 'rounds') {
    subtitleParts.push(`Runde ${match.rounds.length}/${match.config.targetRounds}`);
  } else if (match.config.endMode === 'target' && isPointsMode) {
    subtitleParts.push(`Ziel ${match.config.targetScore} · Rd. ${match.rounds.length}`);
  } else {
    subtitleParts.push(`Offen · Runde ${match.rounds.length}`);
  }
  if (!isPointsMode) subtitleParts.push('Nur Ränge');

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
            <strong>Der/Die Große Dalmuti</strong>
          </div>
          <span className="muted-xs">{subtitleParts.join(' · ')}</span>
        </div>
        <div className="row-actions">
          {!readOnly && match.status === 'active' && (
            <button
              type="button"
              className="icon-btn"
              onClick={openAddPlayerModal}
              aria-label="Spieler:in hinzufügen"
              title="Spieler:in zur laufenden Partie hinzufügen"
            >
              <UserPlus size={19} />
            </button>
          )}
          {isPointsMode && (
            <button
              type="button"
              className={`icon-btn ${showChart ? 'icon-btn-active' : ''}`}
              onClick={() => setShowChart((s) => !s)}
              aria-label="Diagramm umschalten"
              title="Punkteverlauf anzeigen"
            >
              <TrendingUp size={19} />
            </button>
          )}
        </div>
      </div>

      {/* Finished Banner */}
      {match.status === 'finished' && (
        <div className="banner banner-winner stack-xs" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Trophy size={24} />
            <div className="banner-content">
              <strong>
                {winnerNames.join(' & ')}{' '}
                {winnerNames.length > 1 ? 'gewinnen!' : 'gewinnt!'}
              </strong>
              <span>
                Endstand nach {match.rounds.length}{' '}
                {match.rounds.length === 1 ? 'Runde' : 'Runden'}
                {isPointsMode ? `: ${evaluation.maxScore} Punkte` : ''}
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

      {/* Scoreboard & Current Roles */}
      <div className="scoreboard-list">
        {sortedPlayers.map((pid, rankIdx) => {
          const name = getPlayerName(pid, players, match);
          const color = getPlayerColor(pid, players, match.playerIds.indexOf(pid));
          const total = evaluation.totals[pid] ?? 0;
          const avgRank = evaluation.avgRanks[pid];
          const roleId = evaluation.currentRoles[pid];
          const roleMeta = roleId ? getDalmutiRoleMeta(roleId) : null;
          const joinRound = match.joinedAtRound?.[pid] ?? 0;
          const startPts = match.initialScores?.[pid] ?? 0;
          const isWinner =
            match.status === 'finished' && match.winnerIds.includes(pid);
          const showTargetBar =
            isPointsMode && match.config.endMode === 'target';
          const pct = showTargetBar
            ? Math.max(
                0,
                Math.min(100, (total / Math.max(1, match.config.targetScore)) * 100)
              )
            : 0;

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
                </div>

                <div className="score-row-right">
                  {isPointsMode ? (
                    <>
                      <strong className="total-score mono">{total}</strong>
                      <span className="muted-xs">
                        {avgRank !== null ? `Ø ${avgRank.toFixed(1)}` : 'Pkt.'}
                      </span>
                    </>
                  ) : (
                    <strong className="total-score mono">
                      {avgRank !== null ? `Ø ${avgRank.toFixed(2)}` : '–'}
                    </strong>
                  )}
                </div>
              </div>

              {/* Role badge + optional late-join badge */}
              {(roleMeta || joinRound > 0) && (
                <div className="dalmuti-meta-row">
                  {roleMeta && (
                    <span
                      className="role-pill"
                      style={{
                        borderColor: roleMeta.color,
                        color: roleMeta.color,
                      }}
                    >
                      {roleMeta.label}
                    </span>
                  )}
                  {joinRound > 0 && (
                    <span className="muted-xs">
                      ab R{joinRound + 1}
                      {isPointsMode ? ` (${startPts} Startpkt.)` : ''}
                    </span>
                  )}
                </div>
              )}

              {showTargetBar && (
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Primary Action Buttons */}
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
                <span>Runde {match.rounds.length + 1} eintragen</span>
              </button>

              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={openAddPlayerModal}
                >
                  <UserPlus size={16} />
                  <span>Spieler:in dazu</span>
                </button>
                {match.rounds.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={handleFinishManually}
                  >
                    <Flag size={16} />
                    <span>Partie beenden</span>
                  </button>
                )}
              </div>
            </>
          ) : null
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={() => onRematch(match)}
          >
            <Plus size={18} />
            <span>Neue Partie mit gleicher Runde</span>
          </button>
        )}
      </div>

      {/* Collapsible Chart */}
      {isPointsMode && showChart && (
        <div className="surface-card">
          <h3 className="card-title">Punkteverlauf</h3>
          <ScoreLineChart
            match={match}
            players={players}
            targetScore={
              match.config.endMode === 'target' ? match.config.targetScore : undefined
            }
          />
        </div>
      )}

      {/* Round History Table */}
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <h3 className="card-title">Rundenverlauf ({match.rounds.length})</h3>
          {!readOnly && match.rounds.length > 0 && (
            <button
              type="button"
              className="text-btn"
              onClick={handleUndoLastRound}
            >
              <RotateCcw size={14} />
              <span>Letzte rückgängig</span>
            </button>
          )}
        </div>

        {match.rounds.length === 0 ? (
          <p className="muted-sm">
            Noch keine Runde eingetragen. Tippe oben auf „Runde 1 eintragen“ und wähle die Spieler:innen in Ausgeh-Reihenfolge an.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="rounds-table">
              <thead>
                <tr>
                  <th>Rd.</th>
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
                  return (
                    <tr key={round.id}>
                      <td className="mono muted-xs">R{round.roundNumber}</td>
                      {match.playerIds.map((pid) => {
                        const participated = round.data?.ranking?.includes(pid);
                        if (!participated) {
                          return (
                            <td key={pid} className="muted-xs">
                              –
                            </td>
                          );
                        }
                        const roleId = round.data?.roles?.[pid];
                        const roleMeta = roleId ? getDalmutiRoleMeta(roleId) : null;
                        const pts = round.scores[pid] ?? 0;

                        return (
                          <td key={pid} className="mono">
                            {roleMeta && (
                              <span
                                className="role-table-chip"
                                style={{
                                  borderColor: roleMeta.color,
                                  color: roleMeta.color,
                                }}
                                title={roleMeta.label}
                              >
                                {roleMeta.shortLabel}
                              </span>
                            )}
                            {isPointsMode && (
                              <span style={{ marginLeft: 4 }}>+{pts}</span>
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
                            aria-label={`Runde ${round.roundNumber} bearbeiten`}
                            title="Runde bearbeiten"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="mini-icon-btn danger"
                            onClick={() => handleDeleteRound(realIdx)}
                            aria-label={`Runde ${round.roundNumber} löschen`}
                            title="Runde löschen"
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

      {addPlayerModal}
    </div>
  );
};
