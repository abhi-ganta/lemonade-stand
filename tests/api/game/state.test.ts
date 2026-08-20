import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/game/state/route';
import type { GameState } from '@/lib/types';
import { buildGameState } from '../helpers';

const mockState = vi.hoisted(() => ({ current: null as GameState | null }));

vi.mock('@/lib/store', async () => {
  const actual = await vi.importActual<typeof import('@/lib/store')>('@/lib/store');
  return {
    ...actual,
    getState: () => mockState.current as GameState,
  };
});

beforeEach(() => {
  mockState.current = buildGameState({ capital: 123.45 });
});

describe('GET /api/game/state', () => {
  it('returns the current in-memory GameState', async () => {
    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.capital).toBe(123.45);
  });
});
