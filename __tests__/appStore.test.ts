import { createTestDb } from './helpers/testDb';
import { migrate } from '../src/db/migrate';
import * as repo from '../src/db/repository';
import { flush, useAppStore } from '../src/state/useAppStore';

const s = () => useAppStore.getState();

async function boot(opts?: Parameters<typeof createTestDb>[0]) {
  const db = createTestDb(opts);
  await migrate(db);
  await s().init(db);
  return db;
}

test('init loads the saved state', async () => {
  const db = createTestDb();
  await migrate(db);
  const id = (await repo.addQuickAction(db, 'Run'))!;
  await repo.tapQuickAction(db, id);
  await s().init(db);
  expect(s().ready).toBe(true);
  expect(s().coins).toBe(1);
  expect(s().quickActions[0]).toMatchObject({ name: 'Run', count: 1 });
});

test('30 rapid synchronous taps all count, instantly in the UI and then in the database', async () => {
  const db = await boot();
  const id = (await s().addQuickAction('Run'))!;
  for (let i = 0; i < 30; i++) s().tapQuickAction(id);
  expect(s().coins).toBe(30);
  expect(s().quickActions[0].count).toBe(30);
  await flush();
  const saved = await repo.loadState(db);
  expect(saved.coins).toBe(30);
  expect(saved.quickActions[0].count).toBe(30);
});

test('adding beyond five quick actions or five tasks is refused', async () => {
  await boot();
  for (let i = 0; i < 5; i++) {
    expect(await s().addQuickAction(`A${i}`)).not.toBeNull();
    expect(await s().addTask(`T${i}`)).not.toBeNull();
  }
  expect(await s().addQuickAction('x')).toBeNull();
  expect(await s().addTask('x')).toBeNull();
  expect(await s().addTask('   ')).toBeNull();
});

test('completing a task twice in a row awards one coin and removes it from the list', async () => {
  const db = await boot();
  const id = (await s().addTask('Apply'))!;
  expect(s().completeTask(id)).toBe(true);
  expect(s().completeTask(id)).toBe(false);
  expect(s().coins).toBe(1);
  expect(s().tasks).toHaveLength(0);
  await flush();
  expect((await repo.loadState(db)).coins).toBe(1);
});

test('deleting a task or action keeps earned coins', async () => {
  const db = await boot();
  const a = (await s().addQuickAction('Run'))!;
  const t = (await s().addTask('T'))!;
  s().tapQuickAction(a);
  s().deleteQuickAction(a);
  s().deleteTask(t);
  await flush();
  expect(s().coins).toBe(1);
  const saved = await repo.loadState(db);
  expect(saved.quickActions).toHaveLength(0);
  expect(saved.tasks).toHaveLength(0);
  expect(saved.coins).toBe(1);
});

describe('dispense', () => {
  test('refused with no coins', async () => {
    await boot();
    expect(s().dispense()).toBe(false);
    expect(s().collection.activeCapsules).toBe(0);
  });

  test('spends a coin, adds a capsule, and the database agrees', async () => {
    const db = await boot();
    const a = (await s().addQuickAction('Run'))!;
    s().tapQuickAction(a);
    s().tapQuickAction(a);
    expect(s().dispense()).toBe(true);
    expect(s().coins).toBe(1);
    expect(s().collection.activeCapsules).toBe(1);
    await flush();
    const saved = await repo.loadState(db);
    expect(saved.coins).toBe(1);
    expect(saved.collection.activeCapsules).toBe(1);
  });

  test('refused when the chamber is full, coins preserved', async () => {
    const db = await boot();
    db.raw.prepare('UPDATE collection SET active_capsules = 45').run();
    db.raw.prepare('UPDATE app SET coins = 3').run();
    await s().init(db);
    expect(s().dispense()).toBe(false);
    expect(s().coins).toBe(3);
  });
});

describe('new collection', () => {
  test('only when full; keeps coins; database agrees', async () => {
    const db = await boot();
    expect(s().startNewCollection()).toBe(false);
    db.raw.prepare('UPDATE collection SET active_capsules = 45').run();
    db.raw.prepare('UPDATE app SET coins = 2').run();
    await s().init(db);
    expect(s().startNewCollection()).toBe(true);
    expect(s().collection).toMatchObject({ activeCapsules: 0, lifetimeCapsules: 45, completedContainers: 1 });
    expect(s().coins).toBe(2);
    await flush();
    expect((await repo.loadState(db)).collection.completedContainers).toBe(1);
  });
});

test('a failed write reloads the true state from the database', async () => {
  await boot({ failOn: /SET coins = coins \+ 1/ });
  const id = (await s().addQuickAction('Run'))!;
  s().tapQuickAction(id);
  expect(s().coins).toBe(1); // optimistic
  await flush();
  expect(s().coins).toBe(0); // database rolled back, UI reloaded
  expect(s().quickActions[0].count).toBe(0);
});

test('sound setting is saved', async () => {
  const db = await boot();
  s().setSoundEnabled(false);
  expect(s().soundEnabled).toBe(false);
  await flush();
  expect((await repo.loadState(db)).soundEnabled).toBe(false);
});
