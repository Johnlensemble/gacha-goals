import type { GameState } from './useGameStore';

export function goalProgress(
  state: Pick<GameState, 'tasks'>,
  goalId: string,
): { done: number; total: number } {
  const mine = state.tasks.filter((t) => t.goalId === goalId);
  return { done: mine.filter((t) => t.done).length, total: mine.length };
}
