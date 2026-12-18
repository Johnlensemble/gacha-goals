export const MAX_QUICK_ACTIONS = 5;
export const MAX_TASKS = 5;
export const CAPSULE_CAPACITY = 45;
export const SCHEMA_VERSION = 1;

type Param = string | number | null;

/** The subset of expo-sqlite's async API this app uses (so tests can run real SQL on better-sqlite3). */
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: Param[]): Promise<{ changes: number; lastInsertRowId: number }>;
  getFirstAsync<T>(sql: string, ...params: Param[]): Promise<T | null>;
  getAllAsync<T>(sql: string, ...params: Param[]): Promise<T[]>;
  /** Runs task in a transaction: commit on success, roll back if it throws. */
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export type QuickAction = { id: number; name: string; count: number };
export type Task = { id: number; title: string };

export interface CollectionState {
  activeCapsules: number;
  containerCapacity: number;
  lifetimeCapsules: number;
  completedContainers: number;
}

export interface AppState {
  coins: number;
  soundEnabled: boolean;
  quickActions: QuickAction[];
  /** Active (incomplete) tasks only. */
  tasks: Task[];
  collection: CollectionState;
}
