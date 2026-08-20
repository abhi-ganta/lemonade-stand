import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { settleCurrentDay } from '@/lib/dayOrchestration';

export async function POST() {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['simulating', 'buying']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  if (state.phase === 'buying') {
    return NextResponse.json({ state, settled: false }, { status: 200 });
  }

  const endedEarly = state.todaysCustomerIndex < state.todaysCustomerCount;
  const settled = settleCurrentDay(state, endedEarly);
  setState(settled);

  return NextResponse.json({ state: settled, settled: true }, { status: 200 });
}
