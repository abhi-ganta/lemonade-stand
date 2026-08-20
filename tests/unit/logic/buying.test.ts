import { describe, it, expect } from 'vitest';
import { calculateCost, canAfford, applyPurchase } from '@/lib/logic/buying';
import { Resources } from '@/lib/types';

const unitCost: Resources = { ice: 0.05, cups: 0.10, lemons: 0.25, sugar: 0.10 };
const resources: Resources = { ice: 5, cups: 5, lemons: 5, sugar: 5 };

describe('calculateCost', () => {
  it('sums quantity * unit cost across given resources', () => {
    expect(calculateCost({ ice: 10, lemons: 4 }, unitCost)).toBeCloseTo(10 * 0.05 + 4 * 0.25);
  });

  it('returns 0 for an empty purchase', () => {
    expect(calculateCost({}, unitCost)).toBe(0);
  });
});

describe('canAfford', () => {
  it('is true when cost is less than or equal to capital', () => {
    expect(canAfford(5, 5)).toBe(true);
    expect(canAfford(4.99, 5)).toBe(true);
  });

  it('is false when cost exceeds capital', () => {
    expect(canAfford(5.01, 5)).toBe(false);
  });
});

describe('applyPurchase', () => {
  it('adds purchased quantities to resources and deducts cost from capital', () => {
    const result = applyPurchase(resources, 10, { ice: 2, cups: 1 }, unitCost);
    expect(result.resources).toEqual({ ice: 7, cups: 6, lemons: 5, sugar: 5 });
    expect(result.cost).toBeCloseTo(2 * 0.05 + 1 * 0.10);
    expect(result.capital).toBeCloseTo(10 - result.cost);
  });

  it('does not mutate the input resources object', () => {
    const before = { ...resources };
    applyPurchase(resources, 10, { ice: 1 }, unitCost);
    expect(resources).toEqual(before);
  });

  it('throws if the purchase is not affordable', () => {
    expect(() => applyPurchase(resources, 0.01, { lemons: 1 }, unitCost)).toThrow('insufficient capital');
  });

  it('throws on a negative quantity', () => {
    expect(() => applyPurchase(resources, 10, { ice: -1 }, unitCost)).toThrow('invalid quantity');
  });

  it('throws on a non-finite quantity', () => {
    expect(() => applyPurchase(resources, 10, { ice: NaN }, unitCost)).toThrow('invalid quantity');
  });
});
