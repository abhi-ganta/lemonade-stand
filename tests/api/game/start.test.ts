import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/game/start/route';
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
    resetGame: () => {
      mockState.current = buildGameState();
      return mockState.current;
    },
  };
});

beforeEach(() => {
  mockState.current = buildGameState();
});

describe('POST /api/game/start', () => {
  it('returns a fresh GameState at day 1 with starting capital and resources', async () => {
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
    expect(body.state.phase).toBe('buying');
    expect(body.state.capital).toBe(DEFAULT_CONFIG.startingCapital);
    expect(body.state.resources).toEqual(DEFAULT_CONFIG.startingResources);
    expect(body.state.dayHistory).toEqual([]);
  });

  it('resets an in-progress or finished game back to day 1', async () => {
    mockState.current = { ...buildGameState(), day: 7, status: 'bankrupt', capital: -5 };

    const response = await POST();
    const body = await response.json();

    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
  });
});
