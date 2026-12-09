# Gacha Goals: design

## Intent
A habit/productivity app where real progress is rewarded with a gacha machine. Bigger **goals** are split into **tasks**; completing a task earns exactly one roll (one capsule). The aim is to tie the reward loop to progress on goals, not only small repeated habits. The look and feel come from a screen-recorded prototype (warm beige palette, brown machine, glass globe with physics capsules, coin slot, handle).

## Source of truth for the UI
The prototype video (iPhone, portrait):
- Gacha machine at top: three colored dome knobs, glass globe with capsules (green, orange, pink, purple...) that fall and bounce, brass base rim, coin slot with handle.
- Caption under machine: "Turn the handle. N of 45 capsules." (collection count / total).
- "Hold to shake" button: shakes the globe so capsules fly around.
- Settings gear (top right).
- "Quick actions": tappable repeatable buttons ("Test, 6 so far"), "Add action" dashed tile. Tap earns a coin; long-press renames or deletes.
- "One-time tasks": inline "Add a task" field with "Add".

## Goals
- Expo / React Native app (iOS first, Android should work) reproducing the prototype's look and machine behavior.
- Goals contain tasks; completing a task grants one roll, exactly once per task.
- Quick actions keep working as in the prototype (tap = one coin).
- Handle turn spends one coin and awards one capsule from the 45-capsule collection.
- A single seam for the future AI breakdown: `breakDownGoal(goal) -> Task[]`, stubbed now.
- Local persistence; works offline.

## Non-goals (for now)
- The AI breakdown itself (stub returns a fixed split; manual task entry works).
- Accounts, sync, backend, notifications, social.
- Final capsule art / rarity balancing.

## Anti-goals
- Gaming the reward: un-checking and re-checking a task must not mint extra rolls.
- Reward loop that works but doesn't feel like the machine in the video.

## Decisions
Decided by the user: React Native; git repo with their identity (JohnLee46, GitHub noreply address).
My calls (open to change): 
- Expo (managed) + TypeScript.
- State: Zustand with AsyncStorage persistence.
- Machine rendering: react-native-skia for the globe and capsules; a small hand-written 2D circle physics (gravity, circle-in-circle wall, capsule-capsule collisions) driven by the frame clock, with device shake / "Hold to shake" applying impulses.
- A "coin" is a counter. Quick action tap: +1 coin. First completion of a task: +1 coin. The handle spends 1 coin.
- Goal progress = done tasks / total tasks.
- Which capsule is awarded: uniform random from the 45, repeats allowed, collection counts unique ones (the "4 of 45" caption). Rarity later.
- Roll reward: completing a task gives one coin, and the handle turn is the roll. Coins can bank. The task row shows a "+1 coin" cue.

## Approaches considered
1. Expo + Skia + custom physics (chosen): matches the prototype's feel, single codebase, no native module setup.
2. Expo + react-native-reanimated views with matter-js: faster to start, but heavier and the capsule rendering is less crisp.
3. WebView with the prototype's likely web canvas: simplest physics, but not a real React Native UI and janky gestures.

## Left to the builder
Exact colors/fonts (sampled from the video: beige background, serif section headings, brown #7a4b2f-ish body, brass #b07d3a rim), capsule palette, physics constants, haptics.
