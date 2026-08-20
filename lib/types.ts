export interface Resources {
  ice: number;
  cups: number;
  lemons: number;
  sugar: number;
}

export interface Player {
  name: string;
  standName: string;
  color: string;
}

export interface MilestoneDef {
  star: 1 | 2 | 3 | 4 | 5;
  capitalThreshold: number;
  unlockName: string;
  unlockDescription: string;
}

export interface GameConfig {
  startingCapital: number;
  startingResources: Resources;
  resourceUnitCost: Resources;
  recipePerCup: Resources;
  customerCountRange: [min: number, max: number];
  dayWindow: { startLabel: string; endLabel: string };
  milestones: MilestoneDef[]; // exactly 5 entries, ascending by star/threshold
}

export interface DayRecord {
  dayNumber: number;
  startingCapital: number;
  endingCapital: number;
  customersTotal: number;
  customersServed: number;
  cupsSold: number;
  revenue: number;
  resourceSpend: number;
  iceMelted: number;
  endedEarly: boolean;
}

export interface GameStats {
  daysSurvived: number;
  totalCupsSold: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  averagePricePerCup: number;
  starsEarned: number;
}

export type GameStatus = 'active' | 'won' | 'bankrupt';
export type DayPhase = 'buying' | 'pricing' | 'simulating' | 'settled';

export interface GameState {
  player: Player | null;
  status: GameStatus;
  phase: DayPhase;
  day: number;
  capital: number;
  resources: Resources;
  currentPrice: number;
  todaysCustomerCount: number;
  todaysArrivalTimes: string[];
  todaysCustomerIndex: number;
  todaysCupsSold: number;
  todaysRevenue: number;
  todaysResourceSpend: number;
  starsEarned: number;
  dayHistory: DayRecord[];
}

export interface CustomerTickResult {
  customerIndex: number;
  arrivalTime: string;
  priceAtAttempt: number;
  purchased: boolean;
  outOfInventory: boolean;
}
