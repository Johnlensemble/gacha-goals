export const CAPSULE_TOTAL = 45;

export type Goal = { id: string; title: string };

/** goalId === null means a one-time task. */
export type Task = {
  id: string;
  goalId: string | null;
  title: string;
  done: boolean;
  rewarded: boolean;
};

export type QuickAction = { id: string; title: string; count: number };
