import { describe, it, expect } from 'vitest';
import { checkMilestones } from '@/lib/logic/milestones';
import { MilestoneDef } from '@/lib/types';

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
