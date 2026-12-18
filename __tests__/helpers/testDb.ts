import BetterSqlite from 'better-sqlite3';
import type { Db } from '../../src/db/types';

type Param = string | number | null;

/** A real SQLite database exposing the same async surface as expo-sqlite. */
export function createTestDb(opts: { failOn?: RegExp } = {}): Db & { raw: BetterSqlite.Database } {
  const raw = new BetterSqlite(':memory:');
  const guard = (sql: string) => {
    if (opts.failOn && opts.failOn.test(sql)) throw new Error(`injected failure: ${sql}`);
  };
  const db: Db & { raw: BetterSqlite.Database } = {
    raw,
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, ...params: Param[]) {
      guard(sql);
      const r = raw.prepare(sql).run(...params);
      return { changes: r.changes, lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async getFirstAsync<T>(sql: string, ...params: Param[]) {
      return (raw.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async getAllAsync<T>(sql: string, ...params: Param[]) {
      return raw.prepare(sql).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db;
}
