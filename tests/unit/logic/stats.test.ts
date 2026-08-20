import { describe, it, expect } from 'vitest';
import { deriveStats } from '@/lib/logic/stats';
import { DayRecord } from '@/lib/types';

const day1: DayRecord = {
  dayNumber: 1, startingCapital: 20, endingCapital: 30,
  customersTotal: 10, customersServed: 10, cupsSold: 8,
  revenue: 20, resourceSpend: 5, iceMelted: 2, endedEarly: false,
};
const day2: DayRecord = {
  dayNumber: 2, startingCapital: 30, endingCapital: 48,
  customersTotal: 12, customersServed: 9, cupsSold: 9,
  revenue: 22.5, resourceSpend: 4, iceMelted: 1, endedEarly: true,
};

describe('deriveStats', () => {
  it('returns zeroed stats for an empty history without dividing by zero', () => {
    const stats = deriveStats([], 0);
    expect(stats).toEqual({
      daysSurvived: 0,
      totalCupsSold: 0,
      totalRevenue: 0,
      totalCost: 0,
      netProfit: 0,
      averagePricePerCup: 0,
      starsEarned: 0,
    });
  });

  it('sums cups, revenue, and cost across all days', () => {
    const stats = deriveStats([day1, day2], 2);
    expect(stats.daysSurvived).toBe(2);
    expect(stats.totalCupsSold).toBe(17);
    expect(stats.totalRevenue).toBeCloseTo(42.5);
    expect(stats.totalCost).toBeCloseTo(9);
  });

  it('computes net profit as revenue minus cost', () => {
    const stats = deriveStats([day1, day2], 2);
    expect(stats.netProfit).toBeCloseTo(33.5);
  });

  it('computes average price per cup as revenue divided by cups sold', () => {
    const stats = deriveStats([day1, day2], 2);
    expect(stats.averagePricePerCup).toBeCloseTo(42.5 / 17);
  });

  it('passes starsEarned through unchanged', () => {
    expect(deriveStats([day1], 3).starsEarned).toBe(3);
  });

  it('handles a history with zero cups sold without dividing by zero', () => {
    const zeroSalesDay: DayRecord = { ...day1, cupsSold: 0, revenue: 0 };
    const stats = deriveStats([zeroSalesDay], 0);
    expect(stats.averagePricePerCup).toBe(0);
  });
});
