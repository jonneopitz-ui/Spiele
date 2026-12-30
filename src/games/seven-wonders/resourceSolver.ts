import {
  SW_MANUF_RESOURCES,
  SW_RAW_RESOURCES,
  SW_WONDERS_FULL_MAP,
  getSwCardDef,
  getWonderStages,
  type SwCardCost,
} from './catalog';
import type {
  SwCityState,
  SwPaymentSplit,
  SwResource,
} from './types';

export interface CityResourceSummary {
  /** Fixed own resources produced every turn (count per resource) */
  ownFixed: Record<SwResource, number>;
  /** Choice producers (brown split cards, Karawanserei, Forum, Alexandria stages) */
  ownChoices: SwResource[][];
  /** Tradeable fixed resources (ONLY start resource + brown + grey!) */
  tradeFixed: Record<SwResource, number>;
  /** Tradeable choice resources (ONLY brown split cards — NOT yellow or Wonder!) */
  tradeChoices: SwResource[][];
  /** Trade discount flags */
  rawLeftDiscount: boolean;
  rawRightDiscount: boolean;
  manufBothDiscount: boolean;
  /** Military shields */
  shields: number;
  /** Owned free-build chain IDs */
  chains: Set<string>;
  /** Owned building names (lowercase) for duplicate-name check */
  builtNames: Set<string>;
}

function emptyResMap(): Record<SwResource, number> {
  return {
    wood: 0,
    stone: 0,
    ore: 0,
    clay: 0,
    glass: 0,
    loom: 0,
    papyrus: 0,
  };
}

export function isRawResource(r: SwResource): boolean {
  return SW_RAW_RESOURCES.includes(r);
}

export function isManufResource(r: SwResource): boolean {
  return SW_MANUF_RESOURCES.includes(r);
}

/**
 * Extracts a city's full resource, tradeability, discount, military & chain profile.
 * Strictly follows 7 Wonders 2nd Ed. page 7:
 * - Own production includes: Wonder start resource + brown + grey + yellow (Karawanserei/Forum) + Wonder stages (Alexandria).
 * - Neighbor-buyable production includes ONLY: Wonder start resource + brown + grey!
 */
export function summarizeCityResources(city: SwCityState): CityResourceSummary {
  const ownFixed = emptyResMap();
  const tradeFixed = emptyResMap();
  const ownChoices: SwResource[][] = [];
  const tradeChoices: SwResource[][] = [];
  let rawLeftDiscount = false;
  let rawRightDiscount = false;
  let manufBothDiscount = false;
  let shields = 0;
  const chains = new Set<string>();
  const builtNames = new Set<string>();

  // 1. Wonder Start Resource (both own AND tradeable by neighbors!)
  const wDef = SW_WONDERS_FULL_MAP.get(city.wonderId);
  if (wDef) {
    ownFixed[wDef.startResource] += 1;
    tradeFixed[wDef.startResource] += 1;
  }

  // 2. Built Wonder Stages (own ONLY — NEVER tradeable by neighbors!)
  const stages = getWonderStages(city.wonderId, city.wonderSide);
  for (let i = 0; i < Math.min(city.wonderStagesBuilt, stages.length); i++) {
    for (const bonus of stages[i].bonuses) {
      if (bonus.kind === 'produce_choice') {
        ownChoices.push([...bonus.options]);
      } else if (bonus.kind === 'military') {
        shields += bonus.shields;
      }
    }
  }

  // 3. Built Cards
  for (const defId of city.builtCardDefIds) {
    const def = getSwCardDef(defId);
    if (!def) continue;
    builtNames.add(def.name.toLowerCase());
    if (def.providesChains) {
      for (const ch of def.providesChains) chains.add(ch);
    }

    const eff = def.effect;
    const isTradeableCard = def.color === 'brown' || def.color === 'grey';

    if (eff.kind === 'produce') {
      for (const r of eff.resources) {
        ownFixed[r] += 1;
        if (isTradeableCard) tradeFixed[r] += 1;
      }
    } else if (eff.kind === 'produce_choice') {
      ownChoices.push([...eff.options]);
      if (isTradeableCard) tradeChoices.push([...eff.options]);
    } else if (eff.kind === 'trade_raw_left') {
      rawLeftDiscount = true;
    } else if (eff.kind === 'trade_raw_right') {
      rawRightDiscount = true;
    } else if (eff.kind === 'trade_manuf_both') {
      manufBothDiscount = true;
    } else if (eff.kind === 'military') {
      shields += eff.shields;
    }
  }

  return {
    ownFixed,
    ownChoices,
    tradeFixed,
    tradeChoices,
    rawLeftDiscount,
    rawRightDiscount,
    manufBothDiscount,
    shields,
    chains,
    builtNames,
  };
}

interface ProducerUnit {
  options: SwResource[];
  source: 'own' | 'left' | 'right';
  cost: number;
}

/**
 * Computes ALL optimal (and affordable) payment splits for a required `cost`
 * given `city`, `leftNeighbor`, and `rightNeighbor`.
 *
 * Returns an empty array if the player cannot afford the cost.
 * Returns 1+ distinct `(leftCoins, rightCoins)` options sorted by lowest `totalCoins` first!
 */
export function solveResourcePayments(params: {
  city: SwCityState;
  leftNeighbor: SwCityState;
  rightNeighbor: SwCityState;
  cost: SwCardCost;
  /** True if building is free via Chain symbol */
  freeByChain?: boolean;
  /** True if building is free via Olympia Wonder power */
  freeByOlympia?: boolean;
}): SwPaymentSplit[] {
  const { city, leftNeighbor, rightNeighbor, cost, freeByChain, freeByOlympia } =
    params;

  if (freeByChain) {
    return [
      {
        bankCoins: 0,
        leftCoins: 0,
        rightCoins: 0,
        totalCoins: 0,
        viaChain: true,
      },
    ];
  }

  if (freeByOlympia) {
    return [
      {
        bankCoins: 0,
        leftCoins: 0,
        rightCoins: 0,
        totalCoins: 0,
        viaOlympia: true,
      },
    ];
  }

  const bankCoins = cost.coins ?? 0;
  if (bankCoins > city.coins) return [];

  const reqList = cost.resources ?? [];
  if (reqList.length === 0) {
    return [
      {
        bankCoins,
        leftCoins: 0,
        rightCoins: 0,
        totalCoins: bankCoins,
      },
    ];
  }

  const mySum = summarizeCityResources(city);
  const leftSum = summarizeCityResources(leftNeighbor);
  const rightSum = summarizeCityResources(rightNeighbor);

  // Step 1: Consume own fixed resources first (always strictly optimal & free!)
  const remaining: SwResource[] = [];
  const fixedAvail = { ...mySum.ownFixed };
  for (const r of reqList) {
    if (fixedAvail[r] > 0) {
      fixedAvail[r] -= 1;
    } else {
      remaining.push(r);
    }
  }

  if (remaining.length === 0) {
    return [
      {
        bankCoins,
        leftCoins: 0,
        rightCoins: 0,
        totalCoins: bankCoins,
      },
    ];
  }

  const maxTradeBudget = city.coins - bankCoins;
  const neededSet = new Set<SwResource>(remaining);

  // Helper: unit trade cost from left or right neighbor for a specific resource
  const unitPrice = (side: 'left' | 'right', res: SwResource): number => {
    if (isManufResource(res)) {
      return mySum.manufBothDiscount ? 1 : 2;
    }
    if (side === 'left') return mySum.rawLeftDiscount ? 1 : 2;
    return mySum.rawRightDiscount ? 1 : 2;
  };

  // Build candidate producer units (only those that can supply at least one needed resource!)
  const units: ProducerUnit[] = [];

  for (const opts of mySum.ownChoices) {
    const filtered = opts.filter((r) => neededSet.has(r));
    if (filtered.length > 0) {
      units.push({ options: filtered, source: 'own', cost: 0 });
    }
  }

  const addNeighborUnits = (
    side: 'left' | 'right',
    nSum: CityResourceSummary
  ) => {
    for (const r of Array.from(neededSet)) {
      const cnt = nSum.tradeFixed[r];
      const p = unitPrice(side, r);
      for (let i = 0; i < cnt; i++) {
        units.push({ options: [r], source: side, cost: p });
      }
    }
    for (const opts of nSum.tradeChoices) {
      const filtered = opts.filter((r) => neededSet.has(r));
      if (filtered.length > 0) {
        // Note: all tradeChoices are brown (raw), so price is uniform per side!
        units.push({
          options: filtered,
          source: side,
          cost: unitPrice(side, filtered[0]),
        });
      }
    }
  };

  addNeighborUnits('left', leftSum);
  addNeighborUnits('right', rightSum);

  // Backtrack over remaining required resources (at most 7 in Palast — super fast!)
  const used = new Array<boolean>(units.length).fill(false);
  const bestBySplit = new Map<string, SwPaymentSplit>();
  let minTradeFound = maxTradeBudget + 1;

  // First pass finds minimum possible trade coins; we collect all valid splits within minTradeFound!
  const search = (reqIdx: number, leftC: number, rightC: number) => {
    const curTrade = leftC + rightC;
    if (curTrade > maxTradeBudget || curTrade > minTradeFound) return;

    if (reqIdx >= remaining.length) {
      if (curTrade < minTradeFound) {
        minTradeFound = curTrade;
        bestBySplit.clear();
      }
      const key = `${leftC}:${rightC}`;
      if (!bestBySplit.has(key)) {
        bestBySplit.set(key, {
          bankCoins,
          leftCoins: leftC,
          rightCoins: rightC,
          totalCoins: bankCoins + curTrade,
        });
      }
      return;
    }

    const req = remaining[reqIdx];

    // Prefer own (cost 0) before neighbor trades; deduplicate identical unit signatures at same depth
    const triedSig = new Set<string>();
    for (let i = 0; i < units.length; i++) {
      if (used[i]) continue;
      const u = units[i];
      if (!u.options.includes(req)) continue;

      const sig = `${u.source}:${u.cost}:${u.options.join(',')}`;
      if (triedSig.has(sig)) continue;
      triedSig.add(sig);

      const nextLeft = u.source === 'left' ? leftC + u.cost : leftC;
      const nextRight = u.source === 'right' ? rightC + u.cost : rightC;
      if (nextLeft + nextRight > maxTradeBudget) continue;

      used[i] = true;
      search(reqIdx + 1, nextLeft, nextRight);
      used[i] = false;
    }
  };

  // Sort units: own first, then cheaper neighbor trades first
  units.sort((a, b) => a.cost - b.cost);
  search(0, 0, 0);

  return Array.from(bestBySplit.values()).sort(
    (a, b) => a.totalCoins - b.totalCoins || a.leftCoins - b.leftCoins
  );
}

/**
 * Checks whether a city has an available Olympia free-build power for `cardColor` on `turnInAge`.
 */
export function canUseOlympiaFreeBuild(
  city: SwCityState,
  cardColor: string,
  turnInAge: number
): boolean {
  const stages = getWonderStages(city.wonderId, city.wonderSide);
  for (let i = 0; i < Math.min(city.wonderStagesBuilt, stages.length); i++) {
    for (const bonus of stages[i].bonuses) {
      if (
        bonus.kind === 'olympia_free_first_each_color' &&
        !city.olympiaDayUsedColors.includes(cardColor as never)
      ) {
        return true;
      }
      if (
        bonus.kind === 'olympia_free_first_each_age' &&
        turnInAge === 1 &&
        !city.olympiaNightUsedFirstInAge
      ) {
        return true;
      }
      if (
        bonus.kind === 'olympia_free_last_each_age' &&
        turnInAge === 6 &&
        !city.olympiaNightUsedLastInAge
      ) {
        return true;
      }
    }
  }
  return false;
}

export interface CardBuildCheck {
  canBuild: boolean;
  reason?: string;
  viaChain: boolean;
  canUseOlympia: boolean;
  payments: SwPaymentSplit[];
}

/**
 * Full legality & payment check for building a specific Age card in `city`.
 */
export function checkCardBuildability(params: {
  city: SwCityState;
  leftNeighbor: SwCityState;
  rightNeighbor: SwCityState;
  cardDefId: string;
  turnInAge: number;
}): CardBuildCheck {
  const { city, leftNeighbor, rightNeighbor, cardDefId, turnInAge } = params;
  const def = getSwCardDef(cardDefId);
  if (!def) {
    return {
      canBuild: false,
      reason: 'Unbekannte Karte',
      viaChain: false,
      canUseOlympia: false,
      payments: [],
    };
  }

  const mySum = summarizeCityResources(city);
  if (mySum.builtNames.has(def.name.toLowerCase())) {
    return {
      canBuild: false,
      reason: 'Gebäude bereits in deiner Stadt',
      viaChain: false,
      canUseOlympia: false,
      payments: [],
    };
  }

  const viaChain = Boolean(def.freeFromChain && mySum.chains.has(def.freeFromChain));
  if (viaChain) {
    return {
      canBuild: true,
      viaChain: true,
      canUseOlympia: false,
      payments: [
        {
          bankCoins: 0,
          leftCoins: 0,
          rightCoins: 0,
          totalCoins: 0,
          viaChain: true,
        },
      ],
    };
  }

  const olympiaAvailable = canUseOlympiaFreeBuild(city, def.color, turnInAge);
  const normalPayments = solveResourcePayments({
    city,
    leftNeighbor,
    rightNeighbor,
    cost: def.cost,
  });

  if (normalPayments.length > 0) {
    return {
      canBuild: true,
      viaChain: false,
      canUseOlympia: olympiaAvailable && normalPayments[0].totalCoins > 0,
      payments: normalPayments,
    };
  }

  if (olympiaAvailable) {
    return {
      canBuild: true,
      viaChain: false,
      canUseOlympia: true,
      payments: [
        {
          bankCoins: 0,
          leftCoins: 0,
          rightCoins: 0,
          totalCoins: 0,
          viaOlympia: true,
        },
      ],
    };
  }

  return {
    canBuild: false,
    reason: 'Ressourcen oder Münzen fehlen',
    viaChain: false,
    canUseOlympia: false,
    payments: [],
  };
}

export interface WonderBuildCheck {
  canBuild: boolean;
  nextStageNumber: number | null;
  reason?: string;
  payments: SwPaymentSplit[];
}

/**
 * Full legality & payment check for constructing the next Wonder stage in `city`.
 */
export function checkWonderStageBuildability(params: {
  city: SwCityState;
  leftNeighbor: SwCityState;
  rightNeighbor: SwCityState;
}): WonderBuildCheck {
  const { city, leftNeighbor, rightNeighbor } = params;
  const stages = getWonderStages(city.wonderId, city.wonderSide);
  if (city.wonderStagesBuilt >= stages.length) {
    return {
      canBuild: false,
      nextStageNumber: null,
      reason: 'Weltwunder vollständig ausgebaut',
      payments: [],
    };
  }

  const nextStage = stages[city.wonderStagesBuilt];
  const payments = solveResourcePayments({
    city,
    leftNeighbor,
    rightNeighbor,
    cost: { resources: nextStage.cost },
  });

  if (payments.length === 0) {
    return {
      canBuild: false,
      nextStageNumber: nextStage.stageNumber,
      reason: 'Ressourcen oder Münzen für Abschnitt fehlen',
      payments: [],
    };
  }

  return {
    canBuild: true,
    nextStageNumber: nextStage.stageNumber,
    payments,
  };
}
