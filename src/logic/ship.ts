import {
  GameState,
  ModuleStats,
  RNG,
  Ship,
  ShipModule,
  ShipModuleSlot,
} from '@shared/types';

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const zeroStats = (): ModuleStats => ({
  damage: 0,
  fireRate: 0,
  shieldCapacity: 0,
  shieldRechargeRate: 0,
  evasion: 0,
  speed: 0,
  cargoSpace: 0,
  scanRange: 0,
  repairRate: 0,
  accuracy: 0,
  critChance: 0,
  critMultiplier: 0,
});

export function recalculateShipStats(ship: Ship): Ship {
  let maxHull = ship.def.baseHull;
  let maxShield = ship.def.baseShield;
  let speed = ship.def.baseSpeed;
  let evasion = ship.def.baseEvasion;
  let cargoCapacity = ship.def.baseCargo;
  let repairRate = 0;

  for (const module of ship.modules) {
    if (!module) {
      continue;
    }
    const stats = { ...zeroStats(), ...module.stats };
    maxHull += 0;
    maxShield += stats.shieldCapacity ?? 0;
    speed += stats.speed ?? 0;
    evasion += stats.evasion ?? 0;
    cargoCapacity += stats.cargoSpace ?? 0;
    repairRate += stats.repairRate ?? 0;
  }

  return {
    ...ship,
    maxHull,
    currentHull: clamp(ship.currentHull, 0, maxHull),
    maxShield,
    currentShield: clamp(ship.currentShield, 0, maxShield),
    speed,
    evasion: clamp(evasion, 0, 0.95),
    cargoCapacity: Math.max(0, cargoCapacity),
    cargoUsed: clamp(ship.cargoUsed, 0, Math.max(0, cargoCapacity)),
    modules: ship.modules.map((module) => module),
  };
}

export function installModule(state: GameState, module: ShipModule, slotIndex: number): GameState {
  if (slotIndex < 0 || slotIndex >= state.player.ship.modules.length) {
    return state;
  }
  if (state.player.ship.def.moduleSlots[slotIndex] !== module.slot) {
    return state;
  }

  const modules = [...state.player.ship.modules];
  modules[slotIndex] = module;

  return {
    ...state,
    player: {
      ...state.player,
      ship: recalculateShipStats({
        ...state.player.ship,
        modules,
      }),
    },
  };
}

export function removeModule(state: GameState, slotIndex: number): GameState {
  if (slotIndex < 0 || slotIndex >= state.player.ship.modules.length) {
    return state;
  }

  const modules = [...state.player.ship.modules];
  if (!modules[slotIndex]) {
    return state;
  }
  modules[slotIndex] = null;

  return {
    ...state,
    player: {
      ...state.player,
      ship: recalculateShipStats({
        ...state.player.ship,
        modules,
      }),
    },
  };
}

export function repairShip(state: GameState, amount: number): GameState {
  if (amount <= 0) {
    return state;
  }

  const missing = state.player.ship.maxHull - state.player.ship.currentHull;
  if (missing <= 0) {
    return state;
  }

  const repaired = Math.min(amount, missing);
  const cost = repaired * 5;
  if (state.player.credits < cost) {
    return state;
  }

  return {
    ...state,
    player: {
      ...state.player,
      credits: state.player.credits - cost,
      creditsSpent: state.player.creditsSpent + cost,
      ship: {
        ...state.player.ship,
        currentHull: state.player.ship.currentHull + repaired,
      },
    },
  };
}

export function refuel(state: GameState, amount: number): GameState {
  if (amount <= 0) {
    return state;
  }

  const missing = state.player.fuelMax - state.player.fuelCurrent;
  if (missing <= 0) {
    return state;
  }

  const fueled = Math.min(missing, amount);
  const cost = fueled * 2;
  if (state.player.credits < cost) {
    return state;
  }

  return {
    ...state,
    player: {
      ...state.player,
      credits: state.player.credits - cost,
      creditsSpent: state.player.creditsSpent + cost,
      fuelCurrent: state.player.fuelCurrent + fueled,
    },
  };
}

export function getModuleForSlot(slot: ShipModuleSlot, tier: number, rng: RNG): ShipModule {
  const normalizedTier = Math.max(1, Math.min(5, Math.floor(tier)));
  const quality = (rng.next() * 0.2) + (normalizedTier * 0.2);
  const id = `module-${slot}-${normalizedTier}-${rng.nextInt(100, 999)}`;

  const weaponNames = ['Pulse Blaster', 'Ion Rail', 'Mag Cannon', 'Piercer'];
  const shieldNames = ['Aegis Wall', 'Void Skin', 'Reflex Field', 'Pulse Mesh'];
  const engineNames = ['Pulse Drive', 'Skimmer Core', 'Jump Burners', 'Impulse Array'];
  const cargoNames = ['Expanded Hold', 'Bulk Stack', 'Magnetic Vault', 'Containment Array'];
  const scannerNames = ['Long Range Scan', 'Signal Eye', 'Deep Net', 'Crystal Array'];
  const repairNames = ['Hullforge', 'Repair Bay', 'Med Workshop', 'Nano Clinic'];

  const createModule = (name: string, stats: ModuleStats): ShipModule => ({
    id,
    name,
    slot,
    tier: normalizedTier,
    description: `${name} Mk${normalizedTier} component`,
    stats,
    cost: 40 + normalizedTier * 35 + Math.floor(quality * 100),
  });

  if (slot === ShipModuleSlot.Weapon) {
    return createModule(
      rng.pick(weaponNames),
      {
        damage: normalizedTier + Math.round(rng.next() * 3),
        fireRate: 0.8 + normalizedTier * 0.05,
        accuracy: 0.02 + normalizedTier * 0.01,
        critChance: 0.02 + normalizedTier * 0.005,
        critMultiplier: 1.2 + 0.05 * normalizedTier,
      },
    );
  }

  if (slot === ShipModuleSlot.Shield) {
    return createModule(
      rng.pick(shieldNames),
      {
        shieldCapacity: 5 + normalizedTier * 2 + Math.floor(rng.next() * 3),
        shieldRechargeRate: 1 + normalizedTier * 0.4,
      },
    );
  }

  if (slot === ShipModuleSlot.Engine) {
    return createModule(
      rng.pick(engineNames),
      {
        speed: 0.45 + normalizedTier * 0.08,
        evasion: 0.01 + normalizedTier * 0.004,
      },
    );
  }

  if (slot === ShipModuleSlot.Cargo) {
    return createModule(
      rng.pick(cargoNames),
      {
        cargoSpace: 3 + normalizedTier + Math.floor(rng.next() * 3),
      },
    );
  }

  if (slot === ShipModuleSlot.Scanner) {
    return createModule(
      rng.pick(scannerNames),
      {
        accuracy: 0.01 + normalizedTier * 0.005,
        evasion: 0.01,
      },
    );
  }

  return createModule(
    rng.pick(repairNames),
    {
      repairRate: 0.6 + normalizedTier * 0.25,
    },
  );
}
