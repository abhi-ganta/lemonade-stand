# Task: Foundation — Next.js Scaffold, Shared Types, Config, Test Runner

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`.

**Goal:** Stand up the Next.js project, add Vitest, and create the shared types (`lib/types.ts`) and default config (`lib/config.ts`) that every other task imports. This task has no game logic and no tests of its own beyond a smoke test — it exists purely to unblock everything else.

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts` (via `create-next-app`)
- Create: `lib/types.ts`
- Create: `lib/config.ts`
- Create: `vitest.config.ts`
- Create: `lib/config.test.ts`

**Interfaces:**
- Consumes: nothing (first task).
- Produces (exact names/types every later task relies on):

```ts
// lib/types.ts
export interface Resources {
  ice: number;
  cups: number;
  lemons: number;
  sugar: number;
}

export interface MilestoneDef {
  star: 1 | 2 | 3 | 4 | 5;
  capitalThreshold: number;
  unlockName: string;
  unlockDescription: string;
}

export interface GameConfig {
  startingCapital: number;
  startingResources: Resources;
  resourceUnitCost: Resources;
  recipePerCup: Resources;
  customerCountRange: [min: number, max: number];
  dayWindow: { startLabel: string; endLabel: string };
  milestones: MilestoneDef[]; // exactly 5 entries, ascending by star/threshold
}

export interface DayRecord {
  dayNumber: number;
  startingCapital: number;
  endingCapital: number;
  customersTotal: number;
  customersServed: number;
  cupsSold: number;
  revenue: number;
  resourceSpend: number;
  iceMelted: number;
  endedEarly: boolean;
}

export interface GameStats {
  daysSurvived: number;
  totalCupsSold: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  averagePricePerCup: number;
  starsEarned: number;
}

export type GameStatus = 'active' | 'won' | 'bankrupt';
export type DayPhase = 'buying' | 'pricing' | 'simulating' | 'settled';

export interface GameState {
  status: GameStatus;
  phase: DayPhase;
  day: number;
  capital: number;
  resources: Resources;
  currentPrice: number;
  todaysCustomerCount: number;
  todaysArrivalTimes: string[];
  todaysCustomerIndex: number;
  todaysCupsSold: number;
  todaysRevenue: number;
  todaysResourceSpend: number;
  starsEarned: number;
  dayHistory: DayRecord[];
}

export interface CustomerTickResult {
  customerIndex: number;
  arrivalTime: string;
  priceAtAttempt: number;
  purchased: boolean;
  outOfInventory: boolean;
}
```

```ts
// lib/config.ts
export const DEFAULT_CONFIG: GameConfig — see Step 3 below for exact values
```

- [ ] **Step 1: Scaffold the Next.js project**

Run in the repo root (`/Users/Abhi/Documents/lemonade-stand`):

```bash
npx create-next-app@latest . --typescript --app --eslint --no-tailwind --no-src-dir --import-alias "@/*" --use-npm
```

When prompted about a non-empty directory (the `docs/` folder already exists), confirm yes/continue.

- [ ] **Step 2: Add Vitest**

```bash
npm install -D vitest @vitejs/plugin-react
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
  },
});
```

Add to `package.json` `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: Create `lib/types.ts`**

Create the file with exactly the contents shown in the Interfaces section above (all seven exported types/interfaces, verbatim).

- [ ] **Step 4: Create `lib/config.ts` with concrete default values**

```ts
import { GameConfig } from './types';

export const DEFAULT_CONFIG: GameConfig = {
  startingCapital: 20,
  startingResources: { ice: 10, cups: 10, lemons: 10, sugar: 10 },
  resourceUnitCost: { ice: 0.05, cups: 0.10, lemons: 0.25, sugar: 0.10 },
  recipePerCup: { ice: 1, cups: 1, lemons: 1, sugar: 1 },
  customerCountRange: [10, 30],
  dayWindow: { startLabel: '8:00 AM', endLabel: '4:00 PM' },
  milestones: [
    { star: 1, capitalThreshold: 50, unlockName: 'Juicer Upgrade', unlockDescription: 'A faster juicer speeds up your morning prep.' },
    { star: 2, capitalThreshold: 100, unlockName: 'Fancy Sign', unlockDescription: 'A hand-painted sign catches more eyes.' },
    { star: 3, capitalThreshold: 200, unlockName: 'Roller Cart', unlockDescription: 'Trade the folding table for a proper cart.' },
    { star: 4, capitalThreshold: 400, unlockName: 'Corner Lot Location', unlockDescription: 'You snag the best corner in town.' },
    { star: 5, capitalThreshold: 800, unlockName: 'Lemonade Empire', unlockDescription: 'You did it. Total lemonade domination.' },
  ],
};
```

- [ ] **Step 5: Write a smoke test for the config**

```ts
// lib/config.test.ts
import { describe, it, expect } from 'vitest';
import { DEFAULT_CONFIG } from './config';

describe('DEFAULT_CONFIG', () => {
  it('has exactly 5 milestones in ascending star and threshold order', () => {
    expect(DEFAULT_CONFIG.milestones).toHaveLength(5);
    const stars = DEFAULT_CONFIG.milestones.map((m) => m.star);
    expect(stars).toEqual([1, 2, 3, 4, 5]);
    const thresholds = DEFAULT_CONFIG.milestones.map((m) => m.capitalThreshold);
    expect(thresholds).toEqual([...thresholds].sort((a, b) => a - b));
  });

  it('has positive starting capital and non-negative starting resources', () => {
    expect(DEFAULT_CONFIG.startingCapital).toBeGreaterThan(0);
    for (const value of Object.values(DEFAULT_CONFIG.startingResources)) {
      expect(value).toBeGreaterThanOrEqual(0);
    }
  });
});
```

- [ ] **Step 6: Run the test suite**

```bash
npx vitest run lib/config.test.ts
```

Expected: both tests PASS.

- [ ] **Step 7: Commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Next.js app, add Vitest, shared types and default config"
```
