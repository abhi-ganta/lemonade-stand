import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('POST /api/game/start', () => {
  it('returns a fresh GameState at day 1 with starting capital and resources', async () => {
    resetGame(); // simulate a prior game existing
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
    const { setState, getState } = await import('@/lib/store');
    setState({ ...getState(), day: 7, status: 'bankrupt', capital: -5 });

    const response = await POST();
    const body = await response.json();

    expect(body.state.day).toBe(1);
    expect(body.state.status).toBe('active');
  });
});
