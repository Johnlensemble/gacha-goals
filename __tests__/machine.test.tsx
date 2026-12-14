import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GachaMachine, ROLL_MS } from '../src/ui/GachaMachine';
import { capsuleStyle } from '../src/ui/capsules';
import { useGameStore } from '../src/store/useGameStore';

const s = () => useGameStore.getState();

beforeEach(() => {
  jest.useFakeTimers();
  s().resetAll();
});
afterEach(() => {
  jest.useRealTimers();
});

const finishRoll = async () => {
  await act(async () => {
    jest.advanceTimersByTime(ROLL_MS + 50);
  });
};

test('shows caption with collection count', async () => {
  useGameStore.setState({ collection: [1, 2, 3, 4] });
  await render(<GachaMachine animate={false} />);
  expect(screen.getByText('Turn the handle. 4 of 45 capsules.')).toBeTruthy();
  expect(screen.getByText('Hold to shake')).toBeTruthy();
});

test('handle press with zero coins does not change coins or open the reveal', async () => {
  await render(<GachaMachine animate={false} />);
  await fireEvent.press(screen.getByTestId('handle'));
  await finishRoll();
  expect(s().coins).toBe(0);
  expect(screen.queryByTestId('reveal')).toBeNull();
});

test('handle press with coins spends exactly one coin and opens the reveal', async () => {
  useGameStore.setState({ coins: 3 });
  await render(<GachaMachine animate={false} />);
  await fireEvent.press(screen.getByTestId('handle'));
  await finishRoll();
  expect(s().coins).toBe(2);
  expect(s().collection).toHaveLength(1);
  expect(screen.getByTestId('reveal')).toBeTruthy();
});

test('second handle press during the roll spends no extra coin', async () => {
  useGameStore.setState({ coins: 5 });
  await render(<GachaMachine animate={false} />);
  await fireEvent.press(screen.getByTestId('handle'));
  await fireEvent.press(screen.getByTestId('handle'));
  await fireEvent.press(screen.getByTestId('handle'));
  await finishRoll();
  expect(s().coins).toBe(4);
});

test('reveal can be closed and the handle works again', async () => {
  useGameStore.setState({ coins: 2 });
  await render(<GachaMachine animate={false} />);
  await fireEvent.press(screen.getByTestId('handle'));
  await finishRoll();
  await fireEvent.press(screen.getByText('Close'));
  expect(screen.queryByTestId('reveal')).toBeNull();
  await fireEvent.press(screen.getByTestId('handle'));
  await finishRoll();
  expect(s().coins).toBe(0);
});

test('rolling with a full collection still opens the reveal', async () => {
  useGameStore.setState({ coins: 1, collection: Array.from({ length: 45 }, (_, i) => i) });
  await render(<GachaMachine animate={false} />);
  await fireEvent.press(screen.getByTestId('handle'));
  await finishRoll();
  expect(screen.getByTestId('reveal')).toBeTruthy();
  expect(s().collection).toHaveLength(45);
});

test('capsuleStyle returns a style for every id 0..44 and cycles five colors', () => {
  const colors = new Set<string>();
  for (let id = 0; id < 45; id++) {
    const st = capsuleStyle(id);
    expect(st.color).toMatch(/^#/);
    expect(st.accent).toMatch(/^#/);
    colors.add(st.color);
  }
  expect(colors.size).toBe(5);
  expect(capsuleStyle(0).color).toBe(capsuleStyle(5).color);
});
