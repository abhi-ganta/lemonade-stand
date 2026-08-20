import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';

export async function POST(request: Request) {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['buying', 'pricing', 'simulating']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  let payload: { price?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 });
  }

  const price = payload.price;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: 'price must be a non-negative finite number' }, { status: 400 });
  }

  const nextState = { ...state, currentPrice: price };
  setState(nextState);

  return NextResponse.json({ state: nextState }, { status: 200 });
}
