# Task: Route — `POST /api/game/start`

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md` and `phase2/00-store.md`.

**Goal:** An API route that resets/creates a new game and returns the fresh `GameState`. Used both for the very first game and for "Play Again" after a win/bankrupt ending.

**Files:**
- Create: `app/api/game/start/route.ts`
- Test: `app/api/game/start/route.test.ts`

**Interfaces:**
- Consumes: `resetGame` from `lib/store.ts`.
- Produces: `POST /api/game/start` → `200 { state: GameState }`, always succeeds (no guards — starting a new game is valid from any prior state, including mid-game or finished).

- [ ] **Step 1: Write the failing test**

```ts
// app/api/game/start/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('POST /api/game/start', () => {
  it('returns a fresh GameState at day 1 with starting capital and resources', async () => {
    resetGame(); // simulate a prior game existing
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
    expect(body.state.phase).toBe('buying');
    expect(body.state.capital).toBe(DEFAULT_CONFIG.startingCapital);
    expect(body.state.resources).toEqual(DEFAULT_CONFIG.startingResources);
    expect(body.state.dayHistory).toEqual([]);
  });

  it('resets an in-progress or finished game back to day 1', async () => {
    const { setState, getState } = await import('@/lib/store');
    setState({ ...getState(), day: 7, status: 'bankrupt', capital: -5 });

    const response = await POST();
    const body = await response.json();

    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run app/api/game/start/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 3: Implement `app/api/game/start/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { resetGame } from '@/lib/store';

export async function POST() {
  const state = resetGame();
  return NextResponse.json({ state }, { status: 200 });
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run app/api/game/start/route.test.ts
```

Expected: both tests PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/game/start/route.ts app/api/game/start/route.test.ts
git commit -m "feat: add POST /api/game/start route"
```
