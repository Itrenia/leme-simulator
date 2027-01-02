// Everything drawn in the studio: pinned drawings (atlas A), whiteboard, notices, mats and screens (atlas B). All invented.
import * as T from '../../engine/three.module.min.js';
let sd = 91;
export const rr = (a = 1, b) => {
  sd = (sd * 16807) % 2147483647;
  const v = sd / 2147483647;
  return b === undefined ? v * a : a + v * (b - a);
};
/** Pixel boxes [x, y, w, h] in the 1024 atlases. */
export const A = {
  section: [0, 0, 340, 240],
  plan: [342, 0, 340, 240],
  site: [684, 0, 340, 240],
  axo: [0, 242, 340, 240],
  elev: [342, 242, 340, 240],
  photo: [684, 242, 340, 240],
  explode: [0, 484, 240, 338],
  render: [242, 484, 240, 338],
  concept: [484, 484, 240, 338],
  detail: [726, 484, 240, 338],
  s0: [0, 824, 204, 144],
  s1: [206, 824, 204, 144],
  s2: [412, 824, 204, 144],
  s3: [618, 824, 204, 144],
  s4: [824, 824, 200, 144],
  blank: [0, 975, 40, 40],
};
export const B = {
  board: [0, 0, 640, 320],
  st3: [644, 0, 380, 74],
  st4: [644, 76, 380, 74],
  rev: [644, 152, 380, 74],
  cut: [644, 230, 150, 200],
  book: [798, 230, 150, 200],
  v0: [0, 324, 208, 130],
  v1: [210, 324, 208, 130],
  v2: [420, 324, 208, 130],
  v3: [0, 456, 208, 130],
  v4: [210, 456, 208, 130],
  v5: [420, 456, 208, 130],
  slide: [640, 434, 384, 216],
  mat: [0, 590, 300, 200],
  news: [304, 590, 220, 170],
  trace: [528, 652, 240, 150],
  exit: [772, 652, 120, 44],
  m1: [772, 700, 250, 44],
  m2: [772, 746, 250, 44],
  tv: [0, 794, 208, 130],
  phone: [210, 794, 60, 110],
  lost: [280, 794, 150, 200],
  fire: [434, 806, 150, 200],
  glow: [600, 830, 30, 30],
};
const L = (g, a, c, w = 1) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    a.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
  },
  P = (g, a, f) => {
    g.fillStyle = f;
    g.beginPath();
    a.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.fill();
  },
  F = (g, c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
const txt = (g, t, x, y, s, c = '#222', w = 500, f = 'Archivo, Arial, sans-serif') => {
    g.fillStyle = c;
    g.font = `${w} ${s}px ${f}`;
    g.fillText(t, x, y);
  },
  hand = (g, t, x, y, s, c) => txt(g, t, x, y, s, c, 700, '"Comic Neue","Segoe Print","Bradley Hand","Comic Sans MS",cursive');
const lines = (g, x, y, w, n, c = '#8c8c8a', st = 4) => {
  for (let i = 0; i < n; i++) F(g, c, x, y + i * st, w * (i === n - 1 ? 0.55 : rr(0.85, 1)), 1.4);
};
const man = (g, x, y, h, c = '#2b2b2b') => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y - h * 0.9, h * 0.1, 0, 7);
  g.fill();
  P(
    g,
    [
      [x - h * 0.12, y - h * 0.78],
      [x + h * 0.12, y - h * 0.78],
      [x + h * 0.08, y - h * 0.4],
      [x + h * 0.13, y],
      [x + h * 0.03, y],
      [x, y - h * 0.38],
      [x - h * 0.05, y],
      [x - h * 0.13, y],
      [x - h * 0.08, y - h * 0.4],
    ],
    c,
  );
};
const tree = (g, x, y, r, c) => {
  L(
    g,
    [
      [x, y],
      [x, y - r * 1.4],
    ],
    '#555',
    1,
  );
  g.fillStyle = c;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(x + rr(-r, r) * 0.6, y - r * 1.8 + rr(-r, r) * 0.5, r * rr(0.4, 0.6), 0, 7);
    g.fill();
  }
};
const box3 = (g, x, y, a, b, h, t, l, r) => {
  const cx = 0.866,
    q = (u, v, w) => [x + (u - v) * cx, y + (u + v) * 0.5 - w];
  P(g, [q(0, 0, h), q(a, 0, h), q(a, b, h), q(0, b, h)], t);
  P(g, [q(0, b, 0), q(a, b, 0), q(a, b, h), q(0, b, h)], l);
  P(g, [q(a, 0, 0), q(a, b, 0), q(a, b, h), q(a, 0, h)], r);
};
const clip = (g, [x, y, w, h], bg, f) => {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  f(w, h);
  g.restore();
};
const tex = (c) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  },
  cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

export function atlasA() {
  const c = cv(1024, 1024),
    g = c.getContext('2d');
  F(g, '#f7f5ef', 0, 0, 1024, 1024);
  const pap = '#f8f6f0',
    red = '#d8352a';
  clip(g, A.section, pap, (w, h) => {
    F(g, '#2a2a2a', 0, 176, w, 26);
    P(
      g,
      [
        [90, 176],
        [90, 202],
        [196, 202],
        [196, 176],
      ],
      pap,
    );
    F(g, '#2a2a2a', 90, 196, 106, 6);
    for (let k = 0; k < 4; k++) {
      const x = 66 + k * 6,
        y = 60 + k * 29,
        wd = 214 - k * 26;
      F(g, '#2a2a2a', x, y, wd, 3.4);
      for (let i = 0; i <= 5; i++) F(g, '#777', x + (i * wd) / 5, y, 1.4, 29);
      for (let i = 0; i < 3; i++) man(g, x + rr(12, wd - 10), y, 12, '#555');
    }
    P(
      g,
      [
        [60, 60],
        [170, 36],
        [290, 58],
        [290, 61],
        [170, 41],
        [60, 63],
      ],
      '#2a2a2a',
    );
    P(
      g,
      [
        [150, 63],
        [184, 63],
        [196, 176],
        [140, 176],
      ],
      'rgba(244,196,72,.4)',
    );
    for (const x of [18, 40, 300, 322]) tree(g, x, 176, rr(11, 17), 'rgba(110,142,88,.7)');
    for (let i = 0; i < 6; i++)
      L(
        g,
        [
          [176 + i * 6, 8],
          [150 + i * 9, 62],
        ],
        'rgba(216,90,40,.55)',
        0.8,
      );
    txt(g, 'SECTION A-A', 12, 218, 9, '#222', 800);
    txt(g, '1:100', 80, 218, 8, '#666');
    lines(g, 200, 212, 120, 5);
  });
  clip(g, A.plan, pap, (w, h) => {
    for (let i = 0; i < 9; i++) {
      L(
        g,
        [
          [34 + i * 32, 18],
          [34 + i * 32, 206],
        ],
        '#e08a7a',
        0.5,
      );
      g.strokeStyle = '#c55';
      g.beginPath();
      g.arc(34 + i * 32, 13, 5, 0, 7);
      g.stroke();
    }
    g.strokeStyle = '#1e1e1e';
    g.lineWidth = 4.5;
    g.strokeRect(34, 40, 256, 150);
    g.lineWidth = 3;
    for (const [x, y, a, b] of [
      [34, 40, 64, 62],
      [98, 40, 64, 40],
      [226, 40, 64, 86],
      [34, 142, 96, 48],
      [194, 146, 96, 44],
    ])
      g.strokeRect(x, y, a, b);
    F(g, pap, 124, 187, 40, 7);
    F(g, pap, 96, 60, 5, 16);
    F(g, pap, 224, 90, 5, 20);
    g.lineWidth = 0.8;
    g.strokeStyle = '#555';
    g.beginPath();
    g.arc(98, 60, 16, 0, 1.6);
    g.stroke();
    for (let i = 0; i < 14; i++)
      L(
        g,
        [
          [170 + i * 3.6, 42],
          [170 + i * 3.6, 68],
        ],
        '#444',
        0.8,
      );
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) F(g, '#1e1e1e', 110 + i * 26, 92 + j * 18, 3, 3);
    g.fillStyle = 'rgba(120,158,96,.45)';
    g.fillRect(128, 100, 62, 34);
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = '#999';
      g.strokeRect(44 + (i % 3) * 18, 152 + Math.floor(i / 3) * 12, 10, 6);
    }
    txt(g, 'LEVEL 2 PLAN', 12, 222, 9, '#222', 800);
    txt(g, '1:200', 88, 222, 8, '#666');
    L(
      g,
      [
        [290, 216],
        [320, 216],
      ],
      '#222',
      2,
    );
  });
  clip(g, A.site, '#efece2', (w, h) => {
    g.save();
    g.translate(170, 120);
    g.rotate(0.22);
    for (let i = -7; i < 7; i++)
      for (let j = -5; j < 5; j++) {
        if (Math.abs(i + 1) < 2 && Math.abs(j) < 2) continue;
        if (i === 3) continue;
        F(g, '#232323', i * 30 + rr(6), j * 27 + rr(6), rr(12, 24), rr(10, 20));
      }
    F(g, red, -42, -20, 40, 26);
    F(g, red, -20, 6, 20, 20);
    g.restore();
    L(
      g,
      [
        [232, 0],
        [214, 90],
        [250, 240],
      ],
      '#c9c4b4',
      12,
    );
    for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(120,150,96,.55)';
      g.beginPath();
      g.arc(rr(130, 200), rr(70, 170), rr(4, 8), 0, 7);
      g.fill();
    }
    F(g, '#efece2', 0, 214, w, 26);
    txt(g, 'SITE  1:1000   figure ground', 12, 229, 9, '#222', 800);
  });
  clip(g, A.axo, '#f3efe6', (w, h) => {
    for (let i = 0; i < 12; i++)
      L(
        g,
        [
          [0, 60 + i * 24],
          [340, -136 + i * 24],
        ],
        '#dcd6c8',
        0.7,
      );
    box3(g, 170, 150, 110, 90, 10, '#e9e3d4', '#bcb4a2', '#a49b88');
    box3(g, 168, 118, 74, 60, 16, '#f7d9c8', '#d98a68', '#b8684a');
    box3(g, 176, 94, 54, 60, 16, '#f7f4ea', '#c9c1b0', '#a9a08e');
    box3(g, 160, 74, 66, 40, 16, '#f7d9c8', '#d98a68', '#b8684a');
    for (const [x, y] of [
      [70, 150],
      [92, 170],
      [270, 168],
      [250, 186],
      [120, 196],
    ]) {
      g.fillStyle = '#93ab78';
      g.beginPath();
      g.arc(x, y, 8, 0, 7);
      g.fill();
    }
    L(
      g,
      [
        [214, 70],
        [286, 44],
      ],
      '#444',
      0.8,
    );
    txt(g, 'shared kitchen', 270, 38, 8);
    L(
      g,
      [
        [120, 130],
        [52, 96],
      ],
      '#444',
      0.8,
    );
    txt(g, 'void', 36, 92, 8);
    txt(g, 'AXONOMETRIC, NORTH EAST', 12, 226, 9, '#222', 800);
  });
  clip(g, A.elev, pap, (w, h) => {
    F(g, '#dfe7ea', 0, 0, w, 178);
    F(g, pap, 0, 178, w, 70);
    for (let k = 0; k < 5; k++) {
      F(g, '#fdfcf8', 54, 42 + k * 27, 230, 25);
      F(g, '#9fb2b8', 58, 47 + k * 27, 222, 14);
      for (let i = 0; i < 15; i++) F(g, i % 4 === k % 4 ? '#d8b04a' : '#fdfcf8', 58 + i * 15.4, 46 + k * 27, i % 4 === k % 4 ? 8 : 2, 16);
      F(g, 'rgba(40,50,60,.28)', 54, 47 + k * 27, 230, 3);
    }
    P(
      g,
      [
        [284, 42],
        [310, 60],
        [310, 178],
        [284, 178],
      ],
      'rgba(40,50,60,.3)',
    );
    for (const x of [20, 40, 312, 326]) tree(g, x, 178, 15, 'rgba(120,140,110,.8)');
    man(g, 120, 178, 13);
    man(g, 132, 178, 12);
    man(g, 220, 178, 13);
    L(
      g,
      [
        [0, 178],
        [w, 178],
      ],
      '#222',
      2.4,
    );
    txt(g, 'NORTH ELEVATION', 12, 206, 9, '#222', 800);
    lines(g, 200, 200, 120, 6);
  });
  clip(g, A.photo, '#fff', (w, h) => {
    const k = g.createLinearGradient(0, 0, 0, 190);
    k.addColorStop(0, '#6f97ad');
    k.addColorStop(1, '#d8dcd2');
    F(g, k, 8, 8, 324, 190);
    P(
      g,
      [
        [60, 198],
        [60, 90],
        [170, 50],
        [170, 198],
      ],
      '#a39a8c',
    );
    P(
      g,
      [
        [170, 50],
        [300, 86],
        [300, 198],
        [170, 198],
      ],
      '#7d7468',
    );
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++)
        P(
          g,
          [
            [176 + i * 24, 68 + i * 6.4 + j * 30],
            [194 + i * 24, 73 + i * 6.4 + j * 30],
            [194 + i * 24, 88 + i * 6 + j * 28],
            [176 + i * 24, 86 + i * 6 + j * 28],
          ],
          '#2f3236',
        );
    for (let j = 0; j < 4; j++)
      P(
        g,
        [
          [66, 104 + j * 24],
          [164, 74 + j * 31],
          [164, 84 + j * 31],
          [66, 112 + j * 24],
        ],
        '#5a5248',
      );
    F(g, '#6d6a58', 8, 188, 324, 10);
    man(g, 110, 194, 14, '#1b1b1b');
    tree(g, 40, 194, 24, '#4c5f3c');
    txt(g, 'Precedent: Civic Hall, 1971', 12, 214, 9, '#222', 800);
    lines(g, 12, 220, 260, 3);
  });
  clip(g, A.explode, pap, (w, h) => {
    for (let k = 0; k < 5; k++) {
      const y = 254 - k * 48;
      box3(g, 120, y, 70, 62, 4, ['#ece7da', '#f2c9b4', '#ece7da', '#c8d6b8', '#fff'][k], '#b5ad9b', '#98907f');
      if (k < 4)
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 2; j++)
            box3(g, 120 + (i * 20 - j * 26) * 0.866 + 4, y - 4 + (i * 20 + j * 26) * 0.5, 9, 9, 12, '#fff', '#cfc7b4', '#b3aa96');
      for (const [a, b] of [
        [-54, 31],
        [60, 35],
      ]) {
        g.setLineDash([3, 3]);
        L(
          g,
          [
            [120 + a, y + b],
            [120 + a, y + b - 48],
          ],
          '#c0563c',
          0.8,
        );
        g.setLineDash([]);
      }
      txt(g, ['ground', 'market', 'rooms', 'farm', 'roof'][k], 196, y + 14, 8);
    }
    txt(g, 'LAYERS', 12, 24, 17, '#222', 800);
    lines(g, 12, 318, 100, 4);
  });
  clip(g, A.render, '#26303e', (w, h) => {
    const k = g.createLinearGradient(0, 0, 0, 230);
    k.addColorStop(0, '#2d3f5c');
    k.addColorStop(0.6, '#c98a6c');
    k.addColorStop(1, '#f2cf9c');
    F(g, k, 0, 0, w, 240);
    P(
      g,
      [
        [0, 60],
        [150, 110],
        [150, 240],
        [0, 270],
      ],
      '#57504c',
    );
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        P(
          g,
          [
            [8 + i * 34, 88 + i * 9 + j * 46],
            [34 + i * 34, 96 + i * 9 + j * 43],
            [34 + i * 34, 126 + i * 6 + j * 40],
            [8 + i * 34, 124 + i * 6 + j * 42],
          ],
          '#ffdf9a',
        );
    P(
      g,
      [
        [0, 270],
        [150, 240],
        [240, 236],
        [240, 338],
        [0, 338],
      ],
      '#6d6660',
    );
    for (let i = 0; i < 7; i++) F(g, 'rgba(255,220,150,.25)', 10 + i * 20, 262 + i, 10, 60);
    for (const [x, y, s] of [
      [60, 300, 44],
      [96, 288, 34],
      [180, 292, 38],
      [204, 268, 24],
    ])
      man(g, x, y, s, '#1a1b20');
    tree(g, 212, 262, 40, '#2f3b2e');
    txt(g, 'evening market', 12, 326, 11, '#fff', 800);
  });
  clip(g, A.concept, '#e9562f', (w, h) => {
    txt(g, 'THE', 14, 62, 44, '#fff6e8', 800);
    txt(g, 'VOID', 14, 108, 54, '#fff6e8', 800);
    txt(g, 'DECK', 14, 154, 54, '#1d1d1d', 800);
    txt(g, 'AS A LIVING ROOM', 16, 176, 13, '#fff6e8', 800);
    for (let i = 0; i < 6; i++) {
      const x = 16 + (i % 3) * 72,
        y = 196 + Math.floor(i / 3) * 58;
      g.strokeStyle = '#fff6e8';
      g.lineWidth = 1.6;
      g.strokeRect(x, y, 60, 44);
      if (i > 0) F(g, '#1d1d1d', x + 8, y + 26, 44, 12);
      if (i > 1) F(g, '#fff6e8', x + 8 + i * 4, y + 12, 24, 14);
      if (i > 3)
        L(
          g,
          [
            [x + 4, y + 6],
            [x + 54, y + 38],
          ],
          '#fff6e8',
          2,
        );
    }
    lines(g, 16, 316, 200, 4, '#ffd9c6');
  });
  clip(g, A.detail, pap, (w, h) => {
    for (let y = 0; y < 250; y += 9) for (let k = 0; k < 2; k++) F(g, k ? '#c98b6b' : '#b9785a', 92 + k * 15, 40 + y, 14, 8);
    F(g, '#8f8f8c', 122, 40, 12, 250);
    for (let y = 0; y < 250; y += 8)
      L(
        g,
        [
          [136, 40 + y],
          [146, 48 + y],
        ],
        '#d8a23c',
        1,
      );
    F(g, '#555', 60, 160, 150, 14);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = '#bbb';
      g.beginPath();
      g.arc(66 + i * 10, 167, 2, 0, 7);
      g.fill();
    }
    F(g, '#7fb0bd', 128, 176, 5, 70);
    for (const [y, t] of [
      [60, 'brick, 102.5'],
      [110, 'insulation'],
      [168, 'slab, 200'],
      [220, 'glazing'],
      [270, 'drip!!'],
    ]) {
      L(
        g,
        [
          [150, y],
          [176, y - 8],
          [186, y - 8],
        ],
        '#444',
        0.8,
      );
      txt(g, t, 188, y - 5, 7.5);
    }
    txt(g, 'WALL SECTION 1:20', 12, 24, 11, '#222', 800);
    g.strokeStyle = red;
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(120, 266, 40, 20, -0.2, 0, 7);
    g.stroke();
    hand(g, 'water goes where?', 14, 318, 15, red);
  });
  clip(g, A.s0, '#fbfaf5', (w) => {
    for (let i = 0; i < 3; i++)
      L(
        g,
        [
          [20 + rr(3), 100],
          [50, 60 + rr(4)],
          [100, 44 + rr(3)],
          [160, 70 + rr(4)],
          [184, 102],
        ],
        '#333',
        1.2,
      );
    for (let i = 0; i < 12; i++)
      L(
        g,
        [
          [56 + i * 9, 62 - i],
          [54 + i * 9, 100],
        ],
        '#555',
        0.8,
      );
    L(
      g,
      [
        [8, 102],
        [196, 100],
      ],
      '#222',
      1.6,
    );
    hand(g, 'roof = shade', 60, 30, 12, '#333');
    L(
      g,
      [
        [96, 34],
        [104, 46],
      ],
      red,
      2,
    );
    hand(g, 'YES. bigger', 110, 130, 14, red);
  });
  clip(g, A.s1, '#fbfaf5', () => {
    g.strokeStyle = '#222';
    g.lineWidth = 2.4;
    g.strokeRect(24, 20, 150, 84);
    g.strokeRect(24, 20, 60, 40);
    g.strokeRect(120, 60, 54, 44);
    for (let i = 0; i < 8; i++)
      L(
        g,
        [
          [88 + i * 4, 22],
          [88 + i * 4, 42],
        ],
        '#555',
        0.8,
      );
    g.strokeStyle = red;
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(148, 80, 34, 28, 0.1, 0, 7);
    g.stroke();
    L(
      g,
      [
        [30, 62],
        [80, 100],
      ],
      red,
      2.4,
    );
    L(
      g,
      [
        [80, 62],
        [30, 100],
      ],
      red,
      2.4,
    );
    hand(g, 'north arrow?? scale??', 30, 128, 14, red);
  });
  clip(g, A.s2, '#e2ddd0', () => {
    F(g, '#5f7a80', 6, 6, 92, 64);
    F(g, '#c7a36f', 102, 6, 96, 64);
    F(g, '#8d5a44', 6, 74, 92, 64);
    F(g, '#30383a', 102, 74, 96, 64);
    P(
      g,
      [
        [6, 70],
        [50, 24],
        [98, 70],
      ],
      '#dfe3de',
    );
    for (let i = 0; i < 7; i++) F(g, '#7c5b32', 106 + i * 13, 10, 5, 56);
    g.fillStyle = '#e9c46a';
    g.beginPath();
    g.arc(150, 106, 20, 0, 7);
    g.fill();
    for (let i = 0; i < 5; i++) F(g, '#6d4030', 6, 80 + i * 12, 92, 2);
  });
  clip(g, A.s3, '#fbfaf5', () => {
    for (let i = 0; i < 6; i++) {
      const x = 10 + (i % 3) * 64,
        y = 10 + Math.floor(i / 3) * 66;
      box3(g, x + 28, y + 26 - (i > 2 ? 4 : 0), 22 + (i % 3) * 3, 22, 8 + i * 3, '#fff', '#c9d3d6', '#93a4aa');
      L(
        g,
        [
          [x + 28, y + 6],
          [x + 28, y + 16],
        ],
        '#e9562f',
        2,
      );
      txt(g, String(i + 1), x + 2, y + 56, 9, '#222', 800);
    }
  });
  clip(g, A.s4, '#fbfaf5', () => {
    txt(g, 'sun hours', 12, 20, 10, '#222', 800);
    for (let i = 0; i < 12; i++)
      F(g, i > 6 && i < 9 ? '#e9562f' : '#f0b64a', 14 + i * 15, 124 - 30 - Math.sin(i / 3.8) * 55, 10, 30 + Math.sin(i / 3.8) * 55);
    L(
      g,
      [
        [10, 125],
        [192, 125],
      ],
      '#222',
      1,
    );
  });
  return tex(c);
}

export function atlasB() {
  const c = cv(1024, 1024),
    g = c.getContext('2d');
  F(g, '#e8e6e0', 0, 0, 1024, 1024);
  const bl = '#1f4fa0',
    gr = '#1c7a4a',
    red = '#cf2f2a',
    bk = '#26282b';
  clip(g, B.board, '#fbfcfb', (w, h) => {
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(90,110,130,${rr(0.02, 0.07)})`;
      g.lineWidth = rr(6, 18);
      g.beginPath();
      const x = rr(w),
        y = rr(h);
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 40, y + rr(-20, 20), x + rr(40, 120), y + rr(-10, 10));
      g.stroke();
    }
    hand(g, 'WEEK 9: REVIEW SCHEDULE', 18, 32, 24, red);
    L(
      g,
      [
        [18, 40],
        [340, 38],
      ],
      red,
      2.4,
    );
    [
      ['10.00', 'Hui Min'],
      ['10.30', 'Zhi Hao + Farah + Ben'],
      ['11.15', 'Matteo'],
      ['11.45', 'Kai Ting'],
      ['LUNCH', '(jury only lah)'],
      ['2.00', 'Dinesh'],
      ['2.30', 'Wen Xin'],
      ['3.00', 'Jun Wei'],
      ['3.30', 'Leme'],
    ].forEach(([a, b], i) => {
      const y = 66 + i * 25;
      hand(g, a, 22, y, 18, i === 4 ? red : bk);
      hand(g, b, 96, y, 18, i === 8 ? red : bl);
      if (i === 8) {
        g.strokeStyle = red;
        g.lineWidth = 2.4;
        g.beginPath();
        g.ellipse(120, y - 6, 48, 14, 0, 0, 7);
        g.stroke();
      }
    });
    hand(g, 'pls swap w me, Jun Wei', 172, 241, 13, gr);
    L(
      g,
      [
        [364, 14],
        [366, 306],
      ],
      '#b9c2c8',
      2,
    );
    hand(g, 'pin up by 9.30!!', 384, 34, 19, bk);
    hand(g, 'NO SPRAY MOUNT INDOORS', 384, 60, 16, red);
    hand(g, '(this means you, Section B)', 384, 78, 13, red);
    hand(g, 'steel ruler missing: since Mon', 384, 104, 14, bl);
    hand(g, 'days since someone cut finger:', 384, 128, 14, gr);
    hand(g, '0', 590, 132, 26, red);
    g.lineWidth = 2;
    for (const [x, y, s] of [
      [430, 190, 1],
      [560, 200, 0.7],
    ]) {
      g.strokeStyle = bk;
      g.beginPath();
      g.ellipse(x, y, 26 * s, 18 * s, 0, 0, 7);
      g.stroke();
      L(
        g,
        [
          [x - 20 * s, y - 12 * s],
          [x - 18 * s, y - 30 * s],
          [x - 6 * s, y - 18 * s],
        ],
        bk,
        2,
      );
      L(
        g,
        [
          [x + 20 * s, y - 12 * s],
          [x + 18 * s, y - 30 * s],
          [x + 6 * s, y - 18 * s],
        ],
        bk,
        2,
      );
      g.fillStyle = bk;
      g.fillRect(x - 10 * s, y - 4, 3, 5);
      g.fillRect(x + 8 * s, y - 4, 3, 5);
    }
    hand(g, 'cat is on jury', 398, 230, 13, bk);
    L(
      g,
      [
        [480, 300],
        [480, 262],
        [500, 250],
        [520, 262],
        [520, 300],
      ],
      bl,
      2,
    );
    L(
      g,
      [
        [470, 300],
        [606, 300],
      ],
      bl,
      2,
    );
    L(
      g,
      [
        [520, 262],
        [596, 262],
        [596, 300],
      ],
      bl,
      2,
    );
    hand(g, 'concept??', 532, 288, 14, bl);
  });
  const sg = (r, a, b, bg = '#2a2d2f') =>
    clip(g, r, bg, () => {
      F(g, '#b4cf3a', 0, 0, 10, 80);
      txt(g, a, 26, 38, 32, '#fff', 800);
      txt(g, b, 27, 60, 15, '#c9ced0', 600);
    });
  sg(B.st3, 'STUDIO 3', '2.503   Architecture, Term 7');
  sg(B.st4, 'STUDIO 4', '2.504   Architecture, Term 5');
  sg(B.rev, 'REVIEW SPACE', '2.508   Book before you pin up');
  sg(B.m1, 'Meeting room 2.511', '');
  sg(B.m2, 'Tutors 2.513', '');
  const note = (r, bg, fg, a, b) =>
    clip(g, r, bg, (w) => {
      g.textAlign = 'center';
      a.forEach((t, i) => txt(g, t, w / 2, 40 + i * 28, 25, fg, 800));
      b.forEach((t, i) => txt(g, t, w / 2, 148 + i * 15, 11.5, fg, 600));
      g.textAlign = 'left';
    });
  note(B.cut, '#f2c230', '#1d1d1d', ['CUT ON', 'THE MAT.', 'NOT ON', 'THE TABLE.'], ['new table: $480', 'new mat: $12']);
  note(B.book, '#fff', '#c4342b', ['LASER', 'SLOTS', 'FULL'], ['next free: Sunday', 'swap with a friend', 'do not cry at the desk']);
  note(
    B.lost,
    '#fff',
    '#22303c',
    ['LOST', 'one steel', 'ruler, 60 cm'],
    ['name on the back', 'no questions asked', 'some questions asked'],
  );
  note(B.fire, '#e9562f', '#fff', ['DSBJ!', 'supper run', '11 pm'], ['prata, 6 pax so far', 'write name below', 'Ben Farah Dinesh']);
  // screens
  const ui = (d = '#2c2f33') => {
    F(g, d, 0, 0, 208, 9);
    F(g, d, 0, 0, 14, 130);
    for (let i = 0; i < 9; i++) F(g, '#7e868d', 4, 14 + i * 12, 6, 6);
    F(g, '#8a9299', 18, 3, 60, 3);
  };
  clip(g, B.v0, '#b9c1c7', () => {
    for (let i = 0; i < 14; i++) {
      L(
        g,
        [
          [14, 60 + i * 9],
          [208, -40 + i * 9 + 60],
        ],
        '#a4adb3',
        0.6,
      );
      L(
        g,
        [
          [14, 20 + i * 9],
          [208, 116 + i * 9 - 40],
        ],
        '#a4adb3',
        0.6,
      );
    }
    box3(g, 108, 66, 50, 40, 10, '#fff', '#dfe3e6', '#c2c9ce');
    box3(g, 108, 50, 34, 40, 14, '#ffe27a', '#e6c23c', '#c9a424');
    box3(g, 108, 34, 44, 26, 12, '#fff', '#dfe3e6', '#c2c9ce');
    ui();
    L(
      g,
      [
        [30, 116],
        [48, 122],
      ],
      '#d33',
      1.4,
    );
    L(
      g,
      [
        [30, 116],
        [30, 98],
      ],
      '#33c',
      1.4,
    );
  });
  clip(g, B.v1, '#14181f', () => {
    const k = g.createLinearGradient(0, 0, 0, 100);
    k.addColorStop(0, '#5f86b5');
    k.addColorStop(1, '#f1d3a8');
    F(g, k, 14, 9, 194, 80);
    P(
      g,
      [
        [40, 88],
        [40, 44],
        [120, 28],
        [120, 88],
      ],
      '#e8e2d6',
    );
    P(
      g,
      [
        [120, 28],
        [180, 46],
        [180, 88],
        [120, 88],
      ],
      '#a39c90',
    );
    for (let i = 0; i < 4; i++) F(g, '#54707c', 48 + i * 18, 52 - i * 2, 12, 24);
    F(g, '#7c8a5e', 14, 86, 194, 8);
    for (let i = 0; i < 520; i++) F(g, `rgba(${rr(255)},${rr(255)},${rr(255)},.35)`, rr(90, 208), rr(10, 94), 1.4, 1.4);
    ui('#1d2126');
    F(g, '#1d2126', 14, 96, 194, 34);
    txt(g, 'rendering', 22, 108, 8, '#cfd6db');
    F(g, '#3a4148', 22, 114, 170, 7);
  });
  clip(g, B.v2, '#1d232b', () => {
    for (let i = 0; i < 7; i++) {
      L(
        g,
        [
          [30 + i * 24, 16],
          [30 + i * 24, 112],
        ],
        '#7a3b3b',
        0.6,
      );
    }
    g.strokeStyle = '#e9e36a';
    g.lineWidth = 1.4;
    g.strokeRect(34, 26, 136, 72);
    g.strokeRect(34, 26, 48, 30);
    g.strokeRect(122, 60, 48, 38);
    g.strokeStyle = '#66d0e8';
    g.strokeRect(86, 60, 30, 22);
    for (let i = 0; i < 9; i++)
      L(
        g,
        [
          [90 + i * 4, 28],
          [90 + i * 4, 46],
        ],
        '#7ee07e',
        0.8,
      );
    ui('#2b3139');
    F(g, '#10141a', 14, 118, 194, 12);
    txt(g, 'Command: _trim', 20, 127, 7, '#cfd6db');
  });
  clip(g, B.v3, '#d8d9d4', () => {
    const n = [];
    for (let i = 0; i < 9; i++) n.push([24 + (i % 4) * 44 + rr(8), 18 + Math.floor(i / 4) * 34 + rr(8)]);
    for (let i = 1; i < 9; i++) {
      g.strokeStyle = '#6c7075';
      g.beginPath();
      g.moveTo(n[i - 1][0] + 26, n[i - 1][1] + 8);
      g.bezierCurveTo(n[i - 1][0] + 44, n[i - 1][1] + 8, n[i][0] - 16, n[i][1] + 8, n[i][0], n[i][1] + 8);
      g.stroke();
    }
    n.forEach(([x, y], i) => {
      F(g, i === 6 ? '#e0603a' : i === 7 ? '#e89b3a' : '#f7f7f4', x, y, 28, 17);
      F(g, '#2c2f33', x + 11, y, 6, 17);
    });
    ui('#8f938f');
  });
  clip(g, B.v4, '#0b4fa8', () => {
    F(g, '#e9ebee', 38, 34, 132, 62);
    F(g, '#c9ccd1', 38, 34, 132, 11);
    F(g, '#d2352b', 158, 36, 9, 7);
    g.fillStyle = '#d2352b';
    g.beginPath();
    g.arc(54, 64, 9, 0, 7);
    g.fill();
    txt(g, '!', 51.6, 69, 14, '#fff', 800);
    txt(g, 'final_FINAL_v7', 70, 60, 9, '#222', 800);
    txt(g, 'has stopped responding', 70, 71, 8, '#222');
    F(g, '#fff', 96, 80, 34, 11);
    txt(g, 'Close', 103, 88, 7.5);
  });
  clip(g, B.v5, '#f4f3ef', () => {
    F(g, '#fff', 34, 16, 150, 106);
    F(g, '#e9562f', 40, 22, 42, 94);
    F(g, '#cfd6d8', 86, 22, 92, 50);
    P(
      g,
      [
        [92, 70],
        [92, 44],
        [130, 32],
        [168, 46],
        [168, 70],
      ],
      '#6b7a80',
    );
    lines(g, 86, 80, 90, 9, '#999');
    ui('#3c3a44');
    F(g, '#3c3a44', 190, 0, 18, 130);
  });
  clip(g, B.tv, '#111', () => {
    F(g, '#24303a', 0, 0, 208, 130);
    g.fillStyle = '#e9b48c';
    g.beginPath();
    g.arc(104, 56, 22, 0, 7);
    g.fill();
    F(g, '#c2413a', 70, 78, 68, 52);
    F(g, 'rgba(0,0,0,.6)', 0, 112, 208, 18);
    txt(g, 'drama, episode 14', 60, 124, 9, '#fff');
  });
  clip(g, B.phone, '#101318', () => {
    for (let i = 0; i < 5; i++) F(g, i % 2 ? '#2f7a5b' : '#30363d', i % 2 ? 18 : 6, 10 + i * 19, 36, 14);
  });
  clip(g, B.slide, '#f6f4ee', (w, h) => {
    P(
      g,
      [
        [0, h],
        [0, 120],
        [120, 70],
        [250, 110],
        [250, h],
      ],
      '#d9d3c4',
    );
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) F(g, '#5d6b70', 14 + i * 18, 128 + j * 26, 11, 16);
    P(
      g,
      [
        [120, 70],
        [250, 110],
        [250, h],
        [120, h],
      ],
      '#bdb5a3',
    );
    for (let i = 0; i < 5; i++) man(g, 150 + i * 40, 206, 26 + (i % 3) * 5, '#2d2d2d');
    txt(g, 'Void deck,', 214, 48, 28, '#e9562f', 800);
    txt(g, 'revisited', 214, 78, 28, '#222', 800);
    txt(g, 'interim review, week 9', 216, 98, 11, '#666');
  });
  clip(g, B.mat, '#2f7d5b', (w, h) => {
    for (let i = 0; i <= 20; i++)
      L(
        g,
        [
          [10 + i * 14, 10],
          [10 + i * 14, 190],
        ],
        i % 5 ? 'rgba(210,235,200,.16)' : 'rgba(225,240,190,.5)',
        1,
      );
    for (let i = 0; i <= 12; i++)
      L(
        g,
        [
          [10, 10 + i * 15],
          [290, 10 + i * 15],
        ],
        i % 4 ? 'rgba(210,235,200,.16)' : 'rgba(225,240,190,.5)',
        1,
      );
    for (let i = 0; i < 60; i++) {
      const x = rr(10, 280),
        y = rr(10, 180),
        a = rr() < 0.6 ? 0.02 : rr(-1.5, 1.5),
        l = rr(20, 110);
      L(
        g,
        [
          [x, y],
          [x + Math.cos(a) * l, y + Math.sin(a) * l],
        ],
        `rgba(${rr() < 0.7 ? '16,60,42' : '180,215,190'},${rr(0.25, 0.6)})`,
        rr(0.6, 1.4),
      );
    }
    L(
      g,
      [
        [10, 190],
        [150, 50],
      ],
      'rgba(225,240,190,.5)',
      1,
    );
  });
  clip(g, B.news, '#d9d4c4', (w) => {
    txt(g, 'THE EASTERN POST', 12, 24, 19, '#3a3835', 800);
    for (let k = 0; k < 4; k++) lines(g, 12 + k * 51, k === 1 ? 84 : 36, 45, k === 1 ? 20 : 32, '#8b877b');
    F(g, '#8a867c', 63, 36, 96, 42);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(250,248,235,${rr(0.3, 0.8)})`;
      g.beginPath();
      g.ellipse(rr(w), rr(170), rr(3, 16), rr(2, 7), rr(3), 0, 7);
      g.fill();
    }
    g.strokeStyle = 'rgba(80,80,80,.4)';
    g.lineWidth = 5;
    g.strokeRect(120, 90, 60, 46);
  });
  clip(g, B.trace, '#efe9cf', () => {
    for (let k = 0; k < 3; k++)
      L(
        g,
        [
          [20 + rr(4), 110],
          [40, 60 + rr(5)],
          [120, 34 + rr(5)],
          [200, 66 + rr(4)],
          [222, 112],
        ],
        '#3a3a3a',
        1.3,
      );
    for (let i = 0; i < 9; i++)
      L(
        g,
        [
          [50 + i * 18, 56 - Math.sin(i / 3) * 14],
          [50 + i * 18, 110],
        ],
        '#555',
        1,
      );
    L(
      g,
      [
        [10, 111],
        [232, 110],
      ],
      '#222',
      2,
    );
    L(
      g,
      [
        [60, 130],
        [180, 128],
      ],
      '#d8352a',
      2,
    );
    hand(g, 'like this?', 90, 145, 13, '#d8352a');
  });
  clip(g, B.exit, '#0f8a4c', () => {
    txt(g, 'EXIT', 40, 33, 29, '#fff', 800);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(24, 11, 4, 0, 7);
    g.fill();
    L(
      g,
      [
        [23, 15],
        [19, 26],
        [12, 36],
      ],
      '#fff',
      4,
    );
    L(
      g,
      [
        [20, 26],
        [27, 30],
        [27, 38],
      ],
      '#fff',
      4,
    );
    L(
      g,
      [
        [13, 20],
        [22, 17],
        [31, 22],
      ],
      '#fff',
      3,
    );
  });
  F(g, '#fff', ...B.glow);
  const t = tex(c);
  /** Somebody adds something to the whiteboard. */
  t.doodle = (n) => {
    g.save();
    if (n === 'tower') {
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = gr;
        g.lineWidth = 2;
        g.strokeRect(612 - i, 170 - i * 14, 20 + i * 2 - 8, 12);
      }
    }
    if (n === 'help') hand(g, 'HELP', 548, 166, 28, red);
    if (n === 'cat') {
      g.strokeStyle = '#d9822b';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(500, 200, 15, 0, 7);
      g.stroke();
      L(
        g,
        [
          [488, 190],
          [488, 174],
          [497, 185],
        ],
        '#d9822b',
        2.4,
      );
      L(
        g,
        [
          [512, 190],
          [512, 174],
          [503, 185],
        ],
        '#d9822b',
        2.4,
      );
      hand(g, '= ^ w ^ =', 474, 232, 13, '#d9822b');
    }
    if (n === 'swap') {
      F(g, '#fbfcfb', 90, 224, 80, 24);
      hand(g, 'Leme', 96, 241, 18, bl);
      F(g, '#fbfcfb', 60, 250, 116, 32);
      hand(g, 'Jun Wei', 96, 266, 18, bl);
    }
    g.restore();
    t.needsUpdate = true;
  };
  return t;
}

/** The second sheet of drawings: eight lying and eight standing ones, each from another project. Names l0..l7, p0..p7, blank. l8.. and p8.. repeat them. */
export const C = { blank: [1000, 980, 20, 20] };
{
  const at = [
    [0, 0],
    [341, 0],
    [682, 0],
    [0, 241],
    [341, 241],
    [682, 241],
    [0, 482],
    [341, 482],
  ];
  at.forEach(([x, y], i) => (C['l' + i] = [x, y, 340, 240]));
  [
    [682, 482],
    [853, 482],
    [0, 723],
    [171, 723],
    [342, 723],
    [513, 723],
    [684, 723],
    [855, 723],
  ].forEach(([x, y], i) => (C['p' + i] = [x, y, 169, 239]));
  for (let i = 8; i < 12; i++) {
    C['l' + i] = C['l' + (i - 8)];
    C['p' + i] = C['p' + (i - 5)];
  }
}
export function atlasC(big) {
  const k = big ? 2 : 1,
    c = cv(1024 * k, 1024 * k),
    g = c.getContext('2d');
  g.scale(k, k);
  F(g, '#ffffff', 0, 0, 1024, 1024);
  const pap = '#faf8f2',
    ink = '#1f2021',
    cap = (t, s, y = 230) => {
      txt(g, t, 10, y, 8.5, ink, 800);
      txt(g, s, 330, y, 7, '#777', 500);
      g.textAlign = 'left';
      F(g, ink, 10, y - 13, 320, 0.8);
    },
    dash = (a, col, w = 0.8) => {
      g.setLineDash([4, 3]);
      L(g, a, col, w);
      g.setLineDash([]);
    };
  // l0 a long section through stairs and water
  clip(g, C.l0, pap, (w) => {
    F(g, '#26282b', 0, 170, w, 34);
    P(
      g,
      [
        [0, 170],
        [70, 170],
        [96, 184],
        [210, 184],
        [236, 170],
        [340, 170],
        [340, 176],
        [240, 176],
        [214, 192],
        [92, 192],
        [66, 176],
        [0, 176],
      ],
      '#26282b',
    );
    g.fillStyle = 'rgba(96,160,180,.5)';
    g.fillRect(96, 176, 116, 8);
    for (let i = 0; i < 9; i++) {
      const y = 160 - i * 12,
        x = 60 + i * 15;
      F(g, '#26282b', x, y, 16, 3);
      F(g, '#26282b', x + 14, y - 10, 2.4, 13);
      if (i % 2) man(g, x + 7, y, 11, '#444');
    }
    for (const x of [40, 208, 252, 300]) F(g, '#26282b', x, 60, 4, 110);
    P(
      g,
      [
        [24, 58],
        [330, 44],
        [330, 50],
        [24, 64],
      ],
      '#26282b',
    );
    for (let i = 0; i < 26; i++)
      L(
        g,
        [
          [30 + i * 11.6, 58 - i * 0.5],
          [30 + i * 11.6, 46 - i * 0.5],
        ],
        '#b0683c',
        1.6,
      );
    for (let i = 0; i < 12; i++)
      dash(
        [
          [210 + i * 4, 10],
          [130 + i * 6, 176],
        ],
        'rgba(80,140,170,.6)',
        0.7,
      );
    tree(g, 272, 170, 18, 'rgba(98,132,82,.75)');
    tree(g, 316, 170, 13, 'rgba(98,132,82,.75)');
    man(g, 226, 172, 13);
    cap('MONSOON STAIR, long section', '1:100');
  });
  // l1 a round plan
  clip(g, C.l1, pap, (w) => {
    g.save();
    g.translate(150, 106);
    g.strokeStyle = ink;
    for (const [r, q] of [
      [88, 4],
      [56, 1.2],
      [30, 3],
    ]) {
      g.lineWidth = q;
      g.beginPath();
      g.arc(0, 0, r, 0.35, 6.1);
      g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const a = 0.35 + i * 0.32;
      L(
        g,
        [
          [Math.cos(a) * 56, Math.sin(a) * 56],
          [Math.cos(a) * 88, Math.sin(a) * 88],
        ],
        ink,
        i % 3 ? 0.8 : 2.6,
      );
    }
    for (let i = 0; i < 40; i++) {
      const a = i * 0.157;
      L(
        g,
        [
          [Math.cos(a) * 90, Math.sin(a) * 90],
          [Math.cos(a) * 97, Math.sin(a) * 97],
        ],
        '#888',
        0.7,
      );
    }
    g.fillStyle = 'rgba(110,150,96,.5)';
    g.beginPath();
    g.arc(0, 0, 28, 0, 7);
    g.fill();
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = 38 + (i % 3) * 5;
      g.strokeStyle = '#666';
      g.lineWidth = 0.8;
      g.strokeRect(Math.cos(a) * r - 3, Math.sin(a) * r - 2, 6, 4);
    }
    g.restore();
    for (let i = 0; i < 22; i++) {
      g.fillStyle = 'rgba(110,150,96,.4)';
      g.beginPath();
      g.arc(250 + rr(80), 16 + rr(180), rr(4, 11), 0, 7);
      g.fill();
    }
    L(
      g,
      [
        [236, 0],
        [262, 90],
        [240, 214],
      ],
      '#cfc8b6',
      9,
    );
    L(
      g,
      [
        [300, 40],
        [300, 20],
        [296, 28],
      ],
      ink,
      1.4,
    );
    txt(g, 'N', 297, 16, 8, ink, 800);
    cap('READING RING, ground floor', '1:200');
  });
  // l2 facade study: nine ways to fold a screen
  clip(g, C.l2, '#f1ede2', () => {
    for (let q = 0; q < 8; q++) {
      const X = 12 + (q % 4) * 80,
        Y = 12 + Math.floor(q / 4) * 98;
      F(g, '#fff', X, Y, 74, 78);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const t = Math.abs(Math.sin((i + j * (q % 3)) * (0.35 + q * 0.12))),
            x = X + 3 + i * 8.6,
            y = Y + 3 + j * 9.1;
          g.fillStyle = q === 5 ? `rgba(200,80,44,${0.25 + t * 0.7})` : `rgba(44,56,66,${0.12 + t * 0.8})`;
          q % 2
            ? P(
                g,
                [
                  [x, y + 8 * (1 - t)],
                  [x + 7.6, y],
                  [x + 7.6, y + 8 * t],
                  [x, y + 8],
                ],
                g.fillStyle,
              )
            : g.fillRect(x, y, 7.6 * (0.25 + 0.75 * t), 8);
        }
      txt(g, `${q + 1}`, X, Y + 87, 7, q === 5 ? '#c8502c' : '#555', 800);
    }
    hand(g, 'this one!!', 110, 206, 12, '#c8502c');
    cap('SCREEN, 8 iterations', 'sun 3 pm');
  });
  // l3 photo of a wet street
  clip(g, C.l3, '#fff', (w) => {
    const q = g.createLinearGradient(0, 0, 0, 200);
    q.addColorStop(0, '#51616e');
    q.addColorStop(0.55, '#a9a79a');
    q.addColorStop(0.62, '#4c4f50');
    q.addColorStop(1, '#6d7274');
    F(g, q, 8, 8, 324, 196);
    for (let i = 0; i < 9; i++) {
      const x = 14 + i * 35,
        h = 60 + ((i * 37) % 44);
      F(g, ['#8c6a4e', '#b9ab8e', '#5d6e72', '#a3543d', '#cdc2a6'][i % 5], x, 122 - h, 34, h);
      for (let j = 0; j < h / 15 - 1; j++)
        for (let e = 0; e < 3; e++) F(g, (i * 3 + j + e) % 4 ? '#2c3034' : '#ffd98f', x + 4 + e * 10, 128 - h + j * 14, 6, 8);
      F(g, '#33302c', x, 110, 34, 12);
    }
    for (let i = 0; i < 60; i++) F(g, `rgba(255,${190 + rr(50)},130,${rr(0.05, 0.3)})`, 10 + rr(318), 126 + rr(70), rr(2, 9), 1.2);
    for (const x of [90, 150, 164, 240]) {
      man(g, x, 160, 34, '#1b1d20');
      P(
        g,
        [
          [x - 13, 130],
          [x, 119],
          [x + 13, 130],
        ],
        ['#c8402c', '#2f5f7a', '#d9b04a'][x % 3],
      );
    }
    txt(g, 'Site visit, Wednesday, 5.40 pm. Everybody forgot umbrellas except four people.', 10, 218, 7.5, '#555', 500);
    lines(g, 10, 224, 200, 2);
  });
  // l4 exploded joint
  clip(g, C.l4, pap, () => {
    const iso = (x, y, z) => [150 + (x - z) * 0.866, 120 + (x + z) * 0.5 - y],
      bar3 = (x, y, z, a, h, d, t) => box3(g, ...iso(x, y, z), a, d, h, t, '#d2b98c', '#b69a68');
    bar3(-70, 40, -8, 60, 14, 14, '#ecd9b2');
    bar3(24, 40, -8, 66, 14, 14, '#ecd9b2');
    bar3(-8, 66, -80, 14, 14, 58, '#ecd9b2');
    bar3(-8, -60, -8, 14, 74, 14, '#ecd9b2');
    box3(g, ...iso(-10, 26, -10), 20, 20, 5, '#c8ced2', '#8b949a', '#767f86');
    for (const [x, z] of [
      [-6, -6],
      [6, 6],
    ]) {
      dash([iso(x, 90, z), iso(x, -4, z)], '#c8502c');
    }
    for (const [t, x, y, a, b] of [
      ['beam, 90 x 45', 236, 60, 196, 86],
      ['steel plate, 5', 236, 84, 162, 96],
      ['post, 90 x 90', 236, 170, 158, 160],
      ['bolt M10, x 4', 40, 40, 144, 62],
    ]) {
      L(
        g,
        [
          [x - 4, y - 3],
          [a, b],
        ],
        '#555',
        0.7,
      );
      txt(g, t, x, y, 8);
    }
    hand(g, 'can we do it without glue?', 180, 204, 12, '#c8502c');
    cap('JOINT 03, exploded', '1:5');
  });
  // l5 bubble diagram
  clip(g, C.l5, '#fbfaf5', () => {
    const B2 = [
      [80, 80, 44, 'market', '#e8a24a'],
      [170, 60, 34, 'kitchen', '#d8583c'],
      [236, 110, 52, 'void deck', '#7da77c'],
      [130, 150, 38, 'workshop', '#5b8aa4'],
      [300, 60, 24, 'nap', '#a98fb8'],
    ];
    for (let i = 0; i < B2.length; i++)
      for (let j = i + 1; j < B2.length; j++)
        if ((i + j) % 3)
          L(
            g,
            [
              [B2[i][0], B2[i][1]],
              [B2[j][0], B2[j][1]],
            ],
            '#555',
            (i + j) % 2 ? 4 : 1.2,
          );
    for (const [x, y, r, t, k] of B2) {
      g.globalAlpha = 0.85;
      g.fillStyle = k;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = ink;
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(x + 1.5, y - 1, r + 1, 0.2, 6.3);
      g.stroke();
      hand(g, t, x - t.length * 3.4, y + 4, 12, '#fff');
    }
    hand(g, 'who needs whom?', 216, 196, 14, ink);
    cap('PROGRAMME, version 6', 'no scale');
  });
  // l6 one point perspective
  clip(g, C.l6, '#f7f4ec', () => {
    const V = [190, 104],
      box = [
        [10, 10],
        [330, 10],
        [330, 212],
        [10, 212],
      ];
    P(
      g,
      [
        [10, 212],
        [330, 212],
        [222, 122],
        [158, 122],
      ],
      '#dcd2bc',
    );
    P(
      g,
      [
        [10, 10],
        [330, 10],
        [222, 88],
        [158, 88],
      ],
      '#eee9dc',
    );
    P(
      g,
      [
        [10, 10],
        [158, 88],
        [158, 122],
        [10, 212],
      ],
      '#c9d3d0',
    );
    P(
      g,
      [
        [330, 10],
        [222, 88],
        [222, 122],
        [330, 212],
      ],
      '#f3d7b4',
    );
    F(g, '#fbf0d0', 158, 88, 64, 34);
    for (const p of box) L(g, [p, V], '#998', 0.6);
    for (let i = 1; i < 9; i++) {
      const t = i / 9,
        x0 = 10 + 148 * t;
      L(
        g,
        [
          [x0, 10 + 78 * t],
          [x0, 212 - 90 * t],
        ],
        '#4a5a58',
        2.6 * (1 - t) + 0.5,
      );
      const x1 = 330 - 108 * t;
      L(
        g,
        [
          [x1, 10 + 78 * t],
          [x1, 212 - 90 * t],
        ],
        '#7a5a38',
        1.8 * (1 - t) + 0.4,
      );
      L(
        g,
        [
          [x0, 10 + 78 * t],
          [x1, 10 + 78 * t],
        ],
        '#a08c68',
        1.6 * (1 - t) + 0.3,
      );
    }
    for (const [x, y, s] of [
      [96, 190, 60],
      [128, 160, 34],
      [262, 176, 46],
      [186, 126, 14],
      [198, 126, 13],
    ])
      man(g, x, y, s, 'rgba(40,44,50,.85)');
    tree(g, 288, 200, 32, 'rgba(92,128,74,.8)');
    cap('ARCADE, view from the bus stop', 'collage');
  });
  // l7 sun, wind and a section
  clip(g, C.l7, '#fbfaf5', () => {
    g.strokeStyle = '#e0913a';
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(120, 160, 104 - i * 20, 120 - i * 22, 0, Math.PI, 0);
      g.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i + 0.5) * 0.449;
      g.fillStyle = i === 4 ? '#e0913a' : '#f0c888';
      g.beginPath();
      g.arc(120 + Math.cos(a) * 104, 160 + Math.sin(a) * 120, i === 4 ? 9 : 5, 0, 7);
      g.fill();
      txt(g, `${7 + i * 2}`, 116 + Math.cos(a) * 118, 163 + Math.sin(a) * 132, 7, '#a66a24');
    }
    box3(g, 120, 128, 40, 34, 44, '#fff', '#c5cbcc', '#8f9a9e');
    P(
      g,
      [
        [92, 150],
        [40, 176],
        [84, 190],
        [122, 168],
      ],
      'rgba(40,46,54,.3)',
    );
    L(
      g,
      [
        [14, 160],
        [226, 160],
      ],
      ink,
      1.4,
    );
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = '#4e8fae';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(244, 60 + i * 24);
      g.bezierCurveTo(270, 48 + i * 24, 290, 78 + i * 24, 322, 60 + i * 24);
      g.stroke();
      L(
        g,
        [
          [316, 55 + i * 24],
          [323, 60 + i * 24],
          [316, 66 + i * 24],
        ],
        '#4e8fae',
        1.6,
      );
    }
    hand(g, 'breeze, sometimes', 236, 196, 12, '#4e8fae');
    cap('CLIMATE, 21 March', '1.34 N');
  });
  const T2 = (t, y = 20, col = ink, s = 13) => txt(g, t, 9, y, s, col, 800),
    foot = (t) => {
      F(g, ink, 9, 224, 151, 0.7);
      txt(g, t, 9, 233, 6, '#666');
    };
  clip(g, C.p0, pap, () => {
    T2('STACK');
    for (let i = 0; i < 13; i++) {
      const y = 200 - i * 13,
        x = 40 + Math.sin(i * 0.8) * 13;
      F(g, '#2a2c2e', x, y, 84, 2);
      for (let j = 0; j < 6; j++) F(g, (i * 5 + j * 3) % 7 < 2 ? '#e7a94e' : '#aebcc0', x + 3 + j * 13.4, y - 10, 10, 9);
    }
    L(
      g,
      [
        [6, 203],
        [162, 203],
      ],
      ink,
      2.4,
    );
    man(g, 24, 203, 9);
    tree(g, 148, 203, 9, 'rgba(98,132,82,.8)');
    foot('east elevation   1:300');
  });
  clip(g, C.p1, '#1f3a4a', () => {
    T2('BLUE HOUR', 22, '#f3efe2');
    for (let i = 0; i < 9; i++)
      L(
        g,
        [
          [0, 60 + i * 20],
          [169, 46 + i * 20],
        ],
        'rgba(255,255,255,.12)',
        0.7,
      );
    box3(g, 84, 120, 50, 44, 60, '#dfe8ea', '#9fb6be', '#6f8b96');
    box3(g, 84, 76, 26, 22, 26, '#ffd98f', '#e0a94a', '#c08a34');
    for (let i = 0; i < 24; i++) {
      g.fillStyle = 'rgba(255,217,143,.8)';
      g.fillRect(rr(12, 156), rr(150, 214), 1.6, 1.6);
    }
    txt(g, 'a library that opens at 6 pm', 9, 230, 7, '#c9d8dc');
  });
  clip(g, C.p2, pap, () => {
    T2('CORE STUDIES');
    for (let q = 0; q < 12; q++) {
      const x = 10 + (q % 3) * 52,
        y = 32 + Math.floor(q / 3) * 47;
      g.strokeStyle = ink;
      g.lineWidth = 1.8;
      g.strokeRect(x, y, 44, 36);
      g.lineWidth = 1;
      g.strokeRect(x + 6 + (q % 4) * 5, y + 7, 12, 9);
      g.strokeRect(x + 22, y + 6 + (q % 3) * 6, 9, 14);
      for (let i = 0; i < 5; i++)
        L(
          g,
          [
            [x + 7 + (q % 4) * 5 + i * 2.4, y + 7],
            [x + 7 + (q % 4) * 5 + i * 2.4, y + 16],
          ],
          '#555',
          0.6,
        );
      if (q === 7) {
        g.strokeStyle = '#c8402c';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x + 22, y + 18, 28, 22, 0.1, 0, 7);
        g.stroke();
      }
    }
    foot('12 cores, one lift');
  });
  clip(g, C.p3, '#e8c04a', () => {
    txt(g, 'EAT', 8, 58, 60, '#1d1d1d', 900);
    txt(g, 'SLEEP', 8, 98, 38, '#fff8e4', 900);
    txt(g, 'BUILD', 8, 134, 38, '#1d1d1d', 900);
    for (let i = 0; i < 5; i++) {
      F(g, i % 2 ? '#1d1d1d' : '#c8402c', 10 + i * 30, 150 + (i % 3) * 8, 26, 52 - (i % 3) * 8);
    }
    txt(g, 'co-living for people who own one pot', 9, 222, 7.2, '#1d1d1d', 700);
  });
  clip(g, C.p4, pap, () => {
    T2('ROOF OFF');
    for (let k = 0; k < 4; k++) {
      const y = 188 - k * 44;
      box3(g, 84, y, 60, 50, 3, ['#dfe6da', '#f5f1e6', '#f0d7c4', '#8f9da2'][k], '#b4ac9b', '#99907f');
      if (k < 3)
        for (let i = 0; i < 5; i++)
          L(
            g,
            [
              [60 + i * 12, y - 4 + (i % 2) * 8],
              [60 + i * 12, y - 18 + (i % 2) * 8],
            ],
            '#a5814c',
            1.6,
          );
      for (const x of [32, 136]) {
        g.setLineDash([3, 3]);
        L(
          g,
          [
            [x, y + 26],
            [x, y - 16],
          ],
          '#b0563a',
          0.7,
        );
        g.setLineDash([]);
      }
    }
    foot('ground, rooms, nets, roof');
  });
  clip(g, C.p5, '#fbfaf5', () => {
    hand(g, 'what if the', 12, 34, 17, ink);
    hand(g, 'corridor is', 12, 58, 17, ink);
    hand(g, 'the building', 12, 82, 17, '#c8402c');
    for (let i = 0; i < 5; i++) {
      L(
        g,
        [
          [14, 112 + i * 20],
          [40 + rr(4), 106 + i * 20],
          [96, 114 + i * 20 + rr(4)],
          [154, 106 + i * 20],
        ],
        '#333',
        1.4,
      );
      for (let j = 0; j < 7; j++)
        L(
          g,
          [
            [20 + j * 20, 110 + i * 20],
            [20 + j * 20 + rr(2), 126 + i * 20],
          ],
          '#777',
          0.8,
        );
    }
    man(g, 80, 128, 13, '#c8402c');
    hand(g, 'ask Ms H.', 96, 226, 11, '#2f6fa0');
  });
  clip(g, C.p6, '#fff', () => {
    const q = g.createLinearGradient(0, 0, 0, 170);
    q.addColorStop(0, '#9fc3d4');
    q.addColorStop(1, '#eef0e4');
    F(g, q, 6, 6, 157, 186);
    for (let i = 0; i < 7; i++) {
      const y = 170 - i * 20;
      g.strokeStyle = i % 2 ? '#f6f4ee' : '#dcd8cc';
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(16, y);
      g.quadraticCurveTo(84, y - 26, 156, y - 4);
      g.stroke();
      for (let j = 0; j < 12; j++) {
        g.fillStyle = 'rgba(86,122,66,.85)';
        g.beginPath();
        g.arc(20 + j * 12 + rr(6), y - 8 - Math.sin(j / 3.8) * 11 + rr(3), rr(2, 5), 0, 7);
        g.fill();
      }
    }
    man(g, 40, 190, 22, '#2b2e33');
    man(g, 54, 190, 20, '#7a3f34');
    txt(g, 'Precedent, terraces', 8, 206, 7.6, ink, 800);
    lines(g, 8, 212, 140, 4);
  });
  clip(g, C.p7, '#efece3', () => {
    T2('PANEL 2 / 4', 18, ink, 9);
    for (const [x, y, w, h] of [
      [9, 26, 151, 62],
      [9, 94, 72, 54],
      [88, 94, 72, 54],
    ]) {
      F(g, '#fff', x, y, w, h);
    }
    for (let i = 0; i < 12; i++) F(g, i % 4 ? '#8ea3a8' : '#c8502c', 14 + i * 12, 82 - 14 - ((i * 17) % 30), 9, 14 + ((i * 17) % 30));
    box3(g, 45, 118, 26, 22, 18, '#fff', '#cbd2d2', '#9aa7aa');
    for (let i = 0; i < 6; i++)
      L(
        g,
        [
          [92, 100 + i * 8],
          [156, 97 + i * 8],
        ],
        '#577',
        1,
      );
    lines(g, 9, 158, 70, 10, '#8c8c8a', 5);
    lines(g, 88, 158, 70, 7, '#8c8c8a', 5);
    foot('final_v3_print_THIS.pdf');
  });
  const t = tex(c);
  return t;
}

/** The floor of everything on this level: polished concrete, joints, soft shade under the furniture, a pebble strip along the parapet, light pools. */
export function floorTex(R, { shade, pebble, pools }) {
  const W = 1024,
    H = Math.round((W * R[3]) / R[2]),
    c = cv(W, H),
    g = c.getContext('2d'),
    k = W / R[2],
    X = (x) => (x - R[0]) * k,
    Z = (z) => (z - R[1]) * k;
  F(g, '#8e8c86', 0, 0, W, H);
  for (let i = 0; i < 420; i++) {
    const x = rr(W),
      y = rr(H),
      r = rr(8, 60),
      q = g.createRadialGradient(x, y, 0, x, y, r),
      a = rr(0.05, 0.16);
    q.addColorStop(0, rr() < 0.5 ? `rgba(70,68,62,${a})` : `rgba(236,234,226,${a})`);
    q.addColorStop(1, 'rgba(120,120,115,0)');
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const path = (p) => {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1]))));
  };
  for (const p of pebble) {
    path(p);
    g.fillStyle = '#6f7074';
    g.fill();
    g.save();
    g.clip();
    const b = p.reduce(
      (s, q) => [Math.min(s[0], X(q[0])), Math.max(s[1], X(q[0])), Math.min(s[2], Z(q[1])), Math.max(s[3], Z(q[1]))],
      [1e9, -1e9, 1e9, -1e9],
    );
    const n = Math.min(9000, (b[1] - b[0]) * (b[3] - b[2]) * 0.6);
    for (let i = 0; i < n; i++) F(g, rr() < 0.5 ? '#5b5c60' : '#86868a', rr(b[0], b[1]), rr(b[2], b[3]), 1, 1);
    g.restore();
  }
  for (let i = 0; i < 260; i++) {
    const x = X(rr(-68, -14)),
      y = Z(rr(-59, -40));
    g.save();
    g.translate(x, y);
    g.rotate(rr(6));
    F(g, 'rgba(40,38,36,.22)', 0, 0, rr(2, 14), 0.5);
    g.restore();
  }
  for (let x = -90; x < -10; x += 6)
    L(
      g,
      [
        [X(x), 0],
        [X(x), H],
      ],
      'rgba(60,58,54,.3)',
      0.4,
    );
  for (let z = -60; z < 4; z += 6)
    L(
      g,
      [
        [0, Z(z)],
        [W, Z(z)],
      ],
      'rgba(60,58,54,.3)',
      0.4,
    );
  for (const [x, z, r, a] of pools) {
    const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * k);
    q.addColorStop(0, `rgba(255,252,240,${a})`);
    q.addColorStop(1, 'rgba(255,252,240,0)');
    g.fillStyle = q;
    g.fillRect(X(x) - r * k, Z(z) - r * k, 2 * r * k, 2 * r * k);
  }
  g.save();
  g.shadowColor = 'rgba(20,19,22,.7)';
  g.shadowBlur = 0.42 * k;
  g.shadowOffsetX = 4000;
  for (const p of shade) {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(X(q[0]) - 4000, Z(q[1])) : g.moveTo(X(q[0]) - 4000, Z(q[1]))));
    g.fillStyle = '#000';
    g.fill();
  }
  g.restore();
  const t = tex(c);
  t.flipY = true;
  return t;
}
