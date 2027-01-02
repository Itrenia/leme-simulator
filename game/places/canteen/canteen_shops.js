// The food row: a sandwich cafe, a western and Japanese place with a small bar, a coffee corner, a minimart. Building 2, level 1.
// The glass front and its three doors (u = 8.5, 21.8, 34.6) belong to the academic module.
import { Build, painted, clamp } from '../../engine/kit.js';
import { indoor } from '../../engine/indoor.js';
import { gain } from '../centre/centre_close.js';
import { Frame, poly, Atlas, Clear, surfaces, chairs, props, top, text, board, F } from './canteen_kit.js';
const WOOD = '#c08d57',
  DWOOD = '#7c5333',
  WHITE = '#f3f1ea',
  STEEL = '#b9bfc1',
  DARK = '#33383b',
  LIME = '#b5cf3e',
  pick = (a) => a[Math.floor(Math.random() * a.length)];
export default function shops(ctx, { T, PLAN }) {
  const [NW, NE, SE, SW] = PLAN.ROOM.shops.poly,
    f = new Frame(SE, SW, [-47, -3]),
    Y = 0.06,
    H = 4.0,
    BK = 9.6,
    V = (x, y, z) => new T.Vector3(x, y, z),
    PI = Math.PI;
  const g = new T.Group(),
    b = new Build(),
    s = new Build(),
    cl = new Clear(),
    ch = [],
    pr = props(40);
  const bx = (c, u, y, v, w, h, d, r = 0, rx = 0, rz = 0) => {
      const [x, z] = f.at(u, v);
      b.box(c, x, Y + y, z, w, h, d, f.h + r, rx, rz);
    },
    cy = (c, u, y, v, r, h, r2 = r, seg = 10) => {
      const [x, z] = f.at(u, v);
      b.cyl(c, x, Y + y, z, r, h, r2, seg);
    },
    ad = (geo, c, u, y, v, r = 0, sc = 1) => {
      const [x, z] = f.at(u, v);
      b.add(geo, c, x, Y + y, z, f.h + r, 0, 0, sc);
    },
    tile = (c, u, y, v, w, h, d) => {
      const [x, z] = f.at(u, v);
      s.box(c, x, Y + y, z, w, h, d, f.h);
    },
    block = (u, v, w, d, h = 1, cam = false) => {
      const [x, z] = f.at(u, v);
      ctx.rbox(x, z, w, d, f.h, 0, h, cam);
    },
    bar = (c, a, q, r = 0.02, seg = 6) => {
      const m = f.at(a[0], a[2]),
        n = f.at(q[0], q[2]);
      b.bar(c, V(m[0], Y + a[1], m[1]), V(n[0], Y + q[1], n[1]), r, seg);
    },
    shade = (u, v, w, d, a = 0.28, q = 0.25, y = 0.012) => {
      const [x, z] = f.at(u, v);
      cl.shade(x, Y + y, z, w, d, f.h, a, q);
    },
    pane = (u0, v0, u1, v1, y0, y1, a = 0.1) => cl.glass(...f.at(u0, v0), ...f.at(u1, v1), Y + y0, Y + y1, a),
    blob = new T.SphereGeometry(1, 6, 4).toNonIndexed();
  // ---- signs
  const name = (t, sub, bg, fg) => (q, w, h) => {
      q.fillStyle = bg;
      q.fillRect(0, 0, w, h);
      text(q, t, w / 2, h * 0.4, h * 0.5, fg, 800, 'center', w * 0.92);
      text(q, sub, w / 2, h * 0.8, h * 0.2, fg, 600, 'center', w * 0.9);
    },
    easel = (a, l, note) => (q, w, h) => {
      q.fillStyle = '#20261f';
      q.fillRect(0, 0, w, h);
      q.strokeStyle = '#b98a58';
      q.lineWidth = 10;
      q.strokeRect(0, 0, w, h);
      q.fillStyle = '#f4f1e6';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      const T1 = (t, y, z, c) => {
        q.fillStyle = c;
        do {
          q.font = `700 ${z}px "Segoe Print", "Chalkboard SE", "Comic Sans MS", cursive`;
          z *= 0.95;
        } while (q.measureText(t).width > w - 34);
        q.fillText(t, w / 2, y);
      };
      T1(a, 40, 34, '#ffe08a');
      l.forEach((t, i) => T1(t, 84 + i * 32, 22, '#f4f1e6'));
      T1(note, h - 32, 20, '#b5e07a');
    };
  // packs and tools of the minimart: [name, second line, ground, ink, shape, body]
  const GOODS = [
    ['PRAWN', 'CRACKERS', '#e2502e', '#fff3c4', 'bag'],
    ['SEA', 'WEED', '#1f5a46', '#d9f0a0', 'bag'],
    ['CUP', 'LAKSA', '#f0843a', '#fff', 'cup'],
    ['CHOC', 'STICKS', '#5a2f22', '#ffd9a0', 'box'],
    ['FISH SKIN', 'salted egg', '#f2c230', '#5a2a12', 'bag'],
    ['3-IN-1', 'KOPI', '#7a2f1d', '#ffe9b8', 'box'],
    ['CREAM', 'CRACKERS', '#2d5fa8', '#fff', 'box'],
    ['CUP', 'TOM YUM', '#c42a2a', '#ffe08a', 'cup'],
    ['TISSUE', 'chope pack', '#f3f1ea', '#2b8c8c', 'box'],
    ['MALT', 'DRINK', '#2c7a3f', '#fff', 'tin'],
    ['PEANUTS', 'shandong', '#c9a05a', '#5a2a12', 'bag'],
    ['GUMMY', 'MANGO', '#ffb52e', '#b8322c', 'bag'],
    ['OATS', 'quick', '#e9dcc3', '#7a4a2a', 'tin'],
    ['WASHING', 'POWDER', '#5fa8d8', '#fff', 'box'],
    ['CURRY', 'NOODLES', '#ffd84a', '#a81f1f', 'bag'],
    ['BATTERY', 'AA x 4', '#22272a', '#ffb347', 'box'],
  ];
  const PACKS = {},
    TOOLS = {};
  GOODS.forEach(
    ([a, c, bg, fg, sh], i) =>
      (PACKS['k' + i] = [
        (i % 8) * 86,
        730 + (i >> 3) * 120,
        84,
        118,
        (q, w, h) => {
          q.fillStyle = bg;
          q.fillRect(0, 0, w, h);
          q.fillStyle = 'rgba(255,255,255,.16)';
          q.fillRect(6, 0, 8, h);
          q.fillStyle = 'rgba(0,0,0,.18)';
          q.fillRect(w - 6, 0, 6, h);
          if (sh === 'bag') {
            q.fillStyle = 'rgba(255,255,255,.35)';
            for (let k = 0; k < 21; k++) {
              q.fillRect(k * 4, 0, 2, 6);
              q.fillRect(k * 4, h - 6, 2, 6);
            }
          }
          text(q, a, w / 2, 26, 19, fg, 800, 'center', w - 12);
          text(q, c, w / 2, 44, 13, fg, 700, 'center', w - 12);
          q.fillStyle = fg;
          q.globalAlpha = 0.9;
          q.beginPath();
          q.ellipse(w / 2, 80, 28, 20, 0, 0, 7);
          q.fill();
          q.globalAlpha = 1;
          for (let k = 0; k < 7; k++) {
            q.fillStyle = [bg, '#e08a3a', '#b5cf3e'][k % 3];
            q.beginPath();
            q.ellipse(w / 2 + Math.cos(k * 2.4) * 15, 80 + Math.sin(k * 2.4) * 9, 6, 4, k, 0, 7);
            q.fill();
          }
        },
      ]),
  );
  ['CUTTER', 'BLADES', 'GLUE', 'FOAM TAPE', 'SCALE RULE', 'PENS 0.3', 'SCISSORS', 'UTILITY TAPE', 'STICKY NOTES'].forEach(
    (t, i) =>
      (TOOLS['t' + i] = [
        692 + (i % 3) * 110,
        730 + Math.floor(i / 3) * 80,
        108,
        78,
        (q, w, h) => {
          q.fillStyle = '#fbfaf5';
          q.fillRect(0, 0, w, h);
          const c = ['#e2502e', '#3f8fd0', '#ffd84a', '#7fae4a', '#33383b', '#8a5ab0', '#d8456b', '#ee8434', '#2b8c8c'][i];
          q.fillStyle = c;
          q.fillRect(0, 0, w, 20);
          text(q, t, w / 2, 11, 13, i === 2 ? '#222' : '#fff', 800, 'center', w - 8);
          q.lineWidth = 3;
          q.strokeStyle = q.fillStyle = c;
          if (i === 0) {
            q.fillRect(20, 44, 52, 11);
            q.fillStyle = '#aeb4b6';
            q.beginPath();
            q.moveTo(72, 44);
            q.lineTo(94, 55);
            q.lineTo(72, 55);
            q.fill();
          } else if (i === 1) for (let k = 0; k < 5; k++) q.strokeRect(22 + k * 13, 34, 8, 32);
          else if (i === 2) {
            q.fillRect(42, 40, 24, 32);
            q.fillStyle = '#c23a22';
            q.fillRect(49, 28, 10, 12);
          } else if (i === 3 || i === 7) {
            q.lineWidth = 11;
            q.beginPath();
            q.arc(54, 49, 17, 0, 7);
            q.stroke();
          } else if (i === 4) {
            q.fillStyle = '#d5dadb';
            q.fillRect(8, 42, 92, 14);
            q.fillStyle = '#222';
            for (let k = 0; k < 18; k++) q.fillRect(11 + k * 5, 42, 1.4, k % 5 ? 5 : 9);
          } else if (i === 5)
            for (let k = 0; k < 4; k++) {
              q.fillStyle = ['#222', '#b8322c', '#1d3fa0', '#1d6b45'][k];
              q.fillRect(28 + k * 14, 28, 7, 44);
            }
          else if (i === 6) {
            q.beginPath();
            q.arc(40, 62, 9, 0, 7);
            q.moveTo(77, 62);
            q.arc(68, 62, 9, 0, 7);
            q.moveTo(45, 54);
            q.lineTo(68, 26);
            q.moveTo(63, 54);
            q.lineTo(40, 26);
            q.stroke();
          } else
            for (let k = 0; k < 3; k++) {
              q.fillStyle = ['#ffe95e', '#f2a4bd', '#a8dcd0'][k];
              q.fillRect(26 + k * 14, 30 + k * 7, 30, 28);
            }
        },
      ]),
  );
  const at = new Atlas({
    n0: [0, 0, 512, 80, name('CROSS SECTION', 'sandwiches, soup, salad', '#2f5d50', '#fff6e0')],
    n1: [512, 0, 512, 80, name('HALF TIMBER', 'western and Japanese kitchen, small bar', '#2a2320', '#ffcf8a')],
    n2: [0, 80, 512, 80, name('DRIP EDGE', 'coffee corner', '#e9dcc3', '#3a2a1e')],
    n3: [512, 80, 512, 80, name('LATE MART', 'snacks, stationery, open till 2 am', '#e2502e', '#ffffff')],
    m0: [
      0,
      160,
      512,
      160,
      board(
        'SANDWICHES',
        'all day',
        '#2f5d50',
        '#fff6e0',
        [
          ['Egg mayo', '4.20'],
          ['Tuna melt', '5.80'],
          ['Chicken pesto', '6.50'],
          ['Smoked duck', '7.20'],
          ['Pumpkin soup', '3.80'],
          ['Caesar salad', '6.00'],
          ['Banana loaf', '3.00'],
          ['After 6 pm', '-50%'],
        ],
        ['#e2b45a', '#7fae4a', '#f5e6c0', '#c4472a'],
      ),
    ],
    m1: [
      512,
      160,
      512,
      160,
      board(
        'KITCHEN',
        'till 10 pm',
        '#2a2320',
        '#ffcf8a',
        [
          ['Chicken katsu don', '9.80'],
          ['Salmon don', '12.00'],
          ['Curry udon', '9.50'],
          ['Beef burger', '11.00'],
          ['Aglio olio', '8.50'],
          ['Gyoza, 6 pcs', '5.50'],
          ['Truffle fries', '7.00'],
          ['Ginger ale', '3.50'],
        ],
        ['#d8a03c', '#e8763a', '#f3ead2', '#6f9e48'],
      ),
    ],
    m2: [
      0,
      320,
      512,
      160,
      board(
        'COFFEE',
        'hot / iced',
        '#e9dcc3',
        '#3a2a1e',
        [
          ['Espresso', '2.80'],
          ['Long black', '3.20'],
          ['Flat white', '4.20'],
          ['Latte', '4.40'],
          ['Iced mocha', '5.20'],
          ['Oat milk', '+0.80'],
          ['Croissant', '3.60'],
          ['Own cup', '-0.50'],
        ],
        ['#5b3520', '#c98a4a', '#e8cfa0', '#3a2013'],
      ),
    ],
    e0: [512, 320, 160, 240, easel('Today', ['Tuna melt', '+ soup', '$8.50', ''], 'crusts are load-bearing')],
    e1: [672, 320, 160, 240, easel('Lunch set', ['Katsu don', 'miso soup', 'green tea', '$10.90'], '11 to 2.30')],
    e2: [832, 320, 160, 240, easel('Coffee', ['is just', 'warm', 'courage'], '10th cup is free')],
    price: [
      0,
      480,
      256,
      48,
      (q, w, h) => {
        q.fillStyle = '#fff';
        q.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          q.fillStyle = i % 2 ? '#ffe04a' : '#fff';
          q.fillRect(i * 43 + 2, 4, 39, 40);
          text(q, ['1.80', '2.90', '0.90', '3.50', '1.20', '4.60'][i], i * 43 + 21, 26, 15, '#c23a22', 800, 'center');
        }
      },
    ],
    open: [
      256,
      480,
      128,
      64,
      (q, w, h) => {
        q.fillStyle = '#141414';
        q.fillRect(0, 0, w, h);
        text(q, 'OPEN', 64, 34, 40, '#ff5a6e', 800, 'center');
      },
    ],
    glue: [
      384,
      480,
      128,
      80,
      (q, w, h) => {
        q.fillStyle = '#ffd84a';
        q.fillRect(0, 0, w, h);
        text(q, 'GLUE', 64, 28, 34, '#1c1c1c', 800, 'center');
        text(q, 'last few, max 2', 64, 60, 15, '#1c1c1c', 700, 'center', 118);
      },
    ],
    ...PACKS,
    ...TOOLS,
    art: [
      0,
      560,
      256,
      160,
      (q, w, h) => {
        q.fillStyle = '#f2ede0';
        q.fillRect(0, 0, w, h);
        q.strokeStyle = '#2a2320';
        q.lineWidth = 3;
        q.strokeRect(24, 40, 208, 96);
        for (let i = 1; i < 6; i++) {
          q.beginPath();
          q.moveTo(24 + i * 35, 40);
          q.lineTo(24 + i * 35, 136);
          q.stroke();
        }
        q.beginPath();
        q.moveTo(10, 40);
        q.lineTo(128, 8);
        q.lineTo(246, 40);
        q.stroke();
        q.fillStyle = '#d9674a';
        q.fillRect(95, 78, 33, 58);
      },
    ],
    white: [980, 980, 40, 40],
  });
  const pic = (k, u, y, v, w, h, back = 0, m = 1, tilt = 0) => {
      const [x, z] = f.at(u, v);
      at.quad(k, x, Y + y, z, w, h, f.h + back, m, tilt);
    },
    glow = (c, u, y, v, w, h, d) => {
      const [x, z] = f.at(u, v);
      at.glow(c, x, Y + y, z, w, h, d, f.h);
    };
  // ---- shell: one long hall, a lane behind the glass, units behind it
  const E = 44.7,
    U = [0.2, 13.5, 27, 36.8, E];
  poly(s, '#d8d6cf', f.poly(0.1, E, 0.1, BK), Y);
  poly(b, '#d7a469', f.poly(0.2, 13.4, 2.4, BK), Y + 0.006);
  poly(b, '#a9774b', f.poly(13.6, 26.9, 2.4, BK), Y + 0.006);
  for (let v = 2.4, i = 0; v < BK - 0.1; v += 0.36, i++)
    if (i % 2) {
      poly(b, '#cd985d', f.poly(0.2, 13.4, v, v + 0.36), Y + 0.009);
      poly(b, '#9b6b41', f.poly(13.6, 26.9, v, v + 0.36), Y + 0.009);
    }
  poly(s, '#ecebe4', f.poly(0.1, E, 0.3, BK), Y + H, true);
  poly(b, '#8b8d8c', f.poly(0.1, E, 0.3, BK), Y + H + 0.05);
  bx(WHITE, E / 2, 0, BK + 0.06, E, H, 0.14);
  block(E / 2, BK + 0.06, E, 0.2, H, true);
  for (const u of [0.12, E]) {
    bx(WHITE, u, 0, 5.1, 0.12, H, 9.1);
    block(u, 5.1, 0.2, 9.1, H, true);
  }
  for (const [i, c] of [
    [1, '#2f5d50'],
    [2, '#8a6547'],
  ]) {
    bx(c, U[i], 0, 6.1, 0.14, H, 7);
    block(U[i], 6.1, 0.2, 7, H, true);
  }
  tile('#e6ece6', 6.8, 0, BK - 0.03, 13, 3.1, 0.06);
  tile('#4a5a58', 20.2, 0, BK - 0.03, 13.2, 3.1, 0.06);
  tile('#d9b48a', 31.9, 0, BK - 0.03, 9.6, 3.1, 0.06);
  // names, seen through the glass from the learning spine
  [
    [6.9, 'n0', 5.4],
    [20.2, 'n1', 5.4],
    [31.2, 'n2', 4.2],
    [40.8, 'n3', 5],
  ].forEach(([u, k, w]) => {
    bx(DARK, u, 3.05, 1.2, w + 0.12, 0.92, 0.1);
    pic(k, u, 3.51, 1.14, w, w * 0.156, PI);
    pic(k, u, 3.51, 1.26, w, w * 0.156);
    for (const q of [-1, 1]) bar(STEEL, [u + q * w * 0.4, 3.97, 1.2], [u + q * w * 0.4, 3.9, 1.2], 0.015);
  });
  // ---- counters
  const counter = (u, w, front, v = 6.6, menu) => {
      tile(front, u, 0, v, w, 1.0, 0.66);
      bx('#f6f4ee', u, 1.0, v - 0.02, w + 0.06, 0.05, 0.78);
      block(u, v, w, 0.76, 1.3);
      shade(u, v, w, 0.66, 0.3, 0.3);
      bx('#d0d3d2', u, 0, BK - 0.4, w, 0.9, 0.6);
      bx('#eceae4', u, 0.9, BK - 0.4, w + 0.04, 0.04, 0.64);
      block(u, BK - 0.4, w, 0.7, 1);
      if (menu) {
        bx(DARK, u, 2.52, v + 0.1, 4.5, 1.42, 0.08);
        pic(menu, u, 3.23, v + 0.05, 4.36, 1.36, PI);
        for (const q of [-1, 1]) bar(DARK, [u + q * 2, 3.9, v + 0.1], [u + q * 2, 4, v + 0.1], 0.02);
      }
    },
    vitrine = (u, w, v = 6.45) => {
      pane(u - w / 2, v - 0.2, u + w / 2, v - 0.2, 1.05, 1.5, 0.14);
      pane(u - w / 2, v - 0.2, u - w / 2, v + 0.25, 1.05, 1.5);
      pane(u + w / 2, v - 0.2, u + w / 2, v + 0.25, 1.05, 1.5);
      bx('#e9e6dc', u, 1.5, v + 0.03, w + 0.04, 0.025, 0.5);
      glow('#ffe9b8', u, 1.48, v - 0.1, w - 0.1, 0.015, 0.04);
    },
    pend = (u, v, y = 2.35, c = '#2f3335', r = 0.17) => {
      cy(DARK, u, y + 0.2, v, 0.006, H - y - 0.2, 0.006, 4);
      cy(c, u, y, v, r, 0.2, r * 0.35, 14);
      const [x, z] = f.at(u, v);
      at.glow('#ffe0a0', x, Y + y + 0.01, z, r, 0.02, r);
    };
  counter(6.6, 7.4, '#2f6b5a', 6.6, 'm0');
  vitrine(5, 3.6);
  const FD = ['#e2b45a', '#f5e6c0', '#c98a4a', '#e8cfa0'];
  for (let i = 0; i < 9; i++) {
    bx(FD[i % 4], 3.45 + i * 0.38, 1.06, 6.4, 0.24, 0.05, 0.22, 0.2);
    bx(['#7fae4a', '#c4472a', '#f7e27a'][i % 3], 3.45 + i * 0.38, 1.11, 6.4, 0.25, 0.025, 0.23, 0.2);
    bx(FD[i % 4], 3.45 + i * 0.38, 1.135, 6.4, 0.24, 0.045, 0.22, 0.2);
  }
  bx('#2e3234', 8.9, 1.05, 6.5, 0.32, 0.3, 0.05, 0, 0.3);
  cy('#c9ced0', 7.6, 1.05, 6.6, 0.17, 0.26, 0.17, 14);
  cy('#d98a2e', 7.6, 1.31, 6.6, 0.15, 0.02, 0.15, 14);
  for (let i = 0; i < 5; i++) cy(['#c98a4a', '#e8cfa0'][i % 2], 4 + i * 0.5, 0.95, BK - 0.4, 0.11, 0.1, 0.09, 8);
  bx(WOOD, 6.6, 1.65, BK - 0.2, 6.4, 0.04, 0.3);
  for (let i = 0; i < 14; i++)
    cy(
      ['#7fae4a', '#c4472a', '#e2b45a', '#5b3520', '#f2efe6'][i % 5],
      3.8 + i * 0.43,
      1.69,
      BK - 0.2,
      0.07,
      0.17 + (i % 3) * 0.05,
      0.06,
      8,
    );
  // half timber: kitchen counter on one side, bar with bottles on the other
  counter(17.1, 5.6, '#7b4b33', 6.6, 'm1');
  for (let i = 0; i < 6; i++) cy('#f3f1ea', 15.2, 1.05 + i * 0.03, 6.55, 0.08, 0.05, 0.12, 12);
  for (let i = 0; i < 3; i++) {
    cy('#26282a', 16.4 + i * 0.5, 1.05, 6.5, 0.1, 0.09, 0.14, 12);
    ad(blob, ['#d8a03c', '#e8763a', '#c98a4a'][i], 16.4 + i * 0.5, 1.14, 6.5, 0, [0.11, 0.04, 0.1]);
  }
  bx(DWOOD, 23.8, 0, 6.6, 4.4, 1.08, 0.5);
  bx('#d8a868', 23.8, 1.08, 6.5, 4.6, 0.06, 0.8);
  block(23.8, 6.55, 4.6, 0.85, 1.4);
  shade(23.8, 6.5, 4.4, 0.6, 0.35);
  for (let y = 0; y < 3; y++) {
    bx(DWOOD, 23.8, 1.15 + y * 0.62, BK - 0.2, 4.4, 0.05, 0.32);
    glow('#ffb45a', 23.8, 1.21 + y * 0.62, BK - 0.05, 4.2, 0.03, 0.02);
    for (let i = 0; i < 20; i++) {
      const k = (i * 7 + y * 3) % 9;
      if (k === 4) continue;
      const c = ['#2f6b45', '#8a4a1e', '#d8c48a', '#3a5a7a', '#b5521f', '#e9e4d2', '#54301e', '#a8c4b0'][k % 8];
      cy(c, 21.8 + i * 0.21, 1.2 + y * 0.62, BK - 0.2, 0.038, 0.24, 0.036, 7);
      cy(c, 21.8 + i * 0.21, 1.44 + y * 0.62, BK - 0.2, 0.014, 0.1, 0.014, 5);
    }
  }
  bx('#d0d3d2', 23.8, 0, BK - 0.4, 4.4, 0.95, 0.6);
  block(23.8, BK - 0.4, 4.4, 0.7, 1);
  for (let i = 0; i < 5; i++) {
    const u = 22 + i * 0.9;
    cy('#2b2622', u, 0.72, 5.75, 0.17, 0.06, 0.17, 14);
    cy(STEEL, u, 0.02, 5.75, 0.025, 0.7, 0.025, 6);
    cy(STEEL, u, 0, 5.75, 0.19, 0.02, 0.19, 14);
    shade(u, 5.75, 0.3, 0.3);
    pend(u, 6.4, 2.2, '#c9963f', 0.12);
  }
  for (let i = 0; i < 7; i++) bx(DWOOD, 14.2 + i * 2, 3.55, 5.9, 0.16, 0.24, 7);
  pic('open', 26.2, 2.4, 1.5, 0.7, 0.35, PI);
  pic('art', 13.62, 2.0, 4.3, 1.5, 0.94, PI / 2);
  pic('art', 13.38, 2.0, 4.6, 1.7, 1.06, -PI / 2);
  pic('art', 26.88, 1.9, 5, 1.7, 1.06, -PI / 2);
  // drip edge: coffee
  counter(31.7, 5, '#c79a6a', 6.4, 'm2');
  bx('#d9dcdc', 30.7, 1.05, 6.5, 0.95, 0.42, 0.5);
  bx('#2b2f31', 30.7, 1.12, 6.83, 0.8, 0.16, 0.16);
  for (const q of [-0.22, 0.22]) {
    cy('#2b2f31', 30.7 + q, 1.18, 6.83, 0.035, 0.05, 0.035, 8);
    bar('#2b2f31', [30.7 + q, 1.2, 6.83], [30.7 + q, 1.18, 7.05], 0.014);
  }
  for (let i = 0; i < 10; i++) cy('#fff', 30.35 + (i % 5) * 0.17, 1.47 + (i > 4 ? 0.07 : 0), 6.45, 0.035, 0.065, 0.045, 8);
  for (const u of [29.7, 29.95]) {
    cy('#2b2f31', u, 1.05, 6.5, 0.07, 0.25, 0.09, 10);
    cy('#6b4a30', u, 1.3, 6.5, 0.06, 0.18, 0.1, 10);
  }
  vitrine(32.7, 1.6, 6.25);
  for (let i = 0; i < 5; i++) ad(blob, i % 2 ? '#c98a4a' : '#e0b060', 32.1 + i * 0.3, 1.11, 6.2, i, [0.11, 0.05, 0.07]);
  for (const u of [30, 31.2, 32.4, 33.6]) pend(u, 5.9, 2.5, '#efe9dc', 0.2);
  bx(WOOD, 31.7, 1.7, BK - 0.2, 4.6, 0.04, 0.3);
  for (let i = 0; i < 11; i++) bx(['#5b3520', '#e9dcc3', '#2f5d50'][i % 3], 29.7 + i * 0.4, 1.74, BK - 0.2, 0.2, 0.32, 0.1);
  // ---- seats
  const COL = ['#f2f0ea', '#2f6b5a', '#ee8434', '#b5cf3e', '#33383b'],
    seat = (u, v, r, k) => {
      const [x, z] = f.at(u, v);
      ch.push([x, Y, z, f.h + r, k]);
      return { at: [x, 0.03, z], h: f.h + r, pose: 'sit', seat: 0.47 };
    },
    round = (u, v, k, n = 2, a0 = PI / 2, c = '#d8a868', r = 0.36) => {
      cy(c, u, 0.71, v, r, 0.035, r, 22);
      cy(DARK, u, 0, v, 0.035, 0.71, 0.035, 8);
      cy(DARK, u, 0, v, 0.22, 0.025, 0.2, 14);
      const [x, z] = f.at(u, v);
      ctx.disc(x, z, r, 0, 0.75);
      shade(u, v, r * 1.7, r * 1.7, 0.26, 0.3);
      return Array.from({ length: n }, (_, i) => {
        const a = a0 + (i * 2 * PI) / n;
        return seat(u + Math.sin(a) * (r + 0.3), v + Math.cos(a) * (r + 0.3), a + PI, k);
      });
    };
  const S0 = [
      [2.3, 3.6],
      [2.3, 5.6],
      [5.3, 3.7],
      [11.7, 3.7],
      [11.7, 5.8],
    ].map(([u, v], i) => round(u, v, i % 2 ? 0 : 1)),
    S2 = [
      [29.2, 3.6],
      [31.4, 3.6],
      [33.6, 3.6],
    ].map(([u, v]) => round(u, v, 2, 2));
  const S1 = [];
  for (const u of [15.6, 18.4]) {
    ad(top(0.8, 1.2, 0.05), '#b98350', u, 0.71, 3.9);
    bx(DARK, u, 0, 3.9, 0.07, 0.71, 0.07);
    bx(DARK, u, 0, 3.9, 0.5, 0.03, 0.5);
    block(u, 3.9, 0.8, 1.2, 0.75);
    shade(u, 3.9, 1.3, 1.2);
    for (const q of [-1, 1]) for (const d of [-0.3, 0.3]) S1.push(seat(u + q * 0.65, 3.9 + d, q > 0 ? -PI / 2 : PI / 2, 4));
    bx('#26282a', u, 0.745, 3.9, 0.36, 0.015, 0.26);
    cy('#7b3a22', u + 0.02, 0.76, 3.9, 0.08, 0.06, 0.12, 12);
  }
  // outside tables on the learning spine
  const OUT = [
    [4.6, -3.4, 3],
    [12.2, -3.2, 0],
    [17.4, -3.4, 2],
    [26, -3.3, 3],
    [29.8, -3.4, 2],
  ].map(([u, v, k]) => round(u, v, k, 3, 0.6, '#f3f2ec', 0.42));
  cy('#fff', 17.3, 0.745, -3.4, 0.04, 0.08, 0.048, 8);
  cy('#fff', 4.7, 0.745, -3.5, 0.04, 0.08, 0.048, 8);
  [
    [11.4, 'e0'],
    [24.8, 'e1'],
    [31.8, 'e2'],
  ].forEach(([u, k]) => {
    const v = -1.5;
    for (const q of [-1, 1]) {
      bar('#b98a58', [u + q * 0.3, 0, v - 0.28], [u + q * 0.26, 1.35, v], 0.02, 5);
      bar('#b98a58', [u + q * 0.3, 0, v + 0.3], [u + q * 0.26, 1.35, v], 0.02, 5);
    }
    pic(k, u, 0.78, v - 0.145, 0.66, 0.99, PI, 0.92, -0.2);
    shade(u, v, 0.5, 0.5, 0.2, 0.2);
    block(u, v, 0.6, 0.6, 1.2);
  });
  // ---- minimart: glass box with a door, shelves, fridge, stationery wall, till
  const u0 = U[3];
  pane(u0, 2.3, 38, 2.3, 0.05, 2.9, 0.1);
  pane(40.4, 2.3, E, 2.3, 0.05, 2.9, 0.1);
  pane(u0, 2.3, u0, BK, 0.05, 2.9, 0.1);
  block((u0 + 38) / 2, 2.3, 38 - u0, 0.12, 2.9, true);
  block((40.4 + E) / 2, 2.3, E - 40.4, 0.12, 2.9, true);
  block(u0, 6, 0.12, 7.4, 2.9, true);
  for (const [a, v] of [
    [u0, 2.3],
    [38, 2.3],
    [40.4, 2.3],
    [42.5, 2.3],
    [u0, 4.8],
    [u0, 7.2],
  ])
    bx('#e2502e', a, 0, v, 0.07, 2.9, 0.07);
  bx('#e2502e', (u0 + E) / 2, 2.85, 2.3, E - u0, 0.2, 0.1);
  bx('#e2502e', u0, 2.85, 6, 0.1, 0.2, 7.3);
  bx(WHITE, (u0 + E) / 2, 3.05, 2.3, E - u0, H - 3.05, 0.08);
  const PK = ['#e2502e', '#ffd84a', '#3f8fd0', '#7fae4a', '#d8456b', '#f2efe6', '#8a5ab0', '#ee8434', '#2b8c8c'],
    goods = (u, q, y, v0, v1) => {
      // one shelf, one side: runs of the same pack, some gaps, some pulled to the front
      for (let v = v0 + 0.11, i = 0, n = 0, left = 0; v < v1 - 0.06; i++) {
        if (left-- <= 0) {
          n = (y * 5 + i * 3 + (q > 0 ? 7 : 2)) % 16;
          left = 1 + ((i + y * 2) % 3);
        }
        const [, , c, , sh] = GOODS[n],
          e = 0.185 + ((i * 7 + y) % 4) * 0.008,
          Y0 = 0.166 + y * 0.36,
          w = sh === 'cup' || sh === 'tin' ? 0.13 : sh === 'bag' ? 0.19 : 0.155,
          h = { bag: 0.25, box: 0.21, tin: 0.2, cup: 0.125 }[sh];
        v += w / 2;
        if ((i * 5 + y * 3 + (q > 0)) % 11 === 4) {
          v += w / 2 + 0.01;
          continue;
        }
        const a = q > 0 ? PI / 2 : -PI / 2,
          d = (((i * 3) % 5) - 2) * 0.02;
        for (let r = 0; r < (sh === 'cup' ? 2 : 1); r++) {
          const yy = Y0 + r * 0.127;
          if (sh === 'cup')
            (cy(c, u + q * (e + 0.05), yy, v, 0.045, h - 0.01, 0.06, 8),
              cy('#f4f1e6', u + q * (e + 0.05), yy + h - 0.012, v, 0.062, 0.01, 0.062, 8));
          else if (sh === 'tin')
            (cy(c, u + q * (e + 0.05), yy, v, 0.06, h, 0.06, 10), cy('#d9dcda', u + q * (e + 0.05), yy + h, v, 0.055, 0.008, 0.055, 10));
          else
            bx(
              c,
              u + q * (e + (sh === 'bag' ? 0.03 : 0)),
              yy,
              v,
              sh === 'bag' ? 0.085 : 0.2,
              h,
              w - 0.012,
              d,
              0,
              sh === 'bag' ? q * 0.1 : 0,
            );
          const f0 = sh === 'cup' ? 0.112 : sh === 'tin' ? 0.113 : sh === 'bag' ? 0.078 : 0.104;
          pic(
            'k' + n,
            u + q * (e + f0),
            yy + h / 2,
            v,
            sh === 'cup' || sh === 'tin' ? 0.075 : w - 0.014,
            h * (sh === 'cup' ? 0.8 : 0.97),
            a - d * 0,
            0.9,
            sh === 'bag' ? -0.1 : 0,
          );
        }
        v += w / 2 + 0.006;
      }
    },
    gond = (u, v0, v1) => {
      const L = v1 - v0,
        m = (v0 + v1) / 2;
      bx('#e6e7e4', u, 0, m, 0.06, 1.55, L);
      bx('#d4d7d5', u, 0, m, 0.8, 0.12, L);
      for (let y = 0; y < 4; y++) {
        bx('#eceeeb', u, 0.14 + y * 0.36, m, 0.76, 0.025, L);
        for (const q of [-1, 1]) goods(u, q, y, v0, v1);
      }
      for (const q of [-1, 1])
        for (let y = 0; y < 4; y++) pic('price', u + q * 0.385, 0.15 + y * 0.36, m, L, 0.055, q > 0 ? PI / 2 : -PI / 2);
      block(u, m, 0.8, L, 1.55);
      shade(u, m, 0.76, L, 0.3);
    };
  gond(39.2, 5.2, 8.2);
  gond(41.6, 4.6, 8.2);
  bx('#2b2f31', 43.95, 0, 7.4, 1.2, 2.2, 3.6);
  block(43.95, 7.4, 1.3, 3.6, 2.2, false);
  for (let y = 0; y < 5; y++) {
    glow('#eaf7ff', 43.33, 0.5 + y * 0.38, 7.4, 0.012, 0.02, 3.4);
    for (let i = 0; i < 26; i++) {
      const c = PK[((i >> 1) * 2 + y * 3) % 9];
      if (y > 2) {
        cy(c, 43.3, 0.16 + y * 0.38, 5.75 + i * 0.13, 0.036, 0.15, 0.036, 7);
        cy('#d9dcda', 43.3, 0.31 + y * 0.38, 5.75 + i * 0.13, 0.033, 0.008, 0.03, 7);
      } else {
        cy(c, 43.3, 0.16 + y * 0.38, 5.75 + i * 0.13, 0.04, 0.18, 0.036, 7);
        cy(PK[(i + y) % 9], 43.3, 0.34 + y * 0.38, 5.75 + i * 0.13, 0.016, 0.055, 0.014, 5);
      }
    }
  }
  pane(43.2, 5.6, 43.2, 9.2, 0.08, 2.1, 0.16);
  for (const v of [5.6, 6.8, 8, 9.2]) bx('#c9ced0', 43.2, 0.05, v, 0.04, 2.1, 0.05);
  bx('#cdb48c', 40, 0.4, BK - 0.05, 5.6, 2.2, 0.05);
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 17; i++) {
      const n = (r * 5 + (i >> 1) * 2) % 9;
      if ((i * 7 + r * 3) % 13 === 5) continue;
      bx('#f4f3ee', 37.5 + i * 0.32, 0.56 + r * 0.38, BK - 0.1, 0.25, 0.3, 0.03, 0, 0, (((i * 5 + r) % 5) - 2) * 0.015);
      pic('t' + n, 37.5 + i * 0.32, 0.71 + r * 0.38, BK - 0.12, 0.25, 0.3, PI, 0.92);
      bx('#c9ced0', 37.5 + i * 0.32, 0.87 + r * 0.38, BK - 0.13, 0.012, 0.012, 0.12);
    }
  pic('glue', 38.4, 2.93, BK - 0.09, 0.9, 0.56, PI);
  bx('#e2502e', 43.2, 0, 3.6, 1.9, 0.95, 0.6);
  bx('#f6f4ee', 43.2, 0.95, 3.6, 2, 0.04, 0.7);
  block(43.2, 3.6, 2, 0.7, 1.2);
  shade(43.2, 3.6, 1.9, 0.6);
  bx('#2b2f31', 42.9, 0.99, 3.65, 0.34, 0.28, 0.06, 0, -0.2);
  glow('#bfe6ff', 42.9, 1.14, 3.6, 0.28, 0.17, 0.02);
  for (let i = 0; i < 8; i++) bx(PK[i], 43.4 + (i % 4) * 0.13, 0.99, 3.42 + (i >> 2) * 0.12, 0.1, 0.07, 0.1);
  // ---- light
  for (const [u, v, w] of [
    [7, 5, 4],
    [10.5, 5, 2.4],
    [40, 4.2, 5],
    [40, 7, 5],
    [31.7, 7.8, 4],
    [17, 7.9, 4],
    [6.6, 7.9, 6],
  ])
    glow('#fff9ec', u, H - 0.05, v, w, 0.04, 0.09);
  for (let u = 2; u < E; u += 3.2) glow('#fff9ec', u, H - 0.04, 1.8, 0.16, 0.03, 0.16);
  const l0 = ctx.lamps.length;
  for (const [u, v, p, c] of [
    [7, 4.6, 26, '#fff0d6'],
    [17, 4.6, 15, '#ffdcb4'],
    [23.6, 5, 13, '#ffcf9c'],
    [31.6, 4.6, 22, '#ffe2b8'],
    [40.6, 5, 28, '#f4f8ff'],
  ]) {
    const [x, z] = f.at(u, v);
    ctx.lamp(x, 3.4, z, p, 11, c, 0.8);
  }
  const lamps = ctx.lamps.slice(l0),
    P0 = lamps.map((l) => l.power);
  const bounce = { value: 0 },
    mesh = b.mesh(indoor(painted({}, 0.45), { fill: bounce }), false);
  (ctx.onNight ??= []).push((n) => {
    bounce.value = 0.03 + n * 0.2;
  });
  g.add(mesh, s.mesh(indoor(surfaces(f.h, 0.24), { fill: bounce }), false));
  const signs = at.mesh();
  g.add(signs, cl.mesh(), chairs(ch, COL, bounce), pr);
  pr.castShadow = false;
  pr.visible = false;
  (ctx.onNight ??= []).push((n, h) => {
    const k = h % 24,
      on = k > 6.5 || k < 2;
    signs.material.color.setScalar(on ? 1 : 0.3);
    lamps.forEach(
      (l, i) =>
        (l.power = P0[i] * (i === 4 ? (on ? 1 : 0.3) : i === 1 || i === 2 ? (k > 10 && k < 22.5 ? 1 : 0.2) : k > 7 && k < 19.5 ? 1 : 0.25)),
    );
  });
  const mid = f.at(22, 4);
  ctx.room(g, mid[0], 0, mid[1], 48, 4.8);
  ctx.floor(f.poly(0.2, E, 0.4, BK), 0.02, { ceil: H, name: 'Food row' });

  // ================================================================ things to do
  const sAt = (u, v) => {
      const [x, z] = f.at(u, v);
      return [x, 0.03, z];
    },
    pay = (api, c) => {
      if (api.S.cash >= c) {
        api.fx({ cash: -c });
        return true;
      }
      api.sfx('bad');
      api.toast('Card declined, in front of three classmates.');
      return false;
    },
    xz = (u, v) => f.at(u, v);
  ctx.spot({
    id: 'mart',
    at: sAt(39.2, 4.3),
    r: 2,
    text: 'Shop at Late Mart',
    when: (h) => (h >= 7.5 && h < 26 ? true : 'Late Mart is closed. Even it must sleep.'),
    act: async (api) => {
      const late = api.hour >= 22.5;
      for (;;) {
        const w = await api.ask(
          'Late Mart',
          late
            ? 'It is that hour. Everybody in here is holding glue, noodles, or both. You nod at them. They nod back.'
            : 'Two aisles: snacks on the left, things you forgot for studio on the right.',
          [
            ['Clear glue, $2.90', 'g'],
            ['Cup noodles, $1.80', 'n'],
            ['Penknife blades, $3.50', 'b'],
            ['Seaweed snack, $1.20', 's'],
            ['That is all', 0],
          ].map(([t, v]) => [t.replace('Clear glue', late ? 'Glue, one of the last two' : 'Model glue'), v]),
        );
        if (!w) return;
        if (!pay(api, { g: 2.9, n: 1.8, b: 3.5, s: 1.2 }[w])) return;
        api.sfx('drop');
        const [x, z] = xz(43.7, 3.55);
        pr.set('buy' + w, [
          [
            x + { g: 0, n: 0.12, b: -0.12, s: 0.22 }[w],
            Y + 0.99,
            z - 0.1,
            { g: 0.04, n: 0.1, b: 0.05, s: 0.12 }[w],
            { g: 0.16, n: 0.12, b: 0.02, s: 0.17 }[w],
            { g: 0.04, n: 0.1, b: 0.1, s: 0.03 }[w],
            0.3,
            { g: '#ffd84a', n: '#d8456b', b: '#3f8fd0', s: '#2f6b45' }[w],
          ],
        ]);
        if (w === 'n') api.flag('noodles', 1);
        if (w === 'g') api.flag('glue', 1);
        api.fx({ sanity: { g: 4, n: 3, b: 3, s: 2 }[w], energy: w === 's' ? 3 : 0 });
        api.pass(2, false);
        api.toast(
          {
            g: late
              ? 'Glue at this hour. The cashier does not ask. She has seen worse.'
              : 'Glue. You own four of these already, all of them missing.',
            n: 'Cup noodles. Eat them on the canteen balcony when it is dark.',
            b: 'A fresh blade. The whole week looks sharper.',
            s: 'Gone before the receipt has printed.',
          }[w],
          4.2,
        );
      }
    },
  });
  ctx.spot({
    id: 'sandwich',
    at: sAt(6.6, 5.7),
    r: 1.9,
    text: 'Order at Cross Section',
    when: (h) => (h >= 8 && h < 19 ? true : 'Cross Section is closed. The bread is asleep.'),
    act: async (api) => {
      const half = api.hour >= 18,
        k = half ? 0.5 : 1,
        m = (c) => '$' + (c * k).toFixed(2),
        w = await api.ask(
          'Cross Section',
          half
            ? 'After six, everything is half price. This is why there are eleven of you here.'
            : 'Cut straight or diagonal? They always ask. It matters more than you think.',
          [
            ['Tuna melt, diagonal, ' + m(5.8), 0],
            ['Egg mayo, straight, ' + m(4.2), 1],
            ['Pumpkin soup, ' + m(3.8), 2],
            ['Not today', -1],
          ],
        );
      if (w < 0 || !pay(api, [5.8, 4.2, 3.8][w] * k)) return;
      api.sfx('snap');
      await api.fade(() => api.pass(15, false));
      api.fx(
        [
          { energy: 16, sanity: 7 },
          { energy: 13, sanity: 5 },
          { energy: 9, sanity: 8 },
        ][w],
      );
      api.toast(
        [
          'A clean cut at 45 degrees. You photograph the layers for reference.',
          'Bread, egg, bread. Honest construction.',
          'Orange, warm, no corners. A break from everything you do.',
        ][w],
        4.5,
      );
    },
  });
  let stamps = 0;
  ctx.spot({
    id: 'flatwhite',
    at: sAt(31.4, 5.5),
    r: 1.9,
    text: 'Coffee at Drip Edge',
    when: (h) => (h >= 8 && h < 18 ? true : 'Drip Edge is closed. The canteen uncle opens at 7.'),
    act: async (api) => {
      stamps = api.flag('stamps') ?? 0;
      const free = stamps >= 9,
        w = await api.ask(
          'Drip Edge',
          free
            ? 'Your card is full. This one is free. Choose well.'
            : `Flat white is $4.20. The canteen kopi is $1.10. You both know this. Stamps on your card: ${stamps}.`,
          [
            ['Flat white', 1],
            ['Own cup, 50 cents off', 2],
            ['Go upstairs for kopi', 0],
          ],
        );
      if (!w) {
        api.toast('Loyalty. Uncle Lim would be proud, but he would never say it.');
        return;
      }
      if (!free && !pay(api, w === 2 ? 3.7 : 4.2)) return;
      api.flag('stamps', free ? 0 : stamps + 1);
      const [x, z] = xz(31.2, 6.2);
      for (let i = 0; i < 3; i++) {
        api.sfx('zap');
        await new Promise((r) => setTimeout(r, 280));
      }
      pr.set('coffee', [[x, Y + 1.05, z, 0.08, 0.09, 0.08, 0.2, w === 2 ? '#3a8fa3' : '#ffffff']]);
      api.sfx('good');
      api.pass(8, false);
      api.fx({ energy: 14, sanity: 5 });
      api.toast(
        w === 2
          ? 'Your own cup, still with a pencil shaving inside. It adds body.'
          : pick(['There is a fern in the foam. Or a plan of a stadium.', 'Hot, small, gone. Your hands stop shaking, then start again.']),
        4.5,
      );
    },
  });
  ctx.spot({
    id: 'katsu',
    at: sAt(17.1, 5.7),
    r: 1.9,
    text: 'Eat at Half Timber',
    when: (h) => (h >= 11 && h < 22 ? true : 'Half Timber opens at 11.'),
    act: async (api) => {
      const w = await api.ask('Half Timber', 'The prices are "internship allowance" prices. It smells very good.', [
        ['Katsu don, $9.80', 0],
        ['Split truffle fries, $3.50', 1],
        ['Only smell it, free', 2],
      ]);
      if (w === 2) {
        gain(api, 'smell', { sanity: 1 });
        api.toast('Free sample of the air. Thank you.');
        return;
      }
      if (!pay(api, [9.8, 3.5][w])) return;
      api.sfx('drop');
      await api.fade(() => api.pass(w ? 20 : 40, false));
      api.fx(w ? { energy: 9, sanity: 9 } : { energy: 28, sanity: 10 });
      api.toast(
        w ? 'You split the last fry with a penknife. Fair is fair.' : 'Crispy even under the egg. You ask the chef how. He says "respect".',
        4.5,
      );
    },
  });
  ctx.spot({
    id: 'bar',
    at: sAt(23.8, 5.3),
    r: 1.6,
    text: 'Sit at the small bar',
    when: (h) => (h >= 17 && h < 22.5 ? true : 'The bar side starts at 5 pm.'),
    act: async (api) => {
      const w = await api.ask('Kenji, behind the bar', 'Long day or long week?', [
        ['Ginger ale, $3.50', 0],
        ['Tap water and a chat', 1],
        ['It is a long degree', 2],
      ]);
      if (w === 0 && !pay(api, 3.5)) return;
      const [x, z] = xz(23.8, 6.3);
      pr.set('glass', [[x, Y + 1.14, z, 0.07, 0.14, 0.07, 0.2, w ? '#dff1f5' : '#e2b45a']]);
      api.sfx('ok');
      await api.fade(() => api.pass(25, false));
      const fx = { energy: w ? 2 : 5, sanity: [12, 8, 10][w] };
      if (w) gain(api, 'bar', fx);
      else api.fx(fx);
      api.toast(
        [
          'Bubbles, ice, one slice of lime. Nobody mentions massing.',
          'He studied architecture too, for two years. "I still design things. They are just smaller."',
          'He puts a bowl of peanuts in front of you. No charge for degree students.',
        ][w],
        5,
      );
    },
  });
  let rubbed = 0;
  ctx.spot({
    id: 'easel',
    at: sAt(11.4, -2.2),
    r: 1.6,
    text: 'Read the chalkboard',
    act: async (api) => {
      const w = await api.ask(
        'Chalkboard',
        'Today: tuna melt and soup, $8.50. "Crusts are load-bearing." There is a piece of chalk on a string.',
        [
          ['Add a tiny section drawing', 1],
          ['Correct the line weights', 2],
          ['Walk on', 0],
        ],
      );
      if (!w) return;
      const [x, z] = xz(11.4, -1.68);
      rubbed++;
      api.sfx('note');
      pr.set('chalk', [
        [x - 0.12, 0.42, z + 0.04, 0.16, 0.012, 0.012, f.h, '#fff'],
        [x - 0.19, 0.42, z + 0.04, 0.012, 0.12, 0.012, f.h, '#fff'],
        [x - 0.05, 0.42, z + 0.04, 0.012, 0.12, 0.012, f.h, '#fff'],
        [x - 0.12, 0.54, z + 0.03, 0.2, 0.014, 0.012, f.h, '#ffe08a'],
        [x + 0.1, 0.42, z + 0.04, 0.02, 0.07, 0.012, f.h, '#ffe08a'],
      ]);
      gain(api, 'easel', { sanity: 4 });
      api.toast(
        w === 1
          ? 'A sandwich at 1:2, with a scale figure. It stays there all week.'
          : 'Cut line thick, crumbs thin. The barista watches you and says nothing.',
        4.5,
      );
    },
  });
  ctx.spot({
    id: 'spine',
    at: sAt(17.4, -4.4),
    r: 1.7,
    text: 'Watch the learning spine',
    act: async (api) => {
      api.sfx('tick');
      await api.fade(() => api.pass(10, false));
      gain(api, 'spine', { sanity: 5, energy: 2 });
      api.toast(
        api.hour < 18
          ? pick([
              'Two people carry a plywood sheet. They disagree about left.',
              'Somebody runs for a 9 am at 9.12. You wish them well.',
              'A robot dog goes past, followed by six worried engineers.',
            ])
          : 'The lights of building 1 come on floor by floor. Level 5 never went off.',
        4.8,
      );
    },
  });
  // ================================================================ people
  const man = (o) => ctx.person(o),
    st = (u, v, r = 0) => ({ at: sAt(u, v), h: f.h + r });
  man({
    ...st(7.2, 7.5, PI),
    look: { like: 8, sex: 'f', hair: 'bun', bag: null, apron: '#2f5d50' },
    name: 'Sue, Cross Section',
    hours: [8, 19.2],
    lines: [
      'Diagonal is the same amount of bread. People do not believe me.',
      'Half price at six. The queue starts at 5.40.',
      'You want it toasted? You look like you want it toasted.',
      'One student brought a scale ruler to check the baguette.',
      'The architects take the crusts off and then use them.',
    ],
  });
  man({
    ...st(17.3, 7.6, PI),
    look: { like: 'cook1', sex: 'm' },
    name: 'Chef Ray',
    hours: [11, 22],
    lines: [
      'Katsu, eight minutes. Good things are not a lunch break.',
      'No, I cannot plate it "more minimal".',
      'Friday after crit, everybody orders curry. I prepare double.',
      'Somebody asked if the beams are real timber. They are real beams.',
    ],
  });
  man({
    ...st(23.6, 7.5, PI),
    look: { like: 20, sex: 'm', hair: 'swept', top: 'shirt', topC: '#26282c', bag: null, apron: '#5a3b28' },
    name: 'Kenji',
    hours: [17, 22.6],
    lines: [
      'Bar opens at five. Problems open earlier.',
      'Ginger ale is the most honest drink here.',
      'If you cry on the counter, please use a coaster.',
      'The last group stayed till ten to choose a font.',
    ],
  });
  man({
    ...st(31.7, 7.3, PI),
    look: { like: 12, sex: 'f', hair: 'pony', bag: null, apron: '#7c5333' },
    name: 'Amelia, Drip Edge',
    hours: [8, 18],
    lines: [
      'The drip edge is under the sill. So the water lets go. That is the whole name.',
      'Double shot? You had one at nine. And at eleven.',
      'Own cup is fifty cents off. A beaker is not a cup, please.',
      'I can draw a swan, a leaf, or a retaining wall.',
    ],
  });
  man({
    ...st(43.3, 4.5, PI),
    look: 'auntie5',
    name: 'Auntie Pat, Late Mart',
    hours: [7.5, 26],
    lines: ['Glue behind there. No, the other behind.', 'After midnight only three kinds of people: guard, coder, architect.'],
    talk: async (api) => {
      const late = api.hour >= 22.5;
      if (!late) {
        await api.ask(
          'Auntie Pat',
          pick([
            'Glue I order forty tubes. Two days finish. What are you all sticking?',
            'Eh, blades I must ask for your card. Not my rule. Okay, it is my rule.',
            'You come back at midnight also, I know. See you later.',
          ]),
        );
        return;
      }
      const w = await api.ask('Auntie Pat', 'Midnight already. Glue again? You ate dinner or not?', [
        ['Glue is for the model', 0],
        ['Noodles count as dinner', 1],
        ['You also still here, Auntie', 2],
      ]);
      await api.ask(
        'Auntie Pat',
        [
          'Model can stand by itself for five minutes. You cannot. Take this bun, expire tomorrow anyway.',
          'Count, count. Put an egg. Tomorrow I bring you an egg.',
          'My son was in studio last time, years ago. I got used to the hours. Go, finish, sleep.',
        ][w],
      );
      if (api.flag('pat') !== api.S.week * 10 + api.S.day) {
        api.flag('pat', api.S.week * 10 + api.S.day);
        api.sfx('good');
        api.fx({ energy: w === 0 ? 7 : 2, sanity: 7 });
      }
    },
  });
  man({
    ...st(38.3, 6.6, PI / 2),
    look: { like: 4, sex: 'm', top: 'tee', topC: '#17181b', print: null, bottomC: '#1c1d21', lanyard: false },
    name: 'Zul, year 3',
    hours: [20, 26],
    lines: [
      'I came for glue. I have been looking at biscuits for ten minutes.',
      'The laser slot is at 8 am. If I do not sleep I cannot oversleep.',
      'Do you think instant noodles can hold a cantilever? I am asking seriously.',
      'Buy the big glue. You always need the big glue.',
    ],
  });
  man({
    ...S0[2][1],
    look: { like: 19, sex: 'f', glasses: 'round' },
    name: 'Clara, PhD year 4',
    pose: 'type',
    hours: [9, 18],
    lines: [
      'Year four of three.',
      'My supervisor said "almost". That was in March.',
      'I rent this table by the soup.',
      'You are in second year? Cute. Hydrate.',
    ],
  });
  man({
    ...S1[1],
    look: { like: 10, sex: 'm' },
    name: 'Marcus',
    hours: [12, 21],
    lines: [
      'Internship pay came in. Today I am a katsu person.',
      'Tomorrow I am a plain rice person again.',
      'We are celebrating. The model survived the bus.',
      'He said our plan is "legible". We ordered dessert.',
    ],
  });
  man({
    ...OUT[2][0],
    look: { like: 17, sex: 'f', hair: 'long' },
    name: 'Pei Shan',
    pose: 'phone',
    hours: [8.5, 20],
    lines: [
      'From here you can see who is late for LT1. It is a sport.',
      'Wind comes through here nicely. Somebody designed that, right?',
      'Bridge up there, shade down here. I am not moving.',
      'I am waiting for my group. They are also waiting for me, somewhere else.',
    ],
  });
  man({
    ...OUT[0][1],
    look: 'uncle6',
    name: 'Visiting parent',
    hours: [10, 17],
    lines: [
      'My daughter said meet at building 2. This is building 2, correct? Everything is white.',
      'She said she sleeps enough. Does she sleep enough?',
      'There is a robot, a cat and a piano. What do they teach here?',
      'The coffee is good. The stairs are many.',
    ],
  });
}
