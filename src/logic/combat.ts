import {
  AIPattern,
  CombatAction,
  CombatAction_t,
  CombatReward,
  CombatRoundResult,
  CombatState,
  CombatantState,
  CombatResult,
  CommodityId,
  EnemyDef,
  GamePhase,
  GameState,
  LogEntry,
  PlayerState,
  RNG,
  ShipModuleSlot,
  StatusEffect,
} from '@shared/types';
import { createRNG } from './rng';
import { chooseAction } from './combat_ai';
import { getCommodityDef } from './economy';
import { getCargoWeight } from './economy';
import { getModuleForSlot } from './ship';

export type { CombatAction, CombatantState };

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const cloneStatus = (status: StatusEffect): StatusEffect => ({ ...status });

const cloneCombatant = (combatant: CombatantState): CombatantState => ({
  ...combatant,
  statusEffects: combatant.statusEffects.map(cloneStatus),
});

const resolveStatusSum = (
  combatant: CombatantState,
  key: 'damageModifier' | 'evasionModifier' | 'shieldRechargeModifier',
): number =>
  combatant.statusEffects.reduce((sum, status) => sum + (status[key] ?? 0), 0);

const resolveDamageMultiplier = (combatant: CombatantState): number =>
  clamp(1 + resolveStatusSum(combatant, 'damageModifier'), 0.25, 5);

const resolveEvasion = (combatant: CombatantState): number =>
  clamp(combatant.evasion + resolveStatusSum(combatant, 'evasionModifier'), 0, 1);

const resolveShieldRecharge = (combatant: CombatantState): number =>
  clamp(combatant.shieldRechargeRate + resolveStatusSum(combatant, 'shieldRechargeModifier'), 0, 10);

const applyDamage = (target: CombatantState, result: CombatResult): CombatantState => ({
  ...target,
  shield: Math.max(0, target.shield - result.shieldDamage),
  hull: Math.max(0, target.hull - result.hullDamage),
});

const missResult = (source: CombatantState, target: CombatantState, message: string): CombatResult => ({
  damageDealt: 0,
  damageBlocked: 0,
  wasCrit: false,
  wasEvaded: true,
  hullDamage: 0,
  shieldDamage: 0,
  message,
});

export function resolveFire(
  attacker: CombatantState,
  defender: CombatantState,
  rng: RNG,
): CombatResult {
  const chanceToHit = clamp(attacker.accuracy - resolveEvasion(defender), 0, 1);

  if (!rng.chance(chanceToHit)) {
    return missResult(attacker, defender, `${attacker.name} misses ${defender.name}.`);
  }

  const baseDamage = Math.max(1, Math.round(attacker.damage * attacker.fireRate));
  const isCrit = rng.chance(attacker.critChance);
  const crit = isCrit ? attacker.critMultiplier : 1;
  const outputDamage = Math.max(1, Math.round(baseDamage * resolveDamageMultiplier(attacker) * crit));
  const shieldDamage = Math.min(defender.shield, outputDamage);
  const hullDamage = outputDamage - shieldDamage;

  return {
    damageDealt: outputDamage,
    damageBlocked: shieldDamage,
    wasCrit: isCrit,
    wasEvaded: false,
    hullDamage,
    shieldDamage,
    message: `${attacker.name} strikes ${defender.name} for ${outputDamage} damage.`,
  };
}

export function resolveShield(combatant: CombatantState): CombatantState {
  const nextShield = Math.min(
    combatant.maxShield,
    combatant.shield + resolveShieldRecharge(combatant) * 2,
  );
  return {
    ...combatant,
    shield: nextShield,
  };
}

export function resolveEvade(combatant: CombatantState): CombatantState {
  const filtered = combatant.statusEffects.filter((status) => status.id !== 'combat-evade');
  const bonus = clamp(combatant.evasion * 0.5, 0, 1);

  return {
    ...combatant,
    statusEffects: [
      ...filtered,
      {
        id: 'combat-evade',
        name: 'Evasive Maneuvers',
        turnsRemaining: 1,
        evasionModifier: bonus,
      },
    ],
  };
}

export function resolveRepair(combatant: CombatantState): CombatantState {
  return {
    ...combatant,
    hull: Math.min(combatant.maxHull, combatant.hull + combatant.repairRate),
  };
}

export function resolveFlee(player: CombatantState, enemy: CombatantState, rng: RNG): boolean {
  const speedAdvantage = player.evasion - enemy.evasion;
  const chance = clamp(0.3 + speedAdvantage * 5, 0.05, 0.95);
  return rng.chance(chance);
}

export function resolveBoard(
  player: CombatantState,
  enemy: CombatantState,
  rng: RNG,
): CombatResult {
  if (!rng.chance(0.6)) {
    const selfDamage = Math.max(1, Math.round(player.damage * 0.8));
    const blocked = Math.min(player.shield, selfDamage);
    return {
      damageDealt: selfDamage,
      damageBlocked: blocked,
      wasCrit: false,
      wasEvaded: false,
      hullDamage: selfDamage - blocked,
      shieldDamage: blocked,
      message: `${player.name} fails a boarding attempt against ${enemy.name} and suffers recoil.`,
    };
  }

  const result = resolveFire({ ...player, damage: player.damage * 2 }, enemy, rng);
  return {
    ...result,
    message: `${player.name} boards ${enemy.name} for ${result.damageDealt} damage.`,
  };
}

export function buildCombatantFromPlayer(player: PlayerState): CombatantState {
  const moduleBonuses = player.ship.modules.reduce(
    (acc, module) => {
      if (!module) {
        return acc;
      }
      const stats = module.stats;
      return {
        damage: acc.damage + (stats.damage ?? 0),
        fireRate: acc.fireRate + (stats.fireRate ?? 0),
        accuracy: acc.accuracy + (stats.accuracy ?? 0),
        critChance: acc.critChance + (stats.critChance ?? 0),
        critMultiplier: acc.critMultiplier + (stats.critMultiplier ?? 0),
        shieldCapacity: acc.shieldCapacity + (stats.shieldCapacity ?? 0),
        shieldRechargeRate: acc.shieldRechargeRate + (stats.shieldRechargeRate ?? 0),
        evasion: acc.evasion + (stats.evasion ?? 0),
        speed: acc.speed + (stats.speed ?? 0),
        repairRate: acc.repairRate + (stats.repairRate ?? 0),
      };
    },
    {
      damage: 4,
      fireRate: 1,
      accuracy: 0.6,
      critChance: 0.03,
      critMultiplier: 1.25,
      shieldCapacity: 0,
      shieldRechargeRate: 0,
      evasion: 0,
      speed: 0,
      repairRate: 0,
    },
  );

  return {
    name: player.name,
    hull: player.ship.currentHull,
    maxHull: player.ship.maxHull,
    shield: player.ship.currentShield,
    maxShield: player.ship.maxShield,
    evasion: clamp(player.ship.evasion + moduleBonuses.evasion + moduleBonuses.speed * 0.05, 0.01, 0.95),
    damage: moduleBonuses.damage,
    accuracy: clamp(moduleBonuses.accuracy, 0.01, 1),
    fireRate: clamp(moduleBonuses.fireRate, 0.3, 4),
    critChance: clamp(moduleBonuses.critChance, 0, 1),
    critMultiplier: clamp(moduleBonuses.critMultiplier, 1.1, 4.5),
    shieldRechargeRate: clamp(
      moduleBonuses.shieldRechargeRate + player.ship.def.baseShield / 50,
      0.2,
      12,
    ),
    repairRate: clamp(moduleBonuses.repairRate, 0, 4),
    isPlayer: true,
    statusEffects: [],
  };
}

export function buildCombatantFromEnemy(enemy: EnemyDef): CombatantState {
  return {
    name: enemy.name,
    hull: enemy.hull,
    maxHull: enemy.hull,
    shield: enemy.shield,
    maxShield: enemy.shield,
    evasion: enemy.evasion,
    damage: enemy.damage,
    accuracy: clamp(enemy.accuracy, 0, 1),
    fireRate: clamp(enemy.fireRate, 0.5, 4),
    critChance: clamp(enemy.critChance, 0, 1),
    critMultiplier: clamp(enemy.critMultiplier, 1, 5),
    shieldRechargeRate: enemy.shieldRechargeRate,
    repairRate: enemy.repairRate,
    isPlayer: false,
    statusEffects: enemy.statusEffects
      ? enemy.statusEffects.map((status) => ({
          ...status,
        }))
      : [],
  };
}

export function initCombat(player: PlayerState, enemy: EnemyDef): CombatState {
  return {
    player: buildCombatantFromPlayer(player),
    enemy: buildCombatantFromEnemy(enemy),
    enemyDef: enemy,
    roundNumber: 1,
    log: [],
  };
}

export function generateCombatReward(enemy: EnemyDef, rng: RNG): CombatReward {
  const reward: CombatReward = {
    credits: 0,
    cargo: [],
    reputation: 0,
  };

  for (const entry of enemy.lootTable) {
    if (!rng.chance(entry.chance)) {
      continue;
    }

    const quantity = entry.quantity ?? rng.nextInt(entry.min ?? 1, entry.max ?? 1);
    if (entry.type === 'credits') {
      reward.credits += quantity;
      continue;
    }

    if (entry.type === 'cargo' && entry.id) {
      reward.cargo.push({
        commodityId: entry.id as CommodityId,
        quantity,
        purchasePrice: getCommodityDef(entry.id as CommodityId).basePrice,
      });
      continue;
    }

    if (entry.type === 'module') {
      const slots = [
        ShipModuleSlot.Weapon,
        ShipModuleSlot.Shield,
        ShipModuleSlot.Engine,
        ShipModuleSlot.Cargo,
        ShipModuleSlot.Repair,
        ShipModuleSlot.Scanner,
      ];
      reward.module = getModuleForSlot(rng.pick(slots), enemy.tier, rng);
    }
  }

  reward.reputation = rng.nextInt(0, Math.max(1, enemy.tier * 2));
  return reward;
}

export function applyStatusEffects(combatant: CombatantState): CombatantState {
  let hull = combatant.hull;
  const statusEffects: StatusEffect[] = [];

  for (const status of combatant.statusEffects) {
    if (status.damagePerTurn) {
      hull -= status.damagePerTurn;
    }

    const remaining = status.turnsRemaining - 1;
    if (remaining > 0) {
      statusEffects.push({ ...status, turnsRemaining: remaining });
    }
  }

  return {
    ...combatant,
    hull: Math.max(0, hull),
    statusEffects,
  };
}

const applyAction = (
  source: CombatantState,
  target: CombatantState,
  action: CombatAction_t,
  rng: RNG,
): { source: CombatantState; target: CombatantState; result: CombatResult; escaped: boolean } => {
  let sourceState = cloneCombatant(source);
  let targetState = cloneCombatant(target);
  let escaped = false;
  let result: CombatResult = missResult(sourceState, targetState, `${sourceState.name} waits.`);

  if (action.action === CombatAction.Fire) {
    result = resolveFire(sourceState, targetState, rng);
    targetState = applyDamage(targetState, result);
  } else if (action.action === CombatAction.Shield) {
    sourceState = resolveShield(sourceState);
    result = {
      ...missResult(sourceState, targetState, `${sourceState.name} raises shields.`),
      wasEvaded: false,
    };
  } else if (action.action === CombatAction.Evade) {
    sourceState = resolveEvade(sourceState);
    result = {
      ...missResult(sourceState, targetState, `${sourceState.name} prepares to evade.`),
      wasEvaded: false,
    };
  } else if (action.action === CombatAction.Repair) {
    sourceState = resolveRepair(sourceState);
    result = {
      ...missResult(sourceState, targetState, `${sourceState.name} repairs systems.`),
      wasEvaded: false,
    };
  } else if (action.action === CombatAction.Flee) {
    escaped = resolveFlee(sourceState, targetState, rng);
    result = {
      ...missResult(sourceState, targetState, `${sourceState.name} attempts to flee.`),
      wasEvaded: escaped,
    };
  } else if (action.action === CombatAction.Board) {
    result = resolveBoard(sourceState, targetState, rng);
    if (result.message.includes('recoil')) {
      sourceState = applyDamage(sourceState, result);
    } else {
      targetState = applyDamage(targetState, result);
    }
  } else if (action.action === CombatAction.Special) {
    result = resolveFire(
      {
        ...sourceState,
        damage: sourceState.damage * 1.6,
      },
      targetState,
      rng,
    );
    targetState = applyDamage(targetState, result);
  }

  return {
    source: sourceState,
    target: targetState,
    result,
    escaped,
  };
};

const applyCombatReward = (state: GameState, reward: CombatReward): GameState => {
  let cargo = [...state.player.cargo];

  for (const rewardItem of reward.cargo) {
    const existingIndex = cargo.findIndex((entry) => entry.commodityId === rewardItem.commodityId);
    if (existingIndex < 0) {
      cargo = [...cargo, { ...rewardItem }];
      continue;
    }

    const existing = cargo[existingIndex];
    const nextQuantity = existing.quantity + rewardItem.quantity;
    cargo[existingIndex] = {
      ...existing,
      quantity: nextQuantity,
      purchasePrice: ((existing.purchasePrice * existing.quantity) + (rewardItem.purchasePrice * rewardItem.quantity))
        / nextQuantity,
    };
  }

  const modules = [...state.player.ship.modules];
  if (reward.module) {
    const slotIndex = state.player.ship.def.moduleSlots.findIndex(
      (slot) => slot === reward.module?.slot,
    );
    if (slotIndex >= 0) {
      modules[slotIndex] = reward.module;
    }
  }

  return {
    ...state,
    player: {
      ...state.player,
      credits: state.player.credits + reward.credits,
      reputation: clamp(state.player.reputation + reward.reputation, -100, 100),
      cargo,
      ship: {
        ...state.player.ship,
        modules,
        cargoUsed: getCargoWeight(cargo),
      },
      enemiesDefeated: state.player.enemiesDefeated + 1,
      creditsEarned: state.player.creditsEarned + reward.credits,
    },
  };
};

const combatRoundLog = (
  state: GameState,
  round: number,
  playerAction: CombatAction_t,
  enemyAction: CombatAction_t,
  playerResult: CombatResult,
  enemyResult: CombatResult,
): GameState => ({
  ...state,
  log: [
    ...state.log,
    {
      turn: state.turnNumber,
      category: 'combat' as LogEntry['category'],
      message: `[Round ${round}] ${playerResult.message} ${enemyResult.message}`,
    },
  ],
});

export function executeCombatRound(state: GameState, playerAction: CombatAction_t): GameState {
  if (!state.currentCombat) {
    return state;
  }

  const combat = state.currentCombat;
  const rng = createRNG(
    state.runSeed + combat.roundNumber * 19 + state.turnNumber * 31 + Math.floor(state.player.ship.currentHull),
  );

  let player = cloneCombatant(combat.player);
  let enemy = cloneCombatant(combat.enemy);

  if (combat.enemyDef.aiPattern === AIPattern.Berserker && enemy.maxHull > 0) {
    const rageRatio = 1 - enemy.hull / enemy.maxHull;
    const filtered = enemy.statusEffects.filter((status) => status.id !== 'berserker-rage');
    enemy = {
      ...enemy,
      statusEffects: [
        ...filtered,
        {
          id: 'berserker-rage',
          name: 'Berserker Rage',
          turnsRemaining: 1,
          damageModifier: Math.max(0, rageRatio * 1.6),
        },
      ],
    };
  }

  const playerActionResult = applyAction(player, enemy, playerAction, rng);
  player = playerActionResult.source;
  enemy = playerActionResult.target;

  const enemyAction = playerActionResult.escaped
    ? { action: CombatAction.Flee }
    : chooseAction(enemy, player, combat.enemyDef.aiPattern, combat.roundNumber);

  let enemyActionResult = {
    source: enemy,
    target: player,
    result: missResult(enemy, player, `${enemy.name} waits.`),
    escaped: false,
  };

  if (!playerActionResult.escaped) {
    const next = applyAction(enemy, player, enemyAction, rng);
    enemy = next.source;
    player = next.target;
    enemyActionResult = next;
  }

  player = applyStatusEffects(player);
  enemy = applyStatusEffects(enemy);

  player = {
    ...player,
    shield: Math.min(player.maxShield, player.shield + resolveShieldRecharge(player) / 2),
  };
  enemy = {
    ...enemy,
    shield: Math.min(enemy.maxShield, enemy.shield + resolveShieldRecharge(enemy) / 2),
  };

  const playerWon = enemy.hull <= 0 && player.hull > 0;
  const playerLost = player.hull <= 0;
  const enemyEscaped = enemyActionResult.escaped ?? false;
  const combatOver = playerWon || playerLost || playerActionResult.escaped || enemyEscaped;

  let next = combatRoundLog(
    state,
    combat.roundNumber,
    playerAction,
    enemyAction,
    playerActionResult.result,
    enemyActionResult.result,
  );

  next = {
    ...next,
    player: {
      ...next.player,
      ship: {
        ...next.player.ship,
        currentHull: player.hull,
        currentShield: player.shield,
      },
    },
    log: [
      ...next.log,
      ...([
        `${player.hull <= 0 ? `${player.name} was destroyed.` : ''}${enemy.hull <= 0 ? `${enemy.name} was destroyed.` : ''}`.trim(),
      ]
        .filter((line) => line.length > 0)
        .map((line) => ({
          turn: next.turnNumber,
          category: 'combat' as LogEntry['category'],
          message: line,
        }))),
    ],
  };

  const roundResult: CombatRoundResult = {
    playerAction,
    enemyAction,
    playerResult: playerActionResult.result,
    enemyResult: enemyActionResult.result,
    playerState: player,
    enemyState: enemy,
    roundNumber: combat.roundNumber,
    combatOver,
    playerWon,
  };

  if (combatOver) {
    if (playerWon) {
      const reward = generateCombatReward(combat.enemyDef, rng);
      next = applyCombatReward(next, reward);
      next = {
        ...next,
        phase: GamePhase.SectorMap,
        currentCombat: null,
        victory: combat.enemyDef.isBoss ? true : next.victory,
        log: [
          ...next.log,
          {
            turn: next.turnNumber,
            category: 'combat',
            message: `${combat.enemyDef.name} defeated. Reward: +${reward.credits} credits, +${reward.reputation} rep.`,
          },
        ],
      };
    } else if (playerLost) {
      next = {
        ...next,
        phase: GamePhase.GameOver,
        currentCombat: null,
        gameOver: true,
      };
    } else {
      next = {
        ...next,
        phase: GamePhase.SectorMap,
        currentCombat: null,
      };
    }
  } else {
    next = {
      ...next,
      currentCombat: {
        ...combat,
        player,
        enemy,
        roundNumber: combat.roundNumber + 1,
        log: [...combat.log, roundResult],
      },
    };
  }

  return next;
}
