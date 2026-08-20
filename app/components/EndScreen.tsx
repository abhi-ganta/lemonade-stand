'use client';

import { DayRecord, Player } from '@/lib/types';
import { deriveStats } from '@/lib/logic/stats';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface EndScreenProps {
  status: 'won' | 'bankrupt';
  dayHistory: DayRecord[];
  starsEarned: number;
  player: Player | null;
  onPlayAgain: () => void | Promise<void>;
}

export default function EndScreen({ status, dayHistory, starsEarned, player, onPlayAgain }: EndScreenProps) {
  const stats = deriveStats(dayHistory, starsEarned);
  const won = status === 'won';
  const accent = player?.color ?? '#F5C518';

  return (
    <div
      className="flex min-h-screen items-center justify-center p-6"
      style={{
        background: won
          ? `radial-gradient(circle at top, ${accent}33, var(--background) 60%)`
          : undefined,
      }}
    >
      <Card className="w-full max-w-md border-2 shadow-xl" style={{ borderColor: accent }}>
        <CardHeader className="text-center">
          <span className="mx-auto text-5xl">{won ? '🏆' : '💀'}</span>
          <CardTitle className="font-heading text-3xl">{won ? 'You Win!' : 'Bankrupt'}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {player ? `${player.name}, ` : ''}
            {won
              ? `you built a lemonade empire${player ? ` at ${player.standName}` : ''}.`
              : 'better luck next time.'}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-muted/50 p-4 text-sm">
            <dt className="text-muted-foreground">Days survived</dt>
            <dd className="text-right font-mono tabular-nums">{stats.daysSurvived}</dd>
            <dt className="text-muted-foreground">Cups sold</dt>
            <dd className="text-right font-mono tabular-nums">{stats.totalCupsSold}</dd>
            <dt className="text-muted-foreground">Total revenue</dt>
            <dd className="text-right font-mono tabular-nums">${stats.totalRevenue.toFixed(2)}</dd>
            <dt className="text-muted-foreground">Total cost</dt>
            <dd className="text-right font-mono tabular-nums">${stats.totalCost.toFixed(2)}</dd>
            <dt className="text-muted-foreground">Net profit</dt>
            <dd className="text-right font-mono tabular-nums">${stats.netProfit.toFixed(2)}</dd>
            <dt className="text-muted-foreground">Avg price/cup</dt>
            <dd className="text-right font-mono tabular-nums">${stats.averagePricePerCup.toFixed(2)}</dd>
          </dl>

          <p className="text-center text-lg" aria-label={`${stats.starsEarned} of 5 stars`}>
            {'⭐'.repeat(stats.starsEarned)}
            <span className="opacity-25">{'⭐'.repeat(5 - stats.starsEarned)}</span>
          </p>

          <Button
            type="button"
            size="lg"
            onClick={() => onPlayAgain()}
            className="rounded-full font-heading text-base text-white"
            style={{ backgroundColor: accent }}
          >
            Play Again ▶
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
