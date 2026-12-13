import { addBody, createWorld, removeBody, shake, step, World } from '../src/physics/world';

const R = 100;
const r = 10;
const DT = 1 / 60;

function populated(n = 12): World {
  const w = createWorld(R, r);
  for (let i = 0; i < n; i++) addBody(w, i);
  return w;
}
const run = (w: World, steps: number, dt = DT) => {
  for (let i = 0; i < steps; i++) step(w, dt);
};
const speed = (b: { vx: number; vy: number }) => Math.hypot(b.vx, b.vy);

test('bodies never leave the globe after 600 steps', () => {
  const w = populated();
  for (let i = 0; i < 600; i++) {
    step(w, DT);
    for (const b of w.bodies) expect(Math.hypot(b.x, b.y) + b.r).toBeLessThanOrEqual(R + 0.5);
  }
});

test('bodies settle toward the bottom under gravity', () => {
  const w = populated();
  const meanY = () => w.bodies.reduce((a, b) => a + b.y, 0) / w.bodies.length;
  const before = meanY();
  run(w, 900);
  expect(meanY()).toBeGreaterThan(before);
  expect(Math.max(...w.bodies.map(speed))).toBeLessThan(15);
});

test('no two bodies overlap more than 10 percent of r after settling', () => {
  const w = populated();
  run(w, 900);
  for (let i = 0; i < w.bodies.length; i++) {
    for (let j = i + 1; j < w.bodies.length; j++) {
      const a = w.bodies[i];
      const b = w.bodies[j];
      const overlap = a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y);
      expect(overlap).toBeLessThanOrEqual(0.1 * r);
    }
  }
});

test('shake gives every body speed greater than 0', () => {
  const w = populated();
  run(w, 900);
  w.bodies.forEach((b) => ((b.vx = 0), (b.vy = 0)));
  shake(w);
  w.bodies.forEach((b) => expect(speed(b)).toBeGreaterThan(0));
});

test('step with a huge dt does not tunnel out of the globe', () => {
  const w = populated();
  run(w, 20, 5);
  for (const b of w.bodies) expect(Math.hypot(b.x, b.y) + b.r).toBeLessThanOrEqual(R + 0.5);
});

test('removeBody removes only that body', () => {
  const w = populated(3);
  removeBody(w, 1);
  expect(w.bodies.map((b) => b.id)).toEqual([0, 2]);
});
