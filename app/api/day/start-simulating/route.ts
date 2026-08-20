import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { generateArrivalTimes } from '@/lib/logic/arrivals';
import { DEFAULT_CONFIG } from '@/lib/config';

export async function POST() {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['buying', 'pricing']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  const [min, max] = DEFAULT_CONFIG.customerCountRange;
  const todaysCustomerCount = min + Math.floor(Math.random() * (max - min + 1));
  const todaysArrivalTimes = generateArrivalTimes(todaysCustomerCount, DEFAULT_CONFIG.dayWindow, Math.random);

  const nextState = {
    ...state,
    phase: 'simulating' as const,
    todaysCustomerCount,
    todaysArrivalTimes,
    todaysCustomerIndex: 0,
    todaysCupsSold: 0,
    todaysRevenue: 0,
  };
  setState(nextState);

  return NextResponse.json({ state: nextState }, { status: 200 });
}
