import { describe, it, expect } from 'vitest';
import { settleCurrentDay } from '@/lib/dayOrchestration';
import { resetGame, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('settleCurrentDay', () => {
  it('melts ice, appends a DayRecord, resets per-day tallies, and advances to the next day', () => {
    resetGame();
    const state = {
      ...getState(),
      phase: 'simulating' as const,
      resources: { ice: 3, cups: 8, lemons: 4, sugar: 6 },
      capital: 35,
      todaysCustomerCount: 10,
      todaysCustomerIndex: 10,
      todaysCupsSold: 7,
      todaysRevenue: 17.5,
      todaysResourceSpend: 2.5,
    };

    const next = settleCurrentDay(state, false);

    expect(next.resources).toEqual({ ice: 0, cups: 8, lemons: 4, sugar: 6 });
    expect(next.phase).toBe('buying');
    expect(next.day).toBe(state.day + 1);
    expect(next.todaysResourceSpend).toBe(0);
    expect(next.dayHistory).toHaveLength(1);
    expect(next.dayHistory[0]).toEqual({
      dayNumber: state.day,
      startingCapital: DEFAULT_CONFIG.startingCapital,
      endingCapital: 35,
      customersTotal: 10,
      customersServed: 10,
      cupsSold: 7,
      revenue: 17.5,
      resourceSpend: 2.5,
      iceMelted: 3,
      endedEarly: false,
    });
  });

  it('uses the previous DayRecord endingCapital as the next startingCapital', () => {
    resetGame();
    const day1Settled = settleCurrentDay(
      { ...getState(), phase: 'simulating', capital: 50, todaysCustomerCount: 5, todaysCustomerIndex: 5 },
      false
    );
    const day2Settled = settleCurrentDay({ ...day1Settled, phase: 'simulating', capital: 70 }, true);
    expect(day2Settled.dayHistory[1].startingCapital).toBe(50);
    expect(day2Settled.dayHistory[1].endedEarly).toBe(true);
  });

  it('flips status to bankrupt when settling leaves 0 capital and no resources for a cup', () => {
    resetGame();
    const next = settleCurrentDay(
      { ...getState(), phase: 'simulating', capital: 0, resources: { ice: 0, cups: 0, lemons: 0, sugar: 0 } },
      true
    );
    expect(next.status).toBe('bankrupt');
  });
});
