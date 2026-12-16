import React from 'react';
import { render, screen } from '@testing-library/react-native';
import App from '../App';

beforeEach(() => jest.useFakeTimers()); // keep the machine's frame loop idle
afterEach(() => jest.useRealTimers());

test('renders App without crashing', async () => {
  await render(<App />);
  expect(screen.getByText('Quick actions')).toBeTruthy();
});
