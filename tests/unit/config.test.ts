import { describe, it, expect } from 'vitest';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('DEFAULT_CONFIG', () => {
  it('has exactly 5 milestones in ascending star and threshold order', () => {
    expect(DEFAULT_CONFIG.milestones).toHaveLength(5);
    const stars = DEFAULT_CONFIG.milestones.map((m) => m.star);
    expect(stars).toEqual([1, 2, 3, 4, 5]);
    const thresholds = DEFAULT_CONFIG.milestones.map((m) => m.capitalThreshold);
    expect(thresholds).toEqual([...thresholds].sort((a, b) => a - b));
  });

  it('has positive starting capital and non-negative starting resources', () => {
    expect(DEFAULT_CONFIG.startingCapital).toBeGreaterThan(0);
    for (const value of Object.values(DEFAULT_CONFIG.startingResources)) {
      expect(value).toBeGreaterThanOrEqual(0);
    }
  });
});
