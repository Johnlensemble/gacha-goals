# The Little Collector v2 Implementation Plan

> For agentic workers: use superpowers:executing-plans. Tests first for logic; UI verified by typecheck, component tests and an iOS bundle.

**Goal:** Rebuild the app to the product notes: SQLite-backed coins/Quick Actions/tasks/collection, a 45-capsule shakeable chamber with sound.
**Spec:** `docs/superpowers/specs/2026-12-21-little-collector-v2-design.md` and `docs/product-design.md`.

## Global Constraints
- 5 Quick Actions max, 5 active tasks max, capacity 45; exact message `Your collection is full!`, button `Start a new collection`.
- Titles trimmed, blank rejected. Coins never negative. Commit identity and trailers as before; commit by path.

## Review Focus
1. Rapid Quick Action taps: every one counted in the database. 2. Task completed twice: one coin. 3. Dispense with 0 coins or full chamber: refused, nothing changes. 4. Reset is all-or-nothing and keeps coins. 5. Sound/audio load failure leaves the app usable.

### Task A: SQLite layer + repository
Files: `src/db/{types,migrate,repository,expoDb}.ts`, `__tests__/helpers/testDb.ts`, `__tests__/repository.test.ts`.
Interface (`repository`, all take `db: Db`): `loadState(db): Promise<AppState>`; `addQuickAction/renameQuickAction/deleteQuickAction/tapQuickAction`; `addTask/completeTask/deleteTask`; `dispenseCapsule(db): Promise<boolean>`; `startNewCollection(db): Promise<boolean>`; `setSoundEnabled(db, on)`.
Tests: tap +1 count and coin atomically, 50 rapid taps = 50; max 5 actions/tasks; blank rejected; completeTask twice = 1 coin, completed hidden; deleteTask/Action keep coins; dispense refuses at 0 coins and when full; dispense is atomic (injected failure rolls back); reset adds to lifetime, +1 container, active 0, coins preserved, refuses when not full; schema version row.

### Task B: App store
`src/state/useAppStore.ts`: mirrors `AppState`, `init(db)`, actions calling repository through a serialized queue, optimistic UI. Remove goals store/UI/ai. Tests: 30 synchronous taps -> coins 30 immediately and 30 in the db after `flush()`; failed write reloads from db.

### Task C: Physics v2
`src/physics/world.ts`: fixed 1/120 s step via `advance(world, dt)`, `rotation` on bodies, `holdShake(world, dt)` continuous varied force returning intensity 0..1, `isAsleep(world)`, `populate(world, count)`, `addBodyAt(world, x, y, vx, vy)`. Tests: 45 bodies stay inside, no big overlaps, settle to asleep within 6 s after release, shake wakes them, intensity in 0..1, huge dt safe.

### Task D: Sound
`assets/sounds/{rattle,click,landing}.wav` synthesized by `scripts/make-sounds.py`; `src/sound/engine.ts` (`createSoundEngine(factory)`: `setEnabled`, `startRattle`, `setIntensity`, `stopRattle` fade, `playClick`, `playLanding`; every call fail-safe), `src/sound/index.ts` singleton on expo-audio. Tests with a fake player: loops while held, fades out on stop, disabled = silent, factory/play throwing never throws.

### Task E: Machine UI
Vintage machine (reservoir, slot, brass handle, chute, globe chamber), capsules as shared Skia paths, hold-to-shake with wobble + sound, dispense (state commits first, then handle turn, chute travel, landing), full-state message and new-collection confirm, pause loop when backgrounded or asleep. Component tests with Skia mocked.

### Task F: Home screen
Header + settings (sound switch, local-storage notice), coin balance, machine, Quick Actions (prominent, long-press rename/delete, add tile hidden at 5), tasks (add, complete removes, delete, hidden add at 5), reserved banner area. Component tests.

### Task G: Verify and deliver
Full jest, typecheck, `npx expo export --platform ios`, README update, final review, updated zip.
