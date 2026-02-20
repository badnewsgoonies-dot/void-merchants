import {
  CommodityId,
  DifficultyLevel,
  GamePhase,
  GameState,
  CombatAction_t,
  SectorType,
  Ship,
  ShipDef,
  ShipModule,
  LogEntry,
} from '@shared/types';
import { SHIPS } from '../content/ships';
import { checkQuestCompletion, expireQuests } from './quest';
import {
  buyCommodity as buyCommodityInternal,
  generateMarket,
  sellCommodity as sellCommodityInternal,
} from './economy';
import {
  executeCombatRound as executeCombatRoundInternal,
} from './combat';
import { generateSectorMap } from './map_generator';
import { installModule as installModuleInternal, refuel as refuelInternal, removeModule as removeModuleInternal, repairShip as repairShipInternal } from './ship';
import { resolveEventChoice as resolveEventChoiceInternal } from './events';

const BASE_DEPTH = 8;

function clamp<T extends number>(value: T, min: T, max: T): T {
  return Math.max(min, Math.min(max, value)) as T;
}

const findShipDef = (shipId: string): ShipDef =>
  SHIPS.find((ship) => ship.id === shipId) ?? SHIPS[0];

const buildShip = (shipDef: ShipDef): Ship => ({
  def: shipDef,
  currentHull: shipDef.baseHull,
  maxHull: shipDef.baseHull,
  currentShield: shipDef.baseShield,
  maxShield: shipDef.baseShield,
  modules: shipDef.moduleSlots.map(() => null),
  cargoUsed: 0,
  cargoCapacity: shipDef.baseCargo,
  speed: shipDef.baseSpeed,
  evasion: shipDef.baseEvasion,
});

const startingCredits = (difficulty: DifficultyLevel): number => {
  if (difficulty === DifficultyLevel.Easy) {
    return 650;
  }
  if (difficulty === DifficultyLevel.Hard) {
    return 420;
  }
  if (difficulty === DifficultyLevel.Void) {
    return 320;
  }
  return 500;
};

export function canAfford(state: GameState, cost: number): boolean {
  return state.player.credits >= cost;
}

export function addLogEntry(
  state: GameState,
  message: string,
  category: LogEntry['category'],
): GameState {
  return {
    ...state,
    log: [...state.log, { turn: state.turnNumber, message, category }],
  };
}

export function createNewGame(seed: number, difficulty: DifficultyLevel, shipId: string): GameState {
  const sectorMap = generateSectorMap(seed, BASE_DEPTH, difficulty);
  const ship = buildShip(findShipDef(shipId));
  const startNode = sectorMap.nodes.find((node) => node.id === sectorMap.currentNodeId);

  const player = {
    name: 'Captain',
    credits: startingCredits(difficulty),
    ship,
    cargo: [],
    reputation: 0,
    fuelCurrent: 20,
    fuelMax: 20,
    turnsPlayed: 0,
    sectorsVisited: 0,
    enemiesDefeated: 0,
    creditsEarned: 0,
    creditsSpent: 0,
    cargoTraded: 0,
    bestTradeProfit: 0,
    activeQuests: [],
  };

  const startMarket = startNode
    ? generateMarket(startNode, seed, player.reputation)
    : null;

  const startPhase =
    startNode?.type === SectorType.Station
      ? GamePhase.Station
      : startNode?.type === SectorType.Trading
        ? GamePhase.Trading
        : GamePhase.SectorMap;

  return {
    phase: startPhase,
    player,
    sectorMap,
    currentMarket: startMarket,
    currentEvent: null,
    currentCombat: null,
    visitedEvents: [],
    difficulty,
    runSeed: seed,
    turnNumber: 0,
    gameOver: false,
    victory: false,
    log: [{ turn: 0, category: 'system', message: 'New run initialized.' }],
  };
}

export function buyCommodity(state: GameState, commodityId: CommodityId, quantity: number): GameState {
  return buyCommodityInternal(state, commodityId, quantity);
}

export function sellCommodity(state: GameState, commodityId: CommodityId, quantity: number): GameState {
  return sellCommodityInternal(state, commodityId, quantity);
}

export function executeCombatRound(state: GameState, playerAction: CombatAction_t): GameState {
  return executeCombatRoundInternal(state, playerAction);
}

export function resolveEventChoice(state: GameState, choiceId: string): GameState {
  if (!state.currentEvent) {
    return state;
  }
  return resolveEventChoiceInternal(state, state.currentEvent, choiceId);
}

export function installModule(state: GameState, module: ShipModule, slotIndex: number): GameState {
  return installModuleInternal(state, module, slotIndex);
}

export function removeModule(state: GameState, slotIndex: number): GameState {
  return removeModuleInternal(state, slotIndex);
}

export function repairShip(state: GameState, amount: number): GameState {
  return repairShipInternal(state, amount);
}

export function refuel(state: GameState, amount: number): GameState {
  return refuelInternal(state, amount);
}

export function moveToSector(state: GameState, sectorId: string): GameState {
  if (state.gameOver || state.victory) {
    return state;
  }

  const current = state.sectorMap.nodes.find((node) => node.id === state.sectorMap.currentNodeId);
  const target = state.sectorMap.nodes.find((node) => node.id === sectorId);
  if (!current || !target) {
    return state;
  }

  if (!current.connections.includes(sectorId)) {
    return state;
  }

  if (state.player.fuelCurrent < 1) {
    return state;
  }

  const nextMap = {
    ...state.sectorMap,
    currentNodeId: target.id,
    nodes: state.sectorMap.nodes.map((node) =>
      node.id === target.id
        ? {
            ...node,
            visited: true,
            revealed: true,
          }
        : node,
    ),
  };

  const market = generateMarket(target, state.runSeed + state.turnNumber + 101, state.player.reputation);
  const nextPhase =
    target.type === SectorType.Station
      ? GamePhase.Station
      : target.type === SectorType.Trading
        ? GamePhase.Trading
        : GamePhase.SectorMap;

  const nextState: GameState = {
    ...state,
    phase: nextPhase,
    sectorMap: nextMap,
    currentMarket: market,
    currentEvent: null,
    player: {
      ...state.player,
      fuelCurrent: state.player.fuelCurrent - 1,
      sectorsVisited: state.player.sectorsVisited + 1,
    },
  };

  return addLogEntry(nextState, `Jumped to ${target.name}.`, 'travel');
}

export function checkVictoryCondition(state: GameState): boolean {
  const current = state.sectorMap.nodes.find((node) => node.id === state.sectorMap.currentNodeId);
  return Boolean(current && current.type === SectorType.Boss && state.victory);
}

export function checkDefeatCondition(state: GameState): { defeated: boolean; reason: string } {
  if (state.player.ship.currentHull <= 0) {
    return { defeated: true, reason: 'Ship destroyed' };
  }

  const fuelInCargo = state.player.cargo.some(
    (cargo) => cargo.commodityId === CommodityId.Fuel && cargo.quantity > 0,
  );
  if (state.player.fuelCurrent <= 0 && !fuelInCargo) {
    return { defeated: true, reason: 'Stranded in space' };
  }

  if (state.player.credits < 0) {
    return { defeated: true, reason: 'Bankrupt' };
  }

  return { defeated: false, reason: '' };
}

export function advanceTurn(state: GameState): GameState {
  if (state.gameOver) {
    return state;
  }

  let next = {
    ...state,
    turnNumber: state.turnNumber + 1,
    player: {
      ...state.player,
      turnsPlayed: state.player.turnsPlayed + 1,
    },
  };

  if (next.currentMarket) {
    const nextRefresh = next.currentMarket.refreshesIn - 1;
    if (nextRefresh <= 0) {
      const node = next.sectorMap.nodes.find((entry) => entry.id === next.sectorMap.currentNodeId);
      if (node) {
        next = {
          ...next,
          currentMarket: generateMarket(node, next.runSeed + next.turnNumber * 9, next.player.reputation),
        };
      }
    } else {
      next = {
        ...next,
        currentMarket: {
          ...next.currentMarket,
          refreshesIn: nextRefresh,
        },
      };
    }
  }

  next = checkQuestCompletion(next);
  next = expireQuests(next);

  const defeat = checkDefeatCondition(next);
  if (defeat.defeated) {
    next = {
      ...next,
      gameOver: true,
      phase: GamePhase.GameOver,
      log: [...next.log, { turn: next.turnNumber, category: 'system', message: defeat.reason }],
    };
  }

  if (next.victory && checkVictoryCondition(next)) {
    next = {
      ...next,
      phase: GamePhase.Victory,
      log: [...next.log, { turn: next.turnNumber, category: 'system', message: 'Boss defeated.' }],
    };
  }

  return next;
}
