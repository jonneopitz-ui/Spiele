import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  TrendingUp,
} from 'lucide-react';
import { GameIcon } from '../../components/GameIcon';
import { CozyOnlyAvatar, PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { ScoreLineChart } from '../../components/ScoreLineChart';
import { useDesign } from '../../core/designContext';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { MatchViewProps, RoundRecord } from '../../core/types';
import { Flip7DigitalMatchView } from './Flip7DigitalMatchView';
import { Flip7RoundWizard } from './Flip7RoundWizard';
import { evaluateFlip7Match, isVengeanceHard } from './scoring';
import type { Flip7Config, Flip7RoundData } from './types';

export const Flip7MatchView: React.FC<MatchViewProps<Flip7Config, Flip7RoundData>> = (
  props
) => {
  if (props.match.config.playMode === 'digital') {
    return <Flip7DigitalMatchView {...props} />;
  }
  return <Flip7ScoringMatchView {...props} />;
};

const Flip7ScoringMatchView: React.FC<MatchViewProps<Flip7Config, Flip7RoundData>> = ({
  match,
  players,
  onSaveMatch,
  onBack,
  onRematch,
  readOnly = false,
}) => {
  const [wizardMode, setWizardMode] = useState<'closed' | 'new' | 'edit'>('closed');
  const [editingRoundIndex, setEditingRoundIndex] = useState<number | null>(null);
  const [showChart, setShowChart] = useState(false);

  useEffect(() => {
    if (readOnly && wizardMode !== 'closed') {
      setWizardMode('closed');
      setEditingRoundIndex(null);
    }
  }, [readOnly, wizardMode]);

  const evaluation = useMemo(() => evaluateFlip7Match(match), [match]);
  const { designStyle, resolvedTheme } = useDesign();
  const isVengeance = match.config.edition === 'vengeance';
  const isHard = isVengeanceHard(match.config);

  const sortedPlayers = useMemo(() => {
    return [...match.playerIds].sort(
      (a, b) => (evaluation.totals[b] ?? 0) - (evaluation.totals[a] ?? 0)
    );
  }, [match.playerIds, evaluation.totals]);

  const computeTotalsBefore = (roundIdx: number): Record<string, number> => {
    const acc: Record<string, number> = {};
    for (const pid of match.playerIds) acc[pid] = 0;
    for (let i = 0; i < roundIdx; i++) {
      const r = match.rounds[i];
      for (const pid of match.playerIds) {
        acc[pid] += r.scores[pid] ?? 0;
      }
    }
    return acc;
  };

  const persistRounds = async (nextRounds: RoundRecord<Flip7RoundData>[]) => {
    const normalizedRounds = nextRounds.map((r, i) => ({
      ...r,
      roundNumber: i + 1,
    }));
    const draftMatch = {
      ...match,
      rounds: normalizedRounds,
      updatedAt: Date.now(),
    };
    const nextEval = evaluateFlip7Match(draftMatch);
    await onSaveMatch({
      ...draftMatch,
      status: nextEval.status,
      winnerIds: nextEval.winnerIds,
      finishedAt: nextEval.status === 'finished' ? Date.now() : undefined,
    });
  };

  const handleCommitRound = async (
    scores: Record<string, number>,
    data: Flip7RoundData
  ) => {
    if (wizardMode === 'edit' && editingRoundIndex !== null) {
      const nextRounds = [...match.rounds];
      nextRounds[editingRoundIndex] = {
        ...nextRounds[editingRoundIndex],
        scores,
        data,
      };
      await persistRounds(nextRounds);
    } else {
      const newRound: RoundRecord<Flip7RoundData> = {
        id: createId(),
        roundNumber: match.rounds.length + 1,
        timestamp: Date.now(),
        scores,
        data,
      };
      await persistRounds([...match.rounds, newRound]);
    }
    setWizardMode('closed');
    setEditingRoundIndex(null);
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
    const nextRounds = match.rounds.filter((_, i) => i !== idx);
    await persistRounds(nextRounds);
  };

  // Show full-screen wizard when entering or editing a round
  if (wizardMode !== 'closed') {
    const isEdit = wizardMode === 'edit' && editingRoundIndex !== null;
    const roundIdx = isEdit ? editingRoundIndex : match.rounds.length;
    const existingInputs = isEdit ? match.rounds[editingRoundIndex].data?.inputs : undefined;

    return (
      <Flip7RoundWizard
        match={match}
        players={players}
        roundNumber={roundIdx + 1}
        existingTotalsBeforeRound={computeTotalsBefore(roundIdx)}
        initialInputs={existingInputs}
        isEditing={isEdit}
        onCancel={() => {
          setWizardMode('closed');
          setEditingRoundIndex(null);
        }}
        onCommit={handleCommitRound}
      />
    );
  }

  const winnerNames = evaluation.winnerIds.map((pid) =>
    getPlayerName(pid, players, match)
  );
  const tiedNames = evaluation.tiedLeaderIds.map((pid) =>
    getPlayerName(pid, players, match)
  );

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
            <strong>{isVengeance ? 'Flip 7 echt fies' : 'Flip 7'}</strong>
          </div>
          <span className="muted-xs">
            {isVengeance ? (isHard ? 'Schwer · ' : 'Normal · ') : ''}
            Ziel {match.config.targetScore} · Runde {match.rounds.length}
          </span>
        </div>
        <button
          type="button"
          className={`icon-btn ${showChart ? 'icon-btn-active' : ''}`}
          onClick={() => setShowChart((s) => !s)}
          aria-label="Diagramm umschalten"
          title="Punkteverlauf anzeigen"
        >
          <TrendingUp size={20} />
        </button>
      </div>

      {/* Winner Banner */}
      {evaluation.status === 'finished' && (
        <div className="banner banner-winner">
          <Trophy size={24} />
          <div className="banner-content">
            <strong>{winnerNames.join(' & ')} gewinnt!</strong>
            <span>
              Endstand nach {match.rounds.length}{' '}
              {match.rounds.length === 1 ? 'Runde' : 'Runden'}: {evaluation.maxScore} Punkte.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onRematch(match)}
          >
            Revanche
          </button>
        </div>
      )}

      {/* Tie / Overtime Banner */}
      {evaluation.isOvertime && (
        <div className="banner banner-warn">
          <Sparkles size={22} />
          <div className="banner-content">
            <strong>Gleichstand an der Spitze ({evaluation.maxScore} Pkt.)!</strong>
            <span>
              {tiedNames.join(' & ')} liegen gleichauf – es folgt eine Verlängerungsrunde für alle.
            </span>
          </div>
        </div>
      )}

      {/* Scoreboard Cards */}
      <div className="scoreboard-list">
        {sortedPlayers.map((pid, rankIdx) => {
          const name = getPlayerName(pid, players, match);
          const color = getPlayerColor(pid, players, match.playerIds.indexOf(pid));
          const total = evaluation.totals[pid] ?? 0;
          const remaining = Math.max(0, match.config.targetScore - total);
          const pct = Math.max(
            0,
            Math.min(100, (total / Math.max(1, match.config.targetScore)) * 100)
          );
          const isWinner = evaluation.winnerIds.includes(pid);

          return (
            <div key={pid} className={`score-row-card ${isWinner ? 'winner-card' : ''}`}>
              <div className="score-row-top">
                <div className="player-ident">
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
                  <strong className={`total-score mono ${total < 0 ? 'neg-text' : ''}`}>
                    {total}
                  </strong>
                  <span className="muted-xs">
                    {total >= match.config.targetScore ? 'Ziel!' : `noch ${remaining}`}
                  </span>
                </div>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Action CTA */}
      <div className="action-row">
        {evaluation.status === 'active' ? (
          !readOnly ? (
            <button
              type="button"
              className="btn btn-primary btn-full btn-lg"
              onClick={() => {
                setEditingRoundIndex(null);
                setWizardMode('new');
              }}
            >
              <Plus size={20} />
              <span>
                {evaluation.isOvertime
                  ? `Verlängerung (Runde ${match.rounds.length + 1}) eintragen`
                  : `Runde ${match.rounds.length + 1} eintragen`}
              </span>
            </button>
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
      {showChart && (
        <div className="surface-card">
          <h3 className="card-title">Punkteverlauf</h3>
          <ScoreLineChart
            match={match}
            players={players}
            targetScore={match.config.targetScore}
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
            Noch keine Runde eingetragen. Tippe oben auf „Runde 1 eintragen“.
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
                        const pts = round.scores[pid] ?? 0;
                        const res = round.data?.results?.[pid];
                        return (
                          <td key={pid} className="mono">
                            <span
                              className={
                                pts < 0
                                  ? 'neg-text'
                                  : res?.isFlip7
                                  ? 'gold-text'
                                  : ''
                              }
                            >
                              {pts > 0 ? `+${pts}` : pts}
                            </span>
                            {res?.isFlip7 && (
                              <span className="mini-badge gold" title="Flip 7">
                                F7
                              </span>
                            )}
                            {res?.incomingAttacks < 0 && (
                              <span
                                className="mini-badge danger"
                                title="−15 Flip-7-Angriff"
                              >
                                <Swords size={10} />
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
                              setWizardMode('edit');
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
    </div>
  );
};
