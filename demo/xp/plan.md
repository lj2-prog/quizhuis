# Plan: XP & Leveling System for QuizHuis

**Feature:** _As a player, I want to earn XP and level up, so that I can see my long-term progress._
**Input:** `demo/xp/research.md`

---

## Overview

The plan is split into 5 tasks in strict dependency order. Each task is independently testable before the next begins. No existing domain logic is changed — all new code is additive except for targeted integration hooks in `Leaderboard.tsx` and `Lobby.tsx`.

---

## Task Decomposition (Prioritized)

### Task 1 — Pure XP logic (`src/lib/xp.ts`) + unit tests
**Priority: First — everything else depends on this.**

Create the three pure, side-effect-free functions that form the XP domain:

- `xpForLevel(n)` — cumulative XP threshold to reach level `n` (quadratic: `100 × n²`)
- `levelFromXp(totalXp)` — derive current level from total XP (`Math.floor(Math.sqrt(totalXp / 100))`)
- `computeXpGain(sessionScore)` — XP awarded at end of a quiz (`Math.max(10, Math.floor(sessionScore / 5))`)

Write `src/__tests__/xp.test.ts` covering:
- Level boundary conditions (XP = 99, 100, 101 around level 1→2)
- `computeXpGain` minimum floor (score 0 → 10 XP)
- `computeXpGain` with realistic scores (e.g. score 500 → 100 XP)
- Rounding consistency between `xpForLevel` and `levelFromXp`

**Why first:** These are pure functions with no dependencies. Having them tested independently de-risks every subsequent task that calls them.

---

### Task 2 — `PlayerProfile` type + `playerProfileStore`
**Priority: Second — depends on Task 1 (uses `levelFromXp`, `xpForLevel`).**

**`src/features/player/types.ts`** — add `PlayerProfile` interface (no existing types changed):
```
id: string          // stable UUID (crypto.randomUUID())
name: string        // display name, not unique
totalXp: number
level: number       // cached, derived from totalXp
quizzesCompleted: number
```

**`src/features/player/playerProfileStore.ts`** — new Zustand store with `persist` middleware:
- Storage key: `quizhuis_profile`
- Initial state: generated UUID, `name: 'Speler'`, `totalXp: 0`, `level: 1`, `quizzesCompleted: 0`
- Actions:
  - `awardXp(gain: number): { didLevelUp: boolean }` — adds XP, recomputes level via `levelFromXp`, increments `quizzesCompleted`, returns whether a level-up occurred
  - `setName(name: string)` — update display name
- Rehydration guard: if stored object is missing `id` (legacy or corrupted data), reset to defaults
- Render only after hydration: expose `_hasHydrated` boolean via `onRehydrateStorage`

**Why second:** The store is the persistence backbone. `Leaderboard` and `Lobby` integration (Tasks 3–4) both read from and write to this store.

---

### Task 3 — `XpBar` component (`src/components/game/XpBar.tsx`)
**Priority: Third — depends on Task 2 (reads `PlayerProfile` shape).**

Reusable progress bar showing XP progress within the current level:

- Props: `totalXp: number`, `level: number`
- Derives `xpAtLevelStart = xpForLevel(level)`, `xpForNextLevel = xpForLevel(level + 1)`
- Renders: level badge ("Level N"), filled bar (Framer Motion `animate` on width %), XP counter ("X / Y XP")
- No store reads inside this component — receives data as props, stays pure and reusable

**Why third:** Used in both `Lobby` (Task 4) and `Leaderboard` (Task 5). Building it standalone first lets both consumers import it without duplication.

---

### Task 4 — Lobby integration
**Priority: Fourth — depends on Tasks 2 & 3.**

Modify `src/components/game/Lobby.tsx`:
- Read `playerProfileStore` (only after hydration)
- Render `<XpBar>` above the preset selector, showing the human player's current level + progress
- Show small disclaimer below the bar: _"Voortgang opgeslagen in deze browser"_ (satisfies the data-loss transparency requirement from research)
- If `_hasHydrated` is false, render a skeleton/placeholder to avoid layout shift

**Why fourth:** The Lobby is the entry point. Showing XP here closes the loop — returning players immediately see their progress. It is lower priority than the award mechanism (Task 5) because awarding XP on the Leaderboard is what makes the feature functional; the Lobby display is the payoff.

---

### Task 5 — Leaderboard integration (XP award + level-up)
**Priority: Fifth — depends on Tasks 1, 2, & 3. This is the feature's trigger point.**

Modify `src/components/game/Leaderboard.tsx` (only on `isLastQuestion`):
- Find the human player (`players.find(p => !p.isSimulated)`)
- Call `computeXpGain(humanPlayer.score)` → `xpGain`
- Call `profileStore.awardXp(xpGain)` once (guard with a `useRef` / `useEffect` with empty dep array scoped to the final leaderboard mount, to prevent double-award on re-render)
- Show `+{xpGain} XP` next to the human player's score row
- If `didLevelUp` is true: render a level-up banner with Framer Motion (`AnimatePresence`, enter from below) showing "🎉 Level {newLevel} bereikt!"
- If a level-up banner is shown, **pause or extend** the 5-second auto-advance timer (add `levelUpDelay` of 2 extra seconds) to avoid the animation being cut off

**Why fifth (last):** This is the most complex integration and touches an existing component. All pure logic and UI sub-components should be proven correct before touching `Leaderboard.tsx`.

---

## Dependency Notes

```
Task 1 (xp.ts)
  └── Task 2 (playerProfileStore)
        ├── Task 3 (XpBar)  ──────────────────┐
        │     └── Task 4 (Lobby)              │
        └──────────────────── Task 5 (Leaderboard)
```

Tasks 3 and 4 can be worked on in parallel with Task 5 after Task 2 is complete, as they share no file-level conflicts.

---

## Acceptance Criteria

| # | Criterion |
|---|-----------|
| AC1 | After completing a quiz, the human player's `totalXp` in localStorage increases by `computeXpGain(finalScore)` |
| AC2 | The final Leaderboard shows `+{xpGain} XP` next to the human player's name |
| AC3 | If the XP gain causes a level-up, a level-up banner appears on the final Leaderboard |
| AC4 | The Lobby displays the human player's current level and XP progress bar on page load |
| AC5 | Simulated players receive no XP — `playerProfileStore` is never written on their behalf |
| AC6 | Two players with the same name (e.g. two "Leon" profiles) can coexist in different browser profiles with independent `id` fields |
| AC7 | Clearing localStorage resets XP gracefully — app boots to default profile, no crash |
| AC8 | Reloading the page after a quiz preserves the XP that was awarded |
| AC9 | The 5-second Leaderboard auto-advance does not cut off a level-up animation |
| AC10 | All new `xp.ts` pure functions are covered by unit tests that pass (`npm test`) |

---

## Test Strategy

| Layer | Tool | What is tested |
|-------|------|----------------|
| Pure functions | Vitest (`src/__tests__/xp.test.ts`) | `xpForLevel`, `levelFromXp`, `computeXpGain` — boundary values, minimums, rounding |
| Store actions | Vitest (`src/__tests__/playerProfileStore.test.ts`) | `awardXp` return value (`didLevelUp`), XP accumulation across multiple calls, level-up detection at exact threshold, rehydration fallback for missing `id` |
| Integration (manual) | Browser | Lobby shows correct level after quiz; Leaderboard shows XP gain; level-up banner appears; localStorage key `quizhuis_profile` is written correctly (inspect via DevTools → Application → Storage) |

No React component tests are added, consistent with ADR-0004 (domain-only tests, no jsdom/RTL overhead).

---

## Rollback Plan

All changes are **purely additive** except for two targeted modifications to existing components:

1. **`Lobby.tsx`** — the `<XpBar>` block is a self-contained addition at the top of the rendered JSX. Removing it restores the prior state exactly.
2. **`Leaderboard.tsx`** — the XP award effect and `+XP` / level-up UI are contained within an `{isLastQuestion && ...}` block. Removing that block and the `useEffect` restores the prior state exactly.

If the feature needs to be rolled back:
- Delete `src/lib/xp.ts`, `src/features/player/playerProfileStore.ts`, `src/components/game/XpBar.tsx`, `src/__tests__/xp.test.ts`, `src/__tests__/playerProfileStore.test.ts`
- Revert the targeted additions in `Lobby.tsx` and `Leaderboard.tsx`
- Remove the `PlayerProfile` interface from `src/features/player/types.ts`
- The `quizhuis_profile` localStorage key can be left in place (harmless) or cleared via `localStorage.removeItem('quizhuis_profile')`

No existing tests are modified or deleted. The rollback leaves the test suite in the same passing state as before the feature.
