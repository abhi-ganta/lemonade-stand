import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/day/price/route';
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

function req(body: unknown) {
  return new Request('http://localhost/api/day/price', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockState.current = buildGameState();
});

describe('POST /api/day/price', () => {
  it('sets currentPrice while in the buying phase', async () => {
    const response = await POST(req({ price: 2.75 }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.state.currentPrice).toBe(2.75);
  });

  it('sets currentPrice while in the simulating phase (live slider)', async () => {
    mockState.current = { ...mockState.current!, phase: 'simulating' };
    const response = await POST(req({ price: 3.5 }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.state.currentPrice).toBe(3.5);
  });

  it('rejects a negative price', async () => {
    const response = await POST(req({ price: -1 }));
    expect(response.status).toBe(400);
    expect(mockState.current!.currentPrice).toBe(0);
  });

  it('rejects a non-numeric price', async () => {
    const response = await POST(req({ price: 'free' }));
    expect(response.status).toBe(400);
  });

  it('rejects setting price once the day is settled', async () => {
    mockState.current = { ...mockState.current!, phase: 'settled' };
    const response = await POST(req({ price: 2 }));
    expect(response.status).toBe(409);
  });

  it('rejects setting price once the game is no longer active', async () => {
    mockState.current = { ...mockState.current!, status: 'won' };
    const response = await POST(req({ price: 2 }));
    expect(response.status).toBe(409);
  });
});
