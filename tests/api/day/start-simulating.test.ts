import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/day/start-simulating/route';
import type { GameState } from '@/lib/types';
import { DEFAULT_CONFIG } from '@/lib/config';
import { buildGameState } from '../helpers';

const mockState = vi.hoisted(() => ({ current: null as GameState | null }));

vi.mock('@/lib/store', async () => {
  const actual = await vi.importActual<typeof import('@/lib/store')>('@/lib/store');
  return {
    ...actual,
    getState: () => mockState.current as GameState,
    setState: (next: GameState) => {
      mockState.current = next;
      return next;
    },
  };
});

beforeEach(() => {
  mockState.current = buildGameState();
});

describe('POST /api/day/start-simulating', () => {
  it('rolls a customer count within the configured range and generates matching arrival times', async () => {
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.phase).toBe('simulating');
    const [min, max] = DEFAULT_CONFIG.customerCountRange;
    expect(body.state.todaysCustomerCount).toBeGreaterThanOrEqual(min);
    expect(body.state.todaysCustomerCount).toBeLessThanOrEqual(max);
    expect(body.state.todaysArrivalTimes).toHaveLength(body.state.todaysCustomerCount);
  });

  it('resets per-day tallies to 0', async () => {
    const response = await POST();
    const body = await response.json();
    expect(body.state.todaysCustomerIndex).toBe(0);
    expect(body.state.todaysCupsSold).toBe(0);
    expect(body.state.todaysRevenue).toBe(0);
  });

  it('rejects starting simulation while not in the buying or pricing phase', async () => {
    mockState.current = { ...mockState.current!, phase: 'simulating' };
    const response = await POST();
    expect(response.status).toBe(409);
  });

  it('rejects starting simulation once the game is no longer active', async () => {
    mockState.current = { ...mockState.current!, status: 'won' };
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
