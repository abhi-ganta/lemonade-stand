import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

function req(body: unknown) {
  return new Request('http://localhost/api/day/buy', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/day/buy', () => {
  it('adds purchased resources and deducts cost from capital', async () => {
    resetGame();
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
    resetGame();
    const response = await POST(req({ lemons: 100000 }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/insufficient capital/);
    expect(getState().capital).toBe(DEFAULT_CONFIG.startingCapital); // unchanged
  });

  it('rejects a negative quantity', async () => {
    resetGame();
    const response = await POST(req({ ice: -5 }));
    expect(response.status).toBe(400);
  });

  it('rejects buying while not in the buying phase', async () => {
    resetGame();
    setState({ ...getState(), phase: 'simulating' });
    const response = await POST(req({ ice: 1 }));
    expect(response.status).toBe(409);
  });

  it('rejects buying once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'bankrupt' });
    const response = await POST(req({ ice: 1 }));
    expect(response.status).toBe(409);
  });
});
