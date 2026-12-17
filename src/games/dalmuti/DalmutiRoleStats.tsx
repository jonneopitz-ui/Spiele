import React, { useMemo } from 'react';
import { Crown } from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import type { ExtraStatsViewProps } from '../../core/types';
import { DALMUTI_ROLES } from './scoring';
import { computeDalmutiRoleBreakdown } from './stats';
import type { DalmutiConfig, DalmutiRoundData } from './types';

export const DalmutiRoleStats: React.FC<
  ExtraStatsViewProps<DalmutiConfig, DalmutiRoundData>
> = ({ matches, players }) => {
  const rows = useMemo(
    () => computeDalmutiRoleBreakdown(matches, players),
    [matches, players]
  );

  if (rows.length === 0) return null;

  return (
    <div className="surface-card stack-md">
      <div className="section-row-head">
        <h3 className="card-title">Rollen-Verteilung pro Spieler:in</h3>
        <span className="muted-xs">Alle Runden</span>
      </div>

      {/* Role Color Legend */}
      <div className="role-legend">
        {DALMUTI_ROLES.map((r) => (
          <span key={r.id} className="role-legend-chip">
            <span className="dot" style={{ backgroundColor: r.color }} />
            <span>{r.label}</span>
          </span>
        ))}
      </div>

      {/* Per-Player Breakdown Cards */}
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
                <span className="muted-xs">({row.roundsPlayed} Rd.)</span>
              </div>
              {row.maxStreak > 0 && (
                <span className="tag tag-gold" title="Längste Serie als Große:r Dalmuti">
                  <Crown size={11} /> Serie: {row.maxStreak}×
                </span>
              )}
            </div>

            {/* Stacked proportion bar */}
            <div className="role-bar-track" aria-hidden="true">
              {DALMUTI_ROLES.map((role) => {
                const count = row.roleCounts[role.id] ?? 0;
                if (count === 0) return null;
                const pct = (count / row.roundsPlayed) * 100;
                return (
                  <div
                    key={role.id}
                    className="role-bar-seg"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: role.color,
                    }}
                    title={`${role.label}: ${count}×`}
                  />
                );
              })}
            </div>

            {/* Exact count pills for every role */}
            <div className="role-counts-grid">
              {DALMUTI_ROLES.map((role) => {
                const count = row.roleCounts[role.id] ?? 0;
                const pct = Math.round((count / row.roundsPlayed) * 100);
                return (
                  <div
                    key={role.id}
                    className={`role-count-item ${count === 0 ? 'zero-count' : ''}`}
                  >
                    <span className="dot" style={{ backgroundColor: role.color }} />
                    <span className="role-count-label">{role.label}</span>
                    <strong className="mono">
                      {count}× <span className="muted-xs">({pct}%)</span>
                    </strong>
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
