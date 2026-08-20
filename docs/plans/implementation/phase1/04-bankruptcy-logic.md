# Task: Bankruptcy / Win Detection Logic

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`.

**Goal:** Pure functions that decide whether the game has ended (bankrupt or won), per the spec's exact rule: bankrupt requires capital ≤ 0 **and** insufficient resources for even one more cup; win requires all 5 stars earned.

**Files:**
- Create: `lib/logic/gameEnd.ts`
- Test: `lib/logic/gameEnd.test.ts`

**Interfaces:**
- Consumes: `Resources`, `GameStatus` from `lib/types.ts`; `hasEnoughForOneCup` from `lib/logic/probability.ts` (Task `phase1/02-probability-logic.md` — reuse it rather than duplicating the inventory check).
- Produces:

```ts
export function isBankrupt(capital: number, resources: Resources, recipePerCup: Resources): boolean;
export function isWon(starsEarned: number): boolean;
export function determineStatus(
  capital: number,
  resources: Resources,
  recipePerCup: Resources,
  starsEarned: number,
  currentStatus: GameStatus
): GameStatus;
```

`determineStatus` is terminal-sticky: if `currentStatus` is already `'won'` or `'bankrupt'`, it returns `currentStatus` unchanged (a finished game never flips state). Otherwise it returns `'won'` if `isWon`, `'bankrupt'` if `isBankrupt`, else `'active'`. Win is checked before bankrupt (a player who wins on their very last cup should win, not bankrupt, even if capital is momentarily 0 mid-calculation).

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/gameEnd.test.ts
import { describe, it, expect } from 'vitest';
import { isBankrupt, isWon, determineStatus } from './gameEnd';
import { Resources } from '../types';

const recipe: Resources = { ice: 1, cups: 1, lemons: 1, sugar: 1 };

describe('isBankrupt', () => {
  it('is true when capital is 0 and resources cannot make another cup', () => {
    expect(isBankrupt(0, { ice: 0, cups: 3, lemons: 3, sugar: 3 }, recipe)).toBe(true);
  });

  it('is false when capital is 0 but resources CAN still make a cup', () => {
    expect(isBankrupt(0, { ice: 3, cups: 3, lemons: 3, sugar: 3 }, recipe)).toBe(false);
  });

  it('is false when capital is positive even with no resources', () => {
    expect(isBankrupt(5, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe)).toBe(false);
  });

  it('is true when capital is negative and resources are insufficient', () => {
    expect(isBankrupt(-1, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe)).toBe(true);
  });
});

describe('isWon', () => {
  it('is true only at 5 stars', () => {
    expect(isWon(5)).toBe(true);
    expect(isWon(4)).toBe(false);
  });
});

describe('determineStatus', () => {
  it('returns active when neither won nor bankrupt', () => {
    expect(determineStatus(10, { ice: 5, cups: 5, lemons: 5, sugar: 5 }, recipe, 2, 'active')).toBe('active');
  });

  it('returns won when 5 stars earned, even at 0 capital', () => {
    expect(determineStatus(0, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe, 5, 'active')).toBe('won');
  });

  it('returns bankrupt when broke and out of resources', () => {
    expect(determineStatus(0, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe, 2, 'active')).toBe('bankrupt');
  });

  it('is terminal-sticky: an already-finished game never changes status', () => {
    expect(determineStatus(1000, { ice: 10, cups: 10, lemons: 10, sugar: 10 }, recipe, 5, 'bankrupt')).toBe('bankrupt');
    expect(determineStatus(0, { ice: 0, cups: 0, lemons: 0, sugar: 0 }, recipe, 0, 'won')).toBe('won');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/gameEnd.test.ts
```

Expected: FAIL with "Cannot find module './gameEnd'".

- [ ] **Step 3: Implement `lib/logic/gameEnd.ts`**

```ts
import { Resources, GameStatus } from '../types';
import { hasEnoughForOneCup } from './probability';

export function isBankrupt(capital: number, resources: Resources, recipePerCup: Resources): boolean {
  return capital <= 0 && !hasEnoughForOneCup(resources, recipePerCup);
}

export function isWon(starsEarned: number): boolean {
  return starsEarned >= 5;
}

export function determineStatus(
  capital: number,
  resources: Resources,
  recipePerCup: Resources,
  starsEarned: number,
  currentStatus: GameStatus
): GameStatus {
  if (currentStatus === 'won' || currentStatus === 'bankrupt') {
    return currentStatus;
  }
  if (isWon(starsEarned)) return 'won';
  if (isBankrupt(capital, resources, recipePerCup)) return 'bankrupt';
  return 'active';
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/gameEnd.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/gameEnd.ts lib/logic/gameEnd.test.ts
git commit -m "feat: add bankruptcy and win detection logic"
```
