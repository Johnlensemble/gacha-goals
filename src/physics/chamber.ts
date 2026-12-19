/**
 * Lightweight 2D pseudo-physics for the capsule chamber (a circle, y points down, origin at its centre).
 * Fixed timestep, simple circle collisions, damping, and sleep once everything has settled.
 * Nothing here is ever persisted; arrangements are recreated with `populate`.
 */
export type Capsule = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  r: number;
  /** 0..4, decorative colour index */
  tint: number;
  phase: number;
  phase2: number;
  gain: number;
};

export type Chamber = {
  radius: number;
  capsuleRadius: number;
  capsules: Capsule[];
  /** leftover frame time below one fixed step */
  acc: number;
  /** seconds spent (almost) motionless; the chamber sleeps once this passes CALM_TIME */
  calm: number;
  clock: number;
  rng: () => number;
};

export const STEP = 1 / 120;
const GRAVITY = 700;
const ITERATIONS = 8;
const MAX_FRAME = 0.05;
const MAX_SPEED = 1200;
const DAMPING = 0.9988;
const WALL_RESTITUTION = 0.45;
const BODY_RESTITUTION = 0.4;
const REST_IMPACT = 25;
// Resting piles jitter at roughly 4x the per-step gravity gain (GRAVITY * STEP), so sleep must sit above that noise floor.
const REST_SPEED = 32;
const CALM_TIME = 0.5;
const SHAKE_X = 5200;
const SHAKE_Y = 4200;
const SHAKE_LIFT = 1400;
const INTENSITY_SPEED = 350;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createChamber(radius: number, capsuleRadius: number, seed = 1234): Chamber {
  return { radius, capsuleRadius, capsules: [], acc: 0, calm: 0, clock: 0, rng: mulberry32(seed) };
}

function makeCapsule(c: Chamber, x: number, y: number, vx: number, vy: number): Capsule {
  const { rng } = c;
  return {
    x,
    y,
    vx,
    vy,
    rotation: rng() * Math.PI * 2,
    r: c.capsuleRadius,
    tint: Math.floor(rng() * 5),
    phase: rng() * Math.PI * 2,
    phase2: rng() * Math.PI * 2,
    gain: 0.6 + rng() * 0.8,
  };
}

export function isAsleep(c: Chamber): boolean {
  return c.calm >= CALM_TIME;
}

/** Drops a capsule in (for example from the chute) and wakes the chamber. */
export function addCapsule(c: Chamber, x: number, y: number, vx = 0, vy = 0): Capsule {
  const cap = makeCapsule(c, x, y, vx, vy);
  c.capsules.push(cap);
  c.calm = 0;
  return cap;
}

/** Recreates a reasonable, settled pile of `count` capsules. */
export function populate(c: Chamber, count: number): void {
  c.capsules = [];
  c.acc = 0;
  c.calm = 0;
  const r = c.capsuleRadius;
  const limit = c.radius - r - 1;
  const rowGap = r * 1.8;
  const colGap = r * 2.05;
  let placed = 0;
  for (let row = 0; placed < count && row < 60; row++) {
    const y = limit - row * rowGap;
    if (y < -limit) break;
    const half = Math.sqrt(Math.max(0, limit * limit - y * y));
    const offset = row % 2 === 0 ? 0 : colGap / 2;
    for (let x = -half + offset; x <= half && placed < count; x += colGap) {
      const jitter = (c.rng() - 0.5) * r * 0.3;
      c.capsules.push(makeCapsule(c, x + jitter, y - c.rng() * r * 0.2, 0, 0));
      placed++;
    }
  }
  while (placed < count) {
    // chamber unexpectedly full: drop the rest in from above and let them fall
    c.capsules.push(makeCapsule(c, (c.rng() - 0.5) * limit, -limit * c.rng(), 0, 0));
    placed++;
  }
  // let the arrangement settle (virtual time; nothing is drawn)
  for (let t = 0; t < 6 && !isAsleep(c); t += STEP) stepOnce(c);
  if (count === 0) c.calm = CALM_TIME;
}

function collideWall(c: Chamber, b: Capsule): void {
  const d = Math.hypot(b.x, b.y);
  const limit = c.radius - b.r;
  if (d <= limit || d === 0) return;
  const nx = b.x / d;
  const ny = b.y / d;
  b.x = nx * limit;
  b.y = ny * limit;
  const vn = b.vx * nx + b.vy * ny;
  if (vn > 0) {
    const e = vn > REST_IMPACT ? WALL_RESTITUTION : 0;
    b.vx -= (1 + e) * vn * nx;
    b.vy -= (1 + e) * vn * ny;
  }
}

function collidePair(a: Capsule, b: Capsule): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minDist * minDist) return;
  const d = Math.sqrt(d2);
  const nx = d < 1e-6 ? 0 : dx / d;
  const ny = d < 1e-6 ? 1 : dy / d;
  const push = (minDist - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    const e = -vn > REST_IMPACT ? BODY_RESTITUTION : 0;
    const j = (-(1 + e) * vn) / 2;
    a.vx -= j * nx;
    a.vy -= j * ny;
    b.vx += j * nx;
    b.vy += j * ny;
  }
}

function stepOnce(c: Chamber): void {
  const caps = c.capsules;
  let fastest = 0;
  for (const b of caps) {
    b.vy += GRAVITY * STEP;
    b.vx *= DAMPING;
    b.vy *= DAMPING;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) {
      b.vx *= MAX_SPEED / sp;
      b.vy *= MAX_SPEED / sp;
    }
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    b.rotation += (b.vx / b.r) * 0.5 * STEP;
  }
  for (let it = 0; it < ITERATIONS; it++) {
    for (let i = 0; i < caps.length; i++) {
      for (let j = i + 1; j < caps.length; j++) collidePair(caps[i], caps[j]);
    }
    for (const b of caps) collideWall(c, b);
  }
  for (const b of caps) fastest = Math.max(fastest, Math.hypot(b.vx, b.vy));
  if (fastest < REST_SPEED) {
    c.calm += STEP;
    if (c.calm >= CALM_TIME) {
      for (const b of caps) {
        b.vx = 0;
        b.vy = 0;
      }
    }
  } else {
    c.calm = 0;
  }
}

/** Advance by `dt` seconds of real time using fixed steps. Returns how many steps ran. */
export function advance(c: Chamber, dt: number): number {
  if (isAsleep(c)) return 0;
  c.acc += Math.min(Math.max(dt, 0), MAX_FRAME);
  let steps = 0;
  while (c.acc >= STEP) {
    stepOnce(c);
    c.acc -= STEP;
    steps++;
    if (isAsleep(c)) {
      c.acc = 0;
      break;
    }
  }
  return steps;
}

/**
 * Apply one frame of the shake force (call each frame while the button is held, then `advance`).
 * Forces vary per capsule so nothing moves in lockstep. Returns the shake intensity 0..1.
 */
export function holdShake(c: Chamber, dt: number): number {
  const d = Math.min(Math.max(dt, 0), MAX_FRAME);
  c.clock += d;
  c.calm = 0;
  let total = 0;
  for (const b of c.capsules) {
    b.vx += SHAKE_X * b.gain * Math.sin(c.clock * 46 + b.phase) * d;
    b.vy += (SHAKE_Y * b.gain * Math.sin(c.clock * 38 + b.phase2) - SHAKE_LIFT * b.gain) * d;
    total += Math.hypot(b.vx, b.vy);
  }
  if (c.capsules.length === 0) return 0;
  return Math.min(1, total / c.capsules.length / INTENSITY_SPEED);
}
