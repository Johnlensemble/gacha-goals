import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  addCapsule,
  advance,
  Chamber,
  createChamber,
  holdShake,
  isAsleep,
  populate,
} from '../physics/chamber';
import { sound } from '../sound';
import { useAppStore } from '../state/useAppStore';
import { CAPSULE_UNITS, CHAMBER_UNITS } from './geometry';

export const HANDLE_MS = 450;
export const DROP_MS = 650;
const CLEAR_MS = 500;

type Drop = { start: number; tint: number };

/**
 * Owns the temporary physics/animation state (never saved) and the frame loop.
 * The database/store is the source of truth: `dispense()` commits there first and the
 * animation only follows. The loop sleeps when nothing is moving and pauses in the background.
 */
export function useMachine(animate: boolean, chamberRef?: MutableRefObject<Chamber | null>) {
  const ready = useAppStore((s) => s.ready);
  const active = useAppStore((s) => s.collection.activeCapsules);

  const chamber = useRef<Chamber | null>(null);
  if (!chamber.current) chamber.current = createChamber(CHAMBER_UNITS, CAPSULE_UNITS);
  if (chamberRef) chamberRef.current = chamber.current;

  const [, setFrame] = useState(0);
  const holding = useRef(false);
  const drop = useRef<Drop | null>(null);
  const clearing = useRef<{ start: number } | null>(null);
  const wobble = useRef(0);
  const raf = useRef<number | null>(null);
  const running = useRef(false);
  const background = useRef(false);
  const last = useRef(0);

  const land = (tint: number) => {
    const ch = chamber.current!;
    const cap = addCapsule(
      ch,
      (ch.rng() - 0.5) * 20,
      -(CHAMBER_UNITS - CAPSULE_UNITS - 1),
      (ch.rng() - 0.5) * 80,
      140,
    );
    cap.tint = tint;
    drop.current = null;
    sound.playLanding();
  };

  const tick = () => {
    raf.current = null;
    const ch = chamber.current!;
    const now = Date.now();
    const dt = Math.min(Math.max((now - last.current) / 1000, 0), 0.05);
    last.current = now;

    let intensity = 0;
    if (holding.current) {
      intensity = holdShake(ch, dt);
      sound.setIntensity(intensity);
    }
    advance(ch, dt);

    const d = drop.current;
    if (d && now - d.start >= HANDLE_MS + DROP_MS) land(d.tint);
    const cl = clearing.current;
    if (cl && now - cl.start >= CLEAR_MS) {
      clearing.current = null;
      populate(ch, 0);
    }
    wobble.current += ((holding.current ? intensity : 0) - wobble.current) * 0.2;

    setFrame((f) => (f + 1) % 1_000_000);
    if (
      holding.current ||
      !isAsleep(ch) ||
      drop.current ||
      clearing.current ||
      wobble.current > 0.01
    ) {
      raf.current = requestAnimationFrame(tick) as unknown as number;
    } else {
      running.current = false;
    }
  };

  const wake = () => {
    if (!animate || running.current || background.current) return;
    running.current = true;
    last.current = Date.now();
    raf.current = requestAnimationFrame(tick) as unknown as number;
  };

  // Keep the visible pile in step with the saved count (launch, new collection, reload after a failed write).
  useEffect(() => {
    if (!ready || drop.current || clearing.current) return;
    const ch = chamber.current!;
    if (ch.capsules.length === active) return;
    if (active === 0) clearing.current = { start: Date.now() };
    else populate(ch, active);
    setFrame((f) => f + 1);
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, active]);

  // Pause everything in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        background.current = false;
        wake();
      } else {
        background.current = true;
        if (raf.current !== null) cancelAnimationFrame(raf.current);
        raf.current = null;
        running.current = false;
        holding.current = false;
        sound.stopRattle();
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
      running.current = false;
      holding.current = false;
      sound.stopRattle();
    },
    [],
  );

  const startShake = useCallback(() => {
    holding.current = true;
    if (chamber.current!.capsules.length > 0) sound.startRattle();
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate]);

  const stopShake = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    sound.stopRattle();
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate]);

  /** Returns true if a capsule was dispensed (state is committed before any animation starts). */
  const dispense = useCallback((): boolean => {
    if (drop.current) return false;
    if (!useAppStore.getState().dispense()) return false;
    drop.current = { start: Date.now(), tint: Math.floor(chamber.current!.rng() * 5) };
    sound.playClick();
    wake();
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate]);

  /** What to draw right now (read during render). */
  const snapshot = () => {
    const now = Date.now();
    const ch = chamber.current!;
    const d = drop.current;
    const dropT = d ? (now - d.start - HANDLE_MS) / DROP_MS : -1;
    const cl = clearing.current;
    return {
      capsules: ch.capsules,
      clearScale: cl ? Math.max(0, 1 - (now - cl.start) / CLEAR_MS) : 1,
      drop: d && dropT >= 0 ? { t: Math.min(1, dropT), tint: d.tint } : null,
      wobble: wobble.current,
      clock: ch.clock,
    };
  };

  return { snapshot, startShake, stopShake, dispense };
}
