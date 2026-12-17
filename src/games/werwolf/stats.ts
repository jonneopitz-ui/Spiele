import { getPlayerColor, getPlayerName } from '../../core/stats';
import type {
  GameStatColumn,
  GameStatRow,
  Match,
  Player,
} from '../../core/types';
import { getRoleDef, isWolfPackRole } from './roles';
import type {
  WerwolfConfig,
  WerwolfGameState,
  WerwolfRoundData,
  WerwolfWinnerInfo,
} from './types';

export const WERWOLF_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'dorfRate', label: 'Siegquote als Dorf', shortLabel: 'Dorf %', align: 'right' },
  { key: 'wolfRate', label: 'Siegquote als Werwolf', shortLabel: 'Wolf %', align: 'right' },
  { key: 'soloRate', label: 'Siegquote als Solo / Verliebte', shortLabel: 'Solo %', align: 'right' },
  { key: 'survivalRate', label: 'Überlebensrate (beendete Partien)', shortLabel: 'Überl.', align: 'right' },
  { key: 'avgNights', label: 'Ø überlebte Nächte', shortLabel: 'Ø Nächte', align: 'right' },
  { key: 'night1Deaths', label: 'Nacht-1-Magnet (in Nacht 1 gestorben)', shortLabel: 'Nacht 1', align: 'right' },
  { key: 'narrated', label: 'Als Erzähler:in geleitet', shortLabel: 'Erzähl.', align: 'right' },
  { key: 'topRole', label: 'Häufigste Rolle', shortLabel: 'Rolle', align: 'left' },
];

export interface WerwolfAwardEntry {
  key: string;
  title: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  valueLabel: string;
  subtitle: string;
}

export interface WerwolfFactionSlice {
  faction: WerwolfWinnerInfo['faction'];
  label: string;
  count: number;
  pct: number;
  color: string;
}

export interface WerwolfExtraSummary {
  finishedMatchesCount: number;
  totalNightsPlayed: number;
  factionSlices: WerwolfFactionSlice[];
  awards: WerwolfAwardEntry[];
}

interface PlayerAcc {
  playerId: string;
  name: string;
  color: string;
  matchesPlayed: number;
  finishedMatches: number;
  wins: number;
  dorfGames: number;
  dorfWins: number;
  wolfGames: number;
  wolfWins: number;
  soloGames: number;
  soloWins: number;
  survivedGames: number;
  totalSurvivedNights: number;
  night1Deaths: number;
  narrated: number;
  enchantedCount: number;
  mayorCount: number;
  roleCounts: Record<string, number>;
  roleLabels: Record<string, string>;
}

function getFinalBucketForPlayer(
  pid: string,
  state: WerwolfGameState,
  config: WerwolfConfig
): 'dorf' | 'werwolf' | 'solo' {
  // Mixed lovers count as Solo / Dritte Partei if they won as Verliebte
  if (
    state.winner?.faction === 'verliebte' &&
    state.lovers &&
    state.lovers.includes(pid)
  ) {
    return 'solo';
  }
  const roleId = state.roles[pid];
  if (roleId === 'weisser_werwolf' || roleId === 'goethe') {
    return 'solo';
  }
  if (roleId === 'engel' && state.winner?.faction === 'engel') {
    return 'solo';
  }
  if (state.infectedIds.includes(pid) || (roleId && isWolfPackRole(roleId))) {
    return 'werwolf';
  }
  const def = roleId ? getRoleDef(roleId, config.customRoles) : null;
  if (def?.faction === 'solo' && roleId !== 'engel') {
    return 'solo';
  }
  return 'dorf';
}

function buildAccumulators(
  matches: Match<WerwolfConfig, WerwolfRoundData>[],
  players: Player[]
): PlayerAcc[] {
  const map = new Map<string, PlayerAcc>();

  const ensure = (
    pid: string,
    m: Match<WerwolfConfig, WerwolfRoundData>,
    idx: number
  ): PlayerAcc => {
    let acc = map.get(pid);
    if (!acc) {
      acc = {
        playerId: pid,
        name: getPlayerName(pid, players, m),
        color: getPlayerColor(pid, players, idx),
        matchesPlayed: 0,
        finishedMatches: 0,
        wins: 0,
        dorfGames: 0,
        dorfWins: 0,
        wolfGames: 0,
        wolfWins: 0,
        soloGames: 0,
        soloWins: 0,
        survivedGames: 0,
        totalSurvivedNights: 0,
        night1Deaths: 0,
        narrated: 0,
        enchantedCount: 0,
        mayorCount: 0,
        roleCounts: {},
        roleLabels: {},
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const m of matches) {
    const config = m.config;
    const state = config?.liveState;
    const narratorId =
      config?.playMode === 'host' ? config.narratorPlayerId ?? null : null;

    if (narratorId) {
      ensure(narratorId, m, 0).narrated += 1;
    }

    const activeIds =
      state?.activePlayerIds ??
      m.playerIds.filter((pid) => pid !== narratorId);

    // Track mayor appearances (current mayor or mayor noted in chronicle/succession)
    const mayorPidsInMatch = new Set<string>();
    if (state?.mayorId) {
      mayorPidsInMatch.add(state.mayorId);
    }
    if (state?.pendingMayorSuccessionFromId) {
      mayorPidsInMatch.add(state.pendingMayorSuccessionFromId);
    }

    activeIds.forEach((pid, idx) => {
      const acc = ensure(pid, m, idx);
      acc.matchesPlayed += 1;

      if (state) {
        const roleId = state.roles[pid];
        if (roleId) {
          acc.roleCounts[roleId] = (acc.roleCounts[roleId] ?? 0) + 1;
          acc.roleLabels[roleId] = getRoleDef(roleId, config.customRoles).shortName;
        }

        if (state.enchantedIds.includes(pid)) {
          acc.enchantedCount += 1;
        }

        if (mayorPidsInMatch.has(pid)) {
          acc.mayorCount += 1;
        }

        const diedNight = state.diedInNight[pid];
        const diedCause = state.deathCauses[pid];
        if (
          diedNight === 1 &&
          diedCause &&
          diedCause !== 'lynch'
        ) {
          acc.night1Deaths += 1;
        }

        if (m.status === 'finished') {
          acc.finishedMatches += 1;
          const won = m.winnerIds.includes(pid);
          if (won) acc.wins += 1;

          const bucket = getFinalBucketForPlayer(pid, state, config);
          if (bucket === 'werwolf') {
            acc.wolfGames += 1;
            if (won) acc.wolfWins += 1;
          } else if (bucket === 'solo') {
            acc.soloGames += 1;
            if (won) acc.soloWins += 1;
          } else {
            acc.dorfGames += 1;
            if (won) acc.dorfWins += 1;
          }

          if (state.aliveIds.includes(pid)) {
            acc.survivedGames += 1;
            acc.totalSurvivedNights += state.nightNumber;
          } else if (typeof diedNight === 'number') {
            acc.totalSurvivedNights += Math.max(0, diedNight - 1);
          }
        }
      } else if (m.status === 'finished') {
        acc.finishedMatches += 1;
        if (m.winnerIds.includes(pid)) acc.wins += 1;
      }
    });
  }

  return Array.from(map.values());
}

function fmtPct(wins: number, games: number): string {
  if (games <= 0) return '–';
  return `${Math.round((wins / games) * 100)}%`;
}

export function computeWerwolfPlayerStats(
  matches: Match<WerwolfConfig, WerwolfRoundData>[],
  players: Player[]
): GameStatRow[] {
  const accs = buildAccumulators(matches, players);

  return accs
    .map((acc) => {
      let topRole = '–';
      let topCount = 0;
      for (const [rid, cnt] of Object.entries(acc.roleCounts)) {
        if (cnt > topCount) {
          topCount = cnt;
          topRole = acc.roleLabels[rid] ?? rid;
        }
      }

      const avgNights =
        acc.finishedMatches > 0
          ? (acc.totalSurvivedNights / acc.finishedMatches).toFixed(1)
          : '–';

      return {
        playerId: acc.playerId,
        playerName: acc.name,
        playerColor: acc.color,
        matchesPlayed: acc.matchesPlayed,
        wins: acc.wins,
        winRate:
          acc.finishedMatches > 0
            ? Math.round((acc.wins / acc.finishedMatches) * 100)
            : 0,
        metrics: {
          dorfRate: fmtPct(acc.dorfWins, acc.dorfGames),
          wolfRate: fmtPct(acc.wolfWins, acc.wolfGames),
          soloRate: fmtPct(acc.soloWins, acc.soloGames),
          survivalRate: fmtPct(acc.survivedGames, acc.finishedMatches),
          avgNights,
          night1Deaths: acc.night1Deaths,
          narrated: acc.narrated,
          topRole,
        },
      };
    })
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.matchesPlayed - a.matchesPlayed;
    });
}

const FACTION_META: Record<
  WerwolfWinnerInfo['faction'],
  { label: string; color: string }
> = {
  dorf: { label: 'Dorf', color: '#10b981' },
  werwolf: { label: 'Werwölfe', color: '#ef4444' },
  verliebte: { label: 'Verliebte', color: '#ec4899' },
  goethe: { label: 'Goethe', color: '#a855f7' },
  weisser_werwolf: { label: 'Weißer Wolf', color: '#94a3b8' },
  engel: { label: 'Engel', color: '#f59e0b' },
};

export function computeWerwolfSummary(
  matches: Match<WerwolfConfig, WerwolfRoundData>[],
  players: Player[]
): WerwolfExtraSummary {
  const finished = matches.filter(
    (m) => m.status === 'finished' && Boolean(m.config?.liveState?.winner)
  );
  const totalNightsPlayed = matches.reduce(
    (acc, m) => acc + (m.config?.liveState?.nightNumber ?? 0),
    0
  );

  // Faction win counts
  const factionCounts: Partial<Record<WerwolfWinnerInfo['faction'], number>> = {};
  for (const m of finished) {
    const f = m.config?.liveState?.winner?.faction;
    if (f) {
      factionCounts[f] = (factionCounts[f] ?? 0) + 1;
    }
  }

  const factionOrder: WerwolfWinnerInfo['faction'][] = [
    'dorf',
    'werwolf',
    'verliebte',
    'goethe',
    'weisser_werwolf',
    'engel',
  ];

  const factionSlices: WerwolfFactionSlice[] = factionOrder
    .filter((f) => (factionCounts[f] ?? 0) > 0)
    .map((f) => {
      const count = factionCounts[f] ?? 0;
      return {
        faction: f,
        label: FACTION_META[f].label,
        color: FACTION_META[f].color,
        count,
        pct: finished.length > 0 ? Math.round((count / finished.length) * 100) : 0,
      };
    });

  // Hall of Fame Awards
  const accs = buildAccumulators(matches, players);
  const awards: WerwolfAwardEntry[] = [];

  // 1. Nacht-1-Magnet
  const topN1 = [...accs]
    .filter((a) => a.night1Deaths > 0)
    .sort((a, b) => b.night1Deaths - a.night1Deaths)[0];
  if (topN1) {
    awards.push({
      key: 'night1',
      title: 'Nacht-1-Magnet',
      playerId: topN1.playerId,
      playerName: topN1.name,
      playerColor: topN1.color,
      valueLabel: `${topN1.night1Deaths}×`,
      subtitle: 'Am häufigsten direkt in Nacht 1 gestorben',
    });
  }

  // 2. Alpha-Wolf
  const topWolf = [...accs]
    .filter((a) => a.wolfWins > 0)
    .sort((a, b) => {
      if (b.wolfWins !== a.wolfWins) return b.wolfWins - a.wolfWins;
      return b.wolfWins / b.wolfGames - a.wolfWins / a.wolfGames;
    })[0];
  if (topWolf) {
    awards.push({
      key: 'alpha_wolf',
      title: 'Alpha-Wolf',
      playerId: topWolf.playerId,
      playerName: topWolf.name,
      playerColor: topWolf.color,
      valueLabel: `${topWolf.wolfWins} ${topWolf.wolfWins === 1 ? 'Sieg' : 'Siege'}`,
      subtitle: `${fmtPct(topWolf.wolfWins, topWolf.wolfGames)} Siegquote im Rudel`,
    });
  }

  // 3. Überlebenskünstler:in
  const topSurvivor = [...accs]
    .filter((a) => a.finishedMatches > 0 && a.survivedGames > 0)
    .sort((a, b) => {
      const rA = a.survivedGames / a.finishedMatches;
      const rB = b.survivedGames / b.finishedMatches;
      if (rB !== rA) return rB - rA;
      return b.survivedGames - a.survivedGames;
    })[0];
  if (topSurvivor) {
    awards.push({
      key: 'survivor',
      title: 'Überlebenskünstler:in',
      playerId: topSurvivor.playerId,
      playerName: topSurvivor.name,
      playerColor: topSurvivor.color,
      valueLabel: fmtPct(topSurvivor.survivedGames, topSurvivor.finishedMatches),
      subtitle: `${topSurvivor.survivedGames} von ${topSurvivor.finishedMatches} Partien überlebt`,
    });
  }

  // 4. Goethes Liebling (Reimzwang!)
  const topGoethe = [...accs]
    .filter((a) => a.enchantedCount > 0)
    .sort((a, b) => b.enchantedCount - a.enchantedCount)[0];
  if (topGoethe) {
    awards.push({
      key: 'goethe_fan',
      title: 'Goethes Muse',
      playerId: topGoethe.playerId,
      playerName: topGoethe.name,
      playerColor: topGoethe.color,
      valueLabel: `${topGoethe.enchantedCount}×`,
      subtitle: 'Am häufigsten zum Reimen verzaubert',
    });
  }

  // 5. Dauer-Bürgermeister:in
  const topMayor = [...accs]
    .filter((a) => a.mayorCount > 0)
    .sort((a, b) => b.mayorCount - a.mayorCount)[0];
  if (topMayor) {
    awards.push({
      key: 'mayor',
      title: 'Dauer-Bürgermeister:in',
      playerId: topMayor.playerId,
      playerName: topMayor.name,
      playerColor: topMayor.color,
      valueLabel: `${topMayor.mayorCount}×`,
      subtitle: 'Am häufigsten im Bürgermeister:innen-Amt',
    });
  }

  // 6. Stamm-Erzähler:in
  const topNarrator = [...accs]
    .filter((a) => a.narrated > 0)
    .sort((a, b) => b.narrated - a.narrated)[0];
  if (topNarrator) {
    awards.push({
      key: 'narrator',
      title: 'Stamm-Erzähler:in',
      playerId: topNarrator.playerId,
      playerName: topNarrator.name,
      playerColor: topNarrator.color,
      valueLabel: `${topNarrator.narrated}×`,
      subtitle: 'Am häufigsten durch die Nacht geführt',
    });
  }

  return {
    finishedMatchesCount: finished.length,
    totalNightsPlayed,
    factionSlices,
    awards,
  };
}
