import { Resources } from '../types';

const BASE_PRICE = 2.0;
const BASE_PROBABILITY = 0.7;
const ELASTICITY = 0.15; // probability drop per $1 above BASE_PRICE
const MIN_PROBABILITY = 0.05;
const MAX_PROBABILITY = 0.95;

export function purchaseProbability(price: number): number {
  const raw = BASE_PROBABILITY - ELASTICITY * (price - BASE_PRICE);
  return Math.min(MAX_PROBABILITY, Math.max(MIN_PROBABILITY, raw));
}

export function hasEnoughForOneCup(resources: Resources, recipePerCup: Resources): boolean {
  return (Object.keys(recipePerCup) as (keyof Resources)[]).every(
    (key) => resources[key] >= recipePerCup[key]
  );
}

export function rollCustomerOutcome(
  resources: Resources,
  recipePerCup: Resources,
  price: number,
  rng: () => number
): { purchased: boolean; outOfInventory: boolean } {
  if (!hasEnoughForOneCup(resources, recipePerCup)) {
    return { purchased: false, outOfInventory: true };
  }
  const purchased = rng() < purchaseProbability(price);
  return { purchased, outOfInventory: false };
}
