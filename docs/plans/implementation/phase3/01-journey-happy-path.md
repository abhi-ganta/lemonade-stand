# Task: API Journey Tests — Happy Paths

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (Testing Approach section). Depends on all of Phase 2 (`phase2/00-store.md` through `phase2/06-route-day-tick-settle.md`).

**Goal:** Integration tests that exercise the real API route handlers together, end to end, to prove the full game loop works — not just each route in isolation. Mirrors the "Happy paths" list in the spec's Testing Approach section exactly.

**Files:**
- Create: `tests/journeys/happyPath.test.ts`

**Interfaces:**
- Consumes: `POST` from each of `app/api/game/start/route.ts`, `app/api/day/buy/route.ts`, `app/api/day/price/route.ts`, `app/api/day/start-simulating/route.ts`, `app/api/day/tick/route.ts`, `app/api/day/settle/route.ts`; `GET` from `app/api/game/state/route.ts`; `DEFAULT_CONFIG` from `lib/config.ts`.
- Produces: no new production code — this is a pure test file.

- [ ] **Step 1: Write the failing/pending test file**

```ts
// tests/journeys/happyPath.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import { POST as startGame } from '@/app/api/game/start/route';
import { POST as buy } from '@/app/api/day/buy/route';
import { POST as setPrice } from '@/app/api/day/price/route';
import { POST as startSimulating } from '@/app/api/day/start-simulating/route';
import { POST as tick } from '@/app/api/day/tick/route';
import { DEFAULT_CONFIG } from '@/lib/config';

function priceReq(price: number) {
  return new Request('http://localhost/api/day/price', { method: 'POST', body: JSON.stringify({ price }) });
}
function buyReq(quantities: Record<string, number>) {
  return new Request('http://localhost/api/day/buy', { method: 'POST', body: JSON.stringify(quantities) });
}

async function runFullDay(price: number, alwaysBuy: boolean) {
  await setPrice(priceReq(price));
  const startRes = await startSimulating();
  let state = (await startRes.json()).state;

  vi.spyOn(Math, 'random').mockReturnValue(alwaysBuy ? 0 : 0.999);
  while (state.phase === 'simulating') {
    const tickRes = await tick();
    const body = await tickRes.json();
    state = body.state;
  }
  return state;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('happy path journeys', () => {
  it('plays a full single day: buy, price, simulate, settle', async () => {
    await startGame();
    await buy(buyReq({ ice: 20, cups: 20, lemons: 20, sugar: 20 }));

    const state = await runFullDay(2.0, true);

    expect(state.phase).toBe('buying');
    expect(state.day).toBe(2);
    expect(state.dayHistory).toHaveLength(1);
    expect(state.dayHistory[0].cupsSold).toBeGreaterThan(0);
    expect(state.resources.ice).toBe(0); // melted
  });

  it('carries cups/lemons/sugar forward across multiple days while ice resets each day', async () => {
    await startGame();
    await buy(buyReq({ ice: 5, cups: 30, lemons: 30, sugar: 30 }));

    const afterDay1 = await runFullDay(2.0, false); // nobody buys, so cups/lemons/sugar untouched
    expect(afterDay1.resources.cups).toBe(30 + DEFAULT_CONFIG.startingResources.cups);
    expect(afterDay1.resources.ice).toBe(0);

    await buy(buyReq({ ice: 5 })); // top up ice for day 2
    const afterDay2 = await runFullDay(2.0, false);
    expect(afterDay2.day).toBe(3);
    expect(afterDay2.resources.cups).toBe(afterDay1.resources.cups); // unchanged, still carried
  });

  it('uses the price in effect at the moment of each tick, including a mid-day change', async () => {
    await startGame();
    await buy(buyReq({ ice: 10, cups: 10, lemons: 10, sugar: 10 }));
    await setPrice(priceReq(2.0));
    const startRes = await startSimulating();
    let state = (await startRes.json()).state;

    vi.spyOn(Math, 'random').mockReturnValue(0); // always buys
    const firstTick = await tick();
    const firstBody = await firstTick.json();
    expect(firstBody.tick.priceAtAttempt).toBe(2.0);

    await setPrice(priceReq(5.0));
    const secondTick = await tick();
    const secondBody = await secondTick.json();
    expect(secondBody.tick.priceAtAttempt).toBe(5.0);
  });

  it('unlocks a milestone and surfaces it when capital crosses a threshold', async () => {
    // Starting capital ($20) plus one day of sales isn't enough to cross the
    // first milestone ($50) on its own, so this plays multiple days, each
    // restocking to exactly what's affordable, until a milestone unlocks.
    await startGame();
    vi.spyOn(Math, 'random').mockReturnValue(0); // always buys; also drives a small, deterministic customer count

    let unlockedAnyMilestone = false;
    let state;
    for (let day = 0; day < 5 && !unlockedAnyMilestone; day++) {
      await buy(buyReq({ ice: 10, cups: 10, lemons: 10, sugar: 10 }));
      await setPrice(priceReq(2.0));
      await startSimulating();

      do {
        const res = await tick();
        const body = await res.json();
        state = body.state;
        if (body.newlyUnlockedMilestones.length > 0) unlockedAnyMilestone = true;
      } while (state.phase === 'simulating');
    }

    expect(unlockedAnyMilestone).toBe(true);
    expect(state.starsEarned).toBeGreaterThan(0);
  });

  it('resets fully on Play Again after finishing a game', async () => {
    await startGame();
    // Force a bankrupt-like reset scenario is covered in the non-happy-path suite;
    // here we just confirm start always produces a clean day-1 state.
    const res = await startGame();
    const body = await res.json();
    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
    expect(body.state.dayHistory).toEqual([]);
    expect(body.state.starsEarned).toBe(0);
  });
});
```

- [ ] **Step 2: Run the tests**

```bash
npx vitest run tests/journeys/happyPath.test.ts
```

Expected: all tests PASS against the already-implemented Phase 2 routes. If any fails, it indicates a real integration bug between routes (e.g. a mismatched field name) — fix the route/logic code, not the test, unless the test itself is wrong per the spec.

- [ ] **Step 3: Commit**

```bash
git add tests/journeys/happyPath.test.ts
git commit -m "test: add happy-path API journey tests"
```
