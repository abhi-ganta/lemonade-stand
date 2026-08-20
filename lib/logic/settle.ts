import { Resources, DayRecord } from '../types';

export interface SettleInput {
  dayNumber: number;
  startingCapital: number;
  endingCapital: number;
  resources: Resources;
  customersTotal: number;
  customersServed: number;
  cupsSold: number;
  revenue: number;
  resourceSpend: number;
  endedEarly: boolean;
}

export function settleDay(input: SettleInput): { resources: Resources; record: DayRecord } {
  const iceMelted = input.resources.ice;
  const resources: Resources = { ...input.resources, ice: 0 };

  const record: DayRecord = {
    dayNumber: input.dayNumber,
    startingCapital: input.startingCapital,
    endingCapital: input.endingCapital,
    customersTotal: input.customersTotal,
    customersServed: input.customersServed,
    cupsSold: input.cupsSold,
    revenue: input.revenue,
    resourceSpend: input.resourceSpend,
    iceMelted,
    endedEarly: input.endedEarly,
  };

  return { resources, record };
}
