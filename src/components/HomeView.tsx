import React from 'react';
import { ChevronRight, Play, Plus, Sparkles } from 'lucide-react';
import { GAME_MODULES, PLANNED_GAMES, getGameModule } from '../core/registry';
import { computeCumulativeTotals, formatDateShort, getPlayerName } from '../core/stats';
import type { Match, Player } from '../core/types';

interface HomeViewProps {
  matches: Match[];
  players: Player[];
  onStartNewMatch: (gameId: string) => void;
  onOpenMatch: (matchId: string) => void;
  onViewAllMatches: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  matches,
  players,
  onStartNewMatch,
  onOpenMatch,
  onViewAllMatches,
}) => {
  const activeMatches = matches.filter((m) => m.status === 'active');

  return (
    <div className="page-stack">
      {/* Active Matches Quick Resume */}
      {activeMatches.length > 0 && (
        <section className="stack-sm">
          <div className="section-row-head">
            <h2 className="section-heading">Laufende Partien</h2>
            <button type="button" className="text-btn" onClick={onViewAllMatches}>
              Alle anzeigen
            </button>
          </div>
          <div className="stack-xs">
            {activeMatches.slice(0, 3).map((m) => {
              const mod = getGameModule(m.gameId);
              const totals = computeCumulativeTotals(m);
              const sorted = [...m.playerIds].sort(
                (a, b) => (totals[b] ?? 0) - (totals[a] ?? 0)
              );
              const leaderName = sorted[0]
                ? getPlayerName(sorted[0], players, m)
                : '';
              const leaderScore = sorted[0] ? totals[sorted[0]] : 0;

              return (
                <button
                  key={m.id}
                  type="button"
                  className="match-resume-card"
                  style={{
                    borderLeftColor: mod?.accentColor ?? '#0ea5e9',
                  }}
                  onClick={() => onOpenMatch(m.id)}
                >
                  <div className="match-card-main">
                    <div className="match-card-title">
                      <strong>{mod?.name ?? m.gameId}</strong>
                      <span className="tag tag-live">Runde {m.rounds.length}</span>
                    </div>
                    <div className="muted-xs">
                      {m.playerIds.map((pid) => getPlayerName(pid, players, m)).join(', ')}
                    </div>
                    <div className="muted-xs">
                      Führt: <strong>{leaderName}</strong> ({leaderScore} Pkt.) ·{' '}
                      {formatDateShort(m.updatedAt)}
                    </div>
                  </div>
                  <div className="resume-cta">
                    <Play size={18} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Playable Game Modules */}
      <section className="stack-sm">
        <h2 className="section-heading">Neues Spiel starten</h2>
        <div className="game-cards-stack">
          {GAME_MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              className="game-launch-card"
              onClick={() => onStartNewMatch(mod.id)}
            >
              <div
                className="game-accent-pill"
                style={{ backgroundColor: mod.accentColor }}
              >
                <Sparkles size={20} color="#fff" />
              </div>
              <div className="game-card-body">
                <div className="game-card-head">
                  <strong>{mod.name}</strong>
                  {mod.badge && (
                    <span
                      className="tag"
                      style={{
                        borderColor: mod.accentColor,
                        color: mod.accentColor,
                      }}
                    >
                      {mod.badge}
                    </span>
                  )}
                </div>
                <p className="muted-xs">{mod.subtitle}</p>
              </div>
              <div className="game-card-arrow">
                <Plus size={18} />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Planned Future Modules (only rendered if any exist) */}
      {PLANNED_GAMES.length > 0 && (
        <section className="stack-sm">
          <h2 className="section-heading muted-heading">Vorbereitet für später</h2>
          <div className="planned-list">
            {PLANNED_GAMES.map((pg) => (
              <div key={pg.id} className="planned-card">
                <span className="dot" style={{ backgroundColor: pg.accentColor }} />
                <div className="planned-text">
                  <strong>{pg.name}</strong>
                  <span className="muted-xs">{pg.subtitle}</span>
                </div>
                <ChevronRight size={16} className="muted-icon" />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
