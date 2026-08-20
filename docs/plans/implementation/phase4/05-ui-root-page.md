# Task: UI — Root Page Wiring

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (UI Screens, Day/Time Simulation Mechanism). Depends on **all** of Phase 2 (routes) and **all** of `phase4/01` through `phase4/04` (components). This is the last Phase 4 task — it wires everything together and is not parallelizable with the others.
>
> **Note on testing:** manual play-testing only, per the spec's Testing Approach — no TDD steps in this task.

**Goal:** `app/page.tsx` — the single client-side page that fetches game state, renders the correct screen for the current `phase`/`status`, runs the tick loop (`setInterval` calling `/api/day/tick` every 600ms while `phase === 'simulating'`), debounces price-slider changes to `/api/day/price`, and manages the day-settled overlay and milestone toast queue described in `phase4/03-ui-day-settled.md`.

**Files:**
- Create: `app/page.tsx`

**Interfaces:**
- Consumes: `GameState`, `CustomerTickResult`, `DayRecord`, `MilestoneDef`, `Resources`, `GameConfig` from `lib/types.ts`; `DEFAULT_CONFIG` from `lib/config.ts`; default exports and prop types from `app/components/DaySetup.tsx`, `app/components/DaySimulation.tsx`, `app/components/DaySettled.tsx`, `app/components/MilestoneToast.tsx`, `app/components/EndScreen.tsx`.
- Produces: the rendered `/` route. No other file depends on this one.

**Tick interval constant:** `TICK_INTERVAL_MS = 600` (matches the spec's Day/Time Simulation Mechanism section — tunable here if "day speed" is revisited later).

- [ ] **Step 1: Implement `app/page.tsx`**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { GameState, CustomerTickResult, DayRecord, MilestoneDef } from '@/lib/types';
import { DEFAULT_CONFIG } from '@/lib/config';
import DaySetup from '@/app/components/DaySetup';
import DaySimulation from '@/app/components/DaySimulation';
import DaySettled from '@/app/components/DaySettled';
import MilestoneToast from '@/app/components/MilestoneToast';
import EndScreen from '@/app/components/EndScreen';

const TICK_INTERVAL_MS = 600;

async function postJson(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? `request to ${url} failed`);
  }
  return data;
}

export default function Page() {
  const [state, setState] = useState<GameState | null>(null);
  const [feed, setFeed] = useState<CustomerTickResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [settledRecap, setSettledRecap] = useState<DayRecord | null>(null);
  const [milestoneQueue, setMilestoneQueue] = useState<MilestoneDef[]>([]);
  const dayHistoryLengthRef = useRef(0);

  useEffect(() => {
    fetch('/api/game/state')
      .then((res) => res.json())
      .then((data) => setState(data.state));
  }, []);

  useEffect(() => {
    if (!state || state.phase !== 'simulating') return;

    const interval = setInterval(async () => {
      try {
        const data = await postJson('/api/day/tick');
        setFeed((prev) => [...prev, data.tick]);
        if (data.newlyUnlockedMilestones.length > 0) {
          setMilestoneQueue((prev) => [...prev, ...data.newlyUnlockedMilestones]);
        }
        if (data.state.dayHistory.length > dayHistoryLengthRef.current) {
          dayHistoryLengthRef.current = data.state.dayHistory.length;
          setSettledRecap(data.state.dayHistory[data.state.dayHistory.length - 1]);
          setFeed([]);
        }
        setState(data.state);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'tick failed');
      }
    }, TICK_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [state?.phase]);

  if (!state) return <p>Loading...</p>;

  async function handleBuy(quantities: Partial<import('@/lib/types').Resources>) {
    try {
      const data = await postJson('/api/day/buy', quantities);
      setState(data.state);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'purchase failed');
    }
  }

  async function handleSetPrice(price: number) {
    try {
      const data = await postJson('/api/day/price', { price });
      setState(data.state);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'price update failed');
    }
  }

  async function handleOpenStand() {
    try {
      const data = await postJson('/api/day/start-simulating');
      setState(data.state);
      setFeed([]);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'could not open the stand');
    }
  }

  async function handlePlayAgain() {
    const data = await postJson('/api/game/start');
    dayHistoryLengthRef.current = 0;
    setFeed([]);
    setSettledRecap(null);
    setMilestoneQueue([]);
    setErrorMessage(null);
    setState(data.state);
  }

  if (state.status === 'won' || state.status === 'bankrupt') {
    return (
      <EndScreen
        status={state.status}
        dayHistory={state.dayHistory}
        starsEarned={state.starsEarned}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  return (
    <>
      {milestoneQueue[0] && (
        <MilestoneToast
          milestone={milestoneQueue[0]}
          onDismiss={() => setMilestoneQueue((prev) => prev.slice(1))}
        />
      )}

      {settledRecap && (
        <DaySettled
          record={settledRecap}
          remainingResources={state.resources}
          onContinue={() => setSettledRecap(null)}
        />
      )}

      {!settledRecap && state.phase === 'simulating' && (
        <DaySimulation state={state} feed={feed} onPriceChange={handleSetPrice} />
      )}

      {!settledRecap && state.phase !== 'simulating' && (
        <DaySetup
          state={state}
          config={DEFAULT_CONFIG}
          onBuy={handleBuy}
          onSetPrice={handleSetPrice}
          onOpenStand={handleOpenStand}
          errorMessage={errorMessage}
        />
      )}
    </>
  );
}
```

- [ ] **Step 2: Manually verify the full game loop in the dev server**

Run `npm run dev`, open the app, and play through: buy resources, set a price, open the stand, watch the tick feed and progress bar advance, drag the price slider mid-day and confirm later ticks use the new price, see the Day Settled recap after the day ends, continue to the next day, and (by playing several days or temporarily lowering milestone thresholds in `lib/config.ts` for a faster check) confirm a milestone toast appears. Drive the game to bankruptcy (spend down capital and resources) and confirm the End Screen renders with correct stats, and that Play Again resets to day 1.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: wire root page — tick loop, screen routing, and API integration"
```
