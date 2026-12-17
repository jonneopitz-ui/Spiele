import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Eye,
  Handshake,
  Search,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { formatDateShort } from '../../core/stats';
import type { ExtraStatsViewProps } from '../../core/types';
import { computeCodenamesSummary, type CodenamesAwardEntry } from './stats';
import type {
  CodenamesCard,
  CodenamesConfig,
  CodenamesRoundData,
} from './types';

function renderAwardIcon(key: string): React.ReactNode {
  switch (key) {
    case 'spymaster':
      return <Eye size={16} color="#0ea5e9" />;
    case 'operative':
      return <Search size={16} color="#10b981" />;
    case 'best_clue':
      return <Sparkles size={16} color="#f59e0b" />;
    case 'assassin':
      return <Skull size={16} color="#ef4444" />;
    default:
      return <Handshake size={16} color="#10b981" />;
  }
}

function getArchiveTileClass(
  card: CodenamesCard,
  variant: 'classic' | 'duet'
): string {
  if (variant === 'classic') {
    const col = card.classicColor ?? 'neutral';
    return `cn-mini-tile color-${col} ${card.revealed ? 'rev' : 'unrev'}`;
  }
  const isGreen = card.duetColorA === 'green' || card.duetColorB === 'green';
  const isAss = card.duetColorA === 'assassin' || card.duetColorB === 'assassin';
  const col = isGreen ? 'green' : isAss ? 'assassin' : 'neutral';
  return `cn-mini-tile color-${col} ${card.revealed ? 'rev' : 'unrev'}`;
}

export const CodenamesExtraStats: React.FC<
  ExtraStatsViewProps<CodenamesConfig, CodenamesRoundData>
> = ({ matches, players }) => {
  const summary = useMemo(
    () => computeCodenamesSummary(matches, players),
    [matches, players]
  );

  // Strict Anti-Spoiler: only finished matches appear in the Board & Clue Archive!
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

  const redPct =
    summary.classicFinishedCount > 0
      ? Math.round((summary.redWins / summary.classicFinishedCount) * 100)
      : 0;
  const bluePct =
    summary.classicFinishedCount > 0 ? 100 - redPct : 0;

  const duetWinPct =
    summary.duetFinishedCount > 0
      ? Math.round((summary.duetWins / summary.duetFinishedCount) * 100)
      : 0;
  const duetLossPct =
    summary.duetFinishedCount > 0 ? 100 - duetWinPct : 0;

  return (
    <div className="stack-md">
      {/* 1. Classic Team Balance (Rot vs. Blau) */}
      {summary.classicFinishedCount > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Klassisch: Rot vs. Blau</h3>
            <span className="muted-xs">
              {summary.classicFinishedCount}{' '}
              {summary.classicFinishedCount === 1 ? 'Partie' : 'Partien'} · Ø{' '}
              {summary.avgClassicTurns} Züge
            </span>
          </div>

          <div className="cn-stat-bar" aria-label="Siegesverteilung Rot gegen Blau">
            {summary.redWins > 0 && (
              <div
                className="cn-stat-bar-seg"
                style={{ width: `${Math.max(redPct, 8)}%`, backgroundColor: '#ef4444' }}
              />
            )}
            {summary.blueWins > 0 && (
              <div
                className="cn-stat-bar-seg"
                style={{ width: `${Math.max(bluePct, 8)}%`, backgroundColor: '#3b82f6' }}
              />
            )}
          </div>

          <div className="chip-row">
            <span className="cn-legend-pill">
              <span className="dot" style={{ backgroundColor: '#ef4444' }} />
              <strong>Rot</strong>
              <span className="mono muted-xs">
                {summary.redWins} ({redPct}%)
              </span>
            </span>
            <span className="cn-legend-pill">
              <span className="dot" style={{ backgroundColor: '#3b82f6' }} />
              <strong>Blau</strong>
              <span className="mono muted-xs">
                {summary.blueWins} ({bluePct}%)
              </span>
            </span>
            {summary.classicAssassinEndings > 0 && (
              <span className="cn-legend-pill">
                <Skull size={12} color="#ef4444" />
                <span>Attentäter:</span>
                <span className="mono muted-xs">
                  {summary.classicAssassinEndings}×
                </span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* 2. Duet Co-op Mission Balance */}
      {summary.duetFinishedCount > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Duett (Koop-Bilanz)</h3>
            <span className="muted-xs">
              {summary.duetFinishedCount}{' '}
              {summary.duetFinishedCount === 1 ? 'Mission' : 'Missionen'} · Ø{' '}
              {summary.avgDuetTokensLeft} Rest-Züge
            </span>
          </div>

          <div className="cn-stat-bar" aria-label="Duett Erfolgsquote">
            {summary.duetWins > 0 && (
              <div
                className="cn-stat-bar-seg"
                style={{ width: `${Math.max(duetWinPct, 8)}%`, backgroundColor: '#10b981' }}
              />
            )}
            {summary.duetLosses > 0 && (
              <div
                className="cn-stat-bar-seg"
                style={{ width: `${Math.max(duetLossPct, 8)}%`, backgroundColor: '#ef4444' }}
              />
            )}
          </div>

          <div className="chip-row">
            <span className="cn-legend-pill">
              <span className="dot" style={{ backgroundColor: '#10b981' }} />
              <strong>Gewonnen</strong>
              <span className="mono muted-xs">
                {summary.duetWins} ({duetWinPct}%)
              </span>
            </span>
            <span className="cn-legend-pill">
              <span className="dot" style={{ backgroundColor: '#ef4444' }} />
              <strong>Gescheitert</strong>
              <span className="mono muted-xs">
                {summary.duetLosses} ({duetLossPct}%)
              </span>
            </span>
          </div>
        </div>
      )}

      {/* 3. Hall of Fame Awards */}
      {summary.awards.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Codenames Hall of Fame</h3>
            <Trophy size={16} className="gold-icon" />
          </div>

          <div className="cn-awards-grid">
            {summary.awards.map((award: CodenamesAwardEntry) => (
              <div key={award.key} className="cn-award-card">
                <div className="cn-award-head">
                  <span className="player-ident" style={{ gap: 5 }}>
                    {renderAwardIcon(award.key)}
                    <span className="cn-award-title">{award.title}</span>
                  </span>
                  <strong className="mono cn-award-val">{award.valueLabel}</strong>
                </div>

                <div className="player-ident" style={{ gap: 7 }}>
                  {award.playerId ? (
                    <>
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
                        as="strong"
                      />
                    </>
                  ) : (
                    <>
                      <span
                        className="dot"
                        style={{ backgroundColor: award.playerColor }}
                      />
                      <strong>{award.playerName}</strong>
                    </>
                  )}
                </div>

                <span className="muted-xs">{award.subtitle}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Finished Match Keycard & Clue Archive (Spoiler-free!) */}
      {selectedMatch && selectedState && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Hinweis- &amp; Schlüsselkarten-Archiv</h3>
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
                  {formatDateShort(m.createdAt)} · #{st?.seedCode ?? '----'} · {winTitle} ({st?.turnNumber ?? 0} Züge)
                </option>
              );
            })}
          </select>

          {selectedState.winner && (
            <div className="cn-history-row">
              <strong>{selectedState.winner.title}</strong> –{' '}
              <span className="muted-xs">{selectedState.winner.subtitle}</span>
            </div>
          )}

          {/* Compact Final Keycard Mini-Board */}
          <div className={`cn-mini-board size-${selectedState.boardSize}`}>
            {selectedState.cards.map((card) => (
              <div
                key={card.index}
                className={getArchiveTileClass(card, selectedState.variant)}
                title={`${card.word}${card.revealed ? ' (aufgedeckt)' : ' (verdeckt)'}`}
              >
                <span className="cn-mini-word">{card.word}</span>
              </div>
            ))}
          </div>

          {/* Chronological Clue & Guess Log */}
          {selectedState.clueHistory.length > 0 && (
            <div className="stack-xs">
              {selectedState.clueHistory.map((rec) => (
                <div key={rec.id} className="cn-history-row">
                  <div className="section-row-head">
                    <span className="player-ident" style={{ gap: 6 }}>
                      <span className={`cn-actor-dot actor-${rec.actor}`} />
                      <strong>
                        {rec.word}
                        {rec.count !== null
                          ? ` · ${rec.count === 'unlimited' ? '∞' : rec.count}`
                          : ''}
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
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
