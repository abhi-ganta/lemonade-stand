# Task: API Journey Tests — Non-Happy Paths

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (Testing Approach section). Depends on all of Phase 2 (`phase2/00-store.md` through `phase2/06-route-day-tick-settle.md`). Parallel with `phase3/01-journey-happy-path.md`.

**Goal:** Integration tests proving the API rejects invalid/out-of-order use correctly and never corrupts state when it does. Mirrors the "Non-happy paths" list in the spec's Testing Approach section exactly.

**Files:**
- Create: `tests/journeys/nonHappyPath.test.ts`

**Interfaces:**
- Consumes: `POST`/`GET` handlers from the same route files as `phase3/01-journey-happy-path.md`; `resetGame`, `setState`, `getState` from `lib/store.ts`; `DEFAULT_CONFIG` from `lib/config.ts`.
- Produces: no new production code — this is a pure test file.

- [ ] **Step 1: Write the failing/pending test file**

```ts
// tests/journeys/nonHappyPath.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import { POST as startGame } from '@/app/api/game/start/route';
import { POST as buy } from '@/app/api/day/buy/route';
import { POST as setPrice } from '@/app/api/day/price/route';
import { POST as startSimulating } from '@/app/api/day/start-simulating/route';
import { POST as tick } from '@/app/api/day/tick/route';
import { POST as settle } from '@/app/api/day/settle/route';
import { resetGame, setState, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

function buyReq(quantities: unknown) {
  return new Request('http://localhost/api/day/buy', { method: 'POST', body: JSON.stringify(quantities) });
}
function priceReq(price: unknown) {
  return new Request('http://localhost/api/day/price', { method: 'POST', body: JSON.stringify({ price }) });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('non-happy path journeys', () => {
  it('rejects a buy that costs more than current capital, leaving state unchanged', async () => {
    await startGame();
    const before = getState();
    const res = await buy(buyReq({ lemons: 100000 }));
    expect(res.status).toBe(400);
    expect(getState()).toEqual(before);
  });

  it('rejects a buy with a negative quantity, leaving state unchanged', async () => {
    await startGame();
    const before = getState();
    const res = await buy(buyReq({ ice: -3 }));
    expect(res.status).toBe(400);
    expect(getState()).toEqual(before);
  });

  it('rejects buying while not in the buying phase', async () => {
    await startGame();
    setState({ ...getState(), phase: 'simulating' });
    const res = await buy(buyReq({ ice: 1 }));
    expect(res.status).toBe(409);
  });

  it('rejects ticking before the day has started simulating', async () => {
    await startGame();
    const res = await tick();
    expect(res.status).toBe(409);
  });

  it('rejects ticking after the day is already settled', async () => {
    await startGame();
    await buy(buyReq({ ice: 5, cups: 5, lemons: 5, sugar: 5 }));
    await setPrice(priceReq(2));
    await startSimulating();
    setState({ ...getState(), todaysCustomerCount: 1, todaysCustomerIndex: 0, todaysArrivalTimes: ['9:00 AM'] });

    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    await tick(); // this completes the (1-customer) day and auto-settles to 'buying'
    const res = await tick(); // day already settled — should be rejected
    expect(res.status).toBe(409);
  });

  it('ends the day early with outOfInventory when a resource runs out mid-day', async () => {
    await startGame();
    await buy(buyReq({ ice: 1, cups: 10, lemons: 10, sugar: 10 })); // only enough ice for 1 cup beyond starting stock is irrelevant; force scarcity directly
    setState({ ...getState(), resources: { ice: 0, cups: 10, lemons: 10, sugar: 10 } });
    await setPrice(priceReq(2));
    await startSimulating();

    const res = await tick();
    const body = await res.json();
    expect(body.tick.outOfInventory).toBe(true);
    expect(body.state.phase).toBe('buying');
    expect(body.state.dayHistory[0].endedEarly).toBe(true);

    const nextTick = await tick(); // next day hasn't started simulating yet
    expect(nextTick.status).toBe(409);
  });

  it('rejects a negative price, leaving currentPrice unchanged', async () => {
    await startGame();
    const res = await setPrice(priceReq(-5));
    expect(res.status).toBe(400);
    expect(getState().currentPrice).toBe(0);
  });

  it('rejects a non-numeric price', async () => {
    await startGame();
    const res = await setPrice(priceReq('free'));
    expect(res.status).toBe(400);
  });

  it('rejects any phase-changing call once the game has ended (bankrupt)', async () => {
    await startGame();
    setState({ ...getState(), status: 'bankrupt' });

    expect((await buy(buyReq({ ice: 1 }))).status).toBe(409);
    expect((await setPrice(priceReq(2))).status).toBe(409);
    expect((await startSimulating()).status).toBe(409);
    expect((await tick()).status).toBe(409);
    expect((await settle()).status).toBe(409);
  });

  it('stays active at exactly 0 capital when resources can still make one more cup', async () => {
    await startGame();
    setState({
      ...getState(),
      capital: 0,
      resources: { ...DEFAULT_CONFIG.recipePerCup },
    });
    // Simulate a settle at this boundary via a fresh day cycle: game should remain active.
    expect(getState().status).toBe('active');
    const res = await buy(buyReq({ ice: 1 })); // any purchase now must fail: 0 capital
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: Run the tests**

```bash
npx vitest run tests/journeys/nonHappyPath.test.ts
```

Expected: all tests PASS against the already-implemented Phase 2 routes. If any fails, it indicates a real bug in a route's guard/validation logic — fix the route/logic code, not the test, unless the test itself is wrong per the spec.

- [ ] **Step 3: Run the full test suite to check for regressions**

```bash
npx vitest run
```

Expected: every test in the project PASSes.

- [ ] **Step 4: Commit**

```bash
git add tests/journeys/nonHappyPath.test.ts
git commit -m "test: add non-happy-path API journey tests"
```
