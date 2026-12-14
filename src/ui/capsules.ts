export type CapsuleStyle = { color: string; accent: string };

const PALETTE: CapsuleStyle[] = [
  { color: '#7c9a6e', accent: '#5f7d52' }, // green
  { color: '#d9a03c', accent: '#b27f25' }, // orange
  { color: '#d4849b', accent: '#b0647b' }, // pink
  { color: '#a98bd0', accent: '#8567b3' }, // purple
  { color: '#7fa6c8', accent: '#5c85a8' }, // blue
];

export function capsuleStyle(id: number): CapsuleStyle {
  return PALETTE[((id % PALETTE.length) + PALETTE.length) % PALETTE.length];
}
