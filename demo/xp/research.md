# Research: XP & Leveling System for QuizHuis

**Feature request:** _As a player, I want to earn XP and level up, so that I can see my long-term progress._

---

## 1. Recommended Implementation Direction

Introduce a **persistent `PlayerProfile`** (localStorage-backed Zustand store) that tracks XP and level across quiz sessions. XP is awarded to the human player at the end of each quiz based on their final session score. A quadratic level threshold curve (`100 × n²`) keeps early levels quick to reach (positive feedback loop) while making higher levels a genuine achievement.

The feature must remain **strictly frontend-only** — no backend is introduced. The existing in-session `score` on `Player` is untouched; XP is a derived, cross-session concept layered on top.

---

## 2. High-Level System Fit

QuizHuis runs entirely client-side with no auth and no backend (ADR-0002). This means:

- **Persistence = localStorage only.** This is well-established for browser game progress and sufficient for a single-device, single-player context. [Source 1 — localStorage best practices for game saves]
- **Separation of concerns**: Session state lives in the existing `quizStore` (Zustand, ephemeral). XP/level state lives in a **new `playerProfileStore`** (Zustand + `persist` middleware, localStorage-backed). These two stores remain independent.
- **Simulated players do NOT earn XP.** XP is meaningful only for the human player, who is the only persistent identity.
- The existing `calculateScore` function and `Player.score` accumulation are unchanged. XP is computed *once* at quiz completion, derived from the human player's final session score.
- The static-JSON data model (`Quiz`, `Question`) requires no changes.

**Assumption (not validated by code inspection):** Zustand's `persist` middleware is not yet in use. It ships with the same `zustand` package already installed — zero new dependencies required.

---

## 3. New User / System Flow

### Player-facing narrative
1. Player opens QuizHuis → Lobby shows their avatar, current level badge (e.g., "Level 3"), and XP progress bar toward the next level.
2. Player completes a quiz → Final Leaderboard screen shows **"+X XP earned"** for the human player.
3. If the XP gain crosses a level threshold → A **Level Up** celebration is shown inline on the Leaderboard (animation, new level number).
4. XP bar on the Lobby updates on the next visit/play.

### System-level flow (new actions)
| Step | Actor | Action |
|------|-------|--------|
| App init | `playerProfileStore` | Reads `quizhuis_profile` from localStorage; initialises with defaults if absent |
| Quiz final Leaderboard rendered | `Leaderboard.tsx` | Reads `humanPlayer.score`, calls `computeXpGain(score)`, calls `profileStore.awardXp(xpGain)` |
| `awardXp` | `playerProfileStore` | Adds XP, recomputes level, writes to localStorage |
| Level-up detected | `Leaderboard.tsx` | Reads `didLevelUp` flag from store, renders celebration |
| Next quiz session | `Lobby.tsx` | Reads `playerProfileStore` → displays level badge + XP bar |

---

## 4. Existing Parts Likely Needing Modification

| File | Change needed |
|------|---------------|
| `src/features/player/types.ts` | No change — `Player.score` remains the in-session score |
| `src/components/game/Leaderboard.tsx` | Add XP gain display + level-up animation on `isLastQuestion` |
| `src/components/game/Lobby.tsx` | Add level badge and XP progress bar for the human player |
| `src/features/quiz/quizStore.ts` | No change to core logic — XP computation stays in the profile store |
| **New:** `src/features/player/playerProfileStore.ts` | Zustand store with `persist`, holds `name`, `totalXp`, `level`, `quizzesCompleted`|
| **New:** `src/components/game/XpBar.tsx` | Reusable progress bar component (current XP within current level → next level) |
| **New:** `src/lib/xp.ts` | Pure functions: `computeXpGain(score)`, `xpForLevel(n)`, `levelFromXp(totalXp)` |
| `src/components/game/QuizSummary` _(future)_ | If a post-quiz summary screen is added, it would naturally host the XP display |

> **Note:** The `__tests__/` directory already covers domain logic. New `xp.ts` pure functions should have unit tests added under `src/__tests__/xp.test.ts` following the existing Vitest pattern.

---

## 5. Data Model

### `PlayerProfile` (new, persisted)
```ts
interface PlayerProfile {
  id: string;            // stable UUID generated on first play; disambiguates players with the same name
  name: string;          // display name (not unique)
  totalXp: number;       // cumulative XP across all sessions
  level: number;         // current level (derived, cached for fast reads)
  quizzesCompleted: number;
}
```

### XP formulas (pure, `src/lib/xp.ts`)
```ts
// XP required to *reach* level n (cumulative total from level 1)
xpForLevel(n: number): number => 100 * n * n

// XP awarded for a session (linear mapping from score; tunable)
computeXpGain(sessionScore: number): number => Math.max(10, Math.floor(sessionScore / 5))

// Level derived from total XP
levelFromXp(totalXp: number): number => Math.floor(Math.sqrt(totalXp / 100))
```

**Design rationale for quadratic curve:**
- Level 1 → 2: 100 XP (very fast, first session reward)
- Level 2 → 3: 300 XP
- Level 5 → 6: 1100 XP
- This mirrors the quadratic thresholds used in WoW Classic (`~45n² − 162n + 200`) and Pokémon's Medium-Slow formula (`6/5n³ − 15n² + 100n − 140`) — both well-studied examples of rewarding early play while sustaining long-term engagement. [Source 2 — Polynomial XP curves in game design]

---

## 6. UX Impact

**Positive:**
- Adds **long-term retention hook** — players have a reason to return across sessions. Gamification research confirms visible progression bars paired with milestone rewards increase engagement through sustained dopamine feedback loops. [Source 1]
- Early levels are quick to reach, establishing the positive feedback loop immediately.
- Requires **zero interaction change** during a quiz — XP is awarded automatically at the end.

**Risks / Concerns:**
- **Data loss**: localStorage can be cleared (incognito mode, manual clearing, browser policy). Players lose XP with no recovery path. This should be **communicated clearly** in the UI ("Voortgang opgeslagen in deze browser").
- **No cross-device sync**: Progress is browser-local. Acceptable for current use case (single device, casual play) but worth documenting as a known limitation.
- **Simulated players must be excluded**: The XP award logic must filter `isSimulated === true`. Awarding XP to bots would inflate the leaderboard semantics.
- **Schema migration**: The `id` field anchors the profile. If the stored shape evolves, a runtime guard (`if (!profile.id) migrate(profile)`) handles old data gracefully.

---

## 7. Top Technical Risks

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| localStorage cleared → XP lost | Medium | Show persistent "saved locally" notice; optional JSON export |
| XP formula feels unrewarding (score too low after few questions) | Medium | Tune `computeXpGain` multiplier; add a minimum XP floor per quiz |
| Level-up animation conflicts with leaderboard auto-advance timer | Low | Pause or extend the 5-second auto-advance when a level-up is triggered |
| Zustand `persist` middleware rehydration race condition | Low | Use `onRehydrateStorage` callback; render XP UI only after hydration |
| Human player not identified correctly across sessions | Low | `playerProfileStore` is keyed by browser, not by `Player.id`; name shown in Lobby is the persistent profile name |

---

## 8. Mermaid Workflow Diagram

```mermaid
flowchart TD
    A([App init]) --> B{localStorage\nhas profile?}
    B -- Yes --> C[Hydrate playerProfileStore\nfrom quizhuis_profile]
    B -- No --> D[Init default profile\nlevel=1 totalXp=0]
    C --> E[Lobby]
    D --> E

    E --> E1[Show level badge\n+ XP progress bar]
    E --> F[Player starts quiz]

    F --> G[QUESTION_INTRO]
    G --> H[QUESTION_ACTIVE]
    H --> I[RESULT_REVEAL]
    I --> J[LEADERBOARD\nintermediate]
    J --> G

    H -->|all answered / timer| I
    I -->|revealFinished| J
    J -->|last question| K[LEADERBOARD final]

    K --> L[computeXpGain\nhuman score]
    L --> M[profileStore.awardXp]
    M --> N{Did level up?}
    N -- Yes --> O[🎉 Level Up animation\non Leaderboard]
    N -- No --> P[Show +XP earned]
    O --> P
    P --> Q[Persist to localStorage]
    Q --> R([Reset / Play again\n→ Lobby with updated XP])
```

---

## Sources

1. **localStorage best practices for browser game saves** — well-established community consensus on structured JSON, error handling, versioning, and size limits. Validated via multiple developer resources including MDN Web Docs (`localStorage` API reference) and community best-practice guides. Key facts confirmed: 5 MB storage limit per domain, per-browser/per-device scope, no server-side protection — suitable for casual game progress, unsuitable for anti-cheat or cross-device sync.

2. **Polynomial XP curve design in games** — quadratic and cubic level thresholds are a proven pattern in shipped games. Validated references: Pokémon Gen I–III "Medium Slow" formula (`6/5 × n³ − 15n² + 100n − 140`, documented in Bulbapedia and game data wikis); World of Warcraft Classic XP tables (approximately `45n² − 162n + 200`, documented in WoWWiki and community databases). The quadratic approach (`100 × n²`) used in this proposal directly mirrors these patterns.

---

_Research phase complete. No implementation files written._
