import { ModuleStats, ShipModule, ShipModuleSlot } from '../shared/types';

const makeWeapon = (
  id: string,
  name: string,
  tier: number,
  description: string,
  stats: ModuleStats,
  cost: number,
): ShipModule => ({
  id,
  name,
  slot: ShipModuleSlot.Weapon,
  tier,
  description,
  stats,
  cost,
});

const makeShield = (
  id: string,
  name: string,
  tier: number,
  description: string,
  stats: ModuleStats,
  cost: number,
): ShipModule => ({
  id,
  name,
  slot: ShipModuleSlot.Shield,
  tier,
  description,
  stats,
  cost,
});

const makeEngine = (
  id: string,
  name: string,
  tier: number,
  description: string,
  stats: ModuleStats,
  cost: number,
): ShipModule => ({
  id,
  name,
  slot: ShipModuleSlot.Engine,
  tier,
  description,
  stats,
  cost,
});

const makeCargo = (
  id: string,
  name: string,
  tier: number,
  description: string,
  stats: ModuleStats,
  cost: number,
): ShipModule => ({
  id,
  name,
  slot: ShipModuleSlot.Cargo,
  tier,
  description,
  stats,
  cost,
});

const makeScanner = (
  id: string,
  name: string,
  tier: number,
  description: string,
  stats: ModuleStats,
  cost: number,
): ShipModule => ({
  id,
  name,
  slot: ShipModuleSlot.Scanner,
  tier,
  description,
  stats,
  cost,
});

const makeRepair = (
  id: string,
  name: string,
  tier: number,
  description: string,
  stats: ModuleStats,
  cost: number,
): ShipModule => ({
  id,
  name,
  slot: ShipModuleSlot.Repair,
  tier,
  description,
  stats,
  cost,
});

export const MODULES: ShipModule[] = [
  makeWeapon('wpn_pulse_1', 'Pulse Laser', 1, 'Reliable focused fire for early engagements.', {
    damage: 10,
    fireRate: 1.0,
    accuracy: 0.8,
  }, 100),
  makeWeapon(
    'wpn_scatter_1',
    'Scatter Cannon',
    1,
    'Short-range blasts spread across dense formations.',
    {
      damage: 15,
      fireRate: 0.7,
      accuracy: 0.6,
      critChance: 0.2,
    },
    120,
  ),
  makeWeapon('wpn_beam_2', 'Beam Array', 2, 'Continuous beam that burns through light armor.', {
    damage: 20,
    fireRate: 1.2,
    accuracy: 0.85,
  }, 250),
  makeWeapon(
    'wpn_torpedo_2',
    'Torpedo Launcher',
    2,
    'Heavy rounds arc toward priority targets.',
    {
      damage: 35,
      fireRate: 0.5,
      accuracy: 0.7,
      critMultiplier: 2.5,
    },
    300,
  ),
  makeWeapon(
    'wpn_void_3',
    'Void Cannon',
    3,
    'A forbidden barrel that tears open unstable fields.',
    {
      damage: 50,
      fireRate: 0.8,
      accuracy: 0.9,
      critChance: 0.15,
    },
    600,
  ),
  makeWeapon('wpn_shard_1', 'Shard Cannon', 1, 'Burst of micro-shards for close skirmishes.', {
    damage: 12,
    fireRate: 0.9,
    accuracy: 0.78,
  }, 130),
  makeWeapon(
    'wpn_plasma_burst_2',
    'Plasma Burst',
    2,
    'Overheated bursts that ignite systems on contact.',
    {
      damage: 24,
      fireRate: 0.95,
      accuracy: 0.82,
      critChance: 0.05,
    },
    280,
  ),
  makeWeapon(
    'wpn_rail_lance_3',
    'Rail Lance',
    3,
    'Electromagnetic lance with armor-piercing velocity.',
    {
      damage: 58,
      fireRate: 0.7,
      accuracy: 0.92,
      critChance: 0.2,
      critMultiplier: 3,
    },
    680,
  ),
  makeShield(
    'shd_barrier_1',
    'Basic Barrier',
    1,
    'A simple deflector matrix that soaks light fire.',
    {
      shieldCapacity: 20,
      shieldRechargeRate: 2,
    },
    80,
  ),
  makeShield(
    'shd_reflective_2',
    'Reflective Shield',
    2,
    'Polished surfaces bounce laser waste into space.',
    {
      shieldCapacity: 40,
      shieldRechargeRate: 3,
    },
    200,
  ),
  makeShield('shd_void_aegis_3', 'Void Aegis', 3, 'Phase-tuned barrier woven through vacuum rips.', {
    shieldCapacity: 80,
    shieldRechargeRate: 5,
  }, 500),
  makeShield(
    'shd_field_1',
    'Distributed Field Generator',
    1,
    'Adds extra shield routing to spread incoming spikes.',
    {
      shieldCapacity: 18,
      shieldRechargeRate: 2,
      accuracy: 0.02,
    },
    95,
  ),
  makeShield(
    'shd_adaptive_2',
    'Adaptive Shield Mesh',
    2,
    'AI-tuned barriers react to enemy signatures.',
    {
      shieldCapacity: 48,
      shieldRechargeRate: 3,
      accuracy: 0.04,
    },
    230,
  ),
  makeShield(
    'shd_magnetic_3',
    'Magnetic Bastion',
    3,
    'Magnetic hardening extends effective uptime under pressure.',
    {
      shieldCapacity: 90,
      shieldRechargeRate: 6,
      accuracy: 0.06,
    },
    620,
  ),
  makeEngine(
    'eng_ion_1',
    'Ion Drive',
    1,
    'Dependable drives with fast spool-up for short bursts.',
    {
      speed: 3,
      evasion: 5,
    },
    100,
  ),
  makeEngine(
    'eng_plasma_2',
    'Plasma Thruster',
    2,
    'Higher thrust with tighter steering controls.',
    {
      speed: 5,
      evasion: 10,
    },
    250,
  ),
  makeEngine(
    'eng_void_shift_3',
    'Void Shift',
    3,
    'Inertial folding lets this vessel phase through routine vectors.',
    {
      speed: 8,
      evasion: 18,
    },
    550,
  ),
  makeEngine(
    'eng_grav_1',
    'Graviteer Engine',
    1,
    'Counterweights improve course correction on heavy routes.',
    {
      speed: 4,
      evasion: 3,
    },
    115,
  ),
  makeEngine(
    'eng_reactor_2',
    'Reactor Overdrive',
    2,
    'Aggressive thrust profile with heat tradeoffs.',
    {
      speed: 6,
      evasion: 9,
    },
    285,
  ),
  makeEngine(
    'eng_horizon_3',
    'Horizon Drive',
    3,
    'Space-time tuned jump arcs deliver dangerous top-end speed.',
    {
      speed: 9,
      evasion: 16,
    },
    640,
  ),
  makeCargo(
    'cgo_pod_1',
    'Cargo Pod',
    1,
    'Standard expandable pod suitable for mixed cargo.',
    {
      cargoSpace: 10,
    },
    60,
  ),
  makeCargo(
    'cgo_compressed_2',
    'Compressed Hold',
    2,
    'Compression rigs pack dense materials efficiently.',
    {
      cargoSpace: 20,
    },
    150,
  ),
  makeCargo(
    'cgo_locker_3',
    'Dimensional Locker',
    3,
    'Pocket-space storage vault for critical hauls.',
    {
      cargoSpace: 35,
    },
    400,
  ),
  makeCargo(
    'cgo_expanded_1',
    'Expanded Pod',
    1,
    'A budget pod with slightly better stowage geometry.',
    {
      cargoSpace: 8,
    },
    75,
  ),
  makeCargo(
    'cgo_modular_2',
    'Modular Hold',
    2,
    'Interchangeable bins optimize bulky supply runs.',
    {
      cargoSpace: 22,
    },
    165,
  ),
  makeCargo(
    'cgo_void_vault_3',
    'Void Vault',
    3,
    'Reinforced cargo lattice limits theft and impact loss.',
    {
      cargoSpace: 40,
    },
    450,
  ),
  makeScanner(
    'scn_short_1',
    'Short Range Scanner',
    1,
    'Reveals threats near your jump lane.',
    {
      scanRange: 1,
    },
    80,
  ),
  makeScanner('scn_deep_2', 'Deep Scanner', 2, 'Peers beyond fog banks for hidden hazards.', {
    scanRange: 2,
    accuracy: 0.05,
  }, 200),
  makeScanner('scn_void_eye_3', 'Void Eye', 3, 'High-latency crystal lens finds subtle signatures.', {
    scanRange: 3,
    accuracy: 0.1,
    critChance: 0.05,
  }, 450),
  makeScanner(
    'scn_drift_1',
    'Drift Mapper',
    1,
    'Maps micro-drift patterns that usually cost fuel.',
    {
      scanRange: 1,
      accuracy: 0.03,
    },
    90,
  ),
  makeScanner(
    'scn_lumen_2',
    'Lumen Scope',
    2,
    'Focused light scans reveal structural weakness in enemy hulls.',
    {
      scanRange: 2,
      accuracy: 0.08,
    },
    220,
  ),
  makeScanner(
    'scn_ghost_3',
    'Ghost Lidar',
    3,
    'Interprets spectral echoes to expose stealth signatures.',
    {
      scanRange: 3,
      accuracy: 0.14,
    },
    520,
  ),
  makeRepair(
    'rep_patch_1',
    'Patch Kit',
    1,
    'Quick field kit for emergency hull integrity repair.',
    {
      repairRate: 3,
    },
    70,
  ),
  makeRepair(
    'rep_nano_2',
    'Nano Repair',
    2,
    'Nanobots weave across fractures and maintain systems.',
    {
      repairRate: 6,
    },
    180,
  ),
  makeRepair(
    'rep_auto_doc_3',
    'Auto-Doc',
    3,
    'Autonomous medical rig that keeps crew stress low during duels.',
    {
      repairRate: 10,
    },
    420,
  ),
  makeRepair(
    'rep_field_medic_1',
    'Field Medic',
    1,
    'A basic medkit module with compact tool tray.',
    {
      repairRate: 4,
    },
    85,
  ),
  makeRepair(
    'rep_bioforge_2',
    'Bioforge Bandage',
    2,
    'Adaptive gels restore armor plating integrity faster than expected.',
    {
      repairRate: 7,
    },
    205,
  ),
  makeRepair(
    'rep_nullforge_3',
    'Nullforge Core',
    3,
    'Quantum field stitching rebuilds torn hull lattice in seconds.',
    {
      repairRate: 12,
    },
    470,
  ),
];
