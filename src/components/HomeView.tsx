import React from 'react';
import { ChevronRight, Lock, Play, Plus } from 'lucide-react';
import { getPlayerCozyAvatarId } from '../core/cozyAvatars';
import { isIllustratedDesignStyle, type DesignStyle } from '../core/cozyTheme';
import { GAME_MODULES, PLANNED_GAMES, getGameModule } from '../core/registry';
import { getChessActiveTurnPlayerId } from '../games/chess/engine';
import { computeCumulativeTotals, formatDateShort, getPlayerName } from '../core/stats';
import type { Match, Player } from '../core/types';
import { getPlayerActiveFrame, getPlayerEffectiveColor } from '../core/tofuShop';
import { CozyAvatar } from './CozyAvatar';
import { StyledPlayerName } from './StyledPlayerName';
import { GameIcon } from './GameIcon';

interface HomeViewProps {
  matches: Match[];
  players: Player[];
  onStartNewMatch: (gameId: string) => void;
  onOpenMatch: (matchId: string) => void;
  onViewAllMatches: () => void;
  designStyle?: DesignStyle;
  resolvedTheme?: 'dark' | 'light';
  myProfilePlayer?: Player;
}

export const HomeView: React.FC<HomeViewProps> = ({
  matches,
  players,
  onStartNewMatch,
  onOpenMatch,
  onViewAllMatches,
  designStyle = 'minimal',
  resolvedTheme = 'dark',
  myProfilePlayer,
}) => {
  const activeMatches = matches
    .filter((m) => m.status === 'active')
    .sort((a, b) => {
      const aMyTurn =
        myProfilePlayer && getChessActiveTurnPlayerId(a) === myProfilePlayer.id
          ? 1
          : 0;
      const bMyTurn =
        myProfilePlayer && getChessActiveTurnPlayerId(b) === myProfilePlayer.id
          ? 1
          : 0;
      if (aMyTurn !== bMyTurn) return bMyTurn - aMyTurn;
      return b.updatedAt - a.updatedAt;
    });
  const isCozy = isIllustratedDesignStyle(designStyle);
  const playerById = new Map(players.map((p) => [p.id, p]));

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
              const wwState =
                m.gameId === 'werwolf'
                  ? (
                      m.config as {
                        liveState?: {
                          phase?: string;
                          nightNumber?: number;
                          dayNumber?: number;
                          aliveIds?: string[];
                          activePlayerIds?: string[];
                        };
                      }
                    )?.liveState
                  : undefined;
              const wwTag = wwState
                ? wwState.phase === 'lobby'
                  ? 'Lobby'
                  : wwState.phase === 'night'
                  ? `Nacht ${wwState.nightNumber ?? 1}`
                  : `Tag ${wwState.dayNumber ?? 1}`
                : null;

              const cnState =
                m.gameId === 'codenames'
                  ? (
                      m.config as {
                        liveState?: {
                          variant?: 'classic' | 'duet';
                          turnNumber?: number;
                          duetTurnsLeft?: number;
                          seedCode?: string;
                          cards?: {
                            revealed?: boolean;
                            classicColor?: string;
                            duetColorA?: string;
                            duetColorB?: string;
                          }[];
                        };
                      }
                    )?.liveState
                  : undefined;
              const cnTag = cnState
                ? `${cnState.variant === 'duet' ? 'Duett · ' : ''}Zug ${
                    cnState.turnNumber ?? 1
                  }`
                : null;
              const cnStatusText = (() => {
                if (!cnState) return null;
                const cards = cnState.cards ?? [];
                if (cnState.variant === 'duet') {
                  const total = cards.filter(
                    (c) => c.duetColorA === 'green' || c.duetColorB === 'green'
                  ).length;
                  const found = cards.filter(
                    (c) =>
                      c.revealed &&
                      (c.duetColorA === 'green' || c.duetColorB === 'green')
                  ).length;
                  return `Duett: ${found}/${total} · ${cnState.duetTurnsLeft ?? 0} Züge`;
                }
                const redRem = cards.filter(
                  (c) => !c.revealed && c.classicColor === 'red'
                ).length;
                const blueRem = cards.filter(
                  (c) => !c.revealed && c.classicColor === 'blue'
                ).length;
                return `Rot: ${redRem} · Blau: ${blueRem}${
                  cnState.seedCode ? ` · #${cnState.seedCode}` : ''
                }`;
              })();

              const actState =
                m.gameId === 'activity'
                  ? (
                      m.config as {
                        liveState?: {
                          mode?: 'teams' | 'ffa';
                          targetScore?: number;
                          turnNumber?: number;
                          teams?: { name: string; score: number }[];
                          ffaScores?: Record<string, number>;
                        };
                      }
                    )?.liveState
                  : undefined;
              const actTag = actState ? `Zug ${actState.turnNumber ?? 1}` : null;
              const swTag =
                m.gameId === 'seven-wonders' ? 'Wertungsblock' : null;
              const chessCfg =
                m.gameId === 'chess'
                  ? (m.config as {
                      liveState?: {
                        moves?: { san: string }[];
                      };
                      multiState?: {
                        colorOrder?: string[];
                        moves?: { notation: string }[];
                      };
                    })
                  : undefined;
              const chessState = chessCfg?.liveState;
              const chessMulti = chessCfg?.multiState;
              const chessTurnPid = getChessActiveTurnPlayerId(m);
              const isMyChessTurn = Boolean(
                myProfilePlayer && chessTurnPid === myProfilePlayer.id
              );
              const chessLastNotation = chessMulti?.moves?.length
                ? chessMulti.moves[chessMulti.moves.length - 1].notation
                : chessState?.moves?.length
                ? chessState.moves[chessState.moves.length - 1].san
                : null;
              const chessTag =
                chessState || chessMulti
                  ? isMyChessTurn
                    ? 'Du bist dran!'
                    : chessMulti
                    ? `Rd. ${
                        Math.floor(
                          (chessMulti.moves?.length ?? 0) /
                            Math.max(1, chessMulti.colorOrder?.length ?? 4)
                        ) + 1
                      }`
                    : `Zug ${Math.floor((chessState?.moves?.length ?? 0) / 2) + 1}`
                  : null;
              const actStatusText = (() => {
                if (!actState) return null;
                const goal = actState.targetScore ?? 40;
                if (actState.mode === 'teams' && actState.teams && actState.teams.length > 0) {
                  return actState.teams
                    .map((t) => `${t.name.replace('Team ', '')}: ${t.score}/${goal}`)
                    .join(' · ');
                }
                return `Ziel: ${goal} Pkt. · Führt: ${leaderName} (${leaderScore})`;
              })();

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
                      <span className="match-title-icon-wrap">
                        <GameIcon
                          gameId={m.gameId}
                          gameName={mod?.name}
                          designStyle={designStyle}
                          resolvedTheme={resolvedTheme}
                          size={26}
                        />
                        <strong>{mod?.name ?? m.gameId}</strong>
                      </span>
                      <span className="row-actions" style={{ gap: 5 }}>
                        {m.writeProtected && (
                          <span
                            className="tag tag-gold"
                            title={`Schreibschutz aktiv (Host: ${m.hostName ?? 'Host'})`}
                          >
                            <Lock size={10} />
                          </span>
                        )}
                        <span
                          className={`tag ${
                            isMyChessTurn ? 'tag-gold' : 'tag-live'
                          }`}
                        >
                          {chessTag ??
                            wwTag ??
                            cnTag ??
                            actTag ??
                            swTag ??
                            `Runde ${m.rounds.length}`}
                        </span>
                      </span>
                    </div>

                    {isCozy ? (
                      <div className="cozy-inline-players">
                        {m.playerIds.map((pid) => {
                          const pObj = playerById.get(pid);
                          const pName = getPlayerName(pid, players, m);
                          return (
                            <span key={pid} className="cozy-inline-player-pill">
                              <CozyAvatar
                                avatarId={getPlayerCozyAvatarId(pObj)}
                                frameId={getPlayerActiveFrame(pObj)}
                                fallbackName={pName}
                                fallbackColor={getPlayerEffectiveColor(pObj, pObj?.color, resolvedTheme)}
                                resolvedTheme={resolvedTheme}
                                size={18}
                              />
                              <StyledPlayerName player={pObj} name={pName} />
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="muted-xs">
                        {m.playerIds.map((pid, pIdx) => {
                          const pObj = playerById.get(pid);
                          const pName = getPlayerName(pid, players, m);
                          return (
                            <React.Fragment key={pid}>
                              {pIdx > 0 ? ', ' : ''}
                              <StyledPlayerName player={pObj} name={pName} />
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}

                    <div className="muted-xs">
                      {wwState ? (
                        <>
                          <strong>
                            {wwState.aliveIds?.length ?? m.playerIds.length}
                          </strong>{' '}
                          von {wwState.activePlayerIds?.length ?? m.playerIds.length} lebend ·{' '}
                          {formatDateShort(m.updatedAt)}
                        </>
                      ) : cnStatusText ? (
                        <>
                          <strong>{cnStatusText}</strong> ·{' '}
                          {formatDateShort(m.updatedAt)}
                        </>
                      ) : actStatusText ? (
                        <>
                          <strong>{actStatusText}</strong> ·{' '}
                          {formatDateShort(m.updatedAt)}
                        </>
                      ) : chessState || chessMulti ? (
                        <>
                          <strong>
                            {isMyChessTurn
                              ? 'Du bist am Zug!'
                              : `Am Zug: ${getPlayerName(
                                  chessTurnPid ?? m.playerIds[0],
                                  players,
                                  m
                                )}`}
                          </strong>
                          {chessLastNotation && (
                            <>
                              {' '}· Letzter Zug:{' '}
                              <span className="mono">{chessLastNotation}</span>
                            </>
                          )}{' '}
                          · {formatDateShort(m.updatedAt)}
                        </>
                      ) : swTag ? (
                        <>
                          <strong>{m.playerIds.length} Städte bereit zur Wertung</strong> ·{' '}
                          {formatDateShort(m.updatedAt)}
                        </>
                      ) : (
                        <>
                          Führt:{' '}
                          <StyledPlayerName
                            player={sorted[0] ? playerById.get(sorted[0]) : undefined}
                            name={leaderName}
                            as="strong"
                          />{' '}
                          ({leaderScore} Pkt.) ·{' '}
                          {formatDateShort(m.updatedAt)}
                        </>
                      )}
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

      {/* Playable Game Modules — clean cards without bubble tags or static filler subtitles */}
      <section className="stack-sm">
        <h2 className="section-heading">Neues Spiel starten</h2>
        <div className="game-cards-stack">
          {GAME_MODULES.map((mod) => {
            const activeForGame = activeMatches.filter((m) => m.gameId === mod.id);
            const allForGame = matches.filter((m) => m.gameId === mod.id);
            const latestMatch = allForGame.reduce<Match | null>(
              (best, cur) => (!best || cur.updatedAt > best.updatedAt ? cur : best),
              null
            );

            // Unique active participants across all running matches of this game
            const activeParticipantEntries: { id: string; name: string; player?: Player }[] = [];
            const seenPids = new Set<string>();
            for (const am of activeForGame) {
              for (const pid of am.playerIds) {
                if (seenPids.has(pid)) continue;
                seenPids.add(pid);
                activeParticipantEntries.push({
                  id: pid,
                  name: getPlayerName(pid, players, am),
                  player: playerById.get(pid),
                });
              }
            }

            return (
              <button
                key={mod.id}
                type="button"
                className="game-launch-card"
                onClick={() => onStartNewMatch(mod.id)}
              >
                <div
                  className="game-accent-pill game-icon-badge"
                  style={
                    isCozy
                      ? undefined
                      : {
                          backgroundColor: `color-mix(in srgb, ${mod.accentColor} 16%, transparent)`,
                          border: `1.5px solid color-mix(in srgb, ${mod.accentColor} 45%, transparent)`,
                        }
                  }
                >
                  <GameIcon
                    gameId={mod.id}
                    gameName={mod.name}
                    designStyle={designStyle}
                    resolvedTheme={resolvedTheme}
                    size={isCozy ? 34 : 30}
                  />
                </div>

                <div className="game-card-body">
                  <div className="game-card-head">
                    <strong>{mod.name}</strong>
                  </div>

                  {/* Dynamic subtitle: active players when a match is running, otherwise compact history */}
                  {activeForGame.length > 0 ? (
                    <div className="game-live-subtitle">
                      <span className="game-live-dot" aria-hidden="true" />
                      <span className="game-live-prefix">
                        {activeForGame.length === 1
                          ? `Läuft${activeForGame[0].rounds.length > 0 ? ` (R.${activeForGame[0].rounds.length})` : ''}:`
                          : `${activeForGame.length} aktiv:`}
                      </span>
                      {isCozy ? (
                        <span className="cozy-mini-roster">
                          {activeParticipantEntries.map((entry) => (
                            <span key={entry.id} className="cozy-mini-roster-item">
                              <CozyAvatar
                                avatarId={getPlayerCozyAvatarId(entry.player)}
                                frameId={getPlayerActiveFrame(entry.player)}
                                fallbackName={entry.name}
                                fallbackColor={getPlayerEffectiveColor(entry.player, entry.player?.color, resolvedTheme)}
                                resolvedTheme={resolvedTheme}
                                size={16}
                              />
                              <StyledPlayerName player={entry.player} name={entry.name} />
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="game-live-names">
                          {activeParticipantEntries.map((e, eIdx) => (
                            <React.Fragment key={e.id}>
                              {eIdx > 0 ? ', ' : ''}
                              <StyledPlayerName player={e.player} name={e.name} />
                            </React.Fragment>
                          ))}
                        </span>
                      )}
                    </div>
                  ) : allForGame.length > 0 && latestMatch ? (
                    <p className="muted-xs game-history-subtitle">
                      {allForGame.length}{' '}
                      {allForGame.length === 1 ? 'Partie' : 'Partien'} · Zuletzt{' '}
                      {formatDateShort(latestMatch.updatedAt)}
                    </p>
                  ) : null}
                </div>

                <div className="game-card-arrow">
                  <Plus size={18} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Planned Future Modules (only rendered if any exist) */}
      {PLANNED_GAMES.length > 0 && (
        <section className="stack-sm">
          <h2 className="section-heading muted-heading">Vorbereitet für später</h2>
          <div className="planned-list">
            {PLANNED_GAMES.map((pg) => (
              <div key={pg.id} className="planned-card">
                <GameIcon
                  gameId={pg.id}
                  gameName={pg.name}
                  designStyle={designStyle}
                  resolvedTheme={resolvedTheme}
                  size={24}
                />
                <div className="planned-text">
                  <strong>{pg.name}</strong>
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
