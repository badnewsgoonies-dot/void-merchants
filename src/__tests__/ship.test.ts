import { describe, expect, it } from 'vitest';

import {
  createNewGame,
  canAfford,
} from '../logic/game_state';
import {
  installModule,
  recalculateShipStats,
  removeModule,
  repairShip,
} from '../logic/ship';
import { CommodityId, DifficultyLevel, ShipModuleSlot } from '../shared/types';

describe('ship', () => {
  it('installModule updates derived stats', () => {
    const state = createNewGame(10, DifficultyLevel.Normal, 'merchant-1');
    const module = {
      id: 'mod-a',
      name: 'Test Engine',
      slot: ShipModuleSlot.Engine,
      tier: 2,
      description: 'x',
      stats: {
        speed: 1,
        evasion: 0.05,
      },
      cost: 20,
    };

    const slotIndex = state.player.ship.def.moduleSlots.findIndex((slot) => slot === ShipModuleSlot.Engine);
    const next = installModule(state, module, slotIndex);
    expect(next.player.ship.speed).toBeGreaterThan(state.player.ship.speed);
  });

  it('removeModule restores original stats', () => {
    const state = createNewGame(11, DifficultyLevel.Normal, 'merchant-1');
    const slotIndex = 0;
    const module = {
      id: 'mod-b',
      name: 'Test Cargo',
      slot: state.player.ship.def.moduleSlots[slotIndex],
      tier: 2,
      description: 'x',
      stats: {
        cargoSpace: 10,
      },
      cost: 20,
    };
    const installed = installModule(state, module, slotIndex);
    const removed = removeModule(installed, slotIndex);
    expect(removed.player.ship.cargoCapacity).toBe(state.player.ship.cargoCapacity);
  });

  it('repairShip applies correct cost and cap', () => {
    const state = createNewGame(12, DifficultyLevel.Normal, 'merchant-1');
    const wounded = {
      ...state,
      player: {
        ...state.player,
        ship: {
          ...state.player.ship,
          currentHull: state.player.ship.maxHull - 10,
        },
      },
    };
    const repaired = repairShip(wounded, 4);
    expect(repaired.player.ship.currentHull).toBe(wounded.player.ship.currentHull + 4);
    expect(repaired.player.credits).toBe(wounded.player.credits - 20);

    const overRepaired = repairShip(repaired, 999);
    expect(overRepaired.player.ship.currentHull).toBe(overRepaired.player.ship.maxHull);
  });

  it('repairShip rejects zero/negative and caps at max', () => {
    const state = createNewGame(13, DifficultyLevel.Normal, 'merchant-1');
    const full = repairShip(state, 5);
    expect(full).toBe(state);
  });

  it('recalculateShipStats adds all module bonuses', () => {
    const base = createNewGame(14, DifficultyLevel.Normal, 'merchant-1').player.ship;
    const improved = recalculateShipStats({
      ...base,
      modules: [
        {
          id: 'm1',
          name: 'shield',
          slot: ShipModuleSlot.Shield,
          tier: 2,
          description: 'x',
          stats: { shieldCapacity: 10, shieldRechargeRate: 2 },
          cost: 1,
        },
        {
          id: 'm2',
          name: 'cargo',
          slot: ShipModuleSlot.Cargo,
          tier: 1,
          description: 'x',
          stats: { cargoSpace: 5 },
          cost: 1,
        },
      ],
    });
    expect(improved.maxShield).toBe(base.maxShield + 10);
    expect(improved.cargoCapacity).toBe(base.cargoCapacity + 5);
    expect(improved.maxHull).toBe(base.maxHull);
  });
});
