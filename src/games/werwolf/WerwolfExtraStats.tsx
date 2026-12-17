import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Crown,
  Flame,
  Heart,
  Moon,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { formatDateShort, getPlayerColor, getPlayerName } from '../../core/stats';
import type { ExtraStatsViewProps } from '../../core/types';
import { getDeathCauseLabel } from './engine';
import { getFactionBadgeClass, getRoleDef } from './roles';
import { computeWerwolfSummary, type WerwolfAwardEntry } from './stats';
import type { WerwolfConfig, WerwolfRoundData } from './types';

function renderAwardIcon(key: string): React.ReactNode {
  switch (key) {
    case 'night1':
      return <Moon size={16} color="#818cf8" />;
    case 'alpha_wolf':
      return <Flame size={16} color="#ef4444" />;
    case 'survivor':
      return <Shield size={16} color="#10b981" />;
    case 'goethe_fan':
      return <Sparkles size={16} color="#a855f7" />;
    case 'mayor':
      return <Crown size={16} className="gold-icon" />;
    default:
      return <BookOpen size={16} color="#0ea5e9" />;
  }
}

export const WerwolfExtraStats: React.FC<
  ExtraStatsViewProps<WerwolfConfig, WerwolfRoundData>
> = ({ matches, players }) => {
  const summary = useMemo(
    () => computeWerwolfSummary(matches, players),
    [matches, players]
  );

  // Only finished matches may appear in the Chronicle Archive (strict anti-spoiler!)
  const finishedMatches = useMemo(
    () =>
      matches
        .filter((m) => m.status === 'finished' && Boolean(m.config?.liveState))
        .sort((a, b) => (b.finishedAt ?? b.updatedAt) - (a.finishedAt ?? a.updatedAt)),
    [matches]
  );

  const [selectedChronicleId, setSelectedChronicleId] = useState<string>('');
  const selectedMatch = useMemo(() => {
    if (finishedMatches.length === 0) return undefined;
    return (
      finishedMatches.find((m) => m.id === selectedChronicleId) ??
      finishedMatches[0]
    );
  }, [finishedMatches, selectedChronicleId]);

  const selectedState = selectedMatch?.config?.liveState;

  return (
    <div className="stack-md">
      {/* 1. Faction Win Balance */}
      {summary.factionSlices.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Fraktions-Bilanz</h3>
            <span className="muted-xs">
              {summary.finishedMatchesCount}{' '}
              {summary.finishedMatchesCount === 1 ? 'beendete Partie' : 'beendete Partien'} ·{' '}
              {summary.totalNightsPlayed} Nächte
            </span>
          </div>

          <div className="ww-faction-bar" aria-label="Fraktionsverteilung">
            {summary.factionSlices.map((slice) => (
              <div
                key={slice.faction}
                className="ww-faction-bar-seg"
                style={{
                  width: `${Math.max(slice.pct, 6)}%`,
                  backgroundColor: slice.color,
                }}
                title={`${slice.label}: ${slice.count} (${slice.pct}%)`}
              />
            ))}
          </div>

          <div className="chip-row">
            {summary.factionSlices.map((slice) => (
              <span key={slice.faction} className="ww-faction-legend-pill">
                <span
                  className="dot"
                  style={{ backgroundColor: slice.color }}
                />
                <strong>{slice.label}</strong>
                <span className="mono muted-xs">
                  {slice.count} ({slice.pct}%)
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 2. Hall of Fame / Fun Awards */}
      {summary.awards.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Werwolf Hall of Fame</h3>
            <Trophy size={16} className="gold-icon" />
          </div>

          <div className="ww-awards-grid">
            {summary.awards.map((award: WerwolfAwardEntry) => (
              <div key={award.key} className="ww-award-card">
                <div className="ww-award-head">
                  <span className="player-ident" style={{ gap: 5 }}>
                    {renderAwardIcon(award.key)}
                    <span className="ww-award-title">{award.title}</span>
                  </span>
                  <strong className="mono ww-award-val">{award.valueLabel}</strong>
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
                    as="strong"
                  />
                </div>

                <span className="muted-xs">{award.subtitle}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Full Night-by-Night Chronicle Archive (Finished Matches Only!) */}
      {selectedMatch && selectedState && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Chronik-Archiv (Nachbesprechung)</h3>
            <BookOpen size={16} />
          </div>

          <select
            className="input-field"
            value={selectedMatch.id}
            onChange={(e) => setSelectedChronicleId(e.target.value)}
          >
            {finishedMatches.map((m) => {
              const st = m.config?.liveState;
              const winTitle = st?.winner?.title ?? 'Beendet';
              return (
                <option key={m.id} value={m.id}>
                  {formatDateShort(m.createdAt)} · {winTitle} ({st?.nightNumber ?? 0} Nächte)
                </option>
              );
            })}
          </select>

          {selectedState.winner && (
            <div className="ww-info-box">
              <strong>{selectedState.winner.title}</strong> –{' '}
              <span className="muted-xs">{selectedState.winner.subtitle}</span>
            </div>
          )}

          {/* Compact Role Recap Chips */}
          <div className="ww-archive-roles">
            {selectedState.activePlayerIds.map((pid, idx) => {
              const pName = getPlayerName(pid, players, selectedMatch);
              const pColor = getPlayerColor(pid, players, idx);
              const role = getRoleDef(
                selectedState.roles[pid],
                selectedMatch.config.customRoles
              );
              const infected = selectedState.infectedIds.includes(pid);
              const alive = selectedState.aliveIds.includes(pid);
              const cause = selectedState.deathCauses[pid];
              return (
                <div
                  key={pid}
                  className={`ww-archive-role-chip ${alive ? '' : 'dead'}`}
                  title={alive ? 'Überlebt' : cause ? getDeathCauseLabel(cause) : 'Gestorben'}
                >
                  <PlayerAvatarDot
                    playerId={pid}
                    players={players}
                    name={pName}
                    color={pColor}
                    size={18}
                  />
                  <StyledPlayerName playerId={pid} players={players} name={pName} />
                  {selectedState.lovers?.includes(pid) && (
                    <Heart size={11} color="#ec4899" />
                  )}
                  <span
                    className={`ww-faction-pill ${getFactionBadgeClass(
                      infected ? 'werwolf' : role.faction
                    )}`}
                  >
                    {role.shortName}
                    {infected ? ' 🐺' : ''}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Complete Night-by-Night Log */}
          <div className="stack-xs">
            {selectedState.chronicle.map((entry) => (
              <div key={entry.id} className="ww-chronicle-item">
                <div className="ww-chronicle-head">
                  <span className="tag">{entry.phaseLabel}</span>
                </div>
                <div>{entry.summary}</div>
                {entry.secretDetail && (
                  <div className="muted-xs" style={{ marginTop: 3 }}>
                    {entry.secretDetail}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
