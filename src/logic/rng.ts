import { RNG } from '@shared/types';

export function createRNG(seed: number): RNG {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t);
    const normalized = (t ^ (t >>> 14)) >>> 0;
    return normalized / 0x100000000;
  };

  const nextInt = (min: number, max: number): number => {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return lo + Math.floor(next() * (hi - lo + 1));
  };

  const nextFloat = (min: number, max: number): number => {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return lo + next() * (hi - lo);
  };

  const pick = <T>(array: T[]): T => {
    if (array.length === 0) {
      throw new Error('Cannot pick from empty array');
    }
    return array[nextInt(0, array.length - 1)];
  };

  const shuffle = <T>(array: T[]): T[] => {
    const nextArray = [...array];
    for (let index = nextArray.length - 1; index > 0; index -= 1) {
      const swap = nextInt(0, index);
      [nextArray[index], nextArray[swap]] = [nextArray[swap], nextArray[index]];
    }
    return nextArray;
  };

  const chance = (probability: number): boolean =>
    next() < Math.max(0, Math.min(1, probability));

  return {
    next,
    nextInt,
    nextFloat,
    pick,
    shuffle,
    chance,
  };
}
