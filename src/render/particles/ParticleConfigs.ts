import { ParticleConfig } from '@shared/types';

export const explosionConfig: ParticleConfig = {
  count: 20,
  speed: { min: 120, max: 260 },
  scale: { start: 0.9, end: 0.05 },
  alpha: { start: 1, end: 0 },
  lifespan: 300,
  tint: 0xff7a00,
  angle: { min: 0, max: 360 },
};

export const shieldHitConfig: ParticleConfig = {
  count: 10,
  speed: { min: 40, max: 110 },
  scale: { start: 0.7, end: 0.1 },
  alpha: { start: 0.9, end: 0 },
  lifespan: 260,
  tint: 0x4aa3ff,
  angle: { min: 230, max: 310 },
};

export const hullHitConfig: ParticleConfig = {
  count: 15,
  speed: { min: 80, max: 180 },
  scale: { start: 0.8, end: 0.05 },
  alpha: { start: 1, end: 0 },
  lifespan: 240,
  tint: 0xff7a00,
  angle: { min: 180, max: 330 },
};

export const thrusterConfig: ParticleConfig = {
  count: 16,
  speed: { min: 20, max: 55 },
  scale: { start: 0.35, end: 0.05 },
  alpha: { start: 0.7, end: 0 },
  lifespan: 500,
  tint: 0xaaddff,
  angle: { min: 170, max: 190 },
  gravityY: 0,
};

export const healConfig: ParticleConfig = {
  count: 12,
  speed: { min: 18, max: 45 },
  scale: { start: 0.5, end: 0.05 },
  alpha: { start: 0.8, end: 0 },
  lifespan: 700,
  tint: 0x59ff7b,
  angle: { min: 260, max: 280 },
};

export const jumpConfig: ParticleConfig = {
  count: 18,
  speed: { min: 160, max: 220 },
  scale: { start: 0.6, end: 0.1 },
  alpha: { start: 1, end: 0.2 },
  lifespan: 360,
  tint: 0xa0f0ff,
  angle: { min: 0, max: 30 },
};

export const lootConfig: ParticleConfig = {
  count: 14,
  speed: { min: 20, max: 40 },
  scale: { start: 0.45, end: 0.15 },
  alpha: { start: 0.9, end: 0.2 },
  lifespan: 900,
  tint: 0xffd700,
  angle: { min: 250, max: 290 },
  gravityY: -20,
};

export const critConfig: ParticleConfig = {
  count: 25,
  speed: { min: 220, max: 420 },
  scale: { start: 1.1, end: 0.1 },
  alpha: { start: 1, end: 0 },
  lifespan: 280,
  tint: 0xff0000,
  angle: { min: 0, max: 360 },
};
