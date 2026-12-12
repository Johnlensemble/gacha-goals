import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { breakDownGoal } from '../ai/breakDownGoal';
import { CAPSULE_TOTAL, Goal, QuickAction, Task } from './types';

export type GameData = {
  coins: number;
  collection: number[];
  quickActions: QuickAction[];
  goals: Goal[];
  tasks: Task[];
};

export type GameActions = {
  addGoal(title: string): string | null;
  deleteGoal(id: string): void;
  addTask(goalId: string | null, title: string): string | null;
  toggleTask(id: string): void;
  addQuickAction(title: string): string | null;
  renameQuickAction(id: string, title: string): void;
  deleteQuickAction(id: string): void;
  tapQuickAction(id: string): void;
  applyBreakdown(goalId: string): Promise<number>;
  rollCapsule(rng?: () => number): number | null;
  resetAll(): void;
};

export type GameState = GameData & GameActions;

const initialData = (): GameData => ({
  coins: 0,
  collection: [],
  quickActions: [],
  goals: [],
  tasks: [],
});

let counter = 0;
const newId = () =>
  `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const clean = (title: string) => title.trim();

export function mergePersisted(persisted: unknown, current: GameState): GameState {
  const p = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<GameData>;
  const d = initialData();
  return {
    ...current,
    coins: typeof p.coins === 'number' && p.coins >= 0 ? Math.floor(p.coins) : d.coins,
    collection: Array.isArray(p.collection) ? p.collection : d.collection,
    quickActions: Array.isArray(p.quickActions) ? p.quickActions : d.quickActions,
    goals: Array.isArray(p.goals) ? p.goals : d.goals,
    tasks: Array.isArray(p.tasks) ? p.tasks : d.tasks,
  };
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      addGoal(title) {
        const t = clean(title);
        if (!t) return null;
        const id = newId();
        set((s) => ({ goals: [...s.goals, { id, title: t }] }));
        return id;
      },

      deleteGoal(id) {
        set((s) => ({
          goals: s.goals.filter((g) => g.id !== id),
          tasks: s.tasks.filter((t) => t.goalId !== id),
        }));
      },

      addTask(goalId, title) {
        const t = clean(title);
        if (!t) return null;
        if (goalId !== null && !get().goals.some((g) => g.id === goalId)) return null;
        const id = newId();
        set((s) => ({
          tasks: [...s.tasks, { id, goalId, title: t, done: false, rewarded: false }],
        }));
        return id;
      },

      toggleTask(id) {
        set((s) => {
          const task = s.tasks.find((x) => x.id === id);
          if (!task) return s;
          const grant = !task.done && !task.rewarded;
          return {
            tasks: s.tasks.map((x) =>
              x.id === id ? { ...x, done: !x.done, rewarded: x.rewarded || grant } : x,
            ),
            coins: s.coins + (grant ? 1 : 0),
          };
        });
      },

      addQuickAction(title) {
        const t = clean(title);
        if (!t) return null;
        const id = newId();
        set((s) => ({ quickActions: [...s.quickActions, { id, title: t, count: 0 }] }));
        return id;
      },

      renameQuickAction(id, title) {
        const t = clean(title);
        if (!t) return;
        set((s) => ({
          quickActions: s.quickActions.map((q) => (q.id === id ? { ...q, title: t } : q)),
        }));
      },

      deleteQuickAction(id) {
        set((s) => ({ quickActions: s.quickActions.filter((q) => q.id !== id) }));
      },

      tapQuickAction(id) {
        set((s) => {
          if (!s.quickActions.some((q) => q.id === id)) return s;
          return {
            quickActions: s.quickActions.map((q) =>
              q.id === id ? { ...q, count: q.count + 1 } : q,
            ),
            coins: s.coins + 1,
          };
        });
      },

      async applyBreakdown(goalId) {
        const goal = get().goals.find((g) => g.id === goalId);
        if (!goal) return 0;
        const titles = await breakDownGoal(goal);
        let added = 0;
        for (const title of titles) {
          if (get().addTask(goalId, title)) added++;
        }
        return added;
      },

      rollCapsule(rng = Math.random) {
        const { coins, collection } = get();
        if (coins < 1) return null;
        const id = Math.min(CAPSULE_TOTAL - 1, Math.floor(rng() * CAPSULE_TOTAL));
        set({
          coins: coins - 1,
          collection: collection.includes(id) ? collection : [...collection, id],
        });
        return id;
      },

      resetAll() {
        set(initialData());
      },
    }),
    {
      name: 'gacha-goals',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persisted, current) => mergePersisted(persisted, current),
    },
  ),
);
