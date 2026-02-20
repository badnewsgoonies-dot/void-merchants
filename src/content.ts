import {
  CommodityDef,
  CommodityId,
  ShipDef,
  ShipModule,
  ShipModuleSlot,
  EnemyDef,
  AIPattern,
  EventChoice,
  EventCategory,
  EventOutcome,
  GameEvent,
  Achievement,
  LootTableEntry,
} from './shared/types';

export const COMMODITIES: CommodityDef[] = [
  {
    id: CommodityId.Food,
    name: 'Food',
    description: 'Synthetic grains and protein packs.',
    basePrice: 40,
    volatility: 0.2,
    rarity: 0.8,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Fuel,
    name: 'Fuel',
    description: 'Refined reactor fuel.',
    basePrice: 12,
    volatility: 0.1,
    rarity: 0.8,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Ore,
    name: 'Ore',
    description: 'Raw extracted ore.',
    basePrice: 80,
    volatility: 0.35,
    rarity: 0.7,
    illegal: false,
    weight: 2,
  },
  {
    id: CommodityId.Electronics,
    name: 'Electronics',
    description: 'Precision components.',
    basePrice: 150,
    volatility: 0.4,
    rarity: 0.35,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Weapons,
    name: 'Weapons',
    description: 'Munitions and weapon packs.',
    basePrice: 230,
    volatility: 0.45,
    rarity: 0.25,
    illegal: false,
    weight: 2,
  },
  {
    id: CommodityId.Medicine,
    name: 'Medicine',
    description: 'Field med supplies.',
    basePrice: 110,
    volatility: 0.3,
    rarity: 0.3,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Luxuries,
    name: 'Luxuries',
    description: 'Luxury goods.',
    basePrice: 270,
    volatility: 0.45,
    rarity: 0.15,
    illegal: false,
    weight: 1,
  },
  {
    id: CommodityId.Contraband,
    name: 'Contraband',
    description: 'Restricted goods.',
    basePrice: 520,
    volatility: 0.55,
    rarity: 0.05,
    illegal: true,
    weight: 1,
  },
  {
    id: CommodityId.Artifacts,
    name: 'Artifacts',
    description: 'Ancient artifacts.',
    basePrice: 340,
    volatility: 0.3,
    rarity: 0.08,
    illegal: false,
    weight: 3,
  },
  {
    id: CommodityId.VoidCrystals,
    name: 'Void Crystals',
    description: 'Exotic crystal resource.',
    basePrice: 500,
    volatility: 0.5,
    rarity: 0.05,
    illegal: false,
    weight: 2,
  },
];

const sampleModule = (slot: ShipModuleSlot, id: number): ShipModule => ({
  id: `sample-${id}`,
  name: `Sample ${slot}`,
  slot,
  tier: 1,
  description: 'Starter module',
  stats: slot === ShipModuleSlot.Shield
    ? { shieldCapacity: 10, shieldRechargeRate: 2 }
    : slot === ShipModuleSlot.Weapon
      ? { damage: 3, accuracy: 0.08 }
      : slot === ShipModuleSlot.Engine
        ? { speed: 1, evasion: 0.02 }
        : slot === ShipModuleSlot.Repair
          ? { repairRate: 1 }
          : {},
  cost: 100,
});

export const MODULES: ShipModule[] = [
  sampleModule(ShipModuleSlot.Weapon, 1),
  sampleModule(ShipModuleSlot.Shield, 2),
  sampleModule(ShipModuleSlot.Engine, 3),
  sampleModule(ShipModuleSlot.Cargo, 4),
  sampleModule(ShipModuleSlot.Repair, 5),
];

export const SHIPS: ShipDef[] = [
  {
    id: 'merchant',
    name: 'Merchant Liner',
    description: 'Balanced cargo vessel.',
    baseHull: 110,
    baseShield: 55,
    baseCargo: 28,
    baseSpeed: 0.4,
    baseEvasion: 0.06,
    moduleSlots: [ShipModuleSlot.Cargo, ShipModuleSlot.Shield, ShipModuleSlot.Engine, ShipModuleSlot.Scanner],
  },
  {
    id: 'striker',
    name: 'Raider Frigate',
    description: 'Combat-focused hull.',
    baseHull: 120,
    baseShield: 65,
    baseCargo: 20,
    baseSpeed: 0.48,
    baseEvasion: 0.08,
    moduleSlots: [ShipModuleSlot.Weapon, ShipModuleSlot.Shield, ShipModuleSlot.Weapon, ShipModuleSlot.Repair],
  },
];

const enemyLoot = (
  chance: LootTableEntry,
  extras: LootTableEntry[] = [],
): LootTableEntry[] => [chance, ...extras];

export const ENEMIES: EnemyDef[] = [
  {
    id: 'scout',
    name: 'Sector Scout',
    description: 'Small patrol skiff.',
    hull: 30,
    shield: 20,
    damage: 8,
    accuracy: 0.55,
    evasion: 0.05,
    fireRate: 1,
    critChance: 0.02,
    critMultiplier: 1.45,
    shieldRechargeRate: 1,
    repairRate: 0,
    lootTable: enemyLoot({ type: 'credits', chance: 0.6, min: 30, max: 80 }),
    aiPattern: AIPattern.Aggressive,
    tier: 1,
    isBoss: false,
  },
  {
    id: 'boss-gate',
    name: 'Void Regent',
    description: 'Final zone boss.',
    hull: 200,
    shield: 90,
    damage: 22,
    accuracy: 0.58,
    evasion: 0.04,
    fireRate: 1.15,
    critChance: 0.08,
    critMultiplier: 1.8,
    shieldRechargeRate: 2,
    repairRate: 0.5,
    lootTable: [
      { type: 'credits', chance: 1, min: 200, max: 350 },
      { type: 'module', chance: 0.3, id: 'sample', min: 1, max: 1 },
    ],
    aiPattern: AIPattern.Boss,
    tier: 5,
    isBoss: true,
  },
];

const choices: EventChoice[] = [
  { id: 'accept', text: 'Accept', hidden: false },
  { id: 'decline', text: 'Decline', hidden: false },
];

export const EVENTS: GameEvent[] = [
  {
    id: 'salvage',
    title: 'Drifting Cargo',
    description: 'A damaged freighter drifts nearby.',
    category: EventCategory.Discovery,
    choices,
    outcomes: {
      accept: {
        text: 'You accept the cargo.',
        creditsChange: 40,
      },
      decline: {
        text: 'You leave the freighter.',
      },
    } as Record<string, EventOutcome>,
    sectorTypes: [
      // placeholder, all sectors can host this
    ],
    unique: false,
    weight: 10,
  },
];

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_boss',
    name: 'First Contact',
    description: 'Defeat your first boss.',
    unlocked: false,
  },
];

export const SECTOR_NAMES = [
  ...Array.from({ length: 100 }).map((_, index) => `Sector ${index + 1}`),
];
