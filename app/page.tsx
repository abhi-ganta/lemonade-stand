'use client';

import { useEffect, useRef, useState } from 'react';
import { GameState, CustomerTickResult, DayRecord, MilestoneDef } from '@/lib/types';
import { DEFAULT_CONFIG } from '@/lib/config';
import CharacterCreation from '@/app/components/CharacterCreation';
import DaySetup from '@/app/components/DaySetup';
import DaySimulation from '@/app/components/DaySimulation';
import DaySettled from '@/app/components/DaySettled';
import MilestoneToast from '@/app/components/MilestoneToast';
import EndScreen from '@/app/components/EndScreen';

const TICK_INTERVAL_MS = 600;

async function postJson(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? `request to ${url} failed`);
  }
  return data;
}

export default function Page() {
  const [state, setState] = useState<GameState | null>(null);
  const [feed, setFeed] = useState<CustomerTickResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [settledRecap, setSettledRecap] = useState<DayRecord | null>(null);
  const [milestoneQueue, setMilestoneQueue] = useState<MilestoneDef[]>([]);
  const [showCharacterCreation, setShowCharacterCreation] = useState(false);
  const dayHistoryLengthRef = useRef(0);
  const tickInFlightRef = useRef(false);

  useEffect(() => {
    fetch('/api/game/state')
      .then((res) => res.json())
      .then((data) => {
        dayHistoryLengthRef.current = data.state.dayHistory.length;
        setState(data.state);
        setShowCharacterCreation(data.state.player === null);
      })
      .catch((error) => {
        setErrorMessage(error instanceof Error ? error.message : 'failed to load game state');
      });
  }, []);

  useEffect(() => {
    if (state?.status !== 'active' || state?.phase !== 'simulating') return;

    const interval = setInterval(async () => {
      if (tickInFlightRef.current) return;
      tickInFlightRef.current = true;
      try {
        const data = await postJson('/api/day/tick');
        setFeed((prev) => [...prev, data.tick]);
        if (data.newlyUnlockedMilestones.length > 0) {
          setMilestoneQueue((prev) => [...prev, ...data.newlyUnlockedMilestones]);
        }
        if (data.state.dayHistory.length > dayHistoryLengthRef.current) {
          dayHistoryLengthRef.current = data.state.dayHistory.length;
          setSettledRecap(data.state.dayHistory[data.state.dayHistory.length - 1]);
          setFeed([]);
        }
        setState(data.state);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'tick failed');
      } finally {
        tickInFlightRef.current = false;
      }
    }, TICK_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [state?.phase, state?.status]);

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background font-heading text-lg text-muted-foreground">
        Squeezing lemons…
      </div>
    );
  }

  async function handleBuy(quantities: Partial<import('@/lib/types').Resources>) {
    try {
      const data = await postJson('/api/day/buy', quantities);
      setState(data.state);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'purchase failed');
    }
  }

  async function handleSetPrice(price: number) {
    try {
      const data = await postJson('/api/day/price', { price });
      setState(data.state);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'price update failed');
    }
  }

  async function handleOpenStand() {
    try {
      const data = await postJson('/api/day/start-simulating');
      setState(data.state);
      setFeed([]);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'could not open the stand');
    }
  }

  function handlePlayAgain() {
    setErrorMessage(null);
    setShowCharacterCreation(true);
  }

  async function handleCharacterSubmit(character: { name: string; standName: string; color: string }) {
    try {
      const data = await postJson('/api/game/start', character);
      dayHistoryLengthRef.current = 0;
      setFeed([]);
      setSettledRecap(null);
      setMilestoneQueue([]);
      setErrorMessage(null);
      setState(data.state);
      setShowCharacterCreation(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'could not start a new game');
    }
  }

  if (showCharacterCreation) {
    return (
      <CharacterCreation
        defaultName={state.player?.name}
        defaultStandName={state.player?.standName}
        defaultColor={state.player?.color}
        onSubmit={handleCharacterSubmit}
        errorMessage={errorMessage}
      />
    );
  }

  if (state.status === 'won' || state.status === 'bankrupt') {
    return (
      <EndScreen
        status={state.status}
        dayHistory={state.dayHistory}
        starsEarned={state.starsEarned}
        player={state.player}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  return (
    <>
      {milestoneQueue[0] && (
        <MilestoneToast
          milestone={milestoneQueue[0]}
          onDismiss={() => setMilestoneQueue((prev) => prev.slice(1))}
        />
      )}

      {settledRecap && (
        <DaySettled
          record={settledRecap}
          remainingResources={state.resources}
          onContinue={() => setSettledRecap(null)}
        />
      )}

      {!settledRecap && state.phase === 'simulating' && (
        <DaySimulation state={state} feed={feed} onPriceChange={handleSetPrice} />
      )}

      {!settledRecap && state.phase !== 'simulating' && (
        <DaySetup
          state={state}
          config={DEFAULT_CONFIG}
          onBuy={handleBuy}
          onSetPrice={handleSetPrice}
          onOpenStand={handleOpenStand}
          errorMessage={errorMessage}
        />
      )}
    </>
  );
}
