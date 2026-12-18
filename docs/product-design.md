# The Little Collector — Product Design Document

**Version:** 0.4 — Lean MVP Specification  
**Status:** Updated  
**Platforms:** iOS and Android  
**Technology:** React Native, TypeScript, Expo  
**Product Goal:** A cozy productivity app that makes completing activities satisfying through a vintage capsule machine.

---

# 1. Product Vision

## 1.1 Concept

The Little Collector is a small productivity app built around a vintage capsule machine.

Users earn coins by completing one-time tasks or performing repeatable activities. They spend coins to dispense capsules into a transparent collection chamber.

The user can shake the machine and watch the capsules tumble, bounce, collide, and settle.

The experience should feel tactile, cozy, and satisfying.

This is not a conventional task manager or a gambling game. It is a simple productivity app with a delightful physical interaction.

## 1.2 Core Experience

**Do something → Earn a coin → Dispense a capsule → Shake and enjoy the collection.**

Two features deserve the most attention:

1. **Quick Actions:** Make it effortless to record repeated activities, such as cold calls, studying, or exercising.
2. **The shaking experience:** Make the capsules move convincingly and produce a satisfying rattling sound.

Everything else is secondary.

## 1.3 Product Principles

- Prioritize delight over feature quantity.
- Make repeated actions extremely quick.
- Make shaking enjoyable even when the user has no tasks to complete.
- Use sound to reinforce the physical sensation.
- Prefer simple, reliable implementations.
- Avoid features that do not improve the core experience.

---

# 2. MVP Scope

## 2.1 Required Features

1. A vintage capsule machine as the main screen.
2. Reusable Quick Actions for repeated activities.
3. Simple one-time tasks.
4. One coin earned per completed activity.
5. One capsule dispensed per coin.
6. A transparent chamber holding approximately 45 capsules.
7. Press-and-hold shaking.
8. Satisfying capsule rattling sound while shaking.
9. Simple capsule movement, collisions, and settling.
10. Local persistence using SQLite.
11. A basic collection reset when the chamber is full.

## 2.2 Explicitly Excluded From MVP

Do not implement:

- User accounts or authentication.
- Backend services or cloud synchronization.
- Social features or leaderboards.
- Multiple machines.
- Capsule rarity or different reward values.
- Paid coins or subscriptions.
- Shops or inventories.
- Achievements or complex statistics.
- Daily streaks or habit schedules.
- Notifications or calendar integration.
- Permanent activity history.
- Individual capsule records.
- Collection galleries or archive screens.
- JSON import/export.
- Quick Action Undo.
- Daily Quick Action counters.
- Drag-to-shake gestures.
- Complex settings screens.
- Advanced physics or 3D rendering.

Do not add features simply because they might be useful in a future version.

---

# 3. Visual Direction

## 3.1 Aesthetic

The app should feel like a charming little capsule machine sitting on a desk in a cozy workshop.

Visual references:

- Vintage capsule vending machines.
- Warm wood.
- Cream enamel.
- Antique brass.
- Transparent glass.
- Pastel plastic capsules.
- Soft natural lighting.

Avoid generic mobile game aesthetics, excessive gradients, neon colours, and overly childish styling.

## 3.2 Machine Design

The machine is the main visual attraction.

**Upper section**
- Small decorative capsule reservoir.
- Rounded cream enamel body.
- Simple mechanical details.

**Middle section**
- Coin slot.
- Brass handle.
- Short capsule dispensing chute.

**Lower section**
- Large transparent collection chamber.
- Rounded, globe-like silhouette.
- Wide enough for capsules to roll around and collide.
- Integrated into a warm wooden or cream base.

The lower chamber should be visually prominent. Capsules must remain easy to see.

**Capsules**
- Rounded, two-piece plastic eggs.
- Subtle seam around the middle.
- Soft highlights and reflections.
- Pastel colours such as dusty pink, powder blue, amber, lavender, and sage.
- Small visual variations are fine.

Capsule colours are decorative only. There are no rarity tiers.

## 3.3 Main Screen Layout

Keep the interface simple:

1. Small header with settings access.
2. Coin balance.
3. Large central machine.
4. Shake button.
5. Quick Actions.
6. Simple one-time task list.
7. Small reserved bottom banner area for future advertising.

The machine should remain the visual focus.

---

# 4. Quick Actions — Primary Productivity Feature

Quick Actions are reusable buttons for activities that users perform repeatedly.

Examples:

- Cold Call
- Send Email
- Read 10 Pages
- Study Java
- Exercise
- Practice Instrument

This feature should be fast enough that users can record an activity in one tap.

## 4.1 Creation

Users can create a Quick Action by entering a short name.

Each action needs only:

- Unique ID.
- Name.
- Lifetime completion count.

Allow a maximum of five Quick Actions in the MVP.

Users can rename or delete an action.

No custom reward values, schedules, daily goals, or complicated configuration.

## 4.2 Main Interaction

Each Quick Action appears as a button on the main screen.

When tapped:

1. Increment its lifetime completion count.
2. Award one coin.
3. Save the update.
4. Show immediate visual feedback.

There is no confirmation dialog.

Every intentional tap counts independently. Rapid repeated taps must not be accidentally ignored or debounced.

Feedback should be simple:
- Brief button compression.
- Small coin animation toward the coin counter.
- Optional subtle click sound.

The interaction should feel immediate.

## 4.3 Counting Rules

- Every tap awards exactly one coin.
- Counts never reset automatically.
- Deleting an action removes its displayed count but does not remove coins already earned.
- No daily count is required.
- No Undo is required in the MVP.

The lifetime count is sufficient for the initial release.

---

# 5. One-Time Tasks

Tasks are for activities that the user only needs to complete once.

Examples:
- Finish a project.
- Apply for a job.
- Clean the kitchen.
- Complete an assignment.

## 5.1 Basic Functionality

- Users can create a task using a simple text field.
- Maximum of five active incomplete tasks.
- Completing a task awards one coin.
- A task can only award its coin once.
- Completed tasks disappear from the active task list.
- Users can delete incomplete tasks.
- Deleting a task does not reverse previously earned coins.

No deadlines, priorities, subtasks, recurring schedules, or task history.

Quick Actions should receive more visual emphasis than one-time tasks.

---

# 6. Coins and Rewards

Every eligible activity awards exactly one coin.

Eligible activities:

- Completing a one-time task.
- Tapping a Quick Action.

Rules:

- One activity equals one coin.
- Coins can accumulate without an arbitrary lifetime limit.
- No multipliers.
- No custom reward amounts.
- No paid coins.
- Coins cannot become negative.
- Coins remain available when the capsule chamber is full.

One coin is required to dispense one capsule.

---

# 7. Capsule Dispensing

Dispensing should feel like operating a physical machine.

## 7.1 Interaction

When the user activates the brass handle:

1. Check that the user has at least one coin.
2. Check that the collection chamber has capacity.
3. Deduct one coin and add one capsule to the saved collection count.
4. Animate the handle turning.
5. Play a short mechanical click.
6. Animate a capsule travelling through the chute.
7. Animate the capsule entering the chamber.
8. Play a soft landing sound.

The saved state must update before the animation.

If the app closes during the animation, the coin and capsule counts must still be correct.

## 7.2 Rules

- One coin dispenses one capsule.
- Prevent duplicate dispensing from a single input.
- The user can dispense repeatedly.
- No dispensing when the chamber is full.
- Shaking does not generate capsules or consume coins.

---

# 8. Collection Capacity and Reset

The active collection chamber has a finite visual capacity.

**Initial target: 45 capsules.**

This number can be adjusted after testing the chamber size and capsule physics.

## 8.1 When Full

When the chamber reaches capacity:

- Disable the dispensing handle.
- Preserve all remaining coins.
- Continue allowing Quick Actions and task completion.
- Keep shaking available.
- Display a simple message: "Your collection is full!"
- Offer a "Start a new collection" action.

## 8.2 Starting a New Collection

After a simple confirmation:

1. Add the active capsule count to the lifetime capsule total.
2. Increment the completed-container count.
3. Reset the active capsule count to zero.
4. Clear the visual chamber.

These counter updates must happen together in one SQLite transaction.

A short clearing animation is desirable, but it must not affect the saved result.

## 8.3 Lifetime Progress

Do not create individual archive records.

Only maintain these counters:

```ts
interface CollectionState {
  activeCapsules: number;
  containerCapacity: number;
  lifetimeCapsules: number;
  completedContainers: number;
}
```

No capsule history, archive gallery, or individual container records are needed.

Use integer counters capable of supporting extensive usage. Do not impose arbitrary lifetime limits.

---

# 9. Shaking and Capsule Physics

Shaking is one of the two defining features of the app.

The experience should be enjoyable even when the user has no new activities to record or capsules to dispense.

Perfect real-world physics are unnecessary. The goal is believable, lively capsule movement.

## 9.1 Shake Interaction

Use a simple press-and-hold Shake button.

While held:
- The machine subtly wobbles.
- Capsules tumble and move around.
- Capsules collide with one another.
- Capsules bounce against the chamber walls.
- The rattling sound plays.

When released:
- The shaking force stops.
- Capsules gradually lose momentum.
- Gravity brings them toward the bottom.
- The capsules settle naturally.
- The sound fades out.

The user should be able to repeat this interaction without restriction.

Do not implement drag-to-shake in the MVP.

## 9.2 Simple Pseudo-Physics

Start with lightweight custom 2D pseudo-physics.

Each capsule needs only basic simulation state:

```ts
interface Capsule {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  rotation: number;
}
```

The initial simulation should support:

**Gravity**
- Capsules naturally fall toward the bottom.

**Shaking**
- Apply variable horizontal and vertical acceleration while the Shake button is held.
- Vary the force slightly so the capsules do not all move in synchronization.

**Capsule collisions**
- Detect overlapping circular capsules.
- Push overlapping capsules apart.
- Transfer some velocity to create bouncing.

**Chamber boundaries**
- Keep capsules inside the chamber.
- Apply simple bouncing against the walls and bottom.
- Approximate rounded lower corners.

**Damping**
- Gradually reduce movement after shaking stops.
- Let the capsules settle without jittering indefinitely.

Rotation can be basic. Do not build elaborate angular physics.

## 9.3 Performance

Approximately 45 capsules is the target.

This is a modest number of simple 2D objects.

Implementation requirements:

- Use one shared rendering surface where practical.
- Avoid creating complex React components for every capsule.
- Use simple collision geometry.
- Use a fixed simulation timestep.
- Stop or reduce simulation when capsules settle.
- Pause simulation when the app is in the background.

Do not persist capsule positions or velocities.

When the app reloads, recreate a reasonable arrangement based on the saved capsule count.

## 9.4 Physics Fallback

If the custom implementation is difficult to maintain or does not produce convincing movement, evaluate a lightweight mobile-compatible 2D physics library.

Do not introduce a full physics engine unless it materially improves the result.

No 3D physics, fluid simulation, soft-body simulation, or complex collision geometry.

---

# 10. Sound — Important MVP Feature

Sound is essential to making the shaking experience satisfying.

Do not treat shaking sound as a future enhancement.

## 10.1 Shake Sound

When the user holds the Shake button:

- Play a soft capsule-rattling sound.
- The sound should resemble small plastic capsules moving and knocking against one another.
- It should feel cozy and tactile, not loud, harsh, or metallic.
- The sound should continue while the user shakes.
- Stop or fade the sound when the user releases the button.

The sound should feel connected to the capsule movement rather than like an unrelated background effect.

## 10.2 Simple Sound Implementation

Keep the audio implementation straightforward.

Preferred initial approach:

- Use a short, suitable pre-made rattling audio loop.
- Loop it while shaking.
- Adjust volume slightly based on shaking intensity if this is straightforward.
- Fade it out when shaking stops.
- Avoid complicated real-time audio synthesis.

If a convincing loop is difficult to find, use a small number of short rattling and collision sound effects triggered during movement.

Do not build a complex sound engine.

## 10.3 Other Sounds

Optional simple sounds:

- Mechanical click when turning the handle.
- Soft capsule landing sound.

These are secondary to the shaking sound.

## 10.4 Sound Settings

Provide one simple sound on/off setting.

Sound should be enabled by default, with a clear way to mute it.

Do not add a complicated audio settings screen.

Haptics are not required for the MVP.

---

# 11. Local Persistence

The app should work entirely on the user's device.

Use Expo SQLite as the persistent data store.

No backend, accounts, or cloud synchronization.

## 11.1 Data to Save

Persist only:

**Application**
- Coin balance.
- Sound enabled setting.
- Basic schema version.

**Tasks**
- Task ID.
- Task title.
- Completion status.
- Whether the reward has been claimed.

**Quick Actions**
- Action ID.
- Name.
- Lifetime completion count.

**Collection**
- Active capsule count.
- Container capacity.
- Lifetime capsule count.
- Completed-container count.

Do not save physics state, capsule positions, or animation progress.

## 11.2 Persistence Rules

- Save important changes immediately.
- Use SQLite transactions when multiple saved values must change together.
- Task completion and coin reward must happen together.
- Quick Action count and coin reward must happen together.
- Coin deduction and capsule increment must happen together.
- Collection reset counters must happen together.

Keep schema versioning basic. Do not build elaborate migration or recovery infrastructure.

Clearly communicate that progress is stored locally and can be lost if the app is uninstalled or its data is cleared.

---

# 12. Technical Direction

## 12.1 Technology Stack

Preferred starting stack:

- React Native.
- TypeScript.
- Expo.
- Expo SQLite.
- Expo-compatible audio library.
- Simple 2D rendering and animation approach.

Do not select additional libraries without a clear reason.

For rendering, start with the simplest approach that can deliver smooth capsule movement and attractive visuals. Evaluate React Native Skia if the prototype needs a more capable shared drawing surface.

For physics, start with custom pseudo-physics. Evaluate a 2D physics library only if necessary.

Use Expo development builds when native libraries require them. Do not assume every native library works in Expo Go.

## 12.2 Architecture

Keep the codebase straightforward.

Suggested functional areas:

- Main screen.
- Machine and handle.
- Capsule chamber.
- Shake controller.
- Capsule physics.
- Sound effects.
- Quick Actions.
- Tasks.
- Coin balance.
- Collection state.
- SQLite persistence.
- Simple settings.

Avoid unnecessary abstraction layers, generalized event systems, or complex state management frameworks.

## 12.3 State Separation

Keep three kinds of state separate:

**Persistent state**
- Tasks.
- Quick Actions and their counts.
- Coins.
- Collection counters.
- Sound preference.

**Temporary UI state**
- Current screen interaction.
- Handle animation.
- Shake button pressed state.
- Modal visibility.

**Temporary physics state**
- Capsule positions.
- Velocities.
- Rotation.
- Collision information.

Only persistent state is stored in SQLite.

---

# 13. Reliability

The database is the source of truth. Animations must never determine whether a reward was earned.

Important rules:

| Scenario | Expected behaviour |
|---|---|
| Task completed twice | Only one coin is awarded |
| Quick Action tapped repeatedly | Every intentional tap is counted |
| User has no coins | Dispensing is disabled |
| Chamber is full | Coins are preserved |
| App closes during dispensing | Saved counts remain correct |
| App closes during shaking | Capsule arrangement is recreated on reload |
| Collection reset is interrupted | Database transaction is either committed or rolled back |
| Sound is disabled | Shaking still works normally |
| Audio fails to load | App remains usable |
| Device does not support haptics | No effect; haptics are not required |

Do not build a permanent transaction ledger.

Use database transactions for reward and collection updates.

---

# 14. Monetization

## 14.1 Initial Model

Free app supported by one small banner advertisement.

Initial validation target: **CAD $100/month in advertising revenue.**

This is a goal, not a guaranteed outcome.

## 14.2 Ad Requirements

- One small banner at the bottom.
- No interstitial ads.
- No rewarded ads.
- No intrusive pop-ups.
- Never cover the machine or interrupt shaking.
- Reserve space so the layout does not shift when an ad loads.
- App remains usable if ads are unavailable.

Add advertising only after the core app works.

Verify provider eligibility, platform requirements, consent handling, and privacy disclosures before launch.

Do not implement paid coins or subscriptions.

---

# 15. Development Plan

Build incrementally. Validate the most important experience before building the rest.

## Phase 1 — Machine Prototype

**Highest priority.**

Implement:

- Basic machine visual.
- Final-intent collection chamber shape.
- Capsule rendering.
- Approximately 45 capsules.
- Simple capsule movement.
- Capsule-to-capsule collisions.
- Chamber boundary collisions.
- Press-and-hold Shake button.
- Natural settling.
- Shake rattling sound.

Use placeholder data.

Do not implement tasks, Quick Actions, SQLite, or advertising yet.

Test on real devices as early as possible.

**Success criteria:**
- The machine looks appealing.
- Capsules move independently.
- Shaking feels satisfying.
- The sound feels appropriate and satisfying.
- Capsules collide and settle naturally.
- Performance is smooth with approximately 45 capsules.

Do not proceed until the basic machine experience feels good.

## Phase 2 — Productivity and Rewards

Implement:

- Quick Action creation.
- Quick Action tapping and lifetime counts.
- Simple one-time tasks.
- Task completion.
- Coin balance.
- Reward logic.
- Handle interaction.
- Capsule dispensing.
- Collection capacity and reset.

**Success criteria:**
- Quick Actions are fast and reliable.
- Repeated taps are all counted.
- Tasks cannot award duplicate coins.
- One coin dispenses one capsule.
- The collection can be reset.

## Phase 3 — Persistence

Implement:

- Expo SQLite.
- Saving and restoring progress.
- Atomic reward updates.
- Atomic dispensing updates.
- Atomic collection reset.

**Success criteria:**
- Progress survives app restarts.
- Interrupted animations do not corrupt counts.
- Physics state is recreated correctly.
- The database remains small.

## Phase 4 — Polish and Release

Implement:

- Final visual assets.
- Sound tuning.
- Smooth animations.
- Simple sound setting.
- Empty and full collection states.
- Small-screen layout testing.
- Basic error handling.
- Banner advertising.
- App icons and store assets.
- iOS and Android production builds.

Do not delay the core app for optional polish.

---

# 16. Acceptance Criteria

## Quick Actions
- Maximum of five Quick Actions.
- Users can create, rename, and delete them.
- One tap awards exactly one coin.
- Every intentional tap is counted.
- Lifetime counts persist after restarting the app.
- No daily counters or Undo system.

## Tasks
- Maximum of five active tasks.
- Users can create and delete tasks.
- Completing a task awards exactly one coin.
- A task cannot award multiple coins.

## Machine
- One coin dispenses one capsule.
- Handle has a satisfying mechanical animation.
- Capsule visibly enters the chamber.
- Dispensing is disabled when there are no coins or the chamber is full.

## Shaking
- Press-and-hold interaction works.
- Shaking can be repeated without restriction.
- Capsules move independently.
- Capsules collide with each other and the chamber.
- Capsules settle naturally after release.
- Approximately 45 capsules run smoothly.
- Shaking does not change reward or collection counts.

## Sound
- A satisfying rattling sound plays while shaking.
- Sound stops or fades when shaking stops.
- Sound can be muted.
- Sound failure does not break the app.

## Collection
- Initial capacity is approximately 45 capsules.
- Full collection prevents additional dispensing.
- Coins are preserved when full.
- Starting a new collection preserves lifetime totals.
- No individual archive records are stored.

## Persistence
- Progress survives app restarts.
- Reward and dispensing updates are reliable.
- Physics state is not persisted.
- Database remains compact.

## Monetization
- One small banner can be displayed.
- Ads never obstruct the machine.
- App remains usable if ads fail.

---

# 17. Instructions to the Coding Agent

Treat this document as the MVP specification.

Before implementation:

1. Review the requirements.
2. Identify technical issues that could prevent the prototype from working.
3. Propose the simplest suitable architecture.
4. Start with the machine prototype.
5. Validate capsule movement and sound on real devices.
6. Keep implementation phases small and testable.

During implementation:

- Prioritize Quick Actions and the machine interaction.
- Sound during shaking is a required feature.
- Avoid unnecessary dependencies.
- Do not introduce backend infrastructure.
- Do not add features outside the MVP.
- Do not build generalized systems for hypothetical future features.
- Keep physics simple.
- Keep persistent state separate from animation state.
- Use database transactions for related updates.
- Do not overcomplicate the UI.

If a technical decision is uncertain, prototype the simplest viable option and test it before adding another library.

**The defining experience is simple: record something you did, earn a coin, turn the handle, collect a capsule, and enjoy shaking your little machine.**