'use client';

import { MilestoneDef } from '@/lib/types';

export interface MilestoneToastProps {
  milestone: MilestoneDef;
  onDismiss: () => void;
}

export default function MilestoneToast({ milestone, onDismiss }: MilestoneToastProps) {
  return (
    <div className="milestone-toast" role="status">
      <p>
        ⭐ New star! Unlocked: {milestone.unlockName}
      </p>
      <p>{milestone.unlockDescription}</p>
      <button type="button" onClick={onDismiss} aria-label="dismiss milestone notification">
        ✕
      </button>
    </div>
  );
}
