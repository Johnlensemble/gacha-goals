export type Body = { x: number; y: number; vx: number; vy: number; r: number; id: number };
export type World = { radius: number; bodies: Body[]; capsuleRadius: number; rng: () => number };

const GRAVITY = 700;
const WALL_RESTITUTION = 0.4;
const BODY_RESTITUTION = 0.35;
const REST_SPEED = 25; // below this impact speed, bounce is suppressed so stacks settle
const DAMPING = 0.9985;
const MAX_DT = 1 / 30;
const SUBSTEPS = 3;
const ITERATIONS = 6;

// Deterministic PRNG so behavior is reproducible (mulberry32).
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

export function createWorld(radius: number, capsuleRadius: number): World {
  return { radius, capsuleRadius, bodies: [], rng: mulberry32(1234) };
}

export function addBody(world: World, id: number): void {
  const { radius, capsuleRadius: r, rng } = world;
  const maxOffset = radius - r - 1;
  // Spawn in the upper half, always inside the wall.
  const angle = Math.PI + rng() * Math.PI;
  const dist = rng() * maxOffset * 0.6;
  world.bodies.push({
    id,
    r,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - maxOffset * 0.3,
    vx: (rng() - 0.5) * 40,
    vy: 0,
  });
}

export function removeBody(world: World, id: number): void {
  world.bodies = world.bodies.filter((b) => b.id !== id);
}

export function shake(world: World, strength = 500): void {
  for (const b of world.bodies) {
    const angle = world.rng() * Math.PI * 2;
    const mag = strength * (0.5 + world.rng() * 0.5);
    b.vx += Math.cos(angle) * mag;
    b.vy += Math.sin(angle) * mag - strength * 0.5; // upward bias (y is down)
  }
}

function collideWall(world: World, b: Body): void {
  const d = Math.hypot(b.x, b.y);
  const limit = world.radius - b.r;
  if (d <= limit || d === 0) return;
  const nx = b.x / d;
  const ny = b.y / d;
  b.x = nx * limit;
  b.y = ny * limit;
  const vn = b.vx * nx + b.vy * ny;
  if (vn > 0) {
    const e = vn > REST_SPEED ? WALL_RESTITUTION : 0;
    b.vx -= (1 + e) * vn * nx;
    b.vy -= (1 + e) * vn * ny;
  }
}

function collidePair(a: Body, b: Body): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minDist * minDist) return;
  let d = Math.sqrt(d2);
  let nx: number;
  let ny: number;
  if (d < 1e-6) {
    nx = 0;
    ny = 1;
    d = 0;
  } else {
    nx = dx / d;
    ny = dy / d;
  }
  const push = (minDist - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    const e = -vn > REST_SPEED ? BODY_RESTITUTION : 0;
    const j = (-(1 + e) * vn) / 2;
    a.vx -= j * nx;
    a.vy -= j * ny;
    b.vx += j * nx;
    b.vy += j * ny;
  }
}

export function step(world: World, dt: number): void {
  const total = Math.min(Math.max(dt, 0), MAX_DT);
  const h = total / SUBSTEPS;
  const bodies = world.bodies;
  for (let s = 0; s < SUBSTEPS; s++) {
    for (const b of bodies) {
      b.vy += GRAVITY * h;
      b.vx *= DAMPING;
      b.vy *= DAMPING;
      b.x += b.vx * h;
      b.y += b.vy * h;
    }
    for (let it = 0; it < ITERATIONS; it++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) collidePair(bodies[i], bodies[j]);
      }
      for (const b of bodies) collideWall(world, b);
    }
  }
}
