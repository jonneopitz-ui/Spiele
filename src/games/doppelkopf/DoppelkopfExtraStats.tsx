import React, { useMemo } from 'react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import type { ExtraStatsViewProps } from '../../core/types';
import { getActiveSpecialPointRules } from './specialPoints';
import { computeDokoDetailBreakdown } from './stats';
import type { DokoConfig, DokoRoundData } from './types';

export const DoppelkopfExtraStats: React.FC<
  ExtraStatsViewProps<DokoConfig, DokoRoundData>
> = ({ matches, players }) => {
  const rows = useMemo(
    () => computeDokoDetailBreakdown(matches, players),
    [matches, players]
  );
  const specialRules = useMemo(() => getActiveSpecialPointRules(), []);

  if (rows.length === 0) return null;

  return (
    <div className="surface-card stack-md">
      <div className="section-row-head">
        <h3 className="card-title">Re, Kontra &amp; Sonderpunkte</h3>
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
              <span className="muted-xs">
                {row.rePlayed + row.kontraPlayed + row.soloPlayed} Spiele
              </span>
            </div>

            <div className="role-counts-grid">
              <div className={`role-count-item ${row.rePlayed === 0 ? 'zero-count' : ''}`}>
                <span className="dot" style={{ backgroundColor: '#f59e0b' }} />
                <span className="role-count-label">Re (Normal)</span>
                <strong className="mono">
                  {row.reWon}/{row.rePlayed}
                </strong>
              </div>

              <div className={`role-count-item ${row.kontraPlayed === 0 ? 'zero-count' : ''}`}>
                <span className="dot" style={{ backgroundColor: '#0ea5e9' }} />
                <span className="role-count-label">Kontra</span>
                <strong className="mono">
                  {row.kontraWon}/{row.kontraPlayed}
                </strong>
              </div>

              <div className={`role-count-item ${row.soloPlayed === 0 ? 'zero-count' : ''}`}>
                <span className="dot" style={{ backgroundColor: '#8b5cf6' }} />
                <span className="role-count-label">Solo</span>
                <strong className="mono">
                  {row.soloWon}/{row.soloPlayed}
                </strong>
              </div>

              {specialRules.map((rule) => {
                const cnt = row.specialsByRule[rule.id] ?? 0;
                return (
                  <div
                    key={rule.id}
                    className={`role-count-item ${cnt === 0 ? 'zero-count' : ''}`}
                  >
                    <span className="dot" style={{ backgroundColor: rule.color }} />
                    <span className="role-count-label">{rule.shortLabel}</span>
                    <strong className="mono">{cnt}×</strong>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
