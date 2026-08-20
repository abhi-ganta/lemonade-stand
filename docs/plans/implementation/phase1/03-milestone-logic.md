# Task: Milestone-Crossing Detection Logic

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`.

**Goal:** A pure function that, given current capital, the milestone definitions, and how many stars are already earned, returns any newly-crossed milestones (handling the case where a single capital jump crosses more than one threshold at once) plus the updated star count.

**Files:**
- Create: `lib/logic/milestones.ts`
- Test: `lib/logic/milestones.test.ts`

**Interfaces:**
- Consumes: `MilestoneDef` from `lib/types.ts`.
- Produces:

```ts
export function checkMilestones(
  capital: number,
  milestones: MilestoneDef[], // ascending by star/threshold, length 5
  starsAlreadyEarned: number
): { newlyUnlocked: MilestoneDef[]; starsEarned: number };
```

`starsEarned` in the result is `starsAlreadyEarned` plus the count of `newlyUnlocked`. `newlyUnlocked` is empty if `starsAlreadyEarned` is already 5 or capital hasn't crossed the next threshold. Milestones are only ever unlocked in ascending order — a threshold is only checked once all prior thresholds are already earned.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/logic/milestones.test.ts
import { describe, it, expect } from 'vitest';
import { checkMilestones } from './milestones';
import { MilestoneDef } from '../types';

const milestones: MilestoneDef[] = [
  { star: 1, capitalThreshold: 50, unlockName: 'A', unlockDescription: 'a' },
  { star: 2, capitalThreshold: 100, unlockName: 'B', unlockDescription: 'b' },
  { star: 3, capitalThreshold: 200, unlockName: 'C', unlockDescription: 'c' },
  { star: 4, capitalThreshold: 400, unlockName: 'D', unlockDescription: 'd' },
  { star: 5, capitalThreshold: 800, unlockName: 'E', unlockDescription: 'e' },
];

describe('checkMilestones', () => {
  it('returns no unlocks when capital is below the next threshold', () => {
    const result = checkMilestones(40, milestones, 0);
    expect(result).toEqual({ newlyUnlocked: [], starsEarned: 0 });
  });

  it('unlocks exactly one milestone when capital crosses one threshold', () => {
    const result = checkMilestones(60, milestones, 0);
    expect(result.newlyUnlocked).toEqual([milestones[0]]);
    expect(result.starsEarned).toBe(1);
  });

  it('unlocks multiple milestones in one jump, in ascending order', () => {
    const result = checkMilestones(250, milestones, 0);
    expect(result.newlyUnlocked).toEqual([milestones[0], milestones[1], milestones[2]]);
    expect(result.starsEarned).toBe(3);
  });

  it('does not re-unlock milestones already earned', () => {
    const result = checkMilestones(60, milestones, 1);
    expect(result).toEqual({ newlyUnlocked: [], starsEarned: 1 });
  });

  it('returns no unlocks once all 5 stars are already earned', () => {
    const result = checkMilestones(10000, milestones, 5);
    expect(result).toEqual({ newlyUnlocked: [], starsEarned: 5 });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/logic/milestones.test.ts
```

Expected: FAIL with "Cannot find module './milestones'".

- [ ] **Step 3: Implement `lib/logic/milestones.ts`**

```ts
import { MilestoneDef } from '../types';

export function checkMilestones(
  capital: number,
  milestones: MilestoneDef[],
  starsAlreadyEarned: number
): { newlyUnlocked: MilestoneDef[]; starsEarned: number } {
  const newlyUnlocked: MilestoneDef[] = [];
  let stars = starsAlreadyEarned;

  for (const milestone of milestones) {
    if (milestone.star <= stars) continue;
    if (milestone.star !== stars + 1) break; // must unlock in order
    if (capital >= milestone.capitalThreshold) {
      newlyUnlocked.push(milestone);
      stars = milestone.star;
    } else {
      break;
    }
  }

  return { newlyUnlocked, starsEarned: stars };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/logic/milestones.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/logic/milestones.ts lib/logic/milestones.test.ts
git commit -m "feat: add milestone-crossing detection logic"
```
