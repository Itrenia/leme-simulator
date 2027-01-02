// The canteen (building 2, level 2, balcony and wooden stairs) and the food row on the learning spine (level 1).
import { Build, painted, foliage, clamp, R, detail } from '../../engine/kit.js';
import { Frame, poly, Atlas, Clear, surfaces, chairs, props, top, text, board } from './canteen_kit.js';
import { indoor } from '../../engine/indoor.js';
import { gain } from '../centre/centre_close.js';
import shops from './canteen_shops.js';
import play from './canteen_play.js';
import { ING, MENU, heap, dishBuild, bowlGeo, plateGeo, mugGeo, glassGeo, lump, fine, leaf } from './canteen_food.js';
export const part = { kind: 'place', order: 130, title: 'the canteen', weight: 3 };
export default async function (ctx, o) {
  await canteen(ctx, o);
  await ctx.breath?.();
  await shops(ctx, o);
}
const WOOD = '#c99a62',
  WHITE = '#f1f0ea',
  STEEL = '#b9bfc1',
  DARK = '#33383b',
  LIME = '#b5cf3e',
  pick = (a) => a[Math.floor(Math.random() * a.length)];

async function canteen(ctx, { T, PLAN }) {
  const RM = PLAN.ROOM.canteen,
    P = RM.poly,
    Y = RM.y + 0.04,
    H = 3.7,
    V = (x, y, z) => new T.Vector3(x, y, z),
    [A, B, C, D, E, FF] = P,
    mid = [-108, -40];
  const L = new Frame(C, D, mid),
    W = new Frame(D, E, [-134, -22]),
    N = new Frame(A, B, mid),
    S = new Frame(FF, E, [-134, -22]),
    O = new Frame(FF, A, [-134, -22]); // inner wall, west wing inner wall, north windows, south end, west windows
  const g = new T.Group(),
    out = new Build(),
    inn = new Build(),
    s = new Build(),
    cl = new Clear(),
    ch = [],
    pr = props(90);
  let b = inn;
  const bx = (f, c, u, y, v, w, h, d, r = 0, rx = 0, rz = 0) => {
      const [x, z] = f.at(u, v);
      b.box(c, x, Y + y, z, w, h, d, f.h + r, rx, rz);
    },
    cy = (f, c, u, y, v, r, h, r2 = r, seg = 7) => {
      const [x, z] = f.at(u, v);
      b.cyl(c, x, Y + y, z, r, h, r2, seg);
    },
    ad = (f, geo, c, u, y, v, r = 0, sc = 1) => {
      const [x, z] = f.at(u, v);
      b.add(geo, c, x, Y + y, z, f.h + r, 0, 0, sc);
    };
  const tile = (f, c, u, y, v, w, h, d) => {
      const [x, z] = f.at(u, v);
      s.box(c, x, Y + y, z, w, h, d, f.h);
    },
    block = (f, u, v, w, d, h = 1, cam = false, y0 = 0) => {
      const [x, z] = f.at(u, v);
      ctx.rbox(x, z, w, d, f.h, RM.y + y0, RM.y + h, cam);
    },
    bar = (c, f, u, y, v, f2, u2, y2, v2, r = 0.025, seg = 6) => {
      const a = f.at(u, v),
        q = f2.at(u2, v2);
      b.bar(c, V(a[0], Y + y, a[1]), V(q[0], Y + y2, q[1]), r, seg);
    };
  const shade = (f, u, v, w, d, a = 0.28, q = 0.25) => {
      const [x, z] = f.at(u, v);
      cl.shade(x, Y + 0.014, z, w, d, f.h, a, q);
    },
    pane = (f, u0, v0, u1, v1, y0, y1, a = 0.1) => cl.glass(...f.at(u0, v0), ...f.at(u1, v1), Y + y0, Y + y1, a);
  const kit = {},
    LOWQ = ctx.low,
    stat = (key, make) =>
      (kit[key] ??= (() => {
        fine.k = 0.5;
        const d0 = detail.k;
        detail.k = 0.55;
        const q = make();
        fine.k = 1;
        detail.k = d0;
        return q;
      })()),
    lay = (f, q, u, y, v, r = 0, sc = 1) => {
      const [x, z] = f.at(u, v);
      b.copy(q, x, Y + y, z, f.h + r, sc);
    };
  await ctx.breath?.();
  const trayB = (c) =>
      stat('tray' + c, () => {
        const q = new Build(),
          O = [
            [-0.2, -0.145],
            [0.2, -0.145],
            [0.2, 0.145],
            [-0.2, 0.145],
          ];
        q.surface('plastic').rbox(c, 0, 0, 0, 0.4, 0.008, 0.29, 0.004);
        q.sweep(
          c,
          [
            [0, 0.002],
            [-0.013, 0.017],
            [-0.019, 0.017],
            [-0.006, 0],
          ].map(([a, h]) => [-a, h]),
          O.map(([x, z]) => [x, 0, z]),
          { closed: true },
        );
        return q;
      }),
    mug = () =>
      stat('mug', () => {
        const q = new Build();
        mugGeo(q);
        q.cyl('#8a4f26', 0, 0.066, 0, 0.034, 0.002, 0.0345, 18);
        return q;
      }),
    half = [
      ['chicken', { style: 'roast' }, 2],
      ['mala', {}, 3],
      ['caifan', { items: ['kangkong', 'pork', 'egg'] }, 1],
      ['nasi', {}, 2],
    ];
  await ctx.breath?.();
  const plate = (f, u, y, v, k, tray = '#8c4a34') => {
    if (tray) lay(f, trayB(tray), u, y, v);
    const [n, o, from] = half[k % 4];
    lay(
      f,
      stat('d' + n, () => dishBuild(n, o, from)),
      u,
      y + (tray ? 0.008 : 0),
      v,
      k,
    );
  };

  // ---- shell
  poly(s, '#b4b4ae', P, Y);
  poly(s, '#8e918f', L.poly(4.2, 40.4, 3.4, 5.4), Y + 0.006);
  poly(s, '#eceae3', P, Y + H, true);
  poly(s, '#cf9f66', L.poly(0.1, 53.8, 0.05, 5.6), Y + H - 0.12, true);
  poly(b, '#8b8d8c', P, Y + H + 0.08);
  ctx.floor(P, RM.y, { ceil: RM.y + H, name: 'Canteen' });
  bx(L, WOOD, 27, H - 0.2, 5.62, 53.6, 0.2, 0.05);
  const wall = (f, u0, u1, h = H, c = WHITE, v = 0.06) => {
    bx(f, c, (u0 + u1) / 2, 0, v, u1 - u0, h, 0.12);
    block(f, (u0 + u1) / 2, v, u1 - u0, 0.2, h, true);
  };
  const windows = (f, u0, u1, v = 0.06) => {
    const n = Math.max(1, Math.round((u1 - u0) / 1.8)),
      w = (u1 - u0) / n;
    bx(f, DARK, (u0 + u1) / 2, 0, v, u1 - u0, 0.09, 0.09);
    bx(f, DARK, (u0 + u1) / 2, 2.62, v, u1 - u0, 0.09, 0.09);
    bx(f, WHITE, (u0 + u1) / 2, 3.2, v, u1 - u0, H - 3.2, 0.1);
    for (let i = 0; i <= n; i++) bx(f, DARK, u0 + i * w, 0, v, 0.055, 3.2, 0.08);
    pane(f, u0, v, u1, v, 0.05, 3.2, 0.09);
    block(f, (u0 + u1) / 2, v, u1 - u0, 0.12, 3.2);
  };
  wall(L, 0, 1);
  wall(L, 3.8, 41);
  bx(L, WHITE, 2.4, 2.6, 0.06, 2.8, H - 2.6, 0.14);
  bx(L, LIME, 2.4, 2.52, 0.06, 2.8, 0.08, 0.26);
  windows(L, 41, 43.4);
  windows(L, 46, 50);
  windows(L, 52, 54);
  for (const [a, q] of [
    [43.4, 46],
    [50, 52],
  ]) {
    bx(L, DARK, (a + q) / 2, 2.62, 0.06, q - a, 0.09, 0.09);
    bx(L, WHITE, (a + q) / 2, 2.7, 0.06, q - a, H - 2.7, 0.1);
  }
  wall(W, 0, 6.6);
  windows(W, 6.6, W.l);
  wall(S, 0.1, 4.4);
  await ctx.breath?.();
  wall(S, 7, S.l - 0.1);
  bx(S, WHITE, 5.7, 2.5, 0.06, 2.6, H - 2.5, 0.12);
  bx(S, LIME, 5.7, 2.42, 0.08, 2.6, 0.08, 0.2);
  const EA = new Frame(B, C, mid);
  wall(EA, 0.1, 1.2);
  wall(EA, EA.l - 4, EA.l);
  bx(EA, WHITE, 5.3, 2.7, 0.06, 8.2, H - 2.7, 0.14);
  bx(EA, LIME, 5.3, 2.62, 0.08, 8.2, 0.08, 0.24);
  windows(EA, 1.2, 2.8);
  windows(EA, 7.6, EA.l - 4); // a way in 4.8 m wide
  block(N, N.l / 2, 0, N.l, 0.2, H);
  block(O, O.l / 2, 0, O.l, 0.2, H);
  // columns
  for (const u of [10.3, 19.6, 28.9, 38.2, 47.5]) {
    cy(L, '#f4f3ee', u, 0, 10, 0.36, H, 0.36, 20);
    cy(L, '#9da3a4', u, 0, 10, 0.375, 0.14, 0.375, 20);
    shade(L, u, 10, 0.5, 0.5, 0.3, 0.4);
    const [x, z] = L.at(u, 10);
    ctx.disc(x, z, 0.38, RM.y, RM.y + H, true);
  }
  for (const [u, v] of [
    [5.6, 6.2],
    [12.4, 6.2],
  ]) {
    cy(W, '#f4f3ee', u, 0, v, 0.36, H, 0.36, 20);
    shade(W, u, v, 0.5, 0.5, 0.3, 0.4);
    const [x, z] = W.at(u, v);
    ctx.disc(x, z, 0.38, RM.y, RM.y + H, true);
  }
  await ctx.breath?.();

  // ---- signs
  const poster = (bg, fg, a, big, small, art) => (q, w, h) => {
      q.fillStyle = bg;
      q.fillRect(0, 0, w, h);
      art?.(q, w, h);
      text(q, a, 12, 22, 17, fg, 700, 'left', w - 24);
      big.forEach((t, i) => text(q, t, 12, 60 + i * 36, 38, fg, 800, 'left', w - 24));
      small.forEach((t, i) => text(q, t, 12, h - 16 - (small.length - 1 - i) * 17, 13.5, fg, 600, 'left', w - 24));
    },
    plain = (t, bg, fg, sub) => (q, w, h) => {
      q.fillStyle = bg;
      q.fillRect(0, 0, w, h);
      text(q, t, w / 2, h * (sub ? 0.38 : 0.52), h * (sub ? 0.42 : 0.56), fg, 800, 'center', w * 0.92);
      if (sub) text(q, sub, w / 2, h * 0.76, h * 0.2, fg, 600, 'center', w * 0.92);
    };
  const ST = [
    [
      'DRINKS',
      '饮料',
      '#7a2f1d',
      '#ffe9b8',
      [
        ['Kopi', '1.10'],
        ['Kopi C', '1.30'],
        ['Teh', '1.10'],
        ['Teh peng', '1.60'],
        ['Malt dinosaur', '2.80'],
        ['Barley', '1.20'],
        ['Lime juice', '1.50'],
        ['Kaya toast', '1.80'],
      ],
      ['#4a2a18', '#8a5530', '#e2b45a', '#c98a4a'],
    ],
    [
      'CHICKEN RICE',
      '鸡饭',
      '#d9a11e',
      '#3a1c08',
      [
        ['Steamed', '4.50'],
        ['Roasted', '4.50'],
        ['Lemon chicken', '4.80'],
        ['Char siew', '4.50'],
        ['Set with soup', '5.50'],
        ['Add rice', '0.50'],
        ['Add egg', '0.70'],
        ['Extra chilli', 'free'],
      ],
      ['#f3e2b8', '#c47a3a', '#f3e2b8', '#7fae4a'],
    ],
    [
      'ECONOMIC RICE',
      '杂菜饭',
      '#2f6b46',
      '#fff',
      [
        ['1 meat 1 veg', '2.80'],
        ['1 meat 2 veg', '3.50'],
        ['2 meat 1 veg', '4.20'],
        ['3 veg', '2.50'],
        ['Fish', 'ask'],
        ['Bee hoon', '1.50'],
        ['Curry gravy', 'free'],
        ['Takeaway box', '0.30'],
      ],
      ['#4f9a3c', '#c4472a', '#e3b341', '#f5efe0'],
    ],
    [
      'NOODLES',
      '面食',
      '#2b4f7d',
      '#fff',
      [
        ['Ban mian', '4.50'],
        ['Fishball noodle', '4.00'],
        ['Bak chor mee', '4.50'],
        ['Wanton mee', '4.50'],
        ['Laksa', '4.80'],
        ['Tom yum', '5.00'],
        ['Dumpling soup', '4.50'],
        ['Add noodle', '0.80'],
      ],
      ['#f0d588', '#e8c46a', '#d8683a', '#6f9e48'],
    ],
    [
      'MALA XIANG GUO',
      '麻辣香锅',
      '#a81f1f',
      '#ffe08a',
      [
        ['Veg /100 g', '1.60'],
        ['Meat /100 g', '3.20'],
        ['Rice', '0.60'],
        ['Instant noodle', '1.00'],
        ['Mild', '小辣'],
        ['Medium', '中辣'],
        ['Very hot', '大辣'],
        ['Min. order', '6.00'],
      ],
      ['#c8321e', '#8f1f14', '#e08a3a', '#6d9440'],
    ],
    [
      'MUSLIM FOOD',
      'HALAL',
      '#146a5a',
      '#fff',
      [
        ['Nasi lemak', '4.00'],
        ['Ayam penyet', '5.50'],
        ['Mee goreng', '4.50'],
        ['Mee rebus', '4.00'],
        ['Nasi padang', '5.00'],
        ['Roti john', '4.50'],
        ['Tahu goreng', '4.00'],
        ['Teh tarik', '1.50'],
      ],
      ['#f4ecd8', '#b5521f', '#d98a2e', '#5f9a3a'],
    ],
    [
      'WESTERN',
      '西餐',
      '#2c2f36',
      '#ffcf5a',
      [
        ['Chicken chop', '6.50'],
        ['Fish & chips', '6.80'],
        ['Aglio olio', '5.50'],
        ['Carbonara', '6.00'],
        ['Cheese fries', '4.00'],
        ['Big breakfast', '7.00'],
        ['Mushroom soup', '2.50'],
        ['Coleslaw', '1.50'],
      ],
      ['#d8a03c', '#e9c987', '#b86a2c', '#8fb35a'],
    ],
  ];
  await ctx.breath?.();
  const cells = {};
  ST.forEach((t, i) => (cells['s' + i] = [(i % 2) * 512, (i >> 1) * 160, 512, 160, board(...t)]));
  Object.assign(cells, {
    canteen: [512, 480, 512, 80, plain('CANTEEN', '#33383b', '#fff')],
    tray: [512, 560, 256, 80, plain('TRAY RETURN', '#2e8b57', '#fff', 'Clear your table, thank you')],
    halal: [768, 560, 256, 80, plain('HALAL TRAY RETURN', '#146a5a', '#fff', 'Halal trays only, please')],
    tv: [
      0,
      640,
      256,
      144,
      (q, w, h) => {
        const k = q.createLinearGradient(0, 0, 0, h);
        k.addColorStop(0, '#7fb7d8');
        k.addColorStop(1, '#cfe3dc');
        q.fillStyle = k;
        q.fillRect(0, 0, w, h);
        q.fillStyle = '#4e9a51';
        q.fillRect(0, 84, w, 60);
        q.strokeStyle = '#fff';
        q.lineWidth = 2;
        q.strokeRect(20, 92, 216, 60);
        q.beginPath();
        q.moveTo(128, 92);
        q.lineTo(128, 144);
        q.stroke();
        for (let i = 0; i < 9; i++) {
          q.fillStyle = i % 2 ? '#d33' : '#f5f5f5';
          q.fillRect(30 + i * 23, 96 + ((i * 17) % 34), 5, 11);
        }
        q.fillStyle = '#b3261e';
        q.fillRect(0, 122, w, 22);
        text(q, 'Rain in the east. Again.', 8, 133, 13, '#fff', 700);
        text(q, 'HOME 2 : 2 AWAY', 128, 14, 14, '#12303f', 800, 'center');
      },
    ],
    dsbj: [
      260,
      644,
      170,
      236,
      poster(
        '#ffd84a',
        '#1c1c1c',
        'FREE FOOD CHANNEL',
        ['DSBJ!'],
        ["Don't say bo jio", 'Post leftovers here', 'Be fast. Be fair.'],
        (q, w) => {
          q.fillStyle = '#e2502e';
          q.beginPath();
          q.moveTo(w / 2 - 50, 176);
          q.lineTo(w / 2 + 50, 176);
          q.lineTo(w / 2, 96);
          q.fill();
          q.fillStyle = '#ffe9a8';
          for (const [x, y] of [
            [80, 150],
            [96, 162],
            [74, 166],
          ]) {
            q.beginPath();
            q.arc(x, y, 6, 0, 7);
            q.fill();
          }
        },
      ),
    ],
    pinup: [
      434,
      644,
      170,
      236,
      poster('#f4f1e8', '#1c1c1c', 'OPEN CRIT', ['Level 5', 'Thurs'], ['Bring drawings.', 'Bring snacks.'], (q) => {
        q.strokeStyle = '#d4405f';
        q.lineWidth = 3;
        for (let i = 0; i < 6; i++) q.strokeRect(30 + i * 9, 130 + i * 9, 80, 40);
      }),
    ],
    club: [
      608,
      644,
      170,
      236,
      poster('#23424f', '#fff', 'FRISBEE CLUB', ['Come,', 'just run'], ['Track, 6 pm Monday', 'No experience needed'], (q) => {
        q.fillStyle = '#b5cf3e';
        q.beginPath();
        q.ellipse(100, 150, 48, 18, -0.4, 0, 7);
        q.fill();
      }),
    ],
    lost: [
      782,
      644,
      170,
      236,
      poster('#fff', '#1c1c1c', 'LOST', ['Scale', 'ruler'], ['1:50 side is worn.', 'Sentimental value.'], (q) => {
        q.fillStyle = '#c8ccc8';
        q.beginPath();
        q.moveTo(18, 170);
        q.lineTo(150, 140);
        q.lineTo(150, 158);
        q.lineTo(18, 188);
        q.fill();
      }),
    ],
    cutlery: [0, 788, 256, 56, plain('CUTLERY & SAUCES', '#fff', '#33383b')],
    cutH: [0, 848, 256, 56, plain('BALCONY, STAIRS TO LEVEL 1', '#33383b', '#fff')],
    chope: [260, 884, 340, 60, plain('Tissue packets hold seats, not friendships', '#fff', '#b3261e')],
    warm: [0, 908, 256, 34, plain('HOT WATER, MICROWAVE', '#33383b', '#fff')],
    exit: [608, 884, 110, 44, plain('EXIT', '#0c8a4a', '#fff')],
    corr: [608, 932, 256, 48, plain('Lifts, studios, Fab Lab', '#33383b', '#b5cf3e')],
    paper: [
      956,
      644,
      64,
      90,
      (q, w, h) => {
        q.fillStyle = '#fff';
        q.fillRect(0, 0, w, h);
        q.fillStyle = '#8a8f92';
        for (let i = 0; i < 9; i++) q.fillRect(8, 10 + i * 8, 30 + ((i * 13) % 18), 3);
      },
    ],
    white: [980, 980, 40, 40],
  });
  await ctx.breath?.();
  const at = new Atlas(cells),
    pic = (k, f, u, y, v, w, h, back = 0, m = 1, tilt = 0) => {
      const [x, z] = f.at(u, v);
      at.quad(k, x, Y + y, z, w, h, f.h + back, m, tilt);
    },
    glow = (f, c, u, y, v, w, h, d) => {
      const [x, z] = f.at(u, v);
      at.glow(c, x, Y + y, z, w, h, d, f.h);
    };

  // ---- the stalls
  const food = new Build(),
    ACC = ['#a3553a', '#e0b13a', '#4f8f63', '#46709f', '#b83a30', '#2f8b78', '#5a5f68'],
    SW = 4.25,
    U0 = 4.2,
    FOOD = [
      '#c4472a',
      '#4f9a3c',
      '#e3b341',
      '#8a4a26',
      '#f0e3bd',
      '#d9822e',
      '#6fa544',
      '#a8321f',
      '#efd9a0',
      '#5c7f34',
      '#d8683a',
      '#f6f0df',
      '#e6a63a',
      '#7a3d20',
    ],
    steam = [];
  await ctx.breath?.();
  for (const [i, t] of ST.entries()) {
    const u0 = U0 + i * SW,
      c = u0 + SW / 2;
    bx(L, WHITE, u0, 0, 1.7, 0.12, H, 3.35);
    block(L, u0, 1.7, 0.16, 3.4, H, true);
    tile(L, '#e9ebe6', c, 0, 0.14, SW - 0.12, 2.5, 0.06);
    tile(L, ACC[i], c, 0, 3.05, SW - 0.12, 0.98, 0.62);
    bx(L, '#f3f2ee', c, 0.98, 3.08, SW - 0.1, 0.045, 0.76);
    block(L, c, 3.08, SW, 0.78, 1.065);
    shade(L, c, 3.1, SW, 0.7, 0.25, 0.3);
    for (const v of [3.52, 3.6, 3.68]) bar(STEEL, L, u0 + 0.1, 0.86, v, L, u0 + SW - 0.1, 0.86, v, 0.012, 5);
    for (const u of [u0 + 0.5, c, u0 + SW - 0.5]) bx(L, STEEL, u, 0.8, 3.54, 0.03, 0.05, 0.34);
    bx(L, DARK, c, 2.38, 3.2, SW, H - 2.5, 0.22);
    pic('s' + i, L, c, 3.0, 3.325, SW - 0.35, 1.18);
    glow(L, '#fff6df', c, 2.35, 3.2, SW - 0.3, 0.03, 0.12);
    glow(L, '#fffaf0', c, 3.4, 1.5, 3.2, 0.03, 0.14);
    bx(L, STEEL, c, 0, 0.5, SW - 0.2, 0.86, 0.66);
    bx(L, '#cfd4d5', c, 0.86, 0.5, SW - 0.16, 0.03, 0.7);
    bx(L, STEEL, c + 0.5, 1.95, 0.55, 2.6, 0.45, 0.8);
    bx(L, '#8d9496', c + 0.5, 2.4, 0.45, 0.6, 1.3, 0.5);
    bx(L, WOOD, c - 1.5, 1.6, 0.32, 1.2, 0.03, 0.3);
    for (let k = 0; k < 6; k++) bx(L, FOOD[(k + i * 3) % 14], c - 2 + k * 0.19, 1.63, 0.32, 0.13, 0.16 + (k % 3) * 0.05, 0.13);
    const cook = (u, y = 0.89) => {
        cy(L, '#3c4143', u, y, 0.55, 0.14, 0.1, 0.27, 12);
        steam.push([u, y + 0.2, 0.55]);
      },
      pot = (u) => {
        cy(L, '#c6cbcc', u, 0.89, 0.55, 0.2, 0.34, 0.2, 14);
        cy(L, '#e8dcb8', u, 1.21, 0.55, 0.18, 0.025, 0.18, 12);
        steam.push([u, 1.3, 0.55]);
      },
      box = (u0, u1, v0 = 2.78, v1 = 3.34, y1 = 1.46) => {
        pane(L, u0, v1, u1, v1, 1.03, y1, 0.13);
        pane(L, u0, v0, u0, v1, 1.03, y1, 0.1);
        pane(L, u1, v0, u1, v1, 1.03, y1, 0.1);
        bx(L, STEEL, (u0 + u1) / 2, y1, (v0 + v1) / 2, u1 - u0 + 0.03, 0.02, v1 - v0 + 0.03);
        glow(L, '#ffe3a8', (u0 + u1) / 2, y1 - 0.015, v1 - 0.1, u1 - u0 - 0.1, 0.014, 0.05);
      },
      bowls = (u, v = 3.05, n = 6, c = '#f5f3ea') => {
        for (let k = 0; k < n; k++) cy(L, k % 2 ? c : '#dfe3df', u, 1.03 + k * 0.035, v, 0.06, 0.05, 0.095, 10);
      };
    if (i === 0) {
      for (const u of [c - 1.5, c - 0.95]) {
        cy(L, '#c9ced0', u, 1.03, 3.0, 0.15, 0.42, 0.15, 14);
        cy(L, '#5b4030', u, 1.45, 3.0, 0.155, 0.04, 0.1, 14);
        steam.push([u, 1.55, 3.0]);
      }
      for (let k = 0; k < 6; k++) lay(L, mug(), c - 0.46 + (k % 3) * 0.12, 1.025, 2.9 + (k >> 1) * 0.0 + (k > 2 ? 0.13 : 0), 0.6 + k * 0.2);
      bx(L, '#22272a', c + 1.55, 0, 0.5, 1.0, 2.0, 0.7);
      for (let y = 0; y < 5; y++)
        for (let k = 0; k < 8; k++) {
          const C = FOOD[(y * 3 + (k >> 1)) % 13],
            u = c + 1.15 + k * 0.115,
            h0 = 0.16 + y * 0.36;
          cy(L, C, u, h0, 0.88, 0.034, 0.12, 0.034, 8);
          cy(L, '#f4f2ea', u, h0 + 0.045, 0.881, 0.0348, 0.045, 0.0348, 8);
          cy(L, C, u, h0 + 0.12, 0.88, 0.034, 0.055, 0.013, 8);
          cy(L, '#dfe3e2', u, h0 + 0.175, 0.88, 0.014, 0.018, 0.014, 6);
        }
      glow(L, '#eef9ff', c + 1.05, 0.1, 0.87, 0.025, 1.8, 0.02);
      pot(c - 1.2);
      cook(c - 0.4);
    }
    if (i === 1) {
      box(c - 1.95, c - 0.1, 2.76, 3.32, 1.95);
      bar(STEEL, L, c - 1.9, 1.85, 3.08, L, c - 0.15, 1.85, 3.08, 0.012);
      for (let k = 0; k < 6; k++) {
        const u = c - 1.72 + k * 0.28,
          roast = k > 2;
        bar('#80868a', L, u, 1.85, 3.08, L, u, 1.72, 3.08, 0.004, 6);
        lay(
          L,
          stat(roast ? 'hen1' : 'hen0', () => {
            const q = new Build(),
              A = roast ? '#a04e20' : '#f0dba6',
              B2 = roast ? '#8a3f18' : '#e6cb8c',
              C2 = roast ? '#b8642c' : '#f7e7bf';
            fine.k = 1.3;
            q.surface('plastic');
            lump(q, A, 0, 0, 0, [0.088, 0.128, 0.082], 2, 0.05);
            lump(q, C2, 0, 0.012, 0.035, [0.07, 0.092, 0.058], 3, 0.04);
            for (const e of [-1, 1]) {
              lump(q, A, e * 0.052, -0.106, 0.018, [0.036, 0.07, 0.04], 4 + e, 0.06, 0, 0.2, e * 0.12);
              lump(q, B2, e * 0.048, -0.178, 0.036, [0.0145, 0.046, 0.0145], 5, 0.05, 0, 0.35);
              q.ball(B2, e * 0.047, -0.225, 0.054, 0.0125, 10);
              lump(q, B2, e * 0.092, 0.02, 0.018, [0.017, 0.055, 0.026], 6, 0.08, 0, -0.2, e * 0.28);
              lump(q, C2, e * 0.098, -0.035, 0.046, [0.0105, 0.04, 0.013], 7, 0.08, 0, -0.5, e * 0.1);
            }
            q.tube(
              B2,
              [
                [0, 0.11, 0.0],
                [0, 0.17, 0.02],
                [0, 0.205, 0.0],
                [0, 0.18, -0.03],
              ],
              (t) => 0.02 - t * 0.005,
              { seg: 10 },
            );
            q.surface();
            return q;
          }),
          u,
          1.53,
          3.08,
          ((k % 3) - 1) * 0.3,
        );
      }
      bx(L, '#e2c79a', c + 0.5, 1.025, 2.98, 0.6, 0.07, 0.4);
      bx(L, '#c9ced0', c + 0.62, 1.1, 2.98, 0.2, 0.012, 0.11, 0.5);
      for (let k = 0; k < 5; k++) cy(L, '#7fb04a', c + 0.32 + k * 0.05, 1.095, 2.92, 0.028, 0.012, 0.028, 8);
      cy(L, '#e8e8e4', c - 1.2, 0.89, 0.55, 0.26, 0.36, 0.24, 16);
      steam.push([c - 1.2, 1.35, 0.55]);
      pot(c + 0.3);
      pot(c + 1.2);
      for (let k = 0; k < 9; k++)
        lay(
          L,
          stat('plate', () => {
            const q = new Build();
            plateGeo(q);
            return q;
          }),
          c + 1.0,
          1.025 + k * 0.007,
          2.95,
        );
      for (let k = 0; k < 3; k++)
        lay(
          L,
          stat('hs' + k, () => dishBuild('chicken', { style: k ? 'steamed' : 'roast' }, 3)),
          c + 0.52 + k * 0.001,
          1.095,
          2.93,
        );
    }
    if (i === 2) {
      box(c - 2.1, c + 1.5, 2.72, 3.36, 1.42);
      fine.k = 0.5;
      MENU.forEach((q, k) => {
        const [x, z] = L.at(c - 1.88 + (k % 8) * 0.45, 2.9 + (k >> 3) * 0.3);
        heap(food, q, x, Y + 1.03, z, 0.41, 0.27, L.h);
      });
      fine.k = 1;
      for (const u of [c - 1.0, c + 0.35]) {
        bar(STEEL, L, u, 1.09, 2.86, L, u + 0.1, 1.22, 2.7, 0.006, 6);
        lay(
          L,
          stat('ladle', () => {
            const q = new Build();
            q.surface('metal').lathe(
              '#c9ced0',
              [
                [0, 0],
                [0.022, 0.003],
                [0.034, 0.018],
                [0.033, 0.019],
                [0.02, 0.005],
                [0, 0.003],
              ],
              0,
              0,
              0,
            );
            return q;
          }),
          u,
          1.075,
          2.87,
        );
      }
      steam.push([c - 1, 1.5, 3], [c + 0.6, 1.5, 3]);
      pot(c + 1.6);
      cook(c);
    }
    if (i === 3) {
      for (let k = 0; k < 3; k++) {
        pot(c - 0.2 + k * 0.7);
      }
      box(c - 1.9, c - 0.3);
      for (let k = 0; k < 9; k++) {
        const [x, z] = L.at(c - 1.7 + (k % 5) * 0.3, 2.95 + (k > 4 ? 0.22 : 0));
        for (let m = 0; m < (LOWQ ? 5 : 15); m++) {
          const a = m * 2.4,
            e = Math.sqrt(m) * 0.021;
          if (k % 3 === 1)
            lump(food, '#f6f2e6', x + Math.cos(a) * e, Y + 1.052 + (m < 5 ? 0.02 : 0), z + Math.sin(a) * e, [0.017, 0.016, 0.017], m, 0.02);
          else
            food.tube(
              ['#f0d588', '', '#e8c46a'][k % 3],
              Array.from({ length: 6 }, (_, q) => [
                x + Math.cos(a + q * 0.9) * (e * 0.7 + 0.02),
                Y + 1.045 + (1 - e / 0.09) * 0.03 + (q % 2) * 0.004,
                z + Math.sin(a + q * 0.9) * (e * 0.7 + 0.02),
              ]),
              0.0042,
              { seg: 5, steps: LOWQ ? 5 : 12, caps: false },
            );
        }
      }
      for (const u of [c + 1.02, c + 1.26])
        for (let k = 0; k < 6; k++)
          lay(
            L,
            stat('bowl', () => {
              const q = new Build();
              bowlGeo(q, 0.098, 0.076);
              return q;
            }),
            u,
            1.025 + k * 0.022,
            2.95,
          );
      steam.push([c + 0.3, 1.12, 3.05]);
    }
    if (i === 4) {
      bx(L, '#e8ebea', c - 0.7, 0, 2.2, 2.9, 1.0, 0.01);
      fine.k = 0.5;
      for (let r = 0; r < 2; r++)
        ['cabbage', 'broccoli', 'potato', 'luncheon', 'prawn', 'tofu', 'kangkong', 'sausage', 'sprouts'].forEach((q, k) => {
          const [x, z] = L.at(c - 1.9 + k * 0.32, 3.18 - r * 0.25);
          bx(L, '#f2efe6', c - 1.9 + k * 0.32, 1.03, 3.18 - r * 0.25, 0.29, 0.02 + r * 0.06, 0.23);
          heap(food, q, x, Y + 1.045 + r * 0.07, z, 0.28, 0.22, L.h);
        });
      fine.k = 1;
      pane(L, c - 2.05, 3.4, c + 0.9, 3.4, 1.03, 1.4, 0.12);
      bx(L, STEEL, c + 1.5, 1.03, 3.05, 0.4, 0.1, 0.34);
      glow(L, '#58ff8a', c + 1.5, 1.09, 3.225, 0.16, 0.045, 0.01);
      bx(L, '#d6dada', c + 1.5, 1.13, 3.05, 0.36, 0.02, 0.3);
      cook(c);
      cook(c + 0.7);
      cook(c + 1.4);
    }
    if (i === 5) {
      box(c - 1.95, c - 0.25, 2.72, 3.36, 1.45);
      fine.k = 0.5;
      ['curry', 'egg', 'prawn', 'kangkong', 'beehoon', 'brinjal', 'longbean', 'tofu'].forEach((q, k) => {
        const [x, z] = L.at(c - 1.72 + (k % 4) * 0.42, 2.9 + (k >> 2) * 0.3);
        heap(food, q, x, Y + 1.03, z, 0.38, 0.27, L.h);
      });
      fine.k = 1;
      steam.push([c - 0.8, 1.45, 3]);
      pot(c + 0.9);
      cook(c);
    }
    if (i === 6) {
      bx(L, '#2e3234', c - 0.9, 0.98, 2.95, 1.6, 0.13, 0.5);
      for (let k = 0; k < 6; k++) {
        const [x, z] = L.at(c - 1.5 + k * 0.24, 2.95);
        lump(food, k % 2 ? '#b06a2c' : '#8f4c1e', x, Y + 1.125, z, [0.085, 0.017, 0.058], k + 2, 0.12, k * 0.4 + L.h);
        for (let m = -2; m < 3; m++) {
          const q = L.at(c - 1.5 + k * 0.24 + m * 0.026, 2.95);
          food.box('#4a2410', q[0], Y + 1.1415, q[1], 0.006, 0.002, 0.085, L.h + 0.5, 0, 0, 0);
        }
      }
      steam.push([c - 1.2, 1.2, 2.95], [c - 0.5, 1.2, 2.95]);
      for (let k = 0; k < 12; k++)
        lay(
          L,
          stat('plate6', () => {
            const q = new Build();
            plateGeo(q, 0.135, 'cafe');
            return q;
          }),
          c + 0.06,
          1.025 + k * 0.007,
          2.9,
        );
      box(c + 1.15, c + 1.72);
      {
        const [x, z] = L.at(c + 1.43, 3.06);
        for (let k = 0; k < (LOWQ ? 14 : 46); k++)
          food.rbox(
            ['#eebf55', '#e6ad3e', '#f3cd70'][k % 3],
            x + Math.cos(k * 2.4) * Math.sqrt(k / 46) * 0.2,
            Y + 1.03 + (1 - k / 46) * 0.07,
            z + Math.sin(k * 2.4) * Math.sqrt(k / 46) * 0.12,
            0.011,
            0.011,
            0.075,
            0.002,
            k * 1.3,
            Math.sin(k) * 0.3,
          );
      }
      cook(c + 0.8);
    }
    await ctx.breath?.();
  }
  await ctx.breath?.();
  bx(L, WHITE, U0 + 7 * SW, 0, 1.7, 0.12, H, 3.35);
  block(L, U0 + 7 * SW, 1.7, 0.16, 3.4, H, true);
  pic('chope', W, 5.3, 1.78, 0.14, 1.7, 0.3);
  pic('canteen', L, 2.4, 3.05, -0.03, 2.7, 0.42, Math.PI);
  pic('corr', L, 2.4, 3.05, 0.15, 2.2, 0.41);

  // ---- tray return, water, cutlery, notice board, television
  const rack = (u, k, c) => {
    bx(L, c, u, 0, 0.55, 1.9, 0.1, 0.8);
    bx(L, c, u, 1.95, 0.55, 1.9, 0.12, 0.8);
    for (const q of [-0.92, -0.31, 0.31, 0.92]) bx(L, STEEL, u + q, 0.1, 0.55, 0.05, 1.85, 0.78);
    for (let y = 0; y < 7; y++)
      for (let q = 0; q < 3; q++) {
        bx(L, '#8d9496', u + (q - 1) * 0.61, 0.24 + y * 0.24, 0.55, 0.56, 0.015, 0.72);
        if (y > 1 && y < 5) {
          const [X, Z] = L.at(u + (q - 1) * 0.61, 0.58);
          ctx.rbox(X, Z, 0.55, 0.7, L.h, RM.y + 0.27 + y * 0.24, RM.y + 0.295 + y * 0.24);
        } else if ((y * 5 + q * 3 + k) % 4) {
          lay(L, trayB(k ? '#2f7f6b' : '#8c4a34'), u + (q - 1) * 0.61, 0.256 + y * 0.24, 0.6);
          if ((y + q) % 2) {
            lay(
              L,
              stat('left', () => {
                const w = new Build();
                plateGeo(w);
                lump(w, '#c9a06a', 0.02, 0.012, 0, [0.02, 0.006, 0.014], 1, 0.3);
                w.tube(
                  '#e9dcb0',
                  [
                    [-0.03, 0.009, 0.01],
                    [-0.01, 0.012, 0.03],
                    [0.02, 0.009, 0.036],
                  ],
                  0.002,
                );
                return w;
              }),
              u + (q - 1) * 0.61 - 0.06,
              0.264 + y * 0.24,
              0.6,
            );
            lay(L, mug(), u + (q - 1) * 0.61 + 0.13, 0.264 + y * 0.24, 0.66, y);
          }
        }
      }
    pic(k ? 'halal' : 'tray', L, u, 2.38, 0.97, 1.9, 0.6);
    bx(L, DARK, u, 2.06, 0.9, 1.96, 0.66, 0.1);
    for (const e of [-0.95, 0.95]) block(L, u + e, 0.55, 0.06, 0.8, 2, false);
    block(L, u, 0.12, 1.9, 0.08, 2, false);
    {
      const [X, Z] = L.at(u, 0.55);
      ctx.rbox(X, Z, 1.9, 0.8, L.h, RM.y, RM.y + 0.6);
      ctx.rbox(X, Z, 1.9, 0.8, L.h, RM.y + 1.45, RM.y + 2);
    }
    shade(L, u, 0.55, 1.9, 0.8, 0.32);
  };
  rack(35.1, 0, '#2e8b57');
  rack(37.4, 1, '#146a5a');
  bx(L, '#d6dadb', 39.4, 0, 0.45, 0.5, 1.15, 0.5);
  bx(L, '#2b3032', 39.4, 1.15, 0.36, 0.5, 0.32, 0.32);
  bx(L, STEEL, 39.4, 1.13, 0.5, 0.42, 0.02, 0.36);
  glow(L, '#5fd4ff', 39.4, 1.36, 0.525, 0.2, 0.05, 0.01);
  bx(L, '#1d2123', 39.4, 1.4, 0.53, 0.16, 0.05, 0.1);
  cy(L, STEEL, 39.4, 1.385, 0.57, 0.011, 0.03, 0.011, 10);
  block(L, 39.4, 0.45, 0.55, 0.6, 1.192);
  shade(L, 39.4, 0.45, 0.5, 0.5);
  bx(L, '#f3f2ee', 16.7, 0, 5.5, 2.2, 0.92, 0.55);
  bx(L, WOOD, 16.7, 0.92, 5.5, 2.3, 0.04, 0.62);
  shade(L, 16.7, 5.5, 2.2, 0.55);
  bx(L, DARK, 15.62, 0.96, 5.5, 0.03, 0.9, 0.03);
  bx(L, DARK, 17.78, 0.96, 5.5, 0.03, 0.9, 0.03);
  bx(L, '#fff', 16.7, 1.62, 5.5, 2.2, 0.36, 0.025);
  pic('cutlery', L, 16.7, 1.8, 5.52, 2.1, 0.34);
  pic('cutlery', L, 16.7, 1.8, 5.48, 2.1, 0.34, Math.PI);
  bx(W, WOOD, 2.2, 0.85, 0.15, 3.0, 1.42, 0.05);
  await ctx.breath?.();
  bx(W, '#4e5a50', 2.2, 0.9, 0.18, 2.9, 1.32, 0.02);
  ['dsbj', 'pinup', 'club', 'lost'].forEach((k, i) => pic(k, W, 1.14 + i * 0.71, 1.6 + (i % 2) * 0.06, 0.2 + i * 0.001, 0.64, 0.89));
  for (const [u, y] of [
    [1.5, 1.02],
    [2.6, 1.05],
    [3.4, 1.02],
  ])
    pic('paper', W, u, y, 0.205, 0.16, 0.2);
  bx(L, LIME, 21, 0.9, -0.02, 34, 0.12, 0.04);
  [
    [6.2, 'pinup'],
    [7.1, 'dsbj'],
    [8, 'club'],
    [12.4, 'lost'],
    [13.3, 'pinup'],
  ].forEach(([u, k], i) => pic(k, L, u, 1.68 + (i % 2) * 0.05, -0.025, 0.76, 1.05, Math.PI, 0.92));
  pic('canteen', L, 10.2, 2.75, -0.03, 4.8, 0.75, Math.PI, 0.95);
  bx(W, '#15181a', 5.3, 2.0, 0.16, 1.75, 1.02, 0.07);
  pic('exit', S, 5.7, 2.75, 0.14, 0.5, 0.2);
  pic('corr', S, 5.7, 3.05, 0.14, 1.5, 0.28);
  pic('canteen', EA, 5.3, 3.12, -0.02, 4.6, 0.72, Math.PI);
  pic('corr', EA, 5.3, 3.12, 0.14, 2.6, 0.49);
  pic('cutH', L, 44.7, 3.1, 0.12, 2.3, 0.5);
  pic('cutH', L, 51, 3.1, 0.12, 1.7, 0.37);
  await ctx.breath?.();

  const green = []; // plants indoors
  // ---- tables. seats remembers where people can sit
  const COL = ['#b5cf3e', '#ee8434', '#2b8c8c', '#f2f0ea', '#f2f0ea', '#d8456b'],
    hd = (f, r) => f.h + r,
    SEATS = [],
    TABLES = [],
    seat = (f, u, v, r, k) => {
      const [x, z] = f.at(u, v);
      ch.push([x, Y, z, hd(f, r), k]);
      const q = { at: [x, RM.y, z], h: hd(f, r), pose: 'sit', seat: 0.47 };
      SEATS.push(q);
      return q;
    },
    tab = (f, u, v, seats) => {
      const [x, z] = f.at(u, v);
      TABLES.push({ x, y: Y + 0.752, z, h: f.h, seats });
    };
  const table = (f, u, v, w, d, wood, k, sides = 2) => {
    ad(f, top(w, d, 0.07), wood ? '#cfa06a' : '#f7f6f1', u, 0.71, v);
    for (const q of d > 1.3 ? [-d / 2 + 0.3, d / 2 - 0.3] : [0]) {
      bx(f, '#e8e7e1', u, 0.03, v + q, 0.07, 0.66, 0.07);
      bx(f, '#e8e7e1', u, 0, v + q, w * 0.72, 0.03, 0.09);
    }
    block(f, u, v, w, d, 0.75);
    shade(f, u, v, w + 0.5, d, 0.24, 0.35);
    const n = Math.max(1, Math.floor(d / 0.6)),
      out = [];
    for (let i = 0; i < n; i++)
      for (const q of [-1, 1])
        out.push(seat(f, u + q * (w / 2 + 0.24), v + (i - (n - 1) / 2) * (d / n), q > 0 ? -Math.PI / 2 : Math.PI / 2, k));
    tab(f, u, v, out);
    return out;
  };
  const RA = [],
    RB = [],
    RC = [],
    RD = [];
  for (let i = 0; i < 10; i++)
    if (i !== 4) RA[i] = table(L, 3.4 + i * 3.15, 7.45, 0.8, 1.9, i % 3 === 1, [3, 0, 3, 1, 2, 3, 2, 3, 0, 3][i]);
    else RA[i] = table(L, 3.4 + i * 3.15, 7.45, 0.8, 1.9, false, 2);
  for (let i = 0; i < 17; i++) {
    const u = 2.2 + i * 2.35;
    if ([10.3, 19.6, 28.9, 38.2].every((c) => Math.abs(c - u) > 1.35))
      RB[i] = table(L, u, 10, 0.75, 0.75, i % 2 === 0, [1, 3, 0, 5, 2][i % 5]);
  }
  await ctx.breath?.();
  for (const [u, v, k] of [
    [42.2, 2.9, 0],
    [45.6, 7.4, 1],
    [48.6, 3.0, 5],
    [41.6, 7.4, 3],
    [50, 7.4, 2],
  ])
    RC.push(table(L, u, v, 0.85, 1.9, v < 4, k));
  for (const [u, v, k] of [
    [3.4, 8.6, 1],
    [8.4, 3.4, 3],
    [8.6, 8.6, 0],
    [12.6, 3.0, 2],
    [13, 9.2, 4],
  ])
    RC.push(table(W, u, v, 0.9, 2.5, true, k));
  // round tables where the two wings meet
  for (const [u, v, k] of [
    [-8.6, 5.4, 5],
    [-8.9, 10, 0],
    [-1.7, 6.3, 2],
    [-1.6, 10.6, 1],
    [-2.0, 2.7, 0],
    [2.7, 4.2, 5],
  ]) {
    cy(W, '#f7f6f1', u, 0.71, v, 0.62, 0.04, 0.62, 28);
    cy(W, '#cbb28c', u, 0.69, v, 0.6, 0.02, 0.6, 28);
    cy(W, '#e8e7e1', u, 0, v, 0.05, 0.7, 0.05, 10);
    cy(W, '#e8e7e1', u, 0, v, 0.32, 0.03, 0.28, 20);
    const [x, z] = W.at(u, v);
    ctx.disc(x, z, 0.62, RM.y, RM.y + 0.75);
    shade(W, u, v, 1.1, 1.1, 0.24, 0.35);
    const o = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + k;
      o.push(seat(W, u + Math.sin(a) * 0.92, v + Math.cos(a) * 0.92, a + Math.PI, k));
    }
    RD.push(o);
    tab(W, u, v, o);
  }
  await ctx.breath?.();
  // window counter with high stools
  for (let u = 4; u < N.l - 12; u += 9) {
    ad(N, top(7.2, 0.5, 0.06, 0.05), '#cfa06a', u + 4, 1.02, 0.52);
    for (const q of [0.6, 4, 7.4]) bx(N, '#e8e7e1', u + q, 0, 0.42, 0.06, 1.02, 0.3);
    block(N, u + 4, 0.5, 7.3, 0.55, 1.1);
    shade(N, u + 4, 0.6, 7, 0.7, 0.2, 0.3);
    for (let k = 0; k < 7; k++) {
      cy(N, COL[(k + u) % 3 ? 3 : (k + u) % 2], u + 1 + k, 0.7, 1.08, 0.17, 0.05, 0.18, 12);
      cy(N, '#4b4038', u + 1 + k, 0.02, 1.08, 0.02, 0.68, 0.02, 6);
      cy(N, '#4b4038', u + 1 + k, 0, 1.08, 0.17, 0.02, 0.17, 12);
      const [x, z] = N.at(u + 1 + k, 1.08);
      SEATS.push({ at: [x, RM.y, z], h: N.h + Math.PI, high: 0.78 });
    }
  }
  bx(N, '#e6e5de', N.l / 2, 0, 0.12, N.l - 0.6, 0.3, 0.16);
  bx(O, '#e6e5de', O.l / 2, 0, 0.3, O.l - 1, 0.42, 0.5);
  bx(O, WOOD, O.l / 2, 0.42, 0.32, O.l - 1, 0.05, 0.56);
  block(O, O.l / 2, 0.3, O.l - 1, 0.56, 0.5);
  // things left on tables
  const on = (f, u, v, k) => plate(f, u, 0.752, v, k, k % 4 === 3 ? '#2f7f6b' : undefined),
    cup = (f, u, v, c = '#c98a4a') => {
      if (c === '#5b3520') return lay(f, mug(), u, 0.752, v, u * 7);
      lay(
        f,
        stat('cup' + c, () => {
          const q = new Build();
          glassGeo(q);
          q.surface('glass').cyl(c, 0, 0.012, 0, 0.0285, 0.07, 0.0305, 14).surface();
          return q;
        }),
        u,
        0.752,
        v,
      );
    };
  for (const [i, dv, q, k] of [
    [0, -0.6, 1, 0],
    [0, 0, -1, 2],
    [2, 0.6, 1, 1],
    [3, 0, 1, 0],
    [3, 0.6, -1, 2],
    [5, -0.6, -1, 1],
    [5, 0, 1, 3],
    [6, 0.6, 1, 0],
    [7, 0, -1, 2],
    [8, -0.6, 1, 3],
  ]) {
    on(L, 3.4 + i * 3.15 + q * 0.18, 7.45 + dv, k);
    cup(L, 3.4 + i * 3.15 + q * 0.12, 7.45 + dv + 0.27, k % 2 ? '#e2b45a' : '#5b3520');
  }
  await ctx.breath?.();
  for (const i of [0, 3, 6, 9, 11])
    if (RB[i]) {
      on(L, 2.2 + i * 2.35 - 0.12, 10, i);
      cup(L, 2.2 + i * 2.35 + 0.22, 10.2);
    }
  on(L, 42.2, 2.5, 0);
  bx(L, '#2d3134', 45.5, 0.752, 7.0, 0.3, 0.015, 0.22);
  bx(L, '#d8dfe6', 45.35, 0.76, 7.0, 0.012, 0.2, 0.3, 0, 0, 0.25);
  bx(W, '#e6ddc8', 8.6, 0.752, 8.6, 0.5, 0.02, 0.7);
  for (let k = 0; k < 6; k++)
    bx(W, k % 2 ? '#d9c39a' : '#f1ede3', 8.6 + ((k % 3) - 1) * 0.12, 0.772, 8.4 + (k >> 1) * 0.16, 0.09, 0.06 + k * 0.03, 0.11, k);
  cup(W, 8.3, 8.0);
  cup(W, 8.9, 9.4, '#5b3520');

  // the west wing: planters between the tables, a high table by the windows, a warm-it-up corner, bags and half-finished lunches
  {
    const pot = (u, v, w, d, h = 0.62) => {
      bx(W, WOOD, u, 0.04, v, w, h - 0.04, d);
      for (const y of [0.2, 0.36]) bx(W, '#a77b4e', u, y, v, w + 0.012, 0.018, d + 0.012);
      bx(W, '#4a3a2c', u, h - 0.02, v, w - 0.08, 0.03, d - 0.08);
      block(W, u, v, w, d, h + 0.35);
      shade(W, u, v, w, d, 0.26, 0.25);
      const L2 = Math.max(w, d);
      for (let q = -L2 / 2 + 0.22; q < L2 / 2 - 0.1; q += 0.4) {
        const [x, z] = W.at(u + (w > d ? q : 0), v + (w > d ? 0 : q));
        green.push({ p: V(x, Y + h + R(0.18, 0.34), z), r: R(0.24, 0.32), f: 1.1 });
      }
    };
    pot(10.65, 8.4, 0.42, 3.0);
    pot(5.6, 2.2, 0.42, 1.9);
    pot(15.4, 11.6, 0.8, 0.8, 0.75);
    pot(0.2, 12.2, 0.8, 0.8, 0.75);
    // high table with stools
    ad(W, top(4.4, 0.66, 0.06, 0.05), '#cfa06a', 9.4, 1.0, 11.75);
    for (const q of [-1.9, 0, 1.9]) {
      bx(W, '#e8e7e1', 9.4 + q, 0, 11.75, 0.07, 1, 0.07);
      bx(W, '#e8e7e1', 9.4 + q, 0, 11.75, 0.09, 0.03, 0.56);
    }
    bx(W, STEEL, 9.4, 0.24, 11.75, 3.8, 0.03, 0.03);
    block(W, 9.4, 11.75, 4.4, 0.66, 1.1);
    shade(W, 9.4, 11.75, 4.4, 0.9, 0.2, 0.3);
    for (let k = 0; k < 5; k++)
      for (const q of [-1, 1]) {
        if (k === 3 && q > 0) continue;
        const u = 7.7 + k * 0.85 + (k % 2) * 0.06,
          v = 11.75 + q * (0.62 + (k % 3) * 0.05),
          i = W.at(u, v);
        cy(W, ['#ee8434', '#2b8c8c', '#f2f0ea', '#b5cf3e'][(k * 2 + (q > 0)) % 4], u, 0.7, v, 0.17, 0.05, 0.18, 9);
        cy(W, '#4b4038', u, 0.02, v, 0.02, 0.68, 0.02, 4);
        cy(W, '#4b4038', u, 0, v, 0.17, 0.02, 0.15, 9);
        ctx.disc(i[0], i[1], 0.17, RM.y, RM.y + 0.75);
      }
    bx(W, '#2d3134', 8.1, 1.05, 11.65, 0.3, 0.015, 0.22, 0.2);
    bx(W, '#c9d6e0', 8.1, 1.06, 11.76, 0.3, 0.2, 0.012, 0.2, -0.25);
    cy(W, '#c98a4a', 8.6, 1.05, 11.7, 0.034, 0.12, 0.044, 8);
    bx(W, '#33506e', 10.3, 1.05, 11.7, 0.21, 0.03, 0.29, 0.3);
    bx(W, '#f2efe6', 10.3, 1.08, 11.7, 0.2, 0.004, 0.28, 0.5);
    cy(W, '#7fb0a8', 10.7, 1.05, 11.8, 0.034, 0.21, 0.03, 8);
    // microwaves and hot water, against the glass to the courtyard
    const c = 10.9;
    bx(W, '#f3f2ee', c, 0, 0.42, 3.4, 0.9, 0.58);
    bx(W, WOOD, c, 0.9, 0.42, 3.5, 0.04, 0.64);
    for (let k = 0; k < 4; k++) {
      bx(W, k === 3 ? '#4f8f63' : '#e2e1db', c - 1.26 + k * 0.84, 0.08, 0.715, 0.8, 0.78, 0.015);
      bx(W, STEEL, c - 1.0 + k * 0.84, 0.74, 0.73, 0.16, 0.02, 0.02);
    }
    bx(W, '#22272a', c + 1.26, 0.6, 0.725, 0.4, 0.14, 0.012);
    block(W, c, 0.42, 3.5, 0.66, 0.98);
    for (const q of [-1.3, -0.7]) block(W, c + q, 0.3, 0.5, 0.2, 1.27, false, 0.98);
    shade(W, c, 0.42, 3.4, 0.6, 0.3);
    for (const q of [-1.3, -0.7]) {
      bx(W, '#e9e9e4', c + q, 0.94, 0.4, 0.5, 0.025, 0.36);
      bx(W, '#e9e9e4', c + q, 1.21, 0.4, 0.5, 0.02, 0.36);
      bx(W, '#dcdcd6', c + q, 0.94, 0.23, 0.5, 0.28, 0.02);
      bx(W, '#e9e9e4', c + q - 0.243, 0.94, 0.4, 0.014, 0.28, 0.36);
      bx(W, '#e9e9e4', c + q + 0.182, 0.94, 0.4, 0.136, 0.28, 0.36);
      glow(W, '#7fe0a0', c + q + 0.18, 1.17, 0.592, 0.07, 0.03, 0.01);
      for (let k = 1; k < 3; k++) bx(W, '#8d9496', c + q + 0.18, 1.0 + k * 0.045, 0.585, 0.07, 0.025, 0.01);
    }
    cy(W, '#c6cbcc', c + 0.1, 0.94, 0.4, 0.15, 0.4, 0.15, 14);
    cy(W, '#2b3032', c + 0.1, 1.34, 0.4, 0.15, 0.05, 0.1, 14);
    cy(W, '#2b3032', c + 0.1, 1.045, 0.6, 0.018, 0.03, 0.018, 12, 0, 0);
    bx(W, '#2b3032', c + 0.1, 1.05, 0.565, 0.024, 0.024, 0.08);
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 2 + k; j++)
        cy(W, k % 2 ? '#e2502e' : '#f3efe2', c + 0.55 + k * 0.17, 0.94 + j * 0.055, 0.42, 0.045, 0.06, 0.062, 8);
    bx(W, '#8c4a34', c + 1.35, 0.94, 0.4, 0.4, 0.018, 0.3);
    bx(W, '#8c4a34', c + 1.33, 0.96, 0.41, 0.4, 0.018, 0.3, 0.06);
    bx(W, DARK, c, 2.3, 0.3, 2.9, 0.42, 0.05);
    pic('warm', W, c, 2.51, 0.34, 2.8, 0.36);
    for (const q of [-1.2, 1.2]) bar(STEEL, W, c + q, 2.72, 0.3, W, c + q, H, 0.3, 0.01, 4);
    // what people leave: trays, bags on chairs, a high chair
    on(W, 3.2, 8.2, 1);
    cup(W, 3.6, 8.0);
    on(W, 12.4, 2.6, 0);
    on(W, 12.8, 3.4, 3);
    cup(W, 12.5, 3.0, '#e2b45a');
    on(W, 13.2, 9.0, 2);
    on(W, 12.8, 9.9, 0);
    cup(W, 13.0, 9.5);
    on(W, -1.9, 6.0, 1);
    on(W, -8.4, 5.6, 2);
    cup(W, -8.9, 5.2);
    on(W, 2.4, 4.4, 3);
    cup(W, 3.0, 4.0);
    bx(W, '#fff', 8.3, 0.752, 3.0, 0.13, 0.05, 0.09, 0.4);
    bx(W, '#fff', 13.1, 0.752, 8.4, 0.13, 0.05, 0.09, 1);
    for (const [u, v, k, r] of [
      [4.2, 9.5, '#33506e', 0.3],
      [9.45, 2.6, '#26282a', -0.4],
      [12.0, 9.95, '#c9582a', 0.2],
      [7.7, 9.4, '#5a7a52', 0.9],
    ]) {
      bx(W, k, u, 0, v, 0.32, 0.4, 0.17, r, -0.1);
      bx(W, k, u, 0.06, v + 0.09, 0.22, 0.2, 0.08, r);
      bx(W, '#15181a', u, 0.4, v, 0.05, 0.05, 0.03, r);
    }
    for (const a of [-1, 1])
      for (const d of [-1, 1]) bar('#c99a62', W, 6.9 + a * 0.24, 0, 4.4 + d * 0.24, W, 6.9 + a * 0.15, 0.86, 4.4 + d * 0.13, 0.018, 4);
    bx(W, '#c99a62', 6.9, 0.52, 4.4, 0.34, 0.03, 0.3);
    bx(W, '#c99a62', 6.9, 0.7, 4.24, 0.34, 0.2, 0.02);
    bx(W, '#c99a62', 6.9, 0.78, 4.58, 0.36, 0.02, 0.14);
    block(W, 6.9, 4.4, 0.45, 0.45, 0.9);
  }
  await ctx.breath?.();

  // ---- ceiling: light strips, fans, lamps
  for (let u = 3; u < 53; u += 4.2)
    for (const v of [7.45, 11.3])
      if (v < 11 || u < 40) {
        glow(L, '#fffdf6', u, H - 0.07, v, 2.6, 0.05, 0.09);
        bx(L, '#d8d8d2', u, H - 0.03, v, 2.7, 0.04, 0.16);
      }
  for (let u = 3; u < 16; u += 4.2) for (const v of [3.4, 9]) glow(W, '#fffdf6', u, H - 0.07, v, 2.6, 0.05, 0.09);
  const FAN = [...[6.6, 14.2, 21.8, 29.4, 37, 44.6].map((u) => [L, u, 8.8]), [W, 3, 6.4], [W, 9, 6.4]],
    fb = new Build();
  for (let i = 0; i < 4; i++)
    fb.box('#e9e8e2', Math.sin(i * 1.571) * 0.62, 0, Math.cos(i * 1.571) * 0.62, 0.13, 0.012, 1.05, i * 1.571, 0, 0.16);
  fb.cyl('#b9bfc1', 0, -0.07, 0, 0.1, 0.13, 0.13, 12);
  const fans = new T.InstancedMesh(fb.geo(), painted({}, 0.2), FAN.length),
    M = new T.Matrix4();
  fans.frustumCulled = false;
  for (const [f, u, v] of FAN) cy(f, '#b9bfc1', u, 2.95, v, 0.018, 0.75, 0.018, 6);
  const l0 = ctx.lamps.length;
  for (const [f, u, v] of [
    [L, 4, 7],
    [L, 12, 7],
    [L, 20, 7],
    [L, 28, 7],
    [L, 36, 6],
    [L, 45, 6],
    [W, 6, 5],
    [W, 13, 7],
  ]) {
    const [x, z] = f.at(u, v);
    ctx.lamp(x, Y + 3.2, z, 30, 13, '#fff1da', 0.75);
  }
  await ctx.breath?.();
  const lamps = ctx.lamps.slice(l0);
  {
    const [x, z] = L.at(9.5, -3);
    ctx.lamp(x, Y + 3.2, z, 20, 11, '#ffe9c8', 0.3);
  }

  // ---- balcony over the courtyard and the wooden stairs
  b = out;
  const BU = [36, 53.4],
    BV = -4.7;
  ctx.floor(L.poly(...BU, BV, 0), RM.y, { name: 'Canteen balcony' });
  for (let v = -0.09; v > BV; v -= 0.2) bx(L, (v * 5) % 2 > -1 ? '#a77b4e' : '#b58857', 44.7, -0.05, v, 17.4, 0.055, 0.185);
  bx(L, WHITE, 44.7, -0.5, BV - 0.06, 17.5, 0.5, 0.14);
  bx(L, LIME, 44.7, -0.55, BV / 2 - 1.2, 17.4, 0.06, 2.6);
  for (const u of [38.5, 45, 51.5]) {
    const [x, z] = L.at(u, BV + 0.35);
    b.cyl('#e9e8e2', x, 0, z, 0.16, 4.5, 0.16, 12);
    ctx.disc(x, z, 0.2, 0, 4.4);
  }
  const leaf = [],
    planter = (u0, u1, v) => {
      bx(L, WHITE, (u0 + u1) / 2, 0, v, u1 - u0, 0.55, 0.42);
      bx(L, '#4a3a2c', (u0 + u1) / 2, 0.53, v, u1 - u0 - 0.06, 0.03, 0.36);
      for (let u = u0 + 0.25; u < u1 - 0.1; u += 0.42) {
        const [x, z] = L.at(u, v - R(-0.02, 0.18));
        leaf.push({ p: V(x, Y + R(0.6, 0.78), z), r: R(0.24, 0.36), f: 0.8 });
        if (R(0, 1) < 0.5) {
          const [a, q] = L.at(u, v - 0.36);
          leaf.push({ p: V(a, Y + R(0.05, 0.35), q), r: 0.2, f: 1.5 });
        }
      }
    };
  await ctx.breath?.();
  planter(37, 53.2, BV + 0.24);
  block(L, 45.2, BV + 0.24, 16.6, 0.46, 1.05);
  const rail = (u0, v0, u1, v1) => {
    bar(STEEL, L, u0, 1.08, v0, L, u1, 1.08, v1, 0.028, 8);
    pane(L, u0, v0, u1, v1, 0.05, 1.05, 0.12);
    ctx.wall(...L.at(u0, v0), ...L.at(u1, v1), 0.12, RM.y, RM.y + 1.1, false);
  };
  bar(STEEL, L, 36.9, 1.08, BV + 0.03, L, 53.4, 1.08, BV + 0.03, 0.028, 8);
  for (let u = 37; u < 53.5; u += 1.82) bar(STEEL, L, u, 0.5, BV + 0.03, L, u, 1.08, BV + 0.03, 0.014);
  rail(53.35, 0, 53.35, BV);
  rail(36.05, 0, 36.05, -2.1);
  rail(36.05, BV, 37, BV);
  const RUN = 10,
    T0 = 36,
    sv = -3.55,
    sw = 2.1,
    foot = L.at(T0 - RUN, sv),
    head = L.at(T0 + 0.1, sv);
  ctx.ramp([foot[0], 0, foot[1]], [head[0], RM.y, head[1]], sw);
  const n = 28,
    G0 = -Y;
  for (let i = 0; i < n; i++) {
    const u = T0 - RUN + (i + 0.5) * (RUN / n),
      y = G0 + (i + 1) * (RM.y / n);
    bx(L, i % 2 ? '#b58857' : '#a77b4e', u, y - 0.06, sv, RUN / n + 0.04, 0.06, sw);
    if (i % 2 === 0) for (const q of [-1, 1]) bar(STEEL, L, u, y, sv + q * (sw / 2), L, u, y + 1, sv + q * (sw / 2), 0.012, 4);
  }
  const slope = Math.atan2(RM.y, RUN),
    len = Math.hypot(RM.y, RUN);
  await ctx.breath?.();
  for (const q of [-1, 1]) {
    const v = sv + q * (sw / 2 + 0.03),
      [x, z] = L.at(T0 - RUN / 2, v);
    b.box('#8d6236', x, RM.y / 2 - 0.28, z, len, 0.3, 0.07, L.h, 0, slope);
    bar('#8d6236', L, T0 - RUN, G0 + 1.05, v, L, T0, 1.02, v, 0.035, 8);
    for (let k = 0; k < 6; k++) {
      const u = T0 - RUN + (k + 0.5) * (RUN / 6),
        y = (k + 0.5) * (RM.y / 6),
        [a, c] = L.at(u, v);
      ctx.rbox(a, c, RUN / 6, 0.12, L.h, Math.max(0, y - 0.5), y + 1.3);
    }
  }
  b = inn;
  const BT = [table(L, 42, -2.2, 0.8, 0.8, true, 0), table(L, 46.6, -2.2, 0.8, 0.8, true, 0), table(L, 51, -2.2, 0.8, 0.8, true, 5)];
  lay(L, trayB('#8c4a34'), 46.6, 0.752, -2.2);
  lay(
    L,
    stat('dm', () => dishBuild('chicken', { style: 'steamed' }, 1)),
    46.6,
    0.76,
    -2.2,
  );
  {
    const [x, z] = L.at(44.5, -1.5);
    ctx.lamp(x, Y + 2.8, z, 16, 10, '#ffd9a0', 0);
  }
  await ctx.breath?.();
  for (const u of [40, 44.6, 49]) {
    bx(L, DARK, u, 2.6, -0.06, 0.16, 0.24, 0.12);
    glow(L, '#ffe0a8', u, 2.62, -0.13, 0.1, 0.16, 0.03);
  }

  // ---- things that move: chairs, fans, steam, mynahs, props
  const bounce = { value: 0 };
  (ctx.onNight ??= []).push((n) => {
    bounce.value = 0.02 + n * 0.2;
  });
  const mat = indoor(painted({}, 0.6), { fill: bounce }),
    mesh = inn.mesh(mat, false);
  g.add(mesh, out.mesh(mat), food.mesh(indoor(painted({ roughness: 0.35 }, 0), { fill: bounce }), false));
  const surf = s.mesh(indoor(surfaces(L.h), { fill: bounce }), false);
  g.add(surf);
  const signs = at.mesh();
  g.add(signs, cl.mesh(), chairs(ch, COL, bounce), fans, pr);
  pr.castShadow = false;
  fans.castShadow = false;
  const { leafM, crown } = foliage();
  leaf.push(...green);
  const lf = new T.Mesh(crown(leaf, 13, 0.18, '#7fae4e'), leafM);
  lf.receiveShadow = true;
  g.add(lf);
  const SN = steam.length * 3,
    sp = new Float32Array(SN * 3),
    sg = new T.BufferGeometry();
  await ctx.breath?.();
  sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  const sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  {
    const q = sc.getContext('2d'),
      r = q.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,.5)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = r;
    q.fillRect(0, 0, 64, 64);
  }
  const puffs = new T.Points(
    sg,
    new T.PointsMaterial({ map: new T.CanvasTexture(sc), size: 0.55, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  puffs.frustumCulled = false;
  puffs.renderOrder = 3;
  g.add(puffs);
  const sw0 = steam.map(([u, y, v]) => {
    const [x, z] = L.at(u, v);
    return [x, Y + y, z];
  });
  // mynahs: brown body, black head, yellow beak, eye patch and legs, white in the wing
  const birdy = (fly) => {
    const q = new Build(),
      e = (c, x, y, z, r, k, rx = 0) => q.add(new T.SphereGeometry(r, 8, 6), c, x, y, z, 0, rx, 0, k);
    e('#4b372c', 0, 0.115, 0, 0.06, [0.85, 0.85, 1.45], -0.25);
    e('#1f1c1d', 0, 0.175, 0.07, 0.036, [0.95, 1, 1.1]);
    q.add(new T.ConeGeometry(0.011, 0.045, 5), '#f0b323', 0, 0.172, 0.122, 0, 1.57);
    for (const x of [-1, 1]) {
      e('#f0b323', x * 0.03, 0.18, 0.085, 0.011, 1);
      if (!fly) {
        q.bar('#f0b323', V(x * 0.022, 0, 0.012), V(x * 0.022, 0.08, 0), 0.0055, 4);
        q.box('#f0b323', x * 0.022, 0, 0.02, 0.016, 0.006, 0.05);
        e('#33261f', x * 0.046, 0.125, -0.02, 0.05, [0.35, 0.75, 1.45], -0.25);
        e('#f4f1ea', x * 0.058, 0.115, -0.03, 0.018, [0.4, 0.7, 1.6], -0.25);
      } else {
        q.box('#33261f', x * 0.12, 0.13, -0.01, 0.16, 0.008, 0.1, 0, 0, x * 0.35);
        q.box('#f4f1ea', x * 0.15, 0.142, -0.015, 0.06, 0.008, 0.07, 0, 0, x * 0.35);
        q.box('#33261f', x * 0.24, 0.165, -0.03, 0.12, 0.008, 0.07, 0, 0, x * 0.2);
      }
    }
    q.box('#1f1c1d', 0, 0.085, -0.115, 0.045, 0.01, 0.09, 0, 0.25);
    return new T.InstancedMesh(q.geo(), painted({ roughness: 0.6 }, 0), 3);
  };
  const bs = birdy(false),
    bf = birdy(true);
  await ctx.breath?.();
  bs.frustumCulled = bf.frustumCulled = false;
  g.add(bs, bf);
  const spotB = [
      [46.45, 0.8, -2.0],
      [47.1, 0, -1.2],
      [45.4, 0, -2.9],
      [42.3, 0.752, 2.3],
      [44.4, 0, -0.7],
      [48.4, 0, -1.8],
    ],
    rails = [
      [43, 1.1, BV + 0.03],
      [47.4, 1.1, BV + 0.03],
      [50.3, 1.1, BV + 0.03],
    ].map((q) => L.at(q[0], q[2]).toSpliced(1, 0, Y + q[1])),
    ground = spotB.map((q) => L.at(q[0], q[2]).toSpliced(1, 0, Y + q[1])),
    prey = { q: null, t: 0 },
    birds = [0, 1, 2].map((i) => ({ p: V(...ground[i]), a: null, b: null, t: 0, h: i * 2, wait: 2 + i * 1.7, up: false, i })),
    flyTo = (q, to, up) => {
      q.a = q.p.clone();
      q.b = V(...to);
      q.t = 0;
      q.up = up;
      q.d = Math.max(0.5, q.a.distanceTo(q.b) / 5);
      q.h = Math.atan2(q.b.x - q.a.x, q.b.z - q.a.z);
    },
    ZERO = new T.Matrix4().makeScale(0, 0, 0);
  await ctx.breath?.();
  let game = null;
  const ds = V(1, 1, 1),
    qt = new T.Quaternion(),
    eu = new T.Euler(0, 0, 0, 'YXZ');
  ctx.update((dt, t, me) => {
    if (!g.visible) return;
    const day = ctx.night < 0.7,
      open = (ctx.hour ?? 12) >= 6.8 && (ctx.hour ?? 12) < 20.7;
    FAN.forEach(([f, u, v], i) => {
      const [x, z] = f.at(u, v);
      fans.setMatrixAt(i, M.makeRotationY(t * (3.2 + (i % 3) * 0.4)).setPosition(x, Y + 2.92, z));
    });
    fans.instanceMatrix.needsUpdate = true;
    puffs.visible = open;
    for (let i = 0; i < SN; i++) {
      const q = sw0[i % sw0.length],
        k = (t * 0.32 + i * 0.37 + ((i / sw0.length) | 0) / 3) % 1;
      sp[i * 3] = q[0] + Math.sin(t * 0.9 + i) * 0.1 * k;
      sp[i * 3 + 1] = k > 0.97 ? -50 : q[1] + k * 0.75;
      sp[i * 3 + 2] = q[2] + Math.cos(t * 0.8 + i * 2) * 0.1 * k;
    }
    sg.attributes.position.needsUpdate = true;
    let nf = 0;
    birds.forEach((q, i) => {
      if (!day) {
        bs.setMatrixAt(i, ZERO);
        bf.setMatrixAt(i, ZERO);
        return;
      }
      let y = 0,
        pitch = 0;
      if (q.b) {
        q.t += dt / q.d;
        const k = clamp(q.t, 0, 1);
        q.p.lerpVectors(q.a, q.b, k);
        y = Math.sin(k * Math.PI) * (q.d > 0.55 ? 0.9 : 0.12);
        if (q.t >= 1) q.b = null;
      } else {
        q.wait -= dt;
        const near = Math.hypot(me.x - q.p.x, me.z - q.p.z) < (q.eat ? (me.v > 2.2 ? 1.6 : 0.5) : 1.7) && Math.abs(me.y - RM.y) < 1.5;
        if (near && !q.up) {
          flyTo(q, rails[i], true);
          q.wait = 5 + i * 2;
          if (q.eat) {
            q.eat = null;
            if (ctx.meals?.gain('mynah', { sanity: 3 })) ctx.meals.A().toast('It leaves. It will be back. It pays no school fees.', 3);
          }
        } else if (q.eat && !q.eat.gone && !q.eat.held && Math.hypot(q.eat.at.x - q.p.x, q.eat.at.z - q.p.z) < 0.35 && q.wait > 0) {
          q.up = false;
          q.h = Math.atan2(q.eat.at.x - q.p.x, q.eat.at.z - q.p.z);
          q.peck = (q.peck ?? 1.2) - dt;
          if (q.peck < 0) {
            q.peck = 1.5;
            const L2 = q.eat.bites,
              k = L2?.findLastIndex((n) => n.visible) ?? -1;
            if (k >= 0) {
              L2[k].visible = false;
              ctx.hands?.sound('squeak', q.p, 0.8, 1.7);
              if (!prey.said || t - prey.said > 25) {
                prey.said = t;
                ctx.meals
                  ?.A()
                  ?.toast(
                    pick([
                      'A mynah is eating your lunch. YOUR lunch.',
                      'It takes the best piece first. It always knows.',
                      'Run at them! Wave! Throw something!',
                    ]),
                    3,
                  );
              }
            } else q.wait = -1;
          }
        } else if (q.wait < 0) {
          q.wait = 1.4 + ((t * 7 + i * 3) % 4);
          const sn = game?.snack(me);
          q.eat = sn;
          const to = sn
            ? [sn.at.x + Math.cos(i * 2.1) * 0.19, sn.at.y - 0.03, sn.at.z + Math.sin(i * 2.1) * 0.19]
            : ground[(i * 2 + Math.floor(t * 1.3)) % ground.length];
          if (sn) q.wait = 9;
          if (birds.every((r) => r === q || Math.hypot(r.p.x - to[0], r.p.z - to[2]) > 0.3)) flyTo(q, to, false);
        }
        pitch = q.up ? 0 : Math.max(0, Math.sin(t * 5 + i * 2.2)) ** 6 * 0.9;
        if (q.wait % 1.3 < 0.03) q.h += 0.9;
      }
      const fl = q.b && q.d > 0.55;
      ds.set(1.25, 1.25 * (fl ? Math.sin(t * 34 + i) * 2.6 + 0.4 : 1), 1.25);
      M.compose(V(q.p.x, q.p.y + y, q.p.z), qt.setFromEuler(eu.set(pitch, q.h, 0)), ds);
      (fl ? bf : bs).setMatrixAt(i, M);
      (fl ? bs : bf).setMatrixAt(i, ZERO);
      nf += fl ? 1 : 0;
    });
    bs.instanceMatrix.needsUpdate = bf.instanceMatrix.needsUpdate = true;
    bf.visible = nf > 0;
    bs.visible = day;
  });
  await ctx.breath?.();
  // leftover catering appears in the afternoon
  const CT = [5.2, 11],
    buffet = () => {
      const a = [];
      const q = (u, y, v, w, h, d, c, r = 0) => {
        const [x, z] = W.at(CT[0] + u, CT[1] + v);
        a.push([x, Y + y, z, w, h, d, W.h + r, c]);
      };
      q(0, 0, 0, 3.2, 0.74, 0.8, '#f7f5ef');
      q(0, 0.74, 0, 3.3, 0.02, 0.86, '#fff');
      [-1.15, -0.4, 0.35].forEach((u, i) => {
        q(u, 0.76, 0, 0.6, 0.2, 0.42, '#b9bfc1');
        q(u, 0.95, 0.02, 0.52, 0.03, 0.34, ['#e8c46a', '#c4472a', '#e2b45a'][i]);
        q(u, 0.98, -0.2, 0.56, 0.3, 0.03, '#d5dadb');
      });
      q(1.1, 0.76, 0, 0.3, 0.12, 0.3, '#efe6d2');
      q(1.1, 0.88, 0, 0.26, 0.01, 0.26, '#f6f0df');
      q(1.42, 0.76, 0.2, 0.12, 0.2, 0.12, '#d8456b');
      return a;
    };
  let feast = false;
  {
    const [x, z] = W.at(...CT);
    ctx.rbox(x, z, 3.3, 0.86, W.h, RM.y, RM.y + 0.9);
  }
  await ctx.breath?.();
  bx(W, '#e8e7e1', CT[0], 0, CT[1], 3.1, 0.7, 0.7);
  ad(W, top(3.2, 0.8, 0.05), '#cfa06a', CT[0], 0.7, CT[1]);
  (ctx.onNight ??= []).push((night, hour) => {
    const h = hour,
      open = h >= 6.8 && h < 20.7;
    signs.material.color.setScalar(open ? 1 : 0.42);
    lamps.forEach((l) => (l.power = open ? 30 : 13));
    const f = h >= 14 && h < 16.6;
    if (f !== feast) {
      feast = f;
      pr.set('feast', f ? buffet() : []);
    }
  });
  ctx.room(g, -108, RM.y, -36, 50, 7);
  {
    const [x, z] = L.at(36.5, 2.2);
    ctx.exitCanteen = [x, z];
  }

  // ================================================================ things to do
  const sAt = (f, u, v) => {
      const [x, z] = f.at(u, v);
      return [x, RM.y, z];
    },
    stallU = (i) => U0 + (i + 0.5) * SW,
    dayKey = (api) => api.S.week * 10 + api.S.day;
  {
    const [x, z] = L.at(stallU(0) - 0.2, 4.35);
    ctx.place('kopi', x, RM.y, z, L.h + Math.PI);
  }
  {
    const [x, z] = L.at(stallU(1) + 1.45, 4.1);
    ctx.place('lunch', x, RM.y, z, L.h + Math.PI);
  }
  await ctx.breath?.();
  ctx.spot({
    id: 'dsbj',
    at: sAt(W, 1.7, 1.1),
    r: 1.7,
    text: 'Check the DSBJ board',
    act: async (api) => {
      const h = api.hour,
        k = dayKey(api);
      api.sfx('tick');
      if (h >= 14 && h < 16.6 && api.flag('feastDay') !== k) {
        await api.ask(
          'DSBJ board',
          'New note, still wet: "Seminar leftovers, canteen west side, by the window. Bee hoon, samosa, one lonely fruit platter. DSBJ!!"',
          [['Walk fast, but not running', 1]],
        );
        api.toast('West window, long white table. Go.');
      } else
        await api.ask(
          'DSBJ board',
          h < 14
            ? 'Yesterday\'s notes only. "Pizza L5" is crossed out, and under it: "you are 11 hours late". Seminars end around 2. Come back then.'
            : 'A drawing of an empty tray with a sad face. Somebody signed it.',
          [['Noted', 1]],
        );
    },
  });
  await ctx.breath?.();

  // ================================================================ people
  const stand = (f, u, v, r = 0) => ({ at: sAt(f, u, v), h: f.h + r }),
    BACK = Math.PI,
    BLACK = [4, 11, 18, 25, 32],
    man = (q) => ctx.person(q);
  man({
    ...stand(L, stallU(0) + 0.2, 2.4),
    look: { like: 'uncle1', apron: '#7a2f1d' },
    name: 'Uncle Lim',
    hours: [6.5, 21],
    lines: [
      'Boy ah girl ah, kopi or teh? Queue moving, brain also must move.',
      'Kosong means no sugar, no milk. Like your bank account.',
      "Seven o'clock I open. The first five are always architecture, and they never slept.",
      'Malt dinosaur after 9 am only. In the morning I have no time for dinosaurs.',
      'You want less ice? Less ice, more drink. I also lose money, never mind.',
    ],
  });
  man({
    ...stand(L, stallU(1) - 0.5, 2.4),
    look: { like: 'auntie1', apron: '#d9a11e' },
    name: 'Auntie Geok',
    hours: [7.5, 20.7],
    lines: [
      'Steamed or roasted?',
      "Chilli take yourself. Don't take five.",
      'Lunch time come at 11.45. At 12 everybody comes at the same time.',
      'Next! Yes, you, with the cardboard.',
    ],
    talk: async (api) => {
      const tired = api.S.energy < 45,
        k = dayKey(api),
        got = api.flag('geok') === k;
      if (tired && !got) {
        const w = await api.ask('Auntie Geok', "Aiyo, look at your face. When did you last sleep? Never mind, don't tell me.", [
          ['I am fine, Auntie', 0],
          ['Monday', 1],
          ['What is sleep', 2],
        ]);
        await api.ask(
          'Auntie Geok',
          [
            'Fine, fine. All of you say fine. Take.',
            "Today is what day? No, don't answer. Take.",
            "Don't be funny. Eat first, then be funny. Take.",
          ][w] + ' She adds a second scoop of rice and half an egg, and hits your hand when you reach for your card.',
        );
        api.flag('geok', k);
        api.sfx('good');
        api.fx({ energy: 9, sanity: 8 });
        api.toast('Extra rice, no charge. Engineering cannot measure this.', 4.5);
        return;
      }
      const w = await api.ask(
        'Auntie Geok',
        got ? 'Eat already? Then why still standing here?' : 'Today colour not bad. Steamed or roasted?',
        [
          ['Steamed', 0],
          ['Roasted', 1],
          ['Which is better?', 2],
        ],
      );
      await api.ask(
        'Auntie Geok',
        [
          'Good. The steamed one tells you if the stall is any good.',
          "Roasted finish by one o'clock. After that only wings and regret.",
          'You ask me to choose between my own chickens?',
        ][w],
      );
      if (!api.S.flags?.geokMet) {
        api.flag('geokMet', 1);
        api.fx({ sanity: 3 });
      }
    },
  });
  await ctx.breath?.();
  man({
    ...stand(L, stallU(2) - 0.6, 2.35),
    look: { like: 'auntie4', apron: '#2f6b46' },
    name: 'Auntie Lian',
    hours: [7.8, 20.6],
    lines: [
      'Point, don\'t describe. "The green one" is four things.',
      'Curry on rice? Everybody say yes, then complain.',
      'You architecture? Then today you eat only one meat, I know.',
      'The cabbage never let anybody down.',
      'Fish is market price. The market is me.',
    ],
  });
  man({
    ...stand(L, stallU(3) + 0.3, 2.3),
    look: { like: 'uncle3', apron: '#2b4f7d' },
    name: 'Uncle Seng',
    hours: [8, 20.5],
    lines: [
      'Chilli or no chilli? Say before I put.',
      'Number 41! 41! Where is 41?',
      'Ban mian four minutes. You cannot rush water.',
      'Last time I worked on site. Now I build noodles. Less rain.',
    ],
  });
  await ctx.breath?.();
  man({
    ...stand(L, stallU(4) + 1.3, 2.3),
    look: { like: 18, sex: 'm', top: 'tee', topC: '#26282c', apron: '#a81f1f', bag: null },
    name: 'Mala boss',
    hours: [10, 20.5],
    lines: [
      'Your bowl is one kilo already. Feeding who?',
      'Da la is not a personality.',
      'Everybody says add one more potato. Then they cry at the scale.',
      'Yesterday one boy ordered da la before his crit. I never saw him again.',
    ],
  });
  man({
    ...stand(L, stallU(5) + 0.9, 2.35),
    look: { like: 'auntie2', hair: 'tudung', tudungC: '#c9b7a4', topC: '#5c7fa3', apron: '#146a5a' },
    name: 'Kak Yati',
    hours: [7.8, 20.5],
    lines: [
      'Sambal today a bit strong, ya. I warn you first.',
      'Trays from here go back to the teal rack, dik. Thank you.',
      'Morning nasi lemak finish by ten. Sleep early, eat early.',
      'You all carry so much wood. Building a house or what?',
      'Teh tarik? Wait, I pull properly.',
    ],
  });
  await ctx.breath?.();
  man({
    ...stand(L, stallU(6) + 0.2, 2.3),
    look: { like: 'uncle5', skin: '#7d5238', apron: '#2c2f36' },
    name: 'Uncle Raj',
    hours: [10, 20.5],
    lines: [
      'Buzzer will ring. Do not shake the buzzer.',
      'Black pepper is my own recipe. Mushroom is also my own recipe.',
      'Fries finish at seven. Then it becomes mashed potato, by policy.',
      'Chicken chop, no coleslaw? Who hurt you?',
    ],
  });
  man({
    ...stand(L, 36.3, 2.05),
    look: { like: 'auntie3', hair: 'tudung', tudungC: '#5d6b5c', topC: '#6b8f6a' },
    name: 'Mdm Sal',
    hours: [8, 20.8],
    lines: [
      'Thank you ah. Put here, I settle.',
      'Brown tray left, green tray right. Easy.',
      'The birds are faster than the students. Clear quickly.',
      'Yesterday I found one ruler, two chargers and one retainer.',
      'You return the tray, your mother raised you well.',
      "Four o'clock is quiet. I like four o'clock.",
    ],
  });
  await ctx.breath?.();
  const TA = RC[7]; // the studio table, west wing
  man({
    ...TA[1],
    look: { like: 4, sex: 'f', hair: 'bob', top: 'tee', topC: '#17181b', print: null, bottomC: '#1c1d21', lanyard: false },
    name: 'Mei Xuan, year 2',
    hours: [10, 23.5],
    lines: [
      'The model is not finished. It is "open-ended".',
      'We are not eating. We are having a site meeting with noodles.',
      'He said "interesting". Is that good? Tell me honestly.',
    ],
    talk: async (api) => {
      const w = await api.ask(
        'Mei Xuan, all in black',
        'Eh, sit. Quick, look at this massing. Honest opinion. The jury likes to ask "why is it like that".',
        [
          ['It needs a void', 'v'],
          ['Very strong diagram', 's'],
          ['Is that my glue?', 'g'],
          ['Why is it like that?', 'w'],
        ],
      );
      await api.ask(
        { v: 'Hafiz', s: 'Mei Xuan', g: 'Hafiz', w: 'Mei Xuan' }[w],
        {
          v: 'Everything needs a void. My bank account also has a void.',
          s: 'You are lying, but nicely. Take a fishball.',
          g: 'Our glue. We are a collective now. Here, there is a bit left.',
          w: 'Get out. Okay, sit down. But get out.',
        }[w],
      );
      const [x, z] = W.at(8.7, 9.6);
      if (w === 'v')
        pr.set('void', [
          [x, Y + 0.772, z, 0.1, 0.12, 0.1, 0.4, '#f1ede3'],
          [x + 0.13, Y + 0.772, z, 0.08, 0.02, 0.08, 0.1, '#d9c39a'],
        ]);
      gain(api, 'asdtable', { sanity: { v: 4, s: 5, g: 6, w: 7 }[w] });
      api.pass(5, false);
    },
  });
  await ctx.breath?.();
  man({
    ...TA[2],
    look: { like: 11, sex: 'm', hair: 'curtain', top: 'tee', topC: '#17181b', print: null, bottomC: '#1c1d21', lanyard: false },
    name: 'Hafiz',
    hours: [10, 23.5],
    lines: [
      'If I put the rice bowl here it is a cooling tower. See? Context.',
      'Studio is 80 hours. The other subjects are a rumour.',
      'Do you have a spare blade? Mine is more like a spoon.',
      'I dreamt in plan view last night.',
      'All of us wearing black was not planned.',
    ],
  });
  man({
    ...TA[4],
    look: {
      like: 25,
      sex: 'f',
      hair: 'bun',
      glasses: 'round',
      top: 'tee',
      topC: '#17181b',
      print: null,
      bottomC: '#1c1d21',
      lanyard: false,
    },
    name: 'Jo',
    hours: [11, 23.5],
    lines: [
      'I have a rule: no laptop at the dining table. Today I am breaking it.',
      'Wednesday afternoon is free. I will sleep. I will definitely not go to studio.',
      'My section is so good that my plan is jealous.',
      'Balsa went up again. I am eating plain rice in solidarity.',
    ],
  });
  await ctx.breath?.();
  man({
    ...RC[6][3],
    look: { like: 9, sex: 'm', hair: 'short', glasses: 'round' },
    name: 'Zhi Wei, CSD',
    pose: 'type',
    hours: [9, 23],
    lines: [
      'The canteen wifi is faster at this table. Do not tell anyone.',
      'My code works. I just do not know which version.',
      "You ASD people eat at four o'clock. Is that lunch or dinner?",
      'I came for five minutes. That was before lunch.',
    ],
  });
  man({
    ...RC[8][0],
    look: { like: 20, sex: 'f', hair: 'bob' },
    name: 'Amirah, year 1',
    hours: [11, 14.5],
    lines: [
      'I chope for six people. Two came. Now everybody is looking at me.',
      'The mee goreng auntie gave me extra egg. Best day this week.',
      'Is it true that studio never closes?',
    ],
  });
  await ctx.breath?.();
  man({
    ...RC[8][3],
    look: { like: 24, sex: 'm', hair: 'fringe' },
    name: 'Joel, year 1',
    hours: [11, 14.5],
    lines: [
      'I am the second person. The other four are "on the way".',
      'On the way means still in the lift.',
      'Physics at two. I need this rice.',
    ],
  });
  man({
    ...RC[9][5],
    look: { like: 27, sex: 'f', hair: 'pony' },
    name: 'Kavya, ESD',
    pose: 'sit',
    hours: [12, 20],
    lines: [
      'I modelled the chicken rice queue. The answer is: come at 11.20.',
      'Average wait 14 minutes. Standard deviation: one professor.',
      'Sit, sit. Nobody is coming.',
    ],
  });
  const TE = RA[5];
  await ctx.breath?.();
  man({
    ...TE[0],
    look: { like: 5, sex: 'm', skin: '#8a5a3c', hair: 'short' },
    name: 'Arjun, EPD',
    hours: [11, 21],
    lines: [
      'Tolerance is 0.05. Your "about 3 mm" hurts me personally.',
      'The gearbox works. The box around it does not.',
      'You architects have the best models. Do they move? No. Okay.',
      'We booked the mill at 2. If the chicken rice queue moves.',
    ],
  });
  man({
    ...TE[3],
    look: { like: 14, sex: 'f', hair: 'pony' },
    name: 'Wen Qi, EPD',
    hours: [11, 21],
    lines: [
      'We are building a fan to test a fan.',
      'Our robot fell off the table. We call it a drop test.',
      'Can you render this for us? We pay in bubble tea.',
      'It passed simulation. The table did not simulate.',
    ],
  });
  await ctx.breath?.();
  man({
    ...TE[4],
    look: { like: 3, sex: 'm', hair: 'fringe' },
    name: 'Darren, EPD',
    hours: [11, 15],
    lines: [
      'I ordered da la. Please continue without me.',
      'Report is due 11.59 tonight. It is a team effort, meaning me.',
      'Does anybody have milk? Asking for me.',
      'I am fine. Why is the ceiling loud?',
    ],
  });
  const RP = [
    [38, 5],
    [31, 4.9],
    [22, 4.75],
    [31, 5],
    [38, 5.2],
    [45, 5],
  ].map((q) => L.at(...q));
  man({
    at: [RP[0][0], RM.y, RP[0][1]],
    h: 0,
    look: { like: 16, sex: 'm', hair: 'short', top: 'long', topC: '#2b8c8c', bag: 'pack', bagC: '#e07a2e', prop: 'bag' },
    name: 'Delivery rider',
    pose: 'walk',
    path: RP,
    speed: 1,
    hours: [11, 21.5],
    lines: [
      'Order for "Building 4". Building 1, 2, 3, 5. Where is 4?',
      'The map says I am standing in it.',
      'I went round three times already. The customer is typing.',
      'Even the guard laughed at me.',
    ],
    talk: async (api) => {
      if (api.flag('rider') === dayKey(api)) {
        await api.ask(
          'Delivery rider',
          'Found the customer already. He was at building 5 the whole time. He put 4 because "it comes after 3".',
        );
        return;
      }
      const w = await api.ask(
        'Delivery rider',
        'Bro, sorry. Order says "Building 4, level 2". I see 1, 2, 3 and 5. Where did you all put 4?',
        [
          ['There is no building 4', 0],
          ['Try building 5, just opposite', 1],
          ['Building 4 is a state of mind', 2],
          ['Give me, I will find him', 3],
        ],
      );
      const q = [
        'Then who is eating this? The building not built yet, the customer is hungry already?',
        'Across the road, level 2? Okay, okay. You are the first person who knows anything here.',
        'The soup is also a state of mind. It is becoming cold.',
        'Serious? You sure? Fab Lab, then. He just wrote "near the loud machine".',
      ][w];
      await api.ask('Delivery rider', q);
      if (w === 1 || w === 3) {
        api.flag('rider', dayKey(api));
        if (w === 3) api.pass(12);
        api.fx({ sanity: w === 3 ? 7 : 5, cash: w === 3 ? 3 : 0, energy: w === 3 ? -3 : 0 });
        api.sfx('good');
        api.toast(
          w === 3
            ? 'A first-year in goggles tips you $3. Mystery of building 4: closed.'
            : 'He gives you a thumbs up from the balcony stairs.',
          4.5,
        );
      } else api.fx({ sanity: 1 });
    },
  });
  await ctx.breath?.();
  man({
    ...RC[1][3],
    look: { like: 7, sex: 'f', hair: 'curly' },
    name: 'Nadia, exchange',
    pose: 'type',
    hours: [9, 18],
    lines: [
      'I left my laptop here for an hour and nobody took it. A tissue was guarding it.',
      'In my city lunch is one thing. Here it is a whole decision tree.',
      'What does "can" mean today? Yes, or yes but no?',
      'I asked for mild. My ears are ringing.',
    ],
  });
  man({
    ...BT[0][0],
    look: 9,
    name: 'Somebody in a hoodie',
    hours: [8, 24],
    lines: [
      'The birds have a system. That one is the lookout.',
      'I come here because the wifi cannot find me.',
      'Stairs go straight down to the courtyard. Nobody uses them, everybody should.',
      'It is breezier here than in the simulation we made of it.',
    ],
  });
  await ctx.breath?.();
  man({
    ...RB[5][1],
    look: { like: 15, sex: 'm', hair: 'fringe' },
    name: 'Kai Ming',
    pose: 'type',
    hours: [8, 22],
    lines: [
      'The lecture is at 9. I am in a lecture now, spiritually.',
      'I am choping this seat for four people. Three are imaginary.',
      'If you see free food, you tell me first. DSBJ.',
      'I have eaten chicken rice eleven days in a row. I feel nothing. I feel great.',
    ],
  });
  man({
    ...RA[8][1],
    look: { like: 'staff', sex: 'f', hair: 'tudung' },
    name: 'Farah, admin office',
    hours: [11.5, 14],
    lines: [
      'Your form is missing one signature. It is always one signature.',
      'Lunch is the only meeting I accept.',
      'Go to the one-stop counter before four. After four it is a no-stop counter.',
      'Year 2 again? You all look like year 5.',
    ],
  });
  await ctx.breath?.();
  for (const q of SEATS)
    if (ctx.people.some((o) => Math.hypot(o.at[0] - q.at[0], o.at[2] - q.at[2]) < 0.35 && Math.abs(o.at[1] - RM.y) < 1)) q.used = true;
  await ctx.breath?.();
  game = play(ctx, {
    L,
    W,
    g,
    Y,
    RM,
    stallU,
    tables: TABLES,
    get seats() {
      return SEATS.filter((q) => !q.used);
    },
    man: (q) => ctx.person(q),
    pr,
  });
}
