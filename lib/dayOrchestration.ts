import { GameState } from './types';
import { DEFAULT_CONFIG } from './config';
import { settleDay } from './logic/settle';
import { determineStatus } from './logic/gameEnd';

export function settleCurrentDay(state: GameState, endedEarly: boolean): GameState {
  const startingCapital =
    state.dayHistory.length > 0
      ? state.dayHistory[state.dayHistory.length - 1].endingCapital
      : DEFAULT_CONFIG.startingCapital;

  const { resources, record } = settleDay({
    dayNumber: state.day,
    startingCapital,
    endingCapital: state.capital,
    resources: state.resources,
    customersTotal: state.todaysCustomerCount,
    customersServed: state.todaysCustomerIndex,
    cupsSold: state.todaysCupsSold,
    revenue: state.todaysRevenue,
    resourceSpend: state.todaysResourceSpend,
    endedEarly,
  });

  const status = determineStatus(
    state.capital,
    resources,
    DEFAULT_CONFIG.recipePerCup,
    state.starsEarned,
    state.status
  );

  return {
    ...state,
    resources,
    status,
    phase: 'buying',
    day: state.day + 1,
    todaysResourceSpend: 0,
    dayHistory: [...state.dayHistory, record],
  };
}
