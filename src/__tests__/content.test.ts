import { describe, expect, it } from 'vitest';

import { AIPattern, CommodityId, ShipModuleSlot } from '../shared/types';
import { ACHIEVEMENTS, COMMODITIES, ENEMIES, EVENTS, MODULES, SECTOR_NAMES, SHIPS } from '../content';
import type { EventOutcome, GameEvent } from '../shared/types';

describe('content integrity', () => {
  it('all commodities have unique ids', () => {
    const ids = COMMODITIES.map((commodity) => commodity.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all commodities have positive basePrice and weight', () => {
    COMMODITIES.forEach((commodity) => {
      expect(commodity.basePrice).toBeGreaterThan(0);
      expect(commodity.weight).toBeGreaterThan(0);
    });
  });

  it('all ships have at least three module slots', () => {
    SHIPS.forEach((ship) => {
      expect(ship.moduleSlots.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('all modules have valid slots and positive cost', () => {
    const validSlots = new Set(Object.values(ShipModuleSlot));
    MODULES.forEach((module) => {
      expect(validSlots.has(module.slot)).toBe(true);
      expect(module.cost).toBeGreaterThan(0);
    });
  });

  it('all enemies have positive hull and damage', () => {
    ENEMIES.forEach((enemy) => {
      expect(enemy.hull).toBeGreaterThan(0);
      expect(enemy.damage).toBeGreaterThan(0);
    });
  });

  it('all enemies have valid AI patterns', () => {
    const validPatterns = new Set(Object.values(AIPattern));
    ENEMIES.forEach((enemy) => {
      expect(validPatterns.has(enemy.aiPattern)).toBe(true);
    });
  });

  it('boss enemies are flagged as bosses', () => {
    ENEMIES.forEach((enemy) => {
      if (enemy.tier === 5) {
        expect(enemy.isBoss).toBe(true);
      }
    });
  });

  it('all events have at least two choices', () => {
    EVENTS.forEach((event) => {
      expect(event.choices.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('all event outcomes reference valid choice ids', () => {
    EVENTS.forEach((event: GameEvent) => {
      const choiceIds = new Set(event.choices.map((choice) => choice.id));
      const keys = event.outcomes instanceof Map ? Array.from(event.outcomes.keys()) : Object.keys(event.outcomes as Record<string, EventOutcome>);
      keys.forEach((choiceId) => {
        expect(choiceIds.has(choiceId)).toBe(true);
      });
    });
  });

  it('all achievements have unique ids', () => {
    const ids = ACHIEVEMENTS.map((achievement) => achievement.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('SECTOR_NAMES has at least 50 entries', () => {
    expect(SECTOR_NAMES.length).toBeGreaterThanOrEqual(50);
  });

  it('tier 5 enemies exist and are marked as bosses', () => {
    const tier5Enemies = ENEMIES.filter((enemy) => enemy.tier === 5);
    expect(tier5Enemies.length).toBeGreaterThan(0);
    tier5Enemies.forEach((enemy) => expect(enemy.isBoss).toBe(true));
  });

  it('every CommodityId value has a matching CommodityDef', () => {
    const commodityIds = new Set(COMMODITIES.map((commodity) => commodity.id));
    Object.values(CommodityId).forEach((id) => expect(commodityIds.has(id)).toBe(true));
  });
});
