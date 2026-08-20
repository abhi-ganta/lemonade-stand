# Task: Route — `POST /api/day/buy`

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`, `phase1/01-buying-logic.md`, `phase1/04-bankruptcy-logic.md`, `phase2/00-store.md`.

**Goal:** API route to purchase resources during the `buying` phase. Validates quantities and affordability (via `lib/logic/buying.ts`), applies the purchase to the store, and re-checks bankruptcy immediately after the capital deduction (per spec: fail fast rather than let the player buy into a hole — though buying can only ever reduce capital, never resources, so this mainly guards a pathological all-cash-no-resources state).

**Files:**
- Create: `app/api/day/buy/route.ts`
- Test: `app/api/day/buy/route.test.ts`

**Interfaces:**
- Consumes: `applyPurchase` from `lib/logic/buying.ts`; `determineStatus` from `lib/logic/gameEnd.ts`; `getState`, `setState`, `assertActive`, `assertPhase`, `GamePhaseError`, `GameStatusError` from `lib/store.ts`; `DEFAULT_CONFIG` from `lib/config.ts`.
- Produces: `POST /api/day/buy` with JSON body `Partial<Resources>` (e.g. `{ "ice": 10, "lemons": 4 }`) →
  - `200 { state: GameState }` on success.
  - `400 { error: string }` if not affordable, quantities invalid (negative/non-finite), or the body isn't a plain object of numbers.
  - `409 { error: string }` if `phase !== 'buying'` or `status !== 'active'`.

- [ ] **Step 1: Write the failing tests**

```ts
// app/api/day/buy/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

function req(body: unknown) {
  return new Request('http://localhost/api/day/buy', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/day/buy', () => {
  it('adds purchased resources and deducts cost from capital', async () => {
    resetGame();
    const response = await POST(req({ ice: 10, lemons: 2 }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.resources.ice).toBe(DEFAULT_CONFIG.startingResources.ice + 10);
    expect(body.state.resources.lemons).toBe(DEFAULT_CONFIG.startingResources.lemons + 2);
    const expectedCost = 10 * DEFAULT_CONFIG.resourceUnitCost.ice + 2 * DEFAULT_CONFIG.resourceUnitCost.lemons;
    expect(body.state.capital).toBeCloseTo(DEFAULT_CONFIG.startingCapital - expectedCost);
    expect(body.state.todaysResourceSpend).toBeCloseTo(expectedCost);
  });

  it('rejects a purchase costing more than current capital', async () => {
    resetGame();
    const response = await POST(req({ lemons: 100000 }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/insufficient capital/);
    expect(getState().capital).toBe(DEFAULT_CONFIG.startingCapital); // unchanged
  });

  it('rejects a negative quantity', async () => {
    resetGame();
    const response = await POST(req({ ice: -5 }));
    expect(response.status).toBe(400);
  });

  it('rejects buying while not in the buying phase', async () => {
    resetGame();
    setState({ ...getState(), phase: 'simulating' });
    const response = await POST(req({ ice: 1 }));
    expect(response.status).toBe(409);
  });

  it('rejects buying once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'bankrupt' });
    const response = await POST(req({ ice: 1 }));
    expect(response.status).toBe(409);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run app/api/day/buy/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 3: Implement `app/api/day/buy/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { applyPurchase } from '@/lib/logic/buying';
import { determineStatus } from '@/lib/logic/gameEnd';
import { DEFAULT_CONFIG } from '@/lib/config';
import { Resources } from '@/lib/types';

export async function POST(request: Request) {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['buying']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  let quantities: Partial<Resources>;
  try {
    quantities = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 });
  }

  try {
    const { resources, capital, cost } = applyPurchase(
      state.resources,
      state.capital,
      quantities,
      DEFAULT_CONFIG.resourceUnitCost
    );

    const status = determineStatus(
      capital,
      resources,
      DEFAULT_CONFIG.recipePerCup,
      state.starsEarned,
      state.status
    );

    const nextState = {
      ...state,
      resources,
      capital,
      todaysResourceSpend: state.todaysResourceSpend + cost,
      status,
    };
    setState(nextState);

    return NextResponse.json({ state: nextState }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid purchase';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run app/api/day/buy/route.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/day/buy/route.ts app/api/day/buy/route.test.ts
git commit -m "feat: add POST /api/day/buy route"
```
