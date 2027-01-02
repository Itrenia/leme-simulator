// The library, building 1 level 1: a triangular room behind slanted glass, carpet against wood, white rings of shelves.
// Every position is read off the architects' ground floor plan: C(x, y) is a pixel of the 7x enlarged crop at (275, 595).
import { Build, painted, canvas, foliage, roundRect } from '../../engine/kit.js';
import { indoor } from '../../engine/indoor.js';
import { makeBooks, SUBJECT } from './library_books.js';
import { LIBRARY_HANDS } from './library_hands.js';
import { gain } from '../centre/centre_close.js';
export const part = { kind: 'place', order: 110, title: 'the library', weight: 2 };
export default async function (ctx, { T, PLAN }) {
  const low3 = ctx.low,
    breath = ctx.breath ?? (async () => {});
  const C = (x, y) => PLAN.g(275 + x / 7, 595 + y / 7),
    V = (x, y, z) => new T.Vector3(x, y, z),
    PI = Math.PI,
    F0 = 0.05,
    LOWC = 4.2,
    TOP = 4.5;
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + rnd() * (b - a),
    one = (a) => a[Math.floor(rnd() * a.length)],
    any = (a) => a[Math.floor(Math.random() * a.length)];
  const G = new T.Group(),
    S = new Build(),
    L = new Build();
  const WHITE = '#efede7',
    OFF = '#dcd9d1',
    DARK = '#26292c',
    STEEL = '#33383b',
    ORANGE = '#dc7a1c',
    TEAL = '#1d666b',
    LIME = '#7cc21e',
    BIRCH = '#c99a64',
    RN = -0.161,
    RS = -0.128,
    RE = -0.12;
  // ---- quick boxes, rounded boxes, flat pictures
  const UB = (() => {
      const g = new T.BoxGeometry(1, 1, 1).toNonIndexed();
      return [g.attributes.position.array, g.attributes.normal.array];
    })(),
    col = new T.Color();
  await breath();
  const box = (c, x, y, z, w, h, d, ry = 0, b = S) => {
    if (!low3 && b !== L && Math.min(w, h, d) > 0.014 && Math.max(w, h, d) < 7) {
      b.box(c, x, y, z, w, h, d, ry);
      return;
    }
    col.set(c);
    const q = Math.cos(ry),
      s = Math.sin(ry),
      [p, n] = UB;
    for (let i = 0; i < 108; i += 3) {
      const u = p[i] * w,
        v = p[i + 2] * d;
      b.p.push(x + q * u + s * v, y + (p[i + 1] + 0.5) * h, z - s * u + q * v);
      b.n.push(q * n[i] + s * n[i + 2], n[i + 1], -s * n[i] + q * n[i + 2]);
      b.c.push(col.r, col.g, col.b);
    }
  };
  const soft = (w, h, d, r = 0.05) => {
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3),
      p = g.attributes.position,
      n = g.attributes.normal,
      D = [w, h, d];
    for (let i = 0; i < p.count; i++) {
      const a = [p.getX(i), p.getY(i), p.getZ(i)],
        q = a.map((v, k) => (Math.abs(v) > 0.4 ? Math.sign(v) : 0)),
        e = a.map((v, k) => Math.sign(v) * (D[k] / 2 - r)),
        l = Math.hypot(...q);
      p.setXYZ(i, e[0] + (q[0] / l) * r, e[1] + (q[1] / l) * r, e[2] + (q[2] / l) * r);
      n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l);
    }
    return g;
  };
  /** A small coordinate system: middle in plan pixels, rotation.y. at(u, v) -> [x, z]. */
  const frame = (px, py, r) => {
    const [X, Z] = C(px, py),
      c = Math.cos(r),
      s = Math.sin(r);
    return { r, at: (u, v) => [X + c * u + s * v, Z - s * u + c * v] };
  };
  const fbox = (f, c, u, y, v, w, h, d, dr = 0, b = S) => {
    const [x, z] = f.at(u, v);
    box(c, x, y, z, w, h, d, f.r + dr, b);
  };
  const fsolid = (f, u, v, w, d, y0, y1, cam = false) => {
    const [x, z] = f.at(u, v);
    ctx.rbox(x, z, w, d, f.r, y0, y1, cam);
  };
  class Flat {
    constructor() {
      this.p = [];
      this.n = [];
      this.uv = [];
    }
    quad(x, y, z, w, h, hd, [u, v, uw, vh], W, H, tilt = 0) {
      const sh = Math.sin(hd),
        ch = Math.cos(hd),
        st = Math.sin(tilt),
        ct = Math.cos(tilt);
      const P = (a, b) => {
        this.p.push(x + (ch * a * w) / 2 - (sh * st * b * h) / 2, y + (ct * b * h) / 2, z - (sh * a * w) / 2 - (ch * st * b * h) / 2);
        this.n.push(sh * ct, st, ch * ct);
        this.uv.push((u + ((a + 1) / 2) * uw) / W, 1 - (v + ((1 - b) / 2) * vh) / H);
      };
      P(-1, -1);
      P(1, -1);
      P(1, 1);
      P(-1, -1);
      P(1, 1);
      P(-1, 1);
    }
    mesh(mat) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
      const m = new T.Mesh(g, mat);
      m.receiveShadow = true;
      G.add(m);
      return m;
    }
  }
  await breath();
  const A = new Flat(),
    pic = (rect, x, y, z, w, h, hd, tilt) => A.quad(x, y, z, w, h, hd, rect, 1024, 1024, tilt),
    fpic = (f, rect, u, y, v, w, h, dh = 0, tilt = 0) => {
      const [x, z] = f.at(u, v);
      pic(rect, x, y, z, w, h, f.r + dh, tilt);
    };

  // ---- one picture for all prints: rows of spines, covers, folio spreads, signs
  const FONT = 'Archivo, Arial, sans-serif',
    SIGNS = [
      'ENQUIRIES',
      'RETURNS',
      'SELF CHECK',
      'ARCHITECTURE  NA',
      'NEW BOOKS',
      'QUIET CORNER',
      'DISCUSSION 1',
      'DISCUSSION 2',
      'DISCUSSION 3',
      'MAGAZINES',
      'LEVEL 2  SILENT',
      'STUDENT MODELS',
      'LIBRARY',
      'SCAN  COPY',
      'STAFF ONLY',
      'WORD WALL',
    ],
    sgn = (n) => {
      const i = SIGNS.indexOf(n);
      return [(i % 4) * 256 + 2, 514 + Math.floor(i / 4) * 64, 252, 60];
    };
  await breath();
  const PAL = [
    ['#b8452f', '#e2b13c', '#2f6f8f', '#e9e4d8', '#3d7a52', '#d97b35', '#7d3f63', '#232a33'],
    ['#17191d', '#1f2329', '#22262b', '#2c3239', '#17191d', '#3b2b2b'],
    ['#5b4b93', '#6d5aa8', '#4a6fa5', '#7fa6cf', '#5b4b93', '#cfd6de'],
    ['#e6e0d2', '#1b1c1f', '#b5342a', '#a29c8f', '#3f5a63', '#3a3d40', '#cbb994', '#c9642f', '#5b5750', '#25292c'],
    ['#5f6a6f', '#8f989b', '#454d52', '#b4b9b8', '#6a5f55', '#2f3a40'],
    ['#2f6f8f', '#e9e4d8', '#e2b13c', '#c9342a', '#454d52'],
  ];
  const atlas = canvas(1024, 1024, (g) => {
    g.fillStyle = '#d8d5cd';
    g.fillRect(0, 0, 1024, 1024);
    PAL.forEach((pal, r) => {
      const y = r * 64;
      g.clearRect(0, y, 1024, 64);
      let x = 3,
        run = 0,
        c = pal[0],
        hh = 50;
      while (x < 1016) {
        if (run-- <= 0) {
          run = r === 2 || r === 1 ? R(4, 12) : R(0, 3);
          c = one(pal);
          hh = R(r === 3 ? 40 : 34, r === 3 ? 61 : 55);
          if (rnd() < (r === 4 ? 0.2 : 0.1)) {
            x += R(18, 70);
            if (rnd() < 0.5) {
              g.save();
              g.translate(x - 4, y + 63);
              g.rotate(-0.28);
              g.fillStyle = c;
              g.fillRect(-9, -hh, 8, hh);
              g.restore();
            }
          }
        }
        const w = R(r === 3 ? 7 : 6, r === 3 ? 18 : 13),
          h = hh + (r === 2 || r === 1 ? 0 : R(-4, 3));
        g.fillStyle = c;
        g.fillRect(x, y + 64 - h, w - 0.8, h);
        g.fillStyle = 'rgba(255,255,255,.16)';
        g.fillRect(x, y + 64 - h, 1.4, h);
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(x + w - 2, y + 64 - h, 1.4, h);
        g.fillStyle = 'rgba(250,248,240,.92)';
        g.fillRect(x + 0.8, y + 50, w - 2.4, 8);
        g.fillStyle = /f|e9|d9/.test(c.slice(1, 3)) ? 'rgba(20,20,20,.6)' : 'rgba(255,255,255,.6)';
        g.fillRect(x + w / 2 - 0.9, y + 64 - h + 6, 1.6, h * 0.42);
        x += w;
      }
    });
    const MAG = [
      ['#e4532d', 'SECTION'],
      ['#f2efe8', 'PLINTH'],
      ['#1f2b38', 'NIGHT'],
      ['#e7b93c', 'BRICK'],
      ['#6aa38f', 'DAMP'],
      ['#c9c5bb', 'GREY'],
      ['#7c2e44', 'STAIR'],
      ['#dfe7ea', 'VOID'],
      ['#30584a', 'FERN'],
      ['#d99aa5', 'CORNER'],
    ];
    MAG.forEach(([c, t], i) => {
      const x = i * 102;
      g.fillStyle = c;
      g.fillRect(x, 384, 100, 128);
      const d = /#[def]/.test(c),
        ink = d ? '#1b1d1f' : '#f4f1ea';
      g.fillStyle = ink;
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.font = `800 19px ${FONT}`;
      g.fillText(t, x + 7, 391);
      g.globalAlpha = 0.75;
      g.strokeStyle = ink;
      g.lineWidth = 2;
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        if (i % 3 === 0) {
          g.moveTo(x + 10 + k * 12, 505);
          g.lineTo(x + 10 + k * 12, 500 - 10 * k);
          g.lineTo(x + 22 + k * 12, 500 - 10 * k);
        } else if (i % 3 === 1) g.arc(x + 50, 470, 6 + k * 5, 0, 5 + k * 0.2);
        else {
          g.moveTo(x + 12, 430 + k * 11);
          g.lineTo(x + 88, 424 + k * 11 + (k % 2) * 8);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    });
    SIGNS.forEach((t) => {
      const [x, y, w, h] = sgn(t);
      g.fillStyle = t.startsWith('DISC') ? '#2b3236' : t === 'STAFF ONLY' ? '#8b8f90' : '#f4f2ec';
      g.fillRect(x, y, w, h);
      g.fillStyle = g.fillStyle === '#f4f2ec' ? '#1f2326' : '#f4f2ec';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 ${t.length > 13 ? 24 : 30}px ${FONT}`;
      g.fillText(t, x + w / 2, y + h / 2 + 2);
      if (!t.startsWith('DISC') && t !== 'STAFF ONLY') {
        g.fillStyle = LIME;
        g.fillRect(x, y + h - 6, w, 6);
      }
    });
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * 256 + 2,
        y = 770 + Math.floor(i / 4) * 128,
        w = 252,
        h = 124;
      g.fillStyle = '#f5f2ea';
      g.fillRect(x, y, w, h);
      g.strokeStyle = '#2a2d30';
      g.fillStyle = '#2a2d30';
      g.lineWidth = 1.6;
      const cx = x + 64; // drawings: left page plan, right page section
      g.strokeRect(cx - 40, y + 26, 80, 64);
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(cx - 40 + R(8, 72), y + 26);
        g.lineTo(cx - 40 + R(8, 72), y + 90);
        g.stroke();
      }
      if (i % 2) {
        g.beginPath();
        g.arc(cx, y + 58, 20, 0, 5.4);
        g.stroke();
      }
      g.fillRect(cx - 40, y + 88, 80, 3);
      g.fillStyle = ['#d9674a', '#9db8bd', '#e6b04a', '#7f9a62'][i % 4];
      g.fillRect(x + 134, y + 20, 106, 62);
      g.fillStyle = '#2a2d30';
      g.beginPath();
      g.moveTo(x + 134, y + 82);
      for (let k = 0; k <= 8; k++) g.lineTo(x + 134 + k * 13.2, y + 82 - R(10, 46));
      g.lineTo(x + 240, y + 82);
      g.fill();
      g.fillStyle = '#9b978d';
      for (let k = 0; k < 5; k++) g.fillRect(x + 134, y + 90 + k * 6, R(60, 104), 2);
      if (i < 4) {
        const s = g.createLinearGradient(x + 112, 0, x + 140, 0);
        s.addColorStop(0, 'rgba(0,0,0,0)');
        s.addColorStop(0.5, 'rgba(0,0,0,.35)');
        s.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = s;
        g.fillRect(x + 112, y, 28, h);
      }
    }
  });
  await breath();
  const books = (row, w) => [R(0, 1000 - w * 235), row * 64 + 0.5, w * 235, 63],
    mag = (i) => [(i % 10) * 102, 384, 100, 128],
    spread = (i) => [(i % 4) * 256 + 2, 770 + (i > 3 ? 128 : 0), 252, 124];

  // ---- outlines
  const gl = (y) => 230 + (y - 160) * 0.75; // the diagonal glass in plan pixels
  const LOW = [
      [272, 115],
      [1108, 259],
      [1176, 394],
      [1072, 1183],
      [592, 1121],
      [608, 908],
      [705, 914],
      [750, 893],
      [857, 915],
      [890, 471],
      [gl(420), 420],
      [272, 216],
    ].map((p) => C(...p)),
    VOID = [
      [gl(420), 420],
      [890, 471],
      [857, 915],
      [750, 893],
      [757, 862],
    ].map((p) => C(...p));
  for (const p of [LOW, VOID]) ctx.floor(p, F0, { ceil: 4.05, name: 'Library' });
  const flat = (poly) => {
    const s = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)));
    return new T.ShapeGeometry(s).rotateX(-PI / 2);
  };
  const carpetT = canvas(256, 256, (g) => {
    g.fillStyle = '#5b5b57';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const v = 66 + rnd() * 52;
      g.fillStyle = `rgba(${v},${v},${v - 3},.55)`;
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1.5);
    }
    g.fillStyle = 'rgba(0,0,0,.05)';
    g.fillRect(0, 0, 128, 128);
    g.fillRect(128, 128, 128, 128);
  });
  await breath();
  carpetT.wrapS = carpetT.wrapT = T.RepeatWrapping;
  carpetT.repeat.set(0.5, 0.5);
  carpetT.rotation = RN;
  const woodT = canvas(512, 512, (g) => {
    for (let r = 0; r < 16; r++) {
      let x = -R(0, 200);
      while (x < 512) {
        const w = R(150, 260);
        g.fillStyle = `hsl(${R(24, 30)},${R(38, 48)}%,${R(42, 53)}%)`;
        g.fillRect(x, r * 32, w, 32);
        g.strokeStyle = 'rgba(80,38,12,.16)';
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          const y = r * 32 + R(3, 29);
          g.moveTo(x, y);
          g.bezierCurveTo(x + w * 0.3, y + R(-4, 4), x + w * 0.7, y + R(-4, 4), x + w, y);
          g.stroke();
        }
        g.fillStyle = 'rgba(50,22,8,.5)';
        g.fillRect(x, r * 32, 1.2, 32);
        x += w;
      }
      g.fillStyle = 'rgba(50,22,8,.45)';
      g.fillRect(0, r * 32, 512, 1.2);
    }
  });
  await breath();
  woodT.wrapS = woodT.wrapT = T.RepeatWrapping;
  woodT.repeat.set(1 / 3, 1 / 2.4);
  woodT.rotation = 0.6;
  const all = [LOW, VOID].map(flat),
    carpet = new T.Mesh(
      flat(
        [
          [272, 115],
          [1108, 259],
          [1176, 394],
          [1072, 1183],
          [592, 1121],
          [608, 908],
          [705, 914],
          [748, 897],
          [757, 875],
          [752, 856],
          [272, 216],
        ].map((p) => C(...p)),
      ),
      new T.MeshStandardMaterial({ map: carpetT, roughness: 1, envMapIntensity: 0.5 }),
    );
  carpet.position.y = F0;
  carpet.receiveShadow = true;
  await breath();
  G.add(carpet);
  const wood = new T.Mesh(
    flat(
      [
        [gl(372), 372],
        [845, 455],
        [872, 466],
        [884, 490],
        [850, 900],
        [838, 922],
        [820, 930],
        [760, 921],
        [705, 914],
        [748, 897],
        [757, 875],
        [752, 856],
      ].map((p) => C(...p)),
    ),
    new T.MeshStandardMaterial({ map: woodT, roughness: 0.42, envMapIntensity: 0.9 }),
  );
  wood.position.y = F0 + 0.014;
  wood.receiveShadow = true;
  G.add(wood);

  // ---- ceilings: flat and low over the carpet, white folds over the wood
  const face = (c, a, b, d) => {
      col.set(c);
      const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      let t = [a, b, d];
      if (n.y > 0) {
        n.negate();
        t = [a, d, b];
      }
      for (const q of t) {
        S.p.push(q.x, q.y, q.z);
        S.n.push(n.x, n.y, n.z);
        S.c.push(col.r, col.g, col.b);
      }
    },
    lean = (y) => y * 0.13,
    OUT = [-0.8, 0.6];
  await breath();
  {
    const P = all[0].toNonIndexed().attributes.position;
    for (let i = 0; i < P.count; i += 3) face('#dedbd3', ...[0, 1, 2].map((k) => V(P.getX(i + k), LOWC, P.getZ(i + k))));
  }
  {
    const o = (p, y, k = 0) => {
        const [x, z] = C(...p);
        return V(x + OUT[0] * lean(y) * k, y, z + OUT[1] * lean(y) * k);
      },
      b = [
        o([gl(420), 420], 4.35, 1),
        o([655, 445], 4.5),
        o([890, 471], 4.5),
        o([873, 690], 4.5),
        o([857, 915], 4.4),
        o([753, 868], 4.45, 1),
        o([gl(785), 785], 4.1, 1),
        o([gl(640), 640], 4.5, 1),
        o([gl(527), 527], 4.05, 1),
      ],
      I1 = o([625, 560], 3.72),
      I2 = o([725, 640], 4.48),
      I3 = o([775, 790], 3.68),
      W = ['#f1efe9', '#e4e1d9', '#ebe8e1'];
    [
      [b[0], b[1], b[8]],
      [b[8], b[1], I1],
      [b[8], I1, b[7]],
      [b[1], I2, I1],
      [b[1], b[2], I2],
      [I1, I2, b[7]],
      [b[7], I2, b[6]],
      [b[2], b[3], I2],
      [b[3], I3, I2],
      [I2, I3, b[6]],
      [b[3], b[4], I3],
      [b[4], b[5], I3],
      [b[5], b[6], I3],
    ].forEach((t, i) => {
      face(W[((i * 7) % 4) % 3], ...t);
      for (const [p, q] of [
        [0.3, 0.35],
        [0.45, 0.2],
      ]) {
        const m = t[0]
          .clone()
          .multiplyScalar(p)
          .addScaledVector(t[1], q)
          .addScaledVector(t[2], 1 - p - q);
        L.cyl('#fff3dc', m.x, m.y - 0.05, m.z, 0.09, 0.04, 0.09, 8);
      }
    });
    // a white step runs round the wood, as in the real room
    for (const [p, q] of [
      [
        [gl(420), 420],
        [890, 471],
      ],
      [
        [890, 471],
        [857, 915],
      ],
      [
        [857, 915],
        [750, 893],
      ],
    ]) {
      const a = C(...p),
        c = C(...q);
      box(
        '#f6f4ef',
        (a[0] + c[0]) / 2,
        3.86,
        (a[1] + c[1]) / 2,
        Math.hypot(c[0] - a[0], c[1] - a[1]) + 0.1,
        0.66,
        0.2,
        Math.atan2(-(c[1] - a[1]), c[0] - a[0]),
      );
    }
  }
  await breath();
  for (const [x, y] of [
    [640, 452],
    [700, 458],
  ]) {
    const [X, Z] = C(x, y);
    S.cyl('#d0cdc6', X, 3.76, Z + 0.12, 0.13, 0.1);
    S.add(new T.SphereGeometry(0.1, 10, 6), '#141618', X, 3.76, Z + 0.12);
  }

  // ---- columns
  for (const [x, y, hi] of [
    [303, 135],
    [447, 160],
    [591, 183],
    [736, 207],
    [879, 231],
    [1045, 259],
    [1145, 394],
    [704, 393],
    [848, 416],
    [951, 434],
    [502, 500, 1],
    [647, 517, 1],
    [793, 535, 1],
    [634, 662, 1],
    [773, 680, 1],
    [746, 824, 1],
    [737, 970],
    [901, 842],
    [883, 988],
    [1086, 866],
    [1069, 1011],
    [1037, 1168],
    [860, 1140],
    [715, 1124],
    [566, 372],
  ]) {
    const [X, Z] = C(x, y);
    S.cyl(WHITE, X, F0, Z, 0.46, (hi ? TOP : LOWC) - F0, 0.46, 20);
    S.cyl('#8d8c88', X, F0, Z, 0.475, 0.1, 0.475, 20);
    ctx.disc(X, Z, 0.48, 0, 4);
  }
  await breath();

  // ---- glass: the slanted diagonal is mine, plus slim frames inside the outer skin
  const GL = [],
    pane = (a, b, c, d) => {
      for (const q of [a, b, c, a, c, d]) GL.push(q.x, q.y, q.z);
    };
  const DOOR = [724, 768];
  {
    const pts = [];
    const D0 = [272, 216],
      D1 = [752, 856],
      n = 18;
    const [ax, az] = C(...D0),
      [bx, bz] = C(...D1);
    const at = (t, y) => V(ax + (bx - ax) * t + OUT[0] * lean(y), y, az + (bz - az) * t + OUT[1] * lean(y));
    const t0 = (DOOR[0] - 216) / 640,
      t1 = (DOOR[1] - 216) / 640,
      ts = [];
    for (let i = 0; i <= n; i++) ts.push(i / n);
    const T0 = [...ts.filter((t) => Math.abs(t - t0) > 0.02 && Math.abs(t - t1) > 0.02 && !(t > t0 && t < t1)), t0, t1].sort(
      (a, b) => a - b,
    );
    T0.forEach((t, i) => {
      const top = TOP,
        u = T0[i + 1];
      S.bar(DARK, at(t, 0.05), at(t, top), 0.045, 4);
      if (u === undefined) return;
      const door = t === t0,
        lo = door ? 2.7 : 0.1;
      for (const y of [lo, 3.1, TOP]) if (y <= top + 0.05) S.bar(DARK, at(t, y), at(u, y), 0.035, 4);
      pane(at(t, lo), at(u, lo), at(u, top), at(t, top));
    });
    const wl = (t, u) => {
      const a = at(t, 0),
        b = at(u, 0);
      ctx.wall(a.x - 0.1, a.z + 0.1, b.x - 0.1, b.z + 0.1, 0.3, 0, 4.5);
    };
    wl(0, t0);
    wl(t1, 1);
    // door leaves slid open, gates, mat
    for (const [t, s] of [
      [t0, -1],
      [t1, 1],
    ]) {
      const a = at(t, 0),
        b = at(t + s * 0.028, 0);
      for (const y of [0.1, 2.6]) S.bar(STEEL, V(a.x + 0.2, y, a.z - 0.15), V(b.x + 0.2, y, b.z - 0.15), 0.035, 4);
    }
    const m = at((t0 + t1) / 2, 0),
      f = {
        r: -0.927,
        at: (u, v) => [m.x + Math.cos(-0.927) * u + Math.sin(-0.927) * v, m.z - Math.sin(-0.927) * u + Math.cos(-0.927) * v],
      };
    fbox(f, '#2f3234', 0, F0 + 0.01, -1, 2.6, 0.015, 1.5);
    fpic(f, sgn('LIBRARY'), 0, 3.35, 0.32, 2.3, 0.54);
    const tip = [
      [752, 856],
      [757, 876],
      [748, 897],
      [728, 909],
      [705, 914],
      [660, 911],
      [609, 908],
    ].map((p) => C(...p));
    tip.forEach((p, i) => {
      const q = tip[i + 1],
        top = LOWC;
      S.bar(DARK, V(p[0], 0.05, p[1]), V(p[0], top, p[1]), 0.045, 4);
      if (!q) return;
      for (const y of [0.1, 3.1, 4.2]) S.bar(DARK, V(p[0], y, p[1]), V(q[0], y, q[1]), 0.035, 4);
      pane(V(p[0], 0.1, p[1]), V(q[0], 0.1, q[1]), V(q[0], top, q[1]), V(p[0], top, p[1]));
      ctx.wall(p[0], p[1], q[0], q[1], 0.3, 0, 5);
    });
  }
  await breath();
  // outer edges: thin leaning frames 0.25 m inside, a gap for the door in the north-east corner
  const edge = (p, q, gap) => {
    const a = C(...p),
      b = C(...q),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l,
      n = Math.max(1, Math.round(l / 2.4)),
      P = (u, y) => V(a[0] + ux * u - uz * (0.42 - y * 0.075), y, a[1] + uz * u + ux * (0.42 - y * 0.075));
    const g0 = gap ? gap[0] - gap[1] : 1e9,
      g1 = gap ? gap[0] + gap[1] : 1e9;
    const us = Array.from({ length: n + 1 }, (_, i) => (i / n) * l).filter((u) => !(u > g0 - 0.5 && u < g1 + 0.5));
    if (gap) us.push(g0, g1);
    us.sort((c, d) => c - d);
    us.forEach((u, i) => {
      S.bar(STEEL, P(u, 0.05), P(u, LOWC), 0.04, 4);
      const w = us[i + 1];
      if (w === undefined) return;
      for (const y of u === g0 ? [2.7] : [0.12, 1.0, 3.1]) S.bar(STEEL, P(u, y), P(w, y), 0.028, 4);
    });
    const w = (c, d) =>
      ctx.wall(a[0] + ux * c - uz * 0.2, a[1] + uz * c + ux * 0.2, a[0] + ux * d - uz * 0.2, a[1] + uz * d + ux * 0.2, 0.3, 0, 4.2);
    if (gap) {
      w(0, g0);
      w(g1, l);
    } else w(0, l);
  };
  edge([272, 115], [1108, 259]);
  edge([1108, 259], [1176, 394], [5.29, 1.9]);
  edge([1176, 394], [1072, 1183]);
  edge([1072, 1183], [592, 1121]);
  {
    const a = C(272, 115),
      b = C(272, 216);
    ctx.wall(a[0], a[1], b[0], b[1], 0.3, 0, 4.2);
    for (const z of [0, 0.5, 1])
      S.bar(STEEL, V(a[0] + 0.1, 0.05, a[1] + (b[1] - a[1]) * z), V(a[0] + 0.1, LOWC, a[1] + (b[1] - a[1]) * z), 0.04, 4);
  }

  {
    const f = frame(1149, 341, -1.104);
    fbox(f, '#2f3234', 0, F0 + 0.01, -0.7, 3.4, 0.015, 2.2);
    for (const u of [-1.3, 0, 1.3]) {
      fbox(f, WHITE, u, F0, 0.9, 0.12, 1.3, 0.62);
      fbox(f, LIME, u, 1.1, 0.9, 0.13, 0.05, 0.63);
      fsolid(f, u, 0.9, 0.16, 0.62, 0, 1.4);
    }
  }

  // ---- rooms in the north block: a solid part and three glass discussion rooms
  const D = frame(538, 308, RN);
  {
    const wall = (u, v, w, d, c = WHITE) => {
      fbox(D, c, u, F0, v, w, LOWC - F0, d);
      fsolid(D, u, v, w, d, 0, LOWC, true);
    };
    wall(0.6, -2.3, 17.4, 2.8);
    wall(-6.4, 1.3, 3.4, 4.6);
    fpic(D, sgn('STAFF ONLY'), -6.4, 2.35, 3.61, 0.75, 0.18);
    fbox(D, '#c3bfb5', -6.4, F0, 3.6, 0.95, 2.1, 0.03);
    fpic(D, sgn('LIBRARY'), 7.5, 2.75, -3.72, 2.3, 0.54, PI);
    fbox(D, BIRCH, 7.5, 0.9, -3.72, 2.9, 1.35, 0.04);
    fpic(D, spread(4), 6.8, 1.58, -3.75, 1.25, 1.05, PI);
    fpic(D, spread(6), 8.2, 1.58, -3.75, 1.25, 1.05, PI);
    fbox(D, LIME, -1.6, 2.25, -3.72, 13, 0.07, 0.03);
    for (let k = 0; k < 5; k++)
      fpic(D, k % 2 ? spread(k) : mag(k * 3 + 1), 3.2 - k * 2.3, 1.6, -3.72, k % 2 ? 1.5 : 0.72, k % 2 ? 0.74 : 0.92, PI);
    for (let k = 0; k < 4; k++) {
      const u = -4.7 + k * 4.6;
      fbox(D, k ? '#e6e3dc' : WHITE, u, F0, 1.3, 0.1, LOWC - F0, 4.6);
      fsolid(D, u, 1.3, 0.12, 4.6, 0, LOWC, true);
    }
    for (let k = 0; k < 3; k++) {
      const u0 = -4.7 + k * 4.6,
        mid = u0 + 2.3,
        tone = ['#d6e4a8', '#f0c896', '#a9cfd0'][k];
      fbox(D, tone, mid, F0 + 0.01, 1.35, 4.5, 0.012, 4.5);
      fbox(D, tone, mid, F0, -0.86, 4.5, LOWC - F0, 0.05);
      for (const [a, b] of [[u0 + 1.75, u0 + 4.55]]) {
        const p = [a, b].map((u) => D.at(u, 3.6));
        pane(V(p[0][0], 0.1, p[0][1]), V(p[1][0], 0.1, p[1][1]), V(p[1][0], 3, p[1][1]), V(p[0][0], 3, p[0][1]));
        fbox(D, '#ffffff', (a + b) / 2, 1.25, 3.605, b - a, 0.14, 0.012);
        fsolid(D, (a + b) / 2, 3.6, b - a, 0.12, 0, 3, true);
        fbox(D, STEEL, (a + b) / 2, F0, 3.6, b - a, 0.06, 0.06);
      }
      for (const u of [u0 + 0.12, u0 + 1.72, u0 + 4.5]) fbox(D, STEEL, u, F0, 3.6, 0.06, 2.95, 0.07);
      fbox(D, STEEL, mid, 3, 3.6, 4.5, 0.07, 0.07);
      fbox(D, '#f1efe9', mid, 3.07, 3.6, 4.6, 1.13, 0.12);
      fpic(D, sgn(`DISCUSSION ${k + 1}`), u0 + 3.55, 3.5, 3.68, 1.7, 0.4);
      fbox(D, '#f4f2ec', mid + 0.3, 0.73, 1.2, 2.3, 0.05, 1.05);
      for (const s of [-1, 1]) fbox(D, STEEL, mid + 0.3 + s * 0.95, F0, 1.2, 0.06, 0.7, 0.7);
      fsolid(D, mid + 0.3, 1.2, 2.3, 1.05, 0, 0.8);
      if (k) {
        fbox(D, '#fbfbf8', mid + 0.3, 1.0, -0.82, 3, 1.25, 0.03);
        fpic(D, spread(k + 4), mid + 0.3, 1.62, -0.8, 2.3, 1.1);
      }
      fbox(D, WHITE, mid + 0.3, 0.95, -0.8, 3.1, 0.04, 0.08);
    }
  }
  await breath();

  // ---- the lift core: closed white blocks with the lobby left open in the middle
  const K = frame(1020, 672, RE);
  for (const [u, v, w, d] of [
    [-4.9, -0.2, 3.5, 12.8],
    [3.85, 0.2, 5.1, 12.6],
  ]) {
    fbox(K, '#e9e7e1', u, F0, v, w, LOWC - F0, d);
    fbox(K, '#8d8c88', u, F0, v, w + 0.02, 0.1, d + 0.02);
    fsolid(K, u, v, w, d, 0, LOWC, true);
  }
  fbox(K, BIRCH, -4.9, 0.8, -6.62, 2.9, 1.7, 0.04);
  for (const [u, i] of [
    [-5.6, 1],
    [-4.2, 3],
  ])
    fpic(K, spread(i), u, 1.65, -6.65, 1.25, 1.4, PI);
  for (let i = 0; i < 6; i++) fpic(K, mag(i * 3), 1.9 + i * 0.75, 1.65, -6.13, 0.6, 0.78, PI);
  fbox(K, BIRCH, 3.85, 0.95, 6.52, 4.4, 1.5, 0.04);
  for (let i = 0; i < 3; i++) fpic(K, spread(i * 2 + 1), 2.45 + i * 1.4, 1.7, 6.55, 1.3, 1.2);
  for (let v = -6; v < 6; v += 0.3) fbox(K, BIRCH, -3.13, F0, v, 0.03, 3.4, 0.16);

  // ---- shelves
  const books3 = new T.Group(),
    own = { value: 0.06 },
    warm = (m) => {
      const was = m.onBeforeCompile,
        key = m.customProgramCacheKey?.() ?? '';
      m.onBeforeCompile = (q, r) => {
        was?.call(m, q, r);
        q.uniforms.uOwn = own;
        q.fragmentShader = q.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uOwn;')
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*uOwn;',
          );
      };
      m.customProgramCacheKey = () => 'library' + key;
      return m;
    },
    BK = makeBooks(ctx, books3, warm),
    SHOW = [];
  await breath();
  G.add(books3);
  const BH = [0.12, 0.53, 0.94, 1.35, 1.76];
  function tall(px, py, Rm, dep, a0, a1, rows, subs, both = true) {
    const [X, Z] = C(px, py),
      n = Math.round((Rm * (a1 - a0)) / 1.02),
      st = (a1 - a0) / n,
      w = Rm * st;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) * st,
        c = Math.cos(a),
        s = Math.sin(a),
        h = Math.atan2(c, s),
        x = X + c * Rm,
        z = Z + s * Rm;
      box('#e4e1da', x, F0, z, w * 1.02, 2.1, 0.04, h);
      for (const y of BH) box(WHITE, x, y, z, w * (1 + dep / Rm / 2), 0.035, dep, h);
      box(WHITE, x, 2.12, z, w * (1 + dep / Rm / 2) + 0.01, 0.07, dep + 0.05, h);
      box(OFF, x, F0, z, w * 1.05, 0.08, dep - 0.04, h);
      const e = a0 + i * st;
      for (const q of i === n - 1 ? [e, e + st] : [e])
        box(WHITE, X + Math.cos(q) * Rm, F0, Z + Math.sin(q) * Rm, 0.045, 2.1, dep, Math.atan2(Math.cos(q), Math.sin(q)));
      ctx.rbox(x, z, w * 1.05, dep, h, 0, 2.2, true);
      const sub = subs[Math.min(subs.length - 1, Math.floor((i / n) * subs.length))];
      for (const f of [1, -1])
        box(SUBJECT[sub][1], x + c * f * (dep / 2 + 0.027), 2.128, z + s * f * (dep / 2 + 0.027), 0.2, 0.05, 0.004, h);
      for (const f of both ? [1, -1] : [1])
        BH.forEach((y, k) => {
          const o = f * (dep / 2 - 0.1),
            ww = w * (1 + ((f * dep) / Rm) * 0.35) - 0.05,
            r = f > 0 ? h : h + PI;
          if (rnd() < 0.09 && k > 0) {
            box(LIME, x + c * o, y + 0.035, z + s * o, ww, 0.375, 0.02, h);
            for (const q of [-1, 1])
              box(
                LIME,
                x + c * (o + f * 0.07) + (Math.cos(h) * q * ww) / 2,
                y + 0.035,
                z + s * (o + f * 0.07) - (Math.sin(h) * q * ww) / 2,
                0.03,
                0.375,
                0.2,
                h,
              );
            box(LIME, x + c * (o + f * 0.07), y + 0.38, z + s * (o + f * 0.07), ww, 0.03, 0.2, h);
            if (rnd() < 0.7)
              box(
                one(['#f3efe6', '#2b2f33', '#c79f6b']),
                x + c * (o + f * 0.09),
                y + 0.035,
                z + s * (o + f * 0.09),
                0.22,
                R(0.1, 0.28),
                0.1,
                h + 0.3,
              );
            else if (k === 3 || k === 2) SHOW.push({ x: x + c * (o + f * 0.075), y: y + 0.036, z: z + s * (o + f * 0.075), h: r, a });
            return;
          }
          if (low3 ? (Rm === 5 ? f < 0 : f > 0) && (k === 2 || k === 3) : true) {
            const st = BK.fill(
              x + c * f * (dep / 2 - 0.022),
              y + 0.0175,
              z + s * f * (dep / 2 - 0.022),
              r,
              ww,
              0.385,
              sub,
              rnd,
              low3 ? 0.62 : 0.3 + 0.25 * rnd(),
            );
            st.free = ww * 0.36;
            return;
          }
          if (rnd() < 0.06) return;
          pic(books(one(rows), ww), x + c * o, y + 0.215, z + s * o, ww, 0.37, r);
          // here and there books lying, leaning or pulled out
          const m = (i * 7 + k * 5 + (f > 0 ? 0 : 3) + Math.round(Rm)) % 9,
            B = (cc, u, d, y2, a, b2, d2, t = 0) =>
              box(cc, x + c * (o + f * d) + Math.cos(h) * u, y + 0.018 + y2, z + s * (o + f * d) - Math.sin(h) * u, a, b2, d2, h + t);
          if (m < 5) {
            const C2 = ['#b8452f', '#232a33', '#e9e4d8', '#2f6f8f', '#5b4b93', '#e2b13c', '#3d7a52'],
              u = (((m * 3 + i) % 5) - 2) * ww * 0.17,
              q = (n2) => C2[(i * 3 + k * 2 + n2) % 7];
            if (m < 2) {
              B(q(0), u, 0.02, 0, 0.27, 0.045, 0.19, 0.1);
              B(q(1), u + 0.01, 0.02, 0.045, 0.24, 0.035, 0.17, -0.08);
              B('#e9e4d8', u, 0.025, 0.08, 0.22, 0.022, 0.16, 0.2);
            } else {
              B(q(2), u, 0.03, 0, 0.045, 0.27, 0.19);
              B(q(2), u + 0.047, 0.018, 0, 0.04, 0.27, 0.19);
            }
          }
        });
    }
    for (const q of [a0, a1]) {
      const h = Math.atan2(Math.cos(q), Math.sin(q)),
        sg = q === a0 ? -1 : 1;
      box(
        '#4d565c',
        X + Math.cos(q) * Rm - Math.sin(q) * sg * 0.06,
        0.3,
        Z + Math.sin(q) * Rm + Math.cos(q) * sg * 0.06,
        0.07,
        1.75,
        dep - 0.1,
        h,
      );
    }
  }
  const RA = [828, 345];
  tall(...RA, 5, 0.6, 2.95, 6.55, [3, 3, 0, 4], ['NA', 'NA', 'NA', 'TA', 'QA']);
  await breath();
  tall(...RA, 2.9, 0.5, 3.05, 6.4, [3, 3, 5], ['PR', 'NA', 'NA']);
  await breath();
  {
    const [X, Z] = C(...RA);
    for (const [r0, r1, y, k] of [[4.0, 5.9, 3.62, '#f4f2ec']]) {
      const s = new T.Shape();
      s.absarc(0, 0, r1, 0, PI * 2);
      const h = new T.Path();
      h.absarc(0, 0, r0, 0, PI * 2, true);
      s.holes.push(h);
      S.add(new T.ExtrudeGeometry(s, { depth: LOWC - y, bevelEnabled: false, curveSegments: 36 }).rotateX(PI / 2), k, X, LOWC, Z);
    }
    S.cyl('#8f887c', X, 4.12, Z, 3.98, 0.05, 3.98, 36);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      L.cyl('#ffe9c4', X + Math.cos(a) * 4.95, 3.59, Z + Math.sin(a) * 4.95, 0.1, 0.03, 0.1, 10);
    }
    for (const a of [0.4, 2.0]) {
      box('#fff6e6', X + Math.sin(a) * 1.4, 3.6, Z + Math.cos(a) * 1.4, 2.6, 0.06, 0.12, a + 0.6, L);
    }
  }
  function low(px, py, Rm, a0, a1) {
    const [X, Z] = C(px, py),
      dep = 0.46,
      seg = Math.round((Rm * (a1 - a0)) / 0.9),
      st = (a1 - a0) / seg;
    for (let i = 0; i < seg; i++) {
      const a = a0 + (i + 0.5) * st,
        c = Math.cos(a),
        s = Math.sin(a),
        h = Math.atan2(c, s),
        w = Rm * st * 1.07;
      box(WHITE, X + c * Rm, F0, Z + s * Rm, w * 1.05, 0.14, dep + 0.22, h);
      box(WHITE, X + c * Rm, 1.22, Z + s * Rm, w, 0.055, dep + 0.04, h);
      ctx.rbox(X + c * Rm, Z + s * Rm, w, dep + 0.1, h, 0, 1.25);
    }
    const n = Math.round((Rm * (a1 - a0)) / 0.44),
      cs = (a1 - a0) / n;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < n; i++) {
        if (rnd() < 0.14) continue;
        const a = a0 + (i + (k % 2 ? 0.5 : 0.0) + 0.25) * cs;
        if (a > a1) continue;
        const rr = Rm + ((i + k) % 2 ? 0.055 : -0.055),
          c = Math.cos(a),
          s = Math.sin(a),
          h = Math.atan2(c, s),
          x = X + c * rr,
          z = Z + s * rr,
          y = 0.19 + k * 0.345,
          w = 0.42;
        box(WHITE, x, y, z, w, 0.025, 0.36, h);
        box(WHITE, x, y + 0.32, z, w, 0.025, 0.36, h);
        for (const q of [-1, 1]) box(WHITE, x + (Math.cos(h) * q * w) / 2, y, z - (Math.sin(h) * q * w) / 2, 0.025, 0.345, 0.36, h);
        if (rnd() < 0.22) continue;
        if (!low3) {
          const sub = ['QA', 'TA', 'TA', 'PR'][Math.min(3, Math.floor(((a - a0) / (a1 - a0)) * 4))];
          for (const f of [1, -1]) {
            const st = BK.fill(x + c * f * 0.165, y + 0.013, z + s * f * 0.165, f > 0 ? h : h + PI, 0.38, 0.3, sub, rnd, 0.42);
            st.free = 0.13;
          }
          continue;
        }
        const b = one([4, 1, 4, 0]);
        pic(books(b, 0.4), x + c * 0.11, y + 0.17, z + s * 0.11, 0.39, 0.29, h);
        pic(books(b, 0.4), x - c * 0.11, y + 0.17, z - s * 0.11, 0.39, 0.29, h + PI);
      }
    for (const q of [a0, a1])
      S.add(
        new T.CylinderGeometry(0.17, 0.36, 1.23, 4, 1).rotateY(PI / 4),
        WHITE,
        X + Math.cos(q) * Rm,
        0.66,
        Z + Math.sin(q) * Rm,
        Math.atan2(Math.cos(q), Math.sin(q)),
      );
  }
  low(968, 950, 4.4, 3.5, 6.75);
  await breath();
  low(968, 950, 2.5, 3.4, 6.5);
  await breath();
  const magF = [];
  function magazines(px, py, r, len) {
    const f = frame(px, py, r),
      sl = 0.215;
    magF.push(f);
    const sh = new T.Shape(
        [
          [-0.46, 0],
          [0.46, 0],
          [0.17, 1.32],
          [-0.17, 1.32],
        ].map((p) => new T.Vector2(...p)),
      ),
      ex = (l) => new T.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2).rotateY(PI / 2);
    const [X, Z] = f.at(0, 0);
    S.add(ex(len), '#33373a', X, F0, Z, r, 0, 0, [1, 1, 0.94]);
    for (const s of [-1, 1]) {
      const [x, z] = f.at((s * len) / 2, 0);
      S.add(ex(0.16), WHITE, x, F0, z, r, 0, 0, [1, 1.03, 1.08]);
    }
    fbox(f, WHITE, 0, 1.35, 0, len, 0.05, 0.42);
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++) {
        const y = 0.16 + k * 0.2,
          v = s * (0.45 - y * 0.22);
        fbox(f, WHITE, 0, y, v, len, 0.115, 0.05);
        if (k % 2 === 0)
          for (let u = -len / 2 + 0.35; u < len / 2 - 0.2; u += 0.36)
            if (rnd() < 0.62) {
              const [x, z] = f.at(u + R(-0.03, 0.03), v + s * 0.035);
              pic(mag(Math.floor(rnd() * 10)), x, y + 0.24, z, 0.23, 0.3, s > 0 ? r : r + PI, sl);
            }
      }
    fsolid(f, 0, 0, len + 0.2, 0.95, 0, 1.4);
  }
  magazines(757, 1062, 0.476, 4);
  magazines(836, 1020, 0.476, 3.9);
  magazines(640, 432 - 14, RN * 0.7, 3.6);
  // new books: a white wall of ledges with the covers to the front
  const N = frame(706, 316, RN + PI / 2);
  fbox(N, WHITE, 0, F0, 0, 6, 2.5, 0.3);
  fsolid(N, 0, 0, 6, 0.4, 0, 2.6, true);
  for (let k = 0; k < 4; k++) {
    fbox(N, LIME, 0, 0.42 + k * 0.48, 0.2, 5.7, 0.03, 0.14);
    for (let i = 0; i < 14; i++)
      if (rnd() < 0.86) {
        const w = R(0.24, 0.3);
        fpic(N, mag(i * 3 + k * 7), -2.7 + i * 0.415, 0.45 + k * 0.48 + 0.18, 0.19, w, 0.36, 0, 0.1);
      }
  }
  fpic(N, sgn('NEW BOOKS'), 0, 2.36, 0.16, 1.5, 0.3);
  await breath();

  // ---- stairs up to level 2 along the tall room
  const foot = [708, 676],
    topp = [886, 556],
    sa = C(...foot),
    sb = C(...topp),
    sl = Math.hypot(sb[0] - sa[0], sb[1] - sa[1]),
    sr = Math.atan2(sb[0] - sa[0], sb[1] - sa[1]),
    ST = { r: sr, at: (u, v) => [sa[0] + Math.sin(sr) * v + Math.cos(sr) * u, sa[1] + Math.cos(sr) * v - Math.sin(sr) * u] };
  {
    const n = 29,
      sv = (sl - 0.2) / n;
    for (let i = 0; i < 26; i++) {
      fbox(ST, BIRCH, 0, ((i + 1) * 5) / n - 0.05, sv * (i + 0.5), 1.8, 0.05, sv + 0.03);
      fbox(ST, '#ded9cf', 0, ((i + 1) * 5) / n - 0.17, sv * (i + 0.95), 1.8, 0.13, 0.03);
    }
    const ang = Math.atan2(5, sl),
      g = sl / 5,
      len = (v) => Math.hypot(v, v / g),
      sh = new T.Shape(
        [
          [0, 0],
          [0, 1.05],
          [3.42 * g, 4.47],
          [4.8 * g, 4.47],
          [0.35 * g, 0],
        ].map((p) => new T.Vector2(...p)),
      );
    for (const s of [-1, 1]) {
      const [x, z] = ST.at(s * 0.97, 0);
      S.add(new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06).rotateY(-PI / 2), WHITE, x, F0, z, sr);
      const [a, b] = ST.at(s * 0.97, 1.7 * g);
      S.add(new T.BoxGeometry(0.16, 0.05, len(3.38 * g)), BIRCH, a, F0 + 1.05 + 1.7, b, sr, -ang);
    }
    {
      const [x, z] = ST.at(0, 2.5 * g);
      S.add(new T.BoxGeometry(1.86, 0.1, len(4.1 * g)), '#f3f1ec', x, 2.5 - 0.3, z, sr, -ang);
    }
    fbox(ST, '#fff8ea', 0, 4.44, 3.95 * g, 2.0, 0.02, 1.9 * g, 0, L);
    for (const s of [-1, 1]) fbox(ST, WHITE, s * 1.09, 4.2, 3.95 * g, 0.1, 0.3, 2 * g);
    for (let k = 0; k < 6; k++) fsolid(ST, 0, 0.5 + k, 2.2, 1.04, 0, 2.2 + k * 0.4);
    for (const s of [-1, 1]) {
      fbox(ST, '#b9b4a8', s * 0.75, F0, -0.35, 0.06, 0.95, 0.06);
    }
    fbox(ST, '#b9b4a8', 0, 0.5, -0.35, 1.46, 0.03, 0.03);
    fbox(ST, WHITE, 0, 0.27, -0.35, 1.0, 0.27, 0.02);
    fpic(ST, sgn('LEVEL 2  SILENT'), 0, 0.405, -0.365, 0.95, 0.24, PI);
    fsolid(ST, 0, -0.3, 2.1, 0.5, 0, 1.2);
  }
  await breath();

  // ---- enquiry desk, returns, kiosk, scanner
  const [EX, EZ] = C(946, 520);
  for (let i = 0; i < 11; i++) {
    const a = 2.75 + (i + 0.5) * 0.27,
      c = Math.cos(a),
      s = Math.sin(a),
      h = Math.atan2(c, s);
    box(i % 11 < 7 ? BIRCH : '#d4a873', EX + c * 2.1, F0, EZ + s * 2.1, 0.6, 1.02, 0.12, h);
    box('#f7f5f0', EX + c * 1.95, 1.05, EZ + s * 1.95, 0.66, 0.05, 0.62, h);
    box('#fff1d4', EX + c * 2.17, 0.12, EZ + s * 2.17, 0.58, 0.03, 0.02, h, L);
    ctx.rbox(EX + c * 1.95, EZ + s * 1.95, 0.6, 0.6, h, 0, 1.1);
  }
  for (const a of [3.4, 4.6]) {
    const x = EX + Math.cos(a) * 1.8,
      z = EZ + Math.sin(a) * 1.8,
      h = Math.atan2(Math.cos(a), Math.sin(a));
    box(DARK, x, 1.1, z, 0.2, 0.02, 0.14, h);
    box(DARK, x, 1.12, z, 0.03, 0.2, 0.03, h);
    box('#17191b', x, 1.25, z, 0.52, 0.32, 0.03, h);
  }
  box('#c9342a', EX - 1.6, 1.1, EZ - 1.0, 0.24, 0.12, 0.3, 0.4);
  box('#2f6f8f', EX - 1.6, 1.22, EZ - 1.0, 0.22, 0.05, 0.28, 0.6);
  for (const h of [-0.75, -0.75 + PI])
    pic(sgn('ENQUIRIES'), EX - 1.5 + Math.sin(h) * 0.03, 2.85, EZ - 1.6 + Math.cos(h) * 0.03, 2, 0.46, h);
  for (const s of [-1, 1])
    S.bar(STEEL, V(EX - 1.5 + s * 0.7, 3.05, EZ - 1.6 - s * 0.65), V(EX - 1.5 + s * 0.7, LOWC, EZ - 1.6 - s * 0.65), 0.012, 4);
  await breath();
  const W = { r: K.r - PI / 2, at: (u, v) => K.at(-6.65 - v, u) }; // the west face of the core: u runs south, v comes out of the wall
  const dyn = new Flat(),
    DY = {},
    dynQ = (key, rect, f, u, y, v, w, h, tilt = 0) => {
      DY[key] = rect;
      const [x, z] = f.at(u, v);
      dyn.quad(x, y, z, w, h, f.r, rect, 1024, 512, tilt);
    };
  fbox(W, '#30363a', -2.2, F0, 0.4, 1.7, 2.25, 0.8);
  fbox(W, WHITE, -2.2, 0.95, 0.81, 1.0, 0.5, 0.03);
  fbox(W, '#0d0f10', -2.2, 1.05, 0.83, 0.62, 0.26, 0.02);
  fbox(W, '#4b5358', -2.2, 0.98, 0.98, 0.66, 0.05, 0.36);
  fpic(W, sgn('RETURNS'), -2.2, 2.05, 0.815, 1.3, 0.3);
  fsolid(W, -2.2, 0.4, 1.7, 0.85, 0, 2.3);
  dynQ('ret', [512, 256, 256, 160], W, -2.2, 1.65, 0.82, 0.56, 0.34);
  for (const u of [0.1, 1.3]) {
    fbox(W, WHITE, u, F0, 0.4, 0.5, 1.02, 0.42);
    fbox(W, '#22272a', u, 1.07, 0.4, 0.56, 0.05, 0.5);
    fbox(W, '#22272a', u, 1.1, 0.22, 0.08, 0.3, 0.06);
    fbox(W, '#1b1f22', u, 1.3, 0.22, 0.5, 0.36, 0.05);
    fsolid(W, u, 0.4, 0.55, 0.55, 0, 1.5);
  }
  fpic(W, sgn('SELF CHECK'), 0.7, 2.05, 0.05, 1.5, 0.35);
  dynQ('kiosk', [0, 256, 256, 180], W, 0.1, 1.48, 0.25, 0.46, 0.32);
  await breath();
  dynQ('kiosk', [0, 256, 256, 180], W, 1.3, 1.48, 0.25, 0.46, 0.32);
  fbox(W, WHITE, 4.0, F0, 0.4, 2.4, 0.86, 0.75);
  fbox(W, BIRCH, 4.0, 0.91, 0.4, 2.46, 0.04, 0.8);
  fbox(W, '#3a4146', 3.7, 0.95, 0.38, 0.95, 0.16, 0.62);
  fbox(W, '#a9c9cf', 3.7, 1.105, 0.4, 0.8, 0.012, 0.5);
  fbox(W, '#1b1f22', 4.65, 0.95, 0.22, 0.06, 0.24, 0.06);
  fbox(W, '#1b1f22', 4.65, 1.13, 0.22, 0.5, 0.34, 0.04);
  fpic(W, sgn('SCAN  COPY'), 4.0, 2.05, 0.05, 1.5, 0.35);
  fsolid(W, 4, 0.4, 2.5, 0.8, 0, 1);
  dynQ('scan', [256, 256, 256, 170], W, 4.65, 1.3, 0.245, 0.46, 0.3);
  // the lobby side of the core and its back: toilets, hose reel, water, drawings on a rail
  {
    const B = { r: K.r - PI / 2, at: (u, v) => K.at(1.3 - v, u) },
      line = (c, u0, u1, y, h) => fbox(B, c, (u0 + u1) / 2, y, 0.012, u1 - u0, h, 0.024);
    for (const [u, k] of [
      [-4.6, 0],
      [-2.9, 1],
    ]) {
      fbox(B, STEEL, u, F0, 0.02, 1.06, 2.22, 0.05);
      fbox(B, k ? '#c98a4a' : '#3f7f86', u, F0, 0.035, 0.94, 2.14, 0.05);
      fbox(B, '#c9ced0', u + 0.34, 0.9, 0.075, 0.09, 0.32, 0.012);
      fbox(B, '#b7bcbb', u, F0, 0.065, 0.94, 0.22, 0.01);
    }
    dynQ('wc', [768, 256, 256, 74], B, -3.75, 2.55, 0.03, 1.7, 0.5);
    for (const [u, k] of [
      [-4.6, 0],
      [-2.9, 1],
    ])
      dynQ('wc' + k, [768 + k * 66, 332, 64, 84], B, u, 1.55, 0.064, 0.24, 0.32);
    fbox(B, '#dfe3e2', -1.2, F0, 0.2, 0.42, 1.0, 0.36);
    fbox(B, '#aab2b4', -1.2, 1.0, 0.2, 0.4, 0.05, 0.34);
    fbox(B, '#c9ced0', -1.2, 0.86, 0.39, 0.3, 0.05, 0.05);
    {
      const [x, z] = B.at(-1.1, 0.2);
      S.cyl('#c9ced0', x, 1.05, z, 0.012, 0.16, 0.012, 6);
    }
    fsolid(B, -1.2, 0.2, 0.45, 0.4, 0, 1.1);
    dynQ('water', [902, 332, 122, 84], B, -1.2, 1.55, 0.02, 0.5, 0.35);
    fbox(B, '#b3282a', 0.3, 0.55, 0.06, 0.8, 0.95, 0.12);
    fbox(B, '#c93a34', 0.3, 0.6, 0.122, 0.7, 0.85, 0.01);
    fbox(B, '#e9e6de', 0.55, 1.0, 0.13, 0.05, 0.12, 0.01);
    dynQ('hose', [768, 420, 128, 40], B, 0.25, 1.22, 0.13, 0.42, 0.13);
    line(BIRCH, 1.3, 5.9, 1.0, 0.05);
    line(BIRCH, 1.3, 5.9, 2.2, 0.05);
    for (let i = 0; i < 4; i++) {
      fbox(B, WHITE, 1.95 + i * 1.12, 1.12, 0.02, 1.0, 1.02, 0.03);
      fpic(B, spread((i * 3 + 1) % 8), 1.95 + i * 1.12, 1.66, 0.04, 0.92, 0.78);
      fbox(B, '#fbfaf5', 1.95 + i * 1.12, 1.14, 0.04, 0.3, 0.07, 0.004);
    }
    fbox(B, BIRCH, 3.6, 0.4, 0.28, 3.6, 0.06, 0.46);
    for (const u of [2.1, 3.6, 5.1]) fbox(B, STEEL, u, F0, 0.28, 0.05, 0.36, 0.4);
    fsolid(B, 3.6, 0.28, 3.6, 0.46, 0, 0.46);
    fbox(B, '#33506e', 2.6, 0.46, 0.3, 0.32, 0.4, 0.16, 0.2);
    fbox(B, '#c9342a', 4.7, 0.46, 0.28, 0.2, 0.03, 0.28, 0.3);
    fbox(B, '#e9e4d8', 4.72, 0.49, 0.27, 0.18, 0.025, 0.25, -0.2);
    for (const u of [-3.7, 0.2, 3.7])
      (fbox(B, '#6f6b63', u, LOWC - 0.3, 0.05, 1.4, 0.1, 0.08), fbox(B, '#fff1d8', u, LOWC - 0.31, 0.06, 1.3, 0.012, 0.05, 0, L));
  }
  await breath();
  // a round bench at one column, stools in the open carpet
  {
    const [x, z] = C(737, 970);
    S.cyl('#e4e1da', x, F0, z, 0.86, 0.34, 0.86, 24);
    S.cyl(TEAL, x, 0.39, z, 1.0, 0.08, 1.0, 24);
    S.cyl('#17575c', x, 0.47, z, 0.98, 0.012, 0.96, 24);
    S.cyl('#8d8c88', x, F0, z, 0.8, 0.06, 0.8, 20);
    ctx.disc(x, z, 1.0, 0, 0.5);
    const [a, b] = C(752, 958);
    box('#e2b13c', a, 0.48, b, 0.2, 0.03, 0.27, 0.5);
    box('#232a33', a, 0.51, b + 0.02, 0.19, 0.03, 0.26, 0.9);
    [
      [790, 925, ORANGE],
      [803, 942, '#e9e6de'],
      [784, 950, TEAL],
      [812, 920, LIME],
    ].forEach(([u, v, c]) => {
      const [p, q] = C(u, v);
      S.add(new T.CylinderGeometry(0.27, 0.24, 0.4, 14), c, p, F0 + 0.2, q);
      S.cyl('#26292c', p, F0 + 0.4, q, 0.25, 0.006, 0.25, 14);
      ctx.disc(p, q, 0.26, 0, 0.45);
    });
  }
  // west wall of the south wing: the magnetic word wall
  const WW = frame(601, 1015, RS + PI / 2 + 0.05);
  fbox(WW, WHITE, 0, F0, -0.02, 12.2, LOWC - F0, 0.2);
  await breath();
  fsolid(WW, 0, -0.1, 12.4, 0.35, 0, LOWC, true);
  fbox(WW, '#3d464b', 0.4, 0.75, 0.1, 5.2, 1.95, 0.04);
  fpic(WW, sgn('WORD WALL'), 0.4, 3.0, 0.1, 1.5, 0.35);
  for (const u of [-4.6, 4.5]) {
    fbox(WW, BIRCH, u, 1.05, 0.1, 1.7, 1.2, 0.04);
    fpic(WW, spread(u < 0 ? 5 : 7), u, 1.65, 0.125, 1.6, 1.1);
  }
  {
    const a = C(275, 868),
      b = C(605, 906),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    box('#e4e2dc', (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, l, LOWC, 0.2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    ctx.wall(...a, ...b, 0.3, 0, LOWC);
  }

  // ---- seats and tables
  const chairs = [],
    studs = [],
    easy = (px, py, h, c) => {
      const [x, z] = C(px, py);
      chairs.push({ x, z, h, c, h0: h });
      ctx.disc(x, z, 0.42, 0, 0.8);
      return chairs.length - 1;
    };
  const round = (px, py, r = 0.36) => {
    const [x, z] = C(px, py);
    S.cyl('#f6f4ef', x, 0.5, z, r, 0.035, r, 24);
    S.cyl('#f6f4ef', x, F0, z, 0.045, 0.46, 0.035, 8);
    S.cyl('#f6f4ef', x, F0, z, 0.22, 0.03, 0.06, 20);
    ctx.disc(x, z, r, 0, 0.55);
    return [x, z];
  };
  const set = (px, py, rot, cols, rad = 21) => {
    round(px, py);
    return cols.map((c, i) => {
      const a = rot + i * (cols.length === 4 ? PI / 2 : (PI * 2) / cols.length);
      return easy(px + Math.sin(a) * rad, py + Math.cos(a) * rad, a + PI + R(-0.22, 0.22), c ? ORANGE : TEAL);
    });
  };
  const s1 = set(530, 463, 0.6, [1, 0, 1, 0]),
    s2 = set(604, 527, 1.0, [0, 1, 1]),
    s3 = set(560, 570, 0.4, [1, 0, 1]),
    s4 = set(700, 590, 0.9, [0, 1, 0, 1]);
  await breath();
  set(715, 500, 0.3, [1, 0, 1]);
  set(815, 745, 0.7, [0, 1, 1, 0]);
  set(735, 755, 1.7, [1, 0, 1]);
  set(806, 855, 0.8, [1, 0, 1, 0]);
  const q1 = set(318, 192, 0.5, [0, 1, 0]),
    q2 = set(385, 178, 2.1, [1, 0]);
  set(1040, 1115, 2.9, [0, 1]);
  const w1 = set(1090, 930, 2.2, [1, 0], 20);
  for (const [x, y] of [
    [470, 480],
    [650, 555],
    [668, 640],
    [790, 780],
    [725, 700],
  ]) {
    const [X, Z] = C(x, y);
    box('#5e4630', X, F0 + 0.016, Z, 0.26, 0.004, 0.26, -0.9);
    box('#a5753f', X, F0 + 0.018, Z, 0.21, 0.004, 0.21, -0.9);
  }
  const stool = (x, z, h) => {
      studs.push([x, z, h]);
    },
    tableSolids = (f, l, w) => fsolid(f, 0, 0, l, w, 0, 0.8);
  const LAMPS = [];
  function longTable(px, py, r, l, skip = [], loose = false) {
    const f = frame(px, py, r),
      w = 1.1,
      n = Math.round(l / 1.15);
    fbox(f, BIRCH, 0, 0.71, 0, l, 0.045, w);
    fbox(f, '#f4f2ec', 0, 0.7, 0, l + 0.02, 0.012, w + 0.02);
    for (let u = -l / 2 + 0.3; u <= l / 2; u += (l - 0.6) / 3) {
      for (const s of [-1, 1]) {
        const a = f.at(u - 0.12, s * 0.45),
          b = f.at(u + 0.12, s * 0.45);
        S.bar(STEEL, V(a[0], F0, a[1]), V(b[0], 0.71, b[1]), 0.025, 5);
      }
    }
    for (let i = 0; i < n; i++) {
      const u = -l / 2 + ((i + 0.5) * l) / n;
      for (const s of [-1, 1]) {
        if (skip.some((q) => q[0] === i && q[1] === s)) continue;
        const [x, z] = f.at(u + R(-0.06, 0.06), s * 0.82);
        stool(x, z, r + (s > 0 ? PI : 0) + R(-0.15, 0.15));
      }
      if (i % 2 === 0) {
        const [x, z] = f.at(u, 0);
        S.cyl(DARK, x, 0.755, z, 0.09, 0.02, 0.09, 12);
        S.cyl(DARK, x, 0.77, z, 0.012, 0.4, 0.012, 6);
        if (loose) LAMPS.push([x, z, r]);
        else {
          fbox(f, DARK, u, 1.16, 0, 0.62, 0.04, 0.14);
          fbox(f, '#ffe3ae', u, 1.145, 0, 0.58, 0.015, 0.1, 0, L);
        }
      } else {
        fbox(f, '#e8e5dd', u, 0.755, 0, 0.3, 0.06, 0.1);
        for (const q of [-0.08, 0.08]) for (const s of [-1, 1]) fbox(f, '#22272a', u + q, 0.775, s * 0.051, 0.07, 0.035, 0.004);
      }
      if (rnd() < 0.55 && !loose) {
        const s = one([-1, 1]);
        fbox(f, one(['#c9342a', '#2f6f8f', '#e9e4d8', '#33506e']), u + 0.3, 0.755, s * 0.34, 0.2, R(0.02, 0.09), 0.27, R(-0.4, 0.4));
      }
    }
    tableSolids(f, l, w);
    return f;
  }
  const T1 = longTable(563, 207, RN, 9.2, [], true),
    T2 = longTable(880, 1108, RS, 8, []),
    T3 = longTable(952, 1052, RS, 5.8);
  const laptop = (f, u, v, h) => {
    fbox(f, '#9a9fa3', u, 0.755, v, 0.32, 0.015, 0.22, h);
    const [x, z] = f.at(u, v);
    const a = f.r + h;
    box('#9a9fa3', x - Math.sin(a) * 0.13, 0.765, z - Math.cos(a) * 0.13, 0.32, 0.21, 0.012, a);
    box('#bcd6e6', x - Math.sin(a) * 0.122, 0.78, z - Math.cos(a) * 0.122, 0.29, 0.17, 0.004, a, L);
  };
  laptop(T1, -2.9, 0.28, 0);
  await breath();
  laptop(T2, 1.4, -0.28, PI);
  laptop(T3, -0.6, 0.28, 0);
  laptop(D, 0.2 + 2.0, 1.0, PI / 2);
  for (const k of [0, 1, 2])
    for (const [u, v, h] of [
      [-0.35, 0.35, 0],
      [0.95, 0.35, 0],
      [-0.35, 2.05, PI],
      [0.95, 2.05, PI],
    ]) {
      const [x, z] = D.at(-4.7 + k * 4.6 + 2.3 + u, v);
      stool(x, z, D.r + h);
    }
  // folio table inside the architecture ring
  const FT = frame(828, 332, 0.25);
  fbox(FT, BIRCH, 0, 0.78, 0, 1.9, 0.06, 1.05);
  fbox(FT, '#e9e6de', 0, F0, 0, 1.6, 0.74, 0.75);
  for (let k = 0; k < 4; k++) fbox(FT, '#9d978a', 0, 0.16 + k * 0.16, 0.38, 1.5, 0.012, 0.01);
  fsolid(FT, 0, 0, 1.9, 1.05, 0, 0.85);
  const flatPic = (f, rect, u, y, v, w, h, dr) => {
    const [x, z] = f.at(u, v);
    A.quad(x, y, z, w, h, f.r + dr, rect, 1024, 1024, PI / 2);
  };
  fbox(FT, '#c9342a', -0.42, 0.84, 0.05, 0.86, 0.02, 0.46, 0.08);
  flatPic(FT, spread(0), -0.42, 0.866, 0.05, 0.82, 0.42, 0.08);
  fbox(FT, '#22272a', 0.5, 0.84, 0, 0.7, 0.02, 0.4, -0.2);
  flatPic(FT, spread(2), 0.5, 0.866, 0, 0.66, 0.37, -0.2);
  fbox(FT, '#f1ede4', 0.75, 0.84, -0.36, 0.38, 0.09, 0.27, 0.1);
  for (const h of [0, PI]) {
    const [x, z] = C(828, 398);
    pic(sgn('ARCHITECTURE  NA'), x, 3.05, z + (h ? -0.03 : 0.03), 2.6, 0.6, h);
  }
  await breath();
  {
    const [x, z] = C(828, 398);
    for (const s of [-1, 1]) S.bar(STEEL, V(x + s, 3.3, z), V(x + s, LOWC, z), 0.012, 4);
  }
  {
    const [x, z] = C(388, 212);
    pic(sgn('QUIET CORNER'), x, 2.6, z - 0.42, 1.5, 0.35, RN + 0.02);
  }

  // ---- student models, easel, two sculptures
  const MB = [],
    MODELS = [
      [952, 283],
      [1002, 291],
      [1054, 303],
      [1118, 452],
      [1106, 500],
      [1050, 498],
    ].map(([x, y], i) => {
      const [X, Z] = C(x, y),
        r = RN + i * 0.2;
      box(WHITE, X, F0, Z, 0.8, 0.95, 0.8, r);
      S.cyl('#8d8c88', X, F0 + 0.95, Z, 0.3, 0.004, 0.3, 24);
      ctx.rbox(X, Z, 0.8, 0.8, r, 0, 1.2);
      const mb = new Build();
      MB.push(mb);
      const P = (c, u, y2, v, w, h, d, dr = 0) => mb.box(c, u, 0.03 + y2, v, w, h, d, dr);
      P('#c9b48c', 0, -0.03, 0, 0.7, 0.03, 0.7);
      const W2 = '#f3efe6';
      if (i === 0)
        for (let k = 0; k < 9; k++) P(k % 2 ? W2 : '#d8bf95', 0, k * 0.055, 0, 0.42 - k * 0.012, 0.045, 0.42 - k * 0.012, k * 0.14);
      if (i === 1)
        for (let k = 0; k < 11; k++) {
          P(BIRCH, -0.27 + k * 0.054, 0, -0.18, 0.012, 0.16 + Math.sin(k * 0.6) * 0.14, 0.012);
          P(BIRCH, -0.27 + k * 0.054, 0, 0.18, 0.012, 0.3 - Math.sin(k * 0.6) * 0.14, 0.012);
          P(W2, -0.27 + k * 0.054, 0.16, 0, 0.012, 0.02, 0.4);
        }
      if (i === 2)
        for (let k = 0; k < 14; k++)
          P(k % 3 ? W2 : '#e4532d', R(-0.25, 0.25), 0, R(-0.25, 0.25), R(0.05, 0.13), R(0.06, 0.4), R(0.05, 0.13));
      if (i === 3) {
        P(W2, 0, 0, 0, 0.5, 0.05, 0.4);
        for (let k = 0; k < 6; k++) P(W2, -0.2 + k * 0.08, 0.05, 0, 0.02, 0.22, 0.36);
        P('#9db8bd', 0, 0.27, 0, 0.56, 0.03, 0.46);
      }
      if (i === 4)
        for (let k = 0; k < 12; k++) P('#d8bf95', 0, k * 0.024, 0, 0.6 - Math.abs(k - 3) * 0.045, 0.02, 0.52 - k * 0.034, 0.05 * k);
      if (i === 5) {
        for (let k = 0; k < 7; k++) P(W2, Math.sin(k * 0.9) * 0.2, k * 0.06, Math.cos(k * 0.9) * 0.2, 0.22, 0.03, 0.12, k * 0.9);
        P('#c79f6b', 0, 0, 0, 0.08, 0.48, 0.08);
      }
      return [X, Z];
    });
  await breath();
  {
    const f = frame(1140, 476, RE - PI / 2);
    fbox(f, WHITE, 0, 0.5, -0.05, 3.4, 1.7, 0.08);
    for (const s of [-1, 0, 1]) fpic(f, spread(5 + s), s * 1.08, 1.45, 0, 1, 1.0);
    fpic(f, sgn('STUDENT MODELS'), 0, 2.4, 0, 1.6, 0.37);
    for (const s of [-1, 1]) fbox(f, STEEL, s * 1.5, F0, -0.05, 0.05, 2.5, 0.05);
    fsolid(f, 0, -0.05, 3.4, 0.2, 0, 2.3);
  }
  const [EA, EB] = C(893, 800);
  {
    for (const [dx, dz] of [
      [-0.35, 0.12],
      [0.35, 0.12],
      [0, -0.4],
    ])
      S.bar(BIRCH, V(EA + dx, F0, EB + dz), V(EA, 1.65, EB), 0.018, 5);
    box(WHITE, EA, 0.75, EB + 0.1, 0.72, 0.9, 0.03, -0.9);
    pic(mag(3), EA - 0.02, 1.22, EB + 0.13, 0.62, 0.78, -0.9);
    ctx.disc(EA, EB, 0.35, 0, 1.6);
  }
  const [RX, RZ] = C(862, 948);
  {
    ctx.disc(RX, RZ, 0.5, 0, 1.1);
  }
  await breath();
  const [TX, TZ] = C(1010, 432);
  {
    S.cyl('#8f8d88', TX, F0, TZ, 0.5, 0.22, 0.5, 24);
    for (let k = 0; k < 30; k++)
      S.add(
        new T.BoxGeometry(0.62 - k * 0.008, 0.06, 0.2 + Math.sin(k * 0.21) * 0.08),
        k % 5 === 2 ? LIME : '#f4f2ec',
        TX,
        0.31 + k * 0.071,
        TZ,
        k * 0.11,
      );
    ctx.disc(TX, TZ, 0.55, 0, 2.4);
  }
  // ceiling lines and spots over the carpet
  for (const [x, y, r, l] of [
    [540, 205, RN, 9],
    [980, 330, RN + 0.5, 4],
    [1100, 440, RE + PI / 2, 5],
    [860, 1075, RS, 8],
    [950, 1125, RS, 7],
    [700, 1080, RS, 6],
    [968, 950, 0.5, 3],
    [340, 170, RN, 3],
    [600, 405, RN, 8],
    [872, 640, RE + PI / 2, 7],
    [870, 840, RE + PI / 2, 5],
    [1080, 950, RE + PI / 2, 7],
    [990, 672, RE + PI / 2, 6],
  ]) {
    const f = frame(x, y, r);
    fbox(f, '#fff5e4', 0, LOWC - 0.045, 0, l, 0.03, 0.1, 0, L);
    fbox(f, '#6f6b63', 0, LOWC - 0.02, 0.22, l + 0.6, 0.015, 0.12);
  }
  await breath();

  // ---- instanced seats
  const seatM = painted({ roughness: 0.9 }, 0.12),
    dm = new T.Object3D();
  const armB = new Build();
  {
    const add = (w, h, d, x, y, z, rx = 0, rz = 0, k = '#ffffff') =>
      low3
        ? armB.add(soft(w, h, d, 0.055), k, x, y, z, 0, rx, rz)
        : armB
            .surface('fabric')
            .rbox(k, x, y - h / 2, z, w, h, d, 0.049, 0, rx, rz)
            .surface();
    add(0.6, 0.2, 0.62, 0, 0.36, 0.04, -0.06);
    add(0.62, 0.66, 0.17, 0, 0.7, -0.29, -0.2, 0, '#f0f0f0');
    add(0.13, 0.36, 0.7, -0.36, 0.42, 0.0, -0.1, 0.06, '#e4e4e4');
    add(0.13, 0.36, 0.7, 0.36, 0.42, 0.0, -0.1, -0.06, '#e4e4e4');
    armB.box('#cfcfcf', 0, 0.19, 0, 0.62, 0.12, 0.58);
    armB.cyl('#0c0c0c', 0, 0.03, 0, 0.035, 0.2, 0.035, 6);
    for (const a of [0.78, 2.35]) armB.box('#0c0c0c', 0, 0.015, 0, 0.62, 0.03, 0.05, a);
  }
  const easyM = new T.InstancedMesh(armB.geo(), seatM, chairs.length),
    setChair = (i) => {
      const c = chairs[i];
      dm.position.set(c.x, F0 + 0.012, c.z);
      dm.rotation.set(0, c.h, 0);
      dm.scale.setScalar(1.04);
      dm.updateMatrix();
      easyM.setMatrixAt(i, dm.matrix);
      easyM.instanceMatrix.needsUpdate = true;
    };
  await breath();
  chairs.forEach((c, i) => {
    setChair(i);
    easyM.setColorAt(i, col.set(c.c));
  });
  easyM.castShadow = easyM.receiveShadow = true;
  easyM.frustumCulled = false;
  G.add(easyM);
  const stB = new Build();
  {
    low3
      ? (stB.box('#f2f0ea', 0, 0.43, 0.01, 0.42, 0.03, 0.42), stB.box('#f2f0ea', 0, 0.56, -0.2, 0.4, 0.3, 0.025, 0, -0.12))
      : stB
          .surface('plastic')
          .rbox('#f2f0ea', 0, 0.43, 0.01, 0.43, 0.03, 0.42, 0.014)
          .rbox('#f2f0ea', 0, 0.56, -0.2, 0.4, 0.3, 0.026, 0.012, 0, -0.12)
          .surface();
    for (const x of [-1, 1]) for (const z of [-1, 1]) stB.bar('#5a6064', V(x * 0.21, 0, z * 0.21), V(x * 0.16, 0.44, z * 0.15), 0.013, 4);
  }
  const stM = new T.InstancedMesh(stB.geo(), seatM, studs.length);
  studs.forEach(([x, z, h], i) => {
    dm.position.set(x, F0, z);
    dm.rotation.set(0, h, 0);
    dm.scale.setScalar(1);
    dm.updateMatrix();
    stM.setMatrixAt(i, dm.matrix);
  });
  await breath();
  stM.castShadow = stM.receiveShadow = true;
  stM.frustumCulled = false;
  G.add(stM);

  // ---- green right outside the diagonal glass
  {
    const { leafM, crown } = foliage(),
      bl = [];
    for (let i = 0; i < 26; i++) {
      const y = 235 + i * 23.5;
      if (y > DOOR[0] - 32 && y < DOOR[1] + 26) continue;
      const [x, z] = C(gl(y), y),
        o = 2.1 + R(0, 0.7);
      bl.push({ p: V(x + OUT[0] * o, R(0.45, 0.9), z + OUT[1] * o), r: R(0.7, 1.05), f: 0.9 });
    }
    for (let i = 0; i < 9; i++) {
      const y = 300 + i * 58,
        x = 300 + (i % 3) * 34;
      if (x < gl(y) - 70) bl.push({ p: V(...(([a, b]) => [a, R(0.4, 0.8), b])(C(x + (i > 5 ? 60 : 0), y))), r: R(0.7, 1.3), f: 0.8 });
    }
    {
      col.set('#7f9558');
      const t = [
          [278, 250],
          [gl(700) - 40, 700],
          [278, 700],
        ].map((p) => C(...p)),
        q = [
          t,
          [
            [278, 775],
            [gl(775) - 40, 775],
            [gl(845) - 60, 845],
            [278, 845],
          ].map((p) => C(...p)),
        ];
      for (const p of q)
        for (let i = 1; i + 1 < p.length; i++) {
          const tri = [p[0], p[i + 1], p[i]];
          const up = (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]) - (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) > 0;
          for (const v of up ? tri : [tri[0], tri[2], tri[1]]) {
            S.p.push(v[0], 0.07, v[1]);
            S.n.push(0, 1, 0);
            S.c.push(col.r, col.g, col.b);
          }
        }
      const b = C(420, 720),
        r = -0.02;
      box(BIRCH, b[0], 0.4, b[1], 2.4, 0.06, 0.5, r);
      for (const e of [-1, 1]) box('#8d8c88', b[0] + e * 0.9, 0, b[1], 0.12, 0.4, 0.42, r);
      ctx.rbox(b[0], b[1], 2.4, 0.5, r, 0, 0.45);
    }
    const m = new T.Mesh(crown(bl, ctx.low ? 28 : 44, 0.3, '#a8c07c'), leafM);
    m.receiveShadow = true;
    G.add(m);
    for (const [a, b] of [
      [230, DOOR[0] - 24],
      [DOOR[1] + 22, 850],
    ]) {
      const p = C(gl(a), a),
        q = C(gl(b), b),
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      box('#6e6a60', (p[0] + q[0]) / 2 - 1.95, 0, (p[1] + q[1]) / 2 + 1.46, l, 0.3, 1.7, -0.927);
      ctx.rbox((p[0] + q[0]) / 2 - 1.95, (p[1] + q[1]) / 2 + 1.46, l, 1.7, -0.927, 0, 0.9);
    }
  }

  await breath();
  const glassM = new T.MeshStandardMaterial({
    color: '#8fb8ae',
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.2,
    side: T.DoubleSide,
    depthWrite: false,
  });
  // ---- meshes. A share of own light stands for everything the few real lamps cannot reach
  warm(seatM);
  warm(carpet.material);
  warm(wood.material);
  const stat = S.mesh(indoor(warm(painted({ roughness: 0.78, envMapIntensity: 0.8 }, 0.18))));
  G.add(stat);
  const glowM = new T.MeshBasicMaterial({ vertexColors: true }),
    glow = L.mesh(glowM, false);
  glow.receiveShadow = false;
  G.add(glow);
  A.mesh(warm(new T.MeshStandardMaterial({ map: atlas, roughness: 0.75, alphaTest: 0.5 })));
  {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(GL, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, glassM);
    m.renderOrder = 3;
    G.add(m);
  }
  await breath();
  BK.build();
  await breath();
  (ctx.onNight ??= []).push((n) => {
    glowM.color.setScalar(1.05 + n * 0.12);
    own.value = 0.06 + n * 0.14;
  });
  // ---- screens, whiteboard, words: one picture that is drawn again when something happens
  const now = { kiosk: ['Hello.', 'lay the book down'], ret: ['FEED BOOK', 'spine first'], scan: ['READY', 'press the green one'] };
  const dynC = document.createElement('canvas');
  dynC.width = 1024;
  dynC.height = 512;
  const dg = dynC.getContext('2d'),
    dynT = new T.CanvasTexture(dynC);
  dynT.colorSpace = T.SRGBColorSpace;
  dynT.anisotropy = 4;
  function draw() {
    const g = dg;
    seed = 99;
    const scr = (k, bg, fg) => {
      const [sx, sy, w, h] = DY[k];
      g.fillStyle = bg;
      g.fillRect(sx, sy, w, h);
      g.fillStyle = fg;
      g.textAlign = 'center';
      now[k].forEach((t, j) => {
        let s = j ? 21 : 32;
        do g.font = `${j ? 600 : 800} ${s--}px ${FONT}`;
        while (g.measureText(t).width > w - 20);
        g.fillText(t, sx + w / 2, sy + h * (j ? 0.7 : 0.45));
      });
      g.fillStyle = LIME;
      g.fillRect(sx, sy + h - 8, w, 8);
    };
    scr('kiosk', '#12384a', '#fff');
    scr('ret', '#102a20', '#c8f7a5');
    scr('scan', '#1b1f22', '#e8f3ee');
    // signs that never change
    const put = (x, y, w, h, bg, fg, t, z, sub) => {
      g.fillStyle = bg;
      g.fillRect(x, y, w, h);
      g.fillStyle = fg;
      g.textAlign = 'center';
      do g.font = `800 ${z--}px ${FONT}`;
      while (g.measureText(t).width > w - 14);
      g.fillText(t, x + w / 2, y + h * (sub ? 0.5 : 0.5) + z * (sub ? 0 : 0.36));
      if (sub) {
        let q = Math.round(z * 0.62);
        do g.font = `600 ${q--}px ${FONT}`;
        while (g.measureText(sub).width > w - 16);
        g.fillText(sub, x + w / 2, y + h * 0.82);
      }
    };
    put(768, 256, 256, 74, '#2b3236', '#f4f2ec', 'TOILETS', 38, 'sketchbooks stay outside');
    put(902, 332, 122, 84, '#1d666b', '#f4f2ec', 'WATER', 27, 'to the line, slowly');
    put(768, 420, 128, 40, '#b3282a', '#fff', 'HOSE REEL', 21);
    for (const k of [0, 1]) {
      const x = 768 + k * 66;
      g.fillStyle = '#f4f2ec';
      g.fillRect(x, 332, 64, 84);
      g.fillStyle = '#1f2326';
      g.beginPath();
      g.arc(x + 32, 348, 8, 0, 7);
      g.fill();
      g.beginPath();
      if (k) {
        g.moveTo(x + 32, 354);
        g.lineTo(x + 48, 388);
        g.lineTo(x + 16, 388);
      } else {
        g.rect(x + 20, 359, 24, 28);
      }
      g.fill();
      g.fillRect(x + 24, 386, 6, 24);
      g.fillRect(x + 34, 386, 6, 24);
    }
    dynT.needsUpdate = true;
  }
  draw();
  dyn.mesh(new T.MeshStandardMaterial({ map: dynT, roughness: 0.5, emissive: '#fff', emissiveMap: dynT, emissiveIntensity: 0.3 }));
  const show = (k, ...t) => {
    now[k] = t;
    draw();
  };

  // ---- lamps
  for (const [x, y, h, p, r] of [
    [540, 480, 3.7, 40, 17],
    [650, 540, 3.5, 36, 16],
    [790, 560, 3.9, 36, 15],
    [740, 735, 3.9, 40, 17],
    [805, 850, 3.6, 34, 15],
    [828, 320, 3.4, 30, 14],
    [600, 215, 3.6, 28, 13],
    [350, 180, 3.5, 16, 10],
    [1040, 370, 3.7, 32, 15],
    [905, 480, 3.7, 26, 13],
    [872, 650, 3.8, 24, 13],
    [968, 950, 3.7, 32, 15],
    [900, 1090, 3.7, 30, 14],
    [690, 1050, 3.7, 26, 14],
    [990, 660, 3.7, 20, 11],
  ]) {
    const [X, Z] = C(x, y);
    ctx.lamp(X, h, Z, p, r, '#ffe3bb', 0.75);
  }
  await breath();
  const mid = C(740, 650);
  ctx.room(G, mid[0], 0, mid[1], 62, 9);

  // ================= things to do =================
  const P3 = ([x, z]) => [x, F0, z],
    FOLIO = C(828, 362);
  ctx.place('book', FOLIO[0], F0, FOLIO[1], PI);
  const PREC = { rain: ['Rain House, Ipoh'], salt: ['Salt Barn School, Kampot'], ramp: ['Slow Ramp Library, Penang'] };
  const outside = C(520, 772),
    k = {
      G,
      B: BK,
      C,
      D,
      K,
      W,
      WW,
      FT,
      T1,
      RA: C(...RA),
      EX,
      EZ,
      F0,
      RN,
      poly: [LOW, VOID],
      chairs,
      setChair,
      easyM,
      studs,
      warm,
      own,
      inside: PLAN.inside,
      MODELS,
      model: MB,
      magF,
      show: SHOW.sort((p, q) => Math.abs(p.a - 4.7) - Math.abs(q.a - 4.7)),
      screen: show,
      glassM,
      red: [RX, RZ],
      stairF: ST,
      lamps: LAMPS,
      bags: [
        [-48.7, 76.3],
        [-46.9, 76.1],
        [-45.3, 76.9],
        [-47.7, 77.8],
      ],
      chessAt: [-45.6, 80.6],
      chessH: 0.5,
      out: [outside[0], outside[1], 2.2],
      newAt: [N, F0],
    };
  await breath();
  LIBRARY_HANDS(ctx, k);
  await breath();

  // ================= people =================
  const sitAt = (i, o) => {
      const c = chairs[i];
      return { at: [c.x - Math.sin(c.h) * 0.02, F0, c.z - Math.cos(c.h) * 0.02], h: c.h, seat: 0.5, pose: 'sit', ...o };
    },
    atT = (f, u, side, o) => {
      const [x, z] = f.at(u, side * 0.78);
      return { at: [x, F0, z], h: f.r + (side > 0 ? PI : 0), seat: 0.47, pose: 'type', ...o };
    };
  ctx.person({
    at: [EX + 0.15, F0, EZ - 0.35],
    h: -2.3,
    look: 'staff',
    name: 'Mdm Rohani, librarian',
    hours: [8, 19],
    lines: [
      'Folio NA 41 is missing again. Somebody is tracing it. I know the smell of trace paper.',
      'Returned on time? You sure you architecture?',
      'Volume up here travels. This ceiling is folded, not deaf.',
      'The big folios stay in the ring. They cannot walk. Yet every term, one walks.',
      'If you nap, at least hold a book. For the visitors.',
      'You see the ear with three lights? Green, I am happy. Red, I am standing up.',
    ],
    talk: async (api) => {
      const seen = api.flag('folio'),
        k = await api.ask(
          'Mdm Rohani',
          seen === 'told'
            ? 'The folio came back. Page 41 has pencil on it, but it came back. What can I find for you?'
            : 'Yes, dear? If it is about the plotter, that is level 5 and also not my problem.',
          [
            ['Recommend me a precedent', 'rec'],
            ...(seen === 'told' ? [] : [['Which folio is missing?', 'folio']]),
            ...(seen === 'saw' ? [['I saw someone tracing it...', 'tell']] : []),
            ['Is my fine negotiable?', 'fine'],
            ['Nothing, thank you', 0],
          ],
        );
      if (k === 'rec') {
        const p = api.flag('precedent');
        await api.talk(
          'Mdm Rohani',
          p
            ? `You already have ${PREC[p][0]}. Read past page 23 this time.`
            : 'Inside the ring, in the green boxes, covers facing you. Three good ones. Pick the one with the fewest renders.',
        );
        gain(api, 'librec', { sanity: 2 });
      }
      if (k === 'folio') {
        await api.talk(
          'Mdm Rohani',
          '"Timber Joints, Full Size". Sixty centimetres tall, and it left without anybody noticing.',
          'It is not stolen, it is being traced. Look for someone with a roll of yellow paper and a guilty back.',
        );
        if (!seen) api.flag('folio', 'asked');
      }
      if (k === 'tell') {
        await api.talk(
          'Mdm Rohani',
          'By the folio table? Under my own sign? The confidence.',
          'I will walk past slowly and cough. Works every time. Here, take a mint.',
        );
        api.flag('folio', 'told');
        api.fx({ energy: 3, sanity: 4 });
        api.sfx('good');
      }
      if (k === 'fine')
        await api.talk(
          'Mdm Rohani',
          api.flag('libFine')
            ? 'Already settled. I saw. I see everything on this screen.'
            : 'The kiosk decides. Or shelve that trolley by the ring, five books, then we forget about it.',
        );
    },
  });
  await breath();
  {
    const [x, z] = FT.at(-0.45, -0.85);
    ctx.person({
      at: [x, F0, z],
      h: FT.r,
      look: 24,
      name: 'Su Ann, year 3',
      hours: [10, 22],
      bump: 'Mind the trace!',
      lines: [
        'I am not tracing. I am drawing very close to it.',
        'Page 41 has the only good scarf joint in Singapore.',
        'Yellow trace, 0.3 pen, no witnesses.',
        'If anybody asks, this folio was always here.',
      ],
      talk: async (api) => {
        const st = api.flag('folio');
        if (st === 'told') {
          await api.talk(
            'Su Ann',
            'Somebody told her. She coughed at me for one full minute.',
            'Is okay. I finished page 41 already. You want a copy? Peace offering.',
          );
          if (!api.flag('peace')) {
            api.flag('peace', 1);
            api.S.best.site = Math.min(1, (api.S.best.site ?? 0) + 0.1);
            api.fx({ sanity: 5 });
          }
          return;
        }
        const k = await api.ask('Su Ann', 'You did not see a big folio here. This is a... placemat.', [
          ['Is that "Timber Joints"?', 1],
          ['Can I trace after you?', 2],
          ['I saw nothing', 3],
        ]);
        api.flag('folio', 'saw');
        if (k === 1)
          await api.talk('Su Ann', 'Shh. Ten more minutes. The scanner makes the curves wobble, so I do it by hand. Like a monk.');
        if (k === 2) {
          await api.talk('Su Ann', 'Queue starts behind Bryan. He has been "just looking" since Tuesday.');
          gain(api, 'libsu', { sanity: 3 });
        }
        if (k === 3) {
          await api.talk('Su Ann', 'Good person. I owe you one kneaded eraser.');
          gain(api, 'libsu', { sanity: 4 });
        }
      },
    });
  }
  await breath();
  const dr = (u, v, h, o) => {
    const [x, z] = D.at(2.2 + u, v);
    return { at: [x, F0, z], h: D.r + h, seat: 0.47, pose: 'sit', ...o };
  };
  ctx.person(
    dr(-0.35, 0.33, 0, {
      look: 12,
      name: 'Jun Kai',
      hours: [11, 21.5],
      lines: [
        'WE ARE WHISPERING.',
        'Okay so who is doing the slides. Not me ah, I did the font.',
        'Can everyone hear us? The glass is quite thick, right?',
        'I booked one hour. That was four hours ago.',
        'Our concept is "flow". Please don\'t ask what flows.',
      ],
    }),
  );
  ctx.person(
    dr(0.95, 0.33, 0, {
      look: 9,
      name: 'Priya',
      hours: [11, 21.5],
      lines: [
        'Jun Kai, your whisper has an echo.',
        'I have renamed the file final_FINAL_ok. It is not okay.',
        'Last week the librarian slid a note under the door. It just said "no".',
        'We voted. The vote was one, one and one.',
      ],
    }),
  );
  await breath();
  ctx.person(
    dr(0.95, 2.07, PI, {
      look: 16,
      pose: 'type',
      name: 'Wei Ling',
      hours: [11, 20],
      lines: [
        'Shhh. No, YOU shhh.',
        'I am typing so I look busy. It works on them.',
        'Eat after this? Eat instead of this?',
        'Someone has to make the site model. Everyone is suddenly looking at the carpet.',
      ],
    }),
  );
  ctx.person(
    sitAt(q1[1], {
      pose: ctx.low ? 'sleep' : 'sleep',
      look: 5,
      name: 'the exam sleeper',
      hours: [9, 24],
      lines: [
        'zzz... divide by zero... zzz',
        'Mm. Five more minutes. Then I revise everything.',
        'zzz... is it open book... zzz',
        '(There is a sticky note on the sleeve: wake me at 3. It does not say which 3.)',
        'I am not asleep. I am loading.',
      ],
    }),
  );
  await breath();
  ctx.person(
    atT(T1, -2.9, 1, {
      look: 21,
      name: 'Arvind, PhD student',
      hours: [9, 26],
      lines: [
        'Year four. This is my chair. We have grown into each other.',
        'My thesis is about ventilation. I have not been outside since lunch. Which day, I cannot say.',
        'The third socket sparks. That is how you know it is alive.',
        'My supervisor said "almost". That was in March.',
        'You undergrads run so much. Where are you all going?',
      ],
      talk: async (api) => {
        const k = await api.ask(
          'Arvind',
          'Ah, a design student. Have you slept? No? Same. Ask me something that is not "when do you submit".',
          [
            ['When do you submit?', 1],
            ['How do I find a good socket?', 2],
            ['How does air move in my section?', 3],
            ['Leave him be', 0],
          ],
        );
        if (k === 1) {
          gain(api, 'libarvind', { sanity: 2 });
          await api.talk('Arvind', '...', 'Next semester. It is always next semester.');
        }
        if (k === 2) {
          const good = ((api.S.day ?? 0) * 3 + (api.S.week ?? 1)) % 4;
          await api.talk(
            'Arvind',
            `Today? ${['The one beside my flask', 'The one with tape on it. The tape is a compliment', 'The third one from me', 'The last one, near the pillar'][good]}. Facilities moves it around, I am sure of it.`,
          );
        }
        if (k === 3) {
          if (api.flag('air')) {
            await api.talk('Arvind', 'Hot air still goes up. No update.');
            return;
          }
          await api.talk(
            'Arvind',
            'Draw one small opening low, one big opening high. Then draw arrows like you mean it.',
            'If the jury asks for numbers, say "stack effect" and look at the window.',
          );
          api.flag('air', 1);
          api.S.best.notes = Math.min(1, (api.S.best.notes ?? 0) + 0.12);
          api.fx({ sanity: 3 });
          api.toast('You write down "stack effect". It will come up at the crit.');
        }
      },
    }),
  );
  await breath();
  const beat = [
    [870, 700],
    [872, 850],
    [845, 960],
    [740, 1005],
    [660, 1050],
    [740, 1005],
    [845, 960],
    [872, 850],
    [870, 700],
    [880, 475],
    [710, 435],
    [880, 475],
  ].map((p) => C(...p));
  ctx.person({
    at: [beat[0][0], F0, beat[0][1]],
    look: 'guard',
    pose: 'walk',
    path: beat,
    speed: 0.9,
    name: 'Uncle Selvam, night round',
    hours: [20, 27],
    lines: [
      'Every night I count the chairs. Every night, one more orange than teal.',
      'Aircon goes down at eleven. Bring jacket.',
      'You architecture students, I see you more than I see my family.',
      'That boy in the corner, I check he is breathing. Okay one.',
      'Half past two, the ceiling makes a sound. Folding, maybe.',
      'Never mind, study. I walk around you.',
    ],
  });
  await breath();
  ctx.person({
    ...(() => {
      const [x, z] = C(790, 432);
      return { at: [x, F0, z] };
    })(),
    h: 2.8,
    look: 11,
    name: 'Faris, student helper',
    hours: [13, 22],
    lines: [
      'Student job. I shelve, therefore I am paid.',
      'NA goes in the ring. Then the ring goes round. Then I am lost.',
      'People put books back wherever they feel like. This one was in the toilet. I wore gloves.',
      'Fastest I shelved a trolley: nine minutes. Nobody clapped. Library, right.',
    ],
  });
  ctx.person(
    sitAt(s2[0], {
      look: 18,
      name: 'Mei Xuan, freshmore',
      hours: [9, 19],
      lines: [
        'I come for the chairs. The books are a bonus.',
        'Teal is for reading. Orange is for giving up.',
        "When it rains on that glass you can't do any work. You just watch.",
        'I have been on this page since the Campus Centre opened.',
      ],
    }),
  );
  await breath();
  ctx.person(
    atT(T2, 1.4, -1, {
      look: 13,
      name: 'Bryan, "just looking"',
      hours: [10, 23],
      wave: 'Hi. I am not in a queue.',
      talk: async (api) => {
        const st = api.flag('folio'),
          v = await api.ask(
            'Bryan',
            st === 'told'
              ? 'They coughed at Su Ann. Now I am first in the queue. I do not know what for.'
              : 'You also here for the folio? There is a system. I am the system.',
            [
              ['What is in this folio?', 1],
              ['You have been here since when?', 2],
              ['Come for food', 3],
            ],
          );
        await api.talk(
          'Bryan',
          [
            'Joints. Timber ones. Full size. You can put your arm next to it and feel small.',
            'Tuesday. I went home. I came back. The chair remembered me.',
            'After the folio. Then after lunch. Then it is dinner.',
          ][v - 1],
        );
        gain(api, 'libbryan', { sanity: 3 });
      },
      lines: [
        'I am in a queue. For a folio. It is complicated.',
        'This table has good light and bad wifi. That is why I finish things here.',
        'Do you also hear the discussion room? They are on slide two.',
        'I came to borrow a book in week one. I live here now.',
      ],
    }),
  );
  await breath();
  ctx.person(
    sitAt(w1[1], {
      look: 7,
      name: 'Auntie Bee Lian, visitor',
      hours: [10, 17],
      lines: [
        'My daughter say this one is the library. I say wah, like airport lounge.',
        'So many young people, so quiet. Must be handphone.',
        'The chair very nice. I sit five minutes, one hour gone.',
        'You eat already or not?',
      ],
    }),
  );
}
