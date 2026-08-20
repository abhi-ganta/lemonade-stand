'use client';

import { DayRecord } from '@/lib/types';
import { deriveStats } from '@/lib/logic/stats';

export interface EndScreenProps {
  status: 'won' | 'bankrupt';
  dayHistory: DayRecord[];
  starsEarned: number;
  onPlayAgain: () => void | Promise<void>;
}

export default function EndScreen({ status, dayHistory, starsEarned, onPlayAgain }: EndScreenProps) {
  const stats = deriveStats(dayHistory, starsEarned);

  return (
    <div className="end-screen">
      <h1>{status === 'won' ? '🏆 YOU WIN!' : '💀 BANKRUPT'}</h1>
      <p>{status === 'won' ? 'You built a lemonade empire.' : 'Better luck next time.'}</p>

      <dl>
        <dt>Days survived</dt>
        <dd>{stats.daysSurvived}</dd>
        <dt>Cups sold</dt>
        <dd>{stats.totalCupsSold}</dd>
        <dt>Total revenue</dt>
        <dd>${stats.totalRevenue.toFixed(2)}</dd>
        <dt>Total cost</dt>
        <dd>${stats.totalCost.toFixed(2)}</dd>
        <dt>Net profit</dt>
        <dd>${stats.netProfit.toFixed(2)}</dd>
        <dt>Average price/cup</dt>
        <dd>${stats.averagePricePerCup.toFixed(2)}</dd>
        <dt>Stars earned</dt>
        <dd>{'⭐'.repeat(stats.starsEarned)}{'☆'.repeat(5 - stats.starsEarned)}</dd>
      </dl>

      <button type="button" onClick={() => onPlayAgain()}>
        Play Again ▶
      </button>
    </div>
  );
}
