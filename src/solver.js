import { simulate, velocityFromPolar } from './physics.js';

/**
 * Brute-force every (angle, speed) launch and keep the best one: most stars, then fewest steps.
 * Used for the in-game hint and by the tests to prove every level can be solved.
 */
export function solve(level, { angleStep = 1.5, speeds = range(60, 220, 20) } = {}) {
  let best = null;
  for (let angle = -180; angle < 180; angle += angleStep) {
    for (const speed of speeds) {
      const v = velocityFromPolar(angle, speed);
      const r = simulate(level, v);
      if (r.outcome !== 'goal') continue;
      const better = !best
        || r.stars.length > best.stars.length
        || (r.stars.length === best.stars.length && r.path.length < best.path.length);
      if (better) best = { ...r, angle, speed, velocity: v };
    }
  }
  return best;
}

function range(from, to, by) {
  const out = [];
  for (let v = from; v <= to; v += by) out.push(v);
  return out;
}
