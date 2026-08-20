# Task: UI — End Screen (Win / Bankrupt)

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (UI Screens §4). Depends on `phase0/00-foundation.md` and `phase1/06-stats-logic.md` (uses `deriveStats`, which is a plain pure function safe to import client-side).
>
> **Note on testing:** manual play-testing only, per the spec's Testing Approach — no TDD steps in this task.

**Goal:** The shared win/bankrupt end screen showing the full `GameStats` breakdown and a "Play Again" button.

**Files:**
- Create: `app/components/EndScreen.tsx`

**Interfaces:**
- Consumes: `GameStatus`, `DayRecord` from `lib/types.ts`; `deriveStats` from `lib/logic/stats.ts`.
- Produces:

```tsx
export interface EndScreenProps {
  status: 'won' | 'bankrupt';
  dayHistory: DayRecord[];
  starsEarned: number;
  onPlayAgain: () => void | Promise<void>;
}
export default function EndScreen(props: EndScreenProps): JSX.Element;
```
`EndScreen` calls `deriveStats(dayHistory, starsEarned)` itself rather than taking `GameStats` as a prop, so the root page doesn't need to duplicate that derivation.

- [ ] **Step 1: Implement `app/components/EndScreen.tsx`**

```tsx
'use client';

import { DayRecord } from '@/lib/types';
import { deriveStats } from '@/lib/logic/stats';

export interface EndScreenProps {
  status: 'won' | 'bankrupt';
  dayHistory: DayRecord[];
  starsEarned: number;
  onPlayAgain: () => void | Promise<void>;
}

export default function EndScreen({ status, dayHistory, starsEarned, onPlayAgain }: EndScreenProps) {
  const stats = deriveStats(dayHistory, starsEarned);

  return (
    <div className="end-screen">
      <h1>{status === 'won' ? '🏆 YOU WIN!' : '💀 BANKRUPT'}</h1>
      <p>{status === 'won' ? 'You built a lemonade empire.' : 'Better luck next time.'}</p>

      <dl>
        <dt>Days survived</dt>
        <dd>{stats.daysSurvived}</dd>
        <dt>Cups sold</dt>
        <dd>{stats.totalCupsSold}</dd>
        <dt>Total revenue</dt>
        <dd>${stats.totalRevenue.toFixed(2)}</dd>
        <dt>Total cost</dt>
        <dd>${stats.totalCost.toFixed(2)}</dd>
        <dt>Net profit</dt>
        <dd>${stats.netProfit.toFixed(2)}</dd>
        <dt>Average price/cup</dt>
        <dd>${stats.averagePricePerCup.toFixed(2)}</dd>
        <dt>Stars earned</dt>
        <dd>{'⭐'.repeat(stats.starsEarned)}{'☆'.repeat(5 - stats.starsEarned)}</dd>
      </dl>

      <button type="button" onClick={() => onPlayAgain()}>
        Play Again ▶
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Manually verify in the dev server**

Run `npm run dev`, drive a game to bankruptcy or a win (or temporarily force `state.status` via the store for a quick check), and confirm the stats shown match `dayHistory` and that "Play Again" resets to a fresh day 1.

- [ ] **Step 3: Commit**

```bash
git add app/components/EndScreen.tsx
git commit -m "feat: add win/bankrupt End Screen component"
```
