import { LEVELS } from '../src/levels.js';
import { solve } from '../src/solver.js';
const t0 = Date.now();
LEVELS.forEach((lv, i) => {
  const s = solve(lv);
  if (!s) { console.log(i + 1, lv.name, 'UNSOLVABLE'); return; }
  const n = s.path.length;
  const at = (f) => s.path[Math.floor(n * f)].map(Math.round);
  console.log(i + 1, lv.name, 'angle', s.angle, 'speed', s.speed, 'steps', n, 'stars@', JSON.stringify([at(0.3), at(0.55), at(0.8)]));
});
console.log('ms', Date.now() - t0);
