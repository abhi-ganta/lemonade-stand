import { Resources, GameStatus } from '../types';
import { hasEnoughForOneCup } from './probability';

export function isBankrupt(capital: number, resources: Resources, recipePerCup: Resources): boolean {
  return capital <= 0 && !hasEnoughForOneCup(resources, recipePerCup);
}

export function isWon(starsEarned: number): boolean {
  return starsEarned >= 5;
}

export function determineStatus(
  capital: number,
  resources: Resources,
  recipePerCup: Resources,
  starsEarned: number,
  currentStatus: GameStatus
): GameStatus {
  if (currentStatus === 'won' || currentStatus === 'bankrupt') {
    return currentStatus;
  }
  if (isWon(starsEarned)) return 'won';
  if (isBankrupt(capital, resources, recipePerCup)) return 'bankrupt';
  return 'active';
}
