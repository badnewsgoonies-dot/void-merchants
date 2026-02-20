import { describe, expect, it } from 'vitest';

import { createNewGame } from '../logic/game_state';
import { checkQuestCompletion, expireQuests, generateQuest } from '../logic/quest';
import { DifficultyLevel, RNG } from '../shared/types';

const makeRng = (value: number): RNG => ({
  next: () => value,
  nextInt: (min, max) => Math.floor((min + max) / 2),
  nextFloat: (min, max) => (min + max) / 2,
  pick: <T>(list: T[]) => list[0],
  shuffle: <T>(list: T[]) => [...list],
  chance: () => value > 0.5,
});

describe('quests', () => {
  it('generateQuest creates valid delivery quest', () => {
    const state = createNewGame(1, DifficultyLevel.Normal, 'merchant-1');
    const quest = generateQuest(state, makeRng(0.9));
    expect(quest.id).toContain('quest-');
    expect(quest.targetQuantity).toBeGreaterThan(0);
    expect(quest.turnsRemaining).toBeGreaterThanOrEqual(10);
    expect(quest.turnsRemaining).toBeLessThanOrEqual(20);
    if (quest.targetSectorId) {
      expect(quest.targetCommodity).toBeDefined();
      expect(quest.rewardCredits).toBeGreaterThanOrEqual(200);
    } else {
      expect(quest.targetCommodity).toBeUndefined();
      expect(quest.rewardReputation).toBeGreaterThan(0);
    }
  });

  it('checkQuestCompletion awards rewards', () => {
    const state = createNewGame(2, DifficultyLevel.Normal, 'merchant-1');
    const delivery = generateQuest(state, {
      ...makeRng(0.9),
      chance: () => true,
    });
    const withCargo = {
      ...state,
      player: {
        ...state.player,
        cargo: delivery.targetCommodity
          ? [
              {
                commodityId: delivery.targetCommodity,
                quantity: delivery.targetQuantity ?? 1,
                purchasePrice: 1,
              },
            ]
          : [],
      },
      sectorMap: {
        ...state.sectorMap,
        currentNodeId: delivery.targetSectorId ?? state.sectorMap.currentNodeId,
      },
    };
    const withQuest = {
      ...withCargo,
      player: {
        ...withCargo.player,
        activeQuests: [delivery],
      },
    };
    const completed = checkQuestCompletion(withQuest);
    const first = completed.player.activeQuests[0];
    expect(first.completed).toBe(true);
  });

  it('expireQuests removes expired and applies penalty', () => {
    const state = createNewGame(3, DifficultyLevel.Normal, 'merchant-1');
    const quest = generateQuest(state, {
      ...makeRng(0.4),
      chance: () => false,
      nextInt: () => 2,
    });
    const nearExpiry = {
      ...state,
      player: {
        ...state.player,
        activeQuests: [{ ...quest, turnsRemaining: 1, completed: false }],
      },
    };
    const expired = expireQuests(nearExpiry);
    expect(expired.player.activeQuests).toHaveLength(0);
    expect(expired.player.reputation).toBeLessThan(state.player.reputation);
  });
});
