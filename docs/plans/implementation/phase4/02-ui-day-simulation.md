# Task: UI — Live Day Simulation Screen

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (UI Screens §2, Day/Time Simulation Mechanism). Depends on `phase0/00-foundation.md`.
>
> **Note on testing:** manual play-testing only, per the spec's Testing Approach — no TDD steps in this task.

**Goal:** The live-feed screen shown while `phase === 'simulating'`: a progress bar standing in for the 8am–4pm clock, a live price slider, remaining inventory, and a scrolling feed of tick results. This component does not run the tick loop itself (that's timer/network logic owned by the root page in `phase4/05-ui-root-page.md`) — it just renders whatever feed it's given and reports slider changes upward.

**Files:**
- Create: `app/components/DaySimulation.tsx`

**Interfaces:**
- Consumes: `GameState`, `CustomerTickResult` from `lib/types.ts`.
- Produces:

```tsx
export interface DaySimulationProps {
  state: GameState;
  feed: CustomerTickResult[]; // ticks so far today, oldest first
  onPriceChange: (price: number) => void;
}
export default function DaySimulation(props: DaySimulationProps): JSX.Element;
```

- [ ] **Step 1: Implement `app/components/DaySimulation.tsx`**

```tsx
'use client';

import { GameState, CustomerTickResult } from '@/lib/types';

export interface DaySimulationProps {
  state: GameState;
  feed: CustomerTickResult[];
  onPriceChange: (price: number) => void;
}

export default function DaySimulation({ state, feed, onPriceChange }: DaySimulationProps) {
  const progress =
    state.todaysCustomerCount === 0 ? 0 : state.todaysCustomerIndex / state.todaysCustomerCount;
  const latestLabel = feed.length > 0 ? feed[feed.length - 1].arrivalTime : '8:00 AM';

  return (
    <div className="day-simulation">
      <header>
        <h1>Day {state.day} — Open for Business</h1>
        <p>Capital: ${state.capital.toFixed(2)}</p>
      </header>

      <div className="clock-progress" aria-label="day progress">
        <div className="clock-progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
        <span>{latestLabel}</span>
      </div>

      <section>
        <h2>Price per Cup (adjust anytime)</h2>
        <input
          type="range"
          min={0}
          max={10}
          step={0.25}
          value={state.currentPrice}
          onChange={(event) => onPriceChange(Number(event.target.value))}
        />
        <span>${state.currentPrice.toFixed(2)}</span>
      </section>

      <section>
        <h2>Remaining Inventory</h2>
        <ul>
          <li>Cups: {state.resources.cups}</li>
          <li>Ice: {state.resources.ice}</li>
          <li>Lemons: {state.resources.lemons}</li>
          <li>Sugar: {state.resources.sugar}</li>
        </ul>
      </section>

      <section>
        <h2>Live Feed</h2>
        <ul className="live-feed">
          {[...feed].reverse().map((tick) => (
            <li key={tick.customerIndex}>
              {tick.arrivalTime}{' '}
              {tick.purchased
                ? `✅ Sold a cup — $${tick.priceAtAttempt.toFixed(2)}`
                : tick.outOfInventory
                ? '❌ Turned away — out of stock'
                : '❌ Walked away'}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Manually verify in the dev server**

Run `npm run dev` and confirm: the progress bar advances as ticks arrive (once wired to the root page's tick loop), the price slider is draggable and reflects `state.currentPrice`, and feed entries render newest-first with the correct icon per outcome.

- [ ] **Step 3: Commit**

```bash
git add app/components/DaySimulation.tsx
git commit -m "feat: add live Day Simulation screen component"
```
