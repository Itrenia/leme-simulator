// How the driving centre at Ubi looks: ground, asphalt exactly where the car may drive, kerbs on its rim, paint, the ramp, the main building,
// the neighbours, fence and gates, lamps, signs, parked training cars. Called by build() of feat_ubi_world.js. Nothing here decides what is road: W.out does.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW, painted } from '../../engine/kit.js';
import { SITE, MAIN, BLOCKS, STREETS, WATER, SPOTS } from './feat_ubi_map.js';
import { car } from '../../features/feat_drive.js';

const hyp = Math.hypot,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  PI = Math.PI;
const CONC = 2,
  PLAS = 1,
  ASPH = 13,
  GRASS = 14,
  GLASS = 10,
  TILE = 11;
const ACC = '#1d6a55',
  ACC2 = '#e8bf1c',
  WHITE = '#f1efe6',
  YEL = '#e8bf1c',
  STEEL = '#8d9496';
const inside = (P, x, z) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};

/** Triangles with their own normals: everything flat, kerbs, walls. One per colour. */
class Soup {
  constructor() {
    this.p = [];
    this.n = [];
  }
  face(a, b, c, nx, ny, nz) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) [b, c] = [c, b];
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    return this;
  }
  tri(a, b, c) {
    return this.face(a, b, c, 0, 1, 0);
  }
  quad(a, b, c, d) {
    return this.tri(a, b, c).tri(a, c, d);
  }
  /** A standing piece over the ground line a to b ([x, z]), from y0 to y1 (y0b to y1b at b), seen from the side (nx, nz). */
  wall(a, b, y0, y1, nx, nz, y0b = y0, y1b = y1) {
    const A = [a[0], y0, a[1]],
      B = [b[0], y0b, b[1]],
      C = [b[0], y1b, b[1]],
      D = [a[0], y1, a[1]];
    this.face(A, B, C, nx, 0, nz);
    return y1 > y0 ? this.face(A, C, D, nx, 0, nz) : this;
  }
  /** A band along points [[x, z]...], w wide, y high, moved off to the left. */
  band(P, w, y, off = 0) {
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        b = P[i + 1],
        L = hyp(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-4) continue;
      const nx = (b[1] - a[1]) / L,
        nz = -(b[0] - a[0]) / L,
        l = off + w / 2,
        r = off - w / 2;
      this.quad(
        [a[0] + nx * l, y, a[1] + nz * l],
        [b[0] + nx * l, y, b[1] + nz * l],
        [b[0] + nx * r, y, b[1] + nz * r],
        [a[0] + nx * r, y, a[1] + nz * r],
      );
    }
    return this;
  }
  /** A many-sided disc that covers the whole circle. */
  disc(x, z, r, y, n = 12) {
    const R = r / Math.cos(PI / n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        b = ((i + 1) / n) * 2 * PI;
      this.tri([x, y, z], [x + Math.cos(a) * R, y, z + Math.sin(a) * R], [x + Math.cos(b) * R, y, z + Math.sin(b) * R]);
    }
    return this;
  }
  /** A lying box: middle, half length along (ux, uz), half width. */
  rect(x, z, ux, uz, hl, hw, y) {
    const c = (i, j) => [x + ux * i * hl + uz * j * hw, y, z + uz * i * hl - ux * j * hw];
    return this.quad(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1));
  }
  poly(P, y) {
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      P.map((p) => new T.Vector2(p[0], p[1])),
      [],
    ))
      this.tri([P[a][0], y, P[a][1]], [P[b][0], y, P[b][1]], [P[c][0], y, P[c][1]]);
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    return g;
  }
}

// ---------------------------------------------------------------- the rim of the road
let RIM = null;
/** W.out again, but it only asks the roads close by: right wherever the road is nearer than 3 m, at least 3 elsewhere. Checked against W.out before it is trusted. */
function quick(W) {
  const { ways, pads, discs, out } = W,
    S = 6,
    m = 3,
    bins = new Map();
  const reg = (x0, x1, z0, z1, f) => {
    for (let i = Math.floor((x0 - m) / S); i <= Math.floor((x1 + m) / S); i++)
      for (let j = Math.floor((z0 - m) / S); j <= Math.floor((z1 + m) / S); j++) {
        const k = i * 4096 + j;
        (bins.get(k) ?? bins.set(k, []).get(k)).push(f);
      }
  };
  for (const w of ways)
    for (let i = 0; i < w.P.length - 1; i++) {
      const ax = w.P[i][0],
        az = w.P[i][1],
        bx = w.P[i + 1][0] - ax,
        bz = w.P[i + 1][1] - az,
        L2 = bx * bx + bz * bz || 1e-9,
        hw = w.hw;
      reg(Math.min(ax, ax + bx) - hw, Math.max(ax, ax + bx) + hw, Math.min(az, az + bz) - hw, Math.max(az, az + bz) + hw, (x, z) => {
        const t = cl(((x - ax) * bx + (z - az) * bz) / L2);
        return hyp(x - ax - bx * t, z - az - bz * t) - hw;
      });
    }
  for (const p of pads) {
    const r = hyp(p.hl, p.hw);
    reg(p.x - r, p.x + r, p.z - r, p.z + r, (x, z) => {
      const dx = x - p.x,
        dz = z - p.z;
      return Math.max(Math.abs(dx * p.ux + dz * p.uz) - p.hl, Math.abs(dx * p.uz - dz * p.ux) - p.hw);
    });
  }
  for (const d of discs) reg(d.x - d.r, d.x + d.r, d.z - d.r, d.z + d.r, (x, z) => hyp(x - d.x, z - d.z) - d.r);
  const fast = (x, z) => {
    const B = bins.get(Math.floor(x / S) * 4096 + Math.floor(z / S));
    let e = 1e9;
    if (B)
      for (const f of B) {
        const v = f(x, z);
        if (v < e) e = v;
      }
    return e;
  };
  let sd = 5;
  for (let i = 0; i < 600; i++) {
    sd = (sd * 16807) % 2147483647;
    const x = -130 + (sd % 2900) / 10;
    sd = (sd * 16807) % 2147483647;
    const z = -100 + (sd % 2500) / 10,
      a = out(x, z),
      b = fast(x, z);
    if (a < 2.9 ? Math.abs(a - b) > 1e-6 : b < 2.9) return out;
  }
  return fast;
}
/** The edge of everything a wheel may stand on, as closed lines [[x, z]...] with the road on the left. Found by asking W.out on a grid. */
function rim(W) {
  if (RIM) return RIM;
  const { ways, pads } = W,
    out = quick(W),
    h = LOW ? 0.5 : 0.4,
    C = 4;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const w of ways)
    for (const p of w.P) {
      x0 = Math.min(x0, p[0] - w.hw);
      x1 = Math.max(x1, p[0] + w.hw);
      z0 = Math.min(z0, p[1] - w.hw);
      z1 = Math.max(z1, p[1] + w.hw);
    }
  for (const p of pads) {
    x0 = Math.min(x0, p.x - 8);
    x1 = Math.max(x1, p.x + 8);
    z0 = Math.min(z0, p.z - 8);
    z1 = Math.max(z1, p.z + 8);
  }
  x0 -= 9.13;
  z0 -= 9.17;
  const NX = Math.ceil((x1 + 9 - x0) / (h * C)) * C + 1,
    NZ = Math.ceil((z1 + 9 - z0) / (h * C)) * C + 1,
    V = new Float32Array(NX * NZ).fill(NaN);
  const val = (i, j) => {
    const k = j * NX + i;
    let v = V[k];
    if (v !== v) v = V[k] = out(x0 + i * h, z0 + j * h) || 1e-6;
    return v;
  };
  const pt = new Map(),
    nb = new Map(),
    link = (a, b) => {
      (nb.get(a) ?? nb.set(a, []).get(a)).push(b);
      (nb.get(b) ?? nb.set(b, []).get(b)).push(a);
    };
  const H = (i, j) => {
    const k = (j * NX + i) * 2;
    if (!pt.has(k)) {
      const a = val(i, j),
        b = val(i + 1, j);
      pt.set(k, [x0 + (i + a / (a - b)) * h, z0 + j * h]);
    }
    return k;
  };
  const U = (i, j) => {
    const k = (j * NX + i) * 2 + 1;
    if (!pt.has(k)) {
      const a = val(i, j),
        b = val(i, j + 1);
      pt.set(k, [x0 + i * h, z0 + (j + a / (a - b)) * h]);
    }
    return k;
  };
  const R = h * C * 0.7072 + h;
  for (let J = 0; J + C < NZ; J += C)
    for (let I = 0; I + C < NX; I += C) {
      if (Math.abs(out(x0 + (I + C / 2) * h, z0 + (J + C / 2) * h)) > R) continue;
      for (let j = J; j < J + C; j++)
        for (let i = I; i < I + C; i++) {
          const m =
            (val(i, j) <= 0 ? 1 : 0) | (val(i + 1, j) <= 0 ? 2 : 0) | (val(i + 1, j + 1) <= 0 ? 4 : 0) | (val(i, j + 1) <= 0 ? 8 : 0);
          if (m === 0 || m === 15) continue;
          const bo = () => H(i, j),
            ri = () => U(i + 1, j),
            to = () => H(i, j + 1),
            le = () => U(i, j);
          if (m === 1 || m === 14) link(le(), bo());
          else if (m === 2 || m === 13) link(bo(), ri());
          else if (m === 3 || m === 12) link(le(), ri());
          else if (m === 4 || m === 11) link(ri(), to());
          else if (m === 6 || m === 9) link(bo(), to());
          else if (m === 7 || m === 8) link(le(), to());
          else if ((m === 5) === out(x0 + (i + 0.5) * h, z0 + (j + 0.5) * h) <= 0) {
            link(le(), to());
            link(bo(), ri());
          } else {
            link(le(), bo());
            link(ri(), to());
          }
        }
    }
  const tol = LOW ? 0.07 : 0.035,
    dp = (P) => {
      const keep = new Uint8Array(P.length),
        st = [[0, P.length - 1]];
      keep[0] = keep[P.length - 1] = 1;
      while (st.length) {
        const [a, b] = st.pop();
        let m = -1,
          md = tol;
        const ax = P[a][0],
          az = P[a][1],
          bx = P[b][0] - ax,
          bz = P[b][1] - az,
          L = hyp(bx, bz);
        for (let i = a + 1; i < b; i++) {
          const d = L > 1e-6 ? Math.abs((P[i][0] - ax) * bz - (P[i][1] - az) * bx) / L : hyp(P[i][0] - ax, P[i][1] - az);
          if (d > md) {
            md = d;
            m = i;
          }
        }
        if (m > 0) {
          keep[m] = 1;
          st.push([a, m], [m, b]);
        }
      }
      return P.filter((_, i) => keep[i]);
    };
  const seen = new Set(),
    loops = [];
  for (const k0 of nb.keys()) {
    if (seen.has(k0)) continue;
    let L = [],
      k = k0,
      prev = -1;
    while (k !== undefined && !seen.has(k)) {
      seen.add(k);
      L.push(pt.get(k));
      const n = nb.get(k),
        nx = n[0] !== prev ? n[0] : n[1];
      prev = k;
      k = nx;
    }
    if (L.length < 8) continue;
    let far = 0,
      fd = 0;
    for (let i = 1; i < L.length; i++) {
      const d = hyp(L[i][0] - L[0][0], L[i][1] - L[0][1]);
      if (d > fd) {
        fd = d;
        far = i;
      }
    }
    L = [...dp(L.slice(0, far + 1)).slice(0, -1), ...dp([...L.slice(far), L[0]]).slice(0, -1)];
    if (L.length < 3) continue;
    let bi = 0,
      bl = 0;
    for (let i = 0; i < L.length; i++) {
      const a = L[i],
        b = L[(i + 1) % L.length],
        d = hyp(b[0] - a[0], b[1] - a[1]);
      if (d > bl) {
        bl = d;
        bi = i;
      }
    }
    const a = L[bi],
      b = L[(bi + 1) % L.length];
    if (out((a[0] + b[0]) / 2 + ((b[1] - a[1]) / bl) * 0.12, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / bl) * 0.12) > 0) L.reverse();
    loops.push(L);
  }
  return (RIM = loops);
}

// ---------------------------------------------------------------- one picture for all boards and signs
const BOARDS = [
  'S COURSE',
  'CRANK COURSE',
  'SLOPE',
  'VERTICAL PARKING',
  'DIRECTIONAL CHANGE',
  'PARALLEL PARKING',
  'EMERGENCY BRAKE',
  'UBI DRIVING CENTRE',
  'CANTEEN',
  'TEST WAITING AREA',
  'GOLDEN POMELO TRADING',
  'TAN & TAN MACHINERY',
  'BLUE HERON FREIGHT',
  'AH SENG TYRE & RIM',
  'ORCHID PRINT WORKS',
  'KOPI KING FOOD HALL',
];
const TILES = ['30', 'noentry', 'L', 'stop', 'giveway', 'zebra', 'P', 'bus', 'disc', 'square', 'oct', 'tri', 'slow', 'hump'];
function atlas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const g = cv.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  BOARDS.forEach((t, i) => {
    const y = i * 64,
      c =
        i === 7 ? ACC : i > 9 ? ['#7a2f2a', '#2b3f5c', '#1f4f6a', '#2a2a2a', '#5a2d6a', '#8a4b12'][i - 10] : i > 7 ? '#3a3f44' : '#14653f';
    g.fillStyle = c;
    g.fillRect(0, y, 512, 64);
    g.strokeStyle = i === 7 ? ACC2 : '#fff';
    g.lineWidth = 3;
    g.strokeRect(5, y + 5, 502, 54);
    g.fillStyle = '#fff';
    let px = 40;
    g.font = `700 ${px}px Archivo, Inter, Arial`;
    while (g.measureText(t).width > 470 && px > 18) g.font = `700 ${--px}px Archivo, Inter, Arial`;
    g.fillText(t, 256, y + 34);
  });
  const disc = (x, y, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    },
    shape = (x, y, P, c) => {
      g.fillStyle = c;
      g.beginPath();
      P.forEach((p, i) => (i ? g.lineTo(x + p[0], y + p[1]) : g.moveTo(x + p[0], y + p[1])));
      g.closePath();
      g.fill();
    },
    oct = (r) => Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) * PI) / 4) * r, Math.sin(((i + 0.5) * PI) / 4) * r]),
    sq = (x, y, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x - 60, y - 60, 120, 120, 12);
      g.fill();
    };
  TILES.forEach((t, i) => {
    const x = 512 + (i % 4) * 128 + 64,
      y = Math.floor(i / 4) * 128 + 64;
    g.font = '700 60px Archivo, Inter, Arial';
    if (t === '30') {
      disc(x, y, 61, '#c8281e');
      disc(x, y, 47, '#fff');
      g.fillStyle = '#111';
      g.fillText('30', x, y + 4);
    } else if (t === 'noentry') {
      disc(x, y, 61, '#fff');
      disc(x, y, 57, '#c8281e');
      g.fillStyle = '#fff';
      g.fillRect(x - 42, y - 11, 84, 22);
    } else if (t === 'L') {
      sq(x, y, '#fff');
      g.fillStyle = '#1c4fa0';
      g.fillRect(x - 54, y - 54, 108, 108);
      g.fillStyle = '#fff';
      g.font = '700 96px Archivo, Inter, Arial';
      g.fillText('L', x, y + 6);
    } else if (t === 'stop') {
      shape(x, y, oct(63), '#fff');
      shape(x, y, oct(58), '#c8281e');
      g.fillStyle = '#fff';
      g.font = '700 38px Archivo, Inter, Arial';
      g.fillText('STOP', x, y + 3);
    } else if (t === 'giveway') {
      shape(
        x,
        y,
        [
          [-62, -54],
          [62, -54],
          [0, 58],
        ],
        '#c8281e',
      );
      shape(
        x,
        y,
        [
          [-40, -41],
          [40, -41],
          [0, 34],
        ],
        '#fff',
      );
    } else if (t === 'zebra') {
      sq(x, y, '#1c4fa0');
      shape(
        x,
        y,
        [
          [-46, 44],
          [46, 44],
          [0, -48],
        ],
        '#fff',
      );
      g.fillStyle = '#111';
      disc(x, y - 14, 8, '#111');
      g.fillRect(x - 5, y - 6, 10, 26);
      g.fillRect(x - 24, y + 28, 48, 7);
      shape(
        x,
        y,
        [
          [-5, 18],
          [-16, 30],
          [-8, 30],
          [0, 22],
          [8, 30],
          [16, 30],
          [5, 18],
        ],
        '#111',
      );
    } else if (t === 'P') {
      sq(x, y, '#1c4fa0');
      g.fillStyle = '#fff';
      g.font = '700 92px Archivo, Inter, Arial';
      g.fillText('P', x, y + 6);
    } else if (t === 'bus') {
      sq(x, y, '#fff');
      g.fillStyle = '#20603f';
      g.fillRect(x - 54, y - 54, 108, 108);
      g.fillStyle = '#fff';
      g.beginPath();
      g.roundRect(x - 40, y - 34, 80, 44, 8);
      g.fill();
      g.fillStyle = '#20603f';
      g.fillRect(x - 32, y - 26, 64, 16);
      disc(x - 24, y + 12, 9, '#fff');
      disc(x + 24, y + 12, 9, '#fff');
      g.fillStyle = '#fff';
      g.font = '700 26px Archivo, Inter, Arial';
      g.fillText('BUS', x, y + 40);
    } else if (t === 'disc') disc(x, y, 61, '#8a9093');
    else if (t === 'square') sq(x, y, '#8a9093');
    else if (t === 'oct') shape(x, y, oct(63), '#8a9093');
    else if (t === 'tri')
      shape(
        x,
        y,
        [
          [-62, -54],
          [62, -54],
          [0, 58],
        ],
        '#8a9093',
      );
    else if (t === 'slow') {
      shape(
        x,
        y,
        [
          [0, -62],
          [62, 0],
          [0, 62],
          [-62, 0],
        ],
        '#111',
      );
      shape(
        x,
        y,
        [
          [0, -56],
          [56, 0],
          [0, 56],
          [-56, 0],
        ],
        '#f2c21a',
      );
      g.fillStyle = '#111';
      g.font = '700 30px Archivo, Inter, Arial';
      g.fillText('SLOW', x, y + 3);
    } else if (t === 'hump') {
      shape(
        x,
        y,
        [
          [0, -62],
          [62, 0],
          [0, 62],
          [-62, 0],
        ],
        '#111',
      );
      shape(
        x,
        y,
        [
          [0, -56],
          [56, 0],
          [0, 56],
          [-56, 0],
        ],
        '#f2c21a',
      );
      g.fillStyle = '#111';
      g.font = '700 26px Archivo, Inter, Arial';
      g.fillText('TEST', x, y - 12);
      g.fillText('AREA', x, y + 16);
    }
  });
  const tx = new T.CanvasTexture(cv);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 4;
  return {
    tx,
    board: (i) => [0, 1 - (i + 1) / 16, 0.5, 1 - i / 16],
    tile: (t) => {
      const i = TILES.indexOf(t),
        c = i % 4,
        r = Math.floor(i / 4);
      return [0.5 + c / 8, 1 - (r + 1) / 8, 0.5 + (c + 1) / 8, 1 - r / 8];
    },
  };
}

// Letters for paint on the road, as strokes on a grid 2 wide and 4 high.
const GLY = {
  S: [[2, 4, 0, 4, 0, 2, 2, 2, 2, 0, 0, 0]],
  L: [[0, 4, 0, 0, 2, 0]],
  O: [[0, 0, 0, 4, 2, 4, 2, 0, 0, 0]],
  W: [[0, 4, 0.5, 0, 1, 2.4, 1.5, 0, 2, 4]],
  T: [
    [0, 4, 2, 4],
    [1, 4, 1, 0],
  ],
  P: [[0, 0, 0, 4, 2, 4, 2, 2, 0, 2]],
  1: [[0.4, 3.1, 1, 4, 1, 0]],
  2: [[0, 4, 2, 4, 2, 2, 0, 2, 0, 0, 2, 0]],
  3: [
    [0, 4, 2, 4, 2, 0, 0, 0],
    [0.5, 2, 2, 2],
  ],
};

/** Puts the place into the scene of q (see feat_scene.js). Gives back the lamps of the lights, the zebra crossings and the door. */
export function look(W, q, night) {
  const { ways, by, at, near, out, lots, poles, arms, discs, pads, LOOP, adj, node, E, SLOPE, RAMP } = W,
    sc = q.sc,
    I = new T.Matrix4(),
    hi = !LOW;
  const rampY = (s) => {
    for (let i = 0; i < RAMP.length - 1; i++)
      if (s >= RAMP[i][0] && s <= RAMP[i + 1][0])
        return RAMP[i][1] + ((RAMP[i + 1][1] - RAMP[i][1]) * (s - RAMP[i][0])) / (RAMP[i + 1][0] - RAMP[i][0]);
    return 0;
  };
  /** Free ground for a thing r wide: never on the asphalt, never closer to it than 0.45 m. */
  const ok = (x, z, r = 0.1) => out(x, z) > r + 0.45;
  let seed = 7,
    seed2 = 99;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rnd2 = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647;
  const SO = new Map(),
    soup = (B, col, kind = 0) => {
      const m = SO.get(B) ?? SO.set(B, new Map()).get(B),
        k = col + '|' + kind;
      return m.get(k) ?? m.set(k, Object.assign(new Soup(), { col, kind })).get(k);
    };
  const mesh = (B, mat, sh = false, order = 0) => {
    B.surface('auto');
    for (const s of SO.get(B)?.values() ?? []) if (s.p.length) B.raw(s.geo(), s.col, I, s.kind);
    if (!B.vn && !B.soup) return null;
    const m = B.mesh(mat, sh);
    m.renderOrder = order;
    sc.add(m);
    return m;
  };
  const lay = (k) => painted({ polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k }, 0.35);
  const G0 = new Build(),
    GP = new Build(),
    GG = new Build(),
    GS = new Build(),
    GR = new Build(),
    GL = new Build(),
    b = new Build(),
    far = new Build(),
    glow = new Build();
  const YG = -0.14,
    YP = -0.11,
    YGR = -0.08,
    YS = -0.045,
    YL = 0.012,
    K = 0.125;
  const WH = soup(GL, WHITE, PLAS),
    YE = soup(GL, YEL, PLAS),
    AS = soup(GR, '#4a4e52', ASPH),
    PV = soup(GS, '#9a968c', TILE),
    lit = (c, dark = c) => (night ? soup(glow, c) : soup(b, dark, GLASS));
  const LIT = ['#c9a868', '#aab6bd', '#d6b97c'],
    PS = LOW ? -6 : -10,
    dirY = (ux, uz) => Math.atan2(-uz, ux);
  // houses that stand on a road are cut back to its edge
  const cut1 = (P, ax, az, nx, nz, d) => {
    const o = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        c = P[(i + 1) % P.length],
        da = (a[0] - ax) * nx + (a[1] - az) * nz - d,
        db = (c[0] - ax) * nx + (c[1] - az) * nz - d;
      if (da >= 0) o.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        o.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
      }
    }
    return o;
  };
  const back = (P, m = 0.9) => {
    let cx = 0,
      cz = 0;
    for (const p of P) {
      cx += p[0] / P.length;
      cz += p[1] / P.length;
    }
    for (const w of ways)
      for (let i = 0; i < w.P.length - 1; i++) {
        const a = w.P[i],
          c = w.P[i + 1],
          L = w.S[i + 1] - w.S[i] || 1,
          ux = (c[0] - a[0]) / L,
          uz = (c[1] - a[1]) / L;
        if (
          !P.some((p) => {
            const t = cl(((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / L);
            return hyp(p[0] - a[0] - ux * L * t, p[1] - a[1] - uz * L * t) < w.hw + m;
          })
        )
          continue;
        let nx = uz,
          nz = -ux;
        if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) {
          nx = -nx;
          nz = -nz;
        }
        P = cut1(P, a[0], a[1], nx, nz, w.hw + m);
      }
    return P;
  };
  const HOUSE = back(MAIN),
    inMain = (x, z) => inside(HOUSE, x, z),
    inSite = (x, z) => inside(SITE, x, z);

  // ---------------------------------------------------------------- ground, streets outside, water, lawn
  soup(G0, '#b3b0a5', CONC).disc(20, 10, 560, YG, 40);
  {
    const st = soup(GS, '#55595c', ASPH),
      pv = soup(GP, '#c9c5b7', CONC),
      ln = soup(GL, '#e4e2d8', PLAS),
      cx = 34,
      cz = 22,
      SEG = [];
    for (const [w, P] of STREETS) for (let i = 0; i < P.length - 1; i++) SEG.push([P[i], P[i + 1], w, P]);
    const dseg = (x, z, a, c) => {
      const bx = c[0] - a[0],
        bz = c[1] - a[1],
        t = cl(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1e-9));
      return hyp(x - a[0] - bx * t, z - a[1] - bz * t);
    };
    for (const [w, P] of STREETS) {
      st.band(P, w, YS);
      for (const p of P.slice(1, -1)) st.disc(p[0], p[1], w / 2, YS, 8);
      for (const s of [1, -1]) pv.band(P, 2.6, YP, s * (w / 2 + 1.25));
      if (w < 6) continue;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i],
          c = P[i + 1],
          L = hyp(c[0] - a[0], c[1] - a[1]),
          ux = (c[0] - a[0]) / L,
          uz = (c[1] - a[1]) / L;
        if (hyp((a[0] + c[0]) / 2 - cx, (a[1] + c[1]) / 2 - cz) > (LOW ? 230 : 330) + L / 2) continue;
        for (let s = 2; s + 3 < L; s += 9) {
          const x = a[0] + ux * (s + 1.5),
            z = a[1] + uz * (s + 1.5);
          if (
            hyp(x - cx, z - cz) > (LOW ? 230 : 330) ||
            out(x, z) < 1 ||
            SEG.some((q) => q[3] !== P && dseg(x, z, q[0], q[1]) < q[2] / 2 + w / 2 + 0.5)
          )
            continue;
          for (const o of w > 9 ? [-w / 4, 0, w / 4] : [0])
            ln.rect(x + uz * o, z - ux * o, ux, uz, o || w <= 9 ? 1.5 : 4.5, 0.07, YS + 0.012);
        }
      }
    }
    for (const P of WATER) if (P.length > 2 && hyp(P[0][0] - P[1][0], P[0][1] - P[1][1]) > 1) soup(GG, '#5f8f95', GLASS).poly(P, YGR);
    soup(GG, '#7f9a58', GRASS).poly(SITE, YGR);
  }

  // ---------------------------------------------------------------- asphalt: exactly where W.out is not above 0
  const dn = (r) => cl(Math.round(r * (LOW ? 3.4 : 6)), 8, LOW ? 16 : 32);
  for (const w of ways) {
    if (w === SLOPE) {
      AS.band([at(w, 0), at(w, RAMP[0][0])], w.w, 0)
        .band([at(w, RAMP.at(-1)[0]), at(w, w.L)], w.w, 0)
        .disc(w.P[0][0], w.P[0][1], w.hw, 0, dn(w.hw))
        .disc(w.P.at(-1)[0], w.P.at(-1)[1], w.hw, 0, dn(w.hw));
      continue;
    }
    AS.band(w.P, w.w, 0);
    for (const p of w.P) AS.disc(p[0], p[1], w.hw, 0, dn(w.hw));
  }
  for (const p of pads) AS.rect(p.x, p.z, p.ux, p.uz, p.hl, p.hw, 0);
  for (const d of discs) AS.disc(d.x, d.z, d.r, 0, dn(d.r));

  // kerbs: the rim of that, 20 cm wide. Black and white at the courses, which also get a yellow line
  {
    const KG = soup(GR, '#c9c5b6', CONC),
      KW = soup(GR, '#ecebe4', CONC),
      KB = soup(GR, '#2b2d30', CONC),
      R0 = RAMP[0][0],
      R1 = RAMP.at(-1)[0],
      lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t],
      add = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
    for (const L of rim(W)) {
      const n = L.length,
        NO = [];
      let stripe = 0;
      for (let i = 0; i < n; i++) {
        const a = L[(i + n - 1) % n],
          p = L[i],
          c = L[(i + 1) % n],
          l1 = hyp(p[0] - a[0], p[1] - a[1]) || 1,
          l2 = hyp(c[0] - p[0], c[1] - p[1]) || 1,
          n1x = -(p[1] - a[1]) / l1,
          n1z = (p[0] - a[0]) / l1,
          n2x = -(c[1] - p[1]) / l2,
          n2z = (c[0] - p[0]) / l2;
        let mx = n1x + n2x,
          mz = n1z + n2z;
        const ml = hyp(mx, mz) || 1;
        mx /= ml;
        mz /= ml;
        const k = 1 / Math.max(0.5, mx * n1x + mz * n1z);
        NO.push([mx * k, mz * k]);
      }
      for (let i = 0; i < n; i++) {
        const a = L[i],
          c = L[(i + 1) % n],
          len = hyp(c[0] - a[0], c[1] - a[1]);
        if (len < 1e-3) continue;
        const ex = -(c[1] - a[1]) / len,
          ez = (c[0] - a[0]) / len,
          m = lerp(a, c, 0.5),
          nq = near(m[0], m[1]),
          course = /^(s|c|dir)$/.test(nq.w.k),
          slope = nq.w === SLOPE,
          pcs = course || slope ? Math.max(1, Math.round(len / (LOW ? 1.5 : 0.75))) : 1;
        for (let j = 0; j < pcs; j++) {
          const A = lerp(a, c, j / pcs),
            B = lerp(a, c, (j + 1) / pcs),
            NA = lerp(NO[i], NO[(i + 1) % n], j / pcs),
            NB = lerp(NO[i], NO[(i + 1) % n], (j + 1) / pcs);
          AS.quad(
            [A[0], 0, A[1]],
            [B[0], 0, B[1]],
            [B[0] - NB[0] * 0.35, 0, B[1] - NB[1] * 0.35],
            [A[0] - NA[0] * 0.35, 0, A[1] - NA[1] * 0.35],
          );
          if (slope) {
            const s = near((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (x) => x === SLOPE).s;
            if (s > R0 - 0.3 && s < R1 + 0.3) continue;
          }
          const col = course ? (stripe++ & 1 ? KW : KB) : KG,
            A2 = add(A, NA, 0.2),
            B2 = add(B, NB, 0.2);
          col
            .quad([A[0], K, A[1]], [B[0], K, B[1]], [B2[0], K, B2[1]], [A2[0], K, A2[1]])
            .wall(A, B, 0, K, -ex, -ez)
            .wall(A2, B2, -0.12, K, ex, ez);
          if (hi && !course && nq.w.k === 'road' && len > 1.2)
            YE.quad(
              [A[0] - NA[0] * 0.24, YL, A[1] - NA[1] * 0.24],
              [B[0] - NB[0] * 0.24, YL, B[1] - NB[1] * 0.24],
              [B[0] - NB[0] * 0.33, YL, B[1] - NB[1] * 0.33],
              [A[0] - NA[0] * 0.33, YL, A[1] - NA[1] * 0.33],
            );
          if (course)
            YE.quad(
              [A[0] - NA[0] * 0.16, YL, A[1] - NA[1] * 0.16],
              [B[0] - NB[0] * 0.16, YL, B[1] - NB[1] * 0.16],
              [B[0] - NB[0] * 0.27, YL, B[1] - NB[1] * 0.27],
              [A[0] - NA[0] * 0.27, YL, A[1] - NA[1] * 0.27],
            );
        }
      }
    }
  }

  // ---------------------------------------------------------------- paint
  const stroke = (col, P, wd, y = YL) => {
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        c = P[i + 1],
        L = hyp(c[0] - a[0], c[1] - a[1]) || 1,
        ex = (((c[0] - a[0]) / L) * wd) / 2,
        ez = (((c[1] - a[1]) / L) * wd) / 2;
      col.band(
        [
          [a[0] - ex, a[1] - ez],
          [c[0] + ex, c[1] + ez],
        ],
        wd,
        y,
      );
    }
  };
  /** A word on the road, read by somebody who drives along (tx, tz); x, z is its middle. */
  const word = (t, x, z, tx, tz, col = WH, Hh = 2.6, Wd = 0.5) => {
    const gap = Wd * 0.42,
      full = t.length * Wd + (t.length - 1) * gap,
      rx = -tz,
      rz = tx;
    [...t].forEach((ch, i) => {
      const x0 = -full / 2 + i * (Wd + gap);
      for (const st of GLY[ch] ?? []) {
        const P = [];
        for (let k = 0; k < st.length; k += 2) {
          const r = x0 + (st[k] / 2) * Wd,
            f = (st[k + 1] / 4 - 0.5) * Hh;
          P.push([x + rx * r + tx * f, z + rz * r + tz * f]);
        }
        stroke(col, P, 0.13);
      }
    });
  };
  /** An arrow on the road for somebody who drives along (tx, tz), its tail at x, z. kind: letters of S(traight), L(eft), R(ight). */
  const arrow = (x, z, tx, tz, kind) => {
    const lx = tz,
      lz = -tx,
      M = (u, v) => [x + tx * u + lx * v, YL, z + tz * u + lz * v],
      st = kind.includes('S'),
      top = st ? 3.2 : 1.9;
    WH.quad(M(0, -0.09), M(top, -0.09), M(top, 0.09), M(0, 0.09));
    if (st) WH.tri(M(3.2, -0.42), M(3.2, 0.42), M(4.6, 0));
    for (const [c, g] of [
      ['L', 1],
      ['R', -1],
    ])
      if (kind.includes(c)) {
        const a = M(1.7, 0),
          e = M(2.5, g * 0.8);
        stroke(
          WH,
          [
            [a[0], a[2]],
            [e[0], e[2]],
          ],
          0.18,
        );
        WH.tri(M(1.9, g * 0.8), M(3.1, g * 0.8), M(2.5, g * 1.6));
      }
  };
  const block = [[E[0], E[1], 13.2]],
    blocked = (x, z) => block.some((c) => hyp(x - c[0], z - c[1]) < c[2]);
  const zebra = SPOTS.zebra
    .filter((p) => hyp(p[0] - E[0], p[1] - E[1]) > 20)
    .map((p) => {
      const n = near(p[0], p[1]);
      block.push([p[0], p[1], 2.4]);
      return { x: p[0], z: p[1], ux: n.ux, uz: n.uz, w: n.w, s: n.s };
    });
  const piece = (w, off, a, c, col, wd) => {
    const P = [at(w, a, off)];
    for (let i = 1; i < w.P.length - 1; i++)
      if (w.S[i] > a + 0.05 && w.S[i] < c - 0.05) P.push(at(w, w.S[i] - 1e-3, off), at(w, w.S[i] + 1e-3, off));
    P.push(at(w, c, off));
    col.band(P, wd, YL);
  };
  /** A line along a way, off to the left; it stops wherever another road, a junction or a crossing is. on and gap make dashes. */
  const line = (w, off, on = 0, gap = 0, col = WH, wd = 0.12) => {
    const runs = [];
    let run = null;
    for (let s = 0; s <= w.L + 1e-6; s += 0.5) {
      const p = at(w, s, off),
        free = out(p[0], p[1], w) > 0.45 && !blocked(p[0], p[1]) && !(w === SLOPE && s > RAMP[0][0] - 0.2 && s < RAMP.at(-1)[0] + 0.2);
      if (free) (run ??= [s, s])[1] = s;
      else if (run) {
        runs.push(run);
        run = null;
      }
    }
    if (run) runs.push(run);
    for (const [a, c] of runs) {
      if (c - a < 2) continue;
      if (!on) piece(w, off, a, c, col, wd);
      else for (let s = a + gap / 2; s + on <= c; s += on + gap) piece(w, off, s, s + on, col, wd);
    }
  };
  for (const w of ways) {
    if (w.k !== 'road' && w.k !== 'slope') continue;
    if (w.w > 11) {
      line(w, 0.11);
      line(w, -0.11);
      line(w, 3.1, 2, 4);
      line(w, -3.1, 2, 4);
    } else if (w.w > 8) {
      line(w, 1.55);
      line(w, -1.55, 2, 4);
    } else if (w.w > 5) w.o ? line(w, 0, 1.2, 4.8) : line(w, 0, 2.4, 3.6);
  }
  // the crossroads with the lights: stop lines, crossings between two lines, arrows, a yellow box
  for (const a of arms) {
    const nx = a.uz,
      nz = -a.ux,
      hw = a.w.hw,
      P = (d, k) => [a.x + a.ux * d + nx * k, a.z + a.uz * d + nz * k];
    WH.band([P(0, 0.2), P(0, hw - 0.15)], 0.3, YL);
    for (const d of [1.1, 3.4]) WH.band([P(d, -hw + 0.15), P(d, hw - 0.15)], 0.2, YL);
    for (const [k, t] of [
      [4.65, 'SL'],
      [1.55, 'SR'],
    ]) {
      const p = P(-9.5, k);
      arrow(p[0], p[1], a.ux, a.uz, t);
      if (hi) {
        const p2 = P(-30, k);
        if (out(p2[0], p2[1], a.w) > 1.5 && !blocked(p2[0], p2[1])) arrow(p2[0], p2[1], a.ux, a.uz, t);
      }
    }
  }
  {
    const a = arms[0],
      h = a.w.hw,
      M = (u, v) => [E[0] + a.ux * u + a.uz * v, E[1] + a.uz * u - a.ux * v];
    stroke(YE, [M(-h, -h), M(h, -h), M(h, h), M(-h, h), M(-h, -h)], 0.15);
    for (let c = -2 * h + 2.48; c < 2 * h - 1; c += 2.48) {
      const u0 = Math.max(-h, -h - c),
        u1 = Math.min(h, h - c);
      YE.band([M(u0, u0 + c), M(u1, u1 + c)], 0.1, YL).band([M(u0, -u0 - c), M(u1, -u1 - c)], 0.1, YL);
    }
  }
  // zebra crossings away from the lights: stripes, zigzags before them, SLOW, a paved spot on each side
  for (const zb of zebra) {
    const w = zb.w,
      hw = w.hw,
      lx = zb.uz,
      lz = -zb.ux;
    for (let k = -hw + 0.45; k < hw - 0.2; k += 1.1)
      WH.band(
        [
          [zb.x + lx * k - zb.ux * 1.5, zb.z + lz * k - zb.uz * 1.5],
          [zb.x + lx * k + zb.ux * 1.5, zb.z + lz * k + zb.uz * 1.5],
        ],
        0.55,
        YL,
      );
    for (const f of [1, -1]) {
      for (const o of [hw - 0.45, -(hw - 0.45)]) {
        const P = [];
        for (let k = 0; k <= 12; k++) {
          const p = at(w, zb.s + f * (2.4 + k * 0.75), o + (k & 1 ? 0.14 : -0.14));
          if (out(p[0], p[1], w) < 0.5) break;
          P.push(p);
        }
        if (P.length > 1) stroke(WH, P, 0.1);
      }
      WH.band(
        [at(w, zb.s + f * 2.1, -hw + 0.3), at(w, zb.s + f * 2.1, hw - 0.3)].map((p) => [p[0], p[1]]),
        0.2,
        YL,
      );
      if (w.o && f < 0) continue;
      const o = w.o ? 0 : (f * hw) / 2,
        p = at(w, zb.s - f * 15, o);
      if (out(p[0], p[1], w) > 1) word('SLOW', p[0], p[1], zb.ux * f, zb.uz * f);
      const sx = zb.x + lx * f * (hw + 1.15),
        sz = zb.z + lz * f * (hw + 1.15);
      PV.rect(sx, sz, zb.ux, zb.uz, 1.7, 0.85, YS);
      soup(GL, '#d9a514', PLAS).rect(zb.x + lx * f * (hw + 0.62), zb.z + lz * f * (hw + 0.62), zb.ux, zb.uz, 1.4, 0.2, YS + 0.012);
    }
  }
  // where a small road meets a big one: a line to wait at, STOP or a give-way triangle; no entry at the wrong end of one-way roads
  const stops = [],
    noEntry = [],
    nE = node(...E);
  for (const [n, list] of adj) {
    if (list.length < 3 || n === nE || list.some((k) => k.e.w.k === 'aisle')) continue;
    const A = list.map((k) => {
      const w = k.e.w,
        a = k.f === 1,
        i = a ? k.e.i0 : k.e.i1,
        j = a ? i + 1 : i - 1,
        L = hyp(w.P[j][0] - w.P[i][0], w.P[j][1] - w.P[i][1]) || 1;
      return {
        w,
        a,
        ux: (w.P[j][0] - w.P[i][0]) / L,
        uz: (w.P[j][1] - w.P[i][1]) / L,
        s: w.S[i],
        f: a ? 1 : -1,
        arrives: !a || !w.o,
        leaves: a || !w.o,
      };
    });
    let best = null;
    for (let i = 0; i < A.length; i++)
      for (let j = i + 1; j < A.length; j++) {
        const d = -(A[i].ux * A[j].ux + A[i].uz * A[j].uz);
        if (d < 0.8) continue;
        const v = d + (A[i].w.w + A[j].w.w) * 0.2 + (A[i].w === A[j].w ? 0.3 : 0);
        if (!best || v > best.v) best = { i, j, v };
      }
    for (const [idx, m] of A.entries()) {
      const w = m.w,
        hw = w.hw;
      let d = 1;
      for (; d < 16; d += 0.25) {
        const s = m.s + m.f * d;
        if (
          [0, hw - 0.4, -(hw - 0.4)].every((o) => {
            const p = at(w, s, o);
            return out(p[0], p[1], w) > 0.3;
          })
        )
          break;
      }
      if (d >= 16 || d > w.L - 3) continue;
      if (!m.leaves)
        for (const sd of hi ? [1, -1] : [1]) {
          const p = at(w, m.s + m.f * (d + 0.5), sd * (hw + 0.85));
          noEntry.push([p[0], p[1], -m.ux, -m.uz]);
        }
      if (!best || idx === best.i || idx === best.j || !m.arrives) continue;
      const big = Math.max(A[best.i].w.w, A[best.j].w.w) > 9,
        sL = m.s + m.f * (d + 0.35),
        sg = m.a ? -1 : 1,
        o0 = w.o ? -(hw - 0.2) : sg * 0.2,
        o1 = w.o ? hw - 0.2 : sg * (hw - 0.2),
        mid = (o0 + o1) / 2,
        tx = -m.ux,
        tz = -m.uz,
        P = (dd, o) => {
          const p = at(w, m.s + m.f * dd, o);
          return [p[0], p[1]];
        };
      if (big) {
        WH.band([P(d + 0.35, o0), P(d + 0.35, o1)], 0.3, YL);
        if (w.L > d + 9) {
          const p = P(d + 3.4, mid);
          word('STOP', p[0], p[1], tx, tz, WH, 2.6, Math.min(0.5, (Math.abs(o1 - o0) - 0.5) / 5.3));
        }
        const p = at(w, sL, sg * (hw + 0.9));
        stops.push([p[0], p[1], m.ux, m.uz]);
      } else {
        const n2 = Math.max(2, Math.round(Math.abs(o1 - o0) / 0.9));
        for (let k = 0; k < n2; k++)
          for (const dd of [0.3, 0.75])
            WH.band([P(d + dd, o0 + ((o1 - o0) * (k + 0.2)) / n2), P(d + dd, o0 + ((o1 - o0) * (k + 0.8)) / n2)], 0.2, YL);
        if (w.L > d + 8) {
          const a = P(d + 4.4, mid),
            l = P(d + 1.7, mid - 0.7),
            r = P(d + 1.7, mid + 0.7);
          stroke(WH, [a, l, r, a], 0.14);
        }
      }
    }
  }
  // the lots: a white frame, a number; the bay of the directional change: a yellow frame
  {
    const frame = (p, col, wd = 0.1) => {
      const c = (i, j) => [
        p.x + p.ux * i * (p.hl - 0.08) + p.uz * j * (p.hw - 0.08),
        p.z + p.uz * i * (p.hl - 0.08) - p.ux * j * (p.hw - 0.08),
      ];
      stroke(col, [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1), c(-1, -1)], wd);
    };
    frame(lots.vert, WH);
    frame(lots.para, WH);
    frame(lots.dir, YE, 0.12);
    word('1', lots.vert.x, lots.vert.z, -lots.vert.nose[0], -lots.vert.nose[1], WH, 1.6, 0.5);
    word('2', lots.para.x, lots.para.z, lots.para.nose[0], lots.para.nose[1], WH, 1.6, 0.5);
    const D = by['2529'];
    YE.band([at(D, lots.dir.line, -D.hw + 0.2), at(D, lots.dir.line, D.hw - 0.2)], 0.25, YL);
  }

  // ---------------------------------------------------------------- things that stand
  // the ramp: a wedge as wide as its road, a low wall in yellow and black on each side, the two yellow lines of the stop box on the way up
  {
    const w = SLOPE,
      hw = w.hw,
      top = soup(b, '#565a5e', ASPH),
      side = soup(b, '#bdb9ac', CONC),
      P = (s, o) => {
        const a = at(w, s, o);
        return [a[0], a[1]];
      },
      u = at(w, 1),
      R0 = RAMP[0][0],
      R1 = RAMP.at(-1)[0];
    for (let i = 0; i < RAMP.length - 1; i++) {
      const [s0, y0] = RAMP[i],
        [s1, y1] = RAMP[i + 1],
        ds = s1 - s0,
        dy = y1 - y0,
        l = hyp(ds, dy),
        a = P(s0, hw),
        c = P(s1, hw),
        d = P(s1, -hw),
        e = P(s0, -hw),
        n = [(-u[2] * dy) / l, ds / l, (-u[3] * dy) / l];
      top.face([a[0], y0, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], ...n).face([a[0], y0, a[1]], [d[0], y1, d[1]], [e[0], y0, e[1]], ...n);
      for (const sd of [1, -1])
        side.wall(P(s0, sd * (hw + 0.2)), P(s1, sd * (hw + 0.2)), -0.12, y0 + 0.16, u[3] * sd, -u[2] * sd, -0.12, y1 + 0.16);
    }
    const st = LOW ? 2.9 : 1.45;
    for (const sd of [1, -1]) {
      let k = 0;
      for (let s = R0; s < R1 - 0.01; s += st, k++) {
        const s1 = Math.min(R1, s + st),
          c = soup(b, k & 1 ? '#26282a' : YEL, CONC),
          y0 = rampY(s) + 0.16,
          y1 = rampY(s1) + 0.16,
          a = P(s, sd * hw),
          e = P(s1, sd * hw),
          a2 = P(s, sd * (hw + 0.2)),
          e2 = P(s1, sd * (hw + 0.2));
        c.quad([a[0], y0, a[1]], [e[0], y1, e[1]], [e2[0], y1, e2[1]], [a2[0], y0, a2[1]]).wall(
          a,
          e,
          y0 - 0.16,
          y0,
          -u[3] * sd,
          u[2] * sd,
          y1 - 0.16,
          y1,
        );
      }
      for (const s of [R0, R1])
        side.wall(P(s, sd * hw), P(s, sd * (hw + 0.2)), -0.12, 0.16, s === R0 ? -u[2] : u[2], s === R0 ? -u[3] : u[3]);
    }
    for (const s0 of [14, 19]) {
      const a = P(s0, hw - 0.3),
        e = P(s0, -hw + 0.3),
        a2 = P(s0 + 0.3, hw - 0.3),
        e2 = P(s0 + 0.3, -hw + 0.3),
        y = rampY(s0) + 0.015,
        y2 = rampY(s0 + 0.3) + 0.015;
      YE.quad([a[0], y, a[1]], [e[0], y, e[1]], [e2[0], y2, e2[1]], [a2[0], y2, a2[1]]);
    }
    for (const o of [hw - 0.25, -hw + 0.25])
      for (let i = 0; i < RAMP.length - 1; i++) {
        const [s0, y0] = RAMP[i],
          [s1, y1] = RAMP[i + 1],
          a = P(s0, o - 0.05),
          c = P(s1, o - 0.05),
          d = P(s1, o + 0.05),
          e = P(s0, o + 0.05);
        WH.quad([a[0], y0 + 0.015, a[1]], [c[0], y1 + 0.015, c[1]], [d[0], y1 + 0.015, d[1]], [e[0], y0 + 0.015, e[1]]);
      }
  }

  /** A house from its outline: walls in bands of wall and window, a flat roof. Windows that are lit at night glow. */
  const tower = (
    B,
    P,
    h,
    { wall = '#d9d3c5', glass = '#3c5560', fh = 3.6, base = 1.1, win = 1.7, trim = null, roof = '#a39f96', lights = 0.3 } = {},
  ) => {
    let ar = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        c = P[(i + 1) % P.length];
      ar += a[0] * c[1] - c[0] * a[1];
    }
    const sg = ar > 0 ? 1 : -1,
      WL = soup(B, wall, PLAS),
      GLS = soup(B, glass, GLASS),
      TR = trim ? soup(B, trim, PLAS) : WL;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        c = P[(i + 1) % P.length],
        L = hyp(c[0] - a[0], c[1] - a[1]);
      if (L < 0.05) continue;
      const nx = ((c[1] - a[1]) / L) * sg,
        nz = (-(c[0] - a[0]) / L) * sg;
      if (L < 2.5) {
        WL.wall(a, c, 0, h, nx, nz);
        continue;
      }
      WL.wall(a, c, -0.1, base, nx, nz);
      let y = base;
      const ht = h - 0.5;
      while (y + win + 0.4 <= ht) {
        const bays = night ? Math.max(1, Math.round(L / (LOW ? 6.5 : 4.6))) : 1;
        for (let k = 0; k < bays; k++)
          (night && rnd2() < lights ? soup(glow, LIT[Math.floor(rnd2() * 3)]) : GLS).wall(
            [a[0] + ((c[0] - a[0]) * k) / bays, a[1] + ((c[1] - a[1]) * k) / bays],
            [a[0] + ((c[0] - a[0]) * (k + 1)) / bays, a[1] + ((c[1] - a[1]) * (k + 1)) / bays],
            y,
            y + win,
            nx,
            nz,
          );
        const y2 = Math.min(ht, y + fh);
        WL.wall(a, c, y + win, y2, nx, nz);
        y = y2;
      }
      if (ht > y) WL.wall(a, c, y, ht, nx, nz);
      TR.wall(a, c, ht, h + 0.45, nx, nz);
      if (hi) TR.wall(a, c, h, h + 0.45, -nx, -nz);
    }
    soup(B, roof, CONC).poly(P, h);
  };

  // the main building: two floors, a walk under a roof along its front and across to the zebra, doors, the canteen in the corner
  b.surface('auto');
  tower(b, HOUSE, 8.6, { wall: '#e9e5da', fh: 3.9, base: 0.9, win: 2.3, trim: ACC, lights: 0.55 });
  const top = Math.min(...MAIN.map((p) => p[1])),
    mx = MAIN.filter((p) => p[1] < top + 3).map((p) => p[0]),
    door = [(Math.min(...mx) + Math.max(...mx)) / 2, top],
    signs = { p: [], u: [] },
    AT = atlas();
  /** A picture from the atlas standing upright: middle x, y, z, seen from the side (fx, fz), w wide, h high. */
  const face = (uv, x, y, z, fx, fz, w, h) => {
    const rx = (fz * w) / 2,
      rz = (-fx * w) / 2;
    signs.p.push(
      x - rx,
      y - h / 2,
      z - rz,
      x + rx,
      y - h / 2,
      z + rz,
      x + rx,
      y + h / 2,
      z + rz,
      x - rx,
      y - h / 2,
      z - rz,
      x + rx,
      y + h / 2,
      z + rz,
      x - rx,
      y + h / 2,
      z - rz,
    );
    signs.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[1], uv[2], uv[3], uv[0], uv[3]);
  };
  /** A round or square sign on a post, seen from (fx, fz). */
  const sign = (t, x, z, fx, fz, y = 2.15, s = 0.7, bk = 'disc') => {
    if (!ok(x, z, 0.06)) return false;
    b.surface('metal').cyl(STEEL, x, 0, z, 0.035, y + s / 2 - 0.05, 0.035, PS);
    face(AT.tile(t), x + fx * 0.045, y, z + fz * 0.045, fx, fz, s, s);
    face(AT.tile(bk), x - fx * 0.045, y, z - fz * 0.045, -fx, -fz, s, s);
    return true;
  };
  /** A board with words on two posts, read from both sides; (fx, fz) is one of the two. */
  const board = (i, x, z, fx, fz, w = 3.6, y = 2.35) => {
    const h = w / 8,
      rx = fz,
      rz = -fx,
      p1 = [x - rx * (w / 2 - 0.12), z - rz * (w / 2 - 0.12)],
      p2 = [x + rx * (w / 2 - 0.12), z + rz * (w / 2 - 0.12)];
    if (!ok(...p1, 0.06) || !ok(...p2, 0.06) || !ok(x, z, 0.06)) return false;
    b.surface('metal');
    for (const p of [p1, p2]) b.cyl(STEEL, p[0], 0, p[1], 0.05, y + h / 2, 0.05, PS);
    b.box('#2b2f33', x, y - h / 2 - 0.03, z, w + 0.06, h + 0.06, 0.05, dirY(rx, rz), 0, 0, 0);
    for (const f of [1, -1]) face(AT.board(i), x + fx * f * 0.04, y, z + fz * f * 0.04, fx * f, fz * f, w, h);
    return true;
  };
  {
    const fz = (x) => 47.7 - ((x - 35.7) / 37.5) * 0.4,
      CR = '#e9e5da';
    // paving in front, in the corner, behind for the cars, and at the south-east crossing
    PV.quad([8.5, YS, 41.5], [83.5, YS, 40.5], [83.5, YS, 50.2], [8.5, YS, 50.2]).quad(
      [28, YS, 49],
      [36, YS, 49],
      [36, YS, 55.4],
      [28, YS, 55.4],
    );
    b.surface('metal')
      .box(ACC, 53, 3.25, 46.35, 41.6, 0.14, 2.7, 0, 0, 0, 0)
      .box('#f4f1e8', 53, 3.05, 46.35, 41.4, 0.2, 2.5, 0, 0, 0, 0)
      .box(ACC, 30.6, 2.95, 50.1, 3.3, 0.14, 10.2, 0, 0, 0, 0)
      .box('#f4f1e8', 30.6, 2.78, 50.1, 3.1, 0.17, 10.0, 0, 0, 0, 0);
    for (let x = 33.4; x < 74; x += hi ? 5 : 8) if (ok(x, 45.4, 0.15)) b.cyl('#d9d6cc', x, 0, 45.4, 0.1, 3.05, 0.1, PS);
    for (const z of hi ? [45.5, 48.6, 51.7, 54.6] : [45.5, 50, 54.6])
      for (const x of [29.2, 32.0]) if (ok(x, z, 0.15)) b.cyl('#d9d6cc', x, 0, z, 0.1, 2.78, 0.1, PS);
    // the doors, under the big name
    const dz = fz(door[0]);
    b.surface('metal').box('#2b2f33', door[0], 0, dz - 0.07, 4.2, 2.85, 0.14, 0, 0, 0, 0);
    for (const k of [-1, 1])
      lit('#f6e2a8', '#4b6672').wall([door[0] + k * 0.08, dz - 0.15], [door[0] + k * 1.95, dz - 0.15], 0.12, 2.6, 0, -1);
    b.box(ACC, door[0], 2.85, dz - 0.3, 4.6, 0.2, 0.6, 0, 0, 0, 0);
    for (const k of [-1, 1]) b.box('#c9cdd0', door[0] + k * 0.35, 0.95, dz - 0.19, 0.05, 0.6, 0.05, 0, 0, 0, 0);
    face(AT.board(7), 54.5, 6.55, fz(54.5) - 0.14, 0, -1, 14, 1.75);
    b.box('#16382f', 54.5, 5.6, fz(54.5) - 0.07, 14.3, 1.9, 0.1, 0, 0, 0, 0);
    face(AT.board(9), 64.5, 2.55, fz(64.5) - 0.07, 0, -1, 3.6, 0.45);
    face(AT.board(8), 31.95, 3.6, 54.9, 0, -1, 4.4, 0.55);
    // benches, a drinks machine, bins, a notice board
    b.surface('timber');
    for (const x of hi ? [60.5, 63.5, 66.5, 69.5, 40, 50] : [62, 66]) {
      b.box('#8a6a45', x, 0.4, fz(x) - 0.5, 2.2, 0.06, 0.42, 0, 0, 0, 0);
      b.surface('metal');
      for (const k of [-0.9, 0.9]) b.box('#4a4f53', x + k, 0, fz(x) - 0.5, 0.06, 0.4, 0.38, 0, 0, 0, 0);
      b.surface('timber');
    }
    b.surface('metal').box('#1f6f8a', 38.2, 0, fz(38.2) - 0.45, 1.0, 1.9, 0.75, 0, 0, 0, 0);
    lit('#d8f3ff', '#9cc4d4').wall([37.8, fz(38.2) - 0.84], [38.6, fz(38.2) - 0.84], 0.7, 1.7, 0, -1);
    for (const x of [43, 57.5, 71.5]) b.surface('metal').cyl('#3f6b52', x, 0, fz(x) - 0.42, 0.24, 0.8, 0.26, PS);
    b.box('#5a4630', 47.6, 1.0, fz(49.4) - 0.1, 2.4, 1.3, 0.08, 0, 0, 0, 0).box(
      '#e6e0cf',
      47.6,
      1.08,
      fz(49.4) - 0.15,
      2.2,
      1.14,
      0.03,
      0,
      0,
      0,
      0,
    );
    // the canteen corner: doors, tables and stools
    b.surface('metal').box('#2b2f33', 33.9, 0, 54.9, 3.0, 2.6, 0.14, 0, 0, 0, 0);
    lit('#f6e2a8', '#4b6672').wall([32.55, 54.8], [35.25, 54.8], 0.12, 2.4, 0, -1);
    for (const [x, z] of [
      [33.6, 50.7],
      [34.4, 52.8],
    ]) {
      b.surface('metal')
        .cyl('#d9d6cc', x, 0, z, 0.05, 0.72, 0.05, PS)
        .cyl('#b9483a', x, 0.72, z, 0.5, 0.04, 0.5, LOW ? -8 : -16);
      if (hi)
        for (let k = 0; k < 4; k++)
          b.cyl('#e0dccf', x + Math.cos(k * 1.571 + 0.6) * 0.78, 0, z + Math.sin(k * 1.571 + 0.6) * 0.78, 0.15, 0.44, 0.15, -8);
    }
    // the roof: the plant, a stair head, a tank
    b.surface('metal');
    for (const [x, z, w, h, d, c] of [
      [20, 62, 6, 1.5, 3.4, '#b9bcbb'],
      [50, 61, 5, 2.6, 4, CR],
      [61, 66.5, 3, 1.3, 3, '#b9bcbb'],
      [41, 66, 8, 0.9, 2.2, '#9da3a4'],
      [69, 53, 2.4, 2.1, 2.4, '#c8cbc9'],
    ])
      if (inMain(x, z)) b.box(c, x, 8.6, z, w, h, d, 0, 0, 0, 0);
    if (hi)
      for (let i = 0; i < HOUSE.length; i++) {
        const a = HOUSE[i],
          c = HOUSE[(i + 1) % HOUSE.length],
          L = hyp(c[0] - a[0], c[1] - a[1]);
        if (L < 5) continue;
        const n = Math.round(L / 2.6);
        for (let k = 1; k < n; k++)
          for (const y of [0.9, 4.8])
            b.box(
              '#d9d5c9',
              a[0] + ((c[0] - a[0]) * k) / n,
              y,
              a[1] + ((c[1] - a[1]) * k) / n,
              0.09,
              2.3,
              0.14,
              dirY((c[0] - a[0]) / L, (c[1] - a[1]) / L),
              0,
              0,
              0,
            );
      }
    // three flag poles and a hedge on the lawn west of the corner
    for (const [k, c] of [
      [0, ACC],
      [1, '#c8433a'],
      [2, ACC2],
    ]) {
      const x = 14 + k * 2.2,
        z = 46.6;
      if (!ok(x, z, 0.2)) continue;
      b.surface('metal')
        .cyl('#c9cdd0', x, 0, z, 0.05, 7.5, 0.035, PS)
        .box(c, x + 0.62, 6.5, z, 1.2, 0.8, 0.03, 0, 0, 0, 0);
    }
    b.surface('grass');
    for (const [x0, x1, z] of [
      [10, 12.4, 46.8],
      [19.6, 27.4, 46.8],
      [10, 27.6, 48.9],
    ])
      b.box('#4f7a3c', (x0 + x1) / 2, 0, z, x1 - x0, 0.8, 0.7, 0, 0, 0, 0);
  }

  // the yard behind the building: bays with the cars of the school, each with its L plates
  const parked = [];
  {
    const proto = new Build();
    car(proto, '#eceeea');
    proto.surface('plastic').box(ACC, 0, 1.28, 0.25, 0.46, 0.16, 0.2, 0, 0, 0, 0);
    const z0 = 74.1,
      z1 = 81.2,
      bays = [];
    for (let x = 14; x < 64; x += 2.6)
      if (
        [
          [x, z0],
          [x + 2.6, z0],
          [x, z1],
          [x + 2.6, z1],
        ].every((p) => ok(p[0], p[1], 0.3) && !inMain(p[0], p[1] - 0.9))
      )
        bays.push(x);
    if (bays.length) {
      const xa = bays[0],
        xb = bays.at(-1) + 2.6;
      soup(GS, '#6f7376', ASPH).quad(
        [xa - 0.4, YS, z0 - 0.5],
        [xb + 0.4, YS, z0 - 0.5],
        [xb + 0.4, YS, z1 + 0.3],
        [xa - 0.4, YS, z1 + 0.3],
      );
      for (const x of [...bays, xb])
        WH.band(
          [
            [x, z0],
            [x, z0 + 5.2],
          ],
          0.1,
          YS + 0.012,
        );
      WH.band(
        [
          [xa, z0],
          [xb, z0],
        ],
        0.1,
        YS + 0.012,
      );
      const max = LOW ? 7 : 12;
      let n = 0;
      bays.forEach((x, i) => {
        if (n >= max || i % 5 === 3 || (LOW && i % 3 === 1)) return;
        n++;
        const cx = x + 1.3,
          cz = z0 + 2.75,
          turn = i % 4 === 2 ? 0 : PI,
          s = Math.sin(turn),
          c = Math.cos(turn);
        b.copy(proto, cx, YS, cz, turn);
        parked.push([cx, cz, turn]);
        for (const [lx, ly, lz, nz, sz] of [
          [-0.42, 0.44, -2.04, -1, 0.2],
          [0.44, 0.47, 2.04, 1, 0.2],
          [0, 1.36, 0.14, -1, 0.14],
          [0, 1.36, 0.36, 1, 0.14],
        ])
          face(AT.tile('L'), cx + c * lx + s * lz, YS + ly, cz - s * lx + c * lz, s * nz, c * nz, sz, sz);
      });
      sign('P', xa - 1.2, z0 + 1, 0, 1, 2.3, 0.7, 'square');
      b.surface('grass').box('#4f7a3c', (xa + xb) / 2, 0, z0 - 0.95, xb - xa, 0.7, 0.6, 0, 0, 0, 0);
    }
  }
  {
    const zb = zebra.find((p) => p.w.id === '0079');
    if (zb) {
      const lx = zb.uz,
        lz = -zb.ux,
        sd = inMain(zb.x + lx * 9, zb.z + lz * 9) ? 1 : -1;
      PV.rect(zb.x + lx * sd * (zb.w.hw + 2.2), zb.z + lz * sd * (zb.w.hw + 2.2), zb.ux, zb.uz, 6, 1.9, YS - 0.004);
    }
  }

  // neighbours: bands of windows, a coloured rim, things on the roof, some names
  {
    const PAL = ['#d9d3c5', '#c9ccd0', '#dccfc0', '#bfc7c4', '#e2ddd2', '#c4c0b8'],
      TRIM = ['#8a5a44', '#4d6f8a', '#6d7479', '#9a8552', '#5f7a62'],
      ROOF = ['#a39f96', '#97948c', '#aeaaa0'],
      cx = 34,
      cz = 22,
      named = [];
    BLOCKS.forEach(([h, P0], i) => {
      const P = back(P0, 1.2);
      if (P.length < 3) return;
      let mx2 = 0,
        mz2 = 0;
      for (const p of P) {
        mx2 += p[0] / P.length;
        mz2 += p[1] / P.length;
      }
      const d = hyp(mx2 - cx, mz2 - cz);
      if (LOW && d > 260) {
        far
          .surface('plaster')
          .raw(
            new T.ExtrudeGeometry(new T.Shape(P.map((p) => new T.Vector2(p[0], -p[1]))), { depth: h, bevelEnabled: false }).rotateX(
              -PI / 2,
            ),
            PAL[i % 6],
            I,
          );
        return;
      }
      tower(far, P, h, {
        wall: PAL[i % 6],
        glass: ['#3c5560', '#46525a', '#35505c'][i % 3],
        fh: h < 12 ? 3.9 : LOW && d > 170 ? 7.2 : 3.6,
        win: h < 12 ? 2.0 : LOW && d > 170 ? 3.4 : 1.7,
        base: h < 12 ? 1.3 : 1.1,
        trim: TRIM[i % 5],
        roof: ROOF[i % 3],
      });
      far.surface('metal');
      const nb = hi ? 3 : 1;
      for (let k = 0; k < nb; k++) {
        const x = mx2 + (rnd() - 0.5) * 14,
          z = mz2 + (rnd() - 0.5) * 14;
        if (inside(P, x, z) && inside(P, x + 3, z + 3) && inside(P, x - 3, z - 3))
          far.box(
            ['#b9bcbb', '#9da3a4', '#c8cbc9'][k],
            x,
            h,
            z,
            3 + rnd() * 3,
            1.2 + rnd() * 1.6,
            2.5 + rnd() * 2,
            rnd() < 0.5 ? 0 : 0.6,
            0,
            0,
            0,
          );
      }
      let ar = 0;
      for (let k = 0; k < P.length; k++) {
        const a = P[k],
          c = P[(k + 1) % P.length];
        ar += a[0] * c[1] - c[0] * a[1];
      }
      const sg = ar > 0 ? 1 : -1;
      let bestE = null;
      for (let k = 0; k < P.length; k++) {
        const a = P[k],
          c = P[(k + 1) % P.length],
          L = hyp(c[0] - a[0], c[1] - a[1]),
          nx = ((c[1] - a[1]) / L) * sg,
          nz = (-(c[0] - a[0]) / L) * sg,
          ex = (a[0] + c[0]) / 2,
          ez = (a[1] + c[1]) / 2,
          dd = hyp(cx - ex, cz - ez),
          fc = ((cx - ex) * nx + (cz - ez) * nz) / dd;
        if (L > 14 && fc > 0.55 && (!bestE || dd < bestE.dd)) bestE = { ex, ez, nx, nz, dd, L };
      }
      if (bestE && h >= 12) named.push({ ...bestE, h });
    });
    named
      .sort((a, c) => a.dd - c.dd)
      .slice(0, 6)
      .forEach((e, i) => {
        const w = Math.min(16, e.L - 3);
        face(AT.board(10 + i), e.ex + e.nx * 0.2, e.h - 1.6 - w / 16, e.ez + e.nz * 0.2, e.nx, e.nz, w, w / 8);
      });
  }

  // the fence: posts and rails, open where a road goes through; at the gates pillars, bollards, a lifted bar, the name
  b.surface('metal');
  {
    const gap = LOW ? 6 : 3.2;
    for (let i = 0; i < SITE.length; i++) {
      const a = SITE[i],
        c = SITE[(i + 1) % SITE.length],
        L = hyp(c[0] - a[0], c[1] - a[1]),
        n = Math.max(1, Math.round(L / gap)),
        ry = dirY((c[0] - a[0]) / L, (c[1] - a[1]) / L);
      for (let k = 0; k < n; k++) {
        const x = a[0] + ((c[0] - a[0]) * (k + 0.5)) / n,
          z = a[1] + ((c[1] - a[1]) * (k + 0.5)) / n,
          px = a[0] + ((c[0] - a[0]) * k) / n,
          pz = a[1] + ((c[1] - a[1]) * k) / n;
        if (out(x, z) < 2.4 || out(px, pz) < 1.2 || out(a[0] + ((c[0] - a[0]) * (k + 1)) / n, a[1] + ((c[1] - a[1]) * (k + 1)) / n) < 1.2)
          continue;
        for (const y of hi ? [0.25, 0.95, 1.6] : [0.5, 1.55]) b.box('#3d6b57', x, y, z, L / n, 0.05, 0.04, ry, 0, 0, 0);
        b.box('#34584a', px, 0, pz, 0.08, 1.75, 0.08, ry, 0, 0, 0);
      }
    }
  }
  SPOTS.gate.forEach((g, gi) => {
    const n = near(g[0], g[1]),
      w = n.w,
      hw = w.hw,
      outw = inSite(...at(w, n.s + 7)) ? -1 : 1,
      ry = dirY(n.ux, n.uz);
    b.surface('plaster');
    for (const sd of [1, -1]) {
      const p = at(w, n.s, sd * (hw + 1.0));
      if (!ok(p[0], p[1], 0.4)) continue;
      b.box('#e9e5da', p[0], 0, p[1], 0.55, 2.3, 0.55, ry, 0, 0, 0).box(ACC, p[0], 2.3, p[1], 0.7, 0.14, 0.7, ry, 0, 0, 0);
      (night ? glow : b).box(night ? '#ffe9b0' : '#f4f1e8', p[0], 2.44, p[1], 0.3, 0.18, 0.3, ry, 0, 0, 0);
      for (const d of [2.2, 4.2])
        for (const f of [1, -1]) {
          const q2 = at(w, n.s + f * d, sd * (hw + 0.75));
          if (ok(q2[0], q2[1], 0.1))
            b.surface('metal').cyl(ACC2, q2[0], 0, q2[1], 0.08, 0.85, 0.08, PS).cyl('#26282a', q2[0], 0.5, q2[1], 0.084, 0.14, 0.084, PS);
        }
      b.surface('plaster');
    }
    const bp = at(w, n.s - outw * 1.2, hw + 0.9);
    if (ok(bp[0], bp[1], 0.2)) {
      b.surface('metal').box('#d9d6cc', bp[0], 0, bp[1], 0.3, 1.05, 0.3, ry, 0, 0, 0);
      const len = Math.min(5, w.w - 0.6),
        a = 1.25;
      b.box(
        '#f4f1e8',
        bp[0] - (n.uz * Math.cos(a) * len) / 2,
        1.0 + (Math.sin(a) * len) / 2 - len / 2,
        bp[1] + (n.ux * Math.cos(a) * len) / 2,
        0.09,
        len,
        0.09,
        dirY(-n.uz, n.ux),
        0,
        -(PI / 2 - a),
        0,
      );
    }
    const sp = at(w, n.s - outw * 7, outw > 0 ? -(hw + 0.9) : hw + 0.9);
    sign('30', sp[0], sp[1], n.ux * outw, n.uz * outw);
    const np = at(w, n.s + outw * 2.5, -(hw + 3.4));
    if (gi !== 1) board(7, np[0], np[1], n.ux * outw, n.uz * outw, 4.4, 1.5);
    if (gi === 0) {
      const h = at(w, n.s - outw * 5, -(hw + 3.2));
      if (ok(h[0], h[1], 1.8)) hut(h[0], h[1], ry);
    }
  });

  /** A hut for the instructors: a box with a window band, a door and a roof that sticks out. */
  function hut(x, z, ry) {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      P = (lx, lz) => [x + c * lx + s * lz, z - s * lx + c * lz];
    b.surface('plaster').box('#e9e5da', x, 0, z, 2.6, 2.4, 2.2, ry, 0, 0, 0).box(ACC, x, 2.4, z, 3.1, 0.12, 2.7, ry, 0, 0, 0);
    for (const [lx, lz, w, d] of [
      [0, 1.11, 1.9, 0.03],
      [0, -1.11, 1.3, 0.03],
      [1.31, 0, 0.03, 1.4],
      [-1.31, 0.3, 0.03, 0.9],
    ]) {
      const p = P(lx, lz);
      (night ? glow : b).surface(night ? 'auto' : 'glass').box(night ? '#ffe2a0' : '#3c5560', p[0], 1.05, p[1], w, 0.9, d, ry, 0, 0, 0);
    }
    const dp = P(-1.31, -0.55);
    b.surface('metal').box('#4a4f53', dp[0], 0, dp[1], 0.04, 2.0, 0.8, ry, 0, 0, 0);
    const ac = P(0.6, -1.3);
    b.box('#c8cbc9', ac[0], 1.5, ac[1], 0.8, 0.5, 0.3, ry, 0, 0, 0);
  }
  /** Cones kept in a stack. */
  const cones = (x, z, n = 4) => {
    if (!ok(x, z, 0.3)) return;
    b.surface('plastic');
    for (let k = 0; k < n; k++) {
      b.box('#e8542a', x, k * 0.07, z, 0.36, 0.03, 0.36, 0.3 * k, 0, 0, 0).cyl('#e8542a', x, 0.03 + k * 0.07, z, 0.13, 0.55, 0.035, PS);
    }
    b.cyl('#f4f1e8', x, 0.24 + (n - 1) * 0.07, z, 0.093, 0.1, 0.072, PS);
  };
  // huts and cones by the courses, each where there is room
  for (const [id, s, sd] of [
    ['6974', 6, 1],
    ['6976', 8, -1],
    ['2530', 4, -1],
    ['6977', 3, -1],
    ['6973', 6, -1],
  ]) {
    const w = by[id];
    for (const side of [sd, -sd]) {
      const p = at(w, s, side * (w.hw + 3.6));
      if (!ok(p[0], p[1], 2.4) || !inSite(p[0], p[1])) continue;
      hut(p[0], p[1], dirY(p[2], p[3]) + (side > 0 ? 0 : PI));
      for (const [k, o] of [
        [2.4, 0.4],
        [3.0, -0.3],
        [2.5, 1.1],
      ].slice(0, hi ? 3 : 1)) {
        const c = at(w, s + k, side * (w.hw + 2.6 + o));
        cones(c[0], c[1], 3 + ((k * 10) % 3));
      }
      break;
    }
  }

  // the names of the courses
  for (const [i, id, s, sd] of [
    [0, '6974', 3, 1],
    [0, '6973', 3, 1],
    [1, '6976', 3, -1],
    [1, '6975', 3, 1],
    [2, '6977', 4, -1],
    [3, '2530', 15.5, -1],
    [4, '2529', 13, 1],
    [5, '3795', 22, 1],
    [6, '0713', 12, 1],
  ]) {
    const w = by[id];
    for (const side of [sd, -sd]) {
      const p = at(w, s, side * (w.hw + 2.6));
      if (board(i, p[0], p[1], -p[2], -p[3])) break;
    }
  }
  // signs: stop, no entry, the zebra, the test area, speed
  for (const [x, z, fx, fz] of stops.slice(0, LOW ? 8 : 99)) sign('stop', x, z, fx, fz, 2.2, 0.75, 'oct');
  for (const [x, z, fx, fz] of noEntry) sign('noentry', x, z, fx, fz);
  for (const zb of zebra)
    for (const f of [1, -1]) {
      const lx = zb.uz * f,
        lz = -zb.ux * f,
        x = zb.x + lx * (zb.w.hw + 0.8) - zb.ux * f * 2.1,
        z = zb.z + lz * (zb.w.hw + 0.8) - zb.uz * f * 2.1;
      if (!ok(x, z, 0.1)) continue;
      b.surface('metal');
      for (let k = 0; k < 6; k++) b.cyl(k & 1 ? '#f4f1e8' : '#1d1f21', x, k * 0.42, z, 0.055, 0.42, 0.055, PS);
      (night ? glow : b.surface('plastic')).ball(night ? '#ffc23a' : '#f2b21a', x, 2.7, z, 0.17, LOW ? -6 : -12);
      const p = [x + lx * 0.7, z + lz * 0.7];
      sign('zebra', p[0], p[1], -zb.ux * f, -zb.uz * f, 2.3, 0.7, 'square');
    }
  for (const [id, s, sd, t] of [
    ['0713', 30, 1, '30'],
    ['4389', 60, 1, '30'],
    ['0709', 20, 1, 'slow'],
    ['2834', 12, 1, 'hump'],
    ['3795', 12, -1, 'hump'],
    ['0061', 10, 1, '30'],
  ]) {
    const w = by[id],
      p = at(w, s, sd * (w.hw + 0.9));
    sign(t, p[0], p[1], -p[2] * sd, -p[3] * sd, 2.15, 0.7, t === '30' ? 'disc' : 'square');
  }

  {
    const w = by['0713'];
    b.surface('plastic');
    for (let k = 0; k < (LOW ? 4 : 9); k++) {
      const p = at(w, 52 + k * 2.3, -(w.hw + 1.5));
      if (ok(p[0], p[1], 0.9) && inSite(p[0], p[1]))
        b.box(k & 1 ? '#f1efe6' : '#c8372c', p[0], 0, p[1], 2.0, 0.8, 0.45, dirY(p[2], p[3]), 0, 0, 0).box(
          k & 1 ? '#f1efe6' : '#c8372c',
          p[0],
          0.8,
          p[1],
          1.9,
          0.12,
          0.25,
          dirY(p[2], p[3]),
          0,
          0,
          0,
        );
    }
  }
  // poles at the lots, hydrants, lamp posts
  b.surface('plastic');
  for (const [x, z] of poles) b.cyl('#f4f2ea', x, 0, z, 0.04, 1.35, 0.04, PS).cyl('#e0452c', x, 1.0, z, 0.045, 0.25, 0.045, PS);
  for (const [id, s, sd] of [
    ['0713', 44, -1],
    ['4389', 30, -1],
    ['0709', 40, 1],
    ['2833', 20, 1],
  ]) {
    const w = by[id],
      p = at(w, s, sd * (w.hw + 1.1));
    if (ok(p[0], p[1], 0.2))
      b.surface('metal')
        .cyl('#d8b21c', p[0], 0, p[1], 0.11, 0.62, 0.1, PS)
        .ball('#d8b21c', p[0], 0.64, p[1], 0.115, LOW ? -6 : -10)
        .box('#d8b21c', p[0], 0.36, p[1], 0.36, 0.09, 0.09, dirY(p[2], p[3]), 0, 0, 0);
  }
  const lights = [],
    pool = { p: [], c: [] };
  {
    const spots = [];
    let k = 0;
    for (const w of ways)
      if (LOOP.has(w.id) && w.L > 34)
        for (let s = 14; s < w.L - 8; s += LOW ? 50 : 40) {
          const sd = k++ & 1 ? 1 : -1;
          spots.push([...at(w, s, sd * (w.hw + 1.3)), sd]);
        }
    b.surface('metal');
    for (const [x, z, ux, uz, sd] of spots) {
      if (!ok(x, z, 0.3) || !inSite(x, z)) continue;
      const ax = -uz * sd,
        az = ux * sd,
        ry = dirY(ax, az);
      b.cyl(STEEL, x, 0, z, 0.1, 7.3, 0.06, PS).box(STEEL, x + ax * 0.95, 7.22, z + az * 0.95, 2.0, 0.07, 0.07, ry, 0, 0, 0);
      const hx = x + ax * 1.8,
        hz = z + az * 1.8;
      b.box('#5d6366', hx, 7.14, hz, 0.7, 0.1, 0.24, ry, 0, 0, 0);
      lights.push([hx, 7.1, hz]);
      const hd = night ? soup(glow, '#fff3c4') : soup(b, '#f1eee2', GLASS),
        c4 = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => [hx + ax * i * 0.3 - az * j * 0.1, 7.135, hz + az * i * 0.3 + ax * j * 0.1]);
      hd.face(c4[0], c4[1], c4[2], 0, -1, 0).face(c4[0], c4[2], c4[3], 0, -1, 0);
      if (night) {
        const n = LOW ? 10 : 18,
          RI = [
            [0, 1],
            [0.3, 0.45],
            [0.65, 0.1],
            [1, 0],
          ],
          pt = (r, a, k) => {
            pool.p.push(hx + Math.cos(a) * r * 9.5, 0.03, hz + Math.sin(a) * r * 9.5);
            pool.c.push(0.4 * k, 0.33 * k, 0.19 * k);
          };
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * 2 * PI,
            a1 = ((i + 1) / n) * 2 * PI;
          for (let k = 0; k < 3; k++) {
            const [r0, k0] = RI[k],
              [r1, k1] = RI[k + 1];
            pt(r0, a0, k0);
            pt(r1, a0, k1);
            pt(r1, a1, k1);
            if (k) {
              pt(r0, a0, k0);
              pt(r1, a1, k1);
              pt(r0, a1, k0);
            }
          }
        }
      }
    }
  }

  // a few trees and hedges on the lawns
  {
    const trees = [];
    b.surface('auto');
    for (let i = 0; i < 900 && trees.length < (LOW ? 9 : 11); i++) {
      const x = -80 + rnd() * 220,
        z = -95 + rnd() * 225;
      if (
        !inSite(x, z) ||
        inMain(x, z) ||
        out(x, z) < 5.5 ||
        hyp(x - door[0], z - door[1]) < 16 ||
        (z > 40 && z < 84 && x > 6 && x < 86) ||
        trees.some((t) => hyp(t[0] - x, t[1] - z) < 26) ||
        lights.some((l) => hyp(l[0] - x, l[2] - z) < 5)
      )
        continue;
      let edge = 1e9;
      for (let k = 0; k < SITE.length; k++) {
        const a = SITE[k],
          c = SITE[(k + 1) % SITE.length],
          bx = c[0] - a[0],
          bz = c[1] - a[1],
          t = cl(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz));
        edge = Math.min(edge, hyp(x - a[0] - bx * t, z - a[1] - bz * t));
      }
      if (edge < 3.5) continue;
      trees.push([x, z]);
      const h = 3.4 + rnd() * 1.6,
        r = 2.1 + rnd() * 1.0,
        sg2 = LOW ? -8 : -18;
      b.cyl('#6b5844', x, 0, z, 0.22, h + 0.4, 0.14, LOW ? -6 : -10)
        .ball('#5b8443', x, h + r * 0.5, z, [r, r * 0.62, r], sg2)
        .ball('#6f9a4c', x + r * 0.35, h + r * 0.85, z + r * 0.2, [r * 0.66, r * 0.45, r * 0.66], sg2);
      if (hi) b.ball('#4d7239', x - r * 0.4, h + r * 0.7, z - r * 0.3, [r * 0.7, r * 0.46, r * 0.7], sg2);
    }
  }

  // a bus stop on the street outside the east gate, with a bus that waits
  let bus = null;
  {
    const g = SPOTS.gate[0];
    let bs = null;
    for (const [w, P] of STREETS) {
      if (w < 7.5) continue;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i],
          c = P[i + 1],
          bx = c[0] - a[0],
          bz = c[1] - a[1],
          L = hyp(bx, bz),
          t = cl(((g[0] - a[0]) * bx + (g[1] - a[1]) * bz) / (L * L)),
          d = hyp(g[0] - a[0] - bx * t, g[1] - a[1] - bz * t);
        if (L > 60 && (!bs || d < bs.d)) bs = { d, a, ux: bx / L, uz: bz / L, t: t * L, w, L };
      }
    }
    if (bs) {
      const sd = (g[0] - bs.a[0]) * bs.uz - (g[1] - bs.a[1]) * bs.ux > 0 ? 1 : -1,
        nx = bs.uz * sd,
        nz = -bs.ux * sd,
        t = cl(bs.t - 26, 12, bs.L - 12),
        px = bs.a[0] + bs.ux * t + nx * (bs.w / 2 + 1.5),
        pz = bs.a[1] + bs.uz * t + nz * (bs.w / 2 + 1.5),
        ry = dirY(bs.ux, bs.uz),
        M = (u, v) => [px + bs.ux * u + nx * v, pz + bs.uz * u + nz * v];
      if (out(px, pz) > 3) {
        b.surface('metal').box('#e9ecea', px, 2.45, pz, 4.6, 0.1, 1.7, ry, 0, 0, 0).box(ACC, px, 2.36, pz, 4.7, 0.09, 1.8, ry, 0, 0, 0);
        for (const u of [-2.1, 2.1]) {
          const p = M(u, 0.7);
          b.cyl(STEEL, p[0], 0, p[1], 0.05, 2.4, 0.05, PS);
        }
        const bk = M(0, 0.72);
        b.surface('glass').box('#7d98a3', bk[0], 0.5, bk[1], 4.1, 1.6, 0.04, ry, 0, 0, 0);
        const se = M(0, 0.35);
        b.surface('metal').box('#8a6a45', se[0], 0.42, se[1], 3.0, 0.06, 0.36, ry, 0, 0, 0);
        const po = M(3.4, 0.1);
        b.cyl(STEEL, po[0], 0, po[1], 0.04, 2.7, 0.04, PS);
        face(AT.tile('bus'), po[0] - nx * 0.05, 2.45, po[1] - nz * 0.05, -nx, -nz, 0.55, 0.55);
        face(AT.tile('bus'), po[0] + nx * 0.05, 2.45, po[1] + nz * 0.05, nx, nz, 0.55, 0.55);
        const bn = M(-3.1, 0.4);
        b.cyl('#3f6b52', bn[0], 0, bn[1], 0.24, 0.8, 0.26, PS);
        const bu = M(1.5, -(1.5 + 1.55));
        bus = [bu[0], bu[1], bs.ux, bs.uz];
        const B2 = (u, v) => [bu[0] + bs.ux * u + nx * v, bu[1] + bs.uz * u + nz * v];
        b.surface('metal')
          .box('#f1f0ea', bu[0], 0.42, bu[1], 11.4, 2.75, 2.5, ry, 0, 0, 0)
          .box('#2f8f6a', bu[0], 0.42, bu[1], 11.44, 0.75, 2.54, ry, 0, 0, 0)
          .box('#dfe2e0', bu[0], 3.17, bu[1], 8, 0.22, 1.8, ry, 0, 0, 0);
        (night ? glow : b)
          .surface(night ? 'auto' : 'glass')
          .box(night ? '#ffe9bd' : '#27323a', bu[0], 1.7, bu[1], 11.0, 1.05, 2.56, ry, 0, 0, 0);
        b.surface('glass').box('#27323a', bu[0] + bs.ux * 5.68, 1.5, bu[1] + bs.uz * 5.68, 0.08, 1.35, 2.2, ry, 0, 0, 0);
        for (const u of [-3.7, 3.9])
          for (const v of [-1.16, 1.16]) {
            const p = B2(u, v);
            b.surface('plastic').cyl('#17191b', p[0], 0.33, p[1], 0.48, 0.3, 0.48, LOW ? -10 : -18, ry, PI / 2, 0);
          }
      }
    }
  }

  // drains along two long roads: a strip of slabs behind the kerb
  if (hi) {
    const dr = soup(GS, '#aaa69b', CONC),
      gr = soup(GS, '#3a3d40', CONC);
    for (const id of ['0713', '4389', '0709', '2532']) {
      const w = by[id];
      for (const sd of [1, -1])
        for (let s = 3; s < w.L - 3; s += 3) {
          const a = at(w, s, sd * (w.hw + 0.75)),
            c = at(w, s + 2.9, sd * (w.hw + 0.75));
          if (out(a[0], a[1]) < 0.7 || out(c[0], c[1]) < 0.7 || !inSite(a[0], a[1])) continue;
          dr.band([a, c], 0.55, YS);
          if (Math.round(s / 3) % 4 === 0)
            gr.band([at(w, s + 1.0, sd * (w.hw + 0.75)), at(w, s + 1.9, sd * (w.hw + 0.75))], 0.4, YS + 0.006);
        }
    }
  }

  // light poles at the crossroads; the car's side of each head carries the lamps
  b.surface('metal');
  const bulbs = { 0: { r: [], a: [], g: [] }, 1: { r: [], a: [], g: [] } };
  for (const a of arms) {
    let px = 0,
      pz = 0;
    for (const [d, o] of [
      [0, 0.9],
      [0, 1.6],
      [0, 2.4],
      [1.2, 0.9],
      [2.2, 0.9],
      [2.2, 1.6],
      [0, 3.4],
      [0, 5],
    ]) {
      px = a.x + a.ux * d + a.uz * (a.w.hw + o);
      pz = a.z + a.uz * d - a.ux * (a.w.hw + o);
      if (ok(px, pz, 0.1)) break;
    }
    const ry = dirY(a.ux, a.uz) + PI / 2;
    b.cyl('#2a2e31', px, 0, pz, 0.09, 4.2, 0.08, PS)
      .box('#15181a', px, 3.0, pz, 0.42, 1.2, 0.3, ry, 0, 0, 0)
      .box('#f1efe6', px, 2.9, pz, 0.5, 0.06, 0.36, ry, 0, 0, 0);
    if (hi) for (let i = 0; i < 3; i++) b.box('#15181a', px - a.ux * 0.24, 4.1 - i * 0.36, pz - a.uz * 0.24, 0.34, 0.03, 0.2, ry, 0, 0, 0);
    ['r', 'a', 'g'].forEach((c, i) => bulbs[a.axis][c].push([px - a.ux * 0.17, 3.95 - i * 0.36, pz - a.uz * 0.17]));
  }
  const lamps = {};
  for (const ax of [0, 1])
    for (const c of ['r', 'a', 'g']) {
      const pos = [];
      for (const p of bulbs[ax][c]) {
        const g = new T.SphereGeometry(0.15, 10, 8).toNonIndexed();
        g.translate(...p);
        pos.push(...g.attributes.position.array);
        g.dispose();
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#222' }));
      sc.add(m);
      lamps[ax + c] = m.material;
    }

  // ---------------------------------------------------------------- into the scene: six flat layers, the things that stand, what glows, the signs
  const flat = [
    [G0, 4],
    [GP, 3],
    [GG, 2],
    [GS, 1],
    [GR, 0],
    [GL, -2],
  ].map(([B, k], i) => mesh(B, k ? lay(k) : q.M, false, i - 8));
  const solid = [mesh(b, q.M, true), mesh(far, q.M, false)],
    gl = mesh(glow, new T.MeshBasicMaterial({ vertexColors: true }), false);
  if (signs.p.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(signs.p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(signs.u, 2));
    sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: AT.tx, alphaTest: 0.5, color: night ? '#b9bcc4' : '#ffffff' })));
  }
  if (pool.p.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pool.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(pool.c, 3));
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    );
    m.renderOrder = 2;
    sc.add(m);
  }
  return { lamps, zebra, door, lights, parked, house: HOUSE, flat, solid, glow: gl, bus };
}
