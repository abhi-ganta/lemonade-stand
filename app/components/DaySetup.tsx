'use client';

import { useState } from 'react';
import { GameState, GameConfig, Resources } from '@/lib/types';
import { calculateCost } from '@/lib/logic/buying';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';

export interface DaySetupProps {
  state: GameState;
  config: GameConfig;
  onBuy: (quantities: Partial<Resources>) => void | Promise<void>;
  onSetPrice: (price: number) => void | Promise<void>;
  onOpenStand: () => void | Promise<void>;
  errorMessage: string | null;
}

const RESOURCE_KEYS: (keyof Resources)[] = ['ice', 'cups', 'lemons', 'sugar'];
const RESOURCE_EMOJI: Record<keyof Resources, string> = { ice: '🧊', cups: '🥤', lemons: '🍋', sugar: '🧂' };

export default function DaySetup({ state, config, onBuy, onSetPrice, onOpenStand, errorMessage }: DaySetupProps) {
  const [pendingQuantities, setPendingQuantities] = useState<Record<keyof Resources, number>>({
    ice: 0,
    cups: 0,
    lemons: 0,
    sugar: 0,
  });

  const costToday = calculateCost(pendingQuantities, config.resourceUnitCost);
  const accent = state.player?.color ?? '#F5C518';

  function updateQuantity(key: keyof Resources, value: number) {
    setPendingQuantities((prev) => ({ ...prev, [key]: Math.max(0, value) }));
  }

  async function handleBuyClick(key: keyof Resources) {
    const quantity = pendingQuantities[key];
    if (quantity <= 0) return;
    await onBuy({ [key]: quantity });
    setPendingQuantities((prev) => ({ ...prev, [key]: 0 }));
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-5 bg-background p-6">
      <header
        className="rounded-2xl border-2 bg-card px-5 py-4 shadow-sm"
        style={{ borderColor: accent }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Day {state.day}</p>
            <h1 className="font-heading text-2xl leading-tight text-ink">
              {state.player?.standName ?? 'Lemonade Stand'}
            </h1>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-semibold tabular-nums text-ink">${state.capital.toFixed(2)}</p>
            <p aria-label={`${state.starsEarned} of 5 stars`} className="text-lg leading-none">
              {'⭐'.repeat(state.starsEarned)}
              <span className="opacity-25">{'⭐'.repeat(5 - state.starsEarned)}</span>
            </p>
          </div>
        </div>
      </header>

      {errorMessage && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {RESOURCE_KEYS.map((key) => (
            <Badge key={key} variant="outline" className="gap-1.5 rounded-full px-3 py-1 text-sm capitalize">
              <span>{RESOURCE_EMOJI[key]}</span>
              {key}: <span className="font-mono tabular-nums">{state.resources[key]}</span>
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Buy More</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {RESOURCE_KEYS.map((key) => (
            <div key={key} className="flex items-center gap-3">
              <label htmlFor={`qty-${key}`} className="flex-1 text-sm capitalize">
                {RESOURCE_EMOJI[key]} {key}{' '}
                <span className="font-mono text-muted-foreground">${config.resourceUnitCost[key].toFixed(2)}/ea</span>
              </label>
              <Input
                id={`qty-${key}`}
                type="number"
                min={0}
                value={pendingQuantities[key]}
                onChange={(event) => updateQuantity(key, Number(event.target.value))}
                className="w-20 text-right font-mono"
              />
              <Button type="button" variant="secondary" size="sm" onClick={() => handleBuyClick(key)}>
                Buy
              </Button>
            </div>
          ))}
          <p className="text-right font-mono text-sm text-muted-foreground">
            Cost today: <span className="text-ink">${costToday.toFixed(2)}</span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Price per Cup</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <Slider
            value={state.currentPrice}
            min={0}
            max={10}
            step={0.25}
            onValueChange={(value) => onSetPrice(value as number)}
            className="flex-1"
          />
          <span className="w-16 shrink-0 text-right font-mono text-lg tabular-nums">${state.currentPrice.toFixed(2)}</span>
        </CardContent>
      </Card>

      <Button
        type="button"
        size="lg"
        onClick={() => onOpenStand()}
        className="rounded-full py-6 font-heading text-lg text-white shadow-md"
        style={{ backgroundColor: accent }}
      >
        Open the Stand ▶
      </Button>
    </div>
  );
}
