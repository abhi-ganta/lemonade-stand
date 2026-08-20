import { describe, it, expect } from 'vitest';
import { purchaseProbability, hasEnoughForOneCup, rollCustomerOutcome } from '@/lib/logic/probability';
import { Resources } from '@/lib/types';

const recipe: Resources = { ice: 1, cups: 1, lemons: 1, sugar: 1 };

describe('purchaseProbability', () => {
  it('is clamped to a maximum of 0.95 at very low price', () => {
    expect(purchaseProbability(0)).toBeLessThanOrEqual(0.95);
  });

  it('is clamped to a minimum of 0.05 at very high price', () => {
    expect(purchaseProbability(1000)).toBeCloseTo(0.05);
  });

  it('decreases as price increases', () => {
    expect(purchaseProbability(5)).toBeLessThan(purchaseProbability(1));
  });
});

describe('hasEnoughForOneCup', () => {
  it('is true when every resource meets the recipe requirement', () => {
    expect(hasEnoughForOneCup({ ice: 1, cups: 1, lemons: 1, sugar: 1 }, recipe)).toBe(true);
  });

  it('is false when any resource is short', () => {
    expect(hasEnoughForOneCup({ ice: 0, cups: 1, lemons: 1, sugar: 1 }, recipe)).toBe(false);
  });
});

describe('rollCustomerOutcome', () => {
  it('reports outOfInventory without rolling rng when a resource is short', () => {
    let rngCalled = false;
    const rng = () => {
      rngCalled = true;
      return 0;
    };
    const result = rollCustomerOutcome({ ice: 0, cups: 1, lemons: 1, sugar: 1 }, recipe, 2, rng);
    expect(result).toEqual({ purchased: false, outOfInventory: true });
    expect(rngCalled).toBe(false);
  });

  it('purchases when rng roll is below the price probability', () => {
    const result = rollCustomerOutcome({ ice: 5, cups: 5, lemons: 5, sugar: 5 }, recipe, 1, () => 0);
    expect(result).toEqual({ purchased: true, outOfInventory: false });
  });

  it('does not purchase when rng roll is above the price probability', () => {
    const result = rollCustomerOutcome({ ice: 5, cups: 5, lemons: 5, sugar: 5 }, recipe, 1, () => 0.999);
    expect(result).toEqual({ purchased: false, outOfInventory: false });
  });
});
