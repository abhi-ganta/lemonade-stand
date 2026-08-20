import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { applyPurchase } from '@/lib/logic/buying';
import { determineStatus } from '@/lib/logic/gameEnd';
import { DEFAULT_CONFIG } from '@/lib/config';
import { Resources } from '@/lib/types';

export async function POST(request: Request) {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['buying']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  let quantities: Partial<Resources>;
  try {
    quantities = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 });
  }

  try {
    const { resources, capital, cost } = applyPurchase(
      state.resources,
      state.capital,
      quantities,
      DEFAULT_CONFIG.resourceUnitCost
    );

    const status = determineStatus(
      capital,
      resources,
      DEFAULT_CONFIG.recipePerCup,
      state.starsEarned,
      state.status
    );

    const nextState = {
      ...state,
      resources,
      capital,
      todaysResourceSpend: state.todaysResourceSpend + cost,
      status,
    };
    setState(nextState);

    return NextResponse.json({ state: nextState }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid purchase';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
