import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from '@/app/api/day/tick/route';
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

afterEach(() => {
  vi.restoreAllMocks();
});

function inSimulatingPhase(overrides: Partial<GameState> = {}) {
  mockState.current = buildGameState({
    phase: 'simulating',
    resources: { ice: 5, cups: 5, lemons: 5, sugar: 5 },
    currentPrice: 2,
    todaysCustomerCount: 3,
    todaysArrivalTimes: ['9:00 AM', '10:00 AM', '11:00 AM'],
    todaysCustomerIndex: 0,
    ...overrides,
  });
}

beforeEach(() => {
  mockState.current = buildGameState();
});

describe('POST /api/day/tick', () => {
  it('records a purchase and increments tallies when the roll is a sale', async () => {
    inSimulatingPhase();
    vi.spyOn(Math, 'random').mockReturnValue(0); // always buys (0 < any positive probability)

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tick.purchased).toBe(true);
    expect(body.tick.arrivalTime).toBe('9:00 AM');
    expect(body.state.todaysCupsSold).toBe(1);
    expect(body.state.todaysRevenue).toBe(2);
    expect(body.state.resources.ice).toBe(4);
    expect(body.state.todaysCustomerIndex).toBe(1);
  });

  it('records a walk-away without changing inventory when the roll misses', async () => {
    inSimulatingPhase();
    vi.spyOn(Math, 'random').mockReturnValue(0.999);

    const response = await POST();
    const body = await response.json();

    expect(body.tick.purchased).toBe(false);
    expect(body.state.resources.ice).toBe(5);
    expect(body.state.todaysCustomerIndex).toBe(1);
  });

  it('auto-settles the day when the last customer has been processed', async () => {
    inSimulatingPhase({ todaysCustomerCount: 1, todaysArrivalTimes: ['9:00 AM'], todaysCustomerIndex: 0 });
    vi.spyOn(Math, 'random').mockReturnValue(0.999);

    const response = await POST();
    const body = await response.json();

    expect(body.state.phase).toBe('buying');
    expect(body.state.dayHistory).toHaveLength(1);
    expect(body.state.dayHistory[0].endedEarly).toBe(false);
  });

  it('auto-settles the day early when inventory runs out', async () => {
    inSimulatingPhase({ resources: { ice: 0, cups: 5, lemons: 5, sugar: 5 } });

    const response = await POST();
    const body = await response.json();

    expect(body.tick.outOfInventory).toBe(true);
    expect(body.tick.purchased).toBe(false);
    expect(body.state.phase).toBe('buying');
    expect(body.state.dayHistory[0].endedEarly).toBe(true);
  });

  it('surfaces newly unlocked milestones when a sale crosses a threshold', async () => {
    mockState.current = buildGameState({
      phase: 'simulating',
      capital: DEFAULT_CONFIG.milestones[0].capitalThreshold - 1,
      currentPrice: 2,
      resources: { ice: 5, cups: 5, lemons: 5, sugar: 5 },
      todaysCustomerCount: 1,
      todaysArrivalTimes: ['9:00 AM'],
      todaysCustomerIndex: 0,
    });
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const response = await POST();
    const body = await response.json();

    expect(body.newlyUnlockedMilestones).toEqual([DEFAULT_CONFIG.milestones[0]]);
    expect(body.state.starsEarned).toBe(1);
  });

  it('rejects ticking while not in the simulating phase', async () => {
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
