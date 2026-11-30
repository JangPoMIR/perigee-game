import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  accel, step, launchVelocity, velocityFromPolar, simulate, MAX_SPEED, WORLD, DT,
} from '../src/physics.js';
import { LEVELS } from '../src/levels.js';
import { solve } from '../src/solver.js';

const empty = { start: { x: 100, y: 300 }, goal: { x: 900, y: 300 }, bodies: [], stars: [] };

test('no bodies: straight line at constant speed', () => {
  const r = simulate(empty, { vx: 100, vy: 0 });
  assert.equal(r.outcome, 'goal');
  const [x, y] = r.path.at(-1);
  assert.ok(Math.abs(y - 300) < 1e-9);
  assert.ok(x > 870 && x < 900);
});

test('gravity pulls toward the body and is stronger when closer', () => {
  const body = [{ x: 500, y: 300, r: 20, gm: 1e6 }];
  const [ax] = accel(300, 300, body);
  const [bx] = accel(400, 300, body);
  assert.ok(ax > 0 && bx > ax);
  assert.ok(Math.abs(accel(300, 300, body)[1]) < 1e-9);
});

test('a circular-orbit launch stays in orbit (integrator is stable)', () => {
  const gm = 4e6;
  const R = 150;
  const v = Math.sqrt(gm / R);
  let s = { x: 500 + R, y: 300, vx: 0, vy: v };
  const bodies = [{ x: 500, y: 300, r: 10, gm }];
  let minR = Infinity;
  let maxR = 0;
  for (let i = 0; i < 6000; i++) {
    s = step(s, bodies);
    const d = Math.hypot(s.x - 500, s.y - 300);
    minR = Math.min(minR, d);
    maxR = Math.max(maxR, d);
  }
  assert.ok(minR > R * 0.97 && maxR < R * 1.03, `radius drifted ${minR}..${maxR}`);
});

test('energy is conserved along a flyby', () => {
  const bodies = [{ x: 500, y: 300, r: 10, gm: 3e6 }];
  const energy = (s) => 0.5 * (s.vx ** 2 + s.vy ** 2) - 3e6 / Math.sqrt((s.x - 500) ** 2 + (s.y - 300) ** 2 + 144);
  let s = { x: 100, y: 240, vx: 150, vy: 0 };
  const e0 = energy(s);
  for (let i = 0; i < 400; i++) s = step(s, bodies);
  assert.ok(Math.abs(energy(s) - e0) / Math.abs(e0) < 0.01);
});

test('slingshot launches opposite to the pull and is capped', () => {
  const v = launchVelocity(-50, 0);
  assert.ok(v.vx > 0 && v.vy === 0);
  const fast = launchVelocity(-5000, 3000);
  assert.ok(Math.abs(Math.hypot(fast.vx, fast.vy) - MAX_SPEED) < 1e-9);
  assert.ok(fast.vx > 0 && fast.vy < 0);
});

test('outcomes: crash, lost, timeout', () => {
  const wall = { ...empty, bodies: [{ x: 500, y: 300, r: 40, gm: 0 }] };
  assert.equal(simulate(wall, { vx: 100, vy: 0 }).outcome, 'crash');
  assert.equal(simulate(empty, { vx: 0, vy: -100 }).outcome, 'lost');
  assert.equal(simulate(empty, { vx: 1, vy: 0 }, { maxSteps: 100 }).outcome, 'timeout');
});

test('stars are collected only when flown through', () => {
  const lv = { ...empty, stars: [{ x: 400, y: 300 }, { x: 400, y: 400 }] };
  assert.deepEqual(simulate(lv, { vx: 100, vy: 0 }).stars, [0]);
});

test('simulation is deterministic', () => {
  const lv = LEVELS[2];
  const v = velocityFromPolar(-22.5, 220);
  assert.deepEqual(simulate(lv, v), simulate(lv, v));
});

test('every level is well formed', () => {
  for (const lv of LEVELS) {
    for (const p of [lv.start, lv.goal, ...lv.stars]) {
      assert.ok(p.x > 0 && p.x < WORLD.width && p.y > 0 && p.y < WORLD.height, lv.name);
      for (const b of lv.bodies) assert.ok(Math.hypot(p.x - b.x, p.y - b.y) > b.r + 20, `${lv.name}: point inside a planet`);
    }
    assert.equal(lv.stars.length, 3, lv.name);
  }
});

test('every level can be solved, collecting all three stars', () => {
  for (const lv of LEVELS) {
    const sol = solve(lv);
    assert.ok(sol, `${lv.name} has no solution`);
    assert.equal(sol.stars.length, 3, `${lv.name} stars`);
  }
});

test('no level is solved by simply flying straight at the goal', () => {
  for (const lv of LEVELS.slice(1)) {
    const angle = (Math.atan2(lv.goal.y - lv.start.y, lv.goal.x - lv.start.x) * 180) / Math.PI;
    for (const speed of [80, 120, 160, 200, 220]) {
      assert.notEqual(simulate(lv, velocityFromPolar(angle, speed)).outcome, 'goal', `${lv.name} @${speed}`);
    }
  }
});

test('DT is 1/60', () => assert.equal(DT, 1 / 60));
