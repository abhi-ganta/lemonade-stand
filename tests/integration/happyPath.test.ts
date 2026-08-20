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
    await startSimulating();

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

  it('drives capital to the 5th milestone and confirms the win state rejects further play', async () => {
    await startGame();
    // rng is pinned to 0, so every purchase attempt succeeds regardless of
    // price (0 is always below the purchase-probability floor); a high price
    // lets each day's fixed 10-customer batch cross all 5 milestones quickly
    // within the 20-day safety cap.
    vi.spyOn(Math, 'random').mockReturnValue(0);

    let state;
    for (let day = 0; day < 20 && !(state && state.status === 'won'); day++) {
      await buy(buyReq({ ice: 10, cups: 10, lemons: 10, sugar: 10 }));
      await setPrice(priceReq(50.0));
      await startSimulating();

      // Crossing the 5th milestone flips status to 'won', which can happen on
      // any customer tick, not just the day's last one. The tick route now
      // auto-settles the day the moment status stops being 'active', so the
      // response is still 200 and phase flips straight to 'buying' — no more
      // simulating ticks happen for this (now-won) game.
      let daySimulating = true;
      while (daySimulating) {
        const res = await tick();
        const body = await res.json();
        state = body.state;
        daySimulating = state.phase === 'simulating';
      }
    }

    expect(state.status).toBe('won');
    expect(state.starsEarned).toBe(5);
    expect(state.phase).toBe('buying');
    expect(state.dayHistory.length).toBeGreaterThan(0);
    expect(state.dayHistory[state.dayHistory.length - 1].cupsSold).toBeGreaterThan(0);

    expect((await buy(buyReq({ ice: 1 }))).status).toBe(409);
    expect((await setPrice(priceReq(2))).status).toBe(409);
    expect((await startSimulating()).status).toBe(409);
  });

  it('resets fully on Play Again after finishing a game', async () => {
    await startGame();
    // A dedicated restart-after-game-over test (covering both 'bankrupt' and
    // 'won' statuses) lives in tests/journeys/nonHappyPath.test.ts; here we
    // just confirm start always produces a clean day-1 state.
    const res = await startGame();
    const body = await res.json();
    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
    expect(body.state.dayHistory).toEqual([]);
    expect(body.state.starsEarned).toBe(0);
  });
});
