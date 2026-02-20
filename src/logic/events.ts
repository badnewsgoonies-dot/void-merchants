import {
  CommodityId,
  EventChoice,
  EventRequirement,
  EventOutcome,
  GameEvent,
  GamePhase,
  GameState,
  LogEntry,
  RNG,
  SectorType,
} from '@shared/types';
import { initCombat } from './combat';
import { getCommodityDef } from './economy';
import { revealNearby } from './map_generator';

const addLog = (
  state: GameState,
  message: string,
  category: LogEntry['category'],
): GameState => ({
  ...state,
  log: [...state.log, { turn: state.turnNumber, message, category }],
});

const resolveOutcome = (outcome: EventOutcome | null | undefined): outcome is EventOutcome =>
  outcome !== undefined && outcome !== null;

const getOutcome = (event: GameEvent, choiceId: string): EventOutcome | null => {
  if (!event.outcomes) {
    return null;
  }

  if (event.outcomes instanceof Map) {
    return event.outcomes.get(choiceId) ?? null;
  }

  return (event.outcomes as Record<string, EventOutcome>)[choiceId] ?? null;
};

const matchesDepth = (state: GameState, event: GameEvent): boolean => {
  const maxLayer = state.sectorMap.maxDepth;
  const current = state.sectorMap.nodes.find((node) => node.id === state.sectorMap.currentNodeId);
  const layer = current ? Number(current.id.split('-')[0].slice(1)) : 0;
  if (event.minDepth !== undefined && layer < event.minDepth) {
    return false;
  }
  if (event.maxDepth !== undefined && layer > event.maxDepth && maxLayer !== undefined) {
    return false;
  }
  return true;
};

export function meetsRequirement(state: GameState, req: EventRequirement): boolean {
  if (!req) {
    return true;
  }

  if (req.minCredits !== undefined && state.player.credits < req.minCredits) {
    return false;
  }

  if (req.minReputation !== undefined && state.player.reputation < req.minReputation) {
    return false;
  }

  if (req.minHull !== undefined && state.player.ship.currentHull < req.minHull) {
    return false;
  }

  if (req.hasCommodity !== undefined) {
    const cargo = state.player.cargo.find((item) => item.commodityId === req.hasCommodity);
    if (!cargo || cargo.quantity <= 0) {
      return false;
    }
  }

  if (req.hasModuleSlot !== undefined && !state.player.ship.def.moduleSlots.includes(req.hasModuleSlot)) {
    return false;
  }

  return true;
}

export function getAvailableChoices(state: GameState, event: GameEvent): EventChoice[] {
  return event.choices.filter((choice) => {
    if (choice.hidden && !meetsRequirement(state, choice.requirement ?? {})) {
      return false;
    }
    if (!choice.requirement) {
      return true;
    }
    return meetsRequirement(state, choice.requirement);
  });
}

export function selectEvent(state: GameState, events: GameEvent[], rng: RNG): GameEvent | null {
  const current = state.sectorMap.nodes.find((node) => node.id === state.sectorMap.currentNodeId);
  if (!current) {
    return null;
  }

  const eligible = events.filter((event) => {
    if (event.unique && state.visitedEvents.includes(event.id)) {
      return false;
    }
    if (event.sectorTypes.length > 0 && !event.sectorTypes.includes(current.type)) {
      return false;
    }
    if (!matchesDepth(state, event)) {
      return false;
    }
    return true;
  });

  if (eligible.length === 0) {
    return null;
  }

  const totalWeight = eligible.reduce((sum, event) => sum + Math.max(1, event.weight), 0);
  let roll = rng.next() * totalWeight;
  for (const event of eligible) {
    roll -= Math.max(1, event.weight);
    if (roll <= 0) {
      return event;
    }
  }

  return eligible[eligible.length - 1]!;
}

const addCargo = (state: GameState, item: EventOutcome['addCargo']): GameState => {
  if (!item) {
    return state;
  }

  const nextCargo = [...state.player.cargo];
  const commodity = getCommodityDef(item.commodityId);
  const existingIndex = nextCargo.findIndex((entry) => entry.commodityId === item.commodityId);

  if (existingIndex < 0) {
    nextCargo.push({
      commodityId: item.commodityId,
      quantity: item.quantity,
      purchasePrice: commodity.basePrice,
    });
  } else {
    const existing = nextCargo[existingIndex];
    const nextQty = existing.quantity + item.quantity;
    nextCargo[existingIndex] = {
      ...existing,
      quantity: nextQty,
      purchasePrice: ((existing.purchasePrice * existing.quantity) + commodity.basePrice * item.quantity) / nextQty,
    };
  }

  return {
    ...state,
    player: {
      ...state.player,
      cargo: nextCargo,
      ship: {
        ...state.player.ship,
        cargoUsed: state.player.ship.cargoUsed + commodity.weight * item.quantity,
      },
    },
  };
};

const removeCargo = (state: GameState, commodityId: CommodityId): GameState => {
  const removed = state.player.cargo.find((item) => item.commodityId === commodityId);
  const removedWeight = removed ? removed.quantity * getCommodityDef(commodityId).weight : 0;

  return {
    ...state,
    player: {
      ...state.player,
      cargo: state.player.cargo.filter((item) => item.commodityId !== commodityId),
      ship: {
        ...state.player.ship,
        cargoUsed: Math.max(0, state.player.ship.cargoUsed - removedWeight),
      },
    },
  };
};

export function resolveEventChoice(
  state: GameState,
  event: GameEvent,
  choiceId: string,
): GameState {
  const selectedChoice = event.choices.find((choice) => choice.id === choiceId);
  if (!selectedChoice) {
    return state;
  }
  if (selectedChoice.requirement && !meetsRequirement(state, selectedChoice.requirement)) {
    return state;
  }

  const outcome = getOutcome(event, choiceId);
  if (!resolveOutcome(outcome)) {
    return state;
  }

  let next: GameState = { ...state, currentEvent: null };
  let player = { ...state.player };

  if (outcome.creditsChange !== undefined) {
    player = {
      ...player,
      credits: player.credits + outcome.creditsChange,
      creditsEarned: player.creditsEarned + Math.max(0, outcome.creditsChange),
      creditsSpent: player.creditsSpent + Math.max(0, -outcome.creditsChange),
    };
  }

  if (outcome.hullChange !== undefined) {
    player = {
      ...player,
      ship: {
        ...player.ship,
        currentHull: clamp(player.ship.currentHull + outcome.hullChange, 0, player.ship.maxHull),
      },
    };
  }

  if (outcome.shieldChange !== undefined) {
    player = {
      ...player,
      ship: {
        ...player.ship,
        currentShield: clamp(player.ship.currentShield + outcome.shieldChange, 0, player.ship.maxShield),
      },
    };
  }

  if (outcome.reputationChange !== undefined) {
    player = {
      ...player,
      reputation: clamp(player.reputation + outcome.reputationChange, -100, 100),
    };
  }

  if (outcome.addCargo) {
    next = addCargo({
      ...next,
      player,
    }, outcome.addCargo);
    player = next.player;
  }

  if (outcome.removeCargo) {
    next = removeCargo({ ...next, player }, outcome.removeCargo);
    player = next.player;
  }

  if (outcome.addModule) {
    const slotIndex = player.ship.def.moduleSlots.findIndex(
      (slot) => slot === outcome.addModule!.slot,
    );
    if (slotIndex >= 0 && !player.ship.modules[slotIndex]) {
      const modules = [...player.ship.modules];
      modules[slotIndex] = outcome.addModule;
      player = {
        ...player,
        ship: {
          ...player.ship,
          modules,
        },
      };
    }
  }

  if (outcome.triggerCombat) {
    next = {
      ...next,
      player,
      currentCombat: initCombat(player, outcome.triggerCombat),
      phase: GamePhase.Combat,
    };
    player = next.player;
  } else {
    next = { ...next, player };
  }

  if (outcome.revealSectors) {
    next = {
      ...next,
      sectorMap: revealNearby(next.sectorMap, next.sectorMap.currentNodeId, outcome.revealSectors),
    };
  }

  if (event.unique) {
    next = {
      ...next,
      visitedEvents: [...next.visitedEvents, event.id],
    };
  }

  next = {
    ...next,
    currentEvent: outcome.nextEventId
      ? ({
          ...event,
          id: outcome.nextEventId,
        } as GameEvent)
      : null,
  };

  return addLog(next, outcome.text, 'event');
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));
