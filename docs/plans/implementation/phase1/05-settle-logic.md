# Task: Day-Settle Logic (Ice Melt, Carryover, DayRecord)

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`.

**Goal:** A pure function that, given the day's ending resources/capital/tallies, produces the settled resources (ice zeroed, everything else unchanged) and a `DayRecord` for that day.

**Files:**
- Create: `lib/logic/settle.ts`
- Test: `lib/logic/settle.test.ts`

**Interfaces:**
- Consumes: `Resources`, `DayRecord` from `lib/types.ts`.
- Produces:

```ts
export interface SettleInput {
  dayNumber: number;
  startingCapital: number;
  endingCapital: number;
  resources: Resources; // resources as they stand at end of day, before ice melt
  customersTotal: number;
  customersServed: number;
  cupsSold: number;
  revenue: number;
  resourceSpend: number;
  endedEarly: boolean;
}

export function settleDay(input: SettleInput): { resources: Resources; record: DayRecord };
```

`settleDay` zeroes `resources.ice` in its returned `resources` (the melted amount equals the input's `resources.ice`) and leaves `cups`/`lemons`/`sugar` untouched. The returned `DayRecord.iceMelted` equals the pre-melt ice quantity.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/settle.test.ts
import { describe, it, expect } from 'vitest';
import { settleDay, SettleInput } from './settle';

const baseInput: SettleInput = {
  dayNumber: 3,
  startingCapital: 40,
  endingCapital: 55.5,
  resources: { ice: 4, cups: 12, lemons: 6, sugar: 9 },
  customersTotal: 20,
  customersServed: 20,
  cupsSold: 15,
  revenue: 37.5,
  resourceSpend: 3.0,
  endedEarly: false,
};

describe('settleDay', () => {
  it('zeroes ice and leaves other resources unchanged', () => {
    const { resources } = settleDay(baseInput);
    expect(resources).toEqual({ ice: 0, cups: 12, lemons: 6, sugar: 9 });
  });

  it('records the melted ice amount', () => {
    const { record } = settleDay(baseInput);
    expect(record.iceMelted).toBe(4);
  });

  it('carries every other field straight into the DayRecord', () => {
    const { record } = settleDay(baseInput);
    expect(record).toEqual({
      dayNumber: 3,
      startingCapital: 40,
      endingCapital: 55.5,
      customersTotal: 20,
      customersServed: 20,
      cupsSold: 15,
      revenue: 37.5,
      resourceSpend: 3.0,
      iceMelted: 4,
      endedEarly: false,
    });
  });

  it('handles zero leftover ice without error', () => {
    const { resources, record } = settleDay({ ...baseInput, resources: { ...baseInput.resources, ice: 0 } });
    expect(resources.ice).toBe(0);
    expect(record.iceMelted).toBe(0);
  });

  it('does not mutate the input resources object', () => {
    const before = { ...baseInput.resources };
    settleDay(baseInput);
    expect(baseInput.resources).toEqual(before);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/settle.test.ts
```

Expected: FAIL with "Cannot find module './settle'".

- [ ] **Step 3: Implement `lib/logic/settle.ts`**

```ts
import { Resources, DayRecord } from '../types';

export interface SettleInput {
  dayNumber: number;
  startingCapital: number;
  endingCapital: number;
  resources: Resources;
  customersTotal: number;
  customersServed: number;
  cupsSold: number;
  revenue: number;
  resourceSpend: number;
  endedEarly: boolean;
}

export function settleDay(input: SettleInput): { resources: Resources; record: DayRecord } {
  const iceMelted = input.resources.ice;
  const resources: Resources = { ...input.resources, ice: 0 };

  const record: DayRecord = {
    dayNumber: input.dayNumber,
    startingCapital: input.startingCapital,
    endingCapital: input.endingCapital,
    customersTotal: input.customersTotal,
    customersServed: input.customersServed,
    cupsSold: input.cupsSold,
    revenue: input.revenue,
    resourceSpend: input.resourceSpend,
    iceMelted,
    endedEarly: input.endedEarly,
  };

  return { resources, record };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/settle.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/settle.ts lib/logic/settle.test.ts
git commit -m "feat: add day-settle logic for ice melt and DayRecord creation"
```
