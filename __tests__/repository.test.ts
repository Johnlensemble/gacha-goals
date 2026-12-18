import { createTestDb } from './helpers/testDb';
import { migrate } from '../src/db/migrate';
import * as repo from '../src/db/repository';
import { MAX_QUICK_ACTIONS, MAX_TASKS } from '../src/db/types';

async function fresh(opts?: Parameters<typeof createTestDb>[0]) {
  const db = createTestDb(opts);
  await migrate(db);
  return db;
}
const setCoins = (db: ReturnType<typeof createTestDb>, n: number) =>
  db.raw.prepare('UPDATE app SET coins = ?').run(n);
const setActive = (db: ReturnType<typeof createTestDb>, n: number) =>
  db.raw.prepare('UPDATE collection SET active_capsules = ?').run(n);

test('a fresh database starts empty with defaults and a schema version', async () => {
  const db = await fresh();
  const s = await repo.loadState(db);
  expect(s.coins).toBe(0);
  expect(s.soundEnabled).toBe(true);
  expect(s.quickActions).toEqual([]);
  expect(s.tasks).toEqual([]);
  expect(s.collection).toEqual({
    activeCapsules: 0,
    containerCapacity: 45,
    lifetimeCapsules: 0,
    completedContainers: 0,
  });
  expect(db.raw.prepare('SELECT schema_version v FROM app').get()).toEqual({ v: 1 });
});

test('migrate is safe to run twice and keeps data', async () => {
  const db = await fresh();
  const id = (await repo.addQuickAction(db, 'Run'))!;
  await repo.tapQuickAction(db, id);
  await migrate(db);
  const s = await repo.loadState(db);
  expect(s.coins).toBe(1);
  expect(s.quickActions).toHaveLength(1);
});

describe('quick actions', () => {
  test('tap adds one to the count and one coin together', async () => {
    const db = await fresh();
    const id = (await repo.addQuickAction(db, 'Cold Call'))!;
    expect(await repo.tapQuickAction(db, id)).toBe(true);
    const s = await repo.loadState(db);
    expect(s.coins).toBe(1);
    expect(s.quickActions[0]).toMatchObject({ id, name: 'Cold Call', count: 1 });
  });

  test('every one of 50 rapid taps is counted', async () => {
    const db = await fresh();
    const id = (await repo.addQuickAction(db, 'Run'))!;
    for (let i = 0; i < 50; i++) await repo.tapQuickAction(db, id);
    const s = await repo.loadState(db);
    expect(s.coins).toBe(50);
    expect(s.quickActions[0].count).toBe(50);
  });

  test('a tap on a missing action awards nothing', async () => {
    const db = await fresh();
    expect(await repo.tapQuickAction(db, 999)).toBe(false);
    expect((await repo.loadState(db)).coins).toBe(0);
  });

  test('at most five actions; blank names rejected; names trimmed', async () => {
    const db = await fresh();
    expect(await repo.addQuickAction(db, '   ')).toBeNull();
    for (let i = 0; i < MAX_QUICK_ACTIONS; i++) {
      expect(await repo.addQuickAction(db, `  A${i} `)).not.toBeNull();
    }
    expect(await repo.addQuickAction(db, 'Sixth')).toBeNull();
    const s = await repo.loadState(db);
    expect(s.quickActions).toHaveLength(5);
    expect(s.quickActions[0].name).toBe('A0');
  });

  test('rename works, blank rename ignored; delete keeps earned coins', async () => {
    const db = await fresh();
    const id = (await repo.addQuickAction(db, 'Old'))!;
    await repo.tapQuickAction(db, id);
    await repo.renameQuickAction(db, id, ' New ');
    await repo.renameQuickAction(db, id, '  ');
    expect((await repo.loadState(db)).quickActions[0].name).toBe('New');
    await repo.deleteQuickAction(db, id);
    const s = await repo.loadState(db);
    expect(s.quickActions).toHaveLength(0);
    expect(s.coins).toBe(1);
  });
});

describe('one-time tasks', () => {
  test('completing a task awards one coin and removes it from the active list', async () => {
    const db = await fresh();
    const id = (await repo.addTask(db, 'Apply for a job'))!;
    expect(await repo.completeTask(db, id)).toBe(true);
    const s = await repo.loadState(db);
    expect(s.coins).toBe(1);
    expect(s.tasks).toHaveLength(0);
    expect(db.raw.prepare('SELECT completed c, reward_claimed r FROM tasks').get()).toEqual({ c: 1, r: 1 });
  });

  test('completing the same task twice awards only one coin', async () => {
    const db = await fresh();
    const id = (await repo.addTask(db, 'T'))!;
    await repo.completeTask(db, id);
    expect(await repo.completeTask(db, id)).toBe(false);
    expect((await repo.loadState(db)).coins).toBe(1);
  });

  test('at most five active tasks; completing one frees a slot; blank rejected', async () => {
    const db = await fresh();
    expect(await repo.addTask(db, '')).toBeNull();
    const ids: number[] = [];
    for (let i = 0; i < MAX_TASKS; i++) ids.push((await repo.addTask(db, `T${i}`))!);
    expect(await repo.addTask(db, 'Sixth')).toBeNull();
    await repo.completeTask(db, ids[0]);
    expect(await repo.addTask(db, 'Sixth')).not.toBeNull();
  });

  test('deleting an incomplete task awards nothing and does not touch coins', async () => {
    const db = await fresh();
    setCoins(db, 3);
    const id = (await repo.addTask(db, 'T'))!;
    await repo.deleteTask(db, id);
    const s = await repo.loadState(db);
    expect(s.tasks).toHaveLength(0);
    expect(s.coins).toBe(3);
  });

  test('a completed task cannot be deleted back into a second reward', async () => {
    const db = await fresh();
    const id = (await repo.addTask(db, 'T'))!;
    await repo.completeTask(db, id);
    await repo.deleteTask(db, id);
    expect(await repo.completeTask(db, id)).toBe(false);
    expect((await repo.loadState(db)).coins).toBe(1);
  });
});

describe('dispensing', () => {
  test('spends one coin and adds one active capsule together', async () => {
    const db = await fresh();
    setCoins(db, 2);
    expect(await repo.dispenseCapsule(db)).toBe(true);
    const s = await repo.loadState(db);
    expect(s.coins).toBe(1);
    expect(s.collection.activeCapsules).toBe(1);
  });

  test('is refused with no coins and changes nothing', async () => {
    const db = await fresh();
    expect(await repo.dispenseCapsule(db)).toBe(false);
    const s = await repo.loadState(db);
    expect(s.coins).toBe(0);
    expect(s.collection.activeCapsules).toBe(0);
  });

  test('is refused when the chamber is full and keeps the coins', async () => {
    const db = await fresh();
    setCoins(db, 4);
    setActive(db, 45);
    expect(await repo.dispenseCapsule(db)).toBe(false);
    const s = await repo.loadState(db);
    expect(s.coins).toBe(4);
    expect(s.collection.activeCapsules).toBe(45);
  });

  test('a failure midway rolls everything back', async () => {
    const db = await fresh({ failOn: /UPDATE collection/ });
    setCoins(db, 2);
    await expect(repo.dispenseCapsule(db)).rejects.toThrow('injected failure');
    const s = await repo.loadState(db);
    expect(s.coins).toBe(2);
    expect(s.collection.activeCapsules).toBe(0);
  });

  test('can fill the chamber to exactly capacity and no further', async () => {
    const db = await fresh();
    setCoins(db, 50);
    let ok = 0;
    for (let i = 0; i < 50; i++) if (await repo.dispenseCapsule(db)) ok++;
    const s = await repo.loadState(db);
    expect(ok).toBe(45);
    expect(s.collection.activeCapsules).toBe(45);
    expect(s.coins).toBe(5);
  });
});

describe('starting a new collection', () => {
  test('moves the active count to lifetime, counts a container, keeps coins', async () => {
    const db = await fresh();
    setCoins(db, 7);
    setActive(db, 45);
    expect(await repo.startNewCollection(db)).toBe(true);
    const s = await repo.loadState(db);
    expect(s.collection).toEqual({
      activeCapsules: 0,
      containerCapacity: 45,
      lifetimeCapsules: 45,
      completedContainers: 1,
    });
    expect(s.coins).toBe(7);
  });

  test('is refused while the chamber is not full', async () => {
    const db = await fresh();
    setActive(db, 44);
    expect(await repo.startNewCollection(db)).toBe(false);
    expect((await repo.loadState(db)).collection.activeCapsules).toBe(44);
  });

  test('an interrupted reset is all-or-nothing', async () => {
    const db = await fresh({ failOn: /completed_containers/ });
    setActive(db, 45);
    await expect(repo.startNewCollection(db)).rejects.toThrow('injected failure');
    const s = await repo.loadState(db);
    expect(s.collection).toMatchObject({ activeCapsules: 45, lifetimeCapsules: 0, completedContainers: 0 });
  });

  test('totals accumulate across several collections', async () => {
    const db = await fresh();
    for (let i = 0; i < 3; i++) {
      setActive(db, 45);
      await repo.startNewCollection(db);
    }
    const s = await repo.loadState(db);
    expect(s.collection.lifetimeCapsules).toBe(135);
    expect(s.collection.completedContainers).toBe(3);
  });
});

test('sound setting persists', async () => {
  const db = await fresh();
  await repo.setSoundEnabled(db, false);
  expect((await repo.loadState(db)).soundEnabled).toBe(false);
  await repo.setSoundEnabled(db, true);
  expect((await repo.loadState(db)).soundEnabled).toBe(true);
});
