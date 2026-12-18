import * as SQLite from 'expo-sqlite';
import { migrate } from './migrate';
import type { Db } from './types';

/** Opens the on-device database, creating the schema on first launch. */
export async function openAppDb(): Promise<Db> {
  const raw = await SQLite.openDatabaseAsync('little-collector.db');
  const db: Db = {
    execAsync: (sql) => raw.execAsync(sql),
    runAsync: async (sql, ...params) => {
      const r = await raw.runAsync(sql, params);
      return { changes: r.changes, lastInsertRowId: r.lastInsertRowId };
    },
    getFirstAsync: (sql, ...params) => raw.getFirstAsync(sql, params),
    getAllAsync: (sql, ...params) => raw.getAllAsync(sql, params),
    withTransactionAsync: (task) => raw.withTransactionAsync(task),
  };
  await migrate(db);
  return db;
}
