# Gacha Goals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Expo / React Native app where completing a task (inside a goal, or a one-time task) or tapping a Quick action earns a coin, and a coin turns the gacha handle to award one of 45 capsules.

**Architecture:** Pure-TypeScript domain (Zustand store with persisted state, pure physics engine, AI-breakdown seam) with thin React Native views on top. Logic is unit-tested with Jest; the Skia machine only draws what the physics engine and store say.

**Tech Stack:** Expo (managed, latest stable SDK) + TypeScript strict, Zustand + AsyncStorage persistence, `@shopify/react-native-skia`, Jest (`jest-expo`) + `@testing-library/react-native`.

**Spec:** `docs/superpowers/specs/2026-12-20-gacha-goals-design.md`

## Global Constraints

- Expo managed workflow, TypeScript `strict: true`; install native-ish libs with `npx expo install` so versions match the SDK.
- Collection size is exactly 45 capsules; ids are integers `0..44`.
- Exact copy: `Turn the handle. {n} of 45 capsules.`, `Hold to shake`, `Quick actions`, `Add action`, `Tap to earn a coin. Hold a button to rename or delete it.`, `One-time tasks`, `Add a task`, `Add`, quick-action subtitle `{count} so far`.
- Look: beige background, serif section headings, brown machine body, brass rim; capsule colors green, orange, pink, purple, blue.
- A task grants its coin at most once, ever (first completion only). A coin is an integer counter, never negative.
- Git: commit as `JohnLee46 <105088025+Johnlensemble@users.noreply.github.com>` (already set in the repo's local config). Every commit message ends with the two trailer lines `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01RMzroCTjNucAE852WBrtx1`.
- Commit by explicit path, never `git add -A`.

## Review Focus

1. Un-checking then re-checking a task must not mint a second coin (task `rewarded` stays true).
2. Turning the handle with 0 coins does nothing: no capsule, coins stay 0, no crash.
3. Tapping the handle repeatedly while a roll animation is running spends exactly one coin.
4. Whitespace-only or empty titles for goals, tasks and quick actions are rejected and never stored.
5. Rolling after all 45 capsules are collected still works (coin spent, a capsule is shown, collection stays 45).

---

### Task 1: Scaffold the Expo app with test tooling

**Files:**
- Create: Expo blank-typescript project files at the repo root (`package.json`, `app.json`, `App.tsx`, `tsconfig.json`), `jest.config.js`, `.gitignore`
- Test: `__tests__/smoke.test.tsx`

**Interfaces:**
- Produces: `npm test` (Jest) and `npx tsc --noEmit` both runnable; `App` default export in `App.tsx`; source lives under `src/`.

- [ ] **Step 1:** Scaffold with `npx create-expo-app@latest . --template blank-typescript --no-install`; if it refuses the non-empty directory, scaffold into a sibling temp folder and copy the files in (keep `docs/`). Then `npm install`.
- [ ] **Step 2:** Install tooling: `npx expo install jest-expo jest @types/jest @testing-library/react-native @react-native-async-storage/async-storage @shopify/react-native-skia` and `npm i zustand`. Configure Jest with the `jest-expo` preset and a setup file that mocks `@react-native-async-storage/async-storage` (official jest mock) and `@shopify/react-native-skia` (stub components rendering `null`). Set `"test": "jest"` and `"typecheck": "tsc --noEmit"` scripts.
- [ ] **Step 3: Write the failing test** `__tests__/smoke.test.tsx`: `renders App without crashing` — render `<App />` and assert `getByText('Quick actions')` exists.
- [ ] **Step 4:** Run `npm test` — Expected: FAIL (text not found).
- [ ] **Step 5:** Make `App.tsx` render a placeholder `<Text>Quick actions</Text>` inside a beige `SafeAreaView`.
- [ ] **Step 6:** Run `npm test` and `npm run typecheck` — Expected: PASS, no type errors.
- [ ] **Step 7: Commit** `scaffold Expo TypeScript app with jest`.

### Task 2: Domain store (coins, quick actions, goals, tasks, collection)

**Files:**
- Create: `src/store/types.ts`, `src/store/useGameStore.ts`, `src/store/selectors.ts`
- Test: `__tests__/store.test.ts`

**Interfaces:**
- Produces (`types.ts`): `type Goal = {id: string; title: string}`; `type Task = {id: string; goalId: string | null; title: string; done: boolean; rewarded: boolean}` (`goalId: null` = one-time task); `type QuickAction = {id: string; title: string; count: number}`; `const CAPSULE_TOTAL = 45`.
- Produces (`useGameStore`, Zustand, state + actions): `coins: number`, `collection: number[]` (unique capsule ids), `quickActions: QuickAction[]`, `goals: Goal[]`, `tasks: Task[]`; `addGoal(title: string): string | null` (returns id, `null` if blank); `deleteGoal(id: string): void` (also removes its tasks; coins/collection untouched); `addTask(goalId: string | null, title: string): string | null`; `toggleTask(id: string): void`; `addQuickAction(title): string | null`; `renameQuickAction(id, title): void`; `deleteQuickAction(id): void`; `tapQuickAction(id): void`; `rollCapsule(rng?: () => number): number | null`; `resetAll(): void`.
- Produces (`selectors.ts`): `goalProgress(state, goalId): {done: number; total: number}`.
- Persistence: `persist` middleware, AsyncStorage, `name: 'gacha-goals'`, `version: 1`, with `merge` that fills any missing field from defaults.

- [ ] **Step 1: Write the failing tests** (reset the store in `beforeEach` with `resetAll`):
  - `toggleTask first completion grants one coin`: add task, toggle → `coins === 1`, `task.done && task.rewarded`.
  - `uncheck then recheck does not grant a second coin`: toggle, toggle, toggle → `coins === 1`, `done === true`.
  - `tapQuickAction adds one coin and increments count`.
  - `rollCapsule spends one coin and returns an id in 0..44`; with `rng = () => 0` returns `0`, with `() => 0.999999` returns `44`; id is added to `collection` once even if rolled twice.
  - `rollCapsule with zero coins returns null and leaves coins at 0`.
  - `rollCapsule when collection is full still spends a coin and returns an id; collection length stays 45`.
  - `blank titles are rejected` for `addGoal`, `addTask`, `addQuickAction` (`'   '` → returns `null`, nothing added); titles are trimmed.
  - `deleteGoal removes its tasks but keeps coins and collection`.
  - `goalProgress counts done over total for that goal only`.
  - `persisted state missing fields is merged with defaults` (call the exported `merge` with `{coins: 3}`).
- [ ] **Step 2:** Run `npx jest __tests__/store.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `types.ts`, `useGameStore.ts`, `selectors.ts` per the interfaces. Ids from a small counter+random helper in the store file. `rollCapsule` picks `Math.floor(rng() * CAPSULE_TOTAL)`. Export the `merge` function for testing.
- [ ] **Step 4:** Run `npx jest __tests__/store.test.ts` and `npm run typecheck` — Expected: PASS.
- [ ] **Step 5: Commit** `add domain store with reward rules`.

### Task 3: AI breakdown seam (stubbed)

**Files:**
- Create: `src/ai/breakDownGoal.ts`
- Modify: `src/store/useGameStore.ts` (add `applyBreakdown`)
- Test: `__tests__/breakdown.test.ts`

**Interfaces:**
- Consumes: `Goal`, `addTask` from Task 2.
- Produces: `breakDownGoal(goal: Goal): Promise<string[]>` (task titles; this is the single place the real AI call will replace); store action `applyBreakdown(goalId: string): Promise<number>` (adds one task per returned title to that goal, returns how many were added, `0` for an unknown goal).

- [ ] **Step 1: Write the failing tests:** `breakDownGoal returns 3 to 7 non-blank titles`; `applyBreakdown adds those tasks under the goal and not-done`; `applyBreakdown on unknown goal id adds nothing and returns 0`; `applyBreakdown does not grant coins`.
- [ ] **Step 2:** Run `npx jest __tests__/breakdown.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implement the stub: a fixed generic split (e.g. "Define the first step", "Do the first step", "Review progress", "Finish the goal") with an `await Promise.resolve()` so the signature is already async. Implement `applyBreakdown` using `addTask`.
- [ ] **Step 4:** Run `npx jest __tests__/breakdown.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `add stubbed goal breakdown seam`.

### Task 4: Capsule physics engine

**Files:**
- Create: `src/physics/world.ts`
- Test: `__tests__/physics.test.ts`

**Interfaces:**
- Produces: `type Body = {x: number; y: number; vx: number; vy: number; r: number; id: number}`; `type World = {radius: number; bodies: Body[]}`; `createWorld(radius: number, capsuleRadius: number): World` (globe centered at origin, y down); `addBody(world, id: number): void` (spawns near the top inside the globe); `step(world, dt: number): void` (gravity, globe wall as a circle boundary, body-body collisions, damping; `dt` clamped to 1/30); `shake(world, strength?: number): void` (random impulses to every body, upward-biased); `removeBody(world, id): void`.

- [ ] **Step 1: Write the failing tests:** `bodies never leave the globe after 600 steps` (distance from origin + r <= radius + small epsilon); `bodies settle toward the bottom under gravity` (mean y increases and speed becomes small after 600 steps); `no two bodies overlap more than 10 percent of r after settling`; `shake gives every body speed greater than 0`; `step with a huge dt does not tunnel out of the globe`.
- [ ] **Step 2:** Run `npx jest __tests__/physics.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implement with simple circle-in-circle physics (semi-implicit Euler, positional correction plus restitution about 0.4 on walls and bodies). No external physics library.
- [ ] **Step 4:** Run `npx jest __tests__/physics.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `add capsule physics engine`.

### Task 5: Gacha machine component

**Files:**
- Create: `src/ui/theme.ts`, `src/ui/capsules.ts`, `src/ui/GachaMachine.tsx`, `src/ui/RevealModal.tsx`
- Test: `__tests__/machine.test.tsx`

**Interfaces:**
- Consumes: `useGameStore` (`coins`, `collection`, `rollCapsule`), `createWorld/addBody/step/shake` from Task 4.
- Produces: `theme` (color tokens sampled from the video, serif heading font name); `capsuleStyle(id: number): {color: string; accent: string}` (cycles green, orange, pink, purple, blue); `<GachaMachine />` (self-contained: machine art, caption `Turn the handle. {collection.length} of 45 capsules.`, `Hold to shake` button, handle/coin slot pressable); `<RevealModal capsuleId={number | null} onClose={() => void} />`.
- Behavior: the globe is drawn with Skia from the physics world, stepped each frame; capsules already in the collection populate the globe (cap the number drawn to a sensible maximum, e.g. 12); pressing and holding `Hold to shake` calls `shake` repeatedly; pressing the handle when `coins > 0` and not already rolling calls `rollCapsule()`, plays a short handle-turn animation, then shows `RevealModal` with the capsule; while rolling the handle ignores presses; with 0 coins the handle gives a small shake feedback and does nothing else.

- [ ] **Step 1: Write the failing tests** (Skia mocked): `shows caption with collection count`; `handle press with zero coins does not change coins or open the reveal`; `handle press with coins spends exactly one coin and opens the reveal`; `second handle press during the roll spends no extra coin` (assert `coins` dropped by 1 after two quick presses); `reveal can be closed`; `capsuleStyle returns a style for every id 0..44 and cycles the five colors`.
- [ ] **Step 2:** Run `npx jest __tests__/machine.test.tsx` — Expected: FAIL.
- [ ] **Step 3:** Implement the files. Layout follows the video: three dome knobs on top, rounded glass globe, brass rim, brown body, round coin slot with handle, caption, `Hold to shake` button. Roll lock held in a ref plus state, released when the reveal closes.
- [ ] **Step 4:** Run `npx jest __tests__/machine.test.tsx` and `npm run typecheck` — Expected: PASS.
- [ ] **Step 5: Commit** `add gacha machine with reveal`.

### Task 6: Home screen (quick actions, goals, one-time tasks, settings)

**Files:**
- Create: `src/ui/QuickActions.tsx`, `src/ui/GoalsSection.tsx`, `src/ui/OneTimeTasks.tsx`, `src/ui/SettingsScreen.tsx`, `src/ui/HomeScreen.tsx`
- Modify: `App.tsx` (render `HomeScreen`, remove the Task 1 placeholder)
- Test: `__tests__/home.test.tsx`, update `__tests__/smoke.test.tsx` if needed

**Interfaces:**
- Consumes: store actions and `goalProgress` from Tasks 2 and 3, `<GachaMachine />` from Task 5.
- Produces: `<HomeScreen />` (scrollable: machine, `Quick actions`, `Goals`, `One-time tasks`, gear button opening settings); `<SettingsScreen onClose />` with a `Reset all data` button (calls `resetAll`, confirm first).
- Behavior: Quick actions are tappable tiles showing `{title}` and `{count} so far`, a dashed `Add action` tile, long-press opens rename/delete; helper text exactly as in Global Constraints. Goals section: add goal field, each goal shows title, progress bar (`done/total`), its tasks as checkable rows with a `+1 coin` cue the first time a task is completed, an inline add-task field, a `Break it down` button calling `applyBreakdown`, delete via long-press. One-time tasks: `Add a task` field with `Add`, checkable rows (`goalId: null`).

- [ ] **Step 1: Write the failing tests:** `tapping a quick action increments its count and coins`; `adding a goal then a task and checking it grants a coin and updates progress to 1/1`; `Break it down adds tasks to that goal`; `one-time task can be added and completed for a coin`; `blank input in any add field adds nothing`; `Reset all data clears coins after confirming`.
- [ ] **Step 2:** Run `npx jest __tests__/home.test.tsx` — Expected: FAIL.
- [ ] **Step 3:** Implement the components using the exact copy from Global Constraints and theme tokens from Task 5. Controlled `TextInput`s; trim handled by the store.
- [ ] **Step 4:** Run `npm test` and `npm run typecheck` — Expected: all PASS.
- [ ] **Step 5:** Run `npx expo export --platform ios` (or `npx expo-doctor`) to confirm the bundle builds — Expected: no errors.
- [ ] **Step 6: Commit** `add home screen with goals and tasks`.

### Task 7: README and handoff

**Files:**
- Create: `README.md`

- [ ] **Step 1:** Write a short README: what the app is, `npm install`, `npx expo start` (scan with Expo Go on iPhone), `npm test`, where `breakDownGoal` is and that it is the AI seam.
- [ ] **Step 2: Commit** `add README`.
