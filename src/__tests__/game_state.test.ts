import { describe, expect, it } from 'vitest';

import { checkDefeatCondition, checkVictoryCondition, createNewGame, moveToSector } from '../logic/game_state';
import { getConnectedSectors, generateSectorMap, getConnectedSectors as gs } from '../logic/map_generator';
import { DifficultyLevel, GamePhase, SectorType } from '../shared/types';

describe('game state', () => {
  it('createNewGame initializes valid state', () => {
    const state = createNewGame(1, DifficultyLevel.Normal, 'merchant-1');
    expect(state.phase).toBe(GamePhase.Station);
    expect(state.player.credits).toBe(500);
    expect(state.player.ship.modules).toHaveLength(state.player.ship.def.moduleSlots.length);
    expect(state.currentMarket).not.toBeNull();
  });

  it('moveToSector consumes fuel', () => {
    const state = createNewGame(2, DifficultyLevel.Normal, 'merchant-1');
    const start = state.sectorMap.nodes[0];
    const target = state.sectorMap.nodes.find((node) => start.connections.includes(node.id));
    expect(target).toBeDefined();
    if (!target) {
      throw new Error('target required');
    }
    const moved = moveToSector(state, target.id);
    expect(moved.player.fuelCurrent).toBe(state.player.fuelCurrent - 1);
    expect(moved.sectorMap.currentNodeId).toBe(target.id);
  });

  it('moveToSector fails for invalid connection', () => {
    const state = createNewGame(3, DifficultyLevel.Normal, 'merchant-1');
    const start = state.sectorMap.nodes[0];
    const unreachable = state.sectorMap.nodes.find((node) => !start.connections.includes(node.id));
    if (!unreachable) {
      throw new Error('all nodes must have at least one disconnected path at least in this sample');
    }
    const moved = moveToSector(state, unreachable.id);
    expect(moved).toBe(state);
    expect(moved.sectorMap.currentNodeId).toBe(start.id);
  });

  it('checkDefeatCondition detects no hull', () => {
    const state = createNewGame(4, DifficultyLevel.Normal, 'merchant-1');
    const destroyed = {
      ...state,
      player: {
        ...state.player,
        ship: {
          ...state.player.ship,
          currentHull: 0,
        },
      },
    };
    expect(checkDefeatCondition(destroyed).defeated).toBe(true);
    expect(checkDefeatCondition(destroyed).reason).toBe('Ship destroyed');
  });

  it('checkDefeatCondition detects stranded state', () => {
    const state = createNewGame(5, DifficultyLevel.Normal, 'merchant-1');
    const stranded = {
      ...state,
      player: {
        ...state.player,
        fuelCurrent: 0,
        cargo: [],
      },
    };
    expect(checkDefeatCondition(stranded).defeated).toBe(true);
    expect(checkDefeatCondition(stranded).reason).toBe('Stranded in space');
  });

  it('victory requires boss sector and boss defeated', () => {
    const map = generateSectorMap(10, 8, DifficultyLevel.Normal);
    const boss = map.nodes.find((node) => node.type === SectorType.Boss);
    const state = createNewGame(6, DifficultyLevel.Normal, 'merchant-1');
    const atBoss = {
      ...state,
      sectorMap: {
        ...state.sectorMap,
        currentNodeId: boss?.id ?? state.sectorMap.currentNodeId,
      },
      victory: true,
    };
    expect(checkVictoryCondition(atBoss)).toBe(true);
  });
});
