import { describe, expect, it } from 'vitest';

import { createRNG } from '../logic/rng';

describe('rng', () => {
  it('generates the same sequence for the same seed', () => {
    const one = createRNG(1234);
    const two = createRNG(1234);
    const seqA = Array.from({ length: 10 }, () => one.next());
    const seqB = Array.from({ length: 10 }, () => two.next());
    expect(seqA).toEqual(seqB);
  });

  it('nextInt stays within range', () => {
    const rng = createRNG(42);
    for (let i = 0; i < 1000; i += 1) {
      const value = rng.nextInt(10, 20);
      expect(value).toBeGreaterThanOrEqual(10);
      expect(value).toBeLessThanOrEqual(20);
    }
  });

  it('shuffle keeps all elements', () => {
    const rng = createRNG(7);
    const list = [1, 2, 3, 4, 5];
    const next = rng.shuffle(list);
    expect(next).toHaveLength(list.length);
    expect(next.sort()).toEqual(list.sort());
  });

  it('chance(0) and chance(1) behave as constants', () => {
    const rng = createRNG(1);
    expect(rng.chance(0)).toBe(false);
    expect(rng.chance(1)).toBe(true);
  });

  it('pick returns only from source array', () => {
    const rng = createRNG(3);
    const list = ['a', 'b', 'c', 'd'];
    const pick = rng.pick(list);
    expect(list).toContain(pick);
  });
});
