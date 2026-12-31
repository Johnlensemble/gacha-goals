import React from 'react';
import { Alert, AppState } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createTestDb } from './helpers/testDb';
import { migrate } from '../src/db/migrate';
import * as repo from '../src/db/repository';
import { flush, useAppStore } from '../src/state/useAppStore';
import { Machine } from '../src/ui/Machine';
import { DROP_MS, HANDLE_MS } from '../src/ui/useMachine';
import { isAsleep, Chamber } from '../src/physics/chamber';
import { sound } from '../src/sound';

jest.mock('../src/sound', () => ({
  sound: {
    setEnabled: jest.fn(),
    startRattle: jest.fn(),
    setIntensity: jest.fn(),
    stopRattle: jest.fn(),
    playClick: jest.fn(),
    playLanding: jest.fn(),
  },
}));

const s = () => useAppStore.getState();
const chamberRef: { current: Chamber | null } = { current: null };

beforeEach(() => {
  jest.useFakeTimers();
  // 60 fps frame source that works with fake timers
  (global as any).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 16) as unknown as number;
  (global as any).cancelAnimationFrame = (id: number) => clearTimeout(id as unknown as NodeJS.Timeout);
  Object.values(sound).forEach((f) => (f as jest.Mock).mockClear());
  chamberRef.current = null;
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function setup({ coins = 0, active = 0 } = {}) {
  const db = createTestDb();
  await migrate(db);
  db.raw.prepare('UPDATE app SET coins = ?').run(coins);
  db.raw.prepare('UPDATE collection SET active_capsules = ?').run(active);
  await s().init(db);
  const view = await render(<Machine chamberRef={chamberRef} />);
  return { db, view };
}
const run = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

test('shows how full the chamber is', async () => {
  await setup({ active: 4 });
  expect(screen.getByText('4 of 45 capsules')).toBeTruthy();
  expect(screen.getByText('Hold to shake')).toBeTruthy();
});

test('the pile is recreated from the saved capsule count', async () => {
  await setup({ active: 12 });
  expect(chamberRef.current!.capsules).toHaveLength(12);
});

test('the handle does nothing without a coin', async () => {
  await setup({ coins: 0 });
  await press('handle');
  await run(HANDLE_MS + DROP_MS + 200);
  expect(s().coins).toBe(0);
  expect(s().collection.activeCapsules).toBe(0);
  expect(sound.playClick).not.toHaveBeenCalled();
});

test('dispensing commits the coin and capsule before the animation finishes', async () => {
  const { db } = await setup({ coins: 2 });
  await press('handle');
  // immediately: state updated, capsule not in the chamber yet
  expect(s().coins).toBe(1);
  expect(s().collection.activeCapsules).toBe(1);
  expect(chamberRef.current!.capsules).toHaveLength(0);
  expect(sound.playClick).toHaveBeenCalledTimes(1);
  // and saved, even though the animation has not finished (app could close right now)
  await act(async () => {
    await flush();
  });
  const saved = await repo.loadState(db);
  expect(saved.coins).toBe(1);
  expect(saved.collection.activeCapsules).toBe(1);
  // then the capsule arrives
  await run(HANDLE_MS + DROP_MS + 100);
  expect(chamberRef.current!.capsules).toHaveLength(1);
  expect(sound.playLanding).toHaveBeenCalledTimes(1);
});

test('repeated presses during one dispense spend only one coin', async () => {
  await setup({ coins: 5 });
  await press('handle');
  await press('handle');
  await press('handle');
  await run(HANDLE_MS + DROP_MS + 100);
  expect(s().coins).toBe(4);
  expect(s().collection.activeCapsules).toBe(1);
});

test('the handle works again after a dispense finishes', async () => {
  await setup({ coins: 3 });
  await press('handle');
  await run(HANDLE_MS + DROP_MS + 100);
  await press('handle');
  await run(HANDLE_MS + DROP_MS + 100);
  expect(s().coins).toBe(1);
  expect(chamberRef.current!.capsules).toHaveLength(2);
});

describe('full chamber', () => {
  test('shows the message, disables the handle and keeps the coins', async () => {
    await setup({ coins: 3, active: 45 });
    expect(screen.getByText('Your collection is full!')).toBeTruthy();
    expect(screen.getByText('Start a new collection')).toBeTruthy();
    await press('handle');
    await run(HANDLE_MS + DROP_MS + 100);
    expect(s().coins).toBe(3);
    expect(s().collection.activeCapsules).toBe(45);
  });

  test('starting a new collection asks first, then clears it and keeps coins', async () => {
    const { db } = await setup({ coins: 3, active: 45 });
    let confirmed = false;
    jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      expect(buttons?.some((b) => b.style === 'cancel')).toBe(true);
      buttons?.find((b) => b.style !== 'cancel')?.onPress?.();
      confirmed = true;
    });
    fireEvent.press(screen.getByText('Start a new collection'));
    expect(confirmed).toBe(true);
    expect(s().collection.activeCapsules).toBe(0);
    expect(s().coins).toBe(3);
    await act(async () => {
      await flush();
    });
    const saved = await repo.loadState(db);
    expect(saved.collection).toMatchObject({ activeCapsules: 0, lifetimeCapsules: 45, completedContainers: 1 });
    await run(1500);
    expect(chamberRef.current!.capsules).toHaveLength(0);
    expect(screen.queryByText('Your collection is full!')).toBeNull();
  });

  test('cancelling the confirmation changes nothing', async () => {
    await setup({ coins: 1, active: 45 });
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    fireEvent.press(screen.getByText('Start a new collection'));
    expect(s().collection.activeCapsules).toBe(45);
  });
});

describe('shaking', () => {
  test('hold starts the rattle, release fades it, and counts never change', async () => {
    await setup({ coins: 2, active: 20 });
    const shake = screen.getByText('Hold to shake');
    await fireEvent(shake, 'pressIn');
    expect(sound.startRattle).toHaveBeenCalledTimes(1);
    await run(500);
    expect(sound.setIntensity).toHaveBeenCalled();
    await fireEvent(shake, 'pressOut');
    expect(sound.stopRattle).toHaveBeenCalledTimes(1);
    await run(500);
    expect(s().coins).toBe(2);
    expect(s().collection.activeCapsules).toBe(20);
  });

  test('capsules move while held and settle to sleep after release', async () => {
    await setup({ active: 30 });
    const shake = screen.getByText('Hold to shake');
    await fireEvent(shake, 'pressIn');
    await run(600);
    const ch = chamberRef.current!;
    expect(isAsleep(ch)).toBe(false);
    expect(ch.capsules.some((c) => Math.abs(c.vx) + Math.abs(c.vy) > 20)).toBe(true);
    await fireEvent(shake, 'pressOut');
    await run(10000);
    expect(isAsleep(ch)).toBe(true);
  });

  test('shaking an empty chamber is harmless and silent', async () => {
    await setup({ active: 0 });
    const shake = screen.getByText('Hold to shake');
    await fireEvent(shake, 'pressIn');
    await run(300);
    await fireEvent(shake, 'pressOut');
    expect(sound.startRattle).not.toHaveBeenCalled();
    expect(s().coins).toBe(0);
  });

  test('leaving the screen while shaking stops the sound', async () => {
    const { view } = await setup({ active: 10 });
    await fireEvent(screen.getByText('Hold to shake'), 'pressIn');
    await view.unmount();
    expect(sound.stopRattle).toHaveBeenCalled();
  });

  test('going to the background pauses the simulation and the sound', async () => {
    let onChange: ((s: string) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_t: string, h: (s: string) => void) => {
      onChange = h;
      return { remove() {} };
    }) as never);
    await setup({ active: 10 });
    await fireEvent(screen.getByText('Hold to shake'), 'pressIn');
    await run(200);
    await act(async () => onChange?.('background'));
    expect(sound.stopRattle).toHaveBeenCalled();
    const before = chamberRef.current!.capsules.map((c) => [c.x, c.y]);
    await run(500);
    expect(chamberRef.current!.capsules.map((c) => [c.x, c.y])).toEqual(before);
  });
});
