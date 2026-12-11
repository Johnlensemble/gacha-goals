import { useGameStore, mergePersisted } from '../src/store/useGameStore';
import { goalProgress } from '../src/store/selectors';

const s = () => useGameStore.getState();

beforeEach(() => s().resetAll());

describe('task rewards', () => {
  test('toggleTask first completion grants one coin', () => {
    const t = s().addTask(null, 'Write report')!;
    s().toggleTask(t);
    const task = s().tasks.find((x) => x.id === t)!;
    expect(s().coins).toBe(1);
    expect(task.done && task.rewarded).toBe(true);
  });

  test('uncheck then recheck does not grant a second coin', () => {
    const t = s().addTask(null, 'Write report')!;
    s().toggleTask(t);
    s().toggleTask(t);
    s().toggleTask(t);
    expect(s().coins).toBe(1);
    expect(s().tasks[0].done).toBe(true);
  });
});

describe('quick actions', () => {
  test('tapQuickAction adds one coin and increments count', () => {
    const id = s().addQuickAction('Test')!;
    s().tapQuickAction(id);
    s().tapQuickAction(id);
    expect(s().coins).toBe(2);
    expect(s().quickActions[0].count).toBe(2);
  });

  test('rename and delete quick action', () => {
    const id = s().addQuickAction('Test')!;
    s().renameQuickAction(id, '  Walk  ');
    expect(s().quickActions[0].title).toBe('Walk');
    s().deleteQuickAction(id);
    expect(s().quickActions).toHaveLength(0);
  });
});

describe('rollCapsule', () => {
  test('spends one coin and returns an id in 0..44 at the extremes', () => {
    useGameStore.setState({ coins: 2 });
    expect(s().rollCapsule(() => 0)).toBe(0);
    expect(s().rollCapsule(() => 0.999999)).toBe(44);
    expect(s().coins).toBe(0);
  });

  test('same capsule rolled twice is collected once', () => {
    useGameStore.setState({ coins: 2 });
    s().rollCapsule(() => 0.5);
    s().rollCapsule(() => 0.5);
    expect(s().collection).toHaveLength(1);
  });

  test('with zero coins returns null and leaves coins at 0', () => {
    expect(s().rollCapsule(() => 0.5)).toBeNull();
    expect(s().coins).toBe(0);
    expect(s().collection).toHaveLength(0);
  });

  test('when collection is full still spends a coin; collection stays 45', () => {
    useGameStore.setState({
      coins: 1,
      collection: Array.from({ length: 45 }, (_, i) => i),
    });
    const id = s().rollCapsule(() => 0.3);
    expect(id).not.toBeNull();
    expect(s().coins).toBe(0);
    expect(s().collection).toHaveLength(45);
  });
});

describe('titles', () => {
  test('blank titles are rejected and valid ones trimmed', () => {
    expect(s().addGoal('   ')).toBeNull();
    expect(s().addTask(null, '')).toBeNull();
    expect(s().addQuickAction(' \n ')).toBeNull();
    expect(s().goals).toHaveLength(0);
    expect(s().tasks).toHaveLength(0);
    expect(s().quickActions).toHaveLength(0);
    const g = s().addGoal('  Learn guitar ')!;
    expect(s().goals.find((x) => x.id === g)!.title).toBe('Learn guitar');
  });
});

describe('goals', () => {
  test('deleteGoal removes its tasks but keeps coins and collection', () => {
    const g = s().addGoal('G')!;
    const t = s().addTask(g, 'T')!;
    s().toggleTask(t);
    useGameStore.setState({ collection: [3] });
    s().deleteGoal(g);
    expect(s().goals).toHaveLength(0);
    expect(s().tasks).toHaveLength(0);
    expect(s().coins).toBe(1);
    expect(s().collection).toEqual([3]);
  });

  test('goalProgress counts done over total for that goal only', () => {
    const g1 = s().addGoal('A')!;
    const g2 = s().addGoal('B')!;
    const a1 = s().addTask(g1, 'a1')!;
    s().addTask(g1, 'a2');
    s().addTask(g2, 'b1');
    s().toggleTask(a1);
    expect(goalProgress(s(), g1)).toEqual({ done: 1, total: 2 });
    expect(goalProgress(s(), g2)).toEqual({ done: 0, total: 1 });
  });

  test('addTask to an unknown goal is rejected', () => {
    expect(s().addTask('nope', 'x')).toBeNull();
  });
});

describe('persistence', () => {
  test('persisted state missing fields is merged with defaults', () => {
    const merged = mergePersisted({ coins: 3 }, s());
    expect(merged.coins).toBe(3);
    expect(merged.tasks).toEqual([]);
    expect(merged.collection).toEqual([]);
    expect(typeof merged.rollCapsule).toBe('function');
  });
});
