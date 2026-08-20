'use client';

import { GameState, CustomerTickResult } from '@/lib/types';

export interface DaySimulationProps {
  state: GameState;
  feed: CustomerTickResult[];
  onPriceChange: (price: number) => void;
}

export default function DaySimulation({ state, feed, onPriceChange }: DaySimulationProps) {
  const progress =
    state.todaysCustomerCount === 0 ? 0 : state.todaysCustomerIndex / state.todaysCustomerCount;
  const latestLabel = feed.length > 0 ? feed[feed.length - 1].arrivalTime : '8:00 AM';

  return (
    <div className="day-simulation">
      <header style={state.player ? { borderColor: state.player.color } : undefined}>
        <h1>{state.player?.standName ?? 'Lemonade Stand'} — Day {state.day}</h1>
        <p>Capital: ${state.capital.toFixed(2)}</p>
      </header>

      <div className="clock-progress" aria-label="day progress">
        <div className="clock-progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
        <span>{latestLabel}</span>
      </div>

      <section>
        <h2>Price per Cup (adjust anytime)</h2>
        <input
          type="range"
          min={0}
          max={10}
          step={0.25}
          value={state.currentPrice}
          onChange={(event) => onPriceChange(Number(event.target.value))}
        />
        <span>${state.currentPrice.toFixed(2)}</span>
      </section>

      <section>
        <h2>Remaining Inventory</h2>
        <ul>
          <li>Cups: {state.resources.cups}</li>
          <li>Ice: {state.resources.ice}</li>
          <li>Lemons: {state.resources.lemons}</li>
          <li>Sugar: {state.resources.sugar}</li>
        </ul>
      </section>

      <section>
        <h2>Live Feed</h2>
        <ul className="live-feed">
          {[...feed].reverse().map((tick) => (
            <li key={tick.customerIndex}>
              {tick.arrivalTime}{' '}
              {tick.purchased
                ? `✅ Sold a cup — $${tick.priceAtAttempt.toFixed(2)}`
                : tick.outOfInventory
                ? '❌ Turned away — out of stock'
                : '❌ Walked away'}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
