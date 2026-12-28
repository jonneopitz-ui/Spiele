import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { GAME_MODULES, getGameModule } from '../core/registry';
import { formatDateShort } from '../core/stats';
import type { Match, Player } from '../core/types';
import { PlayerAvatarDot } from './PlayerAvatarDot';
import { ScoreLineChart } from './ScoreLineChart';
import { StyledPlayerName } from './StyledPlayerName';

const STATS_GAME_STORAGE_KEY = 'spieleblock_stats_selected_game_v1';

interface StatsViewProps {
  matches: Match[];
  players: Player[];
}

export const StatsView: React.FC<StatsViewProps> = ({ matches, players }) => {
  const [selectedGameId, setSelectedGameId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STATS_GAME_STORAGE_KEY);
      if (saved && GAME_MODULES.some((g) => g.id === saved)) {
        return saved;
      }
    }
    return GAME_MODULES[0].id;
  });
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');

  const handleSelectGame = (gameId: string) => {
    setSelectedGameId(gameId);
    setSelectedMatchId('');
    if (typeof window !== 'undefined') {
      localStorage.setItem(STATS_GAME_STORAGE_KEY, gameId);
    }
  };

  const mod = getGameModule(selectedGameId) ?? GAME_MODULES[0];

  const gameMatches = useMemo(
    () => matches.filter((m) => m.gameId === mod.id),
    [matches, mod.id]
  );

  const statRows = useMemo(
    () => mod.computePlayerStats(gameMatches, players),
    [mod, gameMatches, players]
  );

  const chartableMatches = useMemo(
    () =>
      gameMatches.filter((m) => {
        if (m.rounds.length === 0) return false;
        if (m.gameId === 'werwolf' || m.gameId === 'codenames' || m.gameId === 'seven-wonders') return false;
        const cfg = m.config as { scoringMode?: string } | undefined;
        if (cfg?.scoringMode === 'ranks') return false;
        return true;
      }),
    [gameMatches]
  );

  const chartMatch = useMemo(() => {
    if (chartableMatches.length === 0) return undefined;
    return chartableMatches.find((m) => m.id === selectedMatchId) ?? chartableMatches[0];
  }, [chartableMatches, selectedMatchId]);

  const finishedCount = gameMatches.filter((m) => m.status === 'finished').length;
  const totalRounds = gameMatches.reduce((acc, m) => acc + m.rounds.length, 0);
  const ExtraStatsView = mod.ExtraStatsView;

  const getChartTargetScore = (m: Match): number | undefined => {
    const cfg = m.config as { targetScore?: number; endMode?: string } | undefined;
    if (typeof cfg?.targetScore !== 'number') return undefined;
    if (cfg.endMode && cfg.endMode !== 'target') return undefined;
    return cfg.targetScore;
  };

  return (
    <div className="page-stack">
      <h1 className="page-title">Statistiken</h1>

      {/* Game Selector */}
      <div className="chip-row">
        {GAME_MODULES.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`pill-btn ${selectedGameId === g.id ? 'active' : ''}`}
            onClick={() => handleSelectGame(g.id)}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* KPI Summary Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="muted-xs">Partien</span>
          <strong className="kpi-val mono">{gameMatches.length}</strong>
        </div>
        <div className="kpi-card">
          <span className="muted-xs">Beendet</span>
          <strong className="kpi-val mono">{finishedCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="muted-xs">Runden</span>
          <strong className="kpi-val mono">{totalRounds}</strong>
        </div>
      </div>

      {/* Player Stats Table */}
      <div className="surface-card stack-sm">
        <h3 className="card-title">Spieler:innen-Auswertung ({mod.name})</h3>

        {statRows.length === 0 ? (
          <p className="muted-sm">
            Noch keine Partien für {mod.name} gespielt.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Spieler:in</th>
                  <th className="num">Siege</th>
                  <th className="num">Quote</th>
                  {mod.statColumns.map((col) => (
                    <th
                      key={col.key}
                      className={col.align === 'right' ? 'num' : ''}
                      title={col.label}
                    >
                      {col.shortLabel ?? col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {statRows.map((row) => (
                  <tr key={row.playerId}>
                    <td>
                      <div className="player-ident compact-ident">
                        <PlayerAvatarDot
                          playerId={row.playerId}
                          players={players}
                          name={row.playerName}
                          color={row.playerColor}
                          size={20}
                        />
                        <StyledPlayerName
                          playerId={row.playerId}
                          players={players}
                          name={row.playerName}
                          fallbackColor={row.playerColor}
                          as="strong"
                        />
                      </div>
                    </td>
                    <td className="num mono">
                      <span className="win-cell">
                        {row.wins > 0 && <Trophy size={12} className="gold-icon" />}
                        {row.wins}
                      </span>
                    </td>
                    <td className="num mono">{row.winRate}%</td>
                    {mod.statColumns.map((col) => (
                      <td
                        key={col.key}
                        className={col.align === 'right' ? 'num mono' : ''}
                      >
                        {row.metrics[col.key] ?? '–'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Optional Game-Specific Extra Stats (e.g. Dalmuti, Skat, Doko, Werwolf, Codenames) */}
      {ExtraStatsView && gameMatches.length > 0 && (
        <ExtraStatsView matches={gameMatches} players={players} />
      )}

      {/* Score Progression Chart for a Match */}
      {chartMatch && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Punkteverlauf einer Partie</h3>
          </div>
          <select
            className="input-field"
            value={chartMatch.id}
            onChange={(e) => setSelectedMatchId(e.target.value)}
          >
            {chartableMatches.map((m) => (
              <option key={m.id} value={m.id}>
                {formatDateShort(m.createdAt)} · {m.rounds.length} Rd. ·{' '}
                {mod.getMatchSubtitle(m.config)}
              </option>
            ))}
          </select>
          <ScoreLineChart
            match={chartMatch}
            players={players}
            targetScore={getChartTargetScore(chartMatch)}
          />
        </div>
      )}
    </div>
  );
};
