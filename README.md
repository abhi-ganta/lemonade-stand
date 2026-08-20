# Lemonade Stand

A single-player, browser-based lemonade stand simulation built with
Next.js (App Router, TypeScript) as a single full-stack app: a React
UI backed by Next.js API routes, with in-memory server state. Buy
resources, set a price, watch customers arrive over a simulated day,
and try to hit the top capital milestone before you run out of money.

## Running locally

**Requires Node.js 22 or later.** This repo's Vitest/rolldown setup
fails to start on Node 20 with a `node:util` `styleText` export error
— make sure `node -v` reports v22+ (e.g. `nvm use 22`) before running
any of the commands below.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play.

Other useful commands:

```bash
npm test        # run the Vitest test suite
npm run lint    # run ESLint
```

### Test layout

Tests live under `tests/`, organized by what they exercise rather than
mirroring the source tree:

- `tests/unit/` — pure logic (`lib/logic/*`, `lib/config.ts`,
  `lib/store.ts`, `lib/dayOrchestration.ts`). No mocking needed; these
  are plain functions in, values out.
- `tests/api/` — API route handlers (`app/api/**/route.ts`), one file
  per route. `lib/store.ts` is mocked (`vi.mock`) so each test controls
  the exact `GameState` it hands the route, in isolation from the real
  singleton — see `tests/api/helpers.ts` for the shared state fixture.
- `tests/integration/` — end-to-end "journey" tests that call the real
  routes against the real in-memory store, exercising the full game
  loop across multiple requests. Only `Math.random` is mocked here, for
  determinism.

## Known Limitations

These are deliberate trade-offs made to hit a short build timeline,
not hidden gaps:

1. **In-memory state — local-only by design.** `GameState` lives in a
   server-side module variable, which is only safe on a persistent,
   single-process server (`next dev`, or `next start` on a plain
   long-running host). On serverless hosting (Vercel, etc.) each API
   route invocation can run in a different process, so game state
   could silently reset or become inconsistent between requests.
   Deploying this app would require swapping in a real store (file,
   SQLite, Redis) first — there is currently no "Deploy on Vercel"
   path.
2. **Single global game session, no accounts.** There is one
   `GameState` for the whole server, not one per user/session. Fine
   for a single person playing locally; two simultaneous clients would
   fight over the same game.
3. **No persistence across server restarts.** Restarting the dev
   server wipes the current game entirely — no save file, no resume.
4. **Cosmetic-only milestones.** Star unlocks are flavor only (no
   effect on odds, capacity, or costs).
5. **Simple placeholder purchase-probability formula.** See below.

## Possible Future Work / TODOs

The following were explicitly deferred to keep the initial build
scoped and to avoid over-investing in "demand curve physics" tuning
that wouldn't meaningfully change playability:

- **Recipe ratio tweaking.** Letting the player adjust the
  lemons/sugar/ice mix per cup, and having that mix affect a "quality"
  score that feeds into demand, instead of a fixed recipe.
- **A richer, quality/price-driven demand curve.** The current
  purchase-probability formula (`lib/logic/probability.ts`) is a
  simple linear price-elasticity placeholder: probability starts at a
  base rate and falls off linearly as price rises above a base price,
  clamped to a min/max. A deeper version would model elasticity more
  realistically, factor in a quality score derived from recipe ratios,
  and add hype/repeat-customer effects (e.g. rewarding a low, steady
  price over time, or building a "reputation" that increases turnout).
- **Bulk-purchase discounts.** Buying larger quantities of a resource
  at once currently costs the same per unit; a deeper version could
  offer a discount curve for bulk buys.
- **Mechanical effects for milestone rewards.** Star unlocks (new
  juicer, new stand, new location, hiring a helper) are currently
  cosmetic only. A deeper version could tie each one into the demand
  formula above — e.g. a denser location increasing the daily customer
  count, a helper reducing spoilage or speeding up prep, a better
  juicer trimming resource cost per cup.
- **Accounts / persistence / multiplayer.** Saved history across
  sessions, per-user game state, and leaderboards are all out of
  scope for the current single-session, in-memory build (see Known
  Limitations above).
