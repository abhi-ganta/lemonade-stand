'use client';

import { DayRecord, Resources } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface DaySettledProps {
  record: DayRecord;
  remainingResources: Resources;
  onContinue: () => void;
}

export default function DaySettled({ record, remainingResources, onContinue }: DaySettledProps) {
  return (
    <div
      role="dialog"
      aria-label="Day complete"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-6 backdrop-blur-sm"
    >
      <Card className="w-full max-w-sm border-2 border-lemon shadow-xl">
        <CardHeader className="text-center">
          <span className="mx-auto text-4xl">🌇</span>
          <CardTitle className="font-heading text-2xl">Day {record.dayNumber} complete!</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Cups sold</dt>
            <dd className="text-right font-mono tabular-nums">{record.cupsSold}</dd>
            <dt className="text-muted-foreground">Revenue</dt>
            <dd className="text-right font-mono tabular-nums">${record.revenue.toFixed(2)}</dd>
          </dl>

          {record.iceMelted > 0 && (
            <p className="text-sm text-muted-foreground">🧊 {record.iceMelted} units of ice melted away</p>
          )}
          {record.endedEarly && (
            <p className="text-sm text-destructive">You ran out of inventory before the day was over.</p>
          )}

          <p className="text-sm text-muted-foreground">
            Remaining: Cups {remainingResources.cups}, Lemons {remainingResources.lemons}, Sugar{' '}
            {remainingResources.sugar}
          </p>

          <Button type="button" size="lg" onClick={onContinue} className="mt-2 rounded-full font-heading">
            Continue to Day {record.dayNumber + 1} ▶
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
