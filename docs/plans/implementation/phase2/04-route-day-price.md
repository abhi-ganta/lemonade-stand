# Task: Route — `POST /api/day/price`

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md` and `phase2/00-store.md`.

**Goal:** API route to set `currentPrice`. Valid during `buying` (setting the day's starting price on the combined setup screen), `pricing`, and `simulating` (the live slider mid-day) phases — invalid during `settled`.

**Files:**
- Create: `app/api/day/price/route.ts`
- Test: `app/api/day/price/route.test.ts`

**Interfaces:**
- Consumes: `getState`, `setState`, `assertActive`, `assertPhase`, `GamePhaseError`, `GameStatusError` from `lib/store.ts`.
- Produces: `POST /api/day/price` with JSON body `{ price: number }` →
  - `200 { state: GameState }` on success.
  - `400 { error: string }` if `price` is negative, non-finite, or missing/not a number.
  - `409 { error: string }` if `phase === 'settled'` or `status !== 'active'`.

- [ ] **Step 1: Write the failing tests**

```ts
// app/api/day/price/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';

function req(body: unknown) {
  return new Request('http://localhost/api/day/price', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/day/price', () => {
  it('sets currentPrice while in the buying phase', async () => {
    resetGame();
    const response = await POST(req({ price: 2.75 }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.state.currentPrice).toBe(2.75);
  });

  it('sets currentPrice while in the simulating phase (live slider)', async () => {
    resetGame();
    setState({ ...getState(), phase: 'simulating' });
    const response = await POST(req({ price: 3.5 }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.state.currentPrice).toBe(3.5);
  });

  it('rejects a negative price', async () => {
    resetGame();
    const response = await POST(req({ price: -1 }));
    expect(response.status).toBe(400);
    expect(getState().currentPrice).toBe(0);
  });

  it('rejects a non-numeric price', async () => {
    resetGame();
    const response = await POST(req({ price: 'free' }));
    expect(response.status).toBe(400);
  });

  it('rejects setting price once the day is settled', async () => {
    resetGame();
    setState({ ...getState(), phase: 'settled' });
    const response = await POST(req({ price: 2 }));
    expect(response.status).toBe(409);
  });

  it('rejects setting price once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'won' });
    const response = await POST(req({ price: 2 }));
    expect(response.status).toBe(409);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run app/api/day/price/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 3: Implement `app/api/day/price/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';

export async function POST(request: Request) {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['buying', 'pricing', 'simulating']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  let payload: { price?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 });
  }

  const price = payload.price;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: 'price must be a non-negative finite number' }, { status: 400 });
  }

  const nextState = { ...state, currentPrice: price };
  setState(nextState);

  return NextResponse.json({ state: nextState }, { status: 200 });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run app/api/day/price/route.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/day/price/route.ts app/api/day/price/route.test.ts
git commit -m "feat: add POST /api/day/price route"
```
