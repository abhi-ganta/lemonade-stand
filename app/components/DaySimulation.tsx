'use client';

import { GameState, CustomerTickResult } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';

export interface DaySimulationProps {
  state: GameState;
  feed: CustomerTickResult[];
  onPriceChange: (price: number) => void;
}

const RESOURCE_EMOJI = { cups: '🥤', ice: '🧊', lemons: '🍋', sugar: '🧂' } as const;

export default function DaySimulation({ state, feed, onPriceChange }: DaySimulationProps) {
  const progress =
    state.todaysCustomerCount === 0 ? 0 : state.todaysCustomerIndex / state.todaysCustomerCount;
  const latestLabel = feed.length > 0 ? feed[feed.length - 1].arrivalTime : '8:00 AM';
  const accent = state.player?.color ?? '#F5C518';

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-5 bg-background p-6">
      <header
        className="rounded-2xl border-2 bg-card px-5 py-4 shadow-sm"
        style={{ borderColor: accent }}
      >
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Day {state.day} · Open for Business</p>
        <div className="flex items-end justify-between">
          <h1 className="font-heading text-2xl leading-tight text-ink">{state.player?.standName ?? 'Lemonade Stand'}</h1>
          <p className="font-mono text-2xl font-semibold tabular-nums text-ink">${state.capital.toFixed(2)}</p>
        </div>
      </header>

      {/* Signature element: a sundial arc sweeping 8am -> 4pm in the player's color */}
      <div
        className="relative mx-auto flex size-36 items-center justify-center rounded-full transition-[background]"
        style={{ background: `conic-gradient(${accent} ${progress * 360}deg, var(--muted) ${progress * 360}deg)` }}
        aria-label="day progress"
        role="img"
      >
        <div className="flex size-28 flex-col items-center justify-center rounded-full bg-card text-center shadow-inner">
          <span className="text-2xl" aria-hidden>
            ☀️
          </span>
          <span className="font-mono text-xs text-muted-foreground">{latestLabel}</span>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Price per Cup (adjust anytime)</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <Slider
            value={state.currentPrice}
            min={0}
            max={10}
            step={0.25}
            onValueChange={(value) => onPriceChange(value as number)}
            className="flex-1"
          />
          <span className="w-16 shrink-0 text-right font-mono text-lg tabular-nums">${state.currentPrice.toFixed(2)}</span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Remaining Inventory</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {(Object.keys(RESOURCE_EMOJI) as (keyof typeof RESOURCE_EMOJI)[]).map((key) => (
            <Badge key={key} variant="outline" className="gap-1.5 rounded-full px-3 py-1 text-sm capitalize">
              <span>{RESOURCE_EMOJI[key]}</span>
              {key}: <span className="font-mono tabular-nums">{state.resources[key]}</span>
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Live Feed</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex max-h-64 flex-col-reverse gap-1.5 overflow-y-auto">
            {[...feed].reverse().map((tick) => (
              <li
                key={tick.customerIndex}
                className={`flex items-center gap-2 rounded-lg border-l-4 bg-muted/40 px-3 py-1.5 text-sm ${
                  tick.purchased ? 'border-leaf' : 'border-destructive/60'
                }`}
              >
                <span className="font-mono text-xs text-muted-foreground">{tick.arrivalTime}</span>
                <span>
                  {tick.purchased
                    ? `✅ Sold a cup — $${tick.priceAtAttempt.toFixed(2)}`
                    : tick.outOfInventory
                    ? '❌ Turned away — out of stock'
                    : '❌ Walked away'}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
