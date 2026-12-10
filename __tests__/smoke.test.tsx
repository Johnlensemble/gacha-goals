import React from 'react';
import { render, screen } from '@testing-library/react-native';
import App from '../App';

test('renders App without crashing', async () => {
  await render(<App />);
  expect(screen.getByText('Quick actions')).toBeTruthy();
});
