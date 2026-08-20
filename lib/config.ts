import { GameConfig } from './types';

export const DEFAULT_CONFIG: GameConfig = {
  startingCapital: 20,
  startingResources: { ice: 10, cups: 10, lemons: 10, sugar: 10 },
  resourceUnitCost: { ice: 0.05, cups: 0.10, lemons: 0.25, sugar: 0.10 },
  recipePerCup: { ice: 1, cups: 1, lemons: 1, sugar: 1 },
  customerCountRange: [10, 30],
  dayWindow: { startLabel: '8:00 AM', endLabel: '4:00 PM' },
  milestones: [
    { star: 1, capitalThreshold: 50, unlockName: 'Juicer Upgrade', unlockDescription: 'A faster juicer speeds up your morning prep.' },
    { star: 2, capitalThreshold: 100, unlockName: 'Fancy Sign', unlockDescription: 'A hand-painted sign catches more eyes.' },
    { star: 3, capitalThreshold: 200, unlockName: 'Roller Cart', unlockDescription: 'Trade the folding table for a proper cart.' },
    { star: 4, capitalThreshold: 400, unlockName: 'Corner Lot Location', unlockDescription: 'You snag the best corner in town.' },
    { star: 5, capitalThreshold: 800, unlockName: 'Lemonade Empire', unlockDescription: 'You did it. Total lemonade domination.' },
  ],
};
