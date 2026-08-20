import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('POST /api/day/start-simulating', () => {
  it('rolls a customer count within the configured range and generates matching arrival times', async () => {
    resetGame();
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.state.phase).toBe('simulating');
    const [min, max] = DEFAULT_CONFIG.customerCountRange;
    expect(body.state.todaysCustomerCount).toBeGreaterThanOrEqual(min);
    expect(body.state.todaysCustomerCount).toBeLessThanOrEqual(max);
    expect(body.state.todaysArrivalTimes).toHaveLength(body.state.todaysCustomerCount);
  });

  it('resets per-day tallies to 0', async () => {
    resetGame();
    const response = await POST();
    const body = await response.json();
    expect(body.state.todaysCustomerIndex).toBe(0);
    expect(body.state.todaysCupsSold).toBe(0);
    expect(body.state.todaysRevenue).toBe(0);
  });

  it('rejects starting simulation while not in the buying or pricing phase', async () => {
    resetGame();
    setState({ ...getState(), phase: 'simulating' });
    const response = await POST();
    expect(response.status).toBe(409);
  });

  it('rejects starting simulation once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'won' });
    const response = await POST();
    expect(response.status).toBe(409);
  });
});
