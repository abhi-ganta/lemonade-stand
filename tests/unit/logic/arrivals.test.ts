import { describe, it, expect } from 'vitest';
import { generateArrivalTimes } from '@/lib/logic/arrivals';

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
