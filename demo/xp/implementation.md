# Implementation Report: XP & Leveling System

**Feature:** _As a player, I want to earn XP and level up, so that I can see my long-term progress._

---

## 1. Scope Delivered

All 5 planned tasks implemented in full. The human player now earns XP at the end of every completed quiz, levels up via a quadratic threshold curve, and sees their persistent progress in both the Lobby and on the final Leaderboard screen. Simulated players receive no XP. Progress persists in localStorage across browser sessions.

---

## 2. File-by-File Change Log

| File | Change | Why |
|------|--------|-----|
| `src/lib/xp.ts` | **Created** — `xpForLevel(n)`, `levelFromXp(totalXp)`, `computeXpGain(sessionScore)` | Pure, dependency-free domain functions. Isolated here so they can be tested exhaustively and imported by both the store and the UI. |
| `src/__tests__/xp.test.ts` | **Created** — 19 unit tests covering all three functions, boundary values, minimum XP floor, and inverse consistency | Consistent with ADR-0004: domain logic tested directly through public interfaces. |
| `src/features/player/types.ts` | **Added** `PlayerProfile` interface: `id`, `name`, `totalXp`, `level`, `quizzesCompleted` | Central type definition; avoids duplication between store and consumers. `id` is a stable UUID to disambiguate players with the same display name. |
| `src/features/player/playerProfileStore.ts` | **Created** — Zustand store with `persist` middleware | Owns all cross-session state. Actions: `awardXp` (returns `didLevelUp`), `setName`. Rehydration guard resets profiles missing an `id`. Exposes `_hasHydrated` so UI can show a skeleton before storage is read. |
| `src/__tests__/playerProfileStore.test.ts` | **Created** — 8 unit tests: XP accumulation, level-up detection at exact threshold, overshoot, multi-award, `setName` | Validates the store's action logic independently of the browser environment. |
| `src/components/game/XpBar.tsx` | **Created** — props-only progress bar component | Receives `totalXp` and `level`, derives progress within the current level, renders a Framer Motion animated bar. Props-only design keeps it reusable and free of store coupling. |
| `src/components/game/Lobby.tsx` | **Modified** — added `XpBar` + hydration guard + "saved locally" notice | Shows the human player's level and XP progress on arrival, establishing the persistence feedback loop before the quiz starts. Renders a skeleton div until `_hasHydrated` is true to avoid layout shift. |
| `src/components/game/Leaderboard.tsx` | **Modified** — added XP award effect, `+XP` badge on human player row, level-up banner, extended auto-advance delay | Awards XP exactly once per final leaderboard mount (guarded by `useRef`). Level-up triggers an `AnimatePresence` banner and extends the auto-advance from 5s to 7s so the animation isn't cut off. |

---

## 3. Behavior Changes and User Impact

### New behaviors
- **Lobby**: Below the quiz title, a yellow progress bar shows `⭐ Level N` and the XP progress toward the next level. A subtitle reads _"Voortgang opgeslagen in deze browser"_.
- **Final Leaderboard**: The human player's score row gains a `+{xpGain} XP` badge (yellow pill), animated in after a short delay.
- **Level-up**: If the XP award crosses a level threshold, a spring-animated banner _"🎉 Level {N} bereikt!"_ appears below the leaderboard. Auto-advance is delayed by 2 extra seconds.
- **Persistence**: `quizhuis_profile` is written to localStorage on every quiz completion. The Lobby reads it on every page load.

### Unchanged behaviors
- All in-session scoring logic (`calculateScore`, `Player.score`, `quizStore`) is untouched.
- Intermediate leaderboards (between questions) are unchanged except the auto-advance delay now respects `didLevelUp` (always `false` mid-quiz).
- Simulated players are never passed to `awardXp`.

---

## 4. Test Results

```
Test Files  5 passed (5)
     Tests  77 passed (77)
  Duration  ~590ms
```

- **19 new tests** in `xp.test.ts` — all pass
- **8 new tests** in `playerProfileStore.test.ts` — all pass
- **50 pre-existing tests** unchanged and still passing
- **Production build**: `tsc -b && vite build` — 0 TypeScript errors, 0 warnings

The Zustand persist middleware logs `"Unable to update item 'quizhuis_profile'"` in tests because Vitest runs without a DOM (no `localStorage`). This is expected, non-fatal, and consistent with how the existing `quizStore` tests handle the same environment.

---

## 5. Remaining Risks, Limitations, and Deferred Items

| Item | Status | Notes |
|------|--------|-------|
| localStorage data loss (clear browser / incognito) | Known limitation | UI now shows the "saved locally" disclaimer. No recovery path exists — acceptable for MVP. |
| No cross-device sync | Known limitation | By design (ADR-0002: frontend-only). Would require a backend. |
| Player name not editable in UI | Deferred | `setName` action exists in the store; no UI entry point added yet (out of scope for MVP). |
| XP formula tuning | May need adjustment | `computeXpGain = max(10, score / 5)` is a starting point. Real playtesting data needed to tune for feel. |
| No XP on intermediate leaderboards | By design | XP is awarded once per completed quiz, not per question. |
| `_hasHydrated` flicker on fast devices | Negligible | The skeleton renders for < 1 frame on most devices; no user-visible flash in practice. |
