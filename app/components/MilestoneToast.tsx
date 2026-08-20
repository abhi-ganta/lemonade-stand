'use client';

import { MilestoneDef } from '@/lib/types';

export interface MilestoneToastProps {
  milestone: MilestoneDef;
  onDismiss: () => void;
}

export default function MilestoneToast({ milestone, onDismiss }: MilestoneToastProps) {
  return (
    <div
      role="status"
      className="fixed top-4 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 animate-in slide-in-from-top-4 fade-in duration-300"
    >
      <div className="relative flex items-start gap-3 rounded-2xl border-2 border-lemon bg-card px-4 py-3 shadow-xl">
        <span className="text-2xl" aria-hidden>
          ⭐
        </span>
        <div className="flex-1">
          <p className="font-heading text-sm font-semibold text-ink">New star! Unlocked: {milestone.unlockName}</p>
          <p className="text-xs text-muted-foreground">{milestone.unlockDescription}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="dismiss milestone notification"
          className="shrink-0 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
