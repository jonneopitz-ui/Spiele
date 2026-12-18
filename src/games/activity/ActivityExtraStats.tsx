import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Flame,
  Hand,
  MessageSquare,
  Pencil,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { formatDateShort, getPlayerName } from '../../core/stats';
import type { ExtraStatsViewProps } from '../../core/types';
import { DISCIPLINE_META } from './engine';
import { computeActivitySummary, type ActivityAwardEntry } from './stats';
import type { ActivityConfig, ActivityRoundData } from './types';

function renderAwardIcon(key: string): React.ReactNode {
  switch (key) {
    case 'explain':
      return <MessageSquare size={16} color="#0ea5e9" />;
    case 'pantomime':
      return <Hand size={16} color="#a855f7" />;
    case 'draw':
      return <Pencil size={16} color="#f59e0b" />;
    case 'risk':
      return <Flame size={16} color="#ef4444" />;
    default:
      return <Sparkles size={16} color="#10b981" />;
  }
}

export const ActivityExtraStats: React.FC<
  ExtraStatsViewProps<ActivityConfig, ActivityRoundData>
> = ({ matches, players }) => {
  const summary = useMemo(
    () => computeActivitySummary(matches, players),
    [matches, players]
  );

  const finishedMatches = useMemo(
    () =>
      matches
        .filter((m) => m.status === 'finished' && Boolean(m.config?.liveState))
        .sort(
          (a, b) => (b.finishedAt ?? b.updatedAt) - (a.finishedAt ?? a.updatedAt)
        ),
    [matches]
  );

  const [selectedArchiveId, setSelectedArchiveId] = useState<string>('');
  const selectedMatch = useMemo(() => {
    if (finishedMatches.length === 0) return undefined;
    return (
      finishedMatches.find((m) => m.id === selectedArchiveId) ??
      finishedMatches[0]
    );
  }, [finishedMatches, selectedArchiveId]);

  const selectedState = selectedMatch?.config?.liveState;

  if (summary.totalTurns === 0) return null;

  return (
    <div className="stack-md">
      {/* 1. Discipline & Difficulty Breakdown */}
      <div className="surface-card stack-md">
        <div className="section-row-head">
          <h3 className="card-title">Disziplinen &amp; Schwierigkeitsstufen</h3>
          <span className="muted-xs">
            {summary.totalSolved}/{summary.totalTurns} erraten (
            {Math.round((summary.totalSolved / summary.totalTurns) * 100)}%)
          </span>
        </div>

        <div className="stack-xs">
          {summary.disciplines.map((d) => (
            <div key={d.discipline} className="act-stat-row">
              <div className="section-row-head">
                <span className="player-ident" style={{ gap: 6 }}>
                  <span className="dot" style={{ backgroundColor: d.color }} />
                  <strong>{d.label}</strong>
                </span>
                <span className="mono muted-xs">
                  {d.solved}/{d.played} ({d.played > 0 ? `${d.pct}%` : '–'})
                </span>
              </div>
              <div className="act-progress-track">
                <div
                  className="act-progress-fill"
                  style={{ width: `${d.pct}%`, backgroundColor: d.color }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="act-diff-stat-grid">
          {summary.difficulties.map((df) => (
            <div key={df.difficulty} className="act-diff-stat-card">
              <span className="muted-xs">{df.label}</span>
              <strong className="mono" style={{ fontSize: '1.05rem' }}>
                {df.played > 0 ? `${df.pct}%` : '–'}
              </strong>
              <span className="muted-xs mono">
                {df.solved}/{df.played}
              </span>
            </div>
          ))}
        </div>

        {summary.openRoundsPlayed > 0 && (
          <div className="muted-xs">
            Offene Runden gespielt: <strong>{summary.openRoundsPlayed}</strong> ·
            davon gestohlen: <strong>{summary.openRoundsStolen}</strong>
          </div>
        )}
      </div>

      {/* 2. Activity Hall of Fame */}
      {summary.awards.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Activity Hall of Fame</h3>
            <Trophy size={16} className="gold-icon" />
          </div>

          <div className="act-awards-grid">
            {summary.awards.map((award: ActivityAwardEntry) => (
              <div key={award.key} className="act-award-card">
                <div className="act-award-head">
                  <span className="player-ident" style={{ gap: 5 }}>
                    {renderAwardIcon(award.key)}
                    <span className="act-award-title">{award.title}</span>
                  </span>
                  <strong className="mono act-award-val">
                    {award.valueLabel}
                  </strong>
                </div>

                <div className="player-ident" style={{ gap: 7 }}>
                  <PlayerAvatarDot
                    playerId={award.playerId}
                    players={players}
                    name={award.playerName}
                    color={award.playerColor}
                    size={24}
                  />
                  <StyledPlayerName
                    playerId={award.playerId}
                    players={players}
                    name={award.playerName}
                    fallbackColor={award.playerColor}
                    as="strong"
                  />
                </div>

                <span className="muted-xs">{award.subtitle}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Word & Turn Archive (Finished Matches Only) */}
      {selectedMatch && selectedState && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Begriffs-Archiv (beendete Partien)</h3>
            <BookOpen size={16} />
          </div>

          <select
            className="input-field"
            value={selectedMatch.id}
            onChange={(e) => setSelectedArchiveId(e.target.value)}
          >
            {finishedMatches.map((m) => {
              const st = m.config?.liveState;
              const winTitle = st?.winner?.title ?? 'Beendet';
              return (
                <option key={m.id} value={m.id}>
                  {formatDateShort(m.createdAt)} · {winTitle} (
                  {st?.history.length ?? 0} Züge)
                </option>
              );
            })}
          </select>

          {selectedState.winner && (
            <div className="act-history-row">
              <strong>{selectedState.winner.title}</strong> –{' '}
              <span className="muted-xs">{selectedState.winner.subtitle}</span>
            </div>
          )}

          <div className="stack-xs">
            {selectedState.history.map((h) => {
              const actorName = getPlayerName(
                h.actorPlayerId,
                players,
                selectedMatch
              );
              return (
                <div key={h.id} className="act-history-row">
                  <div className="section-row-head">
                    <span className="player-ident" style={{ gap: 6 }}>
                      <strong>{h.word}</strong>
                      <span className="muted-xs">
                        ({DISCIPLINE_META[h.discipline].shortLabel} · {h.difficulty})
                      </span>
                      {h.isOpenRound && <Sparkles size={12} className="gold-icon" />}
                    </span>
                    <span className={`tag ${h.solved ? 'tag-live' : ''}`}>
                      {h.solved ? `+${h.pointsAwarded}` : '0 Pkt.'}
                    </span>
                  </div>
                  <div className="muted-xs">
                    <StyledPlayerName
                      playerId={h.actorPlayerId}
                      players={players}
                      name={actorName}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
