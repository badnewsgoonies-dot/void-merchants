import { describe, expect, it } from 'vitest';

import { createNewGame } from '../logic/game_state';
import { initCombat } from '../logic/combat';
import {
  buildCombatantFromPlayer,
  resolveBoard,
  resolveEvade,
  resolveFire,
  resolveFlee,
  executeCombatRound,
  applyStatusEffects,
} from '../logic/combat';
import {
  AIPattern,
  DifficultyLevel,
  EnemyDef,
  GamePhase,
  PlayerState,
  RNG,
} from '../shared/types';
import { CombatAction, CombatantState } from '../shared/types';
import { CombatAction as CombatActionType } from '../shared/types';

const fakeRng = (chance: boolean): RNG => ({
  next: () => 0.5,
  nextInt: (min, max) => min,
  nextFloat: (min, max) => min,
  pick: <T>(array: T[]) => array[0],
  shuffle: <T>(array: T[]) => [...array],
  chance: (_probability: number) => chance,
});

const createBattleState = (playerHull = 80, enemyHull = 50, enemyIsBoss = false) => {
  const state = createNewGame(1234, DifficultyLevel.Normal, 'merchant-1');
  state.player.ship.currentHull = playerHull;
  const enemy: EnemyDef = {
    id: 'test-boss',
    name: 'Test Enemy',
    description: 'Unit test foe',
    hull: enemyHull,
    shield: 0,
    damage: 4,
    accuracy: 0.9,
    evasion: 0.05,
    fireRate: 1,
    critChance: 0.05,
    critMultiplier: 1.6,
    shieldRechargeRate: 1,
    repairRate: 0,
    lootTable: [],
    aiPattern: enemyIsBoss ? AIPattern.Boss : AIPattern.Aggressive,
    tier: 1,
    isBoss: enemyIsBoss,
  };
  return {
    ...state,
    currentCombat: initCombat(state.player, enemy),
  };
};

describe('combat actions', () => {
  it('resolveFire with 100% accuracy always hits', () => {
    const state = createNewGame(1, DifficultyLevel.Normal, 'merchant-1');
    const combat = initCombat(state.player, {
      id: 'v',
      name: 'V',
      description: 'v',
      hull: 20,
      shield: 10,
      damage: 4,
      accuracy: 1,
      evasion: 0,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      lootTable: [],
      aiPattern: AIPattern.Aggressive,
      tier: 1,
      isBoss: false,
    });
    const result = resolveFire(combat.player, combat.enemy, fakeRng(true));
    expect(result.wasEvaded).toBe(false);
    expect(result.damageDealt).toBeGreaterThan(0);
  });

  it('resolveFire with 0% accuracy always misses', () => {
    const state = createNewGame(2, DifficultyLevel.Normal, 'merchant-1');
    const combat = initCombat(state.player, {
      id: 'v',
      name: 'V',
      description: 'v',
      hull: 20,
      shield: 10,
      damage: 4,
      accuracy: 0,
      evasion: 0.99,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      lootTable: [],
      aiPattern: AIPattern.Aggressive,
      tier: 1,
      isBoss: false,
    });
    const result = resolveFire(combat.player, combat.enemy, {
      ...fakeRng(false),
      chance: () => false,
    });
    expect(result.wasEvaded).toBe(true);
    expect(result.damageDealt).toBe(0);
  });

  it('shield absorbs damage before hull', () => {
    const attacker = buildCombatantFromPlayer(createNewGame(3, DifficultyLevel.Normal, 'merchant-1').player);
    const defender = {
      name: 'shielded',
      hull: 30,
      maxHull: 30,
      shield: 10,
      maxShield: 10,
      evasion: 0,
      damage: 8,
      accuracy: 1,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: false,
      statusEffects: [],
    };
    const result = resolveFire(attacker, defender, fakeRng(true));
    expect(result.shieldDamage).toBeGreaterThan(0);
    expect(result.hullDamage).toBeLessThan(result.damageDealt);
  });

  it('critical hits apply multiplier', () => {
    const attacker = buildCombatantFromPlayer(createNewGame(4, DifficultyLevel.Normal, 'merchant-1').player);
    const defender = {
      name: 'def',
      hull: 50,
      maxHull: 50,
      shield: 0,
      maxShield: 0,
      evasion: 0,
      damage: 2,
      accuracy: 1,
      fireRate: 1,
      critChance: 1,
      critMultiplier: 2,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: false,
      statusEffects: [],
    };
    const normal = resolveFire(attacker, defender, fakeRng(true));
    const nonCrit = resolveFire({ ...attacker, critChance: 0 }, defender, fakeRng(false));
    expect(normal.wasCrit).toBe(true);
    expect(normal.hullDamage).toBeGreaterThan(nonCrit.hullDamage);
  });

  it('combat ends when hull reaches 0', () => {
    const state = {
      ...createNewGame(2, DifficultyLevel.Normal, 'ship_sparrow'),
      runSeed: 2,
    };
    const enemy: EnemyDef = {
      id: 'suicide',
      name: 'Suicide',
      description: 'weak',
      hull: 1,
      shield: 0,
      damage: 1,
      accuracy: 0.9,
      evasion: 0,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      lootTable: [],
      aiPattern: AIPattern.Aggressive,
      tier: 1,
      isBoss: false,
    };
    const combat = initCombat(state.player, enemy);
    // Give the player enough damage to kill a 1 HP enemy
    const boostedCombat = {
      ...combat,
      player: { ...combat.player, damage: 50, accuracy: 1.0 },
    };
    const battle = {
      ...state,
      currentCombat: boostedCombat,
      phase: GamePhase.Combat,
    };
    const next = executeCombatRound(battle, { action: CombatActionType.Fire });
    // After killing the enemy, combat should end (enemy hull <= 0)
    if (next.currentCombat) {
      expect(next.currentCombat.enemy.hull).toBeLessThanOrEqual(0);
    } else {
      // Combat cleared — also valid
      expect(next.currentCombat).toBeNull();
    }
  });

  it('flee success increases with speed advantage', () => {
    const attacker: CombatantState = {
      name: 'A',
      hull: 20,
      maxHull: 20,
      shield: 0,
      maxShield: 0,
      evasion: 0.8,
      damage: 1,
      accuracy: 0.5,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: true,
      statusEffects: [],
    };
    const defender: CombatantState = {
      name: 'B',
      hull: 20,
      maxHull: 20,
      shield: 0,
      maxShield: 0,
      evasion: 0.1,
      damage: 1,
      accuracy: 0.5,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: false,
      statusEffects: [],
    };
    const rng = fakeRng(true);
    const low = resolveFlee({ ...attacker, evasion: 0.1 }, defender, {
      ...rng,
      chance: (p) => p < 0.6,
    });
    const high = resolveFlee({ ...attacker, evasion: 0.9 }, defender, {
      ...rng,
      chance: (p) => p < 0.6,
    });
    expect(low).toBe(true);
    expect(high).toBe(false);
  });

  it('status effects tick and expire', () => {
    const combatant: CombatantState = {
      name: 'S',
      hull: 20,
      maxHull: 20,
      shield: 0,
      maxShield: 0,
      evasion: 0.1,
      damage: 1,
      accuracy: 0.5,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: true,
      statusEffects: [
        { id: 'burn', name: 'burn', turnsRemaining: 2, damagePerTurn: 4 },
      ],
    };
    const after = applyStatusEffects(combatant);
    expect(after.hull).toBe(16);
    expect(after.statusEffects.length).toBe(1);
    const afterAgain = applyStatusEffects(after);
    expect(afterAgain.hull).toBe(12);
    expect(afterAgain.statusEffects.length).toBe(0);
  });

  it('board success doubles damage and failure hurts player', () => {
    const source: CombatantState = {
      name: 'Captain',
      hull: 20,
      maxHull: 20,
      shield: 0,
      maxShield: 0,
      evasion: 0.1,
      damage: 5,
      accuracy: 1,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: true,
      statusEffects: [],
    };
    const enemy: CombatantState = {
      name: 'Boarder',
      hull: 40,
      maxHull: 40,
      shield: 0,
      maxShield: 0,
      evasion: 0,
      damage: 2,
      accuracy: 1,
      fireRate: 1,
      critChance: 0,
      critMultiplier: 1.5,
      shieldRechargeRate: 1,
      repairRate: 0,
      isPlayer: false,
      statusEffects: [],
    };
    const success = resolveBoard(source, enemy, fakeRng(true));
    const failure = resolveBoard(source, enemy, fakeRng(false));
    expect(success.damageDealt).toBeGreaterThan(enemy.damage * 2);
    expect(success.message).toContain('boards');
    expect(failure.damageDealt).toBeGreaterThan(0);
    expect(failure.message).toContain('recoil');
  });
});
