// Deterministic orbital physics. A level is solved or not purely by these functions, so the
// same launch always gives the same flight (and the solver / tests can replay it).

export const WORLD = { width: 1000, height: 600 };
export const GOAL_R = 24;
export const STAR_R = 16;
export const PROBE_R = 4;
export const SOFTENING = 12;
export const DT = 1 / 60;
export const MAX_SPEED = 220;
export const DRAG_GAIN = 2.4;

/** Acceleration at (x, y) from every body. `gm` is G*M in world units, so no separate G. */
export function accel(x, y, bodies) {
  let ax = 0;
  let ay = 0;
  for (const b of bodies) {
    const dx = b.x - x;
    const dy = b.y - y;
    const d2 = dx * dx + dy * dy + SOFTENING * SOFTENING; // softening avoids infinite pull at the centre
    const k = b.gm / (d2 * Math.sqrt(d2));
    ax += dx * k;
    ay += dy * k;
  }
  return [ax, ay];
}

/** One velocity-Verlet step: stable enough that orbits don't spiral outward on their own. */
export function step(s, bodies, dt = DT) {
  const [ax, ay] = accel(s.x, s.y, bodies);
  const x = s.x + s.vx * dt + 0.5 * ax * dt * dt;
  const y = s.y + s.vy * dt + 0.5 * ay * dt * dt;
  const [bx, by] = accel(x, y, bodies);
  return { x, y, vx: s.vx + 0.5 * (ax + bx) * dt, vy: s.vy + 0.5 * (ay + by) * dt };
}

/** Pulling back by (dx, dy) from the probe launches it the opposite way, like a slingshot. */
export function launchVelocity(dx, dy) {
  let vx = -dx * DRAG_GAIN;
  let vy = -dy * DRAG_GAIN;
  const speed = Math.hypot(vx, vy);
  if (speed > MAX_SPEED) {
    vx *= MAX_SPEED / speed;
    vy *= MAX_SPEED / speed;
  }
  return { vx, vy };
}

export function velocityFromPolar(angleDeg, speed) {
  const a = (angleDeg * Math.PI) / 180;
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
}

/**
 * Fly one launch. Outcomes: 'goal' | 'crash' | 'lost' (left the map) | 'timeout'.
 * Returns the path as [x, y] pairs and the indices of collected stars.
 */
export function simulate(level, { vx, vy }, { maxSteps = 4000 } = {}) {
  let s = { x: level.start.x, y: level.start.y, vx, vy };
  const path = [[s.x, s.y]];
  const stars = new Set();
  const margin = 160;

  for (let i = 0; i < maxSteps; i++) {
    s = step(s, level.bodies);
    path.push([s.x, s.y]);

    level.stars.forEach((st, k) => {
      if (Math.hypot(s.x - st.x, s.y - st.y) < STAR_R) stars.add(k);
    });
    for (const b of level.bodies) {
      if (Math.hypot(s.x - b.x, s.y - b.y) < b.r + PROBE_R) return { outcome: 'crash', path, stars: [...stars] };
    }
    if (Math.hypot(s.x - level.goal.x, s.y - level.goal.y) < GOAL_R) {
      return { outcome: 'goal', path, stars: [...stars] };
    }
    if (s.x < -margin || s.y < -margin || s.x > WORLD.width + margin || s.y > WORLD.height + margin) {
      return { outcome: 'lost', path, stars: [...stars] };
    }
  }
  return { outcome: 'timeout', path, stars: [...stars] };
}
