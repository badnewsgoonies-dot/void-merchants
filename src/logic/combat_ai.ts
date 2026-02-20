import { AIPattern, CombatAction, CombatAction_t, CombatantState } from '@shared/types';
import { createRNG } from './rng';

const balancedRoll = (combatant: CombatantState, player: CombatantState, round: number): number => {
  const seed =
    combatant.name.length * 17 +
    player.name.length * 11 +
    Math.floor(combatant.hull + combatant.maxHull) +
    round * 23;
  return createRNG(seed >>> 0).next();
};

const hullPercent = (combatant: CombatantState): number =>
  combatant.maxHull <= 0 ? 0 : combatant.hull / combatant.maxHull;

export function chooseAction(
  enemy: CombatantState,
  player: CombatantState,
  pattern: AIPattern,
  round: number,
): CombatAction_t {
  const chance = balancedRoll(enemy, player, round);
  const percent = hullPercent(enemy);

  if (pattern === AIPattern.Aggressive) {
    return { action: CombatAction.Fire };
  }

  if (pattern === AIPattern.Defensive) {
    return percent < 0.4
      ? { action: CombatAction.Shield }
      : { action: CombatAction.Fire };
  }

  if (pattern === AIPattern.Balanced) {
    if (chance < 0.6) {
      return { action: CombatAction.Fire };
    }
    if (chance < 0.8) {
      return { action: CombatAction.Shield };
    }
    return { action: CombatAction.Evade };
  }

  if (pattern === AIPattern.Berserker) {
    return { action: CombatAction.Fire };
  }

  if (pattern === AIPattern.Coward) {
    if (percent < 0.3) {
      return { action: CombatAction.Flee };
    }
    return { action: chance < 0.6 ? CombatAction.Fire : CombatAction.Shield };
  }

  if (pattern === AIPattern.Boss) {
    if (percent < 0.2 && round % 3 === 0) {
      return { action: CombatAction.Special };
    }

    if (percent < 0.2) {
      return { action: CombatAction.Fire };
    }

    if (percent <= 0.5) {
      return round % 2 === 0
        ? { action: CombatAction.Fire }
        : { action: CombatAction.Shield };
    }

    if (chance < 0.6) {
      return { action: CombatAction.Fire };
    }

    if (chance < 0.8) {
      return { action: CombatAction.Shield };
    }

  return { action: CombatAction.Evade };
  }

  return { action: CombatAction.Fire };
}
