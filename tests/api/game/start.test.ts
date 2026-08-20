import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/game/start/route';
import type { GameState } from '@/lib/types';
import { DEFAULT_CONFIG, PLAYER_COLOR_PALETTE } from '@/lib/config';
import { buildGameState } from '../helpers';

function req(body: unknown) {
  return new Request('http://localhost/api/game/start', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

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
  it('returns a fresh GameState at day 1 with starting capital and resources when called with no body', async () => {
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
    expect(body.state.phase).toBe('buying');
    expect(body.state.capital).toBe(DEFAULT_CONFIG.startingCapital);
    expect(body.state.resources).toEqual(DEFAULT_CONFIG.startingResources);
    expect(body.state.dayHistory).toEqual([]);
    expect(body.state.player).toBeNull();
  });

  it('resets an in-progress or finished game back to day 1', async () => {
    mockState.current = { ...buildGameState(), day: 7, status: 'bankrupt', capital: -5 };

    const response = await POST();
    const body = await response.json();

    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
  });

  it('resets the game and sets the player when a valid character is posted', async () => {
    const response = await POST(
      req({ name: 'Alice', standName: "Alice's Stand", color: PLAYER_COLOR_PALETTE[0] })
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.day).toBe(1);
    expect(body.state.player).toEqual({
      name: 'Alice',
      standName: "Alice's Stand",
      color: PLAYER_COLOR_PALETTE[0],
    });
  });

  it('rejects an invalid character payload without resetting the game', async () => {
    mockState.current = { ...buildGameState(), day: 4, capital: 999 };

    const response = await POST(req({ name: '', standName: 'Stand', color: PLAYER_COLOR_PALETTE[0] }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/name is required/);
    expect(mockState.current!.day).toBe(4);
    expect(mockState.current!.capital).toBe(999);
  });

  it('rejects a color not in the palette', async () => {
    const response = await POST(req({ name: 'Alice', standName: 'Stand', color: '#000000' }));
    expect(response.status).toBe(400);
  });
});
