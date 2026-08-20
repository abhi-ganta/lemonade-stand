import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';

describe('POST /api/day/settle', () => {
  it('is a no-op when the day is already settled (phase is buying)', async () => {
    resetGame();
    const before = getState();
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settled).toBe(false);
    expect(body.state).toEqual(before);
  });

  it('force-settles an in-progress day when called during simulating', async () => {
    resetGame();
    setState({
      ...getState(),
      phase: 'simulating',
      resources: { ice: 2, cups: 5, lemons: 5, sugar: 5 },
      todaysCustomerCount: 10,
      todaysCustomerIndex: 4,
      todaysCupsSold: 3,
      todaysRevenue: 7.5,
    });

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
    resetGame();
    setState({ ...getState(), status: 'bankrupt' });
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
