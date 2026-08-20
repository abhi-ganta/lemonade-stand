import { describe, it, expect } from 'vitest';
import { settleDay, SettleInput } from '@/lib/logic/settle';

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
