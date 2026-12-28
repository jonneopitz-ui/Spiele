import { getPlayerColor, getPlayerName } from '../../core/stats';
import type {
  GameStatColumn,
  GameStatRow,
  Match,
  Player,
} from '../../core/types';
import {
  SEVEN_WONDERS_CATEGORIES,
  SEVEN_WONDERS_LIST,
  getWonderDef,
} from './scoring';
import type {
  SevenWondersConfig,
  SevenWondersRoundData,
  WonderId,
} from './types';

export const SEVEN_WONDERS_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'avgTotal', label: 'Ø Gesamtpunkte', shortLabel: 'Ø Pkt.', align: 'right' },
  { key: 'bestTotal', label: 'Höchste Punktzahl', shortLabel: 'Best', align: 'right' },
  { key: 'avgScience', label: 'Ø Wissenschaft (Grün)', shortLabel: 'Ø Grün', align: 'right' },
  { key: 'avgCivilian', label: 'Ø Zivilbauten (Blau)', shortLabel: 'Ø Blau', align: 'right' },
  { key: 'avgMilitary', label: 'Ø Militär', shortLabel: 'Ø Mil.', align: 'right' },
  { key: 'topWonder', label: 'Häufigstes Weltwunder', shortLabel: 'Wunder', align: 'left' },
];

export interface SevenWondersAwardEntry {
  key: string;
  title: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  valueLabel: string;
  subtitle: string;
}

export interface SevenWondersCategoryShare {
  key: string;
  label: string;
  shortLabel: string;
  color: string;
  avgPoints: number;
  pct: number;
}

export interface WonderStatRow {
  wonderId: WonderId;
  name: string;
  color: string;
  played: number;
  wins: number;
  winRate: number;
  avgPoints: string;
}

export interface SevenWondersExtraSummary {
  finishedMatches: number;
  categoryShares: SevenWondersCategoryShare[];
  wonderStats: WonderStatRow[];
  awards: SevenWondersAwardEntry[];
}

interface PlayerAcc {
  playerId: string;
  name: string;
  color: string;
  played: number;
  finished: number;
  wins: number;
  totalSum: number;
  bestTotal: number;
  wonderSum: number;
  treasurySum: number;
  coinsSum: number;
  militarySum: number;
  civilianSum: number;
  commercialSum: number;
  scienceSum: number;
  guildSum: number;
  bestScience: number;
  bestMilitary: number;
  bestCivilian: number;
  bestGuilds: number;
  bestCoins: number;
  wonderCounts: Partial<Record<WonderId, number>>;
}

function buildAccumulators(
  matches: Match<SevenWondersConfig, SevenWondersRoundData>[],
  players: Player[]
) {
  const map = new Map<string, PlayerAcc>();
  const wonderMap = new Map<
    WonderId,
    { played: number; wins: number; pointsSum: number }
  >();
  for (const w of SEVEN_WONDERS_LIST) {
    wonderMap.set(w.id, { played: 0, wins: 0, pointsSum: 0 });
  }

  const catSums = {
    wonderPoints: 0,
    treasuryPoints: 0,
    militaryPoints: 0,
    civilianPoints: 0,
    commercialPoints: 0,
    sciencePoints: 0,
    guildPoints: 0,
  };
  let totalScoredEntries = 0;
  let finishedMatches = 0;

  const ensure = (
    pid: string,
    m: Match<SevenWondersConfig, SevenWondersRoundData>,
    idx: number
  ): PlayerAcc => {
    let acc = map.get(pid);
    if (!acc) {
      acc = {
        playerId: pid,
        name: getPlayerName(pid, players, m),
        color: getPlayerColor(pid, players, idx),
        played: 0,
        finished: 0,
        wins: 0,
        totalSum: 0,
        bestTotal: -Infinity,
        wonderSum: 0,
        treasurySum: 0,
        coinsSum: 0,
        militarySum: 0,
        civilianSum: 0,
        commercialSum: 0,
        scienceSum: 0,
        guildSum: 0,
        bestScience: 0,
        bestMilitary: -Infinity,
        bestCivilian: 0,
        bestGuilds: 0,
        bestCoins: 0,
        wonderCounts: {},
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const m of matches) {
    const finalRound = m.rounds[m.rounds.length - 1];
    const results = finalRound?.data?.results;
    const isFinished = m.status === 'finished' && Boolean(results);
    if (isFinished) finishedMatches += 1;

    m.playerIds.forEach((pid, idx) => {
      const acc = ensure(pid, m, idx);
      acc.played += 1;

      const res = results?.[pid];
      if (!res || !isFinished) return;

      acc.finished += 1;
      const won = m.winnerIds.includes(pid);
      if (won) acc.wins += 1;

      totalScoredEntries += 1;
      acc.totalSum += res.totalPoints;
      if (res.totalPoints > acc.bestTotal) acc.bestTotal = res.totalPoints;

      acc.wonderSum += res.wonderPoints;
      acc.treasurySum += res.treasuryPoints;
      acc.coinsSum += res.coins;
      acc.militarySum += res.militaryPoints;
      acc.civilianSum += res.civilianPoints;
      acc.commercialSum += res.commercialPoints;
      acc.scienceSum += res.sciencePoints;
      acc.guildSum += res.guildPoints;

      if (res.sciencePoints > acc.bestScience) acc.bestScience = res.sciencePoints;
      if (res.militaryPoints > acc.bestMilitary) acc.bestMilitary = res.militaryPoints;
      if (res.civilianPoints > acc.bestCivilian) acc.bestCivilian = res.civilianPoints;
      if (res.guildPoints > acc.bestGuilds) acc.bestGuilds = res.guildPoints;
      if (res.coins > acc.bestCoins) acc.bestCoins = res.coins;

      catSums.wonderPoints += res.wonderPoints;
      catSums.treasuryPoints += res.treasuryPoints;
      catSums.militaryPoints += Math.max(0, res.militaryPoints);
      catSums.civilianPoints += res.civilianPoints;
      catSums.commercialPoints += res.commercialPoints;
      catSums.sciencePoints += res.sciencePoints;
      catSums.guildPoints += res.guildPoints;

      const wid = res.wonderId ?? m.config?.wonderAssignments?.[pid]?.wonderId;
      if (wid) {
        acc.wonderCounts[wid] = (acc.wonderCounts[wid] ?? 0) + 1;
        const wAcc = wonderMap.get(wid);
        if (wAcc) {
          wAcc.played += 1;
          wAcc.pointsSum += res.totalPoints;
          if (won) wAcc.wins += 1;
        }
      }
    });
  }

  return {
    accs: Array.from(map.values()),
    wonderMap,
    catSums,
    totalScoredEntries,
    finishedMatches,
  };
}

export function computeSevenWondersPlayerStats(
  matches: Match<SevenWondersConfig, SevenWondersRoundData>[],
  players: Player[]
): GameStatRow[] {
  const { accs } = buildAccumulators(matches, players);

  return accs
    .map((acc) => {
      let topWonder = '–';
      let topCnt = 0;
      for (const [wid, cnt] of Object.entries(acc.wonderCounts)) {
        if ((cnt ?? 0) > topCnt) {
          topCnt = cnt ?? 0;
          topWonder = getWonderDef(wid as WonderId)?.shortName ?? wid;
        }
      }

      return {
        playerId: acc.playerId,
        playerName: acc.name,
        playerColor: acc.color,
        matchesPlayed: acc.played,
        wins: acc.wins,
        winRate:
          acc.finished > 0 ? Math.round((acc.wins / acc.finished) * 100) : 0,
        metrics: {
          avgTotal:
            acc.finished > 0 ? (acc.totalSum / acc.finished).toFixed(1) : '–',
          bestTotal: acc.bestTotal > -Infinity ? acc.bestTotal : '–',
          avgScience:
            acc.finished > 0 ? (acc.scienceSum / acc.finished).toFixed(1) : '–',
          avgCivilian:
            acc.finished > 0 ? (acc.civilianSum / acc.finished).toFixed(1) : '–',
          avgMilitary:
            acc.finished > 0 ? (acc.militarySum / acc.finished).toFixed(1) : '–',
          topWonder,
        },
      };
    })
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      const avgA = Number(a.metrics.avgTotal) || 0;
      const avgB = Number(b.metrics.avgTotal) || 0;
      return avgB - avgA;
    });
}

export function computeSevenWondersSummary(
  matches: Match<SevenWondersConfig, SevenWondersRoundData>[],
  players: Player[]
): SevenWondersExtraSummary {
  const { accs, wonderMap, catSums, totalScoredEntries, finishedMatches } =
    buildAccumulators(matches, players);

  const positiveTotal = Object.values(catSums).reduce((a, b) => a + b, 0);
  const categoryShares: SevenWondersCategoryShare[] =
    SEVEN_WONDERS_CATEGORIES.map((cat) => {
      const sum = catSums[cat.key];
      return {
        key: cat.key,
        label: cat.label,
        shortLabel: cat.shortLabel,
        color: cat.color,
        avgPoints:
          totalScoredEntries > 0
            ? Number((sum / totalScoredEntries).toFixed(1))
            : 0,
        pct: positiveTotal > 0 ? Math.round((sum / positiveTotal) * 100) : 0,
      };
    });

  const wonderStats: WonderStatRow[] = SEVEN_WONDERS_LIST.map((w) => {
    const st = wonderMap.get(w.id)!;
    return {
      wonderId: w.id,
      name: w.name,
      color: w.accentColor,
      played: st.played,
      wins: st.wins,
      winRate: st.played > 0 ? Math.round((st.wins / st.played) * 100) : 0,
      avgPoints:
        st.played > 0 ? (st.pointsSum / st.played).toFixed(1) : '–',
    };
  })
    .filter((w) => w.played > 0)
    .sort((a, b) => b.winRate - a.winRate || b.played - a.played);

  const awards: SevenWondersAwardEntry[] = [];

  // 1. Rekord-Stadt (best total score)
  const topRecord = [...accs]
    .filter((a) => a.bestTotal > 0)
    .sort((a, b) => b.bestTotal - a.bestTotal)[0];
  if (topRecord) {
    awards.push({
      key: 'record',
      title: 'Rekord-Stadt',
      playerId: topRecord.playerId,
      playerName: topRecord.name,
      playerColor: topRecord.color,
      valueLabel: `${topRecord.bestTotal} Pkt.`,
      subtitle: 'Höchste Gesamtpunktzahl in einer Partie',
    });
  }

  // 2. Wissenschafts-Genie
  const topSci = [...accs]
    .filter((a) => a.bestScience > 0)
    .sort((a, b) => b.bestScience - a.bestScience)[0];
  if (topSci) {
    awards.push({
      key: 'science',
      title: 'Wissenschafts-Genie',
      playerId: topSci.playerId,
      playerName: topSci.name,
      playerColor: topSci.color,
      valueLabel: `${topSci.bestScience} Pkt.`,
      subtitle: `Ø ${(topSci.scienceSum / Math.max(1, topSci.finished)).toFixed(1)} Grün-Punkte`,
    });
  }

  // 3. Feldherr:in
  const topMil = [...accs]
    .filter((a) => a.bestMilitary > 0)
    .sort((a, b) => b.bestMilitary - a.bestMilitary)[0];
  if (topMil) {
    awards.push({
      key: 'military',
      title: 'Feldherr:in',
      playerId: topMil.playerId,
      playerName: topMil.name,
      playerColor: topMil.color,
      valueLabel: `+${topMil.bestMilitary}`,
      subtitle: `Ø ${(topMil.militarySum / Math.max(1, topMil.finished)).toFixed(1)} Militärpunkte`,
    });
  }

  // 4. Kultur-Ikone (Blaue Karten)
  const topBlue = [...accs]
    .filter((a) => a.bestCivilian > 0)
    .sort((a, b) => b.bestCivilian - a.bestCivilian)[0];
  if (topBlue) {
    awards.push({
      key: 'civilian',
      title: 'Kultur-Ikone',
      playerId: topBlue.playerId,
      playerName: topBlue.name,
      playerColor: topBlue.color,
      valueLabel: `${topBlue.bestCivilian} Pkt.`,
      subtitle: 'Rekord durch Blaue Zivilbauten',
    });
  }

  // 5. Schatzmeister:in (Münzen)
  const topCoins = [...accs]
    .filter((a) => a.bestCoins >= 6)
    .sort((a, b) => b.bestCoins - a.bestCoins)[0];
  if (topCoins) {
    awards.push({
      key: 'coins',
      title: 'Schatzmeister:in',
      playerId: topCoins.playerId,
      playerName: topCoins.name,
      playerColor: topCoins.color,
      valueLabel: `${topCoins.bestCoins} 🪙`,
      subtitle: `Höchstes Endvermögen (+${Math.floor(topCoins.bestCoins / 3)} Pkt.)`,
    });
  }

  // 6. Gilden-Meister:in
  const topGuilds = [...accs]
    .filter((a) => a.bestGuilds > 0)
    .sort((a, b) => b.bestGuilds - a.bestGuilds)[0];
  if (topGuilds) {
    awards.push({
      key: 'guilds',
      title: 'Gilden-Meister:in',
      playerId: topGuilds.playerId,
      playerName: topGuilds.name,
      playerColor: topGuilds.color,
      valueLabel: `${topGuilds.bestGuilds} Pkt.`,
      subtitle: 'Meiste Punkte durch Violette Gilden',
    });
  }

  return {
    finishedMatches,
    categoryShares,
    wonderStats,
    awards,
  };
}
