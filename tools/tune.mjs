import { LEVELS } from '../src/levels.js';
import { simulate, velocityFromPolar } from '../src/physics.js';
// Try different gravity multipliers and speed caps; report what share of launches solve each level
for (const gmk of [2, 3]) for (const cap of [200, 260]) {
  const row = LEVELS.map((lv) => {
    const L = { ...lv, bodies: lv.bodies.map((b) => ({ ...b, gm: b.gm * gmk })) };
    let ok = 0, total = 0, direct = 0;
    for (let a = -180; a < 180; a += 2) for (let sp = 60; sp <= cap; sp += 20) {
      total++;
      const r = simulate(L, velocityFromPolar(a, sp));
      if (r.outcome === 'goal') ok++;
    }
    return (100 * ok / total).toFixed(1) + '%';
  });
  console.log(`gm x${gmk} cap ${cap}:`, row.join('  '));
}
