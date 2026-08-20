import { DayRecord, GameStats } from '../types';

export function deriveStats(dayHistory: DayRecord[], starsEarned: number): GameStats {
  const totalCupsSold = dayHistory.reduce((sum, d) => sum + d.cupsSold, 0);
  const totalRevenue = dayHistory.reduce((sum, d) => sum + d.revenue, 0);
  const totalCost = dayHistory.reduce((sum, d) => sum + d.resourceSpend, 0);

  return {
    daysSurvived: dayHistory.length,
    totalCupsSold,
    totalRevenue,
    totalCost,
    netProfit: totalRevenue - totalCost,
    averagePricePerCup: totalCupsSold === 0 ? 0 : totalRevenue / totalCupsSold,
    starsEarned,
  };
}
