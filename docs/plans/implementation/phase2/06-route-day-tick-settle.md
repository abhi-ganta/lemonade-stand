# Task: Routes — `POST /api/day/tick` and `POST /api/day/settle`

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`, `phase1/02-probability-logic.md`, `phase1/03-milestone-logic.md`, `phase1/04-bankruptcy-logic.md`, `phase1/05-settle-logic.md`, `phase2/00-store.md`. These two routes share day-ending orchestration logic, so they're one task.

**Goal:** `tick` advances one customer and, when the day ends (either the last customer of the day has been processed, or a customer arrives to insufficient inventory), fully settles the day itself: ice melts, other resources carry over, a `DayRecord` is appended, win/bankrupt is re-checked, and `phase` returns to `'buying'` for the next day (`day` increments). `settle` is a defensive fallback: a no-op if the day is already settled (`phase === 'buying'`), or a forced early-settle if called while still `'simulating'` (e.g. the player chooses to close the stand early, or a tick response was missed).

**Files:**
- Create: `lib/dayOrchestration.ts`
- Create: `app/api/day/tick/route.ts`
- Create: `app/api/day/settle/route.ts`
- Test: `lib/dayOrchestration.test.ts`
- Test: `app/api/day/tick/route.test.ts`
- Test: `app/api/day/settle/route.test.ts`

**Interfaces:**
- Consumes: `rollCustomerOutcome`, `hasEnoughForOneCup` from `lib/logic/probability.ts`; `checkMilestones` from `lib/logic/milestones.ts`; `determineStatus` from `lib/logic/gameEnd.ts`; `settleDay` from `lib/logic/settle.ts`; `getState`, `setState`, `assertActive`, `assertPhase`, `GamePhaseError`, `GameStatusError` from `lib/store.ts`; `DEFAULT_CONFIG` from `lib/config.ts`; `GameState`, `CustomerTickResult`, `MilestoneDef` from `lib/types.ts`.
- Produces:

```ts
// lib/dayOrchestration.ts
export function settleCurrentDay(state: GameState, endedEarly: boolean): GameState;
```
`settleCurrentDay` computes `startingCapital` as the previous `DayRecord.endingCapital` (or `DEFAULT_CONFIG.startingCapital` if `dayHistory` is empty), calls `settleDay` with the day's tallies, appends the resulting `DayRecord`, resets `todaysResourceSpend` to 0, recomputes `status` via `determineStatus`, sets `phase: 'buying'`, and increments `day`.

- `POST /api/day/tick` (no body) →
  - `200 { tick: CustomerTickResult, state: GameState, newlyUnlockedMilestones: MilestoneDef[] }` on success.
  - `409 { error: string }` if `phase !== 'simulating'` or `status !== 'active'`.
- `POST /api/day/settle` (no body) →
  - `200 { state: GameState, settled: boolean }` — `settled: false` and unchanged state if already `phase === 'buying'`; `settled: true` and the freshly-settled state if it forced an early settle from `'simulating'`.
  - `409 { error: string }` if `phase` is neither `'simulating'` nor `'buying'`, or `status !== 'active'`.

- [ ] **Step 1: Write the failing test for `lib/dayOrchestration.ts`**

```ts
// lib/dayOrchestration.test.ts
import { describe, it, expect } from 'vitest';
import { settleCurrentDay } from './dayOrchestration';
import { resetGame, getState } from './store';
import { DEFAULT_CONFIG } from './config';

describe('settleCurrentDay', () => {
  it('melts ice, appends a DayRecord, resets per-day tallies, and advances to the next day', () => {
    resetGame();
    const state = {
      ...getState(),
      phase: 'simulating' as const,
      resources: { ice: 3, cups: 8, lemons: 4, sugar: 6 },
      capital: 35,
      todaysCustomerCount: 10,
      todaysCustomerIndex: 10,
      todaysCupsSold: 7,
      todaysRevenue: 17.5,
      todaysResourceSpend: 2.5,
    };

    const next = settleCurrentDay(state, false);

    expect(next.resources).toEqual({ ice: 0, cups: 8, lemons: 4, sugar: 6 });
    expect(next.phase).toBe('buying');
    expect(next.day).toBe(state.day + 1);
    expect(next.todaysResourceSpend).toBe(0);
    expect(next.dayHistory).toHaveLength(1);
    expect(next.dayHistory[0]).toEqual({
      dayNumber: state.day,
      startingCapital: DEFAULT_CONFIG.startingCapital,
      endingCapital: 35,
      customersTotal: 10,
      customersServed: 10,
      cupsSold: 7,
      revenue: 17.5,
      resourceSpend: 2.5,
      iceMelted: 3,
      endedEarly: false,
    });
  });

  it('uses the previous DayRecord endingCapital as the next startingCapital', () => {
    resetGame();
    const day1Settled = settleCurrentDay(
      { ...getState(), phase: 'simulating', capital: 50, todaysCustomerCount: 5, todaysCustomerIndex: 5 },
      false
    );
    const day2Settled = settleCurrentDay({ ...day1Settled, phase: 'simulating', capital: 70 }, true);
    expect(day2Settled.dayHistory[1].startingCapital).toBe(50);
    expect(day2Settled.dayHistory[1].endedEarly).toBe(true);
  });

  it('flips status to bankrupt when settling leaves 0 capital and no resources for a cup', () => {
    resetGame();
    const next = settleCurrentDay(
      { ...getState(), phase: 'simulating', capital: 0, resources: { ice: 0, cups: 0, lemons: 0, sugar: 0 } },
      true
    );
    expect(next.status).toBe('bankrupt');
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

```bash
npx vitest run lib/dayOrchestration.test.ts
```

Expected: FAIL with "Cannot find module './dayOrchestration'".

- [ ] **Step 3: Implement `lib/dayOrchestration.ts`**

```ts
import { GameState } from './types';
import { DEFAULT_CONFIG } from './config';
import { settleDay } from './logic/settle';
import { determineStatus } from './logic/gameEnd';

export function settleCurrentDay(state: GameState, endedEarly: boolean): GameState {
  const startingCapital =
    state.dayHistory.length > 0
      ? state.dayHistory[state.dayHistory.length - 1].endingCapital
      : DEFAULT_CONFIG.startingCapital;

  const { resources, record } = settleDay({
    dayNumber: state.day,
    startingCapital,
    endingCapital: state.capital,
    resources: state.resources,
    customersTotal: state.todaysCustomerCount,
    customersServed: state.todaysCustomerIndex,
    cupsSold: state.todaysCupsSold,
    revenue: state.todaysRevenue,
    resourceSpend: state.todaysResourceSpend,
    endedEarly,
  });

  const status = determineStatus(
    state.capital,
    resources,
    DEFAULT_CONFIG.recipePerCup,
    state.starsEarned,
    state.status
  );

  return {
    ...state,
    resources,
    status,
    phase: 'buying',
    day: state.day + 1,
    todaysResourceSpend: 0,
    dayHistory: [...state.dayHistory, record],
  };
}
```

- [ ] **Step 4: Run it to verify it passes**

```bash
npx vitest run lib/dayOrchestration.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Write the failing tests for `app/api/day/tick/route.ts`**

```ts
// app/api/day/tick/route.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

afterEach(() => {
  vi.restoreAllMocks();
});

function inSimulatingPhase(overrides: Partial<ReturnType<typeof getState>> = {}) {
  resetGame();
  setState({
    ...getState(),
    phase: 'simulating',
    resources: { ice: 5, cups: 5, lemons: 5, sugar: 5 },
    currentPrice: 2,
    todaysCustomerCount: 3,
    todaysArrivalTimes: ['9:00 AM', '10:00 AM', '11:00 AM'],
    todaysCustomerIndex: 0,
    ...overrides,
  });
}

describe('POST /api/day/tick', () => {
  it('records a purchase and increments tallies when the roll is a sale', async () => {
    inSimulatingPhase();
    vi.spyOn(Math, 'random').mockReturnValue(0); // always buys (0 < any positive probability)

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tick.purchased).toBe(true);
    expect(body.tick.arrivalTime).toBe('9:00 AM');
    expect(body.state.todaysCupsSold).toBe(1);
    expect(body.state.todaysRevenue).toBe(2);
    expect(body.state.resources.ice).toBe(4);
    expect(body.state.todaysCustomerIndex).toBe(1);
  });

  it('records a walk-away without changing inventory when the roll misses', async () => {
    inSimulatingPhase();
    vi.spyOn(Math, 'random').mockReturnValue(0.999);

    const response = await POST();
    const body = await response.json();

    expect(body.tick.purchased).toBe(false);
    expect(body.state.resources.ice).toBe(5);
    expect(body.state.todaysCustomerIndex).toBe(1);
  });

  it('auto-settles the day when the last customer has been processed', async () => {
    inSimulatingPhase({ todaysCustomerCount: 1, todaysArrivalTimes: ['9:00 AM'], todaysCustomerIndex: 0 });
    vi.spyOn(Math, 'random').mockReturnValue(0.999);

    const response = await POST();
    const body = await response.json();

    expect(body.state.phase).toBe('buying');
    expect(body.state.dayHistory).toHaveLength(1);
    expect(body.state.dayHistory[0].endedEarly).toBe(false);
  });

  it('auto-settles the day early when inventory runs out', async () => {
    inSimulatingPhase({ resources: { ice: 0, cups: 5, lemons: 5, sugar: 5 } });

    const response = await POST();
    const body = await response.json();

    expect(body.tick.outOfInventory).toBe(true);
    expect(body.tick.purchased).toBe(false);
    expect(body.state.phase).toBe('buying');
    expect(body.state.dayHistory[0].endedEarly).toBe(true);
  });

  it('surfaces newly unlocked milestones when a sale crosses a threshold', async () => {
    resetGame();
    setState({
      ...getState(),
      phase: 'simulating',
      capital: DEFAULT_CONFIG.milestones[0].capitalThreshold - 1,
      currentPrice: 2,
      resources: { ice: 5, cups: 5, lemons: 5, sugar: 5 },
      todaysCustomerCount: 1,
      todaysArrivalTimes: ['9:00 AM'],
      todaysCustomerIndex: 0,
    });
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const response = await POST();
    const body = await response.json();

    expect(body.newlyUnlockedMilestones).toEqual([DEFAULT_CONFIG.milestones[0]]);
    expect(body.state.starsEarned).toBe(1);
  });

  it('rejects ticking while not in the simulating phase', async () => {
    resetGame();
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
```

- [ ] **Step 6: Run it to verify it fails**

```bash
npx vitest run app/api/day/tick/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 7: Implement `app/api/day/tick/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { rollCustomerOutcome } from '@/lib/logic/probability';
import { checkMilestones } from '@/lib/logic/milestones';
import { determineStatus } from '@/lib/logic/gameEnd';
import { settleCurrentDay } from '@/lib/dayOrchestration';
import { DEFAULT_CONFIG } from '@/lib/config';
import { CustomerTickResult } from '@/lib/types';

export async function POST() {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['simulating']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  const customerIndex = state.todaysCustomerIndex;
  const arrivalTime = state.todaysArrivalTimes[customerIndex];
  const outcome = rollCustomerOutcome(state.resources, DEFAULT_CONFIG.recipePerCup, state.currentPrice, Math.random);

  const tick: CustomerTickResult = {
    customerIndex,
    arrivalTime,
    priceAtAttempt: state.currentPrice,
    purchased: outcome.purchased,
    outOfInventory: outcome.outOfInventory,
  };

  if (outcome.outOfInventory) {
    const settled = settleCurrentDay(state, true);
    setState(settled);
    return NextResponse.json({ tick, state: settled, newlyUnlockedMilestones: [] }, { status: 200 });
  }

  let resources = state.resources;
  let capital = state.capital;
  let todaysCupsSold = state.todaysCupsSold;
  let todaysRevenue = state.todaysRevenue;

  if (outcome.purchased) {
    resources = {
      ice: resources.ice - DEFAULT_CONFIG.recipePerCup.ice,
      cups: resources.cups - DEFAULT_CONFIG.recipePerCup.cups,
      lemons: resources.lemons - DEFAULT_CONFIG.recipePerCup.lemons,
      sugar: resources.sugar - DEFAULT_CONFIG.recipePerCup.sugar,
    };
    capital += state.currentPrice;
    todaysCupsSold += 1;
    todaysRevenue += state.currentPrice;
  }

  const { newlyUnlocked, starsEarned } = checkMilestones(capital, DEFAULT_CONFIG.milestones, state.starsEarned);
  const status = determineStatus(capital, resources, DEFAULT_CONFIG.recipePerCup, starsEarned, state.status);

  const afterTick = {
    ...state,
    resources,
    capital,
    todaysCupsSold,
    todaysRevenue,
    todaysCustomerIndex: customerIndex + 1,
    starsEarned,
    status,
  };

  if (afterTick.todaysCustomerIndex >= afterTick.todaysCustomerCount) {
    const settled = settleCurrentDay(afterTick, false);
    setState(settled);
    return NextResponse.json({ tick, state: settled, newlyUnlockedMilestones: newlyUnlocked }, { status: 200 });
  }

  setState(afterTick);
  return NextResponse.json({ tick, state: afterTick, newlyUnlockedMilestones: newlyUnlocked }, { status: 200 });
}
```

- [ ] **Step 8: Run it to verify it passes**

```bash
npx vitest run app/api/day/tick/route.test.ts
```

Expected: all tests PASS.

- [ ] **Step 9: Write the failing tests for `app/api/day/settle/route.ts`**

```ts
// app/api/day/settle/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';

describe('POST /api/day/settle', () => {
  it('is a no-op when the day is already settled (phase is buying)', async () => {
    resetGame();
    const before = getState();
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settled).toBe(false);
    expect(body.state).toEqual(before);
  });

  it('force-settles an in-progress day when called during simulating', async () => {
    resetGame();
    setState({
      ...getState(),
      phase: 'simulating',
      resources: { ice: 2, cups: 5, lemons: 5, sugar: 5 },
      todaysCustomerCount: 10,
      todaysCustomerIndex: 4,
      todaysCupsSold: 3,
      todaysRevenue: 7.5,
    });

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settled).toBe(true);
    expect(body.state.phase).toBe('buying');
    expect(body.state.resources.ice).toBe(0);
    expect(body.state.dayHistory).toHaveLength(1);
    expect(body.state.dayHistory[0].endedEarly).toBe(true);
    expect(body.state.dayHistory[0].customersServed).toBe(4);
  });

  it('rejects settling once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'bankrupt' });
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
```

- [ ] **Step 10: Run it to verify it fails**

```bash
npx vitest run app/api/day/settle/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 11: Implement `app/api/day/settle/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { settleCurrentDay } from '@/lib/dayOrchestration';

export async function POST() {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['simulating', 'buying']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  if (state.phase === 'buying') {
    return NextResponse.json({ state, settled: false }, { status: 200 });
  }

  const endedEarly = state.todaysCustomerIndex < state.todaysCustomerCount;
  const settled = settleCurrentDay(state, endedEarly);
  setState(settled);

  return NextResponse.json({ state: settled, settled: true }, { status: 200 });
}
```

- [ ] **Step 12: Run it to verify it passes**

```bash
npx vitest run app/api/day/settle/route.test.ts
```

Expected: all tests PASS.

- [ ] **Step 13: Run the full test suite to check for regressions**

```bash
npx vitest run
```

Expected: all tests across the project PASS.

- [ ] **Step 14: Commit**

```bash
git add lib/dayOrchestration.ts lib/dayOrchestration.test.ts app/api/day/tick app/api/day/settle
git commit -m "feat: add POST /api/day/tick and POST /api/day/settle routes with day-settle orchestration"
```
