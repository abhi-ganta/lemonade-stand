'use client';

import { DayRecord, Resources } from '@/lib/types';

export interface DaySettledProps {
  record: DayRecord;
  remainingResources: Resources;
  onContinue: () => void;
}

export default function DaySettled({ record, remainingResources, onContinue }: DaySettledProps) {
  return (
    <div className="day-settled-overlay" role="dialog" aria-label="Day complete">
      <h1>Day {record.dayNumber} complete!</h1>
      <p>Cups sold: {record.cupsSold}</p>
      <p>Revenue: ${record.revenue.toFixed(2)}</p>
      {record.iceMelted > 0 && <p>🧊 {record.iceMelted} units of ice melted away</p>}
      {record.endedEarly && <p>You ran out of inventory before the day was over.</p>}
      <p>
        Remaining: Cups {remainingResources.cups}, Lemons {remainingResources.lemons}, Sugar{' '}
        {remainingResources.sugar}
      </p>
      <button type="button" onClick={onContinue}>
        Continue to Day {record.dayNumber + 1} ▶
      </button>
    </div>
  );
}
