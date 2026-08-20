# Task: Purchase-Probability / Tick-Outcome Logic

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`.

**Goal:** A pure function that computes the probability a customer buys at a given price (the placeholder "physics" formula — deliberately simple per the spec), and a pure function that rolls a single customer tick outcome given inventory, the recipe, and the current price.

**Files:**
- Create: `lib/logic/probability.ts`
- Test: `lib/logic/probability.test.ts`

**Interfaces:**
- Consumes: `Resources` from `lib/types.ts`.
- Produces:

```ts
export function purchaseProbability(price: number): number; // clamped to [0.05, 0.95]
export function hasEnoughForOneCup(resources: Resources, recipePerCup: Resources): boolean;
export function rollCustomerOutcome(
  resources: Resources,
  recipePerCup: Resources,
  price: number,
  rng: () => number // injected RNG, 0 <= rng() < 1, for deterministic tests
): { purchased: boolean; outOfInventory: boolean };
```

If `hasEnoughForOneCup` is false, `rollCustomerOutcome` returns `{ purchased: false, outOfInventory: true }` without calling `rng()`. Otherwise it returns `outOfInventory: false` and `purchased = rng() < purchaseProbability(price)`.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/probability.test.ts
import { describe, it, expect } from 'vitest';
import { purchaseProbability, hasEnoughForOneCup, rollCustomerOutcome } from './probability';
import { Resources } from '../types';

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
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/probability.test.ts
```

Expected: FAIL with "Cannot find module './probability'".

- [ ] **Step 3: Implement `lib/logic/probability.ts`**

```ts
import { Resources } from '../types';

const BASE_PRICE = 2.0;
const BASE_PROBABILITY = 0.7;
const ELASTICITY = 0.15; // probability drop per $1 above BASE_PRICE
const MIN_PROBABILITY = 0.05;
const MAX_PROBABILITY = 0.95;

export function purchaseProbability(price: number): number {
  const raw = BASE_PROBABILITY - ELASTICITY * (price - BASE_PRICE);
  return Math.min(MAX_PROBABILITY, Math.max(MIN_PROBABILITY, raw));
}

export function hasEnoughForOneCup(resources: Resources, recipePerCup: Resources): boolean {
  return (Object.keys(recipePerCup) as (keyof Resources)[]).every(
    (key) => resources[key] >= recipePerCup[key]
  );
}

export function rollCustomerOutcome(
  resources: Resources,
  recipePerCup: Resources,
  price: number,
  rng: () => number
): { purchased: boolean; outOfInventory: boolean } {
  if (!hasEnoughForOneCup(resources, recipePerCup)) {
    return { purchased: false, outOfInventory: true };
  }
  const purchased = rng() < purchaseProbability(price);
  return { purchased, outOfInventory: false };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/probability.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/probability.ts lib/logic/probability.test.ts
git commit -m "feat: add purchase-probability formula and tick-outcome logic"
```

**Note for the README's deferred-scope list:** this formula is intentionally simple (linear price elasticity, no quality/hype/repeat-customer effects) — flagged in the spec as a placeholder, not tuned for playability.
