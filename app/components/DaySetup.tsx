'use client';

import { useState } from 'react';
import { GameState, GameConfig, Resources } from '@/lib/types';

export interface DaySetupProps {
  state: GameState;
  config: GameConfig;
  onBuy: (quantities: Partial<Resources>) => void | Promise<void>;
  onSetPrice: (price: number) => void | Promise<void>;
  onOpenStand: () => void | Promise<void>;
  errorMessage: string | null;
}

const RESOURCE_KEYS: (keyof Resources)[] = ['ice', 'cups', 'lemons', 'sugar'];

export default function DaySetup({ state, config, onBuy, onSetPrice, onOpenStand, errorMessage }: DaySetupProps) {
  const [pendingQuantities, setPendingQuantities] = useState<Record<keyof Resources, number>>({
    ice: 0,
    cups: 0,
    lemons: 0,
    sugar: 0,
  });

  const costToday = RESOURCE_KEYS.reduce(
    (sum, key) => sum + pendingQuantities[key] * config.resourceUnitCost[key],
    0
  );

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
    <div className="day-setup">
      <header style={state.player ? { borderColor: state.player.color } : undefined}>
        <h1>{state.player?.standName ?? 'Lemonade Stand'} — Day {state.day}</h1>
        <p>Capital: ${state.capital.toFixed(2)}</p>
        <p>Stars: {'⭐'.repeat(state.starsEarned)}{'☆'.repeat(5 - state.starsEarned)}</p>
      </header>

      {errorMessage && <p role="alert">{errorMessage}</p>}

      <section>
        <h2>Inventory</h2>
        <ul>
          {RESOURCE_KEYS.map((key) => (
            <li key={key}>
              {key}: {state.resources[key]}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Buy More</h2>
        {RESOURCE_KEYS.map((key) => (
          <div key={key} className="buy-row">
            <label htmlFor={`qty-${key}`}>{key} (${config.resourceUnitCost[key].toFixed(2)}/ea)</label>
            <input
              id={`qty-${key}`}
              type="number"
              min={0}
              value={pendingQuantities[key]}
              onChange={(event) => updateQuantity(key, Number(event.target.value))}
            />
            <button type="button" onClick={() => handleBuyClick(key)}>
              Buy
            </button>
          </div>
        ))}
        <p>Cost today: ${costToday.toFixed(2)}</p>
      </section>

      <section>
        <h2>Price per Cup</h2>
        <input
          type="range"
          min={0}
          max={10}
          step={0.25}
          value={state.currentPrice}
          onChange={(event) => onSetPrice(Number(event.target.value))}
        />
        <span>${state.currentPrice.toFixed(2)}</span>
      </section>

      <button
        type="button"
        onClick={() => onOpenStand()}
        style={state.player ? { backgroundColor: state.player.color } : undefined}
      >
        Open the Stand
      </button>
    </div>
  );
}
