// Everything printed, hung, blown or spun on the plaza in ONE mesh: signs, banners, flags, bunting, lanterns, balloons, pinwheels, the tube man. The wind is in the vertex shader, so it costs no time.
import * as T from '../../engine/three.module.min.js';
import { U, LOW, canvas } from '../../engine/kit.js';
const N = 8,
  PX = 256,
  F = 'Archivo, Arial, sans-serif';
/** name: [column, row, columns, rows, draw(g, w, h)] on a board of 8 x 8 cells */
const fit = (g, t, x, y, w, s, f = '900') => {
  do {
    g.font = `${f} ${s}px ${F}`;
    s *= 0.94;
  } while (g.measureText(t).width > w);
  g.fillText(t, x, y);
};
const plain =
  (bg, fg, t, sub, o = {}) =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (o.bar) {
      g.fillStyle = o.bar;
      g.fillRect(0, h * 0.86, w, h * 0.14);
    }
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fit(g, t, w / 2, h * (sub ? 0.4 : 0.52), w * 0.88, h * 0.5);
    if (sub) fit(g, sub, w / 2, h * 0.72, w * 0.84, h * 0.17, '600');
  };
const tall = (bg, fg, ac, words, foot, art) => (g, w, h) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.save();
  art?.(g, w, h, ac);
  g.restore();
  g.fillStyle = fg;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  let y = h * 0.13;
  for (const t of words) {
    fit(g, t, w * 0.09, y, w * 0.82, h * 0.1);
    y += h * 0.095;
  }
  g.fillStyle = ac;
  g.fillRect(w * 0.09, y - h * 0.06, w * 0.3, h * 0.012);
  g.fillStyle = fg;
  foot.forEach((t, i) => fit(g, t, w * 0.09, h * (0.9 + i * 0.04), w * 0.82, h * 0.032, '600'));
};
const rings = (g, w, h, c) => {
  g.strokeStyle = c;
  for (let i = 1; i < 7; i++) {
    g.lineWidth = w * 0.035;
    g.beginPath();
    g.arc(w * 0.62, h * 0.6, i * w * 0.085, 0, 7);
    g.stroke();
  }
};
const steps = (g, w, h, c) => {
  for (let i = 0; i < 7; i++) {
    g.fillStyle = i % 2 ? c : '#ffffff';
    g.globalAlpha = 0.9;
    g.fillRect(w * (0.08 + i * 0.12), h * (0.8 - i * 0.055), w * 0.13, h * (0.04 + i * 0.055));
  }
};
const waves = (g, w, h, c) => {
  g.strokeStyle = c;
  g.lineWidth = w * 0.045;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    for (let x = 0; x <= 20; x++) g.lineTo((w * x) / 20, h * (0.44 + i * 0.07) + Math.sin(x * 0.7 + i) * h * 0.02);
    g.stroke();
  }
};
const dots = (g, w, h, c) => {
  g.fillStyle = c;
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    g.arc(w * (0.12 + (i % 5) * 0.19), h * (0.42 + Math.floor(i / 5) * 0.055), w * (0.02 + ((i * 7) % 5) * 0.012), 0, 7);
    g.fill();
  }
};
const CELLS = {
  fair: [
    0,
    0,
    6,
    1,
    (g, w, h) => {
      g.fillStyle = '#c8302f';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f3c843';
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.moveTo((i * w) / 26, h);
        g.lineTo(((i + 0.5) * w) / 26, h * 0.86);
        g.lineTo(((i + 1) * w) / 26, h);
        g.fill();
      }
      g.fillStyle = '#fff7e6';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fit(g, 'CLUB FAIR: JOIN SOMETHING', w / 2, h * 0.42, w * 0.92, h * 0.62);
    },
  ],
  white: [
    6,
    0,
    1,
    1,
    (g, w, h) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
    },
  ],
  stripe: [
    7,
    0,
    1,
    1,
    (g, w, h) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#f4efe3' : '#2f7a5b';
        g.fillRect((i * w) / 8, 0, w / 8 + 1, h);
      }
    },
  ],
  s0: [0, 1, 2, 1, plain('#1d3a52', '#e9f6ff', 'ROBOT ROOM', 'it moves, mostly', { bar: '#48b6e8' })],
  s1: [2, 1, 2, 1, plain('#f6e3c5', '#7a3418', 'BAKE SOC', 'free crumbs for freshmen', { bar: '#d9772f' })],
  s2: [4, 1, 2, 1, plain('#e4efd6', '#2d5a2b', 'PLANT SWAP', 'bring one, take one', { bar: '#7fae4a' })],
  s3: [6, 1, 2, 1, plain('#30283f', '#ffd94a', 'CLIMB CREW', 'we fall together', { bar: '#ff6b4a' })],
  s4: [0, 2, 2, 1, plain('#f0c3cf', '#7a1f45', 'ZINE BENCH', 'fold, staple, regret', { bar: '#7a1f45' })],
  s5: [2, 2, 2, 1, plain('#efeade', '#22282b', 'THRIFT RACK', 'pay what you feel', { bar: '#22282b' })],
  s6: [4, 2, 2, 1, plain('#f3c843', '#a3241f', 'KNOCK THE TINS', 'three balls, no prizes', { bar: '#a3241f' })],
  coffee: [6, 2, 2, 1, plain('#22423a', '#f7ead2', 'SLOW DRIP', 'fast if you are late', { bar: '#d99a4e' })],
  r0: [
    0,
    3,
    1,
    2,
    tall('#14323f', '#f4f7f2', '#f5b63c', ['MODEL', 'SHOW'], ['Year 2 studio pin-up', 'Please do not breathe on them'], steps),
  ],
  r1: [1, 3, 1, 2, tall('#e9552f', '#fff6e8', '#ffd36b', ['BORROW', 'A HAND'], ['Peer tutoring, level 1', 'Maths, code, feelings'], rings)],
  r2: [2, 3, 1, 2, tall('#f3ecd9', '#20303a', '#2f8f83', ['QUIET', 'WEEK'], ['Lower your voice', 'Raise your GPA'], waves)],
  r3: [3, 3, 1, 2, tall('#5a3d86', '#fbf3ff', '#c9e265', ['DANCE', 'JAM'], ['Beginners welcome', 'Knees optional'], dots)],
  r4: [4, 3, 1, 2, tall('#aac62c', '#1f2b12', '#ffffff', ['WASTE', 'LESS'], ['Bring your own cup', 'Save fifty cents'], rings)],
  r5: [5, 3, 1, 2, tall('#1b1d22', '#ffffff', '#e2445c', ['MOVIE', 'ON THE', 'LAWN'], ['Friday, eight', 'Bring a mat'], dots)],
  menu: [
    6,
    3,
    1,
    2,
    (g, w, h) => {
      g.fillStyle = '#20262a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#b98a56';
      g.lineWidth = 12;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#f6efdc';
      g.textAlign = 'center';
      fit(g, 'TODAY', w / 2, h * 0.13, w * 0.7, 54);
      g.textAlign = 'left';
      [
        ['Long black', '3.5'],
        ['Flat white', '4.5'],
        ['Iced oat', '5.5'],
        ['Kopi, honest', '1.8'],
        ['Hot water', '0'],
        ['Sympathy', '0'],
      ].forEach(([a, b], i) => {
        g.font = `700 25px ${F}`;
        g.fillStyle = i > 3 ? '#e7a96a' : '#f6efdc';
        g.fillText(a, 26, h * (0.24 + i * 0.105));
        g.fillText(b, w - 62, h * (0.24 + i * 0.105));
      });
      g.font = `600 22px ${F}`;
      g.fillStyle = '#9fd0b5';
      g.fillText('No wifi. Talk.', 26, h * 0.92);
    },
  ],
  chairs: [7, 3, 1, 1, plain('#f3e9c9', '#22282b', 'FREE', 'good chairs, squeaky')],
  frag: [
    7,
    4,
    1,
    1,
    (g, w, h) => {
      g.fillStyle = '#f4f1ea';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c3302a';
      g.textAlign = 'center';
      fit(g, 'FRAGILE', w / 2, h * 0.4, w * 0.84, 80);
      g.fillStyle = '#22282b';
      fit(g, 'model inside, and hopes', w / 2, h * 0.62, w * 0.84, 40, '600');
    },
  ],
  film: [
    0,
    5,
    4,
    2,
    (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h);
      s.addColorStop(0, '#1b2350');
      s.addColorStop(0.6, '#c65a5f');
      s.addColorStop(1, '#f6c26a');
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe9b0';
      g.beginPath();
      g.arc(w * 0.68, h * 0.52, h * 0.16, 0, 7);
      g.fill();
      g.fillStyle = '#17142c';
      for (let i = 0; i < 26; i++) {
        const q = h * (0.1 + ((i * 37) % 11) * 0.026);
        g.fillRect((i * w) / 26, h - q, w / 26 + 1, q);
      }
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      fit(g, 'THE LAST SUBMISSION', w * 0.4, h * 0.3, w * 0.66, h * 0.16);
      fit(g, 'starts when it is dark enough', w * 0.4, h * 0.42, w * 0.6, h * 0.06, '600');
    },
  ],
  w1: [4, 5, 1, 1, plain('#f4d22b', '#1d1d1d', 'WET', 'floor, and pride')],
  w2: [5, 5, 1, 1, plain('#ffffff', '#1f5f8f', 'BORROW', 'umbrella, return it')],
  w3: [6, 5, 1, 1, plain('#2f7a5b', '#ffffff', 'CHARGE', 'phones first')],
  w4: [7, 5, 1, 1, plain('#1f2b33', '#7fe0c0', 'BOT 07', 'make way, thanks')],
  p0: [4, 6, 1, 1, plain('#f0a33a', '#3b1c0c', 'LOST', 'one scale ruler, 30 cm')],
  p1: [5, 6, 1, 1, plain('#d7e9f2', '#1c3d55', 'FOUND', 'half a scale ruler')],
  p2: [6, 6, 1, 1, plain('#e2445c', '#ffffff', 'BLOOD', 'donate, get a bun')],
  p3: [7, 6, 1, 1, plain('#dfe5d2', '#2b3a1d', 'ROOMIE', 'must like silence')],
  plan: [
    0,
    7,
    1,
    1,
    (g, w, h) => {
      g.fillStyle = '#f6f3ea';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#22282b';
      g.lineWidth = 5;
      g.strokeRect(34, 40, 150, 96);
      g.strokeRect(34, 136, 82, 78);
      g.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.moveTo(124 + i * 7, 136);
        g.lineTo(124 + i * 7, 214);
        g.stroke();
      }
      g.beginPath();
      g.arc(184, 136, 30, 1.57, 3.14);
      g.stroke();
      g.fillStyle = '#c3302a';
      g.beginPath();
      g.arc(206, 62, 12, 0, 7);
      g.fill();
      g.fillStyle = '#22282b';
      g.font = `700 15px ${F}`;
      g.fillText('LEVEL 1, 1:100', 34, 236);
      g.fillText('N', 201, 44);
    },
  ],
  sect: [
    1,
    7,
    2,
    1,
    (g, w, h) => {
      g.fillStyle = '#f6f3ea';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d9d2c2';
      g.fillRect(0, h * 0.74, w, h * 0.26);
      g.strokeStyle = '#22282b';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, h * 0.74);
      g.lineTo(w, h * 0.74);
      g.stroke();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(w * 0.16, h * 0.74);
      g.lineTo(w * 0.16, h * 0.3);
      g.lineTo(w * 0.52, h * 0.16);
      g.lineTo(w * 0.86, h * 0.34);
      g.lineTo(w * 0.86, h * 0.74);
      g.stroke();
      g.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(w * 0.16, h * (0.38 + i * 0.09));
        g.lineTo(w * 0.86, h * (0.38 + i * 0.09));
        g.stroke();
      }
      g.fillStyle = '#22282b';
      for (const x of [0.3, 0.44, 0.63]) {
        g.beginPath();
        g.arc(w * x, h * 0.655, 6, 0, 7);
        g.fill();
        g.fillRect(w * x - 3, h * 0.67, 6, h * 0.07);
      }
      g.font = `700 16px ${F}`;
      g.textAlign = 'left';
      g.fillText('SECTION A-A, people for scale, and morale', 16, h * 0.93);
    },
  ],
  ship: [
    3,
    7,
    1,
    1,
    (g, w, h) => {
      g.fillStyle = '#fafafa';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#111';
      for (let i = 0, x = 20; x < w - 24; i++) {
        const q = 3 + ((i * 7) % 5) * 2;
        if (i % 2) g.fillRect(x, 150, q, 80);
        x += q;
      }
      g.textAlign = 'left';
      g.font = `800 34px ${F}`;
      g.fillText('TO: STUDIO', 20, 48);
      g.font = `600 24px ${F}`;
      g.fillText('2 kg of foam', 20, 84);
      g.fillText('leave with anybody', 20, 116);
    },
  ],
  tips: [4, 7, 2, 1, plain('#22282b', '#ffe7a8', 'REQUESTS $2', 'to make me stop: $5', { bar: '#e2445c' })],
  crit: [6, 7, 2, 1, plain('#ffffff', '#c3302a', 'CRIT AT 2', 'it is now 2.40')],
};
export const names = Object.keys(CELLS);
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function live(ctx) {
  const P = [],
    Nn = [],
    Uv = [],
    C = [],
    Pv = [],
    K = [],
    I = [],
    col = new T.Color(),
    v = new T.Vector3(),
    n = new T.Vector3();
  let gust = 0;
  const vert = (p, m, u, c, piv, k) => {
    P.push(p.x, p.y, p.z);
    Nn.push(m.x, m.y, m.z);
    Uv.push(u[0], u[1]);
    C.push(c.r, c.g, c.b);
    Pv.push(...piv);
    K.push(...k);
    return P.length / 3 - 1;
  };
  const uv = (cell, u, w) => {
    const [x, y, a, b] = CELLS[cell],
      e = 0.012;
    return [(x + (cell === 'white' ? 0.5 : e + u * (a - 2 * e))) / N, 1 - (y + b - (cell === 'white' ? 0.5 : e + w * (b - 2 * e))) / N];
  };
  const L = {
    /** A panel w x h standing with its lower edge middle at x, y, z, looking along ry. o: { nx, ny, mode, amp, speed, hold: (u, v) => 0..1 how free that point is, color, glow, pivot, tilt } */
    panel(cell, x, y, z, w, h, ry = 0, o = {}) {
      const {
          nx = 1,
          ny = 1,
          mode = 0,
          amp = 0,
          hold = () => 1,
          color = '#fff',
          glow = 0,
          pivot = [x, y, z],
          tilt = 0,
          roll = 0,
          ph = rnd() * 6,
          taper = null,
          one = false,
        } = o,
        s = Math.sin(ry),
        c = Math.cos(ry),
        base = P.length / 3,
        ct = Math.cos(tilt),
        st = Math.sin(tilt),
        cr = Math.cos(roll),
        sr = Math.sin(roll);
      col.set(color);
      n.set(s * ct, st, c * ct);
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const u = i / nx,
            q = j / ny,
            a0 = (taper ? u * taper(q) - 0.5 : u - 0.5) * w,
            b0 = q * h,
            a = a0 * cr - b0 * sr,
            b = a0 * sr + b0 * cr,
            d = -b * st;
          v.set(x + c * a + s * d, y + b * ct, z - s * a + c * d);
          vert(v, n, uv(cell, u, q), col, pivot, [mode + (one ? 0.25 : 0), amp * hold(u, q), ph, glow]);
        }
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = base + j * (nx + 1) + i;
          I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
        }
      return L;
    },
    /** Both sides readable. */
    twin(cell, x, y, z, w, h, ry, o = {}) {
      const ph = o.ph ?? rnd() * 6;
      L.panel(cell, x, y, z, w, h, ry, { ...o, ph, one: true });
      const s = Math.sin(ry) * -0.004,
        c = Math.cos(ry) * -0.004;
      return L.panel(cell, x + s, y, z + c, w, h, ry + Math.PI, {
        ...o,
        ph,
        one: true,
        amp: -(o.amp ?? 0),
        hold: o.hold ? (u, v) => o.hold(1 - u, v) : undefined,
      });
    },
    /** Flags on a line from a to b with sag. */
    bunting(a, b, sag = 0.5, colors = ['#e2445c', '#f3c843', '#2f8fb0', '#f4efe3', '#7fae4a']) {
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
        k = Math.max(3, Math.round(l / (LOW ? 0.75 : 0.36))),
        at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t],
        dx = (b[0] - a[0]) / l,
        dz = (b[2] - a[2]) / l;
      n.set(-dz, 0, dx);
      const white = uv('white', 0, 0);
      for (let i = 0; i < k; i++) {
        const p = at((i + 0.1) / k),
          q = at((i + 0.9) / k),
          r = at((i + 0.5) / k),
          ph = i * 0.55 + a[0];
        col.set(colors[i % colors.length]);
        const g = 0.4,
          i0 = vert(v.set(...p), n, white, col, p, [1, 0.02, ph, 0]),
          i1 = vert(v.set(...q), n, white, col, p, [1, 0.02, ph, 0]),
          i2 = vert(v.set(r[0], r[1] - g * 0.72, r[2]), n, white, col, p, [1, 0.17, ph, 0]);
        I.push(i0, i1, i2);
        const e = at(i / k),
          f = at((i + 1) / k);
        col.set('#f1ecdf');
        const j = [
          [e, 0],
          [f, 0],
          [f, 0.018],
          [e, 0.018],
        ].map(([t, h]) => vert(v.set(t[0], t[1] + h, t[2]), n, white, col, p, [0, 0, 0, 0]));
        I.push(j[0], j[1], j[2], j[0], j[2], j[3]);
      }
      return L;
    },
    /** A body of rings along y: balloons, lanterns, the tube man. prof: [[r, y], ...] */
    round(color, x, y, z, prof, S, o = {}) {
      const { mode = 0, amp = () => 0, ph = rnd() * 6, glow = 0, pivot = [x, y, z], cell = 'white', lean = [0, 0] } = o,
        base = P.length / 3;
      prof.forEach(([r, h], j) => {
        col.set(typeof color === 'function' ? color(j) : color);
        for (let i = 0; i <= S; i++) {
          const a = (i / S) * Math.PI * 2,
            q = prof[Math.min(prof.length - 1, j + 1)],
            w = prof[Math.max(0, j - 1)];
          n.set(Math.cos(a), -(q[0] - w[0]) / Math.max(1e-3, q[1] - w[1]), Math.sin(a)).normalize();
          vert(
            v.set(x + Math.cos(a) * r + lean[0] * h, y + h, z + Math.sin(a) * r + lean[1] * h),
            n,
            uv(cell, i / S, j / prof.length),
            col,
            pivot,
            [mode, amp(h), ph, glow],
          );
        }
      });
      for (let j = 0; j < prof.length - 1; j++)
        for (let i = 0; i < S; i++) {
          const a = base + j * (S + 1) + i;
          I.push(a, a + S + 1, a + S + 2, a, a + S + 2, a + 1);
        }
      return L;
    },
    /** Any triangles: [[x, y, z], ...] in threes. */
    tris(color, pts, k, pivot, glow = 0) {
      col.set(color);
      const white = uv('white', 0, 0);
      for (let i = 0; i < pts.length; i += 3) {
        const [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]];
        n.set(
          (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
          (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
          (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
        ).normalize();
        const i0 = [a, b, c].map((p) =>
          vert(v.set(...p), n, white, col, pivot, [k[0], typeof k[1] === 'function' ? k[1](p) : k[1], k[2], glow]),
        );
        I.push(...i0);
      }
      return L;
    },
    /** A box with its middle at x, y, z. k = [mode, amp, phase] */
    box(color, x, y, z, w, h, d, k = [0, 0, 0], pivot = [x, y, z], glow = 0, ry = 0) {
      const s = Math.sin(ry),
        c = Math.cos(ry),
        at = (a, b, e) => [x + (c * a * w) / 2 + (s * e * d) / 2, y + (b * h) / 2, z - (s * a * w) / 2 + (c * e * d) / 2],
        pts = [];
      for (const [ax, u, w2] of [
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1],
      ])
        for (const f of [-1, 1]) {
          const q = (i, j) => {
              const e = [0, 0, 0];
              e[ax] = f;
              e[u] = i;
              e[w2] = j;
              return at(...e);
            },
            A = q(-1, -1),
            B = q(1, -1),
            C2 = q(1, 1),
            D = q(-1, 1);
          f > 0 ? pts.push(A, B, C2, A, C2, D) : pts.push(A, C2, B, A, D, C2);
        }
      return L.tris(color, pts, k, pivot, glow);
    },
    /** Bulbs on a line from a to b with sag: they glow when it is dark. */
    festoon(a, b, sag = 0.6, step = 0.5, color = '#ffd58a') {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        k = Math.max(2, Math.round(l / (LOW ? step * 2.4 : step))),
        at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t],
        white = uv('white', 0, 0),
        dx = (b[0] - a[0]) / l,
        dz = (b[2] - a[2]) / l;
      n.set(-dz, 0, dx);
      for (let i = 0; i < k; i++) {
        const e = at(i / k),
          f = at((i + 1) / k);
        col.set('#2a2d30');
        const j = [
          [e, -0.008],
          [f, -0.008],
          [f, 0.008],
          [e, 0.008],
        ].map(([t, h]) => vert(v.set(t[0], t[1] + h, t[2]), n, white, col, e, [0, 0, 0, 0]));
        I.push(j[0], j[1], j[2], j[0], j[2], j[3]);
        if (!i) continue;
        const r = 0.042,
          y = e[1] - 0.07,
          ph = i * 0.7 + a[0],
          pts = [
            [e[0], y + r * 1.3, e[2]],
            [e[0] + r, y, e[2]],
            [e[0], y, e[2] + r],
            [e[0] - r, y, e[2]],
            [e[0], y, e[2] - r],
            [e[0], y - r * 1.2, e[2]],
          ],
          F2 = LOW
            ? [
                [0, 2, 1],
                [0, 4, 3],
                [5, 1, 2],
                [5, 3, 4],
              ]
            : [
                [0, 2, 1],
                [0, 3, 2],
                [0, 4, 3],
                [0, 1, 4],
                [5, 1, 2],
                [5, 2, 3],
                [5, 3, 4],
                [5, 4, 1],
              ];
        L.tris(
          color,
          F2.flatMap((q) => q.map((m) => pts[m])),
          [5, 0.03, ph],
          e,
          1.6,
        );
      }
      return L;
    },
    done() {
      const g = new T.BufferGeometry();
      for (const [k, a, s] of [
        ['position', P, 3],
        ['normal', Nn, 3],
        ['uv', Uv, 2],
        ['color', C, 3],
        ['aP', Pv, 3],
        ['aK', K, 4],
      ])
        g.setAttribute(k, new T.Float32BufferAttribute(a, s));
      g.setIndex(I);
      g.computeBoundingSphere();
      const map = canvas(N * PX, N * PX, (q) => {
        for (const [x, y, a, b, draw] of Object.values(CELLS)) {
          q.save();
          q.translate(x * PX, y * PX);
          q.beginPath();
          q.rect(0, 0, a * PX, b * PX);
          q.clip();
          draw(q, a * PX, b * PX);
          q.restore();
        }
      });
      const m = new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.72 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uT = U.time;
        s.uniforms.uDusk = U.day;
        s.vertexShader = s.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
attribute vec3 aP;attribute vec4 aK;uniform float uT;varying float vGl;varying float vOne;
vec3 rotA(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}`,
          )
          .replace(
            '#include <beginnormal_vertex>',
            `#include <beginnormal_vertex>
vGl=aK.w; vOne=fract(aK.x)>.1?1.:0.; float kw=aK.y; vec3 oN=objectNormal; if(aK.x>1.5&&aK.x<2.5) objectNormal=oN; else if(aK.x>2.5&&aK.x<3.5) objectNormal=rotA(oN,vec3(0.,1.,0.),uT*kw+aK.z);`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
{ vec3 q=transformed-aP; float ph=aK.z,gu=.65+.35*sin(uT*.37+aP.x*.05);
 if(aK.x>.5&&aK.x<1.5) transformed+=oN*kw*gu*(sin(uT*3.1+ph+(position.x+position.z)*1.7+position.y*1.3)+.45*sin(uT*5.3+ph*1.7+position.y*2.6))*.7;
 else if(aK.x<2.5&&aK.x>1.5) transformed=aP+rotA(q,normalize(vec3(oN.x,0.,oN.z)),uT*kw+ph);
 else if(aK.x<3.5&&aK.x>2.5) transformed=aP+rotA(q,vec3(0.,1.,0.),uT*kw+ph);
 else if(aK.x<4.5&&aK.x>3.5){ float h=kw; float a=sin(uT*2.6+ph-h*1.1)*.075*h+sin(uT*4.1-h*1.9)*.04*h, b=sin(uT*2.1+1.3-h*.9)*.06*h; transformed.x+=a*h*.4; transformed.z+=b*h*.4; transformed.y-=(a*a+b*b)*h*.3+.07*h*max(0.,sin(uT*1.3))*h*.2; }
 else if(aK.x<5.5&&aK.x>4.5){ float w=sin(uT*1.4+ph)*.6+sin(uT*2.3+ph*2.)*.4; transformed.xz+=vec2(cos(ph),sin(ph))*w*kw*gu; }
 else if(aK.x<6.5&&aK.x>5.5){ transformed+=vec3(sin(uT*.9+ph),.25*sin(uT*1.7+ph),cos(uT*.7+ph*1.3))*kw*gu; }
 else if(aK.x>6.5){ transformed.xz+=aP.xz*(.5-.5*cos(uT*kw+ph)); } }`,
          );
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vGl;varying float vOne;uniform float uDusk;')
          .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vOne>.5&&!gl_FrontFacing) discard;')
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vGl*mix(1.,.12,uDusk)+.035);',
          );
      };
      m.customProgramCacheKey = () => 'plaza-live';
      const mesh = new T.Mesh(g, m);
      mesh.name = 'dress plaza live';
      mesh.userData.live = true;
      mesh.receiveShadow = !LOW;
      mesh.castShadow = false;
      ctx.scene.add(mesh);
      return { mesh, tri: I.length / 3 };
    },
  };
  return L;
}
/** Steam or soap bubbles at a place: one small mesh of points that turn to the eye. kind 0 = steam, 1 = bubbles */
export function air(ctx, x, y, z, n, kind, size, rise, spread) {
  const P = [],
    Q = [],
    R = [],
    I = [];
  for (let i = 0; i < n; i++) {
    const r = [rnd(), rnd(), rnd(), kind];
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      P.push(x, y, z);
      Q.push(a, b);
      R.push(...r);
    }
    const k = i * 4;
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('aC', new T.Float32BufferAttribute(Q, 2));
  g.setAttribute('aR', new T.Float32BufferAttribute(R, 4));
  g.setIndex(I);
  g.boundingSphere = new T.Sphere(new T.Vector3(x, y + rise / 2, z), rise / 2 + spread);
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: U.time, uDay: U.day, uS: { value: new T.Vector3(size, rise, spread) } },
    vertexShader:
      'attribute vec2 aC;attribute vec4 aR;uniform float uT;uniform vec3 uS;varying vec2 vC;varying float vA;varying float vK;void main(){float f=fract(uT*(aR.w>.5?.1:.32)*(.7+.6*aR.y)+aR.x);vec3 p=position;float an=aR.z*6.28+f*2.;float o=aR.w>.5?f*uS.z:(.12+f*.6)*uS.z;p+=vec3(cos(an)*o+f*.4*uS.z,f*uS.y*(aR.w>.5?(.4+.6*aR.y):1.)+(aR.w>.5?.15*sin(uT*2.+aR.x*20.):0.),sin(an)*o);float s=uS.x*(aR.w>.5?(.4+.6*aR.z)*smoothstep(0.,.06,f):.5+f*1.6);vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=aC*s;vC=aC;vA=(aR.w>.5?1.:.2)*smoothstep(0.,.1,f)*(1.-smoothstep(aR.w>.5?.92:.3,1.,f));vK=aR.w;gl_Position=projectionMatrix*mv;}',
    fragmentShader:
      'uniform float uDay;varying vec2 vC;varying float vA;varying float vK;void main(){float r=length(vC);if(r>1.)discard;vec3 c=vec3(.95);float a=(1.-r)*(1.-r);if(vK>.5){a=.06+.6*smoothstep(.72,.98,r)*(1.-smoothstep(.98,1.,r))+.9*smoothstep(.2,.05,length(vC-vec2(-.4,.45)));c=.7+.3*cos(vec3(0.,2.1,4.2)+r*5.+vC.x*3.);}gl_FragColor=vec4(c*mix(.35,1.,uDay),a*vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const mesh = new T.Mesh(g, m);
  mesh.userData.live = true;
  mesh.renderOrder = 3;
  mesh.name = 'dress plaza air';
  ctx.scene.add(mesh);
  return mesh;
}
