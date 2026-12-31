# Gacha Goals

A React Native (Expo) app that rewards real progress with a gacha machine.
Break a **goal** into tasks, complete a task, earn a coin, turn the handle, and
collect all 45 capsules. Quick actions (tap = one coin) and one-time tasks work
the same way.

## Run it

```bash
npm install
npx expo start      # scan the QR code with Expo Go on your iPhone
npm test            # unit + component tests
npm run typecheck
```

## How the rules work

- A task earns **one coin, once**. Un-checking and re-checking does not earn another.
- Tapping a Quick action earns one coin.
- Turning the handle spends one coin and awards a random capsule (0-44).
  The caption counts unique capsules collected.
- Data is saved on the device (AsyncStorage). Settings > Reset all data clears it.

## Where things are

- `src/store/` game rules and persistence (Zustand)
- `src/physics/` the capsule physics inside the globe
- `src/ui/` screens and the Skia-drawn machine
- `src/ai/breakDownGoal.ts` **the AI seam**: today it returns a fixed split; replace
  its body with a model call and nothing else needs to change
- `docs/superpowers/` the design and implementation plan

<img width="844" height="1266" alt="image" src="https://github.com/user-attachments/assets/61277aea-7b45-4af6-ad56-2068f3ee26e9" />
