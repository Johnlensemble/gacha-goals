import { create } from 'zustand';
import * as repo from '../db/repository';
import { CollectionState, Db, MAX_QUICK_ACTIONS, MAX_TASKS, QuickAction, Task } from '../db/types';

/**
 * UI mirror of the database. Actions update the UI immediately and persist through one
 * serialized queue, so rapid taps are never dropped or reordered. The database stays the
 * source of truth: if a write fails, the UI is reloaded from it.
 */
type State = {
  ready: boolean;
  coins: number;
  soundEnabled: boolean;
  quickActions: QuickAction[];
  tasks: Task[];
  collection: CollectionState;

  init(db: Db): Promise<void>;
  addQuickAction(name: string): Promise<number | null>;
  renameQuickAction(id: number, name: string): void;
  deleteQuickAction(id: number): void;
  tapQuickAction(id: number): boolean;
  addTask(title: string): Promise<number | null>;
  completeTask(id: number): boolean;
  deleteTask(id: number): void;
  dispense(): boolean;
  startNewCollection(): boolean;
  setSoundEnabled(on: boolean): void;
};

let database: Db | null = null;
let queue: Promise<unknown> = Promise.resolve();

const clean = (s: string) => s.trim();

async function reload(set: (p: Partial<State>) => void): Promise<void> {
  if (!database) return;
  try {
    const saved = await repo.loadState(database);
    set({ ...saved, ready: true });
  } catch {
    // keep what the UI has; nothing else we can do
  }
}

/** Resolves once every queued write has finished. */
export function flush(): Promise<unknown> {
  return queue;
}

export const useAppStore = create<State>()((set, get) => {
  function enqueue<T>(job: (db: Db) => Promise<T>): Promise<T | undefined> {
    const db = database;
    if (!db) return Promise.resolve(undefined);
    const run = queue.then(() => job(db));
    queue = run.catch(() => reload(set));
    return run.catch(() => undefined);
  }

  return {
    ready: false,
    coins: 0,
    soundEnabled: true,
    quickActions: [],
    tasks: [],
    collection: { activeCapsules: 0, containerCapacity: 45, lifetimeCapsules: 0, completedContainers: 0 },

    async init(db) {
      database = db;
      queue = Promise.resolve();
      const saved = await repo.loadState(db);
      set({ ...saved, ready: true });
    },

    async addQuickAction(name) {
      const n = clean(name);
      if (!n || get().quickActions.length >= MAX_QUICK_ACTIONS) return null;
      const id = await enqueue((db) => repo.addQuickAction(db, n));
      if (id === undefined || id === null) return null;
      set((s) => ({ quickActions: [...s.quickActions, { id, name: n, count: 0 }] }));
      return id;
    },

    renameQuickAction(id, name) {
      const n = clean(name);
      if (!n) return;
      set((s) => ({ quickActions: s.quickActions.map((q) => (q.id === id ? { ...q, name: n } : q)) }));
      void enqueue((db) => repo.renameQuickAction(db, id, n));
    },

    deleteQuickAction(id) {
      set((s) => ({ quickActions: s.quickActions.filter((q) => q.id !== id) }));
      void enqueue((db) => repo.deleteQuickAction(db, id));
    },

    tapQuickAction(id) {
      if (!get().quickActions.some((q) => q.id === id)) return false;
      set((s) => ({
        coins: s.coins + 1,
        quickActions: s.quickActions.map((q) => (q.id === id ? { ...q, count: q.count + 1 } : q)),
      }));
      void enqueue((db) => repo.tapQuickAction(db, id));
      return true;
    },

    async addTask(title) {
      const t = clean(title);
      if (!t || get().tasks.length >= MAX_TASKS) return null;
      const id = await enqueue((db) => repo.addTask(db, t));
      if (id === undefined || id === null) return null;
      set((s) => ({ tasks: [...s.tasks, { id, title: t }] }));
      return id;
    },

    completeTask(id) {
      if (!get().tasks.some((t) => t.id === id)) return false;
      set((s) => ({ coins: s.coins + 1, tasks: s.tasks.filter((t) => t.id !== id) }));
      void enqueue((db) => repo.completeTask(db, id));
      return true;
    },

    deleteTask(id) {
      set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
      void enqueue((db) => repo.deleteTask(db, id));
    },

    dispense() {
      const { coins, collection } = get();
      if (coins < 1 || collection.activeCapsules >= collection.containerCapacity) return false;
      set((s) => ({
        coins: s.coins - 1,
        collection: { ...s.collection, activeCapsules: s.collection.activeCapsules + 1 },
      }));
      void enqueue((db) => repo.dispenseCapsule(db));
      return true;
    },

    startNewCollection() {
      const { collection } = get();
      if (collection.activeCapsules < collection.containerCapacity) return false;
      set((s) => ({
        collection: {
          ...s.collection,
          lifetimeCapsules: s.collection.lifetimeCapsules + s.collection.activeCapsules,
          completedContainers: s.collection.completedContainers + 1,
          activeCapsules: 0,
        },
      }));
      void enqueue((db) => repo.startNewCollection(db));
      return true;
    },

    setSoundEnabled(on) {
      set({ soundEnabled: on });
      void enqueue((db) => repo.setSoundEnabled(db, on));
    },
  };
});
