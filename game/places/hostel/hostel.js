// The hostels from outside: student slabs 55, 57, 59 and staff towers 51, 53.
import { painted, canvas } from '../../engine/kit.js';
import { Fast, Panes, TILE, glassMat, frame } from './hostel_kit.js';
import { tame, joy, vacant } from '../sports/sports_kit.js';
import * as FURN from '../landscape/landscape_furn.js';
import { Build } from '../../engine/kit.js';
export const part = { kind: 'place', order: 40, title: 'the hostels', weight: 2, first: true, detail: 0.6 };
export default function (ctx, { T, PLAN }) {
  const kids = ctx.scene.children.length,
    { spot, person } = tame(ctx),
    boxes = [];
  let sd = 4177;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + rnd() * (b - a),
    pick = (a) => a[Math.floor(rnd() * a.length)];
  const H = 3.1,
    W = '#dedcd6',
    W2 = '#c9c9c5',
    D1 = '#4b4d53',
    D2 = '#5a5352',
    DK = '#2a2c30',
    OR = '#a65419',
    YE = '#cf9d1c',
    GR = '#8d9092',
    CLOTH = ['#d8604c', '#e9e5da', '#3f6d94', '#e3b33f', '#5e8f78', '#2f3440', '#c9a2b4'];
  const { inside } = PLAN,
    lit = (p = 0.5) => (rnd() < p ? R(21.5, 28.5) : 0),
    WIN = [0, 0, 0, 1, 2, 3];
  const mat = painted({ roughness: 0.86 }, 0.8),
    glass = glassMat(ctx),
    chunk = { near: [new Fast(), new Panes()], far: [new Fast(), new Panes()] },
    nums = { p: [], uv: [], n: [] };
  // ---------------------------------------------------------------- facade pieces. F = wall frame, s0..s1 along it, floors f0..f1
  function railing(B, F, s0, s1, y, d) {
    F.box(B, DK, s0, s1, y + 1, y + 1.06, d - 0.05, d, 'ftb');
    F.face(B, '#6e7276', s0, s1, y + 0.1, y + 0.92, d - 0.02, 0.9);
  }
  function laundry(B, F, s, y) {
    const len = R(1, 1.7);
    F.box(B, '#c8c3b4', s, s + 0.04, y, y + 0.04, -0.2, len, 'ftbs');
    let d = 0.15;
    while (d < len - 0.3) {
      const w = R(0.26, 0.42),
        h = R(0.4, 0.75),
        c = pick(CLOTH);
      for (const q of [-1, 1]) F.side(B, c, s + 0.02 + q * 0.012, y - h, y + 0.02, d, d + w, q);
      d += w + 0.08;
    }
  }
  function student(B, G, F, s0, s1, N, hole) {
    // bands of white, dark recesses, tall orange cuts through two floors
    const n = Math.max(1, Math.round((s1 - s0) / 1.6)),
      m = (s1 - s0) / n,
      used = Array.from({ length: n }, () => Array(N + 1).fill(0)),
      free = (i, w, f) => {
        for (let a = i - 1; a <= i + w; a++) for (let b = f - 1; b <= f + 2; b++) if (used[a]?.[b]) return false;
        return (
          i >= 0 &&
          i + w <= n &&
          f >= 1 &&
          f + 2 <= N &&
          !(hole && s0 + (i + w) * m > hole[0] - 1 && s0 + i * m < hole[1] + 1 && f <= 7 && f + 1 >= 5)
        );
      };
    const voids = [];
    const put = (w, tries) => {
      for (let t = 0; t < tries; t++) {
        const i = Math.floor(rnd() * (n - w + 1)),
          f = 1 + Math.floor(rnd() * (N - 2));
        if (free(i, w, f)) {
          voids.push({ i, w, f, flip: rnd() < 0.5 });
          for (let a = i; a < i + w; a++) used[a][f] = used[a][f + 1] = 1;
          return;
        }
      }
    };
    if (n > 12) {
      put(4, 20);
      put(3, 20);
    }
    for (let k = 0; k < (n * N) / 30; k++) put(1, 14);
    for (const v of voids) {
      const a = s0 + v.i * m,
        b = a + v.w * m,
        y0 = v.f * H,
        y1 = y0 + H * 2 - 0.42,
        dp = -1.7;
      F.face(B, '#6d5648', a, b, y0, y1, dp);
      F.side(B, OR, a, y0 - 0.1, y1, dp, v.flip ? 0.06 : -0.02, 1);
      F.side(B, OR, b, y0 - 0.1, y1, dp, v.flip ? -0.02 : 0.06, -1);
      F.lid(B, OR, a, b, y1, dp, 0, -1);
      F.lid(B, '#9b9a95', a, b, y0, dp, 0, 1);
      F.box(B, OR, v.flip ? a - 0.02 : b - 0.16, v.flip ? a + 0.16 : b + 0.02, y0 - 0.1, y1 + 0.12, -0.3, 0.08, 'fs');
      F.box(B, OR, a, b, y1, y1 + 0.12, -0.3, 0.07, 'fb');
      F.box(B, W, a, b, y0 - 0.42, y0, -0.4, 0, 'fb');
      railing(B, F, a, b, y0, -0.06);
      F.box(B, '#8f8d88', a, b, y0 + H - 0.2, y0 + H, dp, -0.5, 'ftb');
      railing(B, F, a, b, y0 + H, -0.55);
      F.pane(G, 2, a + 0.3, Math.min(b - 0.2, a + 1.3), y0 + 0.05, y0 + 2.1, dp + 0.03, lit(0.7));
      F.pane(G, 0, a + 0.3, Math.min(b - 0.2, a + 1.3), y0 + H + 0.05, y0 + H + 2.1, dp + 0.03, lit(0.7));
      if (v.w > 2)
        for (let k = 0; k < v.w; k++) {
          const p = a + k * m + 0.05,
            q = p + m - 0.1;
          if (k === 1) F.box(B, OR, p - 0.1, p + 0.06, y0, y1, -0.35, -0.1, 'fs');
          for (const [t, o] of [
            [y1, 0.75],
            [y0 + H + 1.05, 0.55],
          ]) {
            const A = F.at(p, t, 0.02),
              Z = F.at(q, t, 0.02),
              Y = F.at(q, t - 0.95, o),
              X = F.at(p, t - 0.95, o);
            B.quad(D1, A, Z, Y, X, [F.N[0], 0.6, F.N[2]]);
            B.quad(D1, A, Z, Y, X, [-F.N[0], -0.6, -F.N[2]], 0.6);
            if (k % 3 === 2) break;
          }
        }
      else if (rnd() < 0.35) laundry(B, F, a + m * 0.4, y0 + H + 1.1);
    }
    for (let f = 1; f < N; f++) {
      const y = f * H;
      let i = 0;
      while (i < n) {
        if (used[i][f]) {
          i++;
          continue;
        }
        let j = i + 1;
        const max = i + 4 + Math.floor(rnd() * 6);
        const over = (e) => !!hole && s0 + (e + 1) * m > hole[0] && s0 + e * m < hole[1];
        while (j < n && j < max && !used[j][f] && (f !== 6 || over(j) === over(i))) j++;
        const a = s0 + i * m,
          b = s0 + j * m,
          q = pick([-0.22, 0, 0, 0.2]),
          c = rnd() < 0.5 ? D1 : D2; // the hole is the hostel room: nothing of ours may stand in it
        if (f === 6 && over(i)) {
          for (const [e, g] of [
            [a, Math.min(b, hole[0])],
            [Math.max(a, hole[1]), b],
          ])
            if (g - e > 0.02) {
              F.face(B, c, e, g, y + 0.6, y + H - 0.2, -0.36);
              F.box(B, W, e, g, y - 0.45, y + 0.88, -0.4, 0, 'ftbs');
            }
          i = j;
          continue;
        }
        const lo = f === 7 && hole && a < hole[1] && b > hole[0] ? y - 0.28 : y - 0.45 + q;
        F.face(B, c, a, b, y + 0.6, y + H - 0.2, -0.36);
        F.box(B, W, a, b, lo, y + 0.88 + q, -0.4, 0, 'ftbs');
        for (let k = i; k < j; k++) {
          const p = s0 + k * m,
            t = pick(WIN),
            l = lit();
          if ((k + f) % 5 === 4) {
            F.pane(G, TILE.louvre, p + 0.02, p + m - 0.02, y + 0.9 + q, y + 2.6, -0.33, 0);
            continue;
          }
          F.pane(G, t, p + 0.12, p + m * 0.8, y + 0.88 + q, y + 2.5, -0.3, l);
          F.lid(B, '#8d8f90', p + 0.12, p + m * 0.8, y + 0.9 + q, -0.4, -0.2, 1);
          if (rnd() < 0.1) {
            const A = F.at(p + m * 0.45, y + 1.3, -0.3),
              Z = F.at(p + m * 0.62, y + 1.3, 0.22),
              up = (v) => [v[0], y + 2.45, v[2]];
            B.quad(DK, A, Z, up(Z), up(A), F.T0);
            B.quad(DK, A, Z, up(Z), up(A), F.T1);
          }
          if (rnd() < 0.022) laundry(B, F, p + 0.5, y + 1.25);
        }
        i = j;
      }
    }
    F.box(B, W, s0, s1, N * H - 0.55, N * H, -0.4, 0, 'fb');
  }
  function ledges(B, G, F, s0, s1, N) {
    F.face(B, W, s0, s1, H, N * H, 0);
    for (let f = 1; f < N; f++) {
      const y = f * H;
      F.box(B, DK, s0 + 0.5, s1 - 0.5, y + 1.25, y + 1.36, 0, 0.62, 'ftbs');
      F.box(B, DK, s0 + 0.5, s1 - 0.5, y + 1.9, y + 2, 0, 0.62, 'ftbs');
      F.pane(G, TILE.louvre, s0 + 0.5, s1 - 0.5, y + 1.36, y + 1.9, 0.5, 0, 1, 0.5);
      F.face(B, '#c4c4c0', s0, s1, y - 0.02, y + 0.02, 0.03);
    }
  }
  function stairs(B, G, F, s0, s1, N) {
    const d = -1.4;
    F.face(B, GR, s0, s1, 0, N * H, d, 0.8);
    F.side(B, '#a9abab', s0, 0, N * H, d, 0, 1);
    F.side(B, '#a9abab', s1, 0, N * H, d, 0, -1);
    for (let f = 1; f < N; f++) {
      const y = f * H;
      F.box(B, W2, s0, s1, y - 0.25, y, d, -0.05, 'ftb');
      railing(B, F, s0, s1, y, -0.08);
      F.box(B, GR, s0, s1, y + 1.45, y + 1.6, d, d + 0.5, 'ftb');
      if (f % 2) F.pane(G, TILE.lamp, (s0 + s1) / 2 - 0.3, (s0 + s1) / 2 + 0.3, y + 2.5, y + 2.62, d + 0.05, 30);
    }
    F.lid(B, W2, s0, s1, N * H, d, 0, 1);
    F.lid(B, W2, s0, s1, N * H - 0.3, d, 0, -1);
    F.face(B, W, s0, s1, N * H - 0.3, N * H, 0);
  }
  function joints(B, F, s0, s1, y0, y1, step) {
    for (let y = y0 + step; y < y1; y += step) F.face(B, '#b9b9b5', s0, s1, y - 0.025, y + 0.025, 0.035);
  }
  function end(B, G, F, s0, s1, N, box) {
    F.face(B, W, s0, s1, H, N * H, 0);
    const L = s1 - s0;
    if (L > 6) F.face(B, W2, s0 + L * 0.62, s0 + L * 0.8, H, N * H, 0.03);
    joints(B, F, s0, s1, H, N * H, H * 2);
    for (let f = 1; f < N; f++)
      for (const q of L > 6 ? [0.12, 0.3, 0.71, 0.9] : [0.5])
        if (rnd() < 0.86) {
          const s = s0 + L * q;
          F.pane(G, pick([0, 0, 2]), s - 0.3, s + 0.3, f * H + 1, f * H + 2.1, 0.05, lit(0.35));
        }
    if (box)
      for (const [q, f, w, h] of box) {
        const a = s0 + L * q,
          y = f * H + 0.2;
        F.box(B, DK, a, a + w, y, y + h, 0, 1.7, 'tbs');
        F.pane(G, TILE.wall, a, a + w, y, y + h, 1.71, lit(0.8));
        F.box(B, '#3c3f45', a - 0.06, a + w + 0.06, y + h, y + h + 0.12, 0, 1.78, 'ftbs');
        F.box(B, '#3c3f45', a - 0.06, a + w + 0.06, y - 0.12, y, 0, 1.78, 'ftbs');
      }
  }
  function fins(B, G, F, s0, s1, N) {
    const n = 3,
      L = s1 - s0,
      b = L / n;
    F.face(B, DK, s0, s1, H, N * H, -0.62);
    for (let f = 1; f < N; f++) {
      const y = f * H;
      F.box(B, W, s0, s1, y - 0.16, y + 0.1, -0.6, 0, 'ftb');
      for (let i = 0; i < n; i++) {
        const a = s0 + i * b + 0.18,
          z = a + b - 0.36;
        F.pane(G, pick([0, 1, 2, 0]), a, z, y + 0.1, y + H - 0.16, -0.55, lit(0.45));
        if (rnd() < 0.5) F.face(B, OR, a, a + (z - a) * 0.5, y + 0.12, y + 0.62, -0.5);
        for (let k = 0; k < 6; k++) {
          const s = a + ((k + 0.5) / 6) * (z - a);
          F.box(B, '#33363b', s - 0.05, s + 0.05, y + 0.1, y + H - 0.16, -0.42, -0.12, 'fs');
        }
        F.box(B, '#33363b', a, z, y + 1.5, y + 1.56, -0.4, -0.1, 'ft');
      }
    }
    for (let i = 0; i <= n; i++) F.box(B, W, Math.max(s0, s0 + i * b - 0.18), Math.min(s1, s0 + i * b + 0.18), H, N * H, -0.62, 0.02, 'fs');
    F.box(B, W, s0, s1, N * H - 0.3, N * H, -0.6, 0, 'fb');
  }
  function balcony(B, G, F, s0, s1, N) {
    const d = -1.5;
    let c = OR,
      left = 0;
    F.face(B, '#77797b', s0, s1, H, N * H, d);
    for (let f = 1; f < N; f++) {
      const y = f * H;
      if (left-- <= 0) {
        left = Math.floor(R(1, 4));
        c = pick([OR, OR, YE, W2, W2]);
      }
      F.box(B, W, s0, s1, y - 0.2, y, d, 0, 'ftb');
      F.side(B, c, s0, y, y + H - 0.2, d, 0, 1);
      F.side(B, c, s1, y, y + H - 0.2, d, 0, -1);
      if (c !== W2) for (const s of [s0, s1 - 0.14]) F.face(B, c, s, s + 0.14, y, y + H - 0.2, 0.03);
      F.box(B, DK, s0, s1, y + 0.05, y + 1.1, -0.08, -0.03, 'ft');
      F.pane(G, pick([0, 1, 2]), s0 + 0.4, s1 - 0.4, y + 0.02, y + 2.3, d + 0.04, lit(0.55));
      if (rnd() < 0.2) laundry(B, F, (s0 + s1) / 2, y + 1.15);
    }
    F.face(B, W, s0, s1, N * H - 0.2, N * H, 0);
    F.lid(B, W, s0, s1, N * H - 0.2, d, 0, -1);
  }
  function blank(B, G, F, s0, s1, N) {
    F.face(B, W, s0, s1, 0, N * H, 0);
    if (s1 - s0 > 4) F.face(B, '#b8babb', s0 + 0.3, s0 + (s1 - s0) * 0.35, 0, N * H * R(0.5, 0.95), 0.03);
    joints(B, F, s0, s1, 0, N * H, H * 2);
    for (let f = 1; f < N; f++) F.pane(G, 0, s1 - 1.1, s1 - 0.65, f * H + 0.8, f * H + 2.3, 0.05, lit(0.3));
  }
  function number(F, s, y, d, w, k) {
    const h = w * 0.62,
      q = [F.at(s, y, d), F.at(s + w, y, d), F.at(s + w, y + h, d), F.at(s, y + h, d)],
      c = [q[1][0] - q[0][0], q[1][2] - q[0][2]],
      flip = c[1] * F.N[0] - c[0] * F.N[2] > 0,
      u0 = k / 5,
      u1 = u0 + 0.2,
      U = flip ? [u1, u0] : [u0, u1],
      uv = [
        [U[0], 0],
        [U[1], 0],
        [U[1], 1],
        [U[0], 1],
      ];
    for (const i of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      nums.p.push(...q[i]);
      nums.uv.push(...uv[i]);
      nums.n.push(...F.N);
    }
  }
  // ---------------------------------------------------------------- the blocks
  const room = PLAN.ROOM.hostelroom.poly,
    lounge = PLAN.ROOM.lounge.poly;
  let bay = null;
  function core(B, G, poly, name, k, door = 0) {
    ctx.solid(poly, 0, H, true);
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length],
        F = frame(a, b, poly);
      F.face(B, i % 2 ? '#a7a9a8' : '#c9c9c4', 0, F.L, 0, H, 0);
      F.face(B, D1, 0, F.L, 0, 0.35, 0.02);
      if (F.L < 4) return;
      const m = F.L / 2;
      if (i === door) {
        F.pane(G, TILE.blue, m - 1.6, m + 1.6, 0.05, 2.5, 0.05, 30, 1, 0.7);
        F.box(B, OR, m - 1.85, m - 1.6, 0, 2.75, 0, 0.3, 'fs');
        F.box(B, OR, m + 1.6, m + 1.85, 0, 2.75, 0, 0.3, 'fs');
        F.box(B, OR, m - 1.85, m + 1.85, 2.5, 2.75, 0, 0.3, 'fb');
        number(F, Math.min(F.L - 1.7, m + 2.2), 1.5, 0.05, 1.5, k);
        if (F.L > 9) {
          boxes.push([F, m, k]);
          for (let y = 0; y < 5; y++)
            for (let x = 0; x < 9; x++)
              F.box(
                B,
                (x + y) % 2 ? '#c3c7c8' : '#b3b8ba',
                m - 5.2 + x * 0.32,
                m - 4.92 + x * 0.32,
                0.65 + y * 0.26,
                0.87 + y * 0.26,
                0,
                0.06,
                'fs',
              );
        }
      } else if (F.L > 7) {
        if (k < 2) number(F, F.L - 2.2, 1.6, 0.05, 1.7, k);
        F.box(B, '#6a4a33', m - 1.3, m + 1.3, 1, 2.2, 0, 0.05, 'fs');
        for (let q = 0; q < 6; q++)
          F.face(
            B,
            pick(['#f0ead8', '#e6b04a', '#7fb3a8', '#e8836a', '#ffffff']),
            m - 1.2 + q * 0.42,
            m - 0.86 + q * 0.42,
            1.15 + rnd() * 0.3,
            1.75 + rnd() * 0.3,
            0.07,
          );
        for (const s of [2, F.L - 3]) F.pane(G, TILE.louvre, s, s + 1, 0.1, 2.2, 0.04, 0);
      }
    });
  }
  function block(id, k, C, plan) {
    const o = PLAN.HOSTEL[id].outer,
      N = PLAN.HOSTEL[id].floors,
      [B, G] = chunk[C],
      top = N * H,
      tower = N > 12,
      Fs = o.map((a, i) => frame(a, o[(i + 1) % o.length], o));
    B.flat('#a6a59f', o, top, 1);
    B.flat('#d8d7d1', o, H, -1);
    if (id === 'b59') {
      ctx.solid(o, H, 6 * H - 0.1, true);
      ctx.solid(o, 7 * H + 0.2, top - 0.05, true);
      ctx.floor(o, top, { name: 'roof 59' });
    } else ctx.solid(o, H, top, true);
    ctx.floor(o, 0, { ceil: H });
    Fs.forEach((F, i) => {
      let zs = plan[i] ?? 'plain';
      if (typeof zs === 'string') zs = [[zs, F.L]];
      let s = 0;
      const sum = zs.reduce((q, z) => q + z[1], 0);
      for (const [t, l, x] of zs) {
        const a = s,
          b = (s += (l / sum) * F.L);
        let hole = null;
        if (id === 'b59' && t === 's') {
          const q = room.map((p) => [
              (p[0] - F.at(0, 0, 0)[0]) * F.T1[0] + (p[1] - F.at(0, 0, 0)[2]) * F.T1[2],
              (p[0] - F.at(0, 0, 0)[0]) * F.N[0] + (p[1] - F.at(0, 0, 0)[2]) * F.N[2],
            ]),
            s0 = Math.min(...q.map((v) => v[0])),
            s1 = Math.max(...q.map((v) => v[0])),
            d1 = Math.max(...q.map((v) => v[1]));
          if (d1 > -0.6 && s1 > a && s0 < b && q.some((v) => v[1] < 2 && v[1] > -3)) {
            hole = [s0, s1];
            bay = { F, s0, s1, d1 };
          }
        }
        const A = [B, G, F, a, b, N];
        ({
          s: () => student(...A, hole),
          l: () => ledges(...A),
          t: () => stairs(...A),
          e: () => end(...A, x),
          f: () => fins(...A),
          b: () => balcony(...A),
          plain: () => blank(...A),
        })[t]();
      }
      // white end blades at every corner, ground columns
      if (!tower) {
        F.box(B, W, 0, 0.42, H - 0.45, top, -0.45, 0.02, 'fsb');
        F.box(B, W, F.L - 0.42, F.L, H - 0.45, top, -0.45, 0.02, 'fsb');
        F.box(B, W, 0, F.L, H - 0.45, H + 0.05, -0.45, 0.01, 'fb');
        const n = Math.max(1, Math.round(F.L / 6.4));
        for (let q = 0; q < n; q++) {
          const s = 0.35 + (q / n) * F.L;
          let d = -0.32;
          const p = F.at(s + 0.2, 0, -0.4);
          if (
            id === 'b57' &&
            [
              [0, 0],
              [1.2, 0],
              [-1.2, 0],
              [0, 1.2],
              [0, -1.2],
            ].some(([x, z]) => inside(lounge, p[0] + x, p[2] + z))
          )
            d = 0.36;
          if (ctx.low) {
            F.box(B, W, s, s + 0.5, 0, H, d - 0.32, d + 0.3, 'fs');
            F.side(B, W, s, 0, H, d - 0.32, d + 0.3, -1);
            const w = F.at(s, 0, d - 0.32),
              v = F.at(s + 0.5, 0, d - 0.32);
            B.quad(W, w, v, [v[0], H, v[2]], [w[0], H, w[2]], [-F.N[0], 0, -F.N[2]]);
          } else {
            const q = F.at(s + 0.25, 0, d),
              n = Math.round(s * 3 + k * 5);
            B.surface('plaster')
              .rbox('#e3e0d9', q[0], 0.16, q[2], 0.5, H - 0.24, 0.62, 0.045, F.r)
              .surface('concrete')
              .rbox('#5a5d61', q[0], 0, q[2], 0.55, 0.17, 0.67, 0.02, F.r)
              .surface('tiles')
              .rbox('#c3c2bc', q[0], 0.17, q[2], 0.516, 1.12, 0.636, 0.045, F.r)
              .surface()
              .rbox('#8d9092', q[0], 1.285, q[2], 0.522, 0.02, 0.642, 0.006, F.r)
              .rbox('#77797b', q[0], H - 0.1, q[2], 0.44, 0.1, 0.56, 0.02, F.r);
            if (n % 3 === 0) {
              const t = F.at(s + 0.545, 0, d - 0.12);
              B.cyl('#b9bbba', t[0], 0.16, t[2], 0.022, H - 0.26, 0.022, 14);
              for (const y of [0.7, 1.6, 2.5]) {
                const u = F.at(s + 0.53, 0, d - 0.12);
                B.rbox('#8d9092', u[0], y, u[2], 0.05, 0.03, 0.075, 0.006, F.r);
              }
            }
            if (n % 4 === 1) {
              const t = F.at(s + 0.25, 0, d + 0.323);
              B.rbox('#2f6344', t[0], 1.55, t[2], 0.2, 0.28, 0.012, 0.004, F.r)
                .rbox('#f1efe8', t[0], 1.74, t[2], 0.13, 0.02, 0.018, 0.002, F.r)
                .rbox('#f1efe8', t[0], 1.68, t[2], 0.15, 0.012, 0.018, 0.002, F.r)
                .rbox('#f1efe8', t[0], 1.64, t[2], 0.11, 0.012, 0.018, 0.002, F.r);
            }
          }
          const c = F.at(s + 0.25, 0, d);
          ctx.rbox(c[0], c[2], 0.5, 0.62, F.r, 0, H, false);
        }
      }
    });
    return { o, Fs, B, G, top, k };
  }
  const piece = (b, e, s0, s1, d0, d1) => {
    const F = b.Fs[e],
      q = (s, d) => {
        const v = F.at(s, 0, -d);
        return [v[0], v[2]];
      };
    return [q(s0, d0), q(s1, d0), q(s1, d1), q(s0, d1)];
  };
  const b59 = block('b59', 4, 'near', {
    0: [['e', 9, [[0.3, 7, 3.4, 5.6]]]],
    1: 's',
    2: 's',
    3: 'l',
    4: 't',
    5: [
      ['t', 3],
      ['s', 31.6],
      ['l', 6.2],
    ],
    6: [
      [
        'e',
        11,
        [
          [0.62, 5, 3.6, 5.7],
          [0.08, 9, 3, 2.8],
        ],
      ],
    ],
    7: 'l',
    8: 's',
    9: 't',
    10: 's',
    11: 's',
    12: [
      ['l', 8],
      ['t', 3],
    ],
    13: 's',
  });
  core(b59.B, b59.G, piece(b59, 5, 13, 36, 3.3, 7.4), '59', 4);
  core(b59.B, b59.G, piece(b59, 1, 4, 20, 3.2, 6.4), '59', 4);
  core(b59.B, b59.G, piece(b59, 2, 3, 15, 3.2, 6.2), '59', 4);
  const b57 = block('b57', 3, 'far', {
    0: 'e',
    1: [
      ['l', 8],
      ['t', 3],
      ['plain', 2],
    ],
    2: 's',
    3: [
      ['s', 14],
      ['t', 3],
      ['s', 36],
      ['l', 7],
    ],
    4: [
      [
        'e',
        9.5,
        [
          [0.55, 3, 3.6, 5.7],
          [0.1, 8, 3.2, 5.6],
        ],
      ],
    ],
    5: [
      ['l', 7],
      ['s', 42],
      ['t', 3],
      ['s', 13],
    ],
    6: 'plain',
    7: 's',
    8: 'e',
    9: 'plain',
    10: 'e',
  });
  core(b57.B, b57.G, piece(b57, 3, 1, 15, 3.2, 6.6), '57', 3);
  const b55 = block('b55', 2, 'far', {
    0: [
      ['l', 8],
      ['t', 4],
    ],
    1: 's',
    2: 's',
    3: 's',
    4: [
      ['s', 12],
      ['t', 3],
      ['s', 26],
      ['l', 7],
    ],
    5: [
      [
        'e',
        9,
        [
          [0.5, 4, 3.6, 5.7],
          [0.1, 9, 3, 2.8],
        ],
      ],
    ],
    6: [
      ['l', 7],
      ['s', 38],
      ['t', 3],
    ],
    7: 's',
    8: 't',
    9: 's',
    10: 'e',
    11: 'e',
  });
  core(b55.B, b55.G, piece(b55, 4, 8, 42, 3.1, 6.2), '55', 2);
  core(b55.B, b55.G, piece(b55, 2, 1, 11, 3.1, 6.2), '55', 2);
  const cross = (id, k, C) => {
    const o = PLAN.HOSTEL[id].outer,
      plan = {};
    let q = 0;
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      plan[i] =
        L > 14
          ? [
              ['f', 8.4],
              ['b', 2.8],
              ['f', 8.4],
            ]
          : L > 8.05
            ? 'f'
            : L > 4.8
              ? q++ % 2
                ? [
                    ['plain', L - 3],
                    ['b', 3],
                  ]
                : [
                    ['b', 2.6],
                    ['plain', L - 2.6],
                  ]
              : 'plain';
    });
    const b = block(id, k, C, plan),
      g = PLAN.inset(o, 1.3);
    core(b.B, b.G, g, id, k, 1);
    b.Fs.forEach((F, i) => {
      if (F.L > 7)
        for (const s of [0.4, F.L - 0.9]) {
          F.box(b.B, W, s, s + 0.5, 0, H, -0.7, -0.1, 'fs');
        }
    });
    return b;
  };
  const b53 = cross('b53', 1, 'near'),
    b51 = cross('b51', 0, 'far');
  for (const [b, e, s] of [
    [b59, 6, 0.9],
    [b57, 4, 0.7],
    [b55, 5, 0.7],
    [b59, 0, 0.6],
  ])
    number(b.Fs[e], b.Fs[e].L * 0.5 - 1.4, 3.65, 0.07, 2.8, b.k);
  // roofs: fins, floating white slabs, water tanks. Block 59 stays empty: that is the viewing deck
  for (const b of [b57, b55, b53, b51]) {
    const i1 = PLAN.inset(b.o, 0.25);
    b.o.forEach((a, i) => {
      const F = b.Fs[i],
        z = b.top;
      F.box(b.B, W, 0, F.L, z, z + 0.5, -0.3, 0.01, 'ft');
      b.B.quad(
        W,
        F.at(0, z, -0.3),
        F.at(F.L, z, -0.3),
        F.at(F.L, z + 0.5, -0.3),
        F.at(0, z + 0.5, -0.3),
        F.N.map((v) => -v),
      );
      if (F.L > 8) {
        for (let s = 0.4; s < F.L; s += 0.5) F.box(b.B, DK, s, s + 0.09, z + 0.5, z + 1.9, -0.25, -0.12, 'fs');
        F.box(b.B, DK, 0.3, F.L - 0.3, z + 1.86, z + 1.95, -0.28, -0.08, 'ftb');
      }
    });
    const c = PLAN.centre(b.o),
      F = b.Fs.reduce((x, y) => (y.L > x.L ? y : x)),
      g =
        b === b57 || b === b55
          ? [
              [8, -4.8, 12, 5.2],
              [F.L - 9, -4.8, 10, 5.2],
            ]
          : null;
    for (const [s, d, w, dd] of g ?? [[0, 0, 7, 7]]) {
      const p = g ? F.at(s, 0, d) : [c[0], 0, c[1]];
      b.B.box('#b7b8b5', p[0], b.top, p[2], w - 2, 2.6, dd - 1.4, F.r);
      b.B.box(W, p[0], b.top + 3, p[2], w, 0.28, dd, F.r);
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          const cs = Math.cos(F.r),
            sn = Math.sin(F.r),
            lx = x * (w / 2 - 0.3),
            lz = y * (dd / 2 - 0.3);
          b.B.box(W, p[0] + cs * lx + sn * lz, b.top, p[2] - sn * lx + cs * lz, 0.3, 3, 0.3, F.r);
        }
    }
  }
  // the room of block 59 may stand out of the wall: then it gets a floor, a roof and a frame, open to the room inside
  if (bay && bay.d1 > 0.3) {
    const { F, s0, s1, d1 } = bay,
      y0 = 6 * H,
      y1 = y0 + H,
      B = b59.B,
      d = d1 + 0.25,
      a = s0 - 0.25,
      b = s1 + 0.25;
    F.box(B, '#3c3f45', a, b, y0 - 0.45, y0 - 0.06, 0, d);
    F.box(B, '#3c3f45', a, b, y1 + 0.02, y1 + 0.3, 0, d);
    for (const [p, q, dir] of [
      [a, a + 0.2, -1],
      [b - 0.2, b, 1],
    ]) {
      F.box(B, DK, p, q, y0 - 0.06, y1 + 0.02, d - 0.3, d);
      F.side(B, '#3c3f45', dir < 0 ? a : b, y0 - 0.06, y1 + 0.02, 0, d - 0.3, dir);
    }
    const n = Math.round((b - a) / 3);
    for (let i = 0; i < n; i++) {
      const p = a + 0.2 + ((b - a - 0.4) * i) / n,
        q = p + (b - a - 0.4) / n;
      F.pane(b59.G, 0, p, q, y0 + 0.75, y1 - 0.2, d - 0.05, i === 1 ? 27 : lit());
      F.face(B, i % 2 ? D1 : OR, p, q, y0 - 0.06, y0 + 0.75, d - 0.05);
      F.face(B, D1, p, q, y1 - 0.2, y1 + 0.02, d - 0.05);
      F.box(B, DK, q - 0.05, q + 0.05, y0, y1, d - 0.1, d, 'fs');
    }
  }
  // truss bridge between 57 and 55 at level 2, and the covered link along the walk
  {
    const B = b57.B,
      a = b57.Fs[5].at(9.5, 0, 0),
      n = b57.Fs[5].N;
    let L = 0;
    while (L < 40 && !inside(b55.o, a[0] + n[0] * L, a[2] + n[2] * L)) L += 0.25;
    const w = 1.6,
      t = [-n[2], 0, n[0]],
      at = (s, y, q) => new T.Vector3(a[0] + n[0] * s + t[0] * q, y, a[2] + n[2] * s + t[2] * q),
      r = Math.atan2(-n[2], n[0]),
      mid = at(L / 2, 0, 0);
    B.box('#53565b', mid.x, 3.05, mid.z, L, 0.45, w * 2 + 0.3, r);
    B.box('#45484d', mid.x, 6.5, mid.z, L, 0.3, w * 2 + 0.7, r);
    const k = Math.round(L / 3.2);
    for (const q of [-w, w]) {
      for (let i = 0; i < k; i++) {
        const s = (i / k) * L,
          e = ((i + 1) / k) * L;
        B.bar('#5c6065', at(s, 3.5, q), at(s, 6.5, q), 0.08, 4);
        B.bar('#5c6065', at(i % 2 ? s : e, 3.5, q), at(i % 2 ? e : s, 6.5, q), 0.1, 4);
      }
      const c = [at(0, 3.5, q), at(L, 3.5, q), at(L, 4.6, q), at(0, 4.6, q)].map((v) => [v.x, v.y, v.z]);
      for (const f of [1, -1]) B.quad('#6b6f74', ...c, [t[0] * f, 0, t[2] * f]);
    }
    for (const q of [-1.1, 1.1]) {
      const v = at(L / 2, 0, q);
      B.box('#5c6065', v.x, 0, v.z, 0.4, 3.1, 0.4, r);
      ctx.disc(v.x, v.z, 0.3, 0, 3);
    }
    ctx.lamp(mid.x, 2.8, mid.z, 26, 14, '#ffe2b8', 0);
    const P = [
      [121, -92.4],
      [142.6, -114.1],
      [154.8, -126.3],
      [164.5, -135.5],
    ];
    for (let i = 0; i < 3; i++) {
      const [p, q] = [P[i], P[i + 1]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        dx = (q[0] - p[0]) / l,
        dz = (q[1] - p[1]) / l,
        rr = Math.atan2(-dz, dx),
        m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      B.box('#44474c', m[0], 2.95, m[1], l + 1, 0.16, 3.8, rr);
      B.box('#c9c9c5', m[0], 2.88, m[1], l + 0.8, 0.07, 3.5, rr);
      for (let s = 1.5; s < l; s += 5) {
        const x = p[0] + dx * s - dz * 1.75,
          z = p[1] + dz * s + dx * 1.75;
        B.cyl('#55595e', x, 0, z, 0.09, 2.95, 0.09, 8);
        ctx.disc(x, z, 0.16, 0, 3);
        ctx.lamp(p[0] + dx * s, 2.7, p[1] + dz * s, 16, 9, '#ffe9c8', 0);
        s += 1;
      }
    }
  }
  // ---------------------------------------------------------------- put it together
  const num = canvas(1024, 128, (g) => {
      g.clearRect(0, 0, 1024, 128);
      g.fillStyle = '#26292d';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 128px Archivo, Arial, sans-serif';
      [51, 53, 55, 57, 59].forEach((n, i) => g.fillText(n, 102.4 + i * 204.8, 70));
    }),
    ng = new T.BufferGeometry();
  for (const [k, s] of [
    ['p', 3],
    ['n', 3],
    ['uv', 2],
  ])
    ng.setAttribute({ p: 'position', n: 'normal', uv: 'uv' }[k], new T.Float32BufferAttribute(nums[k], s));
  ctx.scene.add(new T.Mesh(ng, new T.MeshStandardMaterial({ map: num, alphaTest: 0.4, roughness: 0.7 })));
  for (const [b, e, ss] of [
    [b59, 5, [4, 12, 22, 34]],
    [b59, 1, [6, 16]],
    [b59, 2, [10]],
    [b57, 3, [6, 20, 34, 50]],
    [b55, 4, [8, 22, 38]],
    [b55, 2, [6]],
  ])
    for (const s of ss) {
      const p = b.Fs[e].at(s, 2.85, -1.7);
      ctx.lamp(p[0], p[1], p[2], 22, 12, '#ffe6bd', 0);
    }
  // ---------------------------------------------------------------- things to do, people
  const Pt = (b, e, s, d) => {
      const v = b.Fs[e].at(s, 0, d);
      return [v[0], 0, v[2]];
    },
    bench = b59.B;
  // your letterbox: the only one with a sticker. A little door, post inside
  for (const [F, m, k] of boxes.filter((q) => q[2] === 4).slice(0, 2)) {
    const s0 = m - 5.2 + 4 * 0.32,
      y0 = 0.65 + 2 * 0.26,
      sg = Math.sign(Math.sin(F.r) * F.N[0] + Math.cos(F.r) * F.N[2]) || 1,
      mat2 = painted({ roughness: 0.5 }, 0.2),
      fr = new Build(),
      at2 = (s, y, d) => F.at(s, y, d),
      c = at2(s0 + 0.14, y0, 0.05);
    fr.rbox('#a65419', c[0], y0 - 0.012, c[2], 0.31, 0.244, 0.11, 0.008, F.r).box(
      '#141617',
      at2(s0 + 0.14, 0, 0.1)[0],
      y0 + 0.008,
      at2(s0 + 0.14, 0, 0.1)[2],
      0.27,
      0.205,
      0.014,
      F.r,
    );
    const lip = at2(s0 + 0.14, 0, 0.135);
    fr.box('#8b9195', lip[0], y0, lip[2], 0.27, 0.008, 0.07, F.r);
    ctx.scene.add(fr.mesh(mat2));
    ctx.rbox(lip[0], lip[2], 0.27, 0.07, F.r, y0 - 0.01, y0 + 0.008);
    const db = new Build();
    db.rbox('#d2d6d7', 0.138, 0, 0, 0.276, 0.215, 0.012, 0.005)
      .rbox('#c6df3a', 0.09, 0.12, sg * 0.007, 0.07, 0.05, 0.002, 0.001)
      .rbox('#2a2c30', 0.14, 0.168, sg * 0.007, 0.16, 0.014, 0.003, 0.001)
      .cyl('#8b9195', 0.245, 0.09, sg * 0.008, 0.011, 0.012, 0.011, 18);
    const dm = db.mesh(mat2),
      hp = at2(s0 + 0.002, y0 + 0.004, 0.176);
    dm.position.set(...hp);
    dm.rotation.y = F.r;
    ctx.scene.add(dm);
    ctx.hinge({
      mesh: dm,
      axis: sg > 0 ? '-y' : 'y',
      min: 0,
      max: 1.9,
      mass: 1,
      name: 'Your letterbox',
      on: {
        open: (_v, _h, api) => {
          if (api?.flag && !api.flag('post')) {
            api.flag('post', 1);
            api.toast('One bank letter, one balsa sample you never ordered. You keep the balsa.', 3);
          }
        },
      },
    });
    const lt = new Build();
    lt.rbox('#f4f1e8', 0, 0, 0, 0.2, 0.11, 0.004, 0.0015)
      .box('#3f6d94', -0.05, 0.06, 0.0024, 0.07, 0.03, 0.0006)
      .box('#8d9092', 0.03, 0.03, 0.0024, 0.09, 0.006, 0.0006);
    const lm = lt.mesh(mat2);
    ctx.scene.add(lm);
    const p1 = at2(s0 + 0.13, y0 + 0.01, 0.132);
    ctx.thing({ mesh: lm, at: p1, r: F.r, mass: 0.02, kind: 'litter', stuff: 'paper', name: 'Bank letter', back: 120 });
    const bs = new Build();
    bs.surface('timber').rbox('#e6cfa4', 0, 0, 0, 0.24, 0.05, 0.006, 0.001).surface();
    const bm = bs.mesh(mat2);
    ctx.scene.add(bm);
    ctx.thing({ mesh: bm, at: at2(s0 + 0.14, y0 + 0.01, 0.15), r: F.r, mass: 0.01, kind: 'balsa', name: 'Balsa sample', back: 200 });
  }
  spot({
    id: 'h59-up',
    at: Pt(b59, 5, 6, 3.6),
    text: 'Look for your window',
    act: async (api) => {
      const a = await api.ask('Level 7', 'From down here every window looks the same. Which one is yours?', [
        ['The one with the light on', 1],
        ['The one beside the orange fin', 2],
        ['Count properly', 3],
      ]);
      api.sfx('tick');
      if (a === 3) {
        api.pass(3, false);
        api.fx({ sanity: 4 });
        api.toast('Seven up. There. Someone, maybe you, left the desk lamp on.');
      } else
        api.toast(
          a === 1
            ? 'Half the block has the light on. Everybody is rushing something.'
            : 'There are nine orange fins. You also could not read the elevation in Term 4.',
        );
    },
  });
  {
    const F = b55.Fs[4],
      p = F.at(27.4, 1.15, -3.05),
      q = new Build(),
      m = new T.Mesh(new T.BoxGeometry(0.05, 0.012, 0.004), new T.MeshBasicMaterial({ color: '#c6df3a' }));
    q.rbox('#1d2022', 0, -0.07, 0, 0.09, 0.14, 0.03, 0.012).rbox('#33383b', 0, -0.045, 0.0155, 0.06, 0.06, 0.003, 0.001);
    const g = q.mesh(painted({ roughness: 0.4 }, 0.1));
    g.position.set(...p);
    g.rotation.y = F.h;
    m.position.set(p[0] + F.N[0] * 0.017, p[1] + 0.045, p[2] + F.N[2] * 0.017);
    m.rotation.y = F.h;
    ctx.scene.add(g, m);
    let n = 0;
    ctx.button({
      mesh: g,
      travel: 0,
      sound: 'click',
      name: 'Card reader, block 55',
      verb: 'tap',
      on: {
        press: (_h, api) => {
          api.sfx('bad');
          m.material.color.set('#ff3a28');
          setTimeout(() => m.material.color.set('#c6df3a'), 900);
          api.toast(
            [
              'Red light. You live in 59. Your legs brought you here on their own.',
              'Red light again. The gate remembers you.',
              'Red light. A guy inside waves, very slowly, and does not open.',
            ][Math.min(n++, 2)],
            2.6,
          );
        },
      },
    });
  }
  spot({
    id: 'h57-laundry',
    at: Pt(b57, 3, 38, 2),
    text: 'Check the poles for your shirt',
    act: async (api) => {
      api.sfx('tick');
      const today = api.S.week * 10 + api.S.day;
      if (api.flag('shirt') === today) {
        api.toast('Still there: one orange towel, eleven black T-shirts.');
        return;
      }
      api.flag('shirt', today);
      const a = await api.ask('Laundry pole', 'Eleven black T-shirts. All ASD. One of them is yours.', [
        ['Smell them', 0],
        ['Leave it', 1],
      ]);
      if (a === 0) {
        api.fx({ sanity: 3 });
        api.toast('Burnt acrylic. That one. Definitely that one.');
      } else api.toast('You own four more. Nobody can tell anyway.');
    },
  });
  const b0 = Pt(b59, 5, 7.5, -3.2);
  {
    const F = b59.Fs[5];
    for (const s of [7.5]) {
      const p = Pt(b59, 5, s, -4.2);
      bench.copy(FURN.bench(true), p[0], 0, p[2], F.h);
      for (const o of [-0.46, 0.46])
        ctx.seat({
          at: [p[0] + Math.cos(F.h) * o, 0, p[2] - Math.sin(F.h) * o],
          h: F.h,
          height: 0.46,
          kind: 'bench',
          when: vacant(ctx, p[0] + Math.cos(F.h) * o, p[2] - Math.sin(F.h) * o),
        });
      ctx.rbox(p[0], p[2], 1.9, 0.55, F.r, 0, 0.462);
    }
  }
  void b0;
  void joy;
  const F5 = b59.Fs[5];
  person({
    at: Pt(b59, 5, 27.5, -2.1),
    h: F5.h,
    look: 'guard',
    name: 'Mr Muthu',
    lines: [
      'Card, please. I know you, but the gate does not.',
      'You all bring the wood pieces in, never bring them out.',
      "Three in the morning you come back with a cardboard house. I also don't ask already.",
    ],
  });
  person({
    at: Pt(b59, 5, 7.95, -4.2),
    h: F5.h,
    look: 13,
    pose: 'sit',
    seat: 0.46,
    hours: [16, 25],
    name: 'Shu Min',
    lines: [
      'I am waiting for the lift. I sat down first. That was twenty minutes ago.',
      'Level 12 is nice after nine. Bring a jacket, no joke.',
      "My roommate has a hotwire cutter. In the room. Please don't tell anyone.",
    ],
  });
  person({
    at: [129, 0, -99.6],
    h: 0.8,
    look: 6,
    pose: 'walk',
    speed: 1.3,
    path: [
      [129, -99.6],
      [142, -112.2],
      [153.4, -124.4],
      [141.4, -112.8],
    ],
    hours: [8, 24],
    name: 'Danish',
    lines: [
      'I stay in 55. Every day is leg day.',
      'From here to studio is nine minutes. Seven if the laser slot is mine.',
      'Under this roof you only get wet from the side. Good detail or bad detail?',
    ],
  });
  person({
    at: Pt(b57, 3, 9, -2.1),
    h: b57.Fs[3].h,
    look: 'auntie',
    hours: [7, 17],
    name: 'Auntie Letchumi',
    lines: [
      'Yesterday I sweep up so many small small wood. You all eat wood is it?',
      'Boy, sleep earlier. The model will still be ugly tomorrow, but you will be handsome.',
      'Block 57 floor just mopped. Walk the side.',
    ],
  });
  for (const [B, G] of Object.values(chunk)) {
    ctx.scene.add(B.mesh(mat));
    ctx.scene.add(G.mesh(glass));
  }
  ctx.hostel = { bay };
  ctx.scene.children.slice(kids).forEach((m) => (m.name = 'hostel'));
}
