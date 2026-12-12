import { breakDownGoal } from '../src/ai/breakDownGoal';
import { useGameStore } from '../src/store/useGameStore';

const s = () => useGameStore.getState();
beforeEach(() => s().resetAll());

test('breakDownGoal returns 3 to 7 non-blank titles', async () => {
  const titles = await breakDownGoal({ id: 'g', title: 'Learn guitar' });
  expect(titles.length).toBeGreaterThanOrEqual(3);
  expect(titles.length).toBeLessThanOrEqual(7);
  titles.forEach((t) => expect(t.trim().length).toBeGreaterThan(0));
});

test('applyBreakdown adds those tasks under the goal, not done', async () => {
  const g = s().addGoal('Learn guitar')!;
  const expected = await breakDownGoal({ id: g, title: 'Learn guitar' });
  const added = await s().applyBreakdown(g);
  const mine = s().tasks.filter((t) => t.goalId === g);
  expect(added).toBe(expected.length);
  expect(mine.map((t) => t.title)).toEqual(expected);
  expect(mine.every((t) => !t.done)).toBe(true);
});

test('applyBreakdown on unknown goal id adds nothing and returns 0', async () => {
  expect(await s().applyBreakdown('missing')).toBe(0);
  expect(s().tasks).toHaveLength(0);
});

test('applyBreakdown does not grant coins', async () => {
  const g = s().addGoal('G')!;
  await s().applyBreakdown(g);
  expect(s().coins).toBe(0);
});
