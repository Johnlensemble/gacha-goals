import { Platform } from 'react-native';

export const theme = {
  bg: '#efe3cd',
  card: '#f6edda',
  cream: '#f1e6cf',
  creamShade: '#dccdae',
  wood: '#8a5a3a',
  woodDark: '#6b4128',
  brass: '#b8893c',
  brassDark: '#8f6a2b',
  brassLight: '#d9b566',
  ink: '#5a3b24',
  inkMuted: '#8a6a4c',
  line: '#cdb98f',
  danger: '#a3392b',
  heading: Platform.select({ ios: 'Georgia', default: 'serif' }) as string,
} as const;
