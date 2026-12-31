import { Skia } from '@shopify/react-native-skia';
import type { Capsule } from '../physics/chamber';
import { TINTS } from './capsules';

/**
 * Builds a handful of shared paths for every capsule (instead of a component per capsule):
 * a top-half and bottom-half fill per colour, one seam path and one highlight path.
 */
export function buildCapsulePaths(capsules: Capsule[], cx: number, cy: number, k: number, scale = 1) {
  const tops = TINTS.map(() => Skia.Path.Make());
  const bottoms = TINTS.map(() => Skia.Path.Make());
  const seams = Skia.Path.Make();
  const lights = Skia.Path.Make();
  for (const c of capsules) {
    const x = cx + c.x * k;
    const y = cy + c.y * k;
    const r = c.r * k * scale;
    if (r <= 0.2) continue;
    const deg = (c.rotation * 180) / Math.PI;
    const oval = { x: x - r, y: y - r, width: r * 2, height: r * 2 };
    tops[c.tint].addArc(oval, deg + 180, 180);
    bottoms[c.tint].addArc(oval, deg, 180);
    const ex = Math.cos(c.rotation) * r;
    const ey = Math.sin(c.rotation) * r;
    seams.moveTo(x - ex, y - ey);
    seams.lineTo(x + ex, y + ey);
    lights.addCircle(x - r * 0.38, y - r * 0.42, r * 0.2);
  }
  return { tops, bottoms, seams, lights };
}
