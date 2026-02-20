import {
  CargoItem,
  CommodityDef,
  CommodityId,
  GameState,
  Market,
  MarketListing,
  RNG,
  SectorNode,
  SectorType,
  ShipModule,
  ShipModuleSlot,
} from '@shared/types';
import { createRNG } from './rng';
import { getModuleForSlot } from './ship';

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const COMMODITY_DEFS: CommodityDef[] = [
  {
    id: CommodityId.Food,
    name: 'Food',
    description: 'Nutrient packets and synthetic produce.',
    basePrice: 42,
    volatility: 0.2,
    rarity: 0.85,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Fuel,
    name: 'Fuel',
    description: 'Refined reactor fuel.',
    basePrice: 10,
    volatility: 0.1,
    rarity: 0.95,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Ore,
    name: 'Ore',
    description: 'Raw extraction ore.',
    basePrice: 78,
    volatility: 0.3,
    rarity: 0.68,
    illegal: false,
    weight: 2,
  },
  {
    id: CommodityId.Electronics,
    name: 'Electronics',
    description: 'Navigation and microelectronics.',
    basePrice: 148,
    volatility: 0.35,
    rarity: 0.42,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Weapons,
    name: 'Weapons',
    description: 'Weapon parts and munitions.',
    basePrice: 250,
    volatility: 0.45,
    rarity: 0.24,
    illegal: false,
    weight: 2,
  },
  {
    id: CommodityId.Medicine,
    name: 'Medicine',
    description: 'Medical reagents and emergency kits.',
    basePrice: 110,
    volatility: 0.2,
    rarity: 0.3,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Luxuries,
    name: 'Luxuries',
    description: 'Comfort goods for wealthy sectors.',
    basePrice: 330,
    volatility: 0.55,
    rarity: 0.12,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Contraband,
    name: 'Contraband',
    description: 'Restricted black-market goods.',
    basePrice: 520,
    volatility: 0.6,
    rarity: 0.05,
    illegal: true,
    weight: 1,
  },
  {
    id: CommodityId.Artifacts,
    name: 'Artifacts',
    description: 'Recovered relics from old systems.',
    basePrice: 410,
    volatility: 0.35,
    rarity: 0.08,
    illegal: false,
    weight: 3,
  },
  {
    id: CommodityId.VoidCrystals,
    name: 'Void Crystals',
    description: 'Instable dark-matter fragments.',
    basePrice: 680,
    volatility: 0.6,
    rarity: 0.05,
    illegal: false,
    weight: 2,
  },
];

const COMMODITY_BY_ID = new Map<CommodityId, CommodityDef>(
  COMMODITY_DEFS.map((commodity) => [commodity.id, commodity]),
);

const listingRangeForSector = (type: SectorType): [number, number] => {
  if (type === SectorType.Trading) {
    return [5, 8];
  }
  if (type === SectorType.Station) {
    return [4, 6];
  }
  return [2, 3];
};

const typePriceFactor = (type: SectorType): number => {
  switch (type) {
    case SectorType.Trading:
      return 0.95;
    case SectorType.Station:
      return 0.9;
    case SectorType.Pirate:
      return 1.45;
    default:
      return 1.15;
  }
};

const pickByRarity = (commodities: CommodityDef[], rng: RNG): CommodityDef[] => {
  const pool = [...commodities];
  const selected: CommodityDef[] = [];
  while (pool.length > 0) {
    const total = pool.reduce((sum, entry) => sum + entry.rarity, 0);
    let roll = rng.next() * total;
    let index = 0;
    for (let i = 0; i < pool.length; i += 1) {
      roll -= pool[i].rarity;
      if (roll <= 0) {
        index = i;
        break;
      }
    }
    selected.push(pool[index]);
    pool.splice(index, 1);
  }
  return selected;
};

function sectorSeedHash(node: SectorNode, seed: number): number {
  return seed + node.id.length * 17 + Math.floor(node.dangerLevel * 13);
}

export function getCommodityDef(id: CommodityId): CommodityDef {
  return COMMODITY_BY_ID.get(id) ?? COMMODITY_DEFS[0];
}

export function generateMarket(
  sectorNode: SectorNode,
  seed: number,
  reputation: number,
): Market {
  const rng = createRNG(sectorSeedHash(sectorNode, seed));
  const [minListings, maxListings] = listingRangeForSector(sectorNode.type);
  const listingCount = rng.nextInt(minListings, maxListings);
  const allowContraband = sectorNode.type === SectorType.Pirate || reputation < -20;

  const candidates = COMMODITY_DEFS.filter(
    (commodity) => !commodity.illegal || allowContraband,
  );
  const pool = pickByRarity(candidates, rng).slice(0, listingCount);

  const repModifier = clamp(1 - reputation * 0.005, 0.65, 1.35);
  const dangerModifier = 1 + sectorNode.dangerLevel / 14;
  const sectorModifier = typePriceFactor(sectorNode.type) * sectorNode.tradeModifier;

  const listings: MarketListing[] = pool.map((commodity) => {
    const base = commodity.basePrice * repModifier * dangerModifier * sectorModifier;
    const noise = 1 + rng.nextFloat(-commodity.volatility / 2, commodity.volatility / 2);
    const buyPrice = clamp(Math.round(base * noise), 1, 999999);
    const demand = clamp(rng.nextFloat(0.6, 1.5), 0.5, 1.6);
    const sellPrice = clamp(Math.round(buyPrice * (0.5 + demand * 0.4)), 1, 999999);

    return {
      commodityId: commodity.id,
      buyPrice,
      sellPrice,
      stock: rng.nextInt(2, 12),
      demand,
    };
  });

  return {
    sectorId: sectorNode.id,
    listings,
    refreshesIn: 5,
  };
}

export function getBuyPrice(listing: MarketListing): number {
  return clamp(Math.round(listing.buyPrice), 1, Number.MAX_SAFE_INTEGER);
}

export function getSellPrice(listing: MarketListing): number {
  return clamp(Math.round(listing.sellPrice), 1, Number.MAX_SAFE_INTEGER);
}

export function getCargoWeight(cargo: CargoItem[]): number {
  return cargo.reduce((total, item) => {
    const commodity = getCommodityDef(item.commodityId);
    return total + commodity.weight * item.quantity;
  }, 0);
}

export function calculateProfit(
  buyPrice: number,
  sellPrice: number,
  quantity: number,
): number {
  return (sellPrice - buyPrice) * quantity;
}

export function buyCommodity(
  state: GameState,
  commodityId: CommodityId,
  quantity: number,
): GameState {
  if (quantity <= 0 || !state.currentMarket) {
    return state;
  }

  const listingIndex = state.currentMarket.listings.findIndex(
    (listing) => listing.commodityId === commodityId,
  );
  if (listingIndex === -1) {
    return state;
  }

  const listing = state.currentMarket.listings[listingIndex];
  if (listing.stock < quantity) {
    return state;
  }

  const commodity = getCommodityDef(commodityId);
  const price = getBuyPrice(listing);
  const totalCost = price * quantity;
  if (state.player.credits < totalCost) {
    return state;
  }

  const nextWeight = getCargoWeight(state.player.cargo) + commodity.weight * quantity;
  if (nextWeight > state.player.ship.cargoCapacity) {
    return state;
  }

  const cargo = [...state.player.cargo];
  const existingIndex = cargo.findIndex((item) => item.commodityId === commodityId);
  if (existingIndex >= 0) {
    const existing = cargo[existingIndex];
    const nextQty = existing.quantity + quantity;
    cargo[existingIndex] = {
      ...existing,
      quantity: nextQty,
      purchasePrice: (existing.purchasePrice * existing.quantity + price * quantity) / nextQty,
    };
  } else {
    cargo.push({
      commodityId,
      quantity,
      purchasePrice: price,
    });
  }

  const nextStateMarket = {
    ...state.currentMarket,
    listings: state.currentMarket.listings.map((entry, index) =>
      index === listingIndex ? { ...entry, stock: entry.stock - quantity } : entry,
    ),
  };

  return {
    ...state,
    player: {
      ...state.player,
      credits: state.player.credits - totalCost,
      creditsSpent: state.player.creditsSpent + totalCost,
      cargo,
      cargoTraded: state.player.cargoTraded + quantity,
      ship: {
        ...state.player.ship,
        cargoUsed: nextWeight,
      },
    },
    currentMarket: nextStateMarket,
  };
}

export function sellCommodity(
  state: GameState,
  commodityId: CommodityId,
  quantity: number,
): GameState {
  if (quantity <= 0 || !state.currentMarket) {
    return state;
  }

  const cargoIndex = state.player.cargo.findIndex((item) => item.commodityId === commodityId);
  if (cargoIndex < 0) {
    return state;
  }

  const cargoItem = state.player.cargo[cargoIndex];
  if (cargoItem.quantity < quantity) {
    return state;
  }

  const listingIndex = state.currentMarket.listings.findIndex(
    (entry) => entry.commodityId === commodityId,
  );
  if (listingIndex < 0) {
    return state;
  }

  const listing = state.currentMarket.listings[listingIndex];
  const sellPrice = getSellPrice(listing);
  const nextCargo = [...state.player.cargo];

  if (cargoItem.quantity === quantity) {
    nextCargo.splice(cargoIndex, 1);
  } else {
    nextCargo[cargoIndex] = {
      ...cargoItem,
      quantity: cargoItem.quantity - quantity,
    };
  }

  const revenue = sellPrice * quantity;
  const nextMarket = {
    ...state.currentMarket,
    listings: state.currentMarket.listings.map((entry, index) =>
      index === listingIndex
        ? {
            ...entry,
            stock: entry.stock + quantity,
            demand: clamp(entry.demand - 0.05, 0.55, 1.7),
          }
        : entry,
    ),
  };

  return {
    ...state,
    player: {
      ...state.player,
      credits: state.player.credits + revenue,
      creditsEarned: state.player.creditsEarned + revenue,
      cargo: nextCargo,
      cargoTraded: state.player.cargoTraded + quantity,
      ship: {
        ...state.player.ship,
        cargoUsed: getCargoWeight(nextCargo),
      },
    },
    currentMarket: nextMarket,
  };
}

export function getAvailableModules(
  sectorNode: SectorNode,
  seed: number,
  tier: number,
): ShipModule[] {
  const rng = createRNG(seed + sectorNode.id.length * 11 + Math.floor(sectorNode.dangerLevel * 9));
  const moduleCount = rng.nextInt(3, 5);
  const isStation = sectorNode.type === SectorType.Station;
  const stationBonus = isStation ? 1 : 0;

  const weightedSlots: Array<{ slot: ShipModuleSlot; weight: number }> = [
    { slot: ShipModuleSlot.Weapon, weight: isStation ? 3 : 4 },
    { slot: ShipModuleSlot.Shield, weight: 3.5 },
    { slot: ShipModuleSlot.Engine, weight: 3 },
    { slot: ShipModuleSlot.Cargo, weight: 2.5 },
    { slot: ShipModuleSlot.Repair, weight: 2 },
    { slot: ShipModuleSlot.Scanner, weight: isStation ? 2 : 1.5 },
  ];

  const totalWeight = weightedSlots.reduce((sum, item) => sum + item.weight, 0);
  const modules: ShipModule[] = [];

  for (let i = 0; i < moduleCount; i += 1) {
    let roll = rng.next() * totalWeight;
    let selected = weightedSlots[0].slot;
    for (const entry of weightedSlots) {
      roll -= entry.weight;
      if (roll <= 0) {
        selected = entry.slot;
        break;
      }
    }
    const moduleTier = Math.max(1, Math.min(5, Math.round(tier + stationBonus + rng.nextFloat(-0.7, 0.9))));
    modules.push(getModuleForSlot(selected, moduleTier, rng));
  }

  return modules;
}
