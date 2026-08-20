import { GameState } from '@/lib/types';
import { DEFAULT_CONFIG } from '@/lib/config';

/**
 * Builds a fresh GameState fixture matching what `resetGame()` produces
 * in the real store, for use as the initial state in mocked API tests.
 */
export function buildGameState(overrides: Partial<GameState> = {}): GameState {
  return {
    player: null,
    status: 'active',
    phase: 'buying',
    day: 1,
    capital: DEFAULT_CONFIG.startingCapital,
    resources: { ...DEFAULT_CONFIG.startingResources },
    currentPrice: 0,
    todaysCustomerCount: 0,
    todaysArrivalTimes: [],
    todaysCustomerIndex: 0,
    todaysCupsSold: 0,
    todaysRevenue: 0,
    todaysResourceSpend: 0,
    starsEarned: 0,
    dayHistory: [],
    ...overrides,
  };
}
