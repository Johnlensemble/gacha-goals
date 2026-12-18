# The Little Collector v2: design

**Source of truth:** `docs/product-design.md` (the product design notes, v0.4). Where it conflicts with
`2026-12-20-gacha-goals-design.md`, the notes win, and this file supersedes the older design.

## What changed from the first design
- Goals and the AI goal breakdown are **parked** (not in the notes' MVP screen). The code stays in git history
  (commit 9edeee4). Not deleted work: removed from the app until the user asks for it back.
- Capsules are **counters, not records**: `activeCapsules`, `containerCapacity` (45), `lifetimeCapsules`, `completedContainers`.
  No per-capsule ids or collection gallery. Capsule colors are decorative and recreated on launch.
- Persistence is **Expo SQLite** (not AsyncStorage). The database is the source of truth.
- Limits: 5 Quick Actions, 5 active one-time tasks. Completed tasks leave the active list.
- Full chamber: handle disabled, "Your collection is full!", "Start a new collection" (confirmed, one transaction).
- Sound is a required feature (rattle loop while shaking, fade out on release), with one on/off setting.
- Screen: header with settings, coin balance, machine, Shake button, Quick Actions (emphasis), tasks, reserved banner area.

## Architecture (kept small)
- `src/db/`: `Db` interface (the subset of expo-sqlite's async API we use), schema v1, `repository.ts` (every
  multi-value change is a transaction). Tests run the same repository on `better-sqlite3` through an adapter.
- `src/state/useAppStore.ts`: zustand mirror of the database for the UI. Writes go through one serialized queue so
  rapid taps are never dropped; the UI updates immediately; a failed write reloads from the database.
- `src/physics/`: custom circle physics, fixed timestep, rotation, sleep when settled.
- `src/sound/`: fail-safe sound engine over expo-audio with an injectable player factory.
- `src/ui/`: Skia machine (capsules drawn as a few shared paths, not per-capsule components), Quick Actions, tasks, settings.

## Rules (from the notes, verbatim intent)
- One activity = one coin. A task awards once. Every Quick Action tap counts (no debounce).
- Dispense: needs >= 1 coin and capacity; coin -1 and activeCapsules +1 commit **before** any animation.
- Shaking never changes coins or counts. Physics state is never persisted; arrangement is recreated from `activeCapsules`.
- Sound or ads failing never breaks the app.

## My calls (open to change)
- Completed task rows are kept with `completed=1, reward_claimed=1` (notes list both as persisted); only `completed=0` is shown.
- No "reset all data" in settings (notes: no complex settings). Settings = sound toggle + local-storage notice.
- Banner is only a reserved 50 px empty area; no ad SDK.
- The rattle/click/landing sounds are synthesized WAVs (no downloads possible here); swap in better recordings later.
- `zustand` stays as the tiny UI mirror (already installed); `expo-audio` and `expo-sqlite` are the only new runtime libraries.

## Non-goals / anti-goals
Everything in the notes' section 2.2. Anti-goal: an animation ever deciding whether a reward was earned.
