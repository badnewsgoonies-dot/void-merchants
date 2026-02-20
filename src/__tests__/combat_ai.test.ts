import { describe, expect, it } from 'vitest';

import { CombatantState, CombatAction, AIPattern, CombatAction_t, ShipModuleSlot } from '../shared/types';
import { chooseAction } from '../logic/combat_ai';

const combatant = (hp: number, max: number, evasion = 0.1): CombatantState => ({
  name: 'e',
  hull: hp,
  maxHull: max,
  shield: 0,
  maxShield: 0,
  evasion,
  damage: 1,
  accuracy: 0.5,
  fireRate: 1,
  critChance: 0,
  critMultiplier: 1.5,
  shieldRechargeRate: 1,
  repairRate: 0,
  isPlayer: false,
  statusEffects: [],
});

const player = combatant(100, 100);

describe('combat_ai', () => {
  it('aggressive always fires', () => {
    expect(chooseAction(combatant(100, 100), player, AIPattern.Aggressive, 1).action).toBe(CombatAction.Fire);
  });

  it('defensive shields on low hull', () => {
    expect(chooseAction(combatant(30, 100), player, AIPattern.Defensive, 1).action).toBe(CombatAction.Shield);
    expect(chooseAction(combatant(70, 100), player, AIPattern.Defensive, 1).action).toBe(CombatAction.Fire);
  });

  it('coward flees when low hull', () => {
    expect(chooseAction(combatant(20, 100), player, AIPattern.Coward, 1).action).toBe(CombatAction.Flee);
  });

  it('boss alternates phase behavior', () => {
    const actionHalf = chooseAction(combatant(60, 100), player, AIPattern.Boss, 1).action;
    expect([CombatAction.Fire, CombatAction.Shield, CombatAction.Evade]).toContain(actionHalf);

    const round1 = chooseAction(combatant(40, 100), player, AIPattern.Boss, 1).action;
    const round2 = chooseAction(combatant(40, 100), player, AIPattern.Boss, 2).action;
    expect(round1 === round2).not.toBe(true);

    const bossSpecial = chooseAction(combatant(15, 100), player, AIPattern.Boss, 3).action;
    expect(bossSpecial).toBe(CombatAction.Special);
  });
});
