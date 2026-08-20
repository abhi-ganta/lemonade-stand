import { Resources } from '../types';

export function calculateCost(quantities: Partial<Resources>, unitCost: Resources): number {
  let total = 0;
  for (const key of Object.keys(quantities) as (keyof Resources)[]) {
    total += (quantities[key] ?? 0) * unitCost[key];
  }
  return total;
}

export function canAfford(cost: number, capital: number): boolean {
  return cost <= capital;
}

export function applyPurchase(
  resources: Resources,
  capital: number,
  quantities: Partial<Resources>,
  unitCost: Resources
): { resources: Resources; capital: number; cost: number } {
  for (const value of Object.values(quantities)) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error('invalid quantity');
    }
  }

  const cost = calculateCost(quantities, unitCost);
  if (!canAfford(cost, capital)) {
    throw new Error('insufficient capital');
  }

  const nextResources: Resources = { ...resources };
  for (const key of Object.keys(quantities) as (keyof Resources)[]) {
    nextResources[key] += quantities[key] ?? 0;
  }

  return { resources: nextResources, capital: capital - cost, cost };
}
