import { CAPSULE_CAPACITY, Db, SCHEMA_VERSION } from './types';

/** Creates the schema if needed. Basic versioning only: one row records the version. */
export async function migrate(db: Db): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
      sound_enabled INTEGER NOT NULL DEFAULT 1,
      schema_version INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS quick_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      reward_claimed INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS collection (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      active_capsules INTEGER NOT NULL DEFAULT 0 CHECK (active_capsules >= 0),
      container_capacity INTEGER NOT NULL,
      lifetime_capsules INTEGER NOT NULL DEFAULT 0,
      completed_containers INTEGER NOT NULL DEFAULT 0
    );
  `);
  await db.runAsync(
    'INSERT OR IGNORE INTO app (id, coins, sound_enabled, schema_version) VALUES (1, 0, 1, ?)',
    SCHEMA_VERSION,
  );
  await db.runAsync(
    'INSERT OR IGNORE INTO collection (id, active_capsules, container_capacity) VALUES (1, 0, ?)',
    CAPSULE_CAPACITY,
  );
}
