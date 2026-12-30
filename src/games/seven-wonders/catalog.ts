import type {
  SevenWondersCardColor,
  SevenWondersCardSpec,
} from '../../core/cardEngine';
import type {
  SwResource,
  SwScienceSymbol,
  WonderId,
  WonderSide,
} from './types';

export const SW_RESOURCE_LABELS: Record<SwResource, string> = {
  wood: 'Holz',
  stone: 'Stein',
  ore: 'Erz',
  clay: 'Ziegel',
  glass: 'Glas',
  loom: 'Stoff',
  papyrus: 'Papyrus',
};

export const SW_RESOURCE_SHORT: Record<SwResource, string> = {
  wood: 'Holz',
  stone: 'Stein',
  ore: 'Erz',
  clay: 'Ziegel',
  glass: 'Glas',
  loom: 'Stoff',
  papyrus: 'Papyr.',
};

export const SW_RAW_RESOURCES: readonly SwResource[] = [
  'wood',
  'stone',
  'ore',
  'clay',
];

export const SW_MANUF_RESOURCES: readonly SwResource[] = [
  'glass',
  'loom',
  'papyrus',
];

export type SwCardEffect =
  | { kind: 'produce'; resources: SwResource[] } // Fixed production (e.g. ['wood'] or ['wood','wood'])
  | { kind: 'produce_choice'; options: SwResource[] } // Choice of 1 per turn (e.g. ['wood','clay'])
  | { kind: 'vp'; points: number }
  | { kind: 'military'; shields: number }
  | { kind: 'science'; symbol: SwScienceSymbol }
  | { kind: 'coins'; amount: number }
  | { kind: 'trade_raw_left' }
  | { kind: 'trade_raw_right' }
  | { kind: 'trade_manuf_both' }
  | {
      kind: 'coins_per_color_all3'; // Own + both neighbors (incl. cards built same turn!)
      targetColor: SevenWondersCardColor;
      coinsPerCard: number;
    }
  | {
      kind: 'coins_and_vp_own_color';
      targetColor: SevenWondersCardColor;
      coinsPerCard: number;
      vpPerCard: number;
    }
  | {
      kind: 'coins_and_vp_own_wonders';
      coinsPerStage: number;
      vpPerStage: number;
    }
  | {
      kind: 'guild_neighbors_color';
      targetColor: SevenWondersCardColor;
      vpPerCard: number;
    }
  | { kind: 'guild_builders' } // 1 VP per wonder stage in own + neighbor cities
  | { kind: 'guild_decorators' } // 7 VP if ALL own wonder stages completed
  | { kind: 'guild_scientists' } // Science wildcard!
  | { kind: 'guild_shipowners' }; // 1 VP per brown, grey & purple card in own city (incl. itself)

export interface SwCardCost {
  coins?: number;
  resources?: SwResource[];
}

export interface SwCardDef {
  id: string;
  name: string;
  age: 1 | 2 | 3;
  color: SevenWondersCardColor;
  /** Minimum player counts for each copy in the deck (verified against sev-de02-chain-list!) */
  playerCounts: number[];
  cost: SwCardCost;
  /** Free-build chain symbols provided by this card */
  providesChains?: string[];
  /** Free-build chain symbol that allows building this card for free */
  freeFromChain?: string;
  /** Human-readable chain label (e.g. 'Theater', 'Apotheke') */
  chainSourceLabel?: string;
  effect: SwCardEffect;
  /** Compact visual effect label for <PlayingCard /> */
  effectLabel: string;
  /** Detailed German rule description shown in card detail view */
  description: string;
}

export type SwWonderStageBonus =
  | { kind: 'vp'; points: number }
  | { kind: 'military'; shields: number }
  | { kind: 'coins'; amount: number }
  | { kind: 'produce_choice'; options: SwResource[] }
  | { kind: 'science_wildcard' }
  | { kind: 'build_from_discard' }
  | { kind: 'play_7th_card' }
  | { kind: 'olympia_free_first_each_color' }
  | { kind: 'olympia_free_first_each_age' }
  | { kind: 'olympia_free_last_each_age' };

export interface SwWonderStageDef {
  stageNumber: 1 | 2 | 3 | 4;
  cost: SwResource[];
  bonuses: SwWonderStageBonus[];
  shortLabel: string;
  description: string;
}

export interface SwWonderFullDef {
  id: WonderId;
  name: string;
  startResource: SwResource;
  accentColor: string;
  day: SwWonderStageDef[];
  night: SwWonderStageDef[];
}

export function formatCostLabels(cost: SwCardCost): string[] {
  const out: string[] = [];
  if (cost.coins && cost.coins > 0) {
    out.push(`${cost.coins}🪙`);
  }
  if (cost.resources && cost.resources.length > 0) {
    const counts = new Map<SwResource, number>();
    for (const r of cost.resources) {
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    for (const [res, cnt] of counts.entries()) {
      out.push(cnt > 1 ? `${cnt}×${SW_RESOURCE_SHORT[res]}` : SW_RESOURCE_SHORT[res]);
    }
  }
  return out;
}

// =========================================================================
// ALL 7 WONDERS — OFFICIAL 2ND EDITION (TAG & NACHT)
// =========================================================================
export const SW_WONDERS_FULL: readonly SwWonderFullDef[] = [
  {
    id: 'alexandria',
    name: 'Alexandria',
    startResource: 'glass',
    accentColor: '#0ea5e9',
    day: [
      {
        stageNumber: 1,
        cost: ['stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['ore', 'ore'],
        bonuses: [{ kind: 'produce_choice', options: ['wood', 'stone', 'ore', 'clay'] }],
        shortLabel: 'Rohstoff-Wahl',
        description: 'Produziert 1× pro Zug Holz, Stein, Erz oder Ziegel (nicht kaufbar).',
      },
      {
        stageNumber: 3,
        cost: ['papyrus', 'loom'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['clay', 'clay'],
        bonuses: [{ kind: 'produce_choice', options: ['wood', 'stone', 'ore', 'clay'] }],
        shortLabel: 'Rohstoff-Wahl',
        description: 'Produziert 1× pro Zug Holz, Stein, Erz oder Ziegel.',
      },
      {
        stageNumber: 2,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'produce_choice', options: ['glass', 'loom', 'papyrus'] }],
        shortLabel: 'Manufaktur-Wahl',
        description: 'Produziert 1× pro Zug Glas, Stoff oder Papyrus.',
      },
      {
        stageNumber: 3,
        cost: ['stone', 'stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
  },
  {
    id: 'babylon',
    name: 'Babylon',
    startResource: 'clay',
    accentColor: '#10b981',
    day: [
      {
        stageNumber: 1,
        cost: ['clay', 'clay'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['ore', 'ore', 'loom'],
        bonuses: [{ kind: 'science_wildcard' }],
        shortLabel: 'Wiss.-Joker',
        description: '1 beliebiges Wissenschaftssymbol (Kompass, Tafel oder Zahnrad) bei Spielende.',
      },
      {
        stageNumber: 3,
        cost: ['wood', 'wood', 'wood', 'wood'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['wood', 'loom'],
        bonuses: [{ kind: 'play_7th_card' }],
        shortLabel: '7. Karte spielen',
        description: 'Du darfst in jedem Zeitalter auch die 7. (letzte) Karte spielen statt sie abzulegen.',
      },
      {
        stageNumber: 2,
        cost: ['clay', 'clay', 'glass'],
        bonuses: [{ kind: 'science_wildcard' }],
        shortLabel: 'Wiss.-Joker',
        description: '1 beliebiges Wissenschaftssymbol bei Spielende.',
      },
    ],
  },
  {
    id: 'ephesos',
    name: 'Ephesos',
    startResource: 'papyrus',
    accentColor: '#f59e0b',
    day: [
      {
        stageNumber: 1,
        cost: ['clay', 'clay'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'coins', amount: 9 }],
        shortLabel: '+9🪙',
        description: 'Sofort 9 Münzen aus dem Vorrat.',
      },
      {
        stageNumber: 3,
        cost: ['ore', 'ore', 'glass'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 2 }, { kind: 'coins', amount: 4 }],
        shortLabel: '2 SP · +4🪙',
        description: '2 Siegpunkte und sofort 4 Münzen.',
      },
      {
        stageNumber: 2,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'vp', points: 3 }, { kind: 'coins', amount: 4 }],
        shortLabel: '3 SP · +4🪙',
        description: '3 Siegpunkte und sofort 4 Münzen.',
      },
      {
        stageNumber: 3,
        cost: ['ore', 'ore', 'loom'],
        bonuses: [{ kind: 'vp', points: 5 }, { kind: 'coins', amount: 4 }],
        shortLabel: '5 SP · +4🪙',
        description: '5 Siegpunkte und sofort 4 Münzen.',
      },
    ],
  },
  {
    id: 'gizah',
    name: 'Gizeh',
    startResource: 'stone',
    accentColor: '#d97706',
    day: [
      {
        stageNumber: 1,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['clay', 'clay', 'loom'],
        bonuses: [{ kind: 'vp', points: 5 }],
        shortLabel: '5 SP',
        description: '5 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 3,
        cost: ['stone', 'stone', 'stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['stone', 'stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 5 }],
        shortLabel: '5 SP',
        description: '5 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 3,
        cost: ['clay', 'clay', 'clay'],
        bonuses: [{ kind: 'vp', points: 5 }],
        shortLabel: '5 SP',
        description: '5 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 4,
        cost: ['stone', 'stone', 'stone', 'stone', 'papyrus'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende (4. Abschnitt!).',
      },
    ],
  },
  {
    id: 'halikarnassos',
    name: 'Halikarnassos',
    startResource: 'loom',
    accentColor: '#8b5cf6',
    day: [
      {
        stageNumber: 1,
        cost: ['ore', 'ore'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['glass', 'papyrus'],
        bonuses: [{ kind: 'build_from_discard' }],
        shortLabel: 'Ablagestapel gratis',
        description: 'Am Ende des Zuges 1 beliebige Karte aus dem Ablagestapel kostenlos bauen.',
      },
      {
        stageNumber: 3,
        cost: ['stone', 'stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['ore', 'ore'],
        bonuses: [{ kind: 'vp', points: 2 }, { kind: 'build_from_discard' }],
        shortLabel: '2 SP · Ablagestapel',
        description: '2 Siegpunkte + 1 Karte aus dem Ablagestapel kostenlos bauen.',
      },
      {
        stageNumber: 2,
        cost: ['clay', 'clay', 'clay'],
        bonuses: [{ kind: 'vp', points: 1 }, { kind: 'build_from_discard' }],
        shortLabel: '1 SP · Ablagestapel',
        description: '1 Siegpunkt + 1 Karte aus dem Ablagestapel kostenlos bauen.',
      },
      {
        stageNumber: 3,
        cost: ['glass', 'papyrus', 'loom'],
        bonuses: [{ kind: 'build_from_discard' }],
        shortLabel: 'Ablagestapel gratis',
        description: '1 Karte aus dem Ablagestapel kostenlos bauen.',
      },
    ],
  },
  {
    id: 'olympia',
    name: 'Olympia',
    startResource: 'wood',
    accentColor: '#2563eb',
    day: [
      {
        stageNumber: 1,
        cost: ['stone', 'stone'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'olympia_free_first_each_color' }],
        shortLabel: '1. je Farbe gratis',
        description: 'Ab sofort darfst du die erste Karte jeder neuen Farbe kostenlos bauen.',
      },
      {
        stageNumber: 3,
        cost: ['clay', 'clay', 'clay'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['ore', 'ore'],
        bonuses: [{ kind: 'vp', points: 2 }, { kind: 'olympia_free_first_each_age' }],
        shortLabel: '2 SP · 1. Karte gratis',
        description: '2 Siegpunkte + die erste Karte in jedem Zeitalter kostenlos bauen.',
      },
      {
        stageNumber: 2,
        cost: ['clay', 'clay', 'clay'],
        bonuses: [{ kind: 'vp', points: 3 }, { kind: 'olympia_free_last_each_age' }],
        shortLabel: '3 SP · Letzte gratis',
        description: '3 Siegpunkte + die letzte (6.) Karte in jedem Zeitalter kostenlos bauen.',
      },
      {
        stageNumber: 3,
        cost: ['glass', 'papyrus', 'loom'],
        bonuses: [{ kind: 'vp', points: 5 }],
        shortLabel: '5 SP',
        description: '5 Siegpunkte bei Spielende.',
      },
    ],
  },
  {
    id: 'rhodos',
    name: 'Rhodos',
    startResource: 'ore',
    accentColor: '#dc2626',
    day: [
      {
        stageNumber: 1,
        cost: ['wood', 'wood'],
        bonuses: [{ kind: 'vp', points: 3 }],
        shortLabel: '3 SP',
        description: '3 Siegpunkte bei Spielende.',
      },
      {
        stageNumber: 2,
        cost: ['clay', 'clay', 'clay'],
        bonuses: [{ kind: 'military', shields: 2 }],
        shortLabel: '2 Schilde',
        description: 'Erhöht deine Militärstärke dauerhaft um 2.',
      },
      {
        stageNumber: 3,
        cost: ['ore', 'ore', 'ore', 'ore'],
        bonuses: [{ kind: 'vp', points: 7 }],
        shortLabel: '7 SP',
        description: '7 Siegpunkte bei Spielende.',
      },
    ],
    night: [
      {
        stageNumber: 1,
        cost: ['stone', 'stone', 'stone'],
        bonuses: [
          { kind: 'military', shields: 1 },
          { kind: 'vp', points: 3 },
          { kind: 'coins', amount: 3 },
        ],
        shortLabel: '1⚔ · 3 SP · +3🪙',
        description: '1 Militärschild, 3 Siegpunkte und sofort 3 Münzen.',
      },
      {
        stageNumber: 2,
        cost: ['ore', 'ore', 'ore', 'ore'],
        bonuses: [
          { kind: 'military', shields: 1 },
          { kind: 'vp', points: 4 },
          { kind: 'coins', amount: 4 },
        ],
        shortLabel: '1⚔ · 4 SP · +4🪙',
        description: '1 Militärschild, 4 Siegpunkte und sofort 4 Münzen.',
      },
    ],
  },
];

export const SW_WONDERS_FULL_MAP = new Map<WonderId, SwWonderFullDef>(
  SW_WONDERS_FULL.map((w) => [w.id, w])
);

export function getWonderStages(
  wonderId: WonderId,
  side: WonderSide
): SwWonderStageDef[] {
  const def = SW_WONDERS_FULL_MAP.get(wonderId);
  if (!def) return [];
  return side === 'night' ? def.night : def.day;
}

// =========================================================================
// ALL 148 OFFICIAL 2ND EDITION CARDS (AGES I, II & III + 10 GUILDS)
// Exact names, player-count distributions & chains verified against sev-de02-chain-list!
// =========================================================================
export const SW_CARDS_CATALOG: readonly SwCardDef[] = [
  // ======================== ZEITALTER I (49 KARTEN) ========================
  // Braune Rohstoffe (14)
  {
    id: 'holzplatz',
    name: 'Holzplatz',
    age: 1,
    color: 'brown',
    playerCounts: [3, 4],
    cost: {},
    effect: { kind: 'produce', resources: ['wood'] },
    effectLabel: 'Holz',
    description: 'Produziert 1× pro Zug Holz.',
  },
  {
    id: 'steinbruch',
    name: 'Steinbruch',
    age: 1,
    color: 'brown',
    playerCounts: [3, 5],
    cost: {},
    effect: { kind: 'produce', resources: ['stone'] },
    effectLabel: 'Stein',
    description: 'Produziert 1× pro Zug Stein.',
  },
  {
    id: 'ziegelei',
    name: 'Ziegelei',
    age: 1,
    color: 'brown',
    playerCounts: [3, 5],
    cost: {},
    effect: { kind: 'produce', resources: ['clay'] },
    effectLabel: 'Ziegel',
    description: 'Produziert 1× pro Zug Ziegel.',
  },
  {
    id: 'erzbergwerk',
    name: 'Erzbergwerk',
    age: 1,
    color: 'brown',
    playerCounts: [3, 4],
    cost: {},
    effect: { kind: 'produce', resources: ['ore'] },
    effectLabel: 'Erz',
    description: 'Produziert 1× pro Zug Erz.',
  },
  {
    id: 'baumschule',
    name: 'Baumschule',
    age: 1,
    color: 'brown',
    playerCounts: [6],
    cost: { coins: 1 },
    effect: { kind: 'produce_choice', options: ['wood', 'clay'] },
    effectLabel: 'Holz/Ziegel',
    description: 'Produziert 1× pro Zug Holz oder Ziegel.',
  },
  {
    id: 'abbaustollen',
    name: 'Abbaustollen',
    age: 1,
    color: 'brown',
    playerCounts: [4],
    cost: { coins: 1 },
    effect: { kind: 'produce_choice', options: ['stone', 'clay'] },
    effectLabel: 'Stein/Ziegel',
    description: 'Produziert 1× pro Zug Stein oder Ziegel.',
  },
  {
    id: 'tongrube',
    name: 'Tongrube',
    age: 1,
    color: 'brown',
    playerCounts: [3],
    cost: { coins: 1 },
    effect: { kind: 'produce_choice', options: ['clay', 'ore'] },
    effectLabel: 'Ziegel/Erz',
    description: 'Produziert 1× pro Zug Ziegel oder Erz.',
  },
  {
    id: 'forstwirtschaft',
    name: 'Forstwirtschaft',
    age: 1,
    color: 'brown',
    playerCounts: [3],
    cost: { coins: 1 },
    effect: { kind: 'produce_choice', options: ['stone', 'wood'] },
    effectLabel: 'Stein/Holz',
    description: 'Produziert 1× pro Zug Stein oder Holz.',
  },
  {
    id: 'waldhoehle',
    name: 'Waldhöhle',
    age: 1,
    color: 'brown',
    playerCounts: [5],
    cost: { coins: 1 },
    effect: { kind: 'produce_choice', options: ['wood', 'ore'] },
    effectLabel: 'Holz/Erz',
    description: 'Produziert 1× pro Zug Holz oder Erz.',
  },
  {
    id: 'mine',
    name: 'Mine',
    age: 1,
    color: 'brown',
    playerCounts: [6],
    cost: { coins: 1 },
    effect: { kind: 'produce_choice', options: ['ore', 'stone'] },
    effectLabel: 'Erz/Stein',
    description: 'Produziert 1× pro Zug Erz oder Stein.',
  },
  // Graue Manufakturen (6)
  {
    id: 'glashuette_1',
    name: 'Glashütte',
    age: 1,
    color: 'grey',
    playerCounts: [3, 6],
    cost: {},
    effect: { kind: 'produce', resources: ['glass'] },
    effectLabel: 'Glas',
    description: 'Produziert 1× pro Zug Glas.',
  },
  {
    id: 'presse_1',
    name: 'Presse',
    age: 1,
    color: 'grey',
    playerCounts: [3, 6],
    cost: {},
    effect: { kind: 'produce', resources: ['papyrus'] },
    effectLabel: 'Papyrus',
    description: 'Produziert 1× pro Zug Papyrus.',
  },
  {
    id: 'webstuhl_1',
    name: 'Webstuhl',
    age: 1,
    color: 'grey',
    playerCounts: [3, 6],
    cost: {},
    effect: { kind: 'produce', resources: ['loom'] },
    effectLabel: 'Stoff',
    description: 'Produziert 1× pro Zug Stoff.',
  },
  // Blaue Zivilbauten (8)
  {
    id: 'brunnen',
    name: 'Brunnen',
    age: 1,
    color: 'blue',
    playerCounts: [4, 7],
    cost: {},
    providesChains: ['c_statue'],
    effect: { kind: 'vp', points: 3 },
    effectLabel: '3 SP',
    description: '3 Siegpunkte. Ermöglicht kostenlosen Bau von: Statue.',
  },
  {
    id: 'baeder',
    name: 'Bäder',
    age: 1,
    color: 'blue',
    playerCounts: [3, 7],
    cost: { resources: ['stone'] },
    providesChains: ['c_aquaedukt'],
    effect: { kind: 'vp', points: 3 },
    effectLabel: '3 SP',
    description: '3 Siegpunkte. Ermöglicht kostenlosen Bau von: Aquädukt.',
  },
  {
    id: 'altar',
    name: 'Altar',
    age: 1,
    color: 'blue',
    playerCounts: [3, 5],
    cost: {},
    providesChains: ['c_pantheon'],
    effect: { kind: 'vp', points: 3 },
    effectLabel: '3 SP',
    description: '3 Siegpunkte. Ermöglicht kostenlosen Bau von: Pantheon (Zeitalter III).',
  },
  {
    id: 'theater',
    name: 'Theater',
    age: 1,
    color: 'blue',
    playerCounts: [3, 6],
    cost: {},
    providesChains: ['c_gaerten'],
    effect: { kind: 'vp', points: 3 },
    effectLabel: '3 SP',
    description: '3 Siegpunkte. Ermöglicht kostenlosen Bau von: Gärten (Zeitalter III).',
  },
  // Gelbe Handelsgebäude (9)
  {
    id: 'taverne',
    name: 'Taverne',
    age: 1,
    color: 'yellow',
    playerCounts: [4, 5, 7],
    cost: {},
    effect: { kind: 'coins', amount: 5 },
    effectLabel: '+5🪙',
    description: 'Sofort 5 Münzen aus dem Vorrat.',
  },
  {
    id: 'markt',
    name: 'Markt',
    age: 1,
    color: 'yellow',
    playerCounts: [3, 6],
    cost: {},
    providesChains: ['c_karawanserei'],
    effect: { kind: 'trade_manuf_both' },
    effectLabel: 'Grau 1🪙',
    description: 'Seltene Ressourcen (Glas, Stoff, Papyrus) von beiden Nachbarn für 1🪙 kaufen. Kette: Karawanserei.',
  },
  {
    id: 'handelsposten_west',
    name: 'Handelsposten West',
    age: 1,
    color: 'yellow',
    playerCounts: [3, 7],
    cost: {},
    providesChains: ['c_forum'],
    effect: { kind: 'trade_raw_left' },
    effectLabel: '← Braun 1🪙',
    description: 'Gewöhnliche Rohstoffe vom linken Nachbarn für 1🪙 statt 2🪙 kaufen. Kette: Forum.',
  },
  {
    id: 'handelsposten_ost',
    name: 'Handelsposten Ost',
    age: 1,
    color: 'yellow',
    playerCounts: [3, 7],
    cost: {},
    providesChains: ['c_forum'],
    effect: { kind: 'trade_raw_right' },
    effectLabel: 'Braun 1🪙 →',
    description: 'Gewöhnliche Rohstoffe vom rechten Nachbarn für 1🪙 statt 2🪙 kaufen. Kette: Forum.',
  },
  // Rote Militärgebäude (6)
  {
    id: 'palisade',
    name: 'Palisade',
    age: 1,
    color: 'red',
    playerCounts: [3, 7],
    cost: { resources: ['wood'] },
    effect: { kind: 'military', shields: 1 },
    effectLabel: '1 Schild',
    description: '+1 Militärstärke.',
  },
  {
    id: 'kaserne',
    name: 'Kaserne',
    age: 1,
    color: 'red',
    playerCounts: [3, 5],
    cost: { resources: ['ore'] },
    effect: { kind: 'military', shields: 1 },
    effectLabel: '1 Schild',
    description: '+1 Militärstärke.',
  },
  {
    id: 'wachturm',
    name: 'Wachturm',
    age: 1,
    color: 'red',
    playerCounts: [3, 4],
    cost: { resources: ['clay'] },
    effect: { kind: 'military', shields: 1 },
    effectLabel: '1 Schild',
    description: '+1 Militärstärke.',
  },
  // Grüne Wissenschaftsgebäude (6)
  {
    id: 'apotheke',
    name: 'Apotheke',
    age: 1,
    color: 'green',
    playerCounts: [3, 5],
    cost: { resources: ['loom'] },
    providesChains: ['c_staelle', 'c_krankenhaus'],
    effect: { kind: 'science', symbol: 'compass' },
    effectLabel: 'Kompass',
    description: 'Wissenschaftssymbol Kompass. Ketten: Ställe & Krankenhaus.',
  },
  {
    id: 'werkstatt',
    name: 'Werkstatt',
    age: 1,
    color: 'green',
    playerCounts: [3, 7],
    cost: { resources: ['glass'] },
    providesChains: ['c_schiessplatz', 'c_laboratorium'],
    effect: { kind: 'science', symbol: 'gear' },
    effectLabel: 'Zahnrad',
    description: 'Wissenschaftssymbol Zahnrad. Ketten: Schießplatz & Laboratorium.',
  },
  {
    id: 'skriptorium',
    name: 'Skriptorium',
    age: 1,
    color: 'green',
    playerCounts: [3, 4],
    cost: { resources: ['papyrus'] },
    providesChains: ['c_gericht', 'c_bibliothek'],
    effect: { kind: 'science', symbol: 'tablet' },
    effectLabel: 'Tafel',
    description: 'Wissenschaftssymbol Steintafel. Ketten: Gericht & Bibliothek.',
  },

  // ======================== ZEITALTER II (49 KARTEN) ========================
  // Braune Doppel-Rohstoffe (8)
  {
    id: 'saegewerk',
    name: 'Sägewerk',
    age: 2,
    color: 'brown',
    playerCounts: [3, 4],
    cost: { coins: 1 },
    effect: { kind: 'produce', resources: ['wood', 'wood'] },
    effectLabel: '2× Holz',
    description: 'Produziert 2× Holz pro Zug.',
  },
  {
    id: 'kalksteinbruch',
    name: 'Kalksteinbruch',
    age: 2,
    color: 'brown',
    playerCounts: [3, 4],
    cost: { coins: 1 },
    effect: { kind: 'produce', resources: ['stone', 'stone'] },
    effectLabel: '2× Stein',
    description: 'Produziert 2× Stein pro Zug.',
  },
  {
    id: 'ziegelbrennerei',
    name: 'Ziegelbrennerei',
    age: 2,
    color: 'brown',
    playerCounts: [3, 4],
    cost: { coins: 1 },
    effect: { kind: 'produce', resources: ['clay', 'clay'] },
    effectLabel: '2× Ziegel',
    description: 'Produziert 2× Ziegel pro Zug.',
  },
  {
    id: 'giesserei',
    name: 'Gießerei',
    age: 2,
    color: 'brown',
    playerCounts: [3, 4],
    cost: { coins: 1 },
    effect: { kind: 'produce', resources: ['ore', 'ore'] },
    effectLabel: '2× Erz',
    description: 'Produziert 2× Erz pro Zug.',
  },
  // Graue Manufakturen (6)
  {
    id: 'glashuette_2',
    name: 'Glashütte',
    age: 2,
    color: 'grey',
    playerCounts: [3, 5],
    cost: {},
    effect: { kind: 'produce', resources: ['glass'] },
    effectLabel: 'Glas',
    description: 'Produziert 1× pro Zug Glas.',
  },
  {
    id: 'presse_2',
    name: 'Presse',
    age: 2,
    color: 'grey',
    playerCounts: [3, 5],
    cost: {},
    effect: { kind: 'produce', resources: ['papyrus'] },
    effectLabel: 'Papyrus',
    description: 'Produziert 1× pro Zug Papyrus.',
  },
  {
    id: 'webstuhl_2',
    name: 'Webstuhl',
    age: 2,
    color: 'grey',
    playerCounts: [3, 5],
    cost: {},
    effect: { kind: 'produce', resources: ['loom'] },
    effectLabel: 'Stoff',
    description: 'Produziert 1× pro Zug Stoff.',
  },
  // Blaue Zivilbauten (8)
  {
    id: 'statue',
    name: 'Statue',
    age: 2,
    color: 'blue',
    playerCounts: [3, 7],
    cost: { resources: ['ore', 'ore', 'wood'] },
    freeFromChain: 'c_statue',
    chainSourceLabel: 'Brunnen',
    effect: { kind: 'vp', points: 4 },
    effectLabel: '4 SP',
    description: '4 Siegpunkte. Kostenlos mit Brunnen.',
  },
  {
    id: 'aquaedukt',
    name: 'Aquädukt',
    age: 2,
    color: 'blue',
    playerCounts: [3, 7],
    cost: { resources: ['stone', 'stone', 'stone'] },
    freeFromChain: 'c_aquaedukt',
    chainSourceLabel: 'Bäder',
    effect: { kind: 'vp', points: 5 },
    effectLabel: '5 SP',
    description: '5 Siegpunkte. Kostenlos mit Bäder.',
  },
  {
    id: 'tempel',
    name: 'Tempel',
    age: 2,
    color: 'blue',
    playerCounts: [3, 6],
    cost: { resources: ['wood', 'clay', 'glass'] },
    effect: { kind: 'vp', points: 4 },
    effectLabel: '4 SP',
    description: '4 Siegpunkte.',
  },
  {
    id: 'gericht',
    name: 'Gericht',
    age: 2,
    color: 'blue',
    playerCounts: [3, 5],
    cost: { resources: ['clay', 'clay', 'loom'] },
    freeFromChain: 'c_gericht',
    chainSourceLabel: 'Skriptorium',
    effect: { kind: 'vp', points: 4 },
    effectLabel: '4 SP',
    description: '4 Siegpunkte. Kostenlos mit Skriptorium.',
  },
  // Gelbe Handelsgebäude (10)
  {
    id: 'karawanserei',
    name: 'Karawanserei',
    age: 2,
    color: 'yellow',
    playerCounts: [3, 5, 6],
    cost: { resources: ['wood', 'wood'] },
    freeFromChain: 'c_karawanserei',
    chainSourceLabel: 'Markt',
    providesChains: ['c_leuchtturm'],
    effect: { kind: 'produce_choice', options: ['wood', 'stone', 'ore', 'clay'] },
    effectLabel: 'Rohstoff-Wahl',
    description: 'Produziert 1× pro Zug Holz, Stein, Erz oder Ziegel (nur eigene Stadt). Kette: Leuchtturm.',
  },
  {
    id: 'forum',
    name: 'Forum',
    age: 2,
    color: 'yellow',
    playerCounts: [3, 6, 7],
    cost: { resources: ['clay', 'clay'] },
    freeFromChain: 'c_forum',
    chainSourceLabel: 'Handelsposten',
    providesChains: ['c_hafen'],
    effect: { kind: 'produce_choice', options: ['glass', 'loom', 'papyrus'] },
    effectLabel: 'Manufaktur-Wahl',
    description: 'Produziert 1× pro Zug Glas, Stoff oder Papyrus (nur eigene Stadt). Kette: Hafen.',
  },
  {
    id: 'weinberg',
    name: 'Weinberg',
    age: 2,
    color: 'yellow',
    playerCounts: [3, 6],
    cost: {},
    effect: { kind: 'coins_per_color_all3', targetColor: 'brown', coinsPerCard: 1 },
    effectLabel: '1🪙/Braun (3)',
    description: 'Sofort 1🪙 für jede Braune Karte in deiner Stadt und beiden Nachbarstädten.',
  },
  {
    id: 'basar',
    name: 'Basar',
    age: 2,
    color: 'yellow',
    playerCounts: [4, 7],
    cost: {},
    effect: { kind: 'coins_per_color_all3', targetColor: 'grey', coinsPerCard: 2 },
    effectLabel: '2🪙/Grau (3)',
    description: 'Sofort 2🪙 für jede Graue Karte in deiner Stadt und beiden Nachbarstädten.',
  },
  // Rote Militärgebäude (9)
  {
    id: 'staelle',
    name: 'Ställe',
    age: 2,
    color: 'red',
    playerCounts: [3, 5],
    cost: { resources: ['ore', 'clay', 'wood'] },
    freeFromChain: 'c_staelle',
    chainSourceLabel: 'Apotheke',
    effect: { kind: 'military', shields: 2 },
    effectLabel: '2 Schilde',
    description: '+2 Militärstärke. Kostenlos mit Apotheke.',
  },
  {
    id: 'schiessplatz',
    name: 'Schießplatz',
    age: 2,
    color: 'red',
    playerCounts: [3, 6],
    cost: { resources: ['wood', 'wood', 'ore'] },
    freeFromChain: 'c_schiessplatz',
    chainSourceLabel: 'Werkstatt',
    effect: { kind: 'military', shields: 2 },
    effectLabel: '2 Schilde',
    description: '+2 Militärstärke. Kostenlos mit Werkstatt.',
  },
  {
    id: 'wall',
    name: 'Wall',
    age: 2,
    color: 'red',
    playerCounts: [3, 7],
    cost: { resources: ['stone', 'stone', 'stone'] },
    providesChains: ['c_festungsanlagen'],
    effect: { kind: 'military', shields: 2 },
    effectLabel: '2 Schilde',
    description: '+2 Militärstärke. Kette: Festungsanlagen.',
  },
  {
    id: 'uebungsplatz',
    name: 'Übungsplatz',
    age: 2,
    color: 'red',
    playerCounts: [4, 6, 7],
    cost: { resources: ['ore', 'ore', 'wood'] },
    providesChains: ['c_circus'],
    effect: { kind: 'military', shields: 2 },
    effectLabel: '2 Schilde',
    description: '+2 Militärstärke. Kette: Circus.',
  },
  // Grüne Wissenschaftsgebäude (8)
  {
    id: 'krankenhaus',
    name: 'Krankenhaus',
    age: 2,
    color: 'green',
    playerCounts: [3, 4],
    cost: { resources: ['ore', 'ore', 'glass'] },
    freeFromChain: 'c_krankenhaus',
    chainSourceLabel: 'Apotheke',
    providesChains: ['c_arena', 'c_loge'],
    effect: { kind: 'science', symbol: 'compass' },
    effectLabel: 'Kompass',
    description: 'Wissenschaftssymbol Kompass. Ketten: Arena & Loge.',
  },
  {
    id: 'laboratorium',
    name: 'Laboratorium',
    age: 2,
    color: 'green',
    playerCounts: [3, 5],
    cost: { resources: ['clay', 'clay', 'papyrus'] },
    freeFromChain: 'c_laboratorium',
    chainSourceLabel: 'Werkstatt',
    providesChains: ['c_belagerungsmaschinen', 'c_observatorium'],
    effect: { kind: 'science', symbol: 'gear' },
    effectLabel: 'Zahnrad',
    description: 'Wissenschaftssymbol Zahnrad. Ketten: Belagerungsmaschinen & Observatorium.',
  },
  {
    id: 'bibliothek',
    name: 'Bibliothek',
    age: 2,
    color: 'green',
    playerCounts: [3, 6],
    cost: { resources: ['stone', 'stone', 'loom'] },
    freeFromChain: 'c_bibliothek',
    chainSourceLabel: 'Skriptorium',
    providesChains: ['c_senat', 'c_universitaet'],
    effect: { kind: 'science', symbol: 'tablet' },
    effectLabel: 'Tafel',
    description: 'Wissenschaftssymbol Steintafel. Ketten: Senat & Universität.',
  },
  {
    id: 'schule',
    name: 'Schule',
    age: 2,
    color: 'green',
    playerCounts: [3, 7],
    cost: { resources: ['wood', 'papyrus'] },
    providesChains: ['c_akademie', 'c_studierzimmer'],
    effect: { kind: 'science', symbol: 'tablet' },
    effectLabel: 'Tafel',
    description: 'Wissenschaftssymbol Steintafel. Ketten: Akademie & Studierzimmer.',
  },

  // ======================== ZEITALTER III (40 + 10 GILDEN = 50) ========================
  // Blaue Zivilbauten (10)
  {
    id: 'pantheon',
    name: 'Pantheon',
    age: 3,
    color: 'blue',
    playerCounts: [3, 6],
    cost: { resources: ['clay', 'clay', 'ore', 'glass', 'papyrus', 'loom'] },
    freeFromChain: 'c_pantheon',
    chainSourceLabel: 'Altar',
    effect: { kind: 'vp', points: 7 },
    effectLabel: '7 SP',
    description: '7 Siegpunkte. Kostenlos mit Altar.',
  },
  {
    id: 'gaerten',
    name: 'Gärten',
    age: 3,
    color: 'blue',
    playerCounts: [3, 4],
    cost: { resources: ['clay', 'clay', 'wood'] },
    freeFromChain: 'c_gaerten',
    chainSourceLabel: 'Theater',
    effect: { kind: 'vp', points: 5 },
    effectLabel: '5 SP',
    description: '5 Siegpunkte. Kostenlos mit Theater.',
  },
  {
    id: 'rathaus',
    name: 'Rathaus',
    age: 3,
    color: 'blue',
    playerCounts: [3, 6],
    cost: { resources: ['stone', 'stone', 'ore', 'glass'] },
    effect: { kind: 'vp', points: 6 },
    effectLabel: '6 SP',
    description: '6 Siegpunkte.',
  },
  {
    id: 'palast',
    name: 'Palast',
    age: 3,
    color: 'blue',
    playerCounts: [3, 7],
    cost: { resources: ['stone', 'ore', 'wood', 'clay', 'glass', 'papyrus', 'loom'] },
    effect: { kind: 'vp', points: 8 },
    effectLabel: '8 SP',
    description: '8 Siegpunkte.',
  },
  {
    id: 'senat',
    name: 'Senat',
    age: 3,
    color: 'blue',
    playerCounts: [3, 5],
    cost: { resources: ['wood', 'wood', 'stone', 'ore'] },
    freeFromChain: 'c_senat',
    chainSourceLabel: 'Bibliothek',
    effect: { kind: 'vp', points: 6 },
    effectLabel: '6 SP',
    description: '6 Siegpunkte. Kostenlos mit Bibliothek.',
  },
  // Gelbe Handelsgebäude (10)
  {
    id: 'leuchtturm',
    name: 'Leuchtturm',
    age: 3,
    color: 'yellow',
    playerCounts: [3, 6],
    cost: { resources: ['stone', 'glass'] },
    freeFromChain: 'c_leuchtturm',
    chainSourceLabel: 'Karawanserei',
    effect: { kind: 'coins_and_vp_own_color', targetColor: 'yellow', coinsPerCard: 1, vpPerCard: 1 },
    effectLabel: '1🪙+1SP/Gelb',
    description: 'Sofort 1🪙 + bei Spielende 1 SP pro Gelber Karte in deiner Stadt (inkl. Leuchtturm).',
  },
  {
    id: 'hafen',
    name: 'Hafen',
    age: 3,
    color: 'yellow',
    playerCounts: [3, 4],
    cost: { resources: ['wood', 'ore', 'loom'] },
    freeFromChain: 'c_hafen',
    chainSourceLabel: 'Forum',
    effect: { kind: 'coins_and_vp_own_color', targetColor: 'brown', coinsPerCard: 1, vpPerCard: 1 },
    effectLabel: '1🪙+1SP/Braun',
    description: 'Sofort 1🪙 + bei Spielende 1 SP pro Brauner Karte in deiner Stadt.',
  },
  {
    id: 'handelskammer',
    name: 'Handelskammer',
    age: 3,
    color: 'yellow',
    playerCounts: [4, 6],
    cost: { resources: ['clay', 'clay', 'papyrus'] },
    effect: { kind: 'coins_and_vp_own_color', targetColor: 'grey', coinsPerCard: 2, vpPerCard: 2 },
    effectLabel: '2🪙+2SP/Grau',
    description: 'Sofort 2🪙 + bei Spielende 2 SP pro Grauer Karte in deiner Stadt.',
  },
  {
    id: 'gladiatorenschule',
    name: 'Gladiatorenschule',
    age: 3,
    color: 'yellow',
    playerCounts: [5, 7],
    cost: { resources: ['ore', 'ore', 'stone', 'loom'] },
    effect: { kind: 'coins_and_vp_own_color', targetColor: 'red', coinsPerCard: 1, vpPerCard: 1 },
    effectLabel: '1🪙+1SP/Rot',
    description: 'Sofort 1🪙 + bei Spielende 1 SP pro Roter Karte in deiner Stadt.',
  },
  {
    id: 'arena',
    name: 'Arena',
    age: 3,
    color: 'yellow',
    playerCounts: [3, 5],
    cost: { resources: ['stone', 'stone', 'ore'] },
    freeFromChain: 'c_arena',
    chainSourceLabel: 'Krankenhaus',
    effect: { kind: 'coins_and_vp_own_wonders', coinsPerStage: 3, vpPerStage: 1 },
    effectLabel: '3🪙+1SP/Wunder',
    description: 'Sofort 3🪙 + bei Spielende 1 SP pro vollendetem eigenen Weltwunder-Abschnitt.',
  },
  // Rote Militärgebäude (10)
  {
    id: 'militaerlager',
    name: 'Militärlager',
    age: 3,
    color: 'red',
    playerCounts: [4, 7],
    cost: { resources: ['clay', 'clay', 'clay', 'wood'] },
    effect: { kind: 'military', shields: 3 },
    effectLabel: '3 Schilde',
    description: '+3 Militärstärke.',
  },
  {
    id: 'festungsanlagen',
    name: 'Festungsanlagen',
    age: 3,
    color: 'red',
    playerCounts: [3, 7],
    cost: { resources: ['ore', 'ore', 'ore', 'stone'] },
    freeFromChain: 'c_festungsanlagen',
    chainSourceLabel: 'Wall',
    effect: { kind: 'military', shields: 3 },
    effectLabel: '3 Schilde',
    description: '+3 Militärstärke. Kostenlos mit Wall.',
  },
  {
    id: 'circus',
    name: 'Circus',
    age: 3,
    color: 'red',
    playerCounts: [4, 6],
    cost: { resources: ['stone', 'stone', 'stone', 'ore'] },
    freeFromChain: 'c_circus',
    chainSourceLabel: 'Übungsplatz',
    effect: { kind: 'military', shields: 3 },
    effectLabel: '3 Schilde',
    description: '+3 Militärstärke. Kostenlos mit Übungsplatz.',
  },
  {
    id: 'arsenal',
    name: 'Arsenal',
    age: 3,
    color: 'red',
    playerCounts: [3, 5],
    cost: { resources: ['wood', 'wood', 'ore', 'loom'] },
    effect: { kind: 'military', shields: 3 },
    effectLabel: '3 Schilde',
    description: '+3 Militärstärke.',
  },
  {
    id: 'belagerungsmaschinen',
    name: 'Belagerungsmaschinen',
    age: 3,
    color: 'red',
    playerCounts: [3, 5],
    cost: { resources: ['clay', 'clay', 'clay', 'wood'] },
    freeFromChain: 'c_belagerungsmaschinen',
    chainSourceLabel: 'Laboratorium',
    effect: { kind: 'military', shields: 3 },
    effectLabel: '3 Schilde',
    description: '+3 Militärstärke. Kostenlos mit Laboratorium.',
  },
  // Grüne Wissenschaftsgebäude (10)
  {
    id: 'loge',
    name: 'Loge',
    age: 3,
    color: 'green',
    playerCounts: [3, 6],
    cost: { resources: ['clay', 'clay', 'papyrus', 'loom'] },
    freeFromChain: 'c_loge',
    chainSourceLabel: 'Krankenhaus',
    effect: { kind: 'science', symbol: 'compass' },
    effectLabel: 'Kompass',
    description: 'Wissenschaftssymbol Kompass. Kostenlos mit Krankenhaus.',
  },
  {
    id: 'akademie',
    name: 'Akademie',
    age: 3,
    color: 'green',
    playerCounts: [3, 7],
    cost: { resources: ['stone', 'stone', 'stone', 'glass'] },
    freeFromChain: 'c_akademie',
    chainSourceLabel: 'Schule',
    effect: { kind: 'science', symbol: 'compass' },
    effectLabel: 'Kompass',
    description: 'Wissenschaftssymbol Kompass. Kostenlos mit Schule.',
  },
  {
    id: 'observatorium',
    name: 'Observatorium',
    age: 3,
    color: 'green',
    playerCounts: [3, 7],
    cost: { resources: ['ore', 'ore', 'glass', 'loom'] },
    freeFromChain: 'c_observatorium',
    chainSourceLabel: 'Laboratorium',
    effect: { kind: 'science', symbol: 'gear' },
    effectLabel: 'Zahnrad',
    description: 'Wissenschaftssymbol Zahnrad. Kostenlos mit Laboratorium.',
  },
  {
    id: 'studierzimmer',
    name: 'Studierzimmer',
    age: 3,
    color: 'green',
    playerCounts: [3, 5],
    cost: { resources: ['wood', 'papyrus', 'loom'] },
    freeFromChain: 'c_studierzimmer',
    chainSourceLabel: 'Schule',
    effect: { kind: 'science', symbol: 'gear' },
    effectLabel: 'Zahnrad',
    description: 'Wissenschaftssymbol Zahnrad. Kostenlos mit Schule.',
  },
  {
    id: 'universitaet',
    name: 'Universität',
    age: 3,
    color: 'green',
    playerCounts: [3, 4],
    cost: { resources: ['wood', 'wood', 'papyrus', 'glass'] },
    freeFromChain: 'c_universitaet',
    chainSourceLabel: 'Bibliothek',
    effect: { kind: 'science', symbol: 'tablet' },
    effectLabel: 'Tafel',
    description: 'Wissenschaftssymbol Steintafel. Kostenlos mit Bibliothek.',
  },
  // Violette Gilden (10 — davon werden N+2 zufällig für Zeitalter III gezogen!)
  {
    id: 'gilde_arbeiter',
    name: 'Gilde der Arbeiter',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['ore', 'ore', 'clay', 'stone', 'wood'] },
    effect: { kind: 'guild_neighbors_color', targetColor: 'brown', vpPerCard: 1 },
    effectLabel: '1 SP/Braun (N)',
    description: '1 SP pro Brauner Karte in beiden Nachbarstädten.',
  },
  {
    id: 'gilde_handwerker',
    name: 'Gilde der Handwerker',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['ore', 'ore', 'stone', 'stone'] },
    effect: { kind: 'guild_neighbors_color', targetColor: 'grey', vpPerCard: 2 },
    effectLabel: '2 SP/Grau (N)',
    description: '2 SP pro Grauer Karte in beiden Nachbarstädten.',
  },
  {
    id: 'gilde_magistraten',
    name: 'Gilde der Magistraten',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['wood', 'wood', 'wood', 'stone', 'loom'] },
    effect: { kind: 'guild_neighbors_color', targetColor: 'blue', vpPerCard: 1 },
    effectLabel: '1 SP/Blau (N)',
    description: '1 SP pro Blauer Karte in beiden Nachbarstädten.',
  },
  {
    id: 'gilde_haendler',
    name: 'Gilde der Händler',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['glass', 'loom', 'papyrus'] },
    effect: { kind: 'guild_neighbors_color', targetColor: 'yellow', vpPerCard: 1 },
    effectLabel: '1 SP/Gelb (N)',
    description: '1 SP pro Gelber Karte in beiden Nachbarstädten.',
  },
  {
    id: 'gilde_spione',
    name: 'Gilde der Spione',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['clay', 'clay', 'clay', 'glass'] },
    effect: { kind: 'guild_neighbors_color', targetColor: 'red', vpPerCard: 1 },
    effectLabel: '1 SP/Rot (N)',
    description: '1 SP pro Roter Karte in beiden Nachbarstädten.',
  },
  {
    id: 'gilde_philosophen',
    name: 'Gilde der Philosophen',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['clay', 'clay', 'clay', 'papyrus', 'loom'] },
    effect: { kind: 'guild_neighbors_color', targetColor: 'green', vpPerCard: 1 },
    effectLabel: '1 SP/Grün (N)',
    description: '1 SP pro Grüner Karte in beiden Nachbarstädten.',
  },
  {
    id: 'gilde_baumeister',
    name: 'Gilde der Baumeister',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['stone', 'stone', 'clay', 'clay', 'glass'] },
    effect: { kind: 'guild_builders' },
    effectLabel: '1 SP/Wunder (3)',
    description: '1 SP pro vollendetem Weltwunder-Abschnitt in deiner Stadt & beiden Nachbarstädten.',
  },
  {
    id: 'gilde_dekorateure',
    name: 'Gilde der Dekorateure',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['ore', 'ore', 'stone', 'loom'] },
    effect: { kind: 'guild_decorators' },
    effectLabel: '7 SP (Wunder)',
    description: '7 SP, falls du alle Bauabschnitte deines Weltwunders vollendet hast.',
  },
  {
    id: 'gilde_wissenschaftler',
    name: 'Gilde der Wissenschaftler',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['wood', 'wood', 'ore', 'ore', 'papyrus'] },
    effect: { kind: 'guild_scientists' },
    effectLabel: 'Wiss.-Joker',
    description: 'Zählt bei Spielende als beliebiges Wissenschaftssymbol (Kompass, Tafel oder Zahnrad).',
  },
  {
    id: 'gilde_reeder',
    name: 'Gilde der Reeder',
    age: 3,
    color: 'purple',
    playerCounts: [3],
    cost: { resources: ['wood', 'wood', 'wood', 'glass', 'papyrus'] },
    effect: { kind: 'guild_shipowners' },
    effectLabel: '1 SP/Br+Gr+Vi',
    description: '1 SP pro Brauner, Grauer und Violetter Karte in deiner eigenen Stadt (inkl. dieser).',
  },
];

export const SW_CARD_MAP = new Map<string, SwCardDef>(
  SW_CARDS_CATALOG.map((c) => [c.id, c])
);

export function getSwCardDef(defId: string): SwCardDef | undefined {
  return SW_CARD_MAP.get(defId);
}

/**
 * Converts a 7 Wonders card definition into the shared PlayingCardSpec for <PlayingCard />!
 */
export function swCardToPlayingSpec(
  defId: string,
  instanceId: string
): SevenWondersCardSpec {
  const def = SW_CARD_MAP.get(defId);
  if (!def) {
    return {
      deck: 'seven-wonders',
      id: instanceId,
      age: 1,
      color: 'blue',
      name: defId,
      effectLabel: '?',
    };
  }
  return {
    deck: 'seven-wonders',
    id: instanceId,
    age: def.age,
    color: def.color,
    name: def.name,
    effectLabel: def.effectLabel,
    costLabels: formatCostLabels(def.cost),
    ...(def.chainSourceLabel ? { chainLabel: def.chainSourceLabel } : {}),
  };
}
