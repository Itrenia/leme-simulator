// Studios 3 and 4, the review space between the two courtyards, and the balcony corridor: building 2, level 5, week 9 of term.
import { painted, foliage, clamp, detail } from '../../engine/kit.js';
import { A, B, C, rr, atlasA, atlasB, atlasC, floorTex } from './studio_art.js';
import { P, Lots } from './studio_props.js';
import { hands } from './studio_hands.js';
import { landing, east } from './studio_more.js';
import { F, W, G, Z, Movers, at, world, kit, pick, PI, TOP, H, WHITE, BALSA, FOAM, WOOD } from './studio_kit.js';
import { people } from './studio_people.js';
import { spots } from './studio_spots.js';
export const part = { kind: 'place', order: 90, title: 'Studio 3', weight: 2 };
export default async function (ctx, { T, PLAN }) {
  const dk = detail.k;
  detail.k = 0.8;
  try {
    await build(ctx, { T, PLAN });
  } finally {
    detail.k = dk;
  }
}
async function build(ctx, { T, PLAN }) {
  const Y = PLAN.LEVEL[5],
    CE = 4.12,
    shadeL = [],
    pebble = [],
    pools = [],
    shade = (x, z, w, d, r = 0) => at(x, z, r, () => shadeL.push([W(-w / 2, -d / 2), W(w / 2, -d / 2), W(w / 2, d / 2), W(-w / 2, d / 2)]));
  const LOW = ctx.low,
    fr = {},
    keep = (id) => {
      fr[id] = { ...F };
    },
    lit = []; // fr: frames that studio_hands.js builds in, lit: lights with a switch
  const b = new Z(),
    c = new G(1),
    a = new G(1),
    q = new G(1),
    s = new G(1),
    gl = new G(),
    fl = new G(1),
    mg = new Movers(new T.MeshBasicMaterial()),
    g = { box: (c, x, y, z, w, h, d, ry = 0, rx = 0) => mg.add(c, x, y, z, w, h, d, ry, rx) },
    K = kit({ b, a, q, s, g, c }, shade);
  // Only seven lamps are real, but this room is lit from end to end: a little light of its own on everything
  const fill = { value: 0 },
    own = (m) => {
      const f = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r) => {
        f?.(sh, r);
        sh.uniforms.uFill = fill;
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uFill;')
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*uFill*(.8+.2*vNormal.y);',
          );
      };
      m.customProgramCacheKey = () => key + 'fill';
      return m;
    };
  await ctx.breath?.();
  const mat = own(painted({ roughness: 0.78 }, 0.7)),
    mv = new Movers(own(painted({ roughness: 0.6, vertexColors: false }, 0)));
  const top = (x, z, w, d, h = TOP) => {
    const [X, Q] = W(x, z);
    return ctx.rbox(X, Q, w, d, F.r, Y + h - 0.03, Y + h, false);
  }; // a table: things lie on it, and in the space below
  const sol = (x, z, w, d, h = 1, r = 0, cam = false) => {
      const [X, Z] = W(x, z);
      ctx.rbox(X, Z, w, d, F.r + r, Y, Y + h, cam);
    },
    wal = (x0, z0, x1, z1, t = 0.2, h = 4.2) => {
      const p = W(x0, z0),
        e = W(x1, z1);
      ctx.wall(p[0], p[1], e[0], e[1], t, Y, Y + h, true);
    };
  const lamp = (x, z, p = 19, r = 13, c = '#fff1dc', y = 2.7, sec = -1) => {
      const [X, Z] = W(x, z);
      ctx.lamp(X, Y + y, Z, p, r, c, 1.1);
      if (sec >= 0) lit.push({ sec, l: ctx.lamps[ctx.lamps.length - 1], p });
    },
    spotAt = {},
    mark = (id, x, z, r = 0) => {
      const [X, Z] = W(x, z);
      spotAt[id] = [X, Y, Z, F.r + r];
    };
  const light = (x, z, l, r = 0, y = 3.02, sec = -1) =>
    at(x, z, r, () => {
      b.surface('metal').rbox('#eceae5', 0, y, 0, 0.13, 0.075, l, 0.02);
      const o = g.box('#fff3dd', 0, y - 0.006, 0, 0.1, 0.006, l - 0.04, 0, 0, 0, 2);
      if (sec >= 0) lit.push({ sec, o });
      for (const i of [-1, 1]) b.bar('#777', 0, y + 0.07, i * l * 0.4, 0, CE, i * l * 0.4, 0.007);
      b.surface();
    });
  const R2 = PLAN.ROOM,
    SA = [-68.6, -37.6],
    SR = Math.atan2(7.9, 54),
    zn = (u) => glassA + (u - 1.94) * glassK,
    ZS = -0.9,
    gp = PLAN.inset(PLAN.B2.outer, 1.3 + 0.14),
    toS = (p) => {
      const dx = p[0] - SA[0],
        dz = p[1] - SA[1];
      return [dx * Math.cos(SR) - dz * Math.sin(SR), dx * Math.sin(SR) + dz * Math.cos(SR)];
    },
    gA = toS(gp[3]),
    gB = toS(gp[2]),
    glassK = (gB[1] - gA[1]) / (gB[0] - gA[0]),
    glassA = gA[1] + (1.94 - gA[0]) * glassK;
  await ctx.breath?.();

  const boards = [],
    roll = (w, h, f, k, o) => {
      const [X, Q] = W(0, 0);
      boards.push([X, Q, F.r, w, h, f, k, o]);
      shade(0, 0, w, 0.5);
    };

  // ================================================================ studio
  world(SA[0], SA[1], SR, () => {
    const L = 54.6,
      NW = [1.9, zn(1.9)],
      NE = [58.5, zn(58.5)],
      uW = (z) => 0.1 - z * 0.143,
      uE = (z) => L - 0.1 - z * 0.277;
    const poly = [W(0, ZS - 0.1), W(L, ZS - 0.1), W(...NE), W(...NW)];
    ctx.floor(poly, Y + 0.02, { ceil: Y + CE - 0.1, name: 'Studio 3' });
    fl.list = [poly];
    b.flat('#4a4d50', poly, CE, false);
    // ---- ceiling: beams, ducts, trays, pipes, lights
    for (let u = 4; u < 58; u += 8.8) b.box('#6b6e70', u, CE - 0.42, (ZS + zn(u)) / 2, 0.5, 0.42, -zn(u) + ZS, 0, 0, 0, 2);
    for (const [z, r, y] of [
      [-3.1, 0.27, 3.3],
      [-11.3, 0.21, 3.42],
    ]) {
      b.cyl('#b9bdbf', L / 2 + 1, y + r - 28, z, r, 56, r, 12, 0, 0, PI / 2);
      for (let u = 1.5; u < 56; u += 2.4) b.cyl('#a3a7aa', u, y + r - 0.03, z, r + 0.018, 0.06, r + 0.018, 12, 0, 0, PI / 2);
      for (let u = 5; u < 56; u += 4.8) {
        b.box('#c9ccce', u, y - 0.06, z, 0.5, 0.08, 0.22, 0, 0, 0, -1);
        b.box('#3a3d40', u, y - 0.065, z, 0.44, 0.006, 0.17, 0, 0, 0, -1);
      }
    }
    for (const z of [-4.2, -10.2]) {
      b.box('#8b8f92', 28, 3.62, z, 56, 0.02, 0.3, 0, 0, 0, -1);
      for (const i of [-1, 1]) b.box('#8b8f92', 28, 3.62, z + i * 0.15, 56, 0.07, 0.012, 0, 0, 0, -1);
      for (let i = 0; i < 3; i++) b.box(['#2c5fa0', '#e8b325', '#26282b'][i], 28, 3.64, z - 0.08 + i * 0.07, 55, 0.03, 0.03, 0, 0, 0, -1);
    }
    b.box('#c2392d', 28, 3.78, -7.1, 56, 0.05, 0.05, 0, 0, 0, -1);
    for (let u = 3; u < 56; u += 3.6) b.cyl('#c2392d', u, 3.62, -7.1, 0.012, 0.18, 0.02, 5);
    for (const u of [5.6, 10.4, 15.2, 35.2, 40, 44.8]) {
      const q2 = u < 20 ? 0 : 2;
      light(u, -7.1, 6.2, 0, 3.02, q2);
      lamp(u, -6.4, 19, 13, '#fff1dc', 2.7, q2);
    }
    for (const u of [20.4, 24.2, 28.2, 31.6]) light(u, -7.6, 4.6, 0, 3.02, 1);
    lamp(22.4, -7, 19, 13, '#fff1dc', 2.7, 1);
    lamp(29, -7.5, 19, 13, '#fff1dc', 2.7, 1);
    for (let u = 3; u < 54; u += 5.4) light(u, -2.4, 3.2, PI / 2);
    lamp(24, -2.6, 16);
    lamp(52.5, -7, 14, 11, '#ffd9a0');
    light(52.8, -7.4, 3);
    // ---- south wall: white boards, clerestory, glass beside the doors
    const D = [
        [22.4, 24.8],
        [46.2, 48.6],
      ],
      solidW = [
        [0, 14],
        [31, 45],
        [50.4, L],
      ],
      glassW = [
        [14, 22.4],
        [24.8, 31],
        [45, 46.2],
        [48.6, 50.4],
      ],
      fr = '#33373a';
    for (const [p, e] of solidW) {
      const m = (p + e) / 2,
        w = e - p;
      b.box('#e3e1db', m, 0, ZS, w, 3.0, 0.16, 0, 0, 0, -1);
      b.box('#55595c', m, 0.0, ZS - 0.09, w, 0.1, 0.02);
      gl.poly('#fff', [
        [p, 3, ZS],
        [e, 3, ZS],
        [e, CE, ZS],
        [p, CE, ZS],
      ]);
      wal(p, ZS, e, ZS, 0.2);
      for (let u = p; u < e; u += 1.75) b.box(fr, u, 3, ZS, 0.05, CE - 3, 0.09); // the plum shapes on the balcony side
      for (let u = p + 0.6; u < e - 4; u += 6.4)
        b.poly('#54455a', [
          [u, 0.12, ZS + 0.087],
          [u + 3.6, 0.12, ZS + 0.087],
          [u + 5, 2.99, ZS + 0.087],
          [u + 1.8, 2.99, ZS + 0.087],
        ]);
    }
    for (const [p, e] of glassW) {
      gl.poly('#fff', [
        [p, 0.1, ZS],
        [e, 0.1, ZS],
        [e, CE, ZS],
        [p, CE, ZS],
      ]);
      wal(p, ZS, e, ZS, 0.16);
      b.box(fr, (p + e) / 2, 0, ZS, e - p, 0.1, 0.1);
      b.box(fr, (p + e) / 2, 2.42, ZS, e - p, 0.06, 0.09, 0, 0, 0, -1);
      const n = Math.max(1, Math.round((e - p) / 1.4));
      for (let i = 0; i <= n; i++) b.box(fr, p + ((e - p) * i) / n, 0, ZS, 0.055, CE, 0.1);
      for (let i = 0; i < n; i++)
        b.box('#e8ecec', p + ((e - p) * (i + 0.5)) / n, 1.35, ZS + 0.004, (e - p) / n - 0.1, 0.07, 0.004, 0, 0, 0, -1);
    }
    D.forEach(([p, e], i) => {
      b.box(fr, (p + e) / 2, 2.42, ZS, e - p, 0.1, 0.12, 0, 0, 0, -1);
      gl.poly('#fff', [
        [p, 2.5, ZS],
        [e, 2.5, ZS],
        [e, CE, ZS],
        [p, CE, ZS],
      ]);
      for (const u of [p, e]) b.box(fr, u, 0, ZS, 0.08, 2.5, 0.14);
      gl.poly('#fff', [
        [p - 1.1, 0.05, ZS + 0.1],
        [p, 0.05, ZS + 0.1],
        [p, 2.4, ZS + 0.1],
        [p - 1.1, 2.4, ZS + 0.1],
      ]);
      b.box('#c5c8ca', p - 0.12, 0.9, ZS + 0.13, 0.03, 0.5, 0.03, 0, 0, 0, -1);
      s.quad(B.exit, (p + e) / 2, 2.72, ZS - 0.09, 0.42, 0.155, PI);
      s.quad(B.exit, (p + e) / 2, 2.72, ZS + 0.09, 0.42, 0.155);
      q.quad(i ? B.st4 : B.st3, e + 1.0, 1.75, ZS + 0.06, 1.3, 0.25);
      b.box('#8a8d90', (p + e) / 2, 0.021, ZS - 1, 2.2, 0.012, 1.5);
    });
    // ---- end walls
    const end = (x0, z0, x1, z1, c = '#e3e1db') => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0) - PI / 2, () => b.box(c, 0, 0, 0, l, CE, 0.2, 0, 0, 0, -1));
      wal(x0, z0, x1, z1, 0.25);
    };
    end(uW(ZS), ZS, NW[0], NW[1]);
    end(uE(ZS), ZS, NE[0], NE[1], '#e4e2dc');
    // ---- north: sill counter, ribbon window, blinds, bulkhead
    const nr = Math.atan(-glassK),
      nl = 56.6;
    at(NW[0], NW[1], nr, () => {
      b.box('#e9e7e1', nl / 2, 0.76, 0.28, nl, 0.04, 0.5, 0, 0, 0, -1);
      b.box('#c9c7c0', nl / 2, 0, 0.12, nl, 0.76, 0.16);
      b.box('#e9e7e1', nl / 2, 3.1, 0.06, nl, CE - 3.1, 0.12, 0, 0, 0, -1);
      b.box(fr, nl / 2, 0.8, 0.03, nl, 0.06, 0.08, 0, 0, 0, -1);
      b.box(fr, nl / 2, 2.35, 0.03, nl, 0.05, 0.08, 0, 0, 0, -1);
      for (let u = 1.2; u < nl; u += 2.83) b.box('#a8aaa6', u, 0.3, 0.206, 1.5, 0.22, 0.012);
      for (let i = 0; i < 40; i++) {
        const k = (i * 7919) % 11;
        if (k < 4 && ![15, 17, 19, 21, 23].includes(i)) {
          const h = [0.5, 0.9, 1.4, 0.35][k];
          b.box('#d6d6d0', (i + 0.5) * 1.415, 3.1 - h, 0.1, 1.36, h, 0.008, 0, 0, 0, -1);
          b.box('#8d9092', (i + 0.5) * 1.415, 3.08 - h, 0.1, 1.36, 0.025, 0.02, 0, 0, 0, -1);
        }
      }
      for (let u = 1; u < nl - 3; u += rr(0.7, 1.5)) {
        const k = rr(),
          y = 0.8;
        b.zone(u < 17 ? 1 : u < 33 ? 2 : u < 48 ? 3 : 4);
        if (k < 0.16) K.tower(u, 0.28, rr(-0.3, 0.3), y, 1.1, 5);
        else if (k < 0.3) K.pavilion(u, 0.28, rr(-0.3, 0.3), y, 1.1);
        else if (k < 0.42) K.site(u, 0.28, 0.4, rr(0.2), y);
        else if (k < 0.58)
          for (let i = 0; i < 4; i++) K.mass(u - 0.2 + i * 0.16, 0.26, i + Math.floor(u), y, pick([FOAM, WHITE, BALSA]), 1.2);
        else if (k < 0.72) K.stack(u, 0.28, 0.5, 0.36, 6, 0, y);
        else if (k < 0.8) {
          K.can(u, 0.2, '#3c79b5', y);
          K.can(u + 0.09, 0.24, '#c9402f', y);
          K.can(u + 0.03, 0.32, '#dadad6', y);
        } else if (k < 0.88) {
          K.bottle(u, 0.2, y);
          K.noodle(u + 0.14, 0.25, y);
        }
      }
      b.zone(0);
      wal(0, 0.28, nl, 0.28, 0.5, 0.8);
      wal(0, 0, nl, 0, 0.12);
    });
    b.zone(0);
    at(NW[0], NW[1], nr, () => {
      q.quad(B.st3, 9, 3.6, 0.13, 3.0, 0.58);
      q.quad(B.st4, 39, 3.6, 0.13, 3.0, 0.58);
      for (let i = 0; i < 26; i++) {
        const x = 19 + i * 0.52,
          y = 3.52 - Math.sin(((i % 9) / 9) * PI) * 0.2;
        g.box(['#ffd98a', '#ffb070', '#ffe9c0'][i % 3], x, y, 0.15, 0.035, 0.05, 0.03);
        if (i) b.bar('#2b2e31', x - 0.52, 3.55 - Math.sin((((i - 1) % 9) / 9) * PI) * 0.2, 0.14, x, y + 0.04, 0.14, 0.008);
      }
    });
    at((uE(ZS) + NE[0]) / 2 - 0.12, (ZS + NE[1]) / 2, -Math.atan2(NE[1] - ZS, NE[0] - uE(ZS)) + PI, () => {
      b.poly('#54455a', [
        [-0.6, 0.12, 0.012],
        [3.8, 0.12, 0.012],
        [6.0, 4.0, 0.012],
        [1.7, 4.0, 0.012],
      ]);
      b.box('#b4b1a8', -3.7, 1.0, 0.02, 4.7, 1.8, 0.03, 0, 0, 0, -1);
      K.pins(
        [
          ['render', 1.85, 1.15, 1, 1.4],
          ['photo', 3.3, 1.5, 1.2, 0.85],
          ['site', 4.75, 1.5, 1.3, 0.92],
          ['s2', 3.0, 0.75, 0.5, 0.35],
          ['s3', 3.7, 0.75, 0.5, 0.35],
          [{ b: 'fire' }, 5.5, 0.6, 0.24, 0.32],
        ].map((e) => [e[0], e[1] - 7.35, e[2] - 0.35, e[3], e[4]]),
        0.05,
        0,
        1.0,
      );
    });
    for (let i = 0; i < 150; i++) {
      const u = rr(2.5, 48),
        z = rr(-11.8, -3),
        l = rr(0.02, 0.12),
        w = rr(0.008, 0.035),
        t = rr(3),
        c = Math.cos(t),
        d = Math.sin(t),
        P = (e, f) => [u + e * c + f * d, 0.026, z - e * d + f * c];
      b.poly(i % 9 === 0 ? pick(['#e8c33a', '#3f7fb0', '#d8553a']) : pick([WHITE, BALSA, '#6f6d68', FOAM, '#c3bfb4']), [
        P(-l, w),
        P(l, w),
        P(l, -w),
        P(-l, -w),
      ]);
    }
    // ---- round columns
    for (const u of [8, 17.6, 27.2, 36.8, 46.8]) {
      b.cyl('#e3e1db', u, 0, -11.55, 0.3, CE, 0.3, 16, 0);
      b.cyl('#b4b3ad', u, 0, -11.55, 0.31, 0.12, 0.31, 16, 0);
      const [X, Z] = W(u, -11.55);
      ctx.disc(X, Z, 0.32, Y, Y + 4, true);
      shade(u, -11.55, 0.75, 0.75);
      (u === 27.2 ? q : a).quad(u === 27.2 ? B.fire : pick([A.s3, A.s2, A.s0]), u, 1.55, -11.55 + 0.305, 0.21, u === 27.2 ? 0.28 : 0.15);
    }
    b.zone(1); // ---- desks. e = east side (sits facing west), w = west side; row 0 is nearest to the corridor
    const CL = [
        [5.6, ['digital', 'site', 'neat', 'model'], ['print', 'model', 'digital', 'foam']],
        [10.4, ['model', 'gone', 'print', 'print3d'], ['site', 'neat', 'digital', 'model']],
        [15.2, ['print', 'model', 'foam', 'digital'], ['model', 'digital', 'site', 'print3d']],
        [35.2, ['site', 'digital', 'print', 'foam'], ['neat', 'digital', 'model', 'print']],
        [40, ['model', 'print3d', 'digital', 'site'], ['digital', 'print', 'gone', 'model']],
        [44.8, ['foam', 'neat', 'model', 'digital'], ['print', 'digital', 'site', 'model']],
      ],
      zR = [-4.9, -6.4, -7.9, -9.4],
      SEAT = {};
    const STAND = ['0w1', '2e2', '4w0', '5w2'],
      SIT = '0e2 1e1 1w2 2w0 3w1 3e2 4e2 5e1 0e0 5w0'.split(' '),
      OPT = {
        '1e1': { blanket: '#6d84ad' },
        '1w2': { s: B.v4 },
        '2e3': { s: B.v1 },
        '3w1': { s: B.v1 },
        '0e2': { s: B.v5 },
        '4w2': { bare: 1 },
        '2e2': { bare: 1 },
        '5e3': { s: B.v3 },
        '4e2': { s: B.v2 },
        '0e0': { s: B.v2 },
        '5w0': { blanket: '#7c6f9a' },
      };
    CL.forEach(([u, e, w], c) => {
      b.zone(c < 3 ? 1 : 3);
      for (const [side, list, sg] of [
        ['e', e, 1],
        ['w', w, -1],
      ])
        list.forEach((th, r) =>
          at(u + sg * 0.76, zR[r], (sg * PI) / 2, () => {
            const id = c + side + r;
            if (id === '2e1') {
              at(0, -0.375, 0, () => K.table(1.5, 0.75));
              keep('mine');
              const [X, Q] = W(0, 0.3);
              SEAT[id] = [X, Q, F.r + PI];
              deskEx[id] = { ...F };
              return;
            }
            const o = { sit: SIT.includes(id), stand: STAND.includes(id), k: r + c, ...OPT[id] };
            K.desk(th, o);
            const [X, Z] = W(0, STAND.includes(id) ? 0.24 : 0.3);
            SEAT[id] = [X, Z, F.r + PI];
            if (id === '4w2' || id === '2e2' || id === '2e3' || id === '3w1') deskEx[id] = { ...F };
            if (id === '3w1') {
              K.laptop(-0.6, -0.12, 0.6, B.v1);
            }
          }),
        ); // cables, dividers, sockets
      top(u, -7.15, 1.62, 6.05);
      b.box('#e4e2dc', u, 0.46, -7.15, 0.1, 0.06, 5.8);
      for (const z of [-5.6, -8.6]) {
        b.box('#c9ccce', u, 0.02, z, 0.09, TOP - 0.05, 0.09);
        K.strip(u + 0.05, z + 0.4, 1.4);
      }
      K.wire(
        [
          [u, -10.1],
          [u + 0.1, -10.7],
          [u - 0.6, -11.4],
          [u - 0.5, -12.6],
        ],
        pick(['#26282b', '#e07a2c']),
      );
      if (c % 3 !== 2) K.bin(u + (c % 2 ? 0.45 : -0.45), -10.55, c % 2 === 0);
      K.box(u + (c % 2 ? -0.35 : 0.35), -3.72, 0.55, 0.4, 0.4, 0.15, c % 2);
    });
    b.zone(1); // ---- west end: pinned drawings on grey felt, whiteboard notices
    at((uW(ZS) + NW[0]) / 2 + 0.11, (ZS + NW[1]) / 2, Math.atan2(ZS - NW[1], NW[0] - uW(ZS)), () => {
      b.box('#b4b1a8', 0, 0.85, 0, 11.6, 2.1, 0.03, 0, 0, 0, -1);
      const row = [];
      ['section', 'plan', 'axo', 'elev', 'site', 'photo'].forEach((n, i) => {
        row.push(
          [n, -4.75 + i * 1.12, 2.44, 1.0, 0.705],
          [
            ['plan', 's0', 'photo', 'section', 's3', 'axo'][i],
            -4.75 + i * 1.12,
            1.62,
            i === 1 || i === 4 ? 0.6 : 1.0,
            i === 1 || i === 4 ? 0.42 : 0.705,
          ],
        );
      });
      ['explode', 'render', 'concept', 'detail'].forEach((n, i) => row.push([n, 2.15 + i * 0.95, 2.05, 0.84, 1.18]));
      row.push([{ b: 'cut' }, 5.5, 1.2, 0.21, 0.28], ['s1', 2.3, 1.2, 0.3, 0.21], ['s4', 3.4, 1.2, 0.3, 0.21]);
      K.pins(row, 0.02, 0, 0);
    });
    // ---- south side: lockers, shelves, pantry
    at(2.0, ZS - 0.33, PI, () =>
      at(-4.8, 0, 0, () => {
        keep('lockers');
        K.lockers(12, 0.92, [2, 9]);
      }),
    );
    for (const u of [8.4, 10.3])
      at(u, ZS - 0.32, PI, () => {
        K.shelf(1.8);
        sol(0, 0, 1.84, 0.46, 2.1);
      });
    at(12.6, ZS - 0.09, PI, () => {
      b.box('#b4b1a8', 0, 0.9, 0, 2.3, 1.7, 0.03);
      K.pins(
        [
          ['explode', -0.65, 1.0, 0.86, 1.2],
          ['photo', 0.4, 1.2, 0.95, 0.67],
          ['s1', 0.15, 0.6, 0.4, 0.28],
          [{ b: 'book' }, 0.75, 0.55, 0.22, 0.29],
        ],
        0.02,
        0,
        0.9,
      );
      keep('switch');
    });
    b.zone(3);
    for (const u of [36.4, 38.3])
      at(u, ZS - 0.32, PI, () => {
        K.shelf(1.8);
        sol(0, 0, 1.84, 0.46, 2.1);
      });
    at(44.6, ZS - 0.33, PI, () => {
      K.lockers(12);
      sol(2.4, 0, 4.8, 0.5, 1.95);
    });
    at(33, ZS - 0.4, PI, () => {
      keep('pantry');
      q.quad(B.lost, 0.02, 1.72, -0.3 + 0.01, 0.21, 0.28);
      q.quad(B.fire, -0.52, 1.75, -0.29, 0.24, 0.32, 0, 0, 0.03);
      mark('noodle', 0, 0.85, PI);
    });
    b.zone(2); // ---- middle: whiteboard, glue table, the big shared table, the shared site model
    at(18.4, -5.4, PI / 2, () => {
      b.box('#fdfdfc', 0, 0.75, 0, 2.56, 1.3, 0.03, 0, 0, 0, -1);
      keep('board');
      K.pins(
        [
          ['concept', -0.8, 0.62, 0.8, 1.12],
          ['section', 0.3, 0.8, 1.0, 0.7],
          ['s1', 0.95, 0.32, 0.3, 0.21],
        ],
        -0.02,
        PI,
        0.78,
      );
      for (const i of [-1, 1]) {
        b.box('#b4b7b9', i * 1.3, 0.08, 0, 0.045, 2.0, 0.05);
        b.box('#b4b7b9', i * 1.3, 0.08, 0, 0.05, 0.04, 0.62);
        for (const j of [-1, 1]) b.cyl('#222', i * 1.3, 0, j * 0.28, 0.035, 0.08, 0.035, 6);
      }
      b.box('#b4b7b9', 0, 0.72, 0.05, 2.5, 0.02, 0.09, 0, 0, 0, -1);
      shade(0, 0, 2.6, 0.5);
      sol(0, 0, 2.66, 0.05, 2);
      mark('board', 0.2, 1.1, PI);
    });
    at(18.7, -9.3, PI / 2, () => {
      K.table(1.8, 0.8);
      q.quad(B.news, -0.25, TOP + 0.005, 0, 1.1, 0.76, 0.03, H);
      q.quad(B.news, 0.5, TOP + 0.004, 0.02, 0.8, 0.6, 1.5, H);
      for (let i = 0; i < 5; i++)
        K.can(-0.75 + i * 0.085, -0.28 + (i % 2) * 0.05, ['#3c79b5', '#c9402f', '#3c79b5', '#dadad6', '#3a3d42'][i]);
      K.glue(0.7, -0.25);
      K.glue(0.78, -0.2);
      K.super(0.62, -0.28);
      K.super(0.6, -0.2);
      b.cyl('#e8c43a', 0.75, TOP, 0.2, 0.05, 0.06, 0.05, 8);
      b.box('#e9772f', 0.35, TOP + 0.02, 0.22, 0.2, 0.04, 0.05, 0.5);
      K.pavilion(-0.45, -0.12, 0.3, TOP + 0.005, 1.1);
      top(0, 0, 1.8, 0.8);
      keep('glue');
      K.bin(-1.25, -0.1);
      K.bin(1.2, 0.05);
      mark('glue', 0, 0.85, PI);
    });
    at(20.6, -11.7, 0.15, () => {
      K.box(0, 0, 0.8, 0.5, 0.55, 0, 1);
      K.box(0.02, 0.0, 0.8, 0.5, 0.55, 0, 1);
      sol(0, 0, 0.85, 0.6, 0.6);
      for (let i = 0; i < 5; i++) K.roll(-0.75 + i * 0.03, 0.02, -0.05 + i * 0.08, 1.0, 1.4 + i * 0.05, '#efe8cb', 0.04);
      mark('offcut', 0, 0.8, PI);
    });
    at(23.4, -8.3, 0, () => {
      K.table(3.6, 1.6, TOP, '#d5d1c7');
      top(0, 0, 3.6, 1.6);
      keep('big');
      K.mat(0.95, 0.1, 1.24, 1.12, 0);
      K.stack(-1.35, -0.45, 0.6, 0.45, 9, 0.05);
      K.stack(-0.65, -0.5, 0.42, 0.3, 6, -0.1);
      K.glue(0.12, -0.6);
      K.super(0.2, -0.62);
      K.can(-0.1, -0.65);
      K.mug(-1.6, 0.5);
      K.pens(-0.25, -0.6);
      for (let i = 0; i < 4; i++) b.bar(WOOD, -1.7 + i * 0.03, TOP + 0.01, -0.05, -0.75 + i * 0.05, TOP + 0.01, -0.12 + i * 0.03, 0.01);
      K.stool(-1.2, 1.15);
      K.stool(-0.2, 1.2, '#a9c23a');
      K.stool(-1.0, -1.15);
      K.stool(1.2, -1.2);
      K.box(-1.1, 0, 0.6, 0.35, 0.4, 0.2);
      K.strip(0.6, -0.3, 0.4);
      const [X, Z] = W(0.95, 0.1);
      ctx.place('model', X, Y + TOP + 0.012, Z, F.r);
      const p = W(0.95, 1.35);
      ctx.place('build', p[0], Y, p[1], F.r + PI);
      mark('look', 0.95, 1.4, PI);
    });
    at(29.4, -7.7, 0, () => {
      K.table(2.4, 2.4, TOP, '#c7ad82');
      top(0, 0, 2.4, 2.4);
      K.site(-0.55, -0.5, 1.1, 0, TOP, '#c9c3b4');
      K.site(0.58, -0.52, 1.08, PI / 2, TOP, '#c9c3b4');
      K.site(-0.55, 0.6, 1.08, PI, TOP, '#e9562f');
      b.box('#a08a68', 0.58, TOP, 0.6, 1.1, 0.02, 1.1);
      K.scraps(0.6, 0.6, 0.4, 12, TOP + 0.02);
      K.knife(0.4, 0.8, 1, TOP + 0.025);
      K.glue(0.85, 0.35, TOP + 0.02);
      q.quad(B.trace, 0.55, TOP + 0.024, 0.55, 0.6, 0.38, 0.3, H);
      b.box('#d8352a', 0, TOP + 0.03, 0.02, 2.2, 0.004, 0.012);
      K.stool(1.65, 0.2);
      K.stool(-1.7, -0.4, '#a9c23a');
      mark('siteS', 0.1, 1.6, PI);
      mark('siteE', 1.65, -0.5, -PI / 2);
      mark('siteN', -0.4, -1.6, 0);
    });
    for (const [u, z, r2, f, k] of [
      [
        26.4,
        -4.0,
        0.06,
        [
          ['p0', -0.62, 0.68, 0.8, 1.13],
          ['l0', 0.4, 0.92, 1, 0.706],
          ['l5', 0.28, 0.32, 0.6, 0.42],
        ],
        [
          ['l2', -0.45, 0.9, 1.04, 0.73],
          ['p2', 0.62, 0.68, 0.8, 1.13],
          ['l6', -0.5, 0.3, 0.42, 0.3],
        ],
      ],
      [
        30.3,
        -3.9,
        -0.09,
        [
          ['l1', -0.45, 0.85, 1, 0.706],
          ['p4', 0.6, 0.68, 0.8, 1.13],
        ],
        [
          ['l4', -0.45, 0.85, 1, 0.706],
          ['p6', 0.6, 0.72, 0.7, 0.99],
        ],
      ],
    ])
      at(u, z, r2, () => roll(2.2, 1.4, f, k));
    at(27.6, -10.9, 0.04, () => {
      a.quad(A.section, 0, 0.032, 0, 1.5, 1.06, 0, H);
      q.quad(B.trace, -1.35, 0.03, 0.1, 1.25, 0.8, 0.05, H);
      q.quad(B.trace, 1.4, 0.031, -0.05, 1.3, 0.8, -0.04, H);
      K.roll(2.1, 0.02, -0.05, 0.85, PI / 2, '#efe8cb', 0.05);
      K.pens(-0.4, 0.62, 0);
      for (let i = 0; i < 5; i++)
        b.box(pick(['#d8352a', '#222', '#2b62a8', '#e8b325']), rr(-1.6, 1.6), 0.036, rr(-0.3, 0.6), 0.13, 0.012, 0.012, rr(3));
      K.boba(0.95, 0.65, 0.02);
      K.slippers(-1.0, 0.85, 0.4);
    });
    at(32.2, -6.7, -PI / 2, () => {
      b.surface('fabric');
      const c1 = '#64808e',
        c2 = '#6f8c99';
      b.rbox(c1, 0, 0.09, 0.02, 2.0, 0.2, 0.8, 0.05).rbox(c2, 0, 0.26, -0.31, 1.9, 0.52, 0.2, 0.085, 0, -0.12);
      for (const i of [-1, 1])
        b.rbox(c1, i * 0.98, 0.09, 0.02, 0.19, 0.5, 0.82, 0.075)
          .rbox(c2, i * 0.44, 0.27, 0.09, 0.87, 0.17, 0.64, 0.06)
          .rbox(c2, i * 0.44, 0.42, -0.2, 0.84, 0.4, 0.17, 0.07, 0, -0.2);
      b.surface('timber');
      for (const i of [-0.9, 0.9]) for (const j of [-0.3, 0.33]) b.cyl('#8a6238', i, 0, j, 0.018, 0.1, 0.026, 10);
      b.surface('fabric').b.pillow('#d9693f', ...(([x, z]) => [x, 0.45, z])(W(-0.62, 0.0)), 0.42, 0.15, 0.4, { ry: F.r + 0.3, rx: -0.9 });
      b.surface();
      keep('sofa');
      shade(0, 0, 2.1, 0.85);
    });
    at(25.9, -5.9, 0.3, () => {
      for (const y of [0.14, 0.5, 0.86]) b.box('#9fb7bd', 0, y, 0, 0.75, 0.03, 0.5, 0, 0, 0, -1);
      for (const i of [-1, 1]) for (const j of [-1, 1]) b.box('#6b7074', i * 0.35, 0.05, j * 0.22, 0.03, 0.9, 0.03);
      K.site(0, 0, 0.42, 0.1, 0.89);
      K.stack(0, 0, 0.6, 0.42, 9, 0, 0.53);
      K.stack(0.02, 0, 0.5, 0.4, 6, 0.1, 0.17, '#b78d5c');
      for (const y of [0.17, 0.53, 0.89]) top(0, 0, 0.8, 0.55, y);
      shade(0, 0, 0.75, 0.5);
    });
    {
      b.ball('#e0567c', 20.8, 3.92, -7.4, 0.16, 0.19, 0.16, 0, 9, 6);
      b.bar('#ddd', 20.8, 3.73, -7.4, 20.9, 2.7, -7.3, 0.006);
      b.ball('#f0c348', 21.25, 3.9, -7.1, 0.15, 0.18, 0.15, 0, 9, 6);
      b.bar('#ddd', 21.25, 3.72, -7.1, 21.2, 2.9, -7.2, 0.006);
    }
    for (const [u, z, r] of [
      [21.2, -6.7, 0.4],
      [22.6, -6.5, -0.3],
      [21.9, -10.0, PI + 0.3],
      [24.9, -10.1, PI - 0.5],
      [27.4, -7.2, -1.3],
      [28.7, -5.7, 0.2],
      [30.4, -5.9, -0.4],
      [31.0, -9.6, 2.6],
      [17.0, -9.6, -1.4],
    ]) {
      K.chair(u, z, r);
      if (rr() < 0.55) K.jacket(u, z, r, pick(['#4a5f86', '#9a4438', '#2b2e33', '#c9a24a', '#6d8f7a']));
    }
    for (const [u, z] of [
      [20.3, -8.6],
      [26.4, -8.8],
      [31.3, -7.9],
      [22.2, -4.9],
    ])
      K.bag(u, z, rr(6));
    K.box(26.3, -9.6, 0.5, 0.36, 0.4, 0.5);
    K.box(20.2, -4.4, 0.42, 0.3, 0.36, 0.3, 0);
    K.box(20.25, -10.0, 0.6, 0.42, 0.42, 1.2);
    K.wire(
      [
        [24.4, -7.4],
        [25.6, -6.7],
        [26.6, -7.2],
        [28.1, -7.0],
      ],
      '#e07a2c',
    );
    K.strip(25.7, -6.9, 0.3);
    K.wire([
      [21.6, -9.0],
      [20.9, -10.6],
      [21.4, -12.9],
    ]);
    // speaker on a stool, standing fan, dead plant
    at(21.4, -3.3, 0, () => {
      F.off = true;
      K.stool(0, 0);
      F.off = false;
      keep('speaker');
      b.surface('fabric').rbox('#2f6f7f', 0, 0.455, 0, 0.26, 0.15, 0.13, 0.03).surface();
      sol(0, 0, 0.36, 0.36, 0.455);
      ctx.studioLed = mg.add('#ff5a3c', 0.09, 0.58, 0.066, 0.02, 0.012, 0.006);
      ctx.studioSpk = [mv.add('#1b1d20', -0.06, 0.475, 0.066, 0.1, 0.1, 0.008), mv.add('#1b1d20', 0.05, 0.475, 0.066, 0.07, 0.07, 0.008)];
      mark('speaker', 0, 0.8, PI);
    });
    at(33.0, -11.3, 0.5, () => {
      const w1 = '#e9e8e4',
        m1 = '#c9cbcc';
      b.surface('plastic')
        .cyl(w1, 0, 0, 0, 0.2, 0.026, 0.18, 14)
        .cyl(w1, 0, 0.026, 0, 0.06, 0.05, 0.03, 12)
        .surface('metal')
        .cyl(m1, 0, 0.05, 0, 0.0125, 1.08, 0.0125, 10)
        .surface('plastic')
        .cyl(w1, 0, 1.13, -0.03, 0.06, 0.15, 0.05, 14, 1, PI / 2);
      const n = LOW ? 12 : 44;
      b.surface('metal');
      for (const [r2, z2] of [
        [0.215, 0.06],
        [0.215, 0.1],
        [0.15, 0.122],
        [0.075, 0.13],
        [0.15, 0.03],
        [0.05, 0.02],
      ])
        b.tube(
          m1,
          Array.from({ length: LOW ? 10 : 24 }, (_, i) => {
            const u = (i / (LOW ? 10 : 24)) * 2 * PI;
            return [Math.cos(u) * r2, 1.2 + Math.sin(u) * r2, z2];
          }),
          0.0032,
          { closed: true, steps: LOW ? 10 : 48 },
        );
      for (let i = 0; i < n; i++) {
        const u = (i / n) * 2 * PI,
          e = Math.cos(u),
          f2 = Math.sin(u);
        b.tube(
          m1,
          [
            [e * 0.04, 1.2 + f2 * 0.04, 0.133],
            [e * 0.15, 1.2 + f2 * 0.15, 0.122],
            [e * 0.215, 1.2 + f2 * 0.215, 0.085],
            [e * 0.15, 1.2 + f2 * 0.15, 0.03],
            [e * 0.05, 1.2 + f2 * 0.05, 0.02],
          ],
          0.0013,
          { steps: LOW ? 4 : 12, seg: 3 },
        );
      }
      b.surface();
      keep('fan');
      const [X, Z] = W(0, 0.075);
      ctx.studioFan = { on: 1, x: X, z: Z, r: F.r, a: 0 };
      const c2 = W(0, 0);
      ctx.disc(c2[0], c2[1], 0.15, Y, Y + 0.05);
      ctx.disc(c2[0], c2[1], 0.06, Y, Y + 1.0);
      mark('fan', 0, 0.7, PI);
    });
    at(26.2, -11.9, 0, () => {
      keep('plant');
      shade(0, 0, 0.45, 0.45);
      mark('plant', 0, 0.75, PI);
    });
    b.zone(4); // ---- east end: boards as a screen, then the sleeping corner
    for (const [z, f, k] of [
      [
        -4.5,
        [
          ['p1', -0.58, 0.67, 0.78, 1.1],
          ['l3', 0.4, 0.88, 0.98, 0.69],
          ['l7', 0.4, 0.3, 0.5, 0.35],
        ],
        [
          ['l1', -0.45, 0.8, 1, 0.706],
          ['p5', 0.6, 0.66, 0.7, 0.99],
        ],
      ],
      [
        -8.2,
        [
          ['l2', -0.45, 0.85, 1, 0.706],
          ['p3', 0.58, 0.67, 0.78, 1.1],
        ],
        [['l6', 0, 0.75, 1.3, 0.92]],
      ],
      [
        -11.6,
        [
          ['p7', -0.6, 0.67, 0.78, 1.1],
          ['l4', 0.4, 0.85, 1, 0.706],
        ],
        [['l5', -0.3, 0.75, 0.9, 0.635]],
      ],
    ])
      at(49.4, z, -PI / 2 + rr(-0.08, 0.08), () => roll(2.1, 1.35, f, k));
    at(54.4, -9.4, 0.05, () => {
      b.box('#8d9092', 0, 0.3, 0, 0.8, 0.03, 1.95, 0, 0, 0, -1);
      for (const j of [-0.85, 0, 0.85]) for (const i of [-1, 1]) b.bar('#8d9092', i * 0.36, 0, j - 0.1, i * 0.36, 0.3, j + 0.1, 0.025);
      b.box('#3e6f8f', 0, 0.33, 0, 0.76, 0.07, 1.9);
      b.ball('#eceae2', 0, 0.45, -0.74, 0.27, 0.07, 0.17);
      keep('bed');
      shade(0, 0, 0.8, 1.95);
      sol(0, 0, 0.84, 2, 0.4);
      b.ball('#c98a4a', 0.03, 0.44, 0.28, 0.38, 0.13, 0.68, 0.05, 14, 7, 0.55);
      b.ball('#d59a5c', -0.05, 0.5, 0.0, 0.3, 0.1, 0.26, 0.3, 10, 6, 0.6);
      b.box('#b57a3e', -0.36, 0.14, 0.5, 0.03, 0.28, 0.5, 0, 0, 0.12);
      K.slippers(-0.65, 0.5, 0.3);
      mark('bed', 0, 0, PI);
    });
    at(52.4, -11.3, 0.3, () => {
      b.ball('#2f6b62', 0, 0.09, 0, 0.36, 0.1, 0.95, 0, 14, 8, 0.45);
      b.ball('#e2873c', 0, 0.12, -0.5, 0.34, 0.09, 0.4, 0, 12, 6, 0.5);
      for (let i = 0; i < 4; i++) b.box('#255850', 0, 0.187, 0.05 + i * 0.22, 0.56, 0.006, 0.02);
      b.ball('#e9e3d2', 0, 0.12, -1.0, 0.25, 0.08, 0.16, 0, 10, 6, 0.6);
      shade(0, 0, 0.7, 1.8);
      K.bag(0.65, -0.6);
      K.bottle(-0.55, -0.5, 0);
    });
    at(51.7, -8.2, 0, () => {
      b.ball('#c95f38', 0, 0.2, 0.05, 0.46, 0.22, 0.46, 0, 14, 7, 0.8);
      b.ball('#c95f38', 0, 0.42, -0.14, 0.36, 0.34, 0.27, 0, 14, 8, 0.85);
      shade(0, 0, 0.85, 0.85);
      b.ball('#4f7f93', 1.0, 0.19, -0.5, 0.45, 0.21, 0.46, 0, 14, 7, 0.8);
      b.ball('#4f7f93', 1.06, 0.4, -0.66, 0.35, 0.32, 0.27, 0.3, 14, 8, 0.85);
      shade(1, -0.5, 0.85, 0.85);
      keep('bags');
      const p = W(0.1, 0.75);
      ctx.place('nap', p[0], Y, p[1], F.r);
    });
    at(53.4, ZS - 0.33, PI, () => {
      K.shelf(1.8);
      sol(0, 0, 1.84, 0.46, 2.1);
    });
    at(uE(-6.2) - 0.42, -6.2, -PI / 2 - 0.27, () => {
      K.shelf(1.8);
      sol(0, 0, 1.84, 0.5, 2.1);
    });
    at(uE(-4) - 0.42, -4.0, -PI / 2 - 0.27, () => {
      K.shelf(1.8);
      sol(0, 0, 1.84, 0.5, 2.1);
    });
    mark('floor', 20.8, -7.2, 0);
    at(4.4, ZS - 0.33, 0, () => mark('locker', 0, -0.85, 0));
    mark('blind', 30.6, -11.9, PI);
    at(NW[0], NW[1], Math.atan(-glassK), () => keep('sill'));
    mark('door1', 23.6, -2.2);
    mark('aisle1', 12.8, -3.0);
    mark('aisle2', 12.8, -10.75);
    mark('aisle3', 21.0, -10.4);
    spotAt.seat = SEAT;
  });
  await ctx.breath?.();
  // things on particular desks: your ruler, the render bar
  function deskAt(id, fn) {
    const o = { ...F };
    Object.assign(F, deskEx[id]);
    const v = fn();
    Object.assign(F, o);
    return v;
  }
  deskAt('2e3', () =>
    at(-0.18, -0.56, 0.12, () => {
      const y = TOP + 0.13 + 0.186 - 0.138 - 0.009,
        l = 0.482;
      const o = mg.add('#7ee07e', -0.2326, y, 0.0175, 0.01, 0.018, 0.003);
      ctx.studioBar = (p) =>
        at2(F, () => {
          const [x, z] = W(-0.2326 + (l * p) / 2, 0.0175);
          o.set({ x, z, w: Math.max(0.004, l * p) });
        });
      const f = { ...F };
      function at2(_, fn) {
        const o2 = { ...F };
        Object.assign(F, f);
        fn();
        Object.assign(F, o2);
      }
      mark('render', 0.18, 1.35, PI);
    }),
  );

  await ctx.breath?.();
  // ================================================================ review space
  const CR = Math.atan2(2.4, 17);
  world(-89.2, -32.2, CR, () => {
    const court = PLAN.B2.courts,
      sc = 0.35,
      p = [
        [-90.75, -31.9],
        [-76.8, -34.0],
        [-72.0, -38.0],
        [-71.3, -37.9],
        [-71.3, -13.6],
        [-71.3, -12.6],
        [-91.5, -12.6],
      ];
    fl.list.push(p);
    ctx.floor(p, Y + 0.02, { ceil: Y + 3.7, name: 'Review space' });
    b.zone(0);
    b.flat('#dedcd6', p, 3.75, false);
    const wx = (x, z) => {
        const dx = x + 89.2,
          dz = z + 32.2;
        return [dx * F.c - dz * F.s, dx * F.s + dz * F.c];
      },
      n0 = wx(-90.8, -31.9),
      n1 = wx(-76.8, -34.0),
      n2 = wx(-72.1, -37.9);
    const wall = ([x0, z0], [x1, z1], c = '#e0deD8', h = 3.75) => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0) - PI / 2, () => b.box(c, 0, 0, 0, l, h, 0.2, 0, 0, 0, -1));
      wal(x0, z0, x1, z1, 0.25);
    };
    wall(n0, n1);
    wall(n1, n2, '#54455a');
    q.quad(B.rev, 10.4, 3.25, 0.13, 1.7, 0.33);
    b.zone(5); // the wall everybody stands in front of
    b.box('#b4b1a8', 3.6, 0.75, 0.17, 9.4, 2.3, 0.04, 0, 0, 0, -1);
    const row = [];
    ['section', 'plan', 'elev', 'site'].forEach((n, i) => row.push([n, -0.42 + i * 1.18, 2.5, 1.14, 0.8]));
    ['axo', 'photo', 'plan', 'elev'].forEach((n, i) => row.push([n, -0.42 + i * 1.18, 1.64, 1.14, 0.8]));
    ['explode', 'render', 'concept', 'detail'].forEach((n, i) => row.push([n, 4.36 + i * 1.08, 2.15, 1.04, 1.46]));
    row.splice(8, 1);
    row.splice(5, 2);
    K.pins(row, 0.2, 0, 0);
    keep('crit');
    b.box('#e6e4de', 10.4, 0.95, 0.19, 3.1, 0.05, 0.03);
    b.box('#eceae4', 10.4, 1.0, 0.18, 3.0, 1.75, 0.012, 0, 0, 0, -1);
    b.box('#d9d8d4', 10.4, 2.75, 0.2, 3.2, 0.14, 0.14, 0, 0, 0, -1);
    b.surface('plastic')
      .rbox('#e9e9e6', 9.6, 3.2, 3.8, 0.36, 0.13, 0.32, 0.03)
      .cyl('#22262a', 9.6, 3.24, 3.62, 0.032, 0.05, 0.03, 14, 1, PI / 2)
      .surface();
    b.bar('#999', 9.6, 3.3, 3.8, 9.6, 3.75, 3.8, 0.03);
    g.box('#cfe3ff', 9.6, 3.24, 3.64, 0.05, 0.05, 0.02);
    for (let i = 0; i < 5; i++) K.chair(2.0 + i * 0.85, 5.3, PI + rr(-0.15, 0.15) + PI);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6; i++)
        if (rr() < 0.85) K.stool(1.2 + i * 0.95 + rr(-0.15, 0.15), 6.8 + j * 0.9 + rr(-0.1, 0.1), pick(['#d8d5cc', '#a9c23a', '#d8d5cc']));
    b.surface('timber')
      .cyl('#cfae7c', 6.9, 0.44, 5.25, 0.27, 0.03, 0.27, 20)
      .surface('metal')
      .cyl('#3a3e42', 6.9, 0, 5.25, 0.19, 0.012, 0.17, 18)
      .bar('#3a3e42', 6.9, 0.01, 5.25, 6.9, 0.44, 5.25, 0.04)
      .surface();
    top(6.9, 5.25, 0.4, 0.4, 0.47);
    K.kopi(6.8, 5.2, 0.47);
    K.kopi(7.0, 5.32, 0.47);
    K.paper(A.s1, 6.95, 5.1, 0.2, 0.14, 0.5, 0.475);
    const mod = (x, z, h, f, w = 0.5) => {
      K.plinth(x, z, h, w);
      sol(x, z, w, w, h);
      at(x, z, rr(-0.1, 0.1), () => f(h));
    };
    mod(0.4, 2.2, 0.95, (h) => K.tower(0, 0, 0, h, 1.7, 6));
    mod(1.7, 2.9, 0.75, (h) => K.site(0, 0, 0.56, 0, h, '#fbfaf5'), 0.62);
    mod(7.4, 2.4, 1.0, (h) => K.pavilion(0, 0, 0.2, h, 1.5), 0.55);
    mod(
      8.5,
      3.2,
      0.7,
      (h) => {
        K.mass(-0.12, 0, 3, h, WHITE, 2);
        K.mass(0.16, 0.05, 4, h, WHITE, 1.6);
      },
      0.6,
    );
    {
      const c = W(4.3, 2.3);
      ctx.place('crit', c[0], Y, c[1], F.r);
    }
    mark('rehearse', 4.6, 1.6, 0);
    mark('jury', 3.7, 4.55, PI);
    mark('proj', 10.2, 2.4, PI);
    mark('look1', 1.7, 3.8, PI);
    // second bay: boards on wheels, last year's models
    [
      [0.6, 10.3, 0.05],
      [4.3, 10.8, -0.06],
      [8.0, 10.3, 0.04],
    ].forEach(([x, z, r2], i) =>
      at(x, z, r2, () =>
        roll(
          2.2,
          1.4,
          [
            [['l1', 'l3', 'l7'][i], -0.5, 0.95, 1, 0.706],
            [['l5', 'l6', 'l4'][i], -0.5, 0.36, 0.42, 0.3],
            [['p4', 'p6', 'p1'][i], 0.55, 0.7, 0.85, 1.2],
          ],
          [
            [['l0', 'l2', 'l5'][i], -0.45, 0.95, 1, 0.706],
            [['p3', 'p0', 'p7'][i], 0.6, 0.7, 0.85, 1.2],
            ['l7', -0.5, 0.36, 0.42, 0.3],
          ],
        ),
      ),
    );
    for (const [x, z, k] of [
      [0.2, 13.4, 0],
      [2.1, 14.3, 1],
      [4.2, 13.5, 2],
      [6.3, 14.2, 3],
    ])
      mod(
        x,
        z,
        0.85 - k * 0.08,
        (h) =>
          [
            () => K.site(0, 0, 0.6, 0.1, h),
            () => K.tower(0, 0, 0, h, 1.9, 7),
            () => K.pavilion(0, 0, 0, h, 1.7),
            () => K.site(0, 0, 0.6, 0.4, h, '#e9562f'),
          ][k](),
        0.64,
      );
    for (const [x, z] of [
      [11.9, 7.6],
      [-1.2, 7.8],
      [-2.6, 16.5],
      [11.7, 16.4],
    ]) {
      b.cyl('#e3e1db', x, 0, z, 0.36, 3.75, 0.36, 16, 0);
      const [X, Z] = W(x, z);
      ctx.disc(X, Z, 0.38, Y, Y + 3.7, true);
      shade(x, z, 0.9, 0.9);
    }
    const lt = (x, z, l, r = 0) => at(x, z, r, () => g.box('#fff3dd', 0, 3.735, 0, 0.12, 0.012, l, 0, 0, 0, 2));
    for (const z of [2.4, 6, 9.6, 13.2, 16.8]) lt(4.6, z, 9, PI / 2);
    lt(13.6, 9, 14);
    lamp(4.6, 3.4, 17, 13, '#fff1dc', 2);
    lamp(9.6, 4, 12, 12, '#fff1dc', 2);
    lamp(4, 11.5, 15, 13, '#fff1dc', 2);
    lamp(13, 12, 12, 12, '#fff1dc', 2);
    b.box('#9ea1a3', 4.2, 3.55, 1.5, 9, 0.05, 0.05, 0, 0, 0, -1);
    for (let i = 0; i < 6; i++) {
      b.cyl('#26282b', 0.4 + i * 1.5, 3.36, 1.5, 0.05, 0.16, 0.05, 8, 0, -0.5);
    }
    keep('critbench');
    b.surface('timber').rbox('#c3a06f', -1.4, 0.42, 12.6, 0.46, 0.05, 3.2, 0.014).surface();
    for (const z of [11.3, 13.9]) b.box('#8d9092', -1.4, 0, z, 0.36, 0.42, 0.08);
    sol(-1.4, 12.6, 0.46, 3.2, 0.47);
    shade(-1.4, 12.6, 0.5, 3.2);
  });

  await ctx.breath?.();
  // ================================================================ balcony corridor, bridge landing, east side
  const lifts = ctx.lifts.flatMap((l) => l.stops.filter((q2) => Math.abs(q2.y - Y) < 1.5)),
    free = (x, z, r) => lifts.every((l) => Math.hypot(l.x - x, l.z - z) > r),
    leafs = [];
  world(0, 0, 0, () => {
    const N = (x) => {
        const p = [SA[0] + ZS * Math.sin(SR), SA[1] + ZS * Math.cos(SR)];
        return p[1] - (x - p[0]) * Math.tan(SR);
      },
      xe = -13.4,
      cor = [
        [-72.0, N(-72)],
        [xe, N(xe)],
        [xe, 3.4],
        [-91.3, 3.4],
        [-91.3, -12.6],
        [-69.6, -12.7],
        [-29, -11.5],
        [-26.7, -15],
        [-24.7, -43.1],
        [-71.2, -35.8],
        [-71.3, -37],
      ];
    fl.list.push(cor);
    ctx.floor(cor, Y + 0.02, { ceil: Y + 3.6, name: 'Balcony' });
    b.zone(0);
    b.flat('#d3d2cd', cor, 3.7, false);
    pebble.push([
      [-71.4, -35.6],
      [-71.4, -37.0],
      [-23.1, -44.6],
      [-23.1, -42],
      [-25.0, -14.4],
      [-28.2, -9.6],
      [-69.6, -10.9],
      [-69.6, -12.8],
      [-29, -11.6],
      [-26.7, -15.1],
      [-24.7, -43.2],
    ]);
    const benches = (fr.benches = []),
      plant = (x, z, w, d, r = 0, h = 0.5) =>
        at(x, z, r, () => {
          b.box('#e9e7e1', 0, 0, 0, w, h, d);
          b.box('#4a3a2b', 0, h, 0, w - 0.1, 0.01, d - 0.1);
          sol(0, 0, w, d, h + 0.3);
          shade(0, 0, w, d);
          for (let i = 0; i < w / 0.5; i++) {
            const [X, Z] = W(-w / 2 + 0.3 + i * 0.5, rr(-0.08, 0.08));
            leafs.push({ p: new T.Vector3(X, h + rr(0.12, 0.3), Z), r: rr(0.22, 0.34), f: 0.8 });
          }
        });
    const bench = (x, z, l, r = 0) =>
      at(x, z, r, () => {
        b.surface('timber');
        for (let i = 0; i < 5; i++) b.rbox('#b98a58', 0, 0.41, -0.2 + i * 0.1, l, 0.036, 0.085, 0.009);
        b.surface('metal');
        for (const i of [-1, 1]) {
          b.rbox('#4a4d50', i * (l / 2 - 0.2), 0, -0.17, 0.05, 0.41, 0.05, 0.01)
            .rbox('#4a4d50', i * (l / 2 - 0.2), 0, 0.17, 0.05, 0.41, 0.05, 0.01)
            .rbox('#4a4d50', i * (l / 2 - 0.2), 0.36, 0, 0.05, 0.05, 0.42, 0.01);
        }
        b.surface();
        benches.push([...W(0, 0), F.r, l]);
        sol(0, 0, l, 0.48, 0.446);
        shade(0, 0, l, 0.5);
      });
    // rooms on the south side: closed doors, frosted glass, light behind it
    const ZF = -7.1,
      seg = [];
    let x = -69.2;
    while (x < -29) {
      const w = 4.4;
      if (free(x + w / 2, ZF - 1, 3.6)) seg.push([x, x + w]);
      x += w;
    }
    seg.forEach(([p, e], i) => {
      const m = (p + e) / 2;
      b.box(i % 3 === 1 ? '#54455a' : '#e0deD8', m, 0, (ZF + 3.4) / 2, e - p, 3.7, 3.4 - ZF);
      ctx.box(p, e, ZF, 3.4, Y, Y + 3.7, true);
      b.box('#33373a', p + 0.85, 0, ZF - 0.01, 1.1, 2.3, 0.05);
      b.box('#a9835a', p + 0.85, 0.02, ZF - 0.03, 0.96, 2.2, 0.05);
      b.box('#d0d3d5', p + 1.22, 1.0, ZF - 0.08, 0.03, 0.22, 0.04);
      if (i % 3 !== 1) {
        b.box('#33373a', p + 2.9, 0.8, ZF - 0.01, 2.5, 1.6, 0.05);
        mg.add(i % 2 ? '#7f8f90' : '#a39a86', p + 2.9, 0.86, ZF - 0.03, 2.38, 1.48, 0.012);
        for (let k = 0; k < 3; k++) b.box('#33373a', p + 2.1 + k * 0.8, 0.86, ZF - 0.04, 0.045, 1.48, 0.03, 0, 0, 0, -1);
        b.box('#d9dedd', p + 2.9, 1.25, ZF - 0.042, 2.38, 0.34, 0.006, 0, 0, 0, -1);
        if (i % 4 === 0)
          for (let k = 0; k < 16; k++) b.box('#c9c7bf', p + 2.9, 1.62 + k * 0.045, ZF - 0.042, 2.34, 0.03, 0.006, 0, 0.5, 0, -1);
      } else
        at(p + 2.9, ZF - 0.02, PI, () => {
          b.box('#b4b1a8', 0, 0.9, 0, 2.4, 1.5, 0.03);
          K.pins(
            [
              ['photo', -0.6, 0.95, 1, 0.7],
              ['render', 0.65, 0.75, 0.8, 1.12],
              [{ b: 'fire' }, -0.85, 0.32, 0.2, 0.27],
              [{ b: 'book' }, -0.45, 0.32, 0.2, 0.27],
            ],
            0.02,
            0,
            0.9,
          );
        });
      at(p + 1.75, ZF - 0.03, PI, () => q.quad(i % 2 ? B.m1 : B.m2, 0, 1.6, 0, 0.5, 0.088));
      if (i % 2 === 0 && free(m, -8, 3)) {
        bench(m + 0.6, -7.55, 1.9);
      }
    });
    if (seg.length) {
      const e = seg[0][0],
        f = seg[seg.length - 1][1];
    }
    b.box('#e0deD8', -91.2, 0, -4.6, 0.2, 3.7, 16);
    ctx.box(-91.5, -91.0, -12.6, 3.4, Y, Y + 3.7, true);
    for (const [px, pz, w, r] of [
      [-60, -12.05, 3.2, 0.03],
      [-50, -11.75, 3.2, 0.03],
      [-40, -11.45, 3.2, 0.03],
    ])
      plant(px, pz, w, 0.5, -r);
    b.zone(5); // bridge landing: last year's best models under covers, benches, plants
    [
      [-86.5, -9.4],
      [-83.6, -9.4],
    ].forEach(([px, pz], i) =>
      at(px, pz, 0, () => {
        b.surface('plaster').box('#e9e7e1', 0, 0.03, 0, 1.3, 0.77, 0.8).box('#8f8d87', 0, 0, 0, 1.24, 0.03, 0.74).surface();
        K.site(-0.28, 0, 0.56, 0, 0.8);
        keep('case' + i);
        sol(0, 0, 1.3, 0.8, 0.8);
        shade(0, 0, 1.3, 0.8);
      }),
    );
    plant(-90.4, -7.4, 2.2, 0.6, PI / 2);
    plant(-82.4, 2.6, 3, 0.6);
    plant(-77, 2.6, 3, 0.6);
    for (const [px, pz, r2, f, k] of [
      [
        -81.6,
        -5.4,
        0.25,
        [
          ['p1', -0.55, 0.67, 0.8, 1.13],
          ['l3', 0.5, 0.85, 1, 0.706],
        ],
        [
          ['l6', -0.45, 0.85, 1, 0.706],
          ['p2', 0.6, 0.67, 0.8, 1.13],
        ],
      ],
      [
        -77.4,
        -6.0,
        -0.3,
        [
          ['p3', -0.55, 0.67, 0.8, 1.13],
          ['l4', 0.5, 0.85, 1, 0.706],
        ],
        [
          ['l2', -0.45, 0.85, 1, 0.706],
          ['p6', 0.6, 0.67, 0.8, 1.13],
        ],
      ],
    ])
      if (free(px, pz, 3)) at(px, pz, r2, () => roll(2.2, 1.4, f, k));
    landing({ b, K, F, W, at, keep, shade, sol, top, ctx, Y, P, fr, free, LOW, g });
    plant(-71, -2, 3, 0.6, PI / 2);
    bench(-71.4, -5.2, 2, PI / 2);
    // east side: long tables with a view of the Campus Centre roof
    for (const pz of [-33, -26.4, -8])
      if (free(-18.4, pz, 3))
        at(-18.4, pz, 0.06, () => {
          K.table(1.1, 3.2, TOP, '#c9a878');
          top(0, 0, 1.1, 3.2);
          for (const i of [-1, 1]) for (let j = 0; j < 3; j++) K.chair(i * 0.85, -1.05 + j * 1.05, (i * PI) / 2 + rr(-0.4, 0.4));
          K.laptop(0.2, -0.9, PI / 2, B.v2);
          K.boba(-0.3, 0.3);
          K.stack(0.1, 0.9, 0.42, 0.3, 4, 0.4);
          K.paper(A.s1, -0.2, -0.4, 0.42, 0.297, 0.5);
        });
    for (const pz of [-37.6, -29.7, -20.5, -12]) plant(-14.4, pz, 2.6, 0.6, PI / 2 + 0.06);
    if (free(-16, -18, 3)) {
      bench(-15.6, -17.2, 2.4, PI / 2);
      bench(-15.8, -23.4, 2.4, PI / 2);
    }
    east({ b, K, F, W, at, keep, shade, sol, top, ctx, Y, P, fr, free, LOW, g, plant, bench, roll });
    for (const [cx, cz] of [
      [-22.2, -36.2],
      [-21.8, -27.6],
      [-21.2, -19],
      [-20.6, -10.4],
      [-60.5, -9.2],
      [-48, -9.0],
      [-35.6, -8.8],
    ])
      if (free(cx, cz, 1.8)) {
        b.cyl('#e3e1db', cx, 0, cz, 0.36, 3.7, 0.36, 16, 0);
        ctx.disc(cx, cz, 0.38, Y, Y + 3.7, true);
        shade(cx, cz, 0.9, 0.9);
      }
    const lt = (cx, cz, l, r = 0) => at(cx, cz, r, () => g.box('#fff3dd', 0, 3.685, 0, 0.12, 0.012, l, 0, 0, 0, 2));
    for (let u = -66; u < -26; u += 6.5) {
      lt(u, -9.2, 4, PI / 2);
      lt(u, N(u) + 1.05, 3.4, PI / 2 + SR);
    }
    for (const pz of [-36, -28, -20, -12, -4]) {
      lt(-20, pz, 4.5);
      lamp(-19, pz, 10, 12, '#fff1dc', 1.9);
    }
    for (const u of [-62, -50, -38]) {
      lamp(u, -9, 9, 11, '#fff1dc', 1.9);
      lamp(u, N(u) + 1.1, 7, 9, '#fff1dc', 1.9);
    }
    for (const u of [-86, -78]) {
      lt(u, -4.5, 6);
      lamp(u, -4.5, 10, 12, '#fff1dc', 1.9);
    }
    mark('court', -47.6, -40.55, 0);
    mark('water', -50, -10.8, PI);
    mark('bench', -60, -8.4, PI);
    mark('view', -15.4, -25.0, PI / 2);
    mark('phone', -30.5, -43.05, 0);
    mark('case', -85, -8.3, PI);
    mark('walk0', -86, -0.6);
    mark('walk1', -74, -10.4);
    mark('walk2', -28, -10.3);
  });
  await ctx.breath?.();

  // ================================================================ meshes
  const N0 = (x) => -38.49 - (x + 68.73) * Math.tan(SR);
  const RC = [-92, -62, 84, 66],
    ft = floorTex(RC, { shade: shadeL, pebble, pools });
  for (const p of fl.list) fl.flat('#ffffff', p, 0.02, true, (x, z) => [(x - RC[0]) / RC[2], 1 - (z - RC[1]) / RC[3]]);
  await ctx.breath?.();
  const aT = atlasA(),
    bT = atlasB();
  await ctx.breath?.();
  const cT = atlasC(!LOW),
    grp = new T.Group(),
    add = (geo, m, sh = false) => {
      const x = new T.Mesh(geo, m);
      x.castShadow = sh;
      x.receiveShadow = true;
      grp.add(x);
      return x;
    },
    pm = (t, o) => own(new T.MeshStandardMaterial({ map: t, roughness: 0.9, color: '#dedcd8', ...o }));
  await ctx.breath?.();
  const zones = b.meshes(mat),
    near = LOW ? [99, 20, 22, 20, 18, 26] : [99, 45, 45, 45, 45, 45],
    N1 = (x) => N0(x);
  for (const m of zones) {
    m.geometry.computeBoundingBox();
    grp.add(m);
  }
  let slow = 0;
  ctx.updates.push((dt, t, c) => {
    if ((slow -= dt) > 0) return;
    slow = 0.15;
    zones.forEach((m, i) => {
      if (!i) return;
      const q = m.geometry.boundingBox,
        dx = Math.max(q.min.x - c.x, 0, c.x - q.max.x),
        dz = Math.max(q.min.z - c.z, 0, c.z - q.max.z),
        inn = c.z < N1(c.x) && c.x > -69.5;
      m.visible = Math.hypot(dx, dz) < (i === 5 ? (inn ? (LOW ? 0 : 6) : near[5]) : inn ? near[i] : c.x < -71 ? 0 : LOW ? 13 : 24);
    });
    lots.cull(c);
  });
  add(fl.geo(), own(painted({ map: ft, roughness: 0.5 }, 0.5)));
  add(a.geo(), pm(aT));
  add(q.geo(), pm(bT));
  await ctx.breath?.();
  const pc = pm(cT),
    pcv = pm(cT, { vertexColors: true, color: '#fff', roughness: 0.75 });
  add(c.geo(), pc);
  add(s.geo(), new T.MeshBasicMaterial({ map: bT }));
  add(
    gl.geo(),
    new T.MeshStandardMaterial({
      color: '#a9c4c6',
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  ).renderOrder = 2;
  grp.add(mv.mesh(), mg.mesh());
  grp.position.y = Y;
  ctx.room(grp, -50, Y, -29, 78, 4);
  const lots = new Lots(ctx, grp, mat);
  const env = { ctx, T, Y, at: spotAt, fr, lit, K, b, lots, grp, mat, own, pcv, pc, bT, cT, boards, mg, leafs, CE, LOW, SEAT: spotAt.seat };
  {
    const { leafM, crown } = foliage();
    const lf = add(crown(leafs, 26, 0.13, '#8fb35e'), leafM);
    ctx.updates.push(() => {
      lf.visible = zones[5].visible;
    });
  }
  await ctx.breath?.();
  (ctx.onNight ??= []).push((n) => {
    mg.mat.color.setScalar(1.55 - n * 0.1);
    fill.value = 0.03 + n * 0.24;
  });
  await ctx.breath?.();
  await hands(env);
  spots(env);
  people({ ...env, doodle: () => {} });
}
const deskEx = {};
