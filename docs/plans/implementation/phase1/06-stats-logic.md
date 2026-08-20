# Task: GameStats Derivation Logic

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`.

**Goal:** A pure function that derives `GameStats` from `dayHistory` plus current `starsEarned` — always recomputed, never hand-incremented, per the Global Constraints. Must handle the zero-days-played case without dividing by zero.

**Files:**
- Create: `lib/logic/stats.ts`
- Test: `lib/logic/stats.test.ts`

**Interfaces:**
- Consumes: `DayRecord`, `GameStats` from `lib/types.ts`.
- Produces:

```ts
export function deriveStats(dayHistory: DayRecord[], starsEarned: number): GameStats;
```

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/stats.test.ts
import { describe, it, expect } from 'vitest';
import { deriveStats } from './stats';
import { DayRecord } from '../types';

const day1: DayRecord = {
  dayNumber: 1, startingCapital: 20, endingCapital: 30,
  customersTotal: 10, customersServed: 10, cupsSold: 8,
  revenue: 20, resourceSpend: 5, iceMelted: 2, endedEarly: false,
};
const day2: DayRecord = {
  dayNumber: 2, startingCapital: 30, endingCapital: 48,
  customersTotal: 12, customersServed: 9, cupsSold: 9,
  revenue: 22.5, resourceSpend: 4, iceMelted: 1, endedEarly: true,
};

describe('deriveStats', () => {
  it('returns zeroed stats for an empty history without dividing by zero', () => {
    const stats = deriveStats([], 0);
    expect(stats).toEqual({
      daysSurvived: 0,
      totalCupsSold: 0,
      totalRevenue: 0,
      totalCost: 0,
      netProfit: 0,
      averagePricePerCup: 0,
      starsEarned: 0,
    });
  });

  it('sums cups, revenue, and cost across all days', () => {
    const stats = deriveStats([day1, day2], 2);
    expect(stats.daysSurvived).toBe(2);
    expect(stats.totalCupsSold).toBe(17);
    expect(stats.totalRevenue).toBeCloseTo(42.5);
    expect(stats.totalCost).toBeCloseTo(9);
  });

  it('computes net profit as revenue minus cost', () => {
    const stats = deriveStats([day1, day2], 2);
    expect(stats.netProfit).toBeCloseTo(33.5);
  });

  it('computes average price per cup as revenue divided by cups sold', () => {
    const stats = deriveStats([day1, day2], 2);
    expect(stats.averagePricePerCup).toBeCloseTo(42.5 / 17);
  });

  it('passes starsEarned through unchanged', () => {
    expect(deriveStats([day1], 3).starsEarned).toBe(3);
  });

  it('handles a history with zero cups sold without dividing by zero', () => {
    const zeroSalesDay: DayRecord = { ...day1, cupsSold: 0, revenue: 0 };
    const stats = deriveStats([zeroSalesDay], 0);
    expect(stats.averagePricePerCup).toBe(0);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/stats.test.ts
```

Expected: FAIL with "Cannot find module './stats'".

- [ ] **Step 3: Implement `lib/logic/stats.ts`**

```ts
import { DayRecord, GameStats } from '../types';

export function deriveStats(dayHistory: DayRecord[], starsEarned: number): GameStats {
  const totalCupsSold = dayHistory.reduce((sum, d) => sum + d.cupsSold, 0);
  const totalRevenue = dayHistory.reduce((sum, d) => sum + d.revenue, 0);
  const totalCost = dayHistory.reduce((sum, d) => sum + d.resourceSpend, 0);

  return {
    daysSurvived: dayHistory.length,
    totalCupsSold,
    totalRevenue,
    totalCost,
    netProfit: totalRevenue - totalCost,
    averagePricePerCup: totalCupsSold === 0 ? 0 : totalRevenue / totalCupsSold,
    starsEarned,
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/stats.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/stats.ts lib/logic/stats.test.ts
git commit -m "feat: add GameStats derivation logic"
```
