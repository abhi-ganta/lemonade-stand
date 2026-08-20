import { describe, it, expect, beforeEach } from 'vitest';
import { getState, resetGame, setState, assertPhase, assertActive, GamePhaseError, GameStatusError } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';

describe('store', () => {
  beforeEach(() => {
    resetGame();
  });

  it('resetGame initializes state from DEFAULT_CONFIG', () => {
    const state = resetGame();
    expect(state.status).toBe('active');
    expect(state.phase).toBe('buying');
    expect(state.day).toBe(1);
    expect(state.capital).toBe(DEFAULT_CONFIG.startingCapital);
    expect(state.resources).toEqual(DEFAULT_CONFIG.startingResources);
    expect(state.starsEarned).toBe(0);
    expect(state.dayHistory).toEqual([]);
  });

  it('getState returns the same state resetGame produced', () => {
    const reset = resetGame();
    expect(getState()).toEqual(reset);
  });

  it('setState persists changes visible to subsequent getState calls', () => {
    const state = getState();
    setState({ ...state, capital: 999 });
    expect(getState().capital).toBe(999);
  });

  it('assertPhase passes when current phase is allowed', () => {
    const state = resetGame();
    expect(() => assertPhase(state, ['buying', 'pricing'])).not.toThrow();
  });

  it('assertPhase throws GamePhaseError when current phase is not allowed', () => {
    const state = resetGame();
    expect(() => assertPhase(state, ['simulating'])).toThrow(GamePhaseError);
  });

  it('assertActive passes when status is active', () => {
    const state = resetGame();
    expect(() => assertActive(state)).not.toThrow();
  });

  it('assertActive throws GameStatusError when status is not active', () => {
    const state = { ...resetGame(), status: 'bankrupt' as const };
    expect(() => assertActive(state)).toThrow(GameStatusError);
  });
});
