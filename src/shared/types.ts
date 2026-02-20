// ============================================================
// VOID MERCHANTS — Shared Type Contract
// All workers import ONLY from this file.
// No Phaser imports allowed here — pure TypeScript types only.
// ============================================================

// ---- Core Enums ----

export enum SectorType {
  Trading = 'trading',
  Pirate = 'pirate',
  Nebula = 'nebula',
  Station = 'station',
  Derelict = 'derelict',
  Asteroid = 'asteroid',
  Void = 'void',
  Boss = 'boss',
}

export enum CommodityId {
  Food = 'food',
  Fuel = 'fuel',
  Ore = 'ore',
  Electronics = 'electronics',
  Weapons = 'weapons',
  Medicine = 'medicine',
  Luxuries = 'luxuries',
  Contraband = 'contraband',
  Artifacts = 'artifacts',
  VoidCrystals = 'void_crystals',
}

export enum ShipModuleSlot {
  Weapon = 'weapon',
  Shield = 'shield',
  Engine = 'engine',
  Cargo = 'cargo',
  Scanner = 'scanner',
  Repair = 'repair',
}

export enum EventCategory {
  Trade = 'trade',
  Combat = 'combat',
  Discovery = 'discovery',
  Dialogue = 'dialogue',
  Hazard = 'hazard',
  Quest = 'quest',
}

export enum CombatAction {
  Fire = 'fire',
  Shield = 'shield',
  Evade = 'evade',
  Repair = 'repair',
  Flee = 'flee',
  Board = 'board',
  Special = 'special',
}

export enum GamePhase {
  Title = 'title',
  SectorMap = 'sector_map',
  Station = 'station',
  Trading = 'trading',
  Event = 'event',
  Combat = 'combat',
  Inventory = 'inventory',
  GameOver = 'game_over',
  Victory = 'victory',
  Pause = 'pause',
}

export enum DifficultyLevel {
  Easy = 'easy',
  Normal = 'normal',
  Hard = 'hard',
  Void = 'void',
}

export enum UnlockCategory {
  Ship = 'ship',
  Module = 'module',
  Commodity = 'commodity',
  Event = 'event',
  Achievement = 'achievement',
}

// ---- Position & Navigation ----

export interface Position {
  x: number;
  y: number;
}

export interface SectorNode {
  id: string;
  position: Position;
  type: SectorType;
  name: string;
  visited: boolean;
  revealed: boolean;
  connections: string[]; // IDs of connected sectors
  dangerLevel: number; // 0-10
  tradeModifier: number; // price multiplier, 0.5-2.0
}

export interface SectorMap {
  nodes: SectorNode[];
  currentNodeId: string;
  depth: number; // how many jumps from start
  maxDepth: number;
  seed: number;
}

// ---- Economy ----

export interface CommodityDef {
  id: CommodityId;
  name: string;
  description: string;
  basePrice: number;
  volatility: number; // 0-1, how much price fluctuates
  rarity: number; // 0-1, how common in markets
  illegal: boolean;
  weight: number; // cargo space per unit
}

export interface MarketListing {
  commodityId: CommodityId;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  demand: number; // 0-1, affects sell price
}

export interface Market {
  sectorId: string;
  listings: MarketListing[];
  refreshesIn: number; // turns until market refreshes
}

export interface CargoItem {
  commodityId: CommodityId;
  quantity: number;
  purchasePrice: number; // price per unit at time of buy (for profit calc)
}

// ---- Ship & Equipment ----

export interface ShipModule {
  id: string;
  name: string;
  slot: ShipModuleSlot;
  tier: number; // 1-5
  description: string;
  stats: ModuleStats;
  cost: number;
  special?: string; // special ability description
}

export interface ModuleStats {
  damage?: number;
  fireRate?: number;
  shieldCapacity?: number;
  shieldRechargeRate?: number;
  evasion?: number;
  speed?: number;
  cargoSpace?: number;
  scanRange?: number;
  repairRate?: number;
  accuracy?: number;
  critChance?: number;
  critMultiplier?: number;
}

export interface ShipDef {
  id: string;
  name: string;
  description: string;
  baseHull: number;
  baseShield: number;
  baseCargo: number;
  baseSpeed: number;
  baseEvasion: number;
  moduleSlots: ShipModuleSlot[];
  unlockCondition?: string;
}

export interface Ship {
  def: ShipDef;
  currentHull: number;
  maxHull: number;
  currentShield: number;
  maxShield: number;
  modules: (ShipModule | null)[]; // parallel to def.moduleSlots
  cargoUsed: number;
  cargoCapacity: number;
  speed: number;
  evasion: number;
}

// ---- Combat ----

export interface CombatantState {
  name: string;
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  evasion: number;
  damage: number;
  accuracy: number;
  fireRate: number;
  critChance: number;
  critMultiplier: number;
  shieldRechargeRate: number;
  repairRate: number;
  isPlayer: boolean;
  statusEffects: StatusEffect[];
}

export interface StatusEffect {
  id: string;
  name: string;
  turnsRemaining: number;
  damagePerTurn?: number;
  evasionModifier?: number;
  damageModifier?: number;
  shieldRechargeModifier?: number;
}

export interface CombatAction_t {
  action: CombatAction;
  targetId?: string;
  specialId?: string;
}

export interface CombatResult {
  damageDealt: number;
  damageBlocked: number;
  wasCrit: boolean;
  wasEvaded: boolean;
  hullDamage: number;
  shieldDamage: number;
  statusApplied?: StatusEffect;
  message: string;
}

export interface CombatRoundResult {
  playerAction: CombatAction_t;
  enemyAction: CombatAction_t;
  playerResult: CombatResult;
  enemyResult: CombatResult;
  playerState: CombatantState;
  enemyState: CombatantState;
  roundNumber: number;
  combatOver: boolean;
  playerWon?: boolean;
}

export interface CombatReward {
  credits: number;
  cargo: CargoItem[];
  module?: ShipModule;
  reputation: number;
}

// ---- Events ----

export interface EventChoice {
  id: string;
  text: string;
  requirement?: EventRequirement;
  hidden?: boolean; // revealed only if requirement met
}

export interface EventRequirement {
  minCredits?: number;
  hasCommodity?: CommodityId;
  hasModuleSlot?: ShipModuleSlot;
  minReputation?: number;
  minHull?: number;
}

export interface EventOutcome {
  text: string;
  creditsChange?: number;
  hullChange?: number;
  shieldChange?: number;
  addCargo?: CargoItem;
  removeCargo?: CommodityId;
  addModule?: ShipModule;
  reputationChange?: number;
  triggerCombat?: EnemyDef;
  revealSectors?: number; // number of nearby sectors to reveal
  nextEventId?: string; // chain events
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  choices: EventChoice[];
  outcomes: Map<string, EventOutcome> | Record<string, EventOutcome>; // choiceId -> outcome
  sectorTypes: SectorType[]; // which sector types can trigger this
  minDepth?: number;
  maxDepth?: number;
  unique: boolean; // can only occur once per run
  weight: number; // probability weight
}

// ---- Enemies ----

export interface EnemyDef {
  id: string;
  name: string;
  description: string;
  hull: number;
  shield: number;
  damage: number;
  accuracy: number;
  evasion: number;
  fireRate: number;
  critChance: number;
  critMultiplier: number;
  shieldRechargeRate: number;
  repairRate: number;
  lootTable: LootTableEntry[];
  aiPattern: AIPattern;
  tier: number; // 1-5, scales with depth
  isBoss: boolean;
  statusEffects?: StatusEffect[];
}

export interface LootTableEntry {
  type: 'credits' | 'cargo' | 'module';
  id?: string; // commodity or module id
  quantity?: number;
  chance: number; // 0-1
  min?: number;
  max?: number;
}

export enum AIPattern {
  Aggressive = 'aggressive', // always attacks
  Defensive = 'defensive', // shields when low, attacks otherwise
  Balanced = 'balanced', // mixes actions
  Berserker = 'berserker', // attacks faster when low HP
  Coward = 'coward', // flees when low HP
  Boss = 'boss', // complex patterns with phases
}

// ---- Player State ----

export interface PlayerState {
  name: string;
  credits: number;
  ship: Ship;
  cargo: CargoItem[];
  reputation: number; // -100 to 100, affects prices & events
  fuelCurrent: number;
  fuelMax: number;
  turnsPlayed: number;
  sectorsVisited: number;
  enemiesDefeated: number;
  creditsEarned: number;
  creditsSpent: number;
  cargoTraded: number;
  bestTradeProfit: number;
  activeQuests: Quest[];
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  targetSectorId?: string;
  targetCommodity?: CommodityId;
  targetQuantity?: number;
  rewardCredits: number;
  rewardReputation: number;
  turnsRemaining: number;
  completed: boolean;
}

// ---- Full Game State ----

export interface GameState {
  phase: GamePhase;
  player: PlayerState;
  sectorMap: SectorMap;
  currentMarket: Market | null;
  currentEvent: GameEvent | null;
  currentCombat: CombatState | null;
  visitedEvents: string[]; // unique event IDs already seen
  difficulty: DifficultyLevel;
  runSeed: number;
  turnNumber: number;
  gameOver: boolean;
  victory: boolean;
  gameOverReason?: string;
  log: LogEntry[];
}

export interface CombatState {
  player: CombatantState;
  enemy: CombatantState;
  enemyDef: EnemyDef;
  roundNumber: number;
  log: CombatRoundResult[];
  reward?: CombatReward;
}

export interface LogEntry {
  turn: number;
  message: string;
  category: 'trade' | 'combat' | 'event' | 'travel' | 'system';
}

// ---- Save/Load ----

export interface SaveData {
  version: number;
  timestamp: number;
  gameState: GameState;
  metaProgress: MetaProgress;
}

export interface MetaProgress {
  totalRuns: number;
  totalCreditsEarned: number;
  totalEnemiesDefeated: number;
  totalSectorsVisited: number;
  bestRunDepth: number;
  victories: number;
  unlocks: UnlockEntry[];
  achievements: Achievement[];
}

export interface UnlockEntry {
  category: UnlockCategory;
  id: string;
  unlocked: boolean;
  unlockedAt?: number; // timestamp
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: number;
}

// ---- UI Types ----

export interface UIButton {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  enabled: boolean;
  visible: boolean;
  tooltip?: string;
}

export interface TooltipData {
  title: string;
  lines: string[];
  x: number;
  y: number;
}

export interface DamagePopup {
  amount: number;
  x: number;
  y: number;
  isCrit: boolean;
  isHeal: boolean;
  timestamp: number;
}

export interface ScreenShake {
  intensity: number;
  duration: number;
  timestamp: number;
}

export interface NotificationData {
  message: string;
  type: 'info' | 'warning' | 'success' | 'danger';
  duration: number;
  timestamp: number;
}

// ---- Audio Types ----

export enum SoundEffect {
  ButtonClick = 'button_click',
  ButtonHover = 'button_hover',
  LaserFire = 'laser_fire',
  ShieldHit = 'shield_hit',
  HullHit = 'hull_hit',
  Explosion = 'explosion',
  ShieldUp = 'shield_up',
  Repair = 'repair',
  Purchase = 'purchase',
  Sell = 'sell',
  Jump = 'jump',
  Alert = 'alert',
  Victory = 'victory',
  Defeat = 'defeat',
  CritHit = 'crit_hit',
  Evade = 'evade',
  PickupItem = 'pickup_item',
  QuestComplete = 'quest_complete',
  LevelUp = 'level_up',
  MenuOpen = 'menu_open',
  MenuClose = 'menu_close',
}

export enum MusicTrack {
  TitleTheme = 'title_theme',
  Exploration = 'exploration',
  Combat = 'combat',
  Station = 'station',
  Boss = 'boss',
  Victory = 'victory_theme',
  GameOver = 'game_over_theme',
}

export interface AudioSettings {
  masterVolume: number; // 0-1
  musicVolume: number; // 0-1
  sfxVolume: number; // 0-1
  muted: boolean;
}

// ---- Texture/Rendering Types ----

export interface ColorPalette {
  primary: number;
  secondary: number;
  accent: number;
  background: number;
  text: number;
  danger: number;
  success: number;
  warning: number;
  shield: number;
  hull: number;
}

export interface ParticleConfig {
  count: number;
  speed: { min: number; max: number };
  scale: { start: number; end: number };
  alpha: { start: number; end: number };
  lifespan: number;
  tint: number;
  angle?: { min: number; max: number };
  gravityY?: number;
}

export interface SpriteConfig {
  key: string;
  width: number;
  height: number;
}

// ---- RNG ----

export interface RNG {
  next(): number; // 0-1
  nextInt(min: number, max: number): number; // inclusive
  nextFloat(min: number, max: number): number;
  pick<T>(array: T[]): T;
  shuffle<T>(array: T[]): T[];
  chance(probability: number): boolean; // true if roll < probability
}

// ---- Function Signatures (for worker contracts) ----

// Logic worker exports these:
export interface GameLogic {
  createNewGame(seed: number, difficulty: DifficultyLevel, shipId: string): GameState;
  moveToSector(state: GameState, sectorId: string): GameState;
  buyCommodity(state: GameState, commodityId: CommodityId, quantity: number): GameState;
  sellCommodity(state: GameState, commodityId: CommodityId, quantity: number): GameState;
  executeCombatRound(state: GameState, action: CombatAction_t): GameState;
  resolveEventChoice(state: GameState, choiceId: string): GameState;
  installModule(state: GameState, module: ShipModule, slotIndex: number): GameState;
  removeModule(state: GameState, slotIndex: number): GameState;
  repairShip(state: GameState, amount: number): GameState;
  refuel(state: GameState, amount: number): GameState;
  checkVictoryCondition(state: GameState): boolean;
  checkDefeatCondition(state: GameState): { defeated: boolean; reason: string };
  generateMarket(sectorNode: SectorNode, seed: number, reputation: number): Market;
  getAvailableModules(sectorNode: SectorNode, seed: number, tier: number): ShipModule[];
  calculateProfit(buyPrice: number, sellPrice: number, quantity: number): number;
  getCargoWeight(cargo: CargoItem[]): number;
  canAfford(state: GameState, cost: number): boolean;
}

// Content worker exports these:
export interface ContentData {
  commodities: CommodityDef[];
  ships: ShipDef[];
  modules: ShipModule[];
  enemies: EnemyDef[];
  events: GameEvent[];
  achievements: Achievement[];
  sectorNames: string[];
  shipNames: string[];
}

// Map generation (part of logic)
export interface MapGenerator {
  generateSectorMap(seed: number, depth: number, difficulty: DifficultyLevel): SectorMap;
  getConnectedSectors(map: SectorMap, nodeId: string): SectorNode[];
  getShortestPath(map: SectorMap, fromId: string, toId: string): string[];
  revealNearby(map: SectorMap, nodeId: string, range: number): SectorMap;
}

// Combat AI (part of logic)
export interface CombatAI {
  chooseAction(enemy: CombatantState, player: CombatantState, pattern: AIPattern, round: number): CombatAction_t;
}

// Save/Load interface
export interface SaveSystem {
  save(state: GameState, meta: MetaProgress): void;
  load(): SaveData | null;
  hasSave(): boolean;
  deleteSave(): void;
  saveMetaProgress(meta: MetaProgress): void;
  loadMetaProgress(): MetaProgress;
}
