import React, { useMemo } from 'react';
import {
  Coins,
  FlaskConical,
  Landmark,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import type { ExtraStatsViewProps } from '../../core/types';
import {
  computeSevenWondersSummary,
  type SevenWondersAwardEntry,
} from './stats';
import type { SevenWondersConfig, SevenWondersRoundData } from './types';

function renderAwardIcon(key: string): React.ReactNode {
  switch (key) {
    case 'record':
      return <Trophy size={16} className="gold-icon" />;
    case 'science':
      return <FlaskConical size={16} color="#10b981" />;
    case 'military':
      return <Swords size={16} color="#ef4444" />;
    case 'civilian':
      return <Landmark size={16} color="#3b82f6" />;
    case 'coins':
      return <Coins size={16} color="#eab308" />;
    default:
      return <Sparkles size={16} color="#8b5cf6" />;
  }
}

export const SevenWondersExtraStats: React.FC<
  ExtraStatsViewProps<SevenWondersConfig, SevenWondersRoundData>
> = ({ matches, players }) => {
  const summary = useMemo(
    () => computeSevenWondersSummary(matches, players),
    [matches, players]
  );

  if (summary.finishedMatches === 0) return null;

  return (
    <div className="stack-md">
      {/* 1. Category Point Distribution */}
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <h3 className="card-title">Punkte-Quellen im Schnitt</h3>
          <span className="muted-xs">
            {summary.finishedMatches}{' '}
            {summary.finishedMatches === 1 ? 'Partie' : 'Partien'}
          </span>
        </div>

        <div className="sw-cat-bar" aria-label="Punkteverteilung nach Kategorien">
          {summary.categoryShares
            .filter((c) => c.pct > 0)
            .map((c) => (
              <div
                key={c.key}
                className="sw-cat-bar-seg"
                style={{
                  width: `${Math.max(c.pct, 5)}%`,
                  backgroundColor: c.color,
                }}
                title={`${c.label}: Ø ${c.avgPoints} Pkt. (${c.pct}%)`}
              />
            ))}
        </div>

        <div className="chip-row">
          {summary.categoryShares.map((c) => (
            <span key={c.key} className="sw-legend-pill">
              <span className="dot" style={{ backgroundColor: c.color }} />
              <strong>{c.shortLabel}</strong>
              <span className="mono muted-xs">
                Ø {c.avgPoints} ({c.pct}%)
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Wonder Winrate Breakdown */}
      {summary.wonderStats.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Weltwunder-Bilanz</h3>
            <Landmark size={16} />
          </div>
          <div className="stack-xs">
            {summary.wonderStats.map((w) => (
              <div key={w.wonderId} className="sw-wonder-stat-row">
                <div className="player-ident" style={{ gap: 7 }}>
                  <span className="dot" style={{ backgroundColor: w.color }} />
                  <strong>{w.name}</strong>
                  <span className="muted-xs">({w.played}×)</span>
                </div>
                <div className="row-actions" style={{ gap: 10 }}>
                  <span className="muted-xs mono">Ø {w.avgPoints} Pkt.</span>
                  <strong className="mono">{w.winRate}% Siege</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Hall of Fame */}
      {summary.awards.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">7 Wonders Hall of Fame</h3>
            <Trophy size={16} className="gold-icon" />
          </div>

          <div className="sw-awards-grid">
            {summary.awards.map((award: SevenWondersAwardEntry) => (
              <div key={award.key} className="sw-award-card">
                <div className="sw-award-head">
                  <span className="player-ident" style={{ gap: 5 }}>
                    {renderAwardIcon(award.key)}
                    <span className="sw-award-title">{award.title}</span>
                  </span>
                  <strong className="mono sw-award-val">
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
    </div>
  );
};
