# Lemonade Stand Game — Initial Design Spec

Date: 2026-08-20

> This is the **initial** design — scoped deliberately narrow to fit a
> short build timeline (see Known Limitations / Non-Goals below). If
> time permits, a follow-up design doc will expand functionality
> (deferred items are called out throughout as TODOs).

## Overview

A single-player, browser-based lemonade stand simulation. Player starts
with some capital, buys resources (ice, cups, lemons, sugar) each day,
sets a price per cup, then watches customers arrive and buy (or not)
over a simulated business day. Ice melts at day's end; other resources
carry forward. The player loses by going bankrupt (no money and not
enough resources to make another cup) and wins by hitting a top capital
milestone. A star/milestone system provides incremental rewards along
the way.

Built with Next.js (App Router, TypeScript) as a single full-stack app:
React UI + Next.js API routes, in-memory server state. No accounts, no
database — see **Known Limitations** for what that trades away.

## User Stories

**Character creation**
- Before the very first game (and again each time "Play Again" is
  chosen), create a character: enter a player name, name the lemonade
  stand, and pick an accent color from a preset palette.
- The name/stand name/color are purely cosmetic — they don't affect
  odds, pricing, or milestones — and appear in the day screens' header
  and the end-of-game screen.
- Refreshing mid-game does not re-prompt for a character; only
  starting a brand-new game does.

**Starting & core loop**
- Start a new game and see starting capital and starter inventory.
- On a daily "buy" screen, purchase ice, cups, lemons, and sugar at
  fixed per-unit prices, spending capital.
- Set a starting price per cup before the day begins.
- Start the day and watch customers arrive one at a time in a live
  feed, each either buying or walking away.
- Drag a live price slider *while the day is running* and see
  subsequent customers respond to the new price.
- Day ends automatically when either all of that day's customers have
  come through, or inventory runs out (can't make another cup).
- Leftover ice melts at day's end; cups/lemons/sugar carry into the
  next day.
- Move to the next day and repeat.

**Progression / rewards**
- Watch a star/milestone tracker (0–5) tied to capital thresholds.
- Get a cosmetic unlock notification on crossing a milestone (juicer
  upgrade, cart, new location, sign) — visual flavor, no mechanical
  effect.
- Hit the 5th star → "You Win" screen.

**Failure / end state**
- Go bankrupt (capital ≤ 0 and can't make even one more cup) → "Game
  Over" screen.
- Either ending shows a stats summary: days survived, total cups sold,
  total revenue, total cost, net profit, average price per cup, stars
  earned.
- Start a brand-new game from either end screen.

**Explicitly out of scope (see Known Limitations / TODOs)**
- Recipe ratio tweaking (lemons/sugar/ice mix per cup).
- Quality/hype-driven demand curve or repeat-customer modeling.
- Bulk-purchase discounts on resources.
- Accounts, saved history across sessions, multiplayer/leaderboards.

## Data Model

All types live server-side (TypeScript). `GameState` is the single root
aggregate held in server memory.

### Value objects

```ts
interface Resources {
  ice: number;
  cups: number;
  lemons: number;
  sugar: number;
}
```
Same shape reused for inventory, per-unit cost, and recipe-per-cup —
different semantics, same structure.

```ts
interface Player {
  name: string;
  standName: string;
  color: string;   // one of PLAYER_COLOR_PALETTE, a preset swatch list
}
```
Set once per game via character creation; purely cosmetic (display
only — see UI Screens and Milestone / Star System for how the existing
cosmetic-only philosophy already covers this). `GameState.player` is
`null` until a character has been created.

### Config (static constants, not per-game state)

```ts
interface MilestoneDef {
  star: 1 | 2 | 3 | 4 | 5;
  capitalThreshold: number;
  unlockName: string;         // "New Juicer", "New Stand", ...
  unlockDescription: string;
}

interface GameConfig {
  startingCapital: number;
  startingResources: Resources;
  resourceUnitCost: Resources;      // fixed price to buy 1 unit of each
  recipePerCup: Resources;          // fixed resources consumed per cup
  customerCountRange: [min: number, max: number]; // rolled daily
  dayWindow: { startLabel: string; endLabel: string }; // "8:00 AM" / "4:00 PM"
  milestones: MilestoneDef[];       // exactly 5 entries
}
```
Kept separate from `GameState` so tuning the "physics" (probability
curve, thresholds, costs) is a one-file edit, per the prompt's own
guidance not to rabbit-hole on realism.

### Per-day history record

```ts
interface DayRecord {
  dayNumber: number;
  startingCapital: number;
  endingCapital: number;
  customersTotal: number;     // rolled at day start
  customersServed: number;    // ticks actually processed
  cupsSold: number;
  revenue: number;
  resourceSpend: number;      // spent buying inventory that day
  iceMelted: number;          // leftover ice lost at settle
  endedEarly: boolean;        // ran out of inventory before customers ran out
}
```

### Cumulative stats (derived, not separately mutated)

```ts
interface GameStats {
  daysSurvived: number;
  totalCupsSold: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;          // totalRevenue - totalCost
  averagePricePerCup: number; // totalRevenue / totalCupsSold
  starsEarned: number;
}
```
Always recomputed from `dayHistory` on read, never hand-incremented —
one source of truth, no drift risk. Cheap at this scale (tens of days,
tens of records).

### Root aggregate

```ts
type GameStatus = 'active' | 'won' | 'bankrupt';
type DayPhase = 'buying' | 'pricing' | 'simulating' | 'settled';

interface GameState {
  player: Player | null;            // null until character creation submits
  status: GameStatus;
  phase: DayPhase;
  day: number;
  capital: number;
  resources: Resources;

  currentPrice: number;
  todaysCustomerCount: number;      // rolled when day starts simulating
  todaysArrivalTimes: string[];     // pre-generated display timestamps
  todaysCustomerIndex: number;      // ticks processed so far
  todaysCupsSold: number;
  todaysRevenue: number;

  starsEarned: number;              // 0-5
  dayHistory: DayRecord[];
}
```
Single global instance held in a server-side module variable — no
`id`/session field, matching the "no accounts, local-only" decision
(see Known Limitations).

### Ephemeral API response shape (not persisted)

```ts
interface CustomerTickResult {
  customerIndex: number;
  arrivalTime: string;
  priceAtAttempt: number;
  purchased: boolean;
  outOfInventory: boolean;   // true => day ends
}
```

## Day/Time Simulation Mechanism

Two distinct notions of time, deliberately decoupled:

1. **In-game time** (8:00 AM–4:00 PM) — flavor/display only.
2. **Real elapsed time during play** — how ticks are actually paced.

Flow:
1. On entering `simulating` phase, the server rolls `todaysCustomerCount`
   from `customerCountRange`, and pre-generates one arrival timestamp
   per customer spread across the day window (randomized, not evenly
   spaced, then sorted ascending) into `todaysArrivalTimes`.
2. The frontend runs a client-side interval (default ~600ms, tunable
   "day speed") that calls `POST /api/day/tick` repeatedly.
3. Each tick: server checks inventory against `recipePerCup`; if
   insufficient, returns `outOfInventory: true` and the day ends. Else
   it rolls a purchase using the **`currentPrice` value sent in the
   request** (the frontend owns the live slider state), updates
   capital/resources/`todaysCupsSold`/`todaysRevenue`, increments
   `todaysCustomerIndex`, and returns a `CustomerTickResult`.
4. Frontend renders each result as a feed entry and advances a
   progress bar/clock using `todaysCustomerIndex / todaysCustomerCount`.
5. The interval stops, and phase moves to `settled`, when either all
   customers have been ticked or a tick reports `outOfInventory`.

This keeps every request fast and stateless-per-call (fits Next.js API
routes cleanly — no long-held/sleeping requests) while still producing
a believable "day passing" feel and a real window for the price slider
to matter.

**Purchase probability formula (placeholder, intentionally simple):**
a base probability, linearly reduced as `currentPrice` rises above a
reference price, clamped to `[minProb, maxProb]`. Exact constants live
in `GameConfig` / a small pricing module. This is explicitly *not*
tuned for realism — see Known Limitations. The README documents what a
deeper version (quality, elasticity, hype/repeat customers) would
need.

## API Endpoints

- `POST /api/game/start` — reset/create a new `GameState` from
  `GameConfig`. Optional JSON body `{ name, standName, color }`: if
  present, validated (non-empty, ≤30 chars, color must be one of
  `PLAYER_COLOR_PALETTE`) and set as `GameState.player` on the fresh
  state; invalid payload → 400, game **not** reset. No body → resets
  with `player: null` (used only for internal/test calls; the real
  frontend always sends a body, since character creation precedes
  every call to this endpoint, including "Play Again").
- `GET /api/game/state` — return current `GameState`.
- `POST /api/day/buy` — body: partial `Resources` quantities to
  purchase; validates against `capital`, deducts cost, adds to
  inventory. Only valid in `buying` phase.
- `POST /api/day/price` — body: `{ price: number }`; sets
  `currentPrice`. Valid in `pricing` and `simulating` phases (live
  slider).
- `POST /api/day/start-simulating` — transitions `buying`/`pricing` →
  `simulating`; rolls `todaysCustomerCount` and
  `todaysArrivalTimes`.
- `POST /api/day/tick` — advances one customer; returns
  `CustomerTickResult`; may flip phase to `settled` and append a
  `DayRecord`.
- `POST /api/day/settle` — explicit settle if not auto-triggered by
  the last tick (melts ice, carries other resources, checks
  win/bankrupt, increments `day`, resets phase to `buying`).

All endpoints operate on the single global in-memory `GameState`; none
take a session/user identifier (see Known Limitations #2).

## UI Screens

0. **Character Creation** — shown whenever `GameState.player` is
   `null` on load (the very first game) and again whenever "Play
   Again" is chosen (pre-filled with the just-finished game's
   name/stand name/color as editable defaults). Player name + stand
   name text inputs (required, ≤30 chars), a preset color-swatch
   picker, and a submit CTA that calls `POST /api/game/start` with the
   entered values. A mid-game page refresh does not show this screen —
   `GameState.player` is already non-null by then.
1. **Day Setup (Buy + Price)** — header with stand name, day/capital/stars, accented with the player's chosen color;
   current inventory; stepper controls to buy each resource with
   running cost-today total; price slider; "Open the Stand" CTA.
2. **Live Day Simulation** — 8am–4pm progress bar acting as a clock;
   live price slider; remaining inventory counts; scrolling feed of
   tick results (✅ sold / ❌ walked away, with in-game timestamp and
   price).
3. **Day Settled** — brief recap (cups sold, revenue, ice melted,
   remaining inventory) with a "Continue to Day N+1" CTA; milestone
   toast overlays here (and on screens 1–2) when a star is crossed.
4. **End Screen (Win or Bankrupt)** — shared layout, different
   header/copy; full `GameStats` breakdown; "Play Again" CTA, which
   returns to screen 0 (Character Creation, pre-filled from the
   finished game) rather than calling `/api/game/start` directly.

Initial MVP styling was intentionally plain/functional; a follow-up
visual pass (Tailwind CSS + shadcn/ui, see `docs/architecture.md`)
later restyled all screens around a citrus-stand palette and a
conic-gradient "sundial" day-progress signature element, without
changing any of the screens, props, or flows described above.

## Milestone / Star System

Five fixed capital thresholds in `GameConfig.milestones`. On any
capital-changing action (buy, tick-sale, settle), the server checks
whether `capital` has crossed a not-yet-earned threshold in order;
crossing sets `starsEarned` and includes the newly unlocked
`MilestoneDef` in that response for the frontend to toast. Reaching
star 5 sets `status = 'won'`.

Current thresholds (tuned for a fast demo playthrough — reachable in
roughly 10 in-game days of typical play, not a realistic earnings
curve):

| Star | Threshold | Reward |
|---|---|---|
| 1 | $40  | The Squeeze-O-Matic 3000 (juicer upgrade) |
| 2 | $80  | Stand Glow-Up (new stand) |
| 3 | $150 | Prime Real Estate (new location) |
| 4 | $250 | Enlist a Sidekick (helper) |
| 5 | $400 | Lemonade Mogul (win) |

All five are cosmetic-only today (see Known Limitations); tying them
to actual demand/revenue effects is a documented future extension.

## Bankruptcy / Win Detection

Checked at day settle (and immediately after any capital deduction, to
fail fast rather than let the player buy into a hole):
- **Bankrupt**: `capital <= 0` AND resources insufficient for even one
  more cup per `recipePerCup` → `status = 'bankrupt'`.
- **Win**: `starsEarned === 5` → `status = 'won'`.
Both are terminal; further day-phase endpoints reject once `status !==
'active'`, and the UI routes to the End Screen.

## Error Handling

- Phase-guarded endpoints (e.g. `/api/day/buy` outside `buying` phase,
  `/api/day/tick` outside `simulating`) return a 4xx with a clear
  message rather than mutating state — the frontend shouldn't hit
  these in normal use, but the API must not corrupt state if it does.
- `/api/day/buy` rejects (400) if requested cost exceeds current
  `capital`; no partial/negative-capital purchases.
- All numeric inputs (buy quantities, price) validated as
  non-negative finite numbers server-side before use.

## Testing Approach

Given the time budget, focus tests on game *logic* via the API layer,
not UI polish. Two layers:

**Unit tests** (pure functions, no server/state):
- Purchase-probability formula — boundary/clamping behavior at very
  low/very high price.
- Milestone-crossing detection — crossing one threshold, crossing
  multiple thresholds in a single jump (e.g. a big sale vaults capital
  past two stars at once), re-checking after already at 5 stars.
- Bankruptcy detection — capital ≤ 0 with vs. without enough resources
  for one more cup.
- Day-settle resource carryover + ice melt math.
- `GameStats` derivation from a synthetic `dayHistory`, including the
  zero-days-played / zero-cups-sold case (avoid divide-by-zero on
  `averagePricePerCup`).

**API-level user-journey tests** (exercising the real endpoints
against the in-memory state, happy path *and* non-happy path):

*Happy paths*
- Full single day: `start` → `buy` (valid quantities) → `price` →
  `start-simulating` → repeated `tick` until settle → `settle` →
  verify capital/inventory/`dayHistory` all updated consistently.
- Multi-day run: play several days in a row, confirm ice resets to 0
  each settle while cups/lemons/sugar persist, and `day` increments.
- Price changed mid-day: set price, run some ticks, change price via
  `/api/day/price` while `phase === 'simulating'`, run remaining
  ticks, confirm later ticks used the updated price
  (`priceAtAttempt`).
- Milestone unlock: drive capital across a threshold via ticks/buys,
  confirm `starsEarned` increments and the response surfaces the
  unlocked `MilestoneDef` exactly once (not re-fired on subsequent
  requests).
- Win condition: drive capital to the 5th threshold, confirm
  `status === 'won'` and further phase-changing endpoints are
  rejected.
- Restart after game over: call `/api/game/start` after a `won` or
  `bankrupt` state and confirm state fully resets (day 1, starting
  capital/resources, `starsEarned = 0`, empty `dayHistory`).

*Non-happy paths*
- `buy` with cost exceeding current capital → rejected (400), capital
  and inventory unchanged.
- `buy` with negative or non-numeric quantities → rejected, no partial
  mutation.
- `buy` called while `phase !== 'buying'` (e.g. mid-simulation) →
  rejected.
- `tick` called while `phase !== 'simulating'` (e.g. before
  `start-simulating`, or after the day is already `settled`) →
  rejected.
- `tick` that runs the stand out of a resource mid-day (e.g. buy just
  enough for 3 cups, day rolls 10 customers) → correct tick returns
  `outOfInventory: true`, phase flips to `settled` early,
  `DayRecord.endedEarly === true`, and no further ticks are accepted
  until the next `start-simulating`.
- `price` set to a negative number or non-numeric value → rejected,
  `currentPrice` unchanged.
- Any phase-changing endpoint called after `status !== 'active'`
  (game already won/bankrupt) → rejected with a clear error, state
  untouched.
- Bankruptcy edge case: capital hits exactly 0 but resources still
  allow one more cup → game stays `active` (bankruptcy requires both
  conditions); next buy attempt that would exceed $0 capital is
  rejected per the `buy` non-happy-path case above.

No end-to-end/browser test suite planned for this pass — manual
play-testing covers the UI given the time constraint.

## Known Limitations / Trade-offs

These are deliberate choices made to hit a short build timeline. Noted
here explicitly so they're a documented decision, not a hidden gap.

1. **In-memory state + Next.js API routes — local-only by design.**
   `GameState` lives in a server-side module variable. This is only
   safe on a persistent, single-process server (`next dev`, or `next
   start` on a plain long-running host). On serverless hosting
   (Vercel, etc.) each API route invocation can run in a different
   process, so the game state could silently reset or become
   inconsistent between requests. Confirmed out of scope: this app is
   local-only for now. Deploying it would require swapping in a real
   store (file, SQLite, Redis) first.
2. **Single global game session, no accounts.** There is one
   `GameState` for the whole server, not per-user/session. Fine for
   one person playing locally; two simultaneous clients would fight
   over the same game. Adding sessions later means keying state by a
   session/user ID instead of a singleton — the data model doesn't
   need to change shape, just gain a key.
3. **No persistence across server restarts.** Combined with #1 —
   restarting the dev server wipes the current game entirely. No save
   file, no resume. Acceptable for a short-timeline build; a follow-up
   could serialize `GameState` to a local JSON file on each settle.
4. **Frontend-paced ticks, not backend-authoritative timing.** The
   client drives the tick interval and reports `currentPrice` on each
   call; nothing stops a client from calling `/api/day/tick` faster
   than the UI intends. A minor "cheat" vector, irrelevant for a
   solo/local game.
5. **Cosmetic-only milestones.** Star unlocks are flavor only (no
   effect on odds, capacity, or costs). Faster to build; less
   strategic depth than functional upgrades would add.
6. **Fixed recipe and resource costs; simple placeholder demand
   formula.** Directly follows the prompt's own guidance not to
   rabbit-hole on "physics." Not built: player-tunable recipe ratios,
   quality-driven demand, price elasticity beyond a simple linear
   falloff, hype/repeat-customer effects, bulk-purchase discounts.
   These are TODOs in the README with a note on what a deeper version
   would need (e.g. a quality score derived from recipe ratios feeding
   into the same probability formula).

## Non-Goals (this pass)

- Visual/UI polish beyond a functional MVP (explicit follow-up).
- Multiplayer, leaderboards, saved game history.
- Any of the "Known Limitations" items above.
