import {
  addCapsule,
  advance,
  createChamber,
  holdShake,
  isAsleep,
  populate,
  Chamber,
} from '../src/physics/chamber';

const R = 100;
const r = 8.5;
const FRAME = 1 / 60;

const inside = (c: Chamber) =>
  c.capsules.every((b) => Math.hypot(b.x, b.y) + b.r <= R + 0.5);

function maxOverlap(c: Chamber): number {
  let worst = 0;
  for (let i = 0; i < c.capsules.length; i++) {
    for (let j = i + 1; j < c.capsules.length; j++) {
      const a = c.capsules[i];
      const b = c.capsules[j];
      worst = Math.max(worst, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y));
    }
  }
  return worst;
}

function settle(c: Chamber, maxSeconds = 10) {
  for (let t = 0; t < maxSeconds && !isAsleep(c); t += FRAME) advance(c, FRAME);
}

test('populate recreates a settled, non-overlapping arrangement inside the chamber', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  expect(c.capsules).toHaveLength(45);
  expect(inside(c)).toBe(true);
  expect(maxOverlap(c)).toBeLessThanOrEqual(0.15 * r);
  expect(isAsleep(c)).toBe(true);
});

test('populate puts the pile at the bottom', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  const meanY = c.capsules.reduce((a, b) => a + b.y, 0) / 45;
  expect(meanY).toBeGreaterThan(0.15 * R);
});

test('populate with zero capsules is a valid, asleep, empty chamber', () => {
  const c = createChamber(R, r);
  populate(c, 0);
  expect(c.capsules).toHaveLength(0);
  expect(isAsleep(c)).toBe(true);
});

test('the same seed recreates the same arrangement', () => {
  const a = createChamber(R, r, 7);
  const b = createChamber(R, r, 7);
  populate(a, 30);
  populate(b, 30);
  expect(a.capsules.map((x) => [x.x, x.y])).toEqual(b.capsules.map((x) => [x.x, x.y]));
});

test('holding shake makes capsules move and reports an intensity in 0..1', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  let peak = 0;
  for (let i = 0; i < 60; i++) {
    const intensity = holdShake(c, FRAME);
    advance(c, FRAME);
    expect(intensity).toBeGreaterThanOrEqual(0);
    expect(intensity).toBeLessThanOrEqual(1);
    peak = Math.max(peak, intensity);
  }
  expect(isAsleep(c)).toBe(false);
  expect(peak).toBeGreaterThan(0.1);
});

test('capsules never leave the chamber during 10 seconds of shaking', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  for (let i = 0; i < 600; i++) {
    holdShake(c, FRAME);
    advance(c, FRAME);
    expect(inside(c)).toBe(true);
  }
});

test('capsules move independently, not in lockstep', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  for (let i = 0; i < 60; i++) {
    holdShake(c, FRAME);
    advance(c, FRAME);
  }
  const vxs = c.capsules.map((b) => Math.round(b.vx / 10));
  expect(new Set(vxs).size).toBeGreaterThan(10);
});

test('after release the capsules lose momentum and settle to sleep at the bottom', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  for (let i = 0; i < 180; i++) {
    holdShake(c, FRAME);
    advance(c, FRAME);
  }
  settle(c, 12);
  expect(isAsleep(c)).toBe(true);
  expect(inside(c)).toBe(true);
  expect(maxOverlap(c)).toBeLessThanOrEqual(0.15 * r);
  const meanY = c.capsules.reduce((a, b) => a + b.y, 0) / 45;
  expect(meanY).toBeGreaterThan(0.15 * R);
});

test('adding a capsule wakes a sleeping chamber and it settles again', () => {
  const c = createChamber(R, r);
  populate(c, 20);
  addCapsule(c, 0, -(R - r - 2), 0, 0);
  expect(c.capsules).toHaveLength(21);
  expect(isAsleep(c)).toBe(false);
  settle(c, 8);
  expect(isAsleep(c)).toBe(true);
  expect(inside(c)).toBe(true);
});

test('a huge frame time does not let capsules escape', () => {
  const c = createChamber(R, r);
  populate(c, 45);
  holdShake(c, 5);
  advance(c, 5);
  expect(inside(c)).toBe(true);
});

test('the fixed timestep runs the same number of steps however frames are sliced', () => {
  const a = createChamber(R, r);
  const b = createChamber(R, r);
  populate(a, 10);
  populate(b, 10);
  a.capsules.forEach((x) => (x.vy = -300)); // awake
  b.capsules.forEach((x) => (x.vy = -300));
  a.calm = 0;
  b.calm = 0;
  let stepsA = 0;
  let stepsB = 0;
  for (let i = 0; i < 60; i++) stepsA += advance(a, 1 / 60);
  for (let i = 0; i < 30; i++) stepsB += advance(b, 1 / 30);
  expect(Math.abs(stepsA - stepsB)).toBeLessThanOrEqual(1);
  expect(stepsA).toBeGreaterThanOrEqual(119);
});
