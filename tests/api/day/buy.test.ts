import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/day/buy/route';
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

function req(body: unknown) {
  return new Request('http://localhost/api/day/buy', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockState.current = buildGameState();
});

describe('POST /api/day/buy', () => {
  it('adds purchased resources and deducts cost from capital', async () => {
    const response = await POST(req({ ice: 10, lemons: 2 }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.resources.ice).toBe(DEFAULT_CONFIG.startingResources.ice + 10);
    expect(body.state.resources.lemons).toBe(DEFAULT_CONFIG.startingResources.lemons + 2);
    const expectedCost = 10 * DEFAULT_CONFIG.resourceUnitCost.ice + 2 * DEFAULT_CONFIG.resourceUnitCost.lemons;
    expect(body.state.capital).toBeCloseTo(DEFAULT_CONFIG.startingCapital - expectedCost);
    expect(body.state.todaysResourceSpend).toBeCloseTo(expectedCost);
  });

  it('rejects a purchase costing more than current capital', async () => {
    const response = await POST(req({ lemons: 100000 }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/insufficient capital/);
    expect(mockState.current!.capital).toBe(DEFAULT_CONFIG.startingCapital); // unchanged
  });

  it('rejects a negative quantity', async () => {
    const response = await POST(req({ ice: -5 }));
    expect(response.status).toBe(400);
  });

  it('rejects buying while not in the buying phase', async () => {
    mockState.current = { ...mockState.current!, phase: 'simulating' };
    const response = await POST(req({ ice: 1 }));
    expect(response.status).toBe(409);
  });

  it('rejects buying once the game is no longer active', async () => {
    mockState.current = { ...mockState.current!, status: 'bankrupt' };
    const response = await POST(req({ ice: 1 }));
    expect(response.status).toBe(409);
  });
});
