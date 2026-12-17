import React, { useMemo } from 'react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import type { ExtraStatsViewProps } from '../../core/types';
import { SKAT_GAME_TYPES } from './scoring';
import { computeSkatTypeBreakdown } from './stats';
import type { SkatConfig, SkatRoundData } from './types';

export const SkatExtraStats: React.FC<
  ExtraStatsViewProps<SkatConfig, SkatRoundData>
> = ({ matches, players }) => {
  const rows = useMemo(
    () => computeSkatTypeBreakdown(matches, players),
    [matches, players]
  );

  if (rows.length === 0) return null;

  return (
    <div className="surface-card stack-md">
      <div className="section-row-head">
        <h3 className="card-title">Spielarten pro Spieler:in</h3>
        <span className="muted-xs">Gewonnen / Gespielt</span>
      </div>

      <div className="stack-sm">
        {rows.map((row) => (
          <div key={row.playerId} className="role-stat-card stack-xs">
            <div className="section-row-head">
              <div className="player-ident">
                <PlayerAvatarDot
                  playerId={row.playerId}
                  players={players}
                  name={row.playerName}
                  color={row.playerColor}
                  size={22}
                />
                <StyledPlayerName
                  playerId={row.playerId}
                  players={players}
                  name={row.playerName}
                  fallbackColor={row.playerColor}
                  as="strong"
                />
              </div>
              <span className="muted-xs">{row.soloTotal} Alleinspiele</span>
            </div>

            <div className="role-counts-grid">
              {SKAT_GAME_TYPES.map((gt) => {
                const entry = row.byType[gt.id];
                return (
                  <div
                    key={gt.id}
                    className={`role-count-item ${
                      entry.played === 0 ? 'zero-count' : ''
                    }`}
                  >
                    <span className="dot" style={{ backgroundColor: gt.color }} />
                    <span className="role-count-label">{gt.shortLabel}</span>
                    <strong className="mono">
                      {entry.won}/{entry.played}
                    </strong>
                  </div>
                );
              })}

              {row.byType.untagged.played > 0 && (
                <div className="role-count-item">
                  <span className="dot" style={{ backgroundColor: '#94a3b8' }} />
                  <span className="role-count-label">Direkt (o. Art)</span>
                  <strong className="mono">
                    {row.byType.untagged.won}/{row.byType.untagged.played}
                  </strong>
                </div>
              )}

              {row.byType.ramsch.played > 0 && (
                <div className="role-count-item">
                  <span className="dot" style={{ backgroundColor: '#f43f5e' }} />
                  <span className="role-count-label">Ramsch</span>
                  <strong className="mono">
                    {row.byType.ramsch.played}×
                  </strong>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
