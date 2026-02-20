import { CommodityId, GameState, Quest, RNG } from '@shared/types';
import { getCargoWeight } from './economy';

const MIN_DELIVERY_QUANTITY = 1;
const MAX_DELIVERY_QUANTITY = 5;
const MIN_TRADE_TARGET = 200;
const MAX_TRADE_TARGET = 1000;
const MIN_DELIVERY_REWARD = 200;
const MAX_DELIVERY_REWARD = 1000;
const MIN_REPUTATION_REWARD = 1;
const MAX_REPUTATION_REWARD = 8;

let questCounter = 0;

const nextQuestId = (): string => {
  questCounter += 1;
  return `quest-${questCounter}`;
};

const pick = <T>(items: T[], rng: RNG): T => items[rng.nextInt(0, items.length - 1)];

const makeTradeQuest = (turnsRemaining: number, rng: RNG): Quest => ({
  id: nextQuestId(),
  title: 'Trade Contract',
  description: `Earn ${rng.nextInt(MIN_TRADE_TARGET, MAX_TRADE_TARGET)} credits from trading before expiry.`,
  targetSectorId: undefined,
  targetCommodity: undefined,
  targetQuantity: rng.nextInt(MIN_TRADE_TARGET, MAX_TRADE_TARGET),
  rewardCredits: 0,
  rewardReputation: rng.nextInt(MIN_REPUTATION_REWARD, MAX_REPUTATION_REWARD),
  turnsRemaining,
  completed: false,
});

export function generateQuest(state: GameState, rng: RNG): Quest {
  const isDelivery = rng.chance(0.55);
  const turnsRemaining = rng.nextInt(10, 20);

  if (isDelivery) {
    const targetNodes = state.sectorMap.nodes.filter(
      (node): node is NonNullable<typeof node> =>
        Boolean(node) && node.id !== state.sectorMap.currentNodeId,
    );
    if (targetNodes.length === 0) {
      return makeTradeQuest(turnsRemaining, rng);
    }

    const targetSector = pick(targetNodes, rng);
    if (!targetSector) {
      return makeTradeQuest(turnsRemaining, rng);
    }
    const commodities = Object.values(CommodityId).filter((id) => id !== CommodityId.Contraband);
    const targetCommodity = pick(commodities, rng);
    const targetQuantity = rng.nextInt(MIN_DELIVERY_QUANTITY, MAX_DELIVERY_QUANTITY);

    return {
      id: nextQuestId(),
      title: 'Delivery Contract',
      description: `Deliver ${targetQuantity} ${targetCommodity} to ${targetSector.id}.`,
      targetSectorId: targetSector.id,
      targetCommodity,
      targetQuantity,
      rewardCredits: rng.nextInt(MIN_DELIVERY_REWARD, MAX_DELIVERY_REWARD),
      rewardReputation: 0,
      turnsRemaining,
      completed: false,
    };
  }

  return makeTradeQuest(turnsRemaining, rng);
}

export function checkQuestCompletion(state: GameState): GameState {
  const tradeProfit = Math.max(0, state.player.creditsEarned - state.player.creditsSpent);
  const nextActive: Quest[] = [];
  let player = { ...state.player };

  for (const quest of state.player.activeQuests) {
    if (quest.completed) {
      nextActive.push(quest);
      continue;
    }

    const isDelivery = Boolean(
      quest.targetSectorId && quest.targetCommodity && quest.targetQuantity,
    );
    if (isDelivery && state.sectorMap.currentNodeId === quest.targetSectorId) {
      const commodityIndex = player.cargo.findIndex(
        (item) => item.commodityId === quest.targetCommodity,
      );
      if (commodityIndex >= 0) {
        const have = player.cargo[commodityIndex]?.quantity ?? 0;
        if (have >= (quest.targetQuantity ?? 0)) {
          const nextCargo = [...player.cargo];
          const nextQty = have - (quest.targetQuantity ?? 0);

          if (nextQty <= 0) {
            nextCargo.splice(commodityIndex, 1);
          } else {
            nextCargo[commodityIndex] = {
              ...nextCargo[commodityIndex],
              quantity: nextQty,
            };
          }

          player = {
            ...player,
            cargo: nextCargo,
            credits: player.credits + (quest.rewardCredits ?? 0),
          };

          nextActive.push({ ...quest, completed: true });
          continue;
        }
      }
    }

    const isTrade = Boolean(quest.targetQuantity && !quest.targetSectorId && !quest.targetCommodity);
    if (isTrade && tradeProfit >= (quest.targetQuantity || 0)) {
      player = {
        ...player,
        reputation: Math.min(100, player.reputation + (quest.rewardReputation || 0)),
      };
      nextActive.push({ ...quest, completed: true });
      continue;
    }

    nextActive.push(quest);
  }

  return {
    ...state,
    player: {
      ...player,
      ship: {
        ...player.ship,
        cargoUsed: getCargoWeight(player.cargo),
      },
      activeQuests: nextActive,
    },
  };
}

export function expireQuests(state: GameState): GameState {
  const nextActive: Quest[] = [];
  let reputationPenalty = 0;

  for (const quest of state.player.activeQuests) {
    if (quest.completed) {
      nextActive.push(quest);
      continue;
    }

    const nextTurns = quest.turnsRemaining - 1;
    if (nextTurns <= 0) {
      reputationPenalty += 2;
      continue;
    }

    nextActive.push({
      ...quest,
      turnsRemaining: nextTurns,
    });
  }

  return {
    ...state,
    player: {
      ...state.player,
      activeQuests: nextActive,
      reputation: Math.max(-100, Math.min(100, state.player.reputation - reputationPenalty)),
    },
  };
}
