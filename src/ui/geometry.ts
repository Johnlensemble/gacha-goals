/** All machine measurements derive from the drawing width W so the art scales to any phone. */
export const CHAMBER_UNITS = 100; // physics chamber radius
export const CAPSULE_UNITS = 8.5; // physics capsule radius

export function machineGeometry(W: number) {
  const R = W * 0.38;
  const bodyTop = W * 0.17;
  const bodyH = W * 0.31;
  const bodyBottom = bodyTop + bodyH;
  const globeCy = bodyBottom + W * 0.02 + R;
  const H = globeCy + R + W * 0.12;
  const k = R / CHAMBER_UNITS;
  return {
    W,
    H,
    cx: W / 2,
    R,
    k,
    globeCy,
    capsulePx: CAPSULE_UNITS * k,
    bodyTop,
    bodyH,
    bodyBottom,
    slot: { x: W * 0.17, y: W * 0.255, w: W * 0.13, h: W * 0.17 },
    handle: { cx: W * 0.78, cy: W * 0.345, r: W * 0.085 },
    window: { x: W * 0.4, y: W * 0.24, w: W * 0.2, h: W * 0.2 },
    chute: { x: W * 0.455, w: W * 0.09, top: bodyBottom - 4, bottom: globeCy - R + 8 },
    /** where a dispensed capsule appears and where it lands (top centre of the chamber) */
    portY: W * 0.34,
    landY: globeCy - R + CAPSULE_UNITS * k * 1.3,
  };
}

export type Geometry = ReturnType<typeof machineGeometry>;
