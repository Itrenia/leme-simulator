// The driving centre at Ubi as a place to drive in: the road surface from the map, kerbs, the lots, the ramp, the houses around,
// and the questions a car asks of it (am I on the road, how high is it here, which way to the next thing).
// The roads, the bends, the crossroads with its lights, the zebra crossings and the buildings are from the map. Where the ramp and the parking lots sit is a guess.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW } from '../../engine/kit.js';
import { N, WAYS, SITE, MAIN, BLOCKS, STREETS, WATER, SPOTS } from './feat_ubi_map.js';

const hyp = Math.hypot,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** The ramp, along its road: metres from the start, height. */
const RAMP = [
  [9, 0],
  [21, 1.5],
  [26, 1.5],
  [38, 0],
];
export const rampY = (s) => {
  for (let i = 0; i < RAMP.length - 1; i++)
    if (s >= RAMP[i][0] && s <= RAMP[i + 1][0])
      return RAMP[i][1] + ((RAMP[i + 1][1] - RAMP[i][1]) * (s - RAMP[i][0])) / (RAMP[i + 1][0] - RAMP[i][0]);
  return 0;
};
/** Where the test goes, as points of the map: the road graph finds the way between them. */
const VIA = [
  [12.3, 85.4],
  [-19, 13.2],
  [-8.6, 2.4],
  [6.8, -13.6],
  [18.1, -25.3],
  [33.8, -42.7],
  [23, -52],
  [-7.5, -48.7],
  [-10.6, -51.6],
  [-47.8, -18],
  [-19, 13.2],
  [85.9, 40.4],
  [97.5, 44.6],
  [124.1, 13],
  [44.3, -54.4],
  [36.8, -46.1],
  [101.6, 16.2],
  [75.8, 27.7],
  [85.9, 40.4],
  [97.5, 44.6],
  [42.9, 101.4],
  [20.5, 102.9],
];
/** Roads where the other learners drive. */
const LOOP = new Set([
  '4388',
  '4389',
  '4390',
  '0084',
  '3272',
  '0705',
  '0709',
  '0713',
  '0719',
  '2833',
  '2834',
  '3795',
  '3796',
  '2531',
  '2532',
  '5718',
  '8296',
  '5352',
  '5354',
  '3289',
  '0061',
  '1512',
  '1513',
]);

let made = null;
export function world() {
  if (made) return made;
  const ways = WAYS.map((w) => {
    const P = w.n.map((i) => N[i]),
      S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { ...w, P, S, L: S.at(-1), hw: w.w / 2 };
  });
  const by = Object.fromEntries(ways.map((w) => [w.id, w]));
  /** A point of a way, s metres along, off metres to the left: [x, z, direction x, direction z]. */
  const at = (w, s, off = 0) => {
    s = cl(s, 0, w.L);
    let i = 0;
    while (i < w.P.length - 2 && w.S[i + 1] < s) i++;
    const a = w.P[i],
      b = w.P[i + 1],
      L = w.S[i + 1] - w.S[i] || 1,
      ux = (b[0] - a[0]) / L,
      uz = (b[1] - a[1]) / L,
      t = s - w.S[i];
    return [a[0] + ux * t + uz * off, a[1] + uz * t - ux * off, ux, uz];
  };
  /** The closest road: { w, d, e (metres outside its edge, below 0 = on it), s (along), side (left of its direction) }. */
  function near(x, z, ok) {
    let best = null;
    for (const w of ways) {
      if (ok && !ok(w)) continue;
      const P = w.P;
      for (let i = 0; i < P.length - 1; i++) {
        const ax = P[i][0],
          az = P[i][1],
          bx = P[i + 1][0] - ax,
          bz = P[i + 1][1] - az,
          L2 = bx * bx + bz * bz || 1e-9,
          t = cl(((x - ax) * bx + (z - az) * bz) / L2),
          dx = x - ax - bx * t,
          dz = z - az - bz * t,
          d = hyp(dx, dz),
          e = d - w.hw;
        if (!best || e < best.e) {
          const L = Math.sqrt(L2);
          best = { w, d, e, i, s: w.S[i] + L * t, side: (dx * bz - dz * bx) / L, ux: bx / L, uz: bz / L };
        }
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- the graph
  const use = new Map();
  for (const w of ways) w.n.forEach((n, i) => use.set(n, (use.get(n) ?? 0) + (i === 0 || i === w.n.length - 1 ? 2 : 1)));
  const edges = [],
    adj = new Map(),
    link = (n) => adj.get(n) ?? adj.set(n, []).get(n);
  for (const w of ways) {
    let i0 = 0;
    for (let i = 1; i < w.n.length; i++)
      if (use.get(w.n[i]) > 1 || i === w.n.length - 1) {
        const e = { w, i0, i1: i, a: w.n[i0], b: w.n[i], L: w.S[i] - w.S[i0] };
        edges.push(e);
        link(e.a).push({ e, to: e.b, f: 1 });
        link(e.b).push({ e, to: e.a, f: w.o ? 0 : -1 });
        i0 = i;
      }
  }
  const node = (x, z) => {
    let b = -1,
      bd = 1e9;
    for (const n of adj.keys()) {
      const d = hyp(N[n][0] - x, N[n][1] - z);
      if (d < bd) {
        bd = d;
        b = n;
      }
    }
    return b;
  };
  function path(a, b) {
    const dist = new Map([[a, 0]]),
      from = new Map(),
      open = new Set([a]);
    while (open.size) {
      let u = null;
      for (const n of open) if (u === null || dist.get(n) < dist.get(u)) u = n;
      open.delete(u);
      if (u === b) break;
      for (const k of adj.get(u)) {
        if (!k.f) continue;
        const d = dist.get(u) + k.e.L;
        if (d < (dist.get(k.to) ?? 1e9)) {
          dist.set(k.to, d);
          from.set(k.to, [u, k]);
          open.add(k.to);
        }
      }
    }
    const out = [];
    for (let n = b; n !== a;) {
      const q = from.get(n);
      if (!q) return null;
      out.unshift(q[1]);
      n = q[0];
    }
    return out;
  }
  /** A line through the points of VIA: P points, S metres, W the way of each piece, turns [{ s, dir }] (dir 1 = left), mark[i] = metres at VIA i. */
  function route(via = VIA) {
    const P = [],
      W = [],
      mark = [0],
      turns = [];
    let last = null;
    for (let i = 0; i < via.length - 1; i++) {
      const hops = path(node(...via[i]), node(...via[i + 1]));
      for (const h of hops ?? []) {
        const idx = [];
        for (let k = h.e.i0; k <= h.e.i1; k++) idx.push(k);
        if (h.f < 0) idx.reverse();
        const pts = idx.map((k) => h.e.w.P[k]);
        if (last) {
          const a = last,
            b = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]],
            cr = a[0] * b[1] - a[1] * b[0],
            dt = a[0] * b[0] + a[1] * b[1],
            ang = Math.atan2(cr, dt);
          if (Math.abs(ang) > 0.6) turns.push({ at: P.length - 1, dir: ang < 0 ? 1 : -1 });
        }
        for (const [k, p] of pts.entries()) {
          if (k === 0 && P.length) continue;
          P.push(p);
          W.push(h.e.w);
        }
        const n = pts.length;
        last = [pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]];
      }
      mark.push(P.length - 1);
    }
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    for (const t of turns) t.s = S[t.at];
    const R = { P, S, W, L: S.at(-1), turns, mark: mark.map((i) => S[i]) };
    /** The point s metres along: [x, z, ux, uz]. */
    R.at = (s) => {
      s = cl(s, 0, R.L);
      let i = 0,
        j = P.length - 2;
      while (i < j) {
        const m = (i + j + 1) >> 1;
        if (S[m] <= s) i = m;
        else j = m - 1;
      }
      const a = P[i],
        b = P[i + 1],
        L = S[i + 1] - S[i] || 1,
        ux = (b[0] - a[0]) / L,
        uz = (b[1] - a[1]) / L;
      return [a[0] + ux * (s - S[i]), a[1] + uz * (s - S[i]), ux, uz, W[i + 1]];
    };
    /** Where on the line one is, looking only a little back and ahead of s0: { s, d }. */
    R.find = (x, z, s0, back = 10, ahead = 34) => {
      let best = { s: s0, d: 1e9 };
      for (let i = 0; i < P.length - 1; i++) {
        if (S[i + 1] < s0 - back || S[i] > s0 + ahead) continue;
        const ax = P[i][0],
          az = P[i][1],
          bx = P[i + 1][0] - ax,
          bz = P[i + 1][1] - az,
          L2 = bx * bx + bz * bz || 1e-9,
          t = cl(((x - ax) * bx + (z - az) * bz) / L2),
          d = hyp(x - ax - bx * t, z - az - bz * t),
          s = S[i] + Math.sqrt(L2) * t;
        if (s >= s0 - back && s <= s0 + ahead && d < best.d) best = { s, d };
      }
      return best;
    };
    return R;
  }

  // ---------------------------------------------------------------- lots, mouths of junctions, what counts as road
  const pads = [],
    discs = [];
  for (const [n, list] of adj) {
    if (list.length < 3) continue;
    let r = 0;
    for (const k of list) r = Math.max(r, k.e.w.hw);
    if (list.some((k) => k.e.w.k === 'aisle')) continue;
    discs.push({ x: N[n][0], z: N[n][1], r: r + 2.2 });
  }
  const padOut = (p, x, z) => {
    const dx = x - p.x,
      dz = z - p.z;
    return Math.max(Math.abs(dx * p.ux + dz * p.uz) - p.hl, Math.abs(dx * p.uz - dz * p.ux) - p.hw);
  };
  /** Metres outside the asphalt (below 0: on it). skip leaves one thing out, for drawing its own rim. */
  const out = (x, z, skip) => {
    let e = 1e9;
    for (const w of ways) {
      if (w === skip) continue;
      const P = w.P;
      for (let i = 0; i < P.length - 1; i++) {
        const ax = P[i][0],
          az = P[i][1],
          bx = P[i + 1][0] - ax,
          bz = P[i + 1][1] - az,
          t = cl(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-9)),
          d = hyp(x - ax - bx * t, z - az - bz * t) - w.hw;
        if (d < e) e = d;
      }
    }
    for (const p of pads) if (p !== skip) e = Math.min(e, padOut(p, x, z));
    for (const q of discs) if (q !== skip) e = Math.min(e, hyp(x - q.x, z - q.z) - q.r);
    return e;
  };
  const SLOPE = by['6977'],
    height = (x, z) => {
      const q = near(x, z, (w) => w === SLOPE);
      return q && q.e < 0.4 ? rampY(q.s) : 0;
    };

  // The lots. Each: a pad of asphalt, its long axis (ux, uz), and the way the nose points when one stands in it.
  const V = by['2530'],
    D = by['2529'],
    PR = by['3795'],
    lots = {};
  {
    const [x, z, ux, uz] = at(V, 10.4),
      nx = uz,
      nz = -ux,
      c = V.hw + 2.9;
    lots.vert = { x: x + nx * c, z: z + nz * c, ux: nx, uz: nz, hl: 2.9, hw: 1.42, nose: [-nx, -nz], id: 'vert' };
    pads.push(lots.vert);
  }
  {
    const [x, z, ux, uz] = at(PR, 29),
      nx = uz,
      nz = -ux,
      c = PR.hw + 1.3;
    lots.para = { x: x + nx * c, z: z + nz * c, ux, uz, hl: 3.8, hw: 1.3, nose: [ux, uz], id: 'para' };
    pads.push(lots.para);
  }
  {
    const [x, z, ux, uz] = at(D, 11.6);
    lots.dir = { x, z, ux, uz, hl: 3.5, hw: D.hw, nose: [-ux, -uz], id: 'dir', line: 8.1 };
  }
  /** Poles one must not touch: [x, z]. */
  const poles = [];
  for (const p of [lots.vert, lots.para])
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        poles.push([p.x + p.ux * a * (p.hl + 0.05) + p.uz * b * (p.hw + 0.16), p.z + p.uz * a * (p.hl + 0.05) - p.ux * b * (p.hw + 0.16)]);

  // The crossroads with the lights: four arms, each with the line where one waits.
  const E = SPOTS.light,
    arms = [];
  for (const k of adj.get(node(...E))) {
    const w = k.e.w,
      f = k.f || -1,
      s0 = f > 0 ? w.S[k.e.i0] : w.S[k.e.i1],
      q = at(w, s0 + f * 12.6),
      ux = -q[2] * f,
      uz = -q[3] * f;
    arms.push({ w, x: q[0], z: q[1], ux, uz, axis: w.id === '1512' || w.id === '0705' ? 0 : 1 });
  }
  /** Lights: what axis a shows at time t: 'g', 'a' or 'r'. */
  const lamp = (axis, t) => {
    const u = ((t % 24) + 24) % 24,
      a = u < 9 ? 'g' : u < 11.5 ? 'a' : 'r',
      b = u < 12.5 ? 'r' : u < 20 ? 'g' : u < 22.5 ? 'a' : 'r';
    return axis ? b : a;
  };

  /** Is this point inside a building? For the camera, which must not end up behind a wall. */
  const houses = [MAIN, ...BLOCKS.map((b) => b[1])].map((P) => ({
    P,
    x0: Math.min(...P.map((p) => p[0])),
    x1: Math.max(...P.map((p) => p[0])),
    z0: Math.min(...P.map((p) => p[1])),
    z1: Math.max(...P.map((p) => p[1])),
  }));
  const indoors = (x, z, pad = 0.6) =>
    houses.some((h) => {
      if (x < h.x0 - pad || x > h.x1 + pad || z < h.z0 - pad || z > h.z1 + pad) return false;
      for (const [ox, oz] of [
        [0, 0],
        [pad, 0],
        [-pad, 0],
        [0, pad],
        [0, -pad],
      ]) {
        let c = false;
        const P = h.P,
          px = x + ox,
          pz = z + oz;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > pz !== P[j][1] > pz && px < ((P[j][0] - P[i][0]) * (pz - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
        if (c) return true;
      }
      return false;
    });
  /** Zebra crossings away from the lights: { x, z, ux, uz, w, s }. */
  const zebras = SPOTS.zebra
    .filter((p) => hyp(p[0] - E[0], p[1] - E[1]) > 20)
    .map((p) => {
      const n = near(p[0], p[1]);
      return { x: p[0], z: p[1], ux: n.ux, uz: n.uz, w: n.w, s: n.s };
    });

  // ---------------------------------------------------------------- drawing
  /** Puts the place into the scene of q (see feat_scene.js): all of it is drawn by feat_ubi_look.js. Gives back { lamps, zebra, door } and more. */
  const build = (q, night) => look(made, q, night);

  made = {
    ways,
    by,
    at,
    near,
    out,
    height,
    route,
    lots,
    poles,
    arms,
    lamp,
    zebras,
    indoors,
    build,
    discs,
    pads,
    LOOP,
    adj,
    edges,
    node,
    E,
    SLOPE,
    RAMP,
    bounds: [-78, 150, -92, 140],
  };
  return made;
}
/** A small map from above into a 2D canvas: roads, the building, the lots. Gives back the function that turns metres into pixels. */
export function plan(g, size, W = world()) {
  const k = size / 236,
    cx = 34,
    cz = 22,
    X = (x) => (x - cx) * k + size / 2,
    Z = (z) => (z - cz) * k + size / 2;
  g.clearRect(0, 0, size, size);
  g.fillStyle = 'rgba(30,42,36,.82)';
  g.beginPath();
  g.roundRect?.(0, 0, size, size, 10);
  g.fill();
  g.fillStyle = '#93a0a8';
  g.beginPath();
  MAIN.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))));
  g.fill();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const w of W.ways) {
    if (w.k === 'aisle') continue;
    g.strokeStyle = w.k === 's' || w.k === 'c' ? '#e9d8a0' : '#dfe3e2';
    g.lineWidth = Math.max(1.6, w.w * k);
    g.beginPath();
    w.P.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))));
    g.stroke();
  }
  g.fillStyle = '#e8bf1c';
  for (const p of [W.lots.vert, W.lots.para]) {
    g.beginPath();
    g.arc(X(p.x), Z(p.z), 2.4, 0, 7);
    g.fill();
  }
  return { X, Z, k };
}
import { look } from './feat_ubi_look.js';
