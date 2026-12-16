import { Platform } from 'react-native';

export const theme = {
  bg: '#ecdcc4',
  card: '#f3e8d0',
  cardBorder: '#b07d3a',
  brass: '#b07d3a',
  brassDark: '#8f6128',
  wood: '#7d4e31',
  woodDark: '#5a3822',
  text: '#6b4528',
  textMuted: '#8a6a4c',
  glass: '#dfdfd3',
  glassShine: '#efeee6',
  heading: Platform.select({ ios: 'Georgia', default: 'serif' }) as string,
  accentBlue: '#1a73e8',
} as const;
