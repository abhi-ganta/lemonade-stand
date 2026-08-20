# Task: GameState Store — Singleton, Reset, Phase Guards

> Part of `docs/plans/implementation/README.md`. Read that file's Global Constraints before starting. Spec: `docs/specs/2026-08-20-lemonade-stand-design.md`. Depends on `phase0/00-foundation.md`. **This task must land before any `phase2/0N-route-*.md` task** — every route imports this module.

**Goal:** A single module-level `GameState` singleton (per spec Known Limitation #1/#2: in-memory, local-only, no sessions) with `getState`/`resetGame`/`setState`, plus guard helpers routes use to reject calls in the wrong phase/status.

**Files:**
- Create: `lib/store.ts`
- Test: `lib/store.test.ts`

**Interfaces:**
- Consumes: `GameState`, `DayPhase`, `GameStatus`, `GameConfig` from `lib/types.ts`; `DEFAULT_CONFIG` from `lib/config.ts`.
- Produces (exact names/types every `phase2/0N-route-*.md` task relies on):

```ts
export function getState(): GameState;
export function resetGame(config?: GameConfig): GameState;
export function setState(next: GameState): GameState;

export class GamePhaseError extends Error {} // thrown by assertPhase
export class GameStatusError extends Error {} // thrown by assertActive

export function assertPhase(state: GameState, allowed: DayPhase[]): void;
export function assertActive(state: GameState): void;
```

`resetGame` builds a fresh `GameState` from `config` (default `DEFAULT_CONFIG`): `status: 'active'`, `phase: 'buying'`, `day: 1`, `capital: config.startingCapital`, `resources: { ...config.startingResources }`, `currentPrice: 0`, all `todays*` fields zeroed/empty (including `todaysResourceSpend: 0`), `starsEarned: 0`, `dayHistory: []`. `assertPhase` throws `GamePhaseError` (message includes the current phase and allowed list) if `state.phase` isn't in `allowed`. `assertActive` throws `GameStatusError` if `state.status !== 'active'`.

- [ ] **Step 1: Write the failing tests**

```ts
// lib/store.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { getState, resetGame, setState, assertPhase, assertActive, GamePhaseError, GameStatusError } from './store';
import { DEFAULT_CONFIG } from './config';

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
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run lib/store.test.ts
```

Expected: FAIL with "Cannot find module './store'".

- [ ] **Step 3: Implement `lib/store.ts`**

```ts
import { GameState, GameConfig, DayPhase } from './types';
import { DEFAULT_CONFIG } from './config';

export class GamePhaseError extends Error {}
export class GameStatusError extends Error {}

function buildInitialState(config: GameConfig): GameState {
  return {
    status: 'active',
    phase: 'buying',
    day: 1,
    capital: config.startingCapital,
    resources: { ...config.startingResources },
    currentPrice: 0,
    todaysCustomerCount: 0,
    todaysArrivalTimes: [],
    todaysCustomerIndex: 0,
    todaysCupsSold: 0,
    todaysRevenue: 0,
    todaysResourceSpend: 0,
    starsEarned: 0,
    dayHistory: [],
  };
}

let state: GameState = buildInitialState(DEFAULT_CONFIG);

export function getState(): GameState {
  return state;
}

export function resetGame(config: GameConfig = DEFAULT_CONFIG): GameState {
  state = buildInitialState(config);
  return state;
}

export function setState(next: GameState): GameState {
  state = next;
  return state;
}

export function assertPhase(current: GameState, allowed: DayPhase[]): void {
  if (!allowed.includes(current.phase)) {
    throw new GamePhaseError(
      `expected phase to be one of [${allowed.join(', ')}], got '${current.phase}'`
    );
  }
}

export function assertActive(current: GameState): void {
  if (current.status !== 'active') {
    throw new GameStatusError(`game is not active (status: '${current.status}')`);
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
npx vitest run lib/store.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/store.ts lib/store.test.ts
git commit -m "feat: add GameState singleton store with phase/status guards"
```
