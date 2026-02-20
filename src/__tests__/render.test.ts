import { describe, expect, it } from 'vitest';

import { TEX } from '../render/TextureKeys';
import { TextureKey } from '../render/TextureKeys';
import {
  critConfig,
  explosionConfig,
  healConfig,
  jumpConfig,
  hullHitConfig,
  lootConfig,
  shieldHitConfig,
  thrusterConfig,
} from '../render/particles/ParticleConfigs';

describe('Particle config validation', () => {
  const configs = [explosionConfig, shieldHitConfig, hullHitConfig, thrusterConfig, healConfig, jumpConfig, lootConfig, critConfig];

  it('has positive count and lifespan', () => {
    configs.forEach((config) => {
      expect(config.count).toBeGreaterThan(0);
      expect(config.lifespan).toBeGreaterThan(0);
    });
  });

  it('has valid tint values', () => {
    configs.forEach((config) => {
      expect(typeof config.tint).toBe('number');
      expect(Number.isFinite(config.tint)).toBe(true);
      expect(config.tint).toBeGreaterThanOrEqual(0);
      expect(config.tint).toBeLessThanOrEqual(0xffffff);
    });
  });

  it('has valid speed min/max range', () => {
    configs.forEach((config) => {
      expect(config.speed.min).toBeLessThan(config.speed.max);
      expect(config.speed.min).toBeGreaterThanOrEqual(0);
    });
  });
});

describe('Texture key coverage', () => {
  const expectedKeys: TextureKey[] = [
    TEX.STARFIELD_BG,
    TEX.SHIP_SPARROW,
    TEX.SHIP_HAULER,
    TEX.SHIP_CORSAIR,
    TEX.SHIP_TITAN,
    TEX.ENEMY_DRONE,
    TEX.ENEMY_SCOUT,
    TEX.ENEMY_RAIDER,
    TEX.ENEMY_CAPTAIN,
    TEX.ENEMY_BOSS,
    TEX.SECTOR_TRADING,
    TEX.SECTOR_PIRATE,
    TEX.SECTOR_NEBULA,
    TEX.SECTOR_STATION,
    TEX.SECTOR_DERELICT,
    TEX.SECTOR_ASTEROID,
    TEX.SECTOR_VOID,
    TEX.SECTOR_BOSS,
    TEX.BUTTON_NORMAL,
    TEX.BUTTON_HOVER,
    TEX.BUTTON_DISABLED,
    TEX.BAR_HEALTH,
    TEX.BAR_SHIELD,
    TEX.BAR_FUEL,
    TEX.ICON_CREDITS,
    TEX.ICON_CARGO,
    TEX.ICON_FUEL,
    TEX.STAR_BG,
    TEX.COMMODITY_FOOD,
    TEX.COMMODITY_FUEL,
    TEX.COMMODITY_ORE,
    TEX.COMMODITY_ELECTRONICS,
    TEX.COMMODITY_WEAPONS,
    TEX.COMMODITY_MEDICINE,
    TEX.COMMODITY_LUXURIES,
    TEX.COMMODITY_CONTRABAND,
    TEX.COMMODITY_ARTIFACTS,
    TEX.COMMODITY_VOID_CRYSTALS,
  ];

  it('includes all expected textures', () => {
    const available = Object.values(TEX) as Array<TextureKey>;
    expectedKeys.forEach((key) => {
      expect(available.includes(key)).toBe(true);
    });
  });
});
