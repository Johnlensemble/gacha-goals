import { AppState, Db, MAX_QUICK_ACTIONS, MAX_TASKS, QuickAction, Task } from './types';

const clean = (s: string) => s.trim();

export async function loadState(db: Db): Promise<AppState> {
  const app = await db.getFirstAsync<{ coins: number; sound_enabled: number }>(
    'SELECT coins, sound_enabled FROM app WHERE id = 1',
  );
  const col = await db.getFirstAsync<{
    active_capsules: number;
    container_capacity: number;
    lifetime_capsules: number;
    completed_containers: number;
  }>('SELECT * FROM collection WHERE id = 1');
  const quickActions = await db.getAllAsync<QuickAction>(
    'SELECT id, name, count FROM quick_actions ORDER BY id',
  );
  const tasks = await db.getAllAsync<Task>(
    'SELECT id, title FROM tasks WHERE completed = 0 ORDER BY id',
  );
  if (!app || !col) throw new Error('database is not initialised');
  return {
    coins: app.coins,
    soundEnabled: app.sound_enabled === 1,
    quickActions,
    tasks,
    collection: {
      activeCapsules: col.active_capsules,
      containerCapacity: col.container_capacity,
      lifetimeCapsules: col.lifetime_capsules,
      completedContainers: col.completed_containers,
    },
  };
}

// ---- Quick Actions -------------------------------------------------------

export async function addQuickAction(db: Db, name: string): Promise<number | null> {
  const n = clean(name);
  if (!n) return null;
  let id: number | null = null;
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM quick_actions');
    if ((row?.c ?? 0) >= MAX_QUICK_ACTIONS) return;
    const r = await db.runAsync('INSERT INTO quick_actions (name) VALUES (?)', n);
    id = r.lastInsertRowId;
  });
  return id;
}

export async function renameQuickAction(db: Db, id: number, name: string): Promise<void> {
  const n = clean(name);
  if (!n) return;
  await db.runAsync('UPDATE quick_actions SET name = ? WHERE id = ?', n, id);
}

export async function deleteQuickAction(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM quick_actions WHERE id = ?', id);
}

/** One tap: lifetime count +1 and coin +1, together. */
export async function tapQuickAction(db: Db, id: number): Promise<boolean> {
  let ok = false;
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync('UPDATE quick_actions SET count = count + 1 WHERE id = ?', id);
    if (r.changes === 0) return;
    await db.runAsync('UPDATE app SET coins = coins + 1 WHERE id = 1');
    ok = true;
  });
  return ok;
}

// ---- One-time tasks ------------------------------------------------------

export async function addTask(db: Db, title: string): Promise<number | null> {
  const t = clean(title);
  if (!t) return null;
  let id: number | null = null;
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ c: number }>(
      'SELECT COUNT(*) AS c FROM tasks WHERE completed = 0',
    );
    if ((row?.c ?? 0) >= MAX_TASKS) return;
    const r = await db.runAsync('INSERT INTO tasks (title) VALUES (?)', t);
    id = r.lastInsertRowId;
  });
  return id;
}

export async function deleteTask(db: Db, id: number): Promise<void> {
  // Only incomplete tasks can be deleted; completed rows stay as the record that the reward was claimed.
  await db.runAsync('DELETE FROM tasks WHERE id = ? AND completed = 0', id);
}

/** Completion and reward together; a task can only ever pay out once. */
export async function completeTask(db: Db, id: number): Promise<boolean> {
  let ok = false;
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      'UPDATE tasks SET completed = 1, reward_claimed = 1 WHERE id = ? AND completed = 0 AND reward_claimed = 0',
      id,
    );
    if (r.changes === 0) return;
    await db.runAsync('UPDATE app SET coins = coins + 1 WHERE id = 1');
    ok = true;
  });
  return ok;
}

// ---- Collection ----------------------------------------------------------

/** Coin -1 and active capsules +1, together. False (and no change) if no coin or the chamber is full. */
export async function dispenseCapsule(db: Db): Promise<boolean> {
  let ok = false;
  await db.withTransactionAsync(async () => {
    const app = await db.getFirstAsync<{ coins: number }>('SELECT coins FROM app WHERE id = 1');
    const col = await db.getFirstAsync<{ active_capsules: number; container_capacity: number }>(
      'SELECT active_capsules, container_capacity FROM collection WHERE id = 1',
    );
    if (!app || !col || app.coins < 1 || col.active_capsules >= col.container_capacity) return;
    await db.runAsync('UPDATE app SET coins = coins - 1 WHERE id = 1');
    await db.runAsync('UPDATE collection SET active_capsules = active_capsules + 1 WHERE id = 1');
    ok = true;
  });
  return ok;
}

/** Only when full: lifetime += active, containers += 1, active = 0 (one transaction). Coins untouched. */
export async function startNewCollection(db: Db): Promise<boolean> {
  let ok = false;
  await db.withTransactionAsync(async () => {
    const col = await db.getFirstAsync<{ active_capsules: number; container_capacity: number }>(
      'SELECT active_capsules, container_capacity FROM collection WHERE id = 1',
    );
    if (!col || col.active_capsules < col.container_capacity) return;
    await db.runAsync(
      `UPDATE collection SET
         lifetime_capsules = lifetime_capsules + active_capsules,
         completed_containers = completed_containers + 1,
         active_capsules = 0
       WHERE id = 1`,
    );
    ok = true;
  });
  return ok;
}

// ---- Settings ------------------------------------------------------------

export async function setSoundEnabled(db: Db, enabled: boolean): Promise<void> {
  await db.runAsync('UPDATE app SET sound_enabled = ? WHERE id = 1', enabled ? 1 : 0);
}
