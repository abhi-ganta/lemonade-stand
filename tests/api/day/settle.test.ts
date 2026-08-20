import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/day/settle/route';
import type { GameState } from '@/lib/types';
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

describe('POST /api/day/settle', () => {
  it('is a no-op when the day is already settled (phase is buying)', async () => {
    const before = mockState.current;
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settled).toBe(false);
    expect(body.state).toEqual(before);
  });

  it('force-settles an in-progress day when called during simulating', async () => {
    mockState.current = {
      ...mockState.current!,
      phase: 'simulating',
      resources: { ice: 2, cups: 5, lemons: 5, sugar: 5 },
      todaysCustomerCount: 10,
      todaysCustomerIndex: 4,
      todaysCupsSold: 3,
      todaysRevenue: 7.5,
    };

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settled).toBe(true);
    expect(body.state.phase).toBe('buying');
    expect(body.state.resources.ice).toBe(0);
    expect(body.state.dayHistory).toHaveLength(1);
    expect(body.state.dayHistory[0].endedEarly).toBe(true);
    expect(body.state.dayHistory[0].customersServed).toBe(4);
  });

  it('rejects settling once the game is no longer active', async () => {
    mockState.current = { ...mockState.current!, status: 'bankrupt' };
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
