// World is 1000 x 600. `gm` is gravitational strength; `r` is the collision radius.
// Star positions lie on one verified solution flight (see tools/design.mjs); other routes may miss some.
export const LEVELS = [
  {
    name: '첫 비행',
    note: '탐사선을 뒤로 당겼다 놓으면 반대쪽으로 날아갑니다.',
    start: { x: 110, y: 300 }, goal: { x: 890, y: 300 },
    bodies: [{ x: 500, y: 440, r: 38, gm: 2.4e6 }],
    stars: [{ x: 330, y: 259 }, { x: 529, y: 247 }, { x: 724, y: 270 }],
  },
  {
    name: '벽',
    note: '정면으로는 못 지나갑니다. 중력이 휘어 주는 쪽으로 돌아가 보세요.',
    start: { x: 110, y: 300 }, goal: { x: 890, y: 300 },
    bodies: [{ x: 500, y: 300, r: 60, gm: 8e6 }],
    stars: [{ x: 301, y: 170 }, { x: 536, y: 122 }, { x: 750, y: 197 }],
  },
  {
    name: '두 개의 별',
    note: '위쪽 행성의 중력으로 방향을 꺾고, 아래쪽 행성이 다시 당깁니다.',
    start: { x: 110, y: 520 }, goal: { x: 890, y: 120 },
    bodies: [{ x: 400, y: 200, r: 44, gm: 6e6 }, { x: 650, y: 430, r: 50, gm: 7e6 }],
    stars: [{ x: 303, y: 434 }, { x: 519, y: 308 }, { x: 730, y: 182 }],
  },
  {
    name: '그림자 뒤',
    note: '목표가 거대한 행성 뒤에 숨어 있습니다.',
    start: { x: 110, y: 120 }, goal: { x: 890, y: 500 },
    bodies: [{ x: 560, y: 360, r: 78, gm: 13.5e6 }, { x: 330, y: 470, r: 30, gm: 3e6 }],
    stars: [{ x: 255, y: 277 }, { x: 453, y: 461 }, { x: 716, y: 539 }],
  },
  {
    name: '삼체',
    note: '셋이 서로 다른 방향으로 당깁니다. 한 번 지나가 보면 감이 옵니다.',
    start: { x: 110, y: 300 }, goal: { x: 890, y: 300 },
    bodies: [
      { x: 330, y: 190, r: 36, gm: 5.5e6 },
      { x: 520, y: 400, r: 54, gm: 9e6 },
      { x: 740, y: 210, r: 34, gm: 5e6 },
    ],
    stars: [{ x: 289, y: 315 }, { x: 509, y: 279 }, { x: 728, y: 309 }],
  },
  {
    name: '쌍성',
    note: '가까이 붙은 두 행성 사이로는 지나갈 수 없습니다.',
    start: { x: 110, y: 500 }, goal: { x: 900, y: 90 },
    bodies: [{ x: 480, y: 250, r: 48, gm: 8.5e6 }, { x: 575, y: 268, r: 48, gm: 8.5e6 }],
    stars: [{ x: 274, y: 556 }, { x: 585, y: 535 }, { x: 833, y: 304 }],
  },
];
