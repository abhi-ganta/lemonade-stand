# Task: Buying Logic — Cost Calculation & Validation

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md` (uses `Resources`, `GameConfig` from `lib/types.ts`).

**Goal:** Pure functions to compute the cost of a resource purchase and validate it against current capital, plus a function that applies a valid purchase to resources/capital.

**Files:**
- Create: `lib/logic/buying.ts`
- Test: `lib/logic/buying.test.ts`

**Interfaces:**
- Consumes: `Resources` from `lib/types.ts`.
- Produces (exact names/types later tasks — the `day/buy` route task — rely on):

```ts
export function calculateCost(quantities: Partial<Resources>, unitCost: Resources): number;
export function canAfford(cost: number, capital: number): boolean;
export function applyPurchase(
  resources: Resources,
  capital: number,
  quantities: Partial<Resources>,
  unitCost: Resources
): { resources: Resources; capital: number; cost: number };
```

`applyPurchase` throws an `Error('insufficient capital')` if the purchase isn't affordable, and throws `Error('invalid quantity')` if any quantity is negative or non-finite. It never mutates its input arguments (returns new objects).

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/buying.test.ts
import { describe, it, expect } from 'vitest';
import { calculateCost, canAfford, applyPurchase } from './buying';
import { Resources } from '../types';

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
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/buying.test.ts
```

Expected: FAIL with "Cannot find module './buying'" (file doesn't exist yet).

- [ ] **Step 3: Implement `lib/logic/buying.ts`**

```ts
import { Resources } from '../types';

export function calculateCost(quantities: Partial<Resources>, unitCost: Resources): number {
  let total = 0;
  for (const key of Object.keys(quantities) as (keyof Resources)[]) {
    total += (quantities[key] ?? 0) * unitCost[key];
  }
  return total;
}

export function canAfford(cost: number, capital: number): boolean {
  return cost <= capital;
}

export function applyPurchase(
  resources: Resources,
  capital: number,
  quantities: Partial<Resources>,
  unitCost: Resources
): { resources: Resources; capital: number; cost: number } {
  for (const value of Object.values(quantities)) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error('invalid quantity');
    }
  }

  const cost = calculateCost(quantities, unitCost);
  if (!canAfford(cost, capital)) {
    throw new Error('insufficient capital');
  }

  const nextResources: Resources = { ...resources };
  for (const key of Object.keys(quantities) as (keyof Resources)[]) {
    nextResources[key] += quantities[key] ?? 0;
  }

  return { resources: nextResources, capital: capital - cost, cost };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/buying.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/buying.ts lib/logic/buying.test.ts
git commit -m "feat: add buy cost calculation and validation logic"
```
