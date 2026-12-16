import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeScreen } from '../src/ui/HomeScreen';
import { useGameStore } from '../src/store/useGameStore';

const s = () => useGameStore.getState();
beforeEach(() => s().resetAll());
afterEach(() => jest.restoreAllMocks());

const type = async (id: string, text: string) =>
  fireEvent.changeText(screen.getByTestId(id), text);

test('tapping a quick action increments its count and coins', async () => {
  const id = s().addQuickAction('Test')!;
  await render(<HomeScreen animate={false} />);
  await fireEvent.press(screen.getByTestId(`quick-${id}`));
  expect(screen.getByText('1 so far')).toBeTruthy();
  expect(s().coins).toBe(1);
});

test('add action tile creates a quick action', async () => {
  await render(<HomeScreen animate={false} />);
  await fireEvent.press(screen.getByText('Add action'));
  await type('action-input', 'Stretch');
  await fireEvent.press(screen.getByTestId('action-save'));
  expect(s().quickActions.map((q) => q.title)).toEqual(['Stretch']);
  expect(screen.getByText('0 so far')).toBeTruthy();
});

test('adding a goal then a task and checking it grants a coin and shows 1/1', async () => {
  await render(<HomeScreen animate={false} />);
  await type('goal-input', 'Learn guitar');
  await fireEvent.press(screen.getByTestId('goal-add'));
  const goalId = s().goals[0].id;
  await type(`task-input-${goalId}`, 'Buy strings');
  await fireEvent.press(screen.getByTestId(`task-add-${goalId}`));
  expect(screen.getByText('0/1')).toBeTruthy();
  await fireEvent.press(screen.getByTestId(`task-${s().tasks[0].id}`));
  expect(s().coins).toBe(1);
  expect(screen.getByText('1/1')).toBeTruthy();
  expect(screen.getByText('+1 coin')).toBeTruthy();
});

test('Break it down adds tasks to that goal', async () => {
  const g = s().addGoal('Learn guitar')!;
  await render(<HomeScreen animate={false} />);
  await fireEvent.press(screen.getByTestId(`breakdown-${g}`));
  expect(await screen.findByText('Define the first step')).toBeTruthy();
  expect(s().tasks.filter((t) => t.goalId === g).length).toBeGreaterThanOrEqual(3);
});

test('one-time task can be added and completed for a coin', async () => {
  await render(<HomeScreen animate={false} />);
  await type('onetime-input', 'Call dentist');
  await fireEvent.press(screen.getByTestId('onetime-add'));
  expect(s().tasks[0].goalId).toBeNull();
  await fireEvent.press(screen.getByTestId(`task-${s().tasks[0].id}`));
  expect(s().coins).toBe(1);
});

test('blank input in any add field adds nothing', async () => {
  const g = s().addGoal('G')!;
  await render(<HomeScreen animate={false} />);
  await type('goal-input', '   ');
  await fireEvent.press(screen.getByTestId('goal-add'));
  await type(`task-input-${g}`, '  ');
  await fireEvent.press(screen.getByTestId(`task-add-${g}`));
  await type('onetime-input', '');
  await fireEvent.press(screen.getByTestId('onetime-add'));
  await fireEvent.press(screen.getByText('Add action'));
  await type('action-input', '   ');
  await fireEvent.press(screen.getByTestId('action-save'));
  expect(s().goals).toHaveLength(1);
  expect(s().tasks).toHaveLength(0);
  expect(s().quickActions).toHaveLength(0);
});

test('Reset all data clears coins after confirming', async () => {
  useGameStore.setState({ coins: 5, collection: [1, 2] });
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.find((b) => b.style === 'destructive')?.onPress?.();
  });
  await render(<HomeScreen animate={false} />);
  await fireEvent.press(screen.getByTestId('settings-button'));
  await fireEvent.press(screen.getByText('Reset all data'));
  expect(s().coins).toBe(0);
  expect(s().collection).toEqual([]);
});

test('static copy matches the prototype', async () => {
  await render(<HomeScreen animate={false} />);
  expect(screen.getByText('Quick actions')).toBeTruthy();
  expect(screen.getByText('Tap to earn a coin. Hold a button to rename or delete it.')).toBeTruthy();
  expect(screen.getByText('One-time tasks')).toBeTruthy();
  expect(screen.getByPlaceholderText('Add a task')).toBeTruthy();
});
