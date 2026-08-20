import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { resetGame, setState, getState } from '@/lib/store';

function req(body: unknown) {
  return new Request('http://localhost/api/day/price', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/day/price', () => {
  it('sets currentPrice while in the buying phase', async () => {
    resetGame();
    const response = await POST(req({ price: 2.75 }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.state.currentPrice).toBe(2.75);
  });

  it('sets currentPrice while in the simulating phase (live slider)', async () => {
    resetGame();
    setState({ ...getState(), phase: 'simulating' });
    const response = await POST(req({ price: 3.5 }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.state.currentPrice).toBe(3.5);
  });

  it('rejects a negative price', async () => {
    resetGame();
    const response = await POST(req({ price: -1 }));
    expect(response.status).toBe(400);
    expect(getState().currentPrice).toBe(0);
  });

  it('rejects a non-numeric price', async () => {
    resetGame();
    const response = await POST(req({ price: 'free' }));
    expect(response.status).toBe(400);
  });

  it('rejects setting price once the day is settled', async () => {
    resetGame();
    setState({ ...getState(), phase: 'settled' });
    const response = await POST(req({ price: 2 }));
    expect(response.status).toBe(409);
  });

  it('rejects setting price once the game is no longer active', async () => {
    resetGame();
    setState({ ...getState(), status: 'won' });
    const response = await POST(req({ price: 2 }));
    expect(response.status).toBe(409);
  });
});
