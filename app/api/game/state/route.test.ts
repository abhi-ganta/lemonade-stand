import { describe, it, expect } from 'vitest';
import { GET } from './route';
import { resetGame, setState, getState } from '@/lib/store';

describe('GET /api/game/state', () => {
  it('returns the current in-memory GameState', async () => {
    resetGame();
    setState({ ...getState(), capital: 123.45 });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.capital).toBe(123.45);
  });
});
