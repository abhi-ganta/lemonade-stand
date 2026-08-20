import { GameConfig } from './types';

export const PLAYER_COLOR_PALETTE: string[] = [
  '#F97316', // orange
  '#EAB308', // yellow
  '#22C55E', // green
  '#06B6D4', // cyan
  '#3B82F6', // blue
  '#A855F7', // purple
  '#EC4899', // pink
  '#EF4444', // red
];

export const NAME_MAX_LENGTH = 30;

export const DEFAULT_CONFIG: GameConfig = {
  startingCapital: 20,
  startingResources: { ice: 10, cups: 10, lemons: 10, sugar: 10 },
  resourceUnitCost: { ice: 0.05, cups: 0.10, lemons: 0.20, sugar: 0.05 },
  recipePerCup: { ice: 1, cups: 1, lemons: 1, sugar: 1 },
  customerCountRange: [10, 30],
  dayWindow: { startLabel: '8:00 AM', endLabel: '4:00 PM' },
  milestones: [
    { star: 1, capitalThreshold: 40, unlockName: 'The Squeeze-O-Matic 3000', unlockDescription: 'Retire your bare hands. This thing juices a lemon in one crank.' },
    { star: 2, capitalThreshold: 80, unlockName: 'Stand Glow-Up', unlockDescription: 'Out with the wobbly card table, in with a stand that turns heads.' },
    { star: 3, capitalThreshold: 150, unlockName: 'Prime Real Estate', unlockDescription: "You scouted the busiest corner in town, and it's yours now." },
    { star: 4, capitalThreshold: 250, unlockName: 'Enlist a Sidekick', unlockDescription: 'Recruit a business partner to squeeze lemons while you count cash.' },
    { star: 5, capitalThreshold: 400, unlockName: 'Lemonade Mogul', unlockDescription: "You did it. You're the name everyone in town knows." },
  ],
};
