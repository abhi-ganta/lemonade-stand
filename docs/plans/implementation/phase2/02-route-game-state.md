# Task: Route — `GET /api/game/state`

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md` and `phase2/00-store.md`.

**Goal:** A read-only API route returning the current `GameState`, so the frontend can rehydrate on page load/refresh.

**Files:**
- Create: `app/api/game/state/route.ts`
- Test: `app/api/game/state/route.test.ts`

**Interfaces:**
- Consumes: `getState`, `resetGame` from `lib/store.ts`.
- Produces: `GET /api/game/state` → `200 { state: GameState }`, always succeeds.

- [ ] **Step 1: Write the failing test**

```ts
// app/api/game/state/route.test.ts
import { describe, it, expect } from 'vitest';
import { GET } from './route';
import { resetGame, setState, getState } from '@/lib/store';

describe('GET /api/game/state', () => {
  it('returns the current in-memory GameState', async () => {
    resetGame();
    setState({ ...getState(), capital: 123.45 });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.capital).toBe(123.45);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run app/api/game/state/route.test.ts
```

Expected: FAIL with "Cannot find module './route'".

- [ ] **Step 3: Implement `app/api/game/state/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { getState } from '@/lib/store';

export async function GET() {
  const state = getState();
  return NextResponse.json({ state }, { status: 200 });
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run app/api/game/state/route.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/game/state/route.ts app/api/game/state/route.test.ts
git commit -m "feat: add GET /api/game/state route"
```
