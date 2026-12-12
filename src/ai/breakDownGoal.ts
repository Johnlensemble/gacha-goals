import type { Goal } from '../store/types';

/**
 * The single seam for AI goal breakdown. Replace the body with a real model
 * call later; callers only depend on this signature.
 */
export async function breakDownGoal(_goal: Goal): Promise<string[]> {
  await Promise.resolve();
  return [
    'Define the first step',
    'Do the first step',
    'Review your progress',
    'Finish the goal',
  ];
}
