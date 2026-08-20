# Task: UI — Day Settled Recap Screen + Milestone Toast

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md` (UI Screens §3, Milestone / Star System). Depends on `phase0/00-foundation.md`.
>
> **Note on testing:** manual play-testing only, per the spec's Testing Approach — no TDD steps in this task.
> **Design note:** the backend settles a day fully within the `tick` response (see `phase2/06-route-day-tick-settle.md`) — by the time the frontend sees the day-ending response, `state.phase` is already `'buying'` for the next day. This screen is therefore a **frontend-only transient overlay**: the root page holds onto the just-completed `DayRecord` (the last entry appended to `state.dayHistory`) and shows this overlay until the player dismisses it, then reveals the already-current Day Setup screen underneath.

**Goal:** A recap overlay shown right after a day ends (cups sold, revenue, ice melted, remaining inventory) with a "Continue" button, plus a small dismissible toast for a newly-unlocked milestone that can appear over this or any other screen.

**Files:**
- Create: `app/components/DaySettled.tsx`
- Create: `app/components/MilestoneToast.tsx`

**Interfaces:**
- Consumes: `DayRecord`, `Resources`, `MilestoneDef` from `lib/types.ts`.
- Produces:

```tsx
export interface DaySettledProps {
  record: DayRecord;
  remainingResources: Resources;
  onContinue: () => void;
}
export default function DaySettled(props: DaySettledProps): JSX.Element;
```

```tsx
export interface MilestoneToastProps {
  milestone: MilestoneDef;
  onDismiss: () => void;
}
export default function MilestoneToast(props: MilestoneToastProps): JSX.Element;
```

- [ ] **Step 1: Implement `app/components/DaySettled.tsx`**

```tsx
'use client';

import { DayRecord, Resources } from '@/lib/types';

export interface DaySettledProps {
  record: DayRecord;
  remainingResources: Resources;
  onContinue: () => void;
}

export default function DaySettled({ record, remainingResources, onContinue }: DaySettledProps) {
  return (
    <div className="day-settled-overlay" role="dialog" aria-label="Day complete">
      <h1>Day {record.dayNumber} complete!</h1>
      <p>Cups sold: {record.cupsSold}</p>
      <p>Revenue: ${record.revenue.toFixed(2)}</p>
      {record.iceMelted > 0 && <p>🧊 {record.iceMelted} units of ice melted away</p>}
      {record.endedEarly && <p>You ran out of inventory before the day was over.</p>}
      <p>
        Remaining: Cups {remainingResources.cups}, Lemons {remainingResources.lemons}, Sugar{' '}
        {remainingResources.sugar}
      </p>
      <button type="button" onClick={onContinue}>
        Continue to Day {record.dayNumber + 1} ▶
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Implement `app/components/MilestoneToast.tsx`**

```tsx
'use client';

import { MilestoneDef } from '@/lib/types';

export interface MilestoneToastProps {
  milestone: MilestoneDef;
  onDismiss: () => void;
}

export default function MilestoneToast({ milestone, onDismiss }: MilestoneToastProps) {
  return (
    <div className="milestone-toast" role="status">
      <p>
        ⭐ New star! Unlocked: {milestone.unlockName}
      </p>
      <p>{milestone.unlockDescription}</p>
      <button type="button" onClick={onDismiss} aria-label="dismiss milestone notification">
        ✕
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Manually verify in the dev server**

Run `npm run dev` and confirm (once wired to the root page): the recap overlay appears immediately after a day's last tick, shows correct cups/revenue/ice-melted numbers, and "Continue" dismisses it to reveal the next day's Day Setup screen; a milestone toast appears and can be dismissed independently of the recap overlay.

- [ ] **Step 4: Commit**

```bash
git add app/components/DaySettled.tsx app/components/MilestoneToast.tsx
git commit -m "feat: add Day Settled recap overlay and milestone toast components"
```
