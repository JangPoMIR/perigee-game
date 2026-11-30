import { WORLD, GOAL_R, STAR_R, PROBE_R, step, launchVelocity, simulate } from './physics.js';
import { LEVELS } from './levels.js';
import { solve } from './solver.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#stage');
const ctx = canvas.getContext('2d');
const STORE = 'perigee-progress';
const PREVIEW_STEPS = 80;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MESSAGES = {
  crash: '행성에 부딪혔어요. 조금 더 비켜서 쏴 보세요.',
  lost: '지도 밖으로 날아갔어요. 힘을 줄이거나 방향을 바꿔 보세요.',
  timeout: '목표에 닿지 못하고 맴돌았어요.',
};

// --- progress ----------------------------------------------------------------------
const progress = (() => {
  try { return JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { return {}; }
})();
const bestStars = (i) => progress[i] ?? -1; // -1 = not cleared
const unlocked = (i) => i === 0 || bestStars(i - 1) >= 0;
const saveProgress = () => localStorage.setItem(STORE, JSON.stringify(progress));

// --- state ---------------------------------------------------------------------------
let levelIndex = 0;
let level = LEVELS[0];
let mode = 'aim'; // aim | fly | done
let drag = null; // { x, y } pointer in world coordinates
let flight = null; // { result, i, collected:Set }
let hint = null; // solved path, drawn faintly
let banner = null; // { text, tone }

function loadLevel(i) {
  levelIndex = i;
  level = LEVELS[i];
  mode = 'aim';
  drag = null;
  flight = null;
  hint = null;
  banner = null;
  $('#level-name').textContent = level.name;
  $('#level-note').textContent = level.note;
  $('#next').hidden = true;
  renderLevelPicker();
  history.replaceState(null, '', `#${i + 1}`);
}

function renderLevelPicker() {
  const box = $('#levels');
  box.replaceChildren(...LEVELS.map((lv, i) => {
    const b = document.createElement('button');
    const got = bestStars(i);
    b.textContent = i + 1;
    b.disabled = !unlocked(i);
    b.setAttribute('aria-current', i === levelIndex);
    b.setAttribute('aria-label', `${i + 1}단계 ${lv.name}${got >= 0 ? `, 별 ${got}개` : ''}`);
    b.dataset.stars = got < 0 ? '' : '★'.repeat(got) + '☆'.repeat(3 - got);
    b.addEventListener('click', () => loadLevel(i));
    return b;
  }));
}

// --- input ---------------------------------------------------------------------------
function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * WORLD.width, y: ((e.clientY - r.top) / r.height) * WORLD.height };
}

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'aim') return;
  const p = toWorld(e);
  if (Math.hypot(p.x - level.start.x, p.y - level.start.y) < 70) {
    drag = p;
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener('pointermove', (e) => { if (drag) drag = toWorld(e); });
canvas.addEventListener('pointerup', () => {
  if (!drag) return;
  const dx = drag.x - level.start.x;
  const dy = drag.y - level.start.y;
  drag = null;
  if (Math.hypot(dx, dy) < 14) return; // a tap is not a launch
  launch(launchVelocity(dx, dy));
});

function launch(v) {
  const result = simulate(level, v);
  flight = { result, i: 0, collected: new Set() };
  mode = 'fly';
  hint = null;
}

function finish() {
  const { outcome, stars } = flight.result;
  mode = 'done';
  if (outcome === 'goal') {
    const n = stars.length;
    if (n > bestStars(levelIndex)) { progress[levelIndex] = n; saveProgress(); }
    const last = levelIndex === LEVELS.length - 1;
    banner = { tone: 'good', text: `도착! 별 ${n}/3${n === 3 ? ' · 완벽해요' : ''}${last ? ' · 마지막 단계를 마쳤어요' : ''}` };
    $('#next').hidden = last;
    renderLevelPicker();
  } else {
    banner = { tone: 'bad', text: MESSAGES[outcome] };
  }
}

const retry = () => loadLevel(levelIndex);
$('#retry').addEventListener('click', retry);
$('#next').addEventListener('click', () => loadLevel(levelIndex + 1));
$('#hint').addEventListener('click', () => {
  if (mode === 'fly') return;
  $('#hint').disabled = true;
  $('#hint').textContent = '계산 중…';
  setTimeout(() => { // let the label paint before the ~0.3s search blocks the thread
    hint = solve(level)?.path ?? null;
    $('#hint').disabled = false;
    $('#hint').textContent = '힌트';
    if (mode === 'done') { mode = 'aim'; flight = null; banner = null; }
  }, 30);
});

addEventListener('keydown', (e) => {
  if (e.key === 'r') retry();
  if (e.key === 'n' && !$('#next').hidden) $('#next').click();
  if (e.key === 'h') $('#hint').click();
});

// --- drawing -------------------------------------------------------------------------
const INK = '#d6e4ff';
const YELLOW = '#ffd23f';

function fit() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round((w * WORLD.height / WORLD.width) * dpr);
}
addEventListener('resize', fit);

function star(x, y, r, filled) {
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const rad = k % 2 ? r * 0.38 : r;
    const a = (k * Math.PI) / 4 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  if (filled) { ctx.fillStyle = YELLOW; ctx.fill(); } else { ctx.strokeStyle = YELLOW; ctx.stroke(); }
}

function trace(points, until = points.length) {
  ctx.beginPath();
  for (let k = 0; k < until; k++) ctx[k ? 'lineTo' : 'moveTo'](points[k][0], points[k][1]);
  ctx.stroke();
}

function draw(now) {
  const s = canvas.width / WORLD.width;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);

  // drafting grid
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(214, 228, 255, 0.10)';
  for (let x = 0; x <= WORLD.width; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD.height); ctx.stroke(); }
  for (let y = 0; y <= WORLD.height; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.width, y); ctx.stroke(); }

  // gravity wells: contour rings whose spacing shows how far each body's pull reaches
  for (const b of level.bodies) {
    const reach = Math.sqrt(b.gm / 90); // radius where pull is about 90 u/s^2
    ctx.setLineDash([2, 6]);
    for (let k = 1; k <= 3; k++) {
      ctx.strokeStyle = `rgba(214, 228, 255, ${0.22 - k * 0.05})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + (reach - b.r) * (k / 3) * 1.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = '#15318a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x - b.r, b.y);
    ctx.lineTo(b.x + b.r, b.y);
    ctx.moveTo(b.x, b.y - b.r);
    ctx.lineTo(b.x, b.y + b.r);
    ctx.stroke();
  }

  // goal: dashed target that slowly turns
  const spin = reduceMotion ? 0 : now / 3000;
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -spin * 40;
  ctx.beginPath();
  ctx.arc(level.goal.x, level.goal.y, GOAL_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  ctx.beginPath();
  ctx.arc(level.goal.x, level.goal.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = YELLOW;
  ctx.fill();

  // stars
  level.stars.forEach((st, k) => {
    const got = flight?.collected.has(k) || (mode === 'done' && flight?.result.stars.includes(k));
    ctx.lineWidth = 1.5;
    star(st.x, st.y, STAR_R * 0.8, got);
  });

  // hint path
  if (hint) {
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.55)';
    ctx.lineWidth = 2;
    trace(hint);
    ctx.setLineDash([]);
  }

  // aim: pull-back line plus the first moments of the predicted flight
  if (mode === 'aim' && drag) {
    const dx = drag.x - level.start.x;
    const dy = drag.y - level.start.y;
    const v = launchVelocity(dx, dy);
    ctx.strokeStyle = 'rgba(214, 228, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(level.start.x, level.start.y);
    ctx.lineTo(drag.x, drag.y);
    ctx.stroke();

    let p = { x: level.start.x, y: level.start.y, ...v };
    ctx.fillStyle = '#fff';
    for (let k = 0; k < PREVIEW_STEPS; k++) {
      p = step(p, level.bodies);
      if (k % 4 === 0) {
        ctx.globalAlpha = 1 - k / PREVIEW_STEPS;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK;
    ctx.font = '14px "IBM Plex Sans KR", sans-serif';
    ctx.fillText(`${Math.round(Math.hypot(v.vx, v.vy))}`, drag.x + 12, drag.y - 12);
  }

  // flight
  let probe = { x: level.start.x, y: level.start.y };
  if (flight) {
    const path = flight.result.path;
    const speed = reduceMotion ? 6 : 2;
    if (mode === 'fly') {
      flight.i = Math.min(flight.i + speed, path.length - 1);
      level.stars.forEach((st, k) => {
        if (Math.hypot(path[flight.i][0] - st.x, path[flight.i][1] - st.y) < STAR_R + 6) flight.collected.add(k);
      });
      if (flight.i >= path.length - 1) finish();
    }
    probe = { x: path[flight.i][0], y: path[flight.i][1] };
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    trace(path, flight.i + 1);
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(probe.x, probe.y, PROBE_R + 2, 0, Math.PI * 2);
  ctx.fill();
  if (mode === 'aim' && !drag) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(level.start.x, level.start.y, 14 + Math.sin(now / 500) * (reduceMotion ? 0 : 3), 0, Math.PI * 2);
    ctx.stroke();
  }

  const note = $('#banner');
  note.textContent = banner?.text ?? '';
  note.dataset.tone = banner?.tone ?? '';
  requestAnimationFrame(draw);
}

const initial = Number(location.hash.slice(1)) - 1;
fit();
loadLevel(Number.isInteger(initial) && initial >= 0 && initial < LEVELS.length && unlocked(initial) ? initial : 0);
requestAnimationFrame(draw);
