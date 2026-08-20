# Codebase Walkthrough

A tour of how this repo is organized and why, for anyone new to it.
This is descriptive, not prescriptive — if the code and this doc ever
disagree, trust the code and fix this doc.

## The big picture

This is a single Next.js (App Router) app, but it cleanly separates
into two runtimes that never mix:

- **Backend** — `lib/**` and `app/api/**/route.ts`. Runs only in the
  Node process. Never shipped to the browser.
- **Frontend** — `app/page.tsx` and `app/components/*.tsx`. Marked
  `'use client'`, runs in the browser, talks to the backend only via
  `fetch`.

`app/layout.tsx` is the one exception — it's the shared HTML shell
(fonts, `<html>`/`<body>`), rendered server-side but wrapping whatever
the client renders inside it.

## Backend: five layers, each one "less pure" than the last

The backend isn't one blob — it's a stack, and each layer exists
because it has a different job and different testing needs.

**1. `lib/types.ts`** — just the shape of everything (`GameState`,
`Resources`, `Player`, etc.). No logic, no values. The contract every
other layer agrees on.

**2. `lib/config.ts`** — the tunable numbers (`DEFAULT_CONFIG`:
starting capital, resource costs, milestone thresholds, the player
color palette). Constants, not code. Deliberately its own file so
"let's rebalance the game" is a one-file edit.

**3. `lib/logic/*.ts`** — the actual rules: `buying.ts`,
`probability.ts`, `milestones.ts`, `gameEnd.ts`, `settle.ts`,
`stats.ts`, `arrivals.ts`, `character.ts`. Every function here is
**pure**: given the same inputs, always the same output, no reading or
writing any shared state, no knowledge that Next.js or HTTP or a
database exists. `calculateCost(quantities, unitCost)`,
`checkMilestones(capital, milestones, starsEarned)` — plain math and
plain objects in, plain objects out. That's why they're trivial to
unit test (`tests/unit/logic/`) with zero mocking — there's nothing to
mock.

**4. `lib/store.ts`** — the *one* place holding mutable state: a
module-level `GameState` variable, plus `getState`/`setState`/
`resetGame` and the two guard functions (`assertPhase`,
`assertActive`). Intentionally the only stateful file in the entire
backend. Everything below it is pure; everything above it just calls
into it.

**5. `lib/dayOrchestration.ts`** — one function, `settleCurrentDay`,
that's a step up from `lib/logic/` in that it *combines* several pure
logic functions (`settleDay`, `determineStatus`) into one compound
operation ("here's what happens when a day ends"). Still pure though —
it takes a `GameState` in and returns a new `GameState` out, with no
`store` import at all. It lives here rather than in `lib/logic/`
because it's orchestration of multiple logic pieces, not a single
rule.

**Then `app/api/**/route.ts`** sits on top of all of it. Each route is
deliberately thin: validate the HTTP request → call into `store` to
read state → call into `logic`/`dayOrchestration` to compute the new
state → call `store.setState` → return JSON. `app/api/day/buy/route.ts`
does no math itself — it calls `applyPurchase` and `determineStatus`
(both logic) and wires the result into the store. If Next.js were ever
swapped for a different framework, only this layer would need to
change; everything below it is framework-agnostic.

### `lib/logic` vs `app/api`, directly

- `lib/logic` = *what the rules are* (pure, no I/O, no HTTP, no state,
  unit-tested in isolation).
- `app/api` = *how the outside world reaches those rules* (HTTP verbs,
  status codes, request parsing, reading/writing the one shared
  `GameState`).

This split is also why the API tests (`tests/api/`) mock
`lib/store.ts` — they want to test "does this route handle a 409
correctly," not "does the real singleton work," which
`tests/integration/` already covers end-to-end for real.

## Frontend: orchestration vs presentation

- **`app/page.tsx`** is the only "smart" component — it owns all state
  (`useState`), the tick-loop timer, and every `fetch` call. It
  decides *which* screen to show based on `phase`/`status`.
- **`app/components/*.tsx`** (`CharacterCreation`, `DaySetup`,
  `DaySimulation`, `DaySettled`, `MilestoneToast`, `EndScreen`) are
  deliberately dumb: props and callbacks in, JSX out, no `fetch` calls
  of their own. `page.tsx` hands them state and a callback; they
  render and call the callback back. That's why they're buildable and
  reviewable independently of each other and of the wiring.

One blurred line worth knowing about: `EndScreen` imports
`deriveStats` directly from `lib/logic/stats.ts` — a client component
reaching into the "backend" logic layer. That's safe specifically
because `deriveStats` is pure (no `store`, no Node-only APIs), so
bundling it into the browser is fine. It would **not** be safe to do
the same with anything in `lib/store.ts` — nothing currently stops
that by accident (see Known Gaps below).

### Styling: Tailwind + shadcn/ui

- **`components/ui/*.tsx`** — shadcn/ui primitives (`Button`, `Card`,
  `Input`, `Label`, `Slider`, `Badge`), added via the shadcn CLI and
  owned/editable like any other source file, not an opaque dependency.
  Deliberately kept in `components/ui/` (repo root) rather than
  `app/components/`, so "generic accessible primitive" and "this
  game's screen" are two different folders at a glance.
- **`app/globals.css`** — the theme: Tailwind's entrypoint plus the
  citrus palette (`paper`/`ink`/`lemon`/`berry`/`leaf`/`rind`) mapped
  onto shadcn's semantic CSS variables (`--primary`, `--card`, etc.),
  so both `bg-lemon` and `bg-primary` resolve to the same design
  decision. No dark mode — out of scope for this pass.
- **`app/layout.tsx`** — loads the three theme fonts via
  `next/font/google` (Bricolage Grotesque for headings, Karla for
  body, IBM Plex Mono for every number — capital, prices, stats).
- The player's chosen accent color (`GameState.player.color`) is
  layered on top of this base system per-component via inline
  `style`, not baked into the Tailwind theme — it's per-game-session
  data, not a design token.

## Tests mirror this exact structure

- `tests/unit/` — the pure layer (types/config/logic/store/
  dayOrchestration). No mocks needed.
- `tests/api/` — the routes, with `lib/store.ts` mocked via `vi.mock`
  so each test controls its own `GameState` fixture in isolation (see
  `tests/api/helpers.ts`).
- `tests/integration/` — full request-chain "journeys" against the
  real routes and the real in-memory store, only `Math.random` mocked,
  for determinism.

If you're ever unsure where a new test belongs, the question is just:
which of these five backend layers (or which frontend layer) am I
exercising?

## Known gaps in this organization

- **No compile-time guard on `lib/store.ts`.** Nothing currently stops
  it from being accidentally imported into a client component the way
  `EndScreen` safely imports `lib/logic/stats.ts`. It happens to work
  today since `store.ts` has no Node-only APIs, but it'd be a silent
  landmine if that ever changed. Fix: add the `server-only` package
  and `import 'server-only'` at the top of `lib/store.ts` (and
  `lib/dayOrchestration.ts`).
- **Layer-based, not feature-based.** Code is organized by technical
  role (`logic/`, `store`, `api/`) rather than by feature (`day/`,
  `milestones/`, `game/`). That's the right call at this size — it
  keeps the pure/stateful boundary obvious — but if the codebase grows
  substantially (many more features, many more contributors), a
  feature-folder structure would start to pay for itself. Not worth
  doing preemptively.
