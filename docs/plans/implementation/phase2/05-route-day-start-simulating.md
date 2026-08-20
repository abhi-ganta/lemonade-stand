# Task: Route — `POST /api/day/start-simulating`

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`, `phase1/07-arrivals-logic.md`, `phase2/00-store.md`.

**Goal:** API route that transitions `buying`/`pricing` → `simulating`: rolls the day's customer count from `DEFAULT_CONFIG.customerCountRange` and pre-generates `todaysArrivalTimes` via `generateArrivalTimes`.

**Files:**
- Create: `app/api/day/start-simulating/route.ts`
- Test: `app/api/day/start-simulating/route.test.ts`

**Interfaces:**
- Consumes: `generateArrivalTimes` from `lib/logic/arrivals.ts`; `getState`, `setState`, `assertActive`, `assertPhase`, `GamePhaseError`, `GameStatusError` from `lib/store.ts`; `DEFAULT_CONFIG` from `lib/config.ts`.
- Produces: `POST /api/day/start-simulating` (no body) →
  - `200 { state: GameState }` on success — `phase` becomes `'simulating'`, `todaysCustomerCount` is set within `customerCountRange` (inclusive), `todaysArrivalTimes.length === todaysCustomerCount`, `todaysCustomerIndex/todaysCupsSold/todaysRevenue` reset to 0.
  - `409 { error: string }` if `phase` is not `'buying'` or `'pricing'`, or `status !== 'active'`.

The route uses `Math.random` as the injected `rng` for both the customer-count roll and `generateArrivalTimes` — real randomness in production, exercised via range/shape assertions in tests (not exact values).

- [ ] **Step 1: Write the failing tests**

```ts
// app/api/day/start-simulating/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('POST /api/day/start-simulating', () => {
  it('rolls a customer count within the configured range and generates matching arrival times', async () => {
    resetGame();
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.phase).toBe('simulating');
    const [min, max] = DEFAULT_CONFIG.customerCountRange;
    expect(body.state.todaysCustomerCount).toBeGreaterThanOrEqual(min);
    expect(body.state.todaysCustomerCount).toBeLessThanOrEqual(max);
    expect(body.state.todaysArrivalTimes).toHaveLength(body.state.todaysCustomerCount);
  });

  it('resets per-day tallies to 0', async () => {
    resetGame();
    const response = await POST();
    const body = await response.json();
    expect(body.state.todaysCustomerIndex).toBe(0);
    expect(body.state.todaysCupsSold).toBe(0);
    expect(body.state.todaysRevenue).toBe(0);
  });

  it('rejects starting simulation while not in the buying or pricing phase', async () => {
    resetGame();
    setState({ ...getState(), phase: 'simulating' });
    const response = await POST();
    expect(response.status).toBe(409);
  });

  it('rejects starting simulation once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'won' });
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run app/api/day/start-simulating/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 3: Implement `app/api/day/start-simulating/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { generateArrivalTimes } from '@/lib/logic/arrivals';
import { DEFAULT_CONFIG } from '@/lib/config';

export async function POST() {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['buying', 'pricing']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  const [min, max] = DEFAULT_CONFIG.customerCountRange;
  const todaysCustomerCount = min + Math.floor(Math.random() * (max - min + 1));
  const todaysArrivalTimes = generateArrivalTimes(todaysCustomerCount, DEFAULT_CONFIG.dayWindow, Math.random);

  const nextState = {
    ...state,
    phase: 'simulating' as const,
    todaysCustomerCount,
    todaysArrivalTimes,
    todaysCustomerIndex: 0,
    todaysCupsSold: 0,
    todaysRevenue: 0,
  };
  setState(nextState);

  return NextResponse.json({ state: nextState }, { status: 200 });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run app/api/day/start-simulating/route.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/day/start-simulating/route.ts app/api/day/start-simulating/route.test.ts
git commit -m "feat: add POST /api/day/start-simulating route"
```
