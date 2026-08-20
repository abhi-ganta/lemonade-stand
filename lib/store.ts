import { GameState, GameConfig, DayPhase } from './types';
import { DEFAULT_CONFIG } from './config';

export class GamePhaseError extends Error {}
export class GameStatusError extends Error {}

function buildInitialState(config: GameConfig): GameState {
  return {
    player: null,
    status: 'active',
    phase: 'buying',
    day: 1,
    capital: config.startingCapital,
    resources: { ...config.startingResources },
    currentPrice: 0,
    todaysCustomerCount: 0,
    todaysArrivalTimes: [],
    todaysCustomerIndex: 0,
    todaysCupsSold: 0,
    todaysRevenue: 0,
    todaysResourceSpend: 0,
    starsEarned: 0,
    dayHistory: [],
  };
}

let state: GameState = buildInitialState(DEFAULT_CONFIG);

export function getState(): GameState {
  return state;
}

export function resetGame(config: GameConfig = DEFAULT_CONFIG): GameState {
  state = buildInitialState(config);
  return state;
}

export function setState(next: GameState): GameState {
  state = next;
  return state;
}

export function assertPhase(current: GameState, allowed: DayPhase[]): void {
  if (!allowed.includes(current.phase)) {
    throw new GamePhaseError(
      `expected phase to be one of [${allowed.join(', ')}], got '${current.phase}'`
    );
  }
}

export function assertActive(current: GameState): void {
  if (current.status !== 'active') {
    throw new GameStatusError(`game is not active (status: '${current.status}')`);
  }
}
