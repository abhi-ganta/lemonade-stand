import { NextResponse } from 'next/server';
import { getState, setState, assertActive, assertPhase, GamePhaseError, GameStatusError } from '@/lib/store';
import { rollCustomerOutcome } from '@/lib/logic/probability';
import { checkMilestones } from '@/lib/logic/milestones';
import { determineStatus } from '@/lib/logic/gameEnd';
import { settleCurrentDay } from '@/lib/dayOrchestration';
import { DEFAULT_CONFIG } from '@/lib/config';
import { CustomerTickResult } from '@/lib/types';

export async function POST() {
  const state = getState();

  try {
    assertActive(state);
    assertPhase(state, ['simulating']);
  } catch (error) {
    if (error instanceof GamePhaseError || error instanceof GameStatusError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  const customerIndex = state.todaysCustomerIndex;
  const arrivalTime = state.todaysArrivalTimes[customerIndex];
  const outcome = rollCustomerOutcome(state.resources, DEFAULT_CONFIG.recipePerCup, state.currentPrice, Math.random);

  const tick: CustomerTickResult = {
    customerIndex,
    arrivalTime,
    priceAtAttempt: state.currentPrice,
    purchased: outcome.purchased,
    outOfInventory: outcome.outOfInventory,
  };

  if (outcome.outOfInventory) {
    const settled = settleCurrentDay(state, true);
    setState(settled);
    return NextResponse.json({ tick, state: settled, newlyUnlockedMilestones: [] }, { status: 200 });
  }

  let resources = state.resources;
  let capital = state.capital;
  let todaysCupsSold = state.todaysCupsSold;
  let todaysRevenue = state.todaysRevenue;

  if (outcome.purchased) {
    resources = {
      ice: resources.ice - DEFAULT_CONFIG.recipePerCup.ice,
      cups: resources.cups - DEFAULT_CONFIG.recipePerCup.cups,
      lemons: resources.lemons - DEFAULT_CONFIG.recipePerCup.lemons,
      sugar: resources.sugar - DEFAULT_CONFIG.recipePerCup.sugar,
    };
    capital += state.currentPrice;
    todaysCupsSold += 1;
    todaysRevenue += state.currentPrice;
  }

  const { newlyUnlocked, starsEarned } = checkMilestones(capital, DEFAULT_CONFIG.milestones, state.starsEarned);
  const status = determineStatus(capital, resources, DEFAULT_CONFIG.recipePerCup, starsEarned, state.status);

  const afterTick = {
    ...state,
    resources,
    capital,
    todaysCupsSold,
    todaysRevenue,
    todaysCustomerIndex: customerIndex + 1,
    starsEarned,
    status,
  };

  if (afterTick.todaysCustomerIndex >= afterTick.todaysCustomerCount || afterTick.status !== 'active') {
    const settled = settleCurrentDay(afterTick, false);
    setState(settled);
    return NextResponse.json({ tick, state: settled, newlyUnlockedMilestones: newlyUnlocked }, { status: 200 });
  }

  setState(afterTick);
  return NextResponse.json({ tick, state: afterTick, newlyUnlockedMilestones: newlyUnlocked }, { status: 200 });
}
