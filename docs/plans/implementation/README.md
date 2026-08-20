# Lemonade Stand Game — Implementation Plan Index

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Each task lives in its own file under `docs/plans/implementation/phaseN/`. Steps use checkbox (`- [ ]`) syntax for tracking. Complete phases in order; within a phase, tasks may run in parallel unless noted.

**Goal:** Build a local-only, single-player, browser-based lemonade stand simulation (Next.js App Router + TypeScript) end to end: buy resources, set price, simulate a day of customers via ticks, carry inventory forward, hit milestones, win or go bankrupt.

**Architecture:** Single Next.js app. Pure game-logic functions live in `lib/logic/*` (no I/O, fully unit-testable). A single in-memory `GameState` singleton lives in `lib/store.ts`. Next.js API routes under `app/api/**` are thin wrappers: validate → call logic → mutate store → return JSON. React screens under `app/components/**` call those routes and render `GameState`.

**Tech Stack:** Next.js (App Router, TypeScript), Vitest for tests, no external database — in-memory server state only. No UI framework beyond React/Next — plain CSS, no component library (styling is a deferred follow-up per the spec's Non-Goals).

**Spec:** `docs/specs/2026-08-20-lemonade-stand-design.md`

## Global Constraints

(Copied from the spec — every task's requirements implicitly include these.)

- Next.js App Router + TypeScript throughout.
- Single global in-memory `GameState` (a module-level singleton in `lib/store.ts`) — no accounts, no sessions, no database. Local-only; not safe for serverless deployment (see spec Known Limitations #1-#3).
- Recipe (`recipePerCup`) and resource unit costs are fixed constants in `lib/config.ts` — never user-tweakable in this build.
- `GameStats` is always derived by recomputing from `dayHistory` — never hand-incremented in the store.
- TDD: every logic/route task writes a failing test first, per the exact steps in that task file.
- Test runner: Vitest (`npm test`, or `npx vitest run <path>` for a single file).
- Commit after each task using the message shown in that task's final step.

## Phase Order & Parallelism

1. **Phase 0** (`phase0/`) — foundation. Must land first; every other phase depends on it. One task.
2. **Phase 1** (`phase1/`) — pure game-logic modules. Fully parallel with each other once Phase 0 lands. 7 tasks.
3. **Phase 2** (`phase2/`) — state store, then API routes. The store task (`00-store.md`) must land before the route tasks; the route tasks are parallel with each other. 1 + 6 tasks.
4. **Phase 3** (`phase3/`) — API-level journey tests. Depends on all of Phase 2. The two tasks are parallel with each other. 2 tasks.
5. **Phase 4** (`phase4/`) — UI screens. Depends on all of Phase 2 (needs the API contract), not on Phase 3. Tasks parallel with each other except the last, which wires the others together. 5 tasks.

## Task List

- `phase0/00-foundation.md` — Next.js scaffold, types, config, test runner
- `phase1/01-buying-logic.md` — buy cost/validation
- `phase1/02-probability-logic.md` — purchase-probability formula
- `phase1/03-milestone-logic.md` — milestone-crossing detection
- `phase1/04-bankruptcy-logic.md` — bankruptcy/win detection
- `phase1/05-settle-logic.md` — day-settle (ice melt, carryover, DayRecord)
- `phase1/06-stats-logic.md` — GameStats derivation
- `phase1/07-arrivals-logic.md` — arrival-time generation
- `phase2/00-store.md` — GameState singleton + phase guards
- `phase2/01-route-game-start.md` — `POST /api/game/start`
- `phase2/02-route-game-state.md` — `GET /api/game/state`
- `phase2/03-route-day-buy.md` — `POST /api/day/buy`
- `phase2/04-route-day-price.md` — `POST /api/day/price`
- `phase2/05-route-day-start-simulating.md` — `POST /api/day/start-simulating`
- `phase2/06-route-day-tick-settle.md` — `POST /api/day/tick` and `POST /api/day/settle`
- `phase3/01-journey-happy-path.md` — happy-path API journeys
- `phase3/02-journey-non-happy-path.md` — non-happy-path API journeys
- `phase4/01-ui-day-setup.md` — Day Setup screen
- `phase4/02-ui-day-simulation.md` — Live Day Simulation screen
- `phase4/03-ui-day-settled.md` — Day Settled screen + milestone toast
- `phase4/04-ui-end-screen.md` — End Screen (win/bankrupt)
- `phase4/05-ui-root-page.md` — Root page wiring all screens together
