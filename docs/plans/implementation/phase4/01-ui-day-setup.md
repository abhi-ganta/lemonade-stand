# Task: UI — Day Setup Screen (Buy + Price)

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (UI Screens §1). Depends on `phase0/00-foundation.md` and `phase2/03-route-day-buy.md`/`phase2/04-route-day-price.md` (for the shape of what it calls, though this component takes callbacks as props rather than calling `fetch` itself — see Interfaces).
>
> **Note on testing:** per the spec's Testing Approach, UI screens are verified by manual play-testing in the dev server (`npm run dev`), not automated tests — this task has no TDD steps.

**Goal:** The combined "buy resources + set starting price" screen shown at the start of each day.

**Files:**
- Create: `app/components/DaySetup.tsx`

**Interfaces:**
- Consumes: `GameState`, `GameConfig`, `Resources` from `lib/types.ts`.
- Produces:

```tsx
export interface DaySetupProps {
  state: GameState;
  config: GameConfig;
  onBuy: (quantities: Partial<Resources>) => void | Promise<void>;
  onSetPrice: (price: number) => void | Promise<void>;
  onOpenStand: () => void | Promise<void>;
  errorMessage: string | null;
}
export default function DaySetup(props: DaySetupProps): JSX.Element;
```
This component owns no network calls — it's purely presentational plus local input state, driven entirely by props/callbacks. This keeps it independently reviewable and swappable without touching fetch logic (that lives in `phase4/05-ui-root-page.md`).

- [ ] **Step 1: Implement `app/components/DaySetup.tsx`**

```tsx
'use client';

import { useState } from 'react';
import { GameState, GameConfig, Resources } from '@/lib/types';

export interface DaySetupProps {
  state: GameState;
  config: GameConfig;
  onBuy: (quantities: Partial<Resources>) => void | Promise<void>;
  onSetPrice: (price: number) => void | Promise<void>;
  onOpenStand: () => void | Promise<void>;
  errorMessage: string | null;
}

const RESOURCE_KEYS: (keyof Resources)[] = ['ice', 'cups', 'lemons', 'sugar'];

export default function DaySetup({ state, config, onBuy, onSetPrice, onOpenStand, errorMessage }: DaySetupProps) {
  const [pendingQuantities, setPendingQuantities] = useState<Record<keyof Resources, number>>({
    ice: 0,
    cups: 0,
    lemons: 0,
    sugar: 0,
  });

  const costToday = RESOURCE_KEYS.reduce(
    (sum, key) => sum + pendingQuantities[key] * config.resourceUnitCost[key],
    0
  );

  function updateQuantity(key: keyof Resources, value: number) {
    setPendingQuantities((prev) => ({ ...prev, [key]: Math.max(0, value) }));
  }

  async function handleBuyClick(key: keyof Resources) {
    const quantity = pendingQuantities[key];
    if (quantity <= 0) return;
    await onBuy({ [key]: quantity });
    setPendingQuantities((prev) => ({ ...prev, [key]: 0 }));
  }

  return (
    <div className="day-setup">
      <header>
        <h1>Lemonade Stand — Day {state.day}</h1>
        <p>Capital: ${state.capital.toFixed(2)}</p>
        <p>Stars: {'⭐'.repeat(state.starsEarned)}{'☆'.repeat(5 - state.starsEarned)}</p>
      </header>

      {errorMessage && <p role="alert">{errorMessage}</p>}

      <section>
        <h2>Inventory</h2>
        <ul>
          {RESOURCE_KEYS.map((key) => (
            <li key={key}>
              {key}: {state.resources[key]}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Buy More</h2>
        {RESOURCE_KEYS.map((key) => (
          <div key={key} className="buy-row">
            <label htmlFor={`qty-${key}`}>{key} (${config.resourceUnitCost[key].toFixed(2)}/ea)</label>
            <input
              id={`qty-${key}`}
              type="number"
              min={0}
              value={pendingQuantities[key]}
              onChange={(event) => updateQuantity(key, Number(event.target.value))}
            />
            <button type="button" onClick={() => handleBuyClick(key)}>
              Buy
            </button>
          </div>
        ))}
        <p>Cost today: ${costToday.toFixed(2)}</p>
      </section>

      <section>
        <h2>Price per Cup</h2>
        <input
          type="range"
          min={0}
          max={10}
          step={0.25}
          value={state.currentPrice}
          onChange={(event) => onSetPrice(Number(event.target.value))}
        />
        <span>${state.currentPrice.toFixed(2)}</span>
      </section>

      <button type="button" onClick={() => onOpenStand()}>
        Open the Stand
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Manually verify in the dev server**

Run `npm run dev`, navigate to the app, and confirm: inventory counts render, entering a quantity and clicking Buy reduces capital and increases that resource, the price slider updates the displayed price, and "Open the Stand" is clickable. (Full wiring to the backend happens in `phase4/05-ui-root-page.md` — if that task hasn't landed yet, this component can be verified with a temporary local harness/story rendering it with mock props and no-op callbacks.)

- [ ] **Step 3: Commit**

```bash
git add app/components/DaySetup.tsx
git commit -m "feat: add Day Setup (buy + price) screen component"
```
