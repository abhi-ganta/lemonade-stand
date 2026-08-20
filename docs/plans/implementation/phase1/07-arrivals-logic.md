# Task: Arrival-Time Generation Logic

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`.

**Goal:** A pure function that generates `count` display timestamps spread (with jitter, not evenly spaced) across the day window (e.g. "8:00 AM" to "4:00 PM"), sorted ascending, for `GameState.todaysArrivalTimes`.

**Files:**
- Create: `lib/logic/arrivals.ts`
- Test: `lib/logic/arrivals.test.ts`

**Interfaces:**
- Consumes: `GameConfig['dayWindow']` shape (`{ startLabel: string; endLabel: string }`) from `lib/types.ts`.
- Produces:

```ts
export function generateArrivalTimes(
  count: number,
  dayWindow: { startLabel: string; endLabel: string },
  rng: () => number // injected RNG, 0 <= rng() < 1, for deterministic tests
): string[];
```

Labels are 12-hour clock strings like `"8:00 AM"` / `"4:00 PM"` (hour, then optional `:MM`, then `AM`/`PM`, minutes zero-padded to 2 digits). Output has exactly `count` entries, each a label in the same format, sorted ascending by time-of-day, all falling within `[startLabel, endLabel]` inclusive.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/arrivals.test.ts
import { describe, it, expect } from 'vitest';
import { generateArrivalTimes } from './arrivals';

const dayWindow = { startLabel: '8:00 AM', endLabel: '4:00 PM' };

function parseLabelToMinutes(label: string): number {
  const match = label.match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!match) throw new Error(`bad label: ${label}`);
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const period = match[3];
  if (period === 'AM' && hour === 12) hour = 0;
  if (period === 'PM' && hour !== 12) hour += 12;
  return hour * 60 + minute;
}

describe('generateArrivalTimes', () => {
  it('returns exactly `count` labels', () => {
    const times = generateArrivalTimes(15, dayWindow, () => 0.5);
    expect(times).toHaveLength(15);
  });

  it('returns an empty array for count 0', () => {
    expect(generateArrivalTimes(0, dayWindow, () => 0.5)).toEqual([]);
  });

  it('sorts labels ascending by time of day', () => {
    let i = 0;
    const seq = [0.9, 0.1, 0.5, 0.3, 0.7];
    const rng = () => seq[i++ % seq.length];
    const times = generateArrivalTimes(5, dayWindow, rng);
    const minutes = times.map(parseLabelToMinutes);
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
  });

  it('keeps every label within the day window', () => {
    const startMin = parseLabelToMinutes(dayWindow.startLabel);
    const endMin = parseLabelToMinutes(dayWindow.endLabel);
    const times = generateArrivalTimes(30, dayWindow, () => Math.random());
    for (const label of times) {
      const m = parseLabelToMinutes(label);
      expect(m).toBeGreaterThanOrEqual(startMin);
      expect(m).toBeLessThanOrEqual(endMin);
    }
  });

  it('produces labels in the "H:MM AM/PM" format', () => {
    const times = generateArrivalTimes(3, dayWindow, () => 0.25);
    for (const label of times) {
      expect(label).toMatch(/^\d{1,2}:\d{2} (AM|PM)$/);
    }
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/arrivals.test.ts
```

Expected: FAIL with "Cannot find module './arrivals'".

- [ ] **Step 3: Implement `lib/logic/arrivals.ts`**

```ts
function parseLabelToMinutes(label: string): number {
  const match = label.match(/^(\d{1,2}):?(\d{2})? (AM|PM)$/);
  if (!match) throw new Error(`bad time label: ${label}`);
  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3];
  if (period === 'AM' && hour === 12) hour = 0;
  if (period === 'PM' && hour !== 12) hour += 12;
  return hour * 60 + minute;
}

function minutesToLabel(totalMinutes: number): string {
  const hour24 = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  let hour12 = hour24 % 12;
  if (hour12 === 0) hour12 = 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function generateArrivalTimes(
  count: number,
  dayWindow: { startLabel: string; endLabel: string },
  rng: () => number
): string[] {
  if (count === 0) return [];

  const startMin = parseLabelToMinutes(dayWindow.startLabel);
  const endMin = parseLabelToMinutes(dayWindow.endLabel);
  const span = endMin - startMin;

  const minutesList: number[] = [];
  for (let i = 0; i < count; i++) {
    minutesList.push(startMin + Math.floor(rng() * (span + 1)));
  }
  minutesList.sort((a, b) => a - b);

  return minutesList.map(minutesToLabel);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/arrivals.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/arrivals.ts lib/logic/arrivals.test.ts
git commit -m "feat: add arrival-time generation logic for the day simulation"
```
