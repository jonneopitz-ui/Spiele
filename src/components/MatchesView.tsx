import React, { useMemo, useState } from 'react';
import { Lock, Play, Trash2, Trophy } from 'lucide-react';
import { useDesign } from '../core/designContext';
import { canDeleteMatch } from '../core/hostLock';
import { GAME_MODULES, getGameModule } from '../core/registry';
import { getChessActiveTurnPlayerId } from '../games/chess/engine';
import { computeCumulativeTotals, formatDateShort, getPlayerColor, getPlayerName } from '../core/stats';
import type { Match, Player } from '../core/types';
import { GameIcon } from './GameIcon';
import { CozyOnlyAvatar } from './PlayerAvatarDot';
import { StyledPlayerName } from './StyledPlayerName';

interface MatchesViewProps {
  matches: Match[];
  players: Player[];
  onOpenMatch: (matchId: string) => void;
  onDeleteMatch: (matchId: string) => Promise<void>;
  currentUid?: string | null;
  adminModeActive?: boolean;
  isCloudWorkspace?: boolean;
  myProfilePlayer?: Player;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  players,
  onOpenMatch,
  onDeleteMatch,
  currentUid = null,
  adminModeActive = false,
  isCloudWorkspace = false,
  myProfilePlayer,
}) => {
  const { designStyle, resolvedTheme } = useDesign();
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'finished'>('all');

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      if (gameFilter !== 'all' && m.gameId !== gameFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      return true;
    });
  }, [matches, gameFilter, statusFilter]);

  const handleDelete = async (e: React.MouseEvent, match: Match) => {
    e.stopPropagation();
    if (!window.confirm('Diese Partie dauerhaft löschen?')) return;
    await onDeleteMatch(match.id);
  };

  return (
    <div className="page-stack">
      <h1 className="page-title">Partien</h1>

      {/* Filters */}
      <div className="stack-xs">
        <div className="chip-row">
          <button
            type="button"
            className={`pill-btn ${gameFilter === 'all' ? 'active' : ''}`}
            onClick={() => setGameFilter('all')}
          >
            Alle Spiele
          </button>
          {GAME_MODULES.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`pill-btn ${gameFilter === g.id ? 'active' : ''}`}
              onClick={() => setGameFilter(g.id)}
            >
              {g.shortName}
            </button>
          ))}
        </div>

        <div className="segmented-control">
          <button
            type="button"
            className={statusFilter === 'all' ? 'active' : ''}
            onClick={() => setStatusFilter('all')}
          >
            Alle ({matches.length})
          </button>
          <button
            type="button"
            className={statusFilter === 'active' ? 'active' : ''}
            onClick={() => setStatusFilter('active')}
          >
            Laufend
          </button>
          <button
            type="button"
            className={statusFilter === 'finished' ? 'active' : ''}
            onClick={() => setStatusFilter('finished')}
          >
            Beendet
          </button>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="empty-box">
          Keine Partien für diesen Filter gefunden.
        </div>
      ) : (
        <div className="stack-sm">
          {filtered.map((m) => {
            const mod = getGameModule(m.gameId);
            const totals = computeCumulativeTotals(m);
            const sorted = [...m.playerIds].sort(
              (a, b) => (totals[b] ?? 0) - (totals[a] ?? 0)
            );
            const winnerNames = m.winnerIds.map((pid) =>
              getPlayerName(pid, players, m)
            );

            const wwState =
              m.gameId === 'werwolf'
                ? (
                    m.config as {
                      liveState?: {
                        phase?: string;
                        nightNumber?: number;
                        dayNumber?: number;
                        aliveIds?: string[];
                        winner?: { title?: string };
                      };
                    }
                  )?.liveState
                : undefined;

            const cnState =
              m.gameId === 'codenames'
                ? (
                    m.config as {
                      liveState?: {
                        variant?: 'classic' | 'duet';
                        turnNumber?: number;
                        assignments?: {
                          redSpymasterIds?: string[];
                          redOperativeIds?: string[];
                          blueSpymasterIds?: string[];
                          blueOperativeIds?: string[];
                          sideAIds?: string[];
                          sideBIds?: string[];
                        };
                        winner?: { outcome?: string; title?: string };
                      };
                    }
                  )?.liveState
                : undefined;

            const actState =
              m.gameId === 'activity'
                ? (
                    m.config as {
                      liveState?: {
                        mode?: 'teams' | 'ffa';
                        turnNumber?: number;
                        teams?: { name: string; playerIds: string[]; score: number }[];
                        ffaScores?: Record<string, number>;
                        winner?: { title?: string };
                      };
                    }
                  )?.liveState
                : undefined;

            const chessCfg =
              m.gameId === 'chess'
                ? (m.config as {
                    liveState?: {
                      moves?: { san: string }[];
                      winnerColor?: 'w' | 'b' | 'draw' | null;
                    };
                    multiState?: {
                      moves?: { notation: string }[];
                      colorOrder?: string[];
                      isDraw?: boolean;
                    };
                  })
                : undefined;
            const chessLive = chessCfg?.liveState;
            const chessMulti = chessCfg?.multiState;
            const isMyChessTurn = Boolean(
              myProfilePlayer &&
                getChessActiveTurnPlayerId(m) === myProfilePlayer.id
            );

            return (
              <div
                key={m.id}
                role="button"
                tabIndex={0}
                className="history-match-card"
                style={{ borderLeftColor: mod?.accentColor ?? '#0ea5e9' }}
                onClick={() => onOpenMatch(m.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onOpenMatch(m.id);
                }}
              >
                <div className="history-card-head">
                  <div className="match-title-icon-wrap">
                    <GameIcon
                      gameId={m.gameId}
                      gameName={mod?.name}
                      designStyle={designStyle}
                      resolvedTheme={resolvedTheme}
                      size={28}
                    />
                    <div>
                      <strong>{mod?.name ?? m.gameId}</strong>
                      <span className="muted-xs block">
                        {mod ? mod.getMatchSubtitle(m.config) : ''} ·{' '}
                        {wwState
                          ? `${wwState.nightNumber ?? 0} ${
                              (wwState.nightNumber ?? 0) === 1 ? 'Nacht' : 'Nächte'
                            }`
                          : cnState
                          ? `${cnState.turnNumber ?? 1} ${
                              (cnState.turnNumber ?? 1) === 1 ? 'Zug' : 'Züge'
                            }`
                          : actState
                          ? `${actState.turnNumber ?? 1} ${
                              (actState.turnNumber ?? 1) === 1 ? 'Zug' : 'Züge'
                            }`
                          : chessMulti
                          ? `${chessMulti.moves?.length ?? 0} Züge`
                          : chessLive
                          ? `${Math.ceil((chessLive.moves?.length ?? 0) / 2)} Züge`
                          : `${m.rounds.length} Rd.`}
                      </span>
                    </div>
                  </div>
                  <div className="history-card-badges">
                    {m.writeProtected && (
                      <span
                        className="tag tag-gold"
                        title={`Schreibschutz aktiv (Host: ${m.hostName ?? 'Host'})`}
                      >
                        <Lock size={11} /> Schutz
                      </span>
                    )}
                    {m.status === 'active' ? (
                      isMyChessTurn ? (
                        <span className="tag tag-gold">
                          <Play size={11} /> Du bist dran!
                        </span>
                      ) : (
                        <span className="tag tag-live">
                          <Play size={11} /> Läuft
                        </span>
                      )
                    ) : (
                      <span
                        className={`tag ${
                          cnState?.winner?.outcome === 'duet_loss'
                            ? 'tag-danger'
                            : 'tag-gold'
                        }`}
                      >
                        <Trophy size={11} />{' '}
                        {wwState?.winner?.title ??
                          cnState?.winner?.title ??
                          actState?.winner?.title ??
                          (chessLive?.winnerColor === 'draw' || chessMulti?.isDraw
                            ? 'Remis'
                            : winnerNames.join(' & '))}
                      </span>
                    )}
                    {canDeleteMatch(m, currentUid, adminModeActive, isCloudWorkspace) && (
                      <button
                        type="button"
                        className="mini-icon-btn danger"
                        onClick={(e) => handleDelete(e, m)}
                        aria-label="Partie löschen"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="history-scores-row">
                  {sorted.map((pid) => {
                    const pName = getPlayerName(pid, players, m);
                    const pColor = getPlayerColor(pid, players, m.playerIds.indexOf(pid));
                    return (
                      <span key={pid} className="mini-score-pill">
                        <CozyOnlyAvatar
                          playerId={pid}
                          players={players}
                          name={pName}
                          color={pColor}
                          size={18}
                        />
                        <StyledPlayerName playerId={pid} players={players} name={pName} />
                        {wwState ? (
                          <strong className="mono">
                            {m.status === 'finished'
                              ? m.winnerIds.includes(pid)
                                ? '🏆'
                                : wwState.aliveIds?.includes(pid)
                                ? '✓'
                                : '💀'
                              : wwState.aliveIds?.includes(pid)
                              ? 'Lebt'
                              : '💀'}
                          </strong>
                        ) : cnState ? (
                          <strong className="mono">
                            {m.status === 'finished' && m.winnerIds.includes(pid)
                              ? '🏆'
                              : cnState.variant === 'duet'
                              ? cnState.assignments?.sideAIds?.includes(pid)
                                ? 'A'
                                : 'B'
                              : cnState.assignments?.redSpymasterIds?.includes(pid) ||
                                cnState.assignments?.redOperativeIds?.includes(pid)
                              ? 'Rot'
                              : 'Blau'}
                          </strong>
                        ) : actState ? (
                          <strong className="mono">
                            {actState.mode === 'teams'
                              ? (() => {
                                  const team = actState.teams?.find((t) =>
                                    t.playerIds.includes(pid)
                                  );
                                  return team ? `${team.score}` : `${totals[pid] ?? 0}`;
                                })()
                              : `${actState.ffaScores?.[pid] ?? totals[pid] ?? 0}`}
                          </strong>
                        ) : (
                          <strong className="mono">{totals[pid] ?? 0}</strong>
                        )}
                      </span>
                    );
                  })}
                </div>

                <div className="muted-xs">{formatDateShort(m.updatedAt)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
