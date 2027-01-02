// Campus Centre: the glass hall between buildings 1, 2 and 3, its roof garden on level 3, and the drop-off to the south.
import { Build, painted, canvas, foliage, rnd, R, V, clamp } from '../../engine/kit.js';
import { CENTRE_FOLK } from './centre_folk.js';
import { piano } from './centre_piano.js';
import { tea } from './centre_tea.js';
import { clubs } from './centre_clubs.js';
import { centreHands } from './centre_hands.js';
import { farCull } from './centre_close.js';
export const part = { kind: 'place', order: 30, title: 'the Campus Centre', weight: 6, first: true };

export default async function (ctx, { T, PLAN }) {
  const low = ctx.low,
    breath = ctx.breath ?? (async () => {}),
    ID = new T.Matrix4();
  const RY = PLAN.LEVEL[3],
    TAU = Math.PI * 2,
    { outer: CC, well: WELL } = PLAN.CC,
    { inside } = PLAN;
  const WHITE = '#e6e7e2',
    LIME = '#a8c62a',
    LIME2 = '#cfdf86',
    PINK = '#c8305f',
    PINK2 = '#d9718c',
    DARK = '#3a4044',
    GREY = '#a7abaa',
    WOOD = '#b98d5f';
  // ================================================================ tools
  const lerp = (a, b, t) => a + (b - a) * t,
    hash = (x, z) => {
      const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
  const C0 = new T.Color();
  function tri(b, color, p, q, r, shade = 1) {
    const ux = q[0] - p[0],
      uy = q[1] - p[1],
      uz = q[2] - p[2],
      vx = r[0] - p[0],
      vy = r[1] - p[1],
      vz = r[2] - p[2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-7) return;
    nx /= l;
    ny /= l;
    nz /= l;
    C0.set(color).multiplyScalar(shade);
    for (const v of [p, q, r]) {
      b.p.push(...v);
      b.n.push(nx, ny, nz);
      b.c.push(C0.r, C0.g, C0.b);
    }
  }
  const quad = (b, color, p, q, r, s, shade) => {
    tri(b, color, p, q, r, shade);
    tri(b, color, p, r, s, shade);
  };
  /** Flat polygon with holes, facing up (or down). */
  function flat(b, color, poly, y, holes = [], up = true) {
    const v = (a) => a.map((p) => new T.Vector2(p[0], p[1])),
      all = [...poly, ...holes.flat()];
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(v(poly), holes.map(v))) {
      const [a, c, d] = [all[i], all[j], all[k]],
        ny = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]);
      const t = [
        [a[0], y, a[1]],
        [c[0], y, c[1]],
        [d[0], y, d[1]],
      ];
      if (ny > 0 !== up) t.reverse();
      tri(b, color, ...t);
    }
  }
  /** Puts one builder into another, moved and turned. */
  const put = (b, s, x, y, z, ry = 0) => b.copy(s, x, y, z, ry);
  const q2 = (x, z, ry, a, d) => [x + Math.cos(ry) * a + Math.sin(ry) * d, z - Math.sin(ry) * a + Math.cos(ry) * d];
  /** Rounded open path, then cut into pieces of about `step` metres. */
  function route(p, r = 2, step = 1.6, bend = 4) {
    const o = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const [q, m, s] = [p[i - 1], p[i], p[i + 1]],
        a = Math.hypot(q[0] - m[0], q[1] - m[1]),
        c = Math.hypot(s[0] - m[0], s[1] - m[1]),
        k = Math.min(r, a * 0.45, c * 0.45),
        A = [lerp(m[0], q[0], k / a), lerp(m[1], q[1], k / a)],
        B = [lerp(m[0], s[0], k / c), lerp(m[1], s[1], k / c)];
      for (let t = 0; t <= bend; t++) {
        const u = t / bend;
        o.push([(1 - u) ** 2 * A[0] + 2 * u * (1 - u) * m[0] + u * u * B[0], (1 - u) ** 2 * A[1] + 2 * u * (1 - u) * m[1] + u * u * B[1]]);
      }
    }
    o.push(p.at(-1));
    const out = [o[0]];
    for (let i = 1; i < o.length; i++) {
      const a = o[i - 1],
        c = o[i],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 0.02) continue;
      const n = Math.max(1, Math.round(l / step));
      for (let k = 1; k <= n; k++) out.push([lerp(a[0], c[0], k / n), lerp(a[1], c[1], k / n)]);
    }
    return out;
  }
  /** Normals to the left (side 1) or right (-1) of a path, with mitred corners. */
  function normals(p, side, closed = false) {
    return p.map((m, i) => {
      const a = p[i - 1] ?? (closed ? p.at(-2) : null),
        c = p[i + 1] ?? (closed ? p[1] : null),
        u = a && [m[0] - a[0], m[1] - a[1]],
        v = c && [c[0] - m[0], c[1] - m[1]],
        f = (w) => {
          const l = Math.hypot(...w) || 1;
          return [(-w[1] / l) * side, (w[0] / l) * side];
        },
        n1 = f(u ?? v),
        n2 = f(v ?? u),
        k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k];
    });
  }
  /** Sweeps prof(s) = [[offset, y, colour of the strip to the next point], ...] along a path. */
  function sweep(b, p, n, prof, skip) {
    const S = [0];
    for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const Q = S.map((v) => prof(v)),
      runs = [];
    let a = -1;
    for (let i = 1; i <= p.length; i++) {
      const off = i === p.length || skip?.((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2);
      if (!off && a < 0) a = i - 1;
      if (off && a >= 0) {
        if (i - 1 > a) runs.push([a, i - 1]);
        a = -1;
      }
    }
    for (let j = 0; j + 1 < Q[0].length; j++)
      if (Q[0][j][2])
        for (const [f, t] of runs)
          b.sheet(
            Q[0][j][2],
            ID,
            t - f,
            1,
            (u, v, o) => {
              const i = Math.round(f + u * (t - f)),
                q = Q[i][v > 0.5 ? j + 1 : j];
              o.set(p[i][0] + n[i][0] * q[0], q[1], p[i][1] + n[i][1] * q[0]);
            },
            { kind: 1 },
          );
  }
  const near = (poly, x, z) => {
    let bd = 1e9,
      o = [x, z];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, az] = poly[j],
        dx = poly[i][0] - ax,
        dz = poly[i][1] - az,
        t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < bd) {
        bd = d;
        o = [ax + dx * t, az + dz * t];
      }
    }
    return [bd, o];
  };
  const circle = (x, z, r, n = 20) =>
    Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, z + Math.sin((i / n) * TAU) * r]);

  // ================================================================ builders and materials
  const shell = new Build(),
    pale = new Build(),
    glow = new Build(),
    hall = new Build(),
    drop = new Build(),
    glassP = [],
    plants = [];
  const shellM = painted({ side: T.DoubleSide, roughness: 0.7 }, 0.55),
    paleM = painted({ side: T.DoubleSide, roughness: 0.9, emissive: '#fff3e2', emissiveIntensity: 0.04 }, 0),
    hallM = painted({ roughness: 0.62, emissive: '#ffe6c2', emissiveIntensity: 0 }, 0.25),
    glowM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  // the big white funnels stand between the lamps: at night their light is held back where it piles up, so that they stay white and never burn out
  const uSoft = { value: 0 };
  {
    const was = paleM.onBeforeCompile,
      key = paleM.customProgramCacheKey?.() ?? '';
    paleM.onBeforeCompile = (q, r) => {
      was?.call(paleM, q, r);
      q.uniforms.uSoft = uSoft;
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSoft;')
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>\n{ float e = dot(reflectedLight.directDiffuse, vec3(.333)) / max(.004, dot(diffuseColor.rgb, vec3(.333))); reflectedLight.directDiffuse *= 1. / (1. + e * 3.2 * uSoft); reflectedLight.directSpecular *= 1. - uSoft; }`,
        );
    };
    paleM.customProgramCacheKey = () => key + 'soft';
  }
  const glassM = new T.MeshStandardMaterial({
    color: '#8fa9ad',
    roughness: 0.06,
    metalness: 0.35,
    transparent: true,
    opacity: 0.2,
    side: T.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.5,
  });
  const pane = (a, b, c, d) => glassP.push(...a, ...b, ...c, ...a, ...c, ...d);
  // ---- all printed things share one picture
  const AW = 1024,
    ac = document.createElement('canvas');
  ac.width = ac.height = AW;
  const ag = ac.getContext('2d');
  ag.fillStyle = '#fff';
  ag.fillRect(0, 0, AW, AW);
  let ax = 0,
    ay = 0,
    ah = 0;
  function ink(w, h, draw) {
    if (ax + w > AW) {
      ax = 0;
      ay += ah + 2;
      ah = 0;
    }
    ah = Math.max(ah, h);
    ag.save();
    ag.translate(ax, ay);
    ag.beginPath();
    ag.rect(0, 0, w, h);
    ag.clip();
    draw(ag, w, h);
    ag.restore();
    const r = [ax + 0.5, ay + 0.5, w - 1, h - 1];
    ax += w + 2;
    if (ay + h > AW) console.warn('centre: print sheet is full', ay + h);
    return r;
  }
  const text = (g, s, x, y, size, color, weight = 700, align = 'left') => {
    g.fillStyle = color;
    g.font = `${weight} ${size}px Archivo, Arial, sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
  };
  const label = (s, w, h, bg, fg, sub) =>
    ink(w, h, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      let z = h * (sub ? 0.46 : 0.6);
      do {
        g.font = `800 ${z}px Archivo, Arial, sans-serif`;
        z *= 0.95;
      } while (g.measureText(s).width > w * 0.9);
      text(g, s, w / 2, h * (sub ? 0.38 : 0.54), z, fg, 800, 'center');
      if (sub) text(g, sub, w / 2, h * 0.76, h * 0.2, fg, 600, 'center');
    });
  const sheets = { hall: { p: [], n: [], u: [] }, booth: { p: [], n: [], u: [] }, out: { p: [], n: [], u: [] } };
  /** A printed rectangle, middle at x y z, facing heading ry. */
  function print(k, r, x, y, z, w, h, ry = 0, tilt = 0) {
    const S = sheets[k],
      c = Math.cos(ry),
      s = Math.sin(ry),
      ct = Math.cos(tilt),
      st = Math.sin(tilt),
      P = (a, b) => {
        const d = -b * st,
          e = b * ct;
        return [x + c * a + s * d, y + e, z - s * a + c * d];
      },
      U = (a, b) => [(r[0] + a * r[2]) / AW, 1 - (r[1] + b * r[3]) / AW];
    const v = [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)],
      t = [U(0, 1), U(1, 1), U(1, 0), U(0, 0)];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      S.p.push(...v[i]);
      S.n.push(s * ct, st, c * ct);
      S.u.push(...t[i]);
    }
  }

  // ================================================================ the glass walls. Foot stands back, head leans out to the roof edge
  const TOP = 8.6,
    line = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  /** foot a -> b, head c -> d, doors: [[from, to], ...] in metres along the foot. */
  function facade(a, b, c, d, doors = []) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      at = (s, y) => {
        const f = line(a, b, s / L),
          h = line(c, d, s / L),
          t = y / TOP;
        return [lerp(f[0], h[0], t), y, lerp(f[1], h[1], t)];
      },
      vv = (s, y) => V(...at(s, y)),
      DH = 2.9,
      cut = [0, ...doors.flat(), L],
      ends = new Set(doors.flat());
    for (let i = 0; i < cut.length - 1; i++) {
      const s0 = cut[i],
        s1 = cut[i + 1],
        door = i % 2 === 1,
        y0 = door ? DH : 0,
        n = Math.max(1, Math.round((s1 - s0) / 1.55));
      pane(at(s0, y0), at(s1, y0), at(s1, TOP), at(s0, TOP));
      if (!door) {
        shell.bar(WHITE, vv(s0, 0.1), vv(s1, 0.1), 0.1, 9);
        const p = at(s0, 0),
          q = at(s1, 0);
        ctx.wall(p[0], p[2], q[0], q[2], 0.3, 0, 4.6, true);
      } else {
        shell.bar(WHITE, vv(s0, DH), vv(s1, DH), 0.13, 9);
        /* open sliding leaves */ for (const [u, w] of [
          [s0, 1],
          [s1, -1],
        ]) {
          const p = at(u - w * 0.05, 0),
            q = at(u - w * 1.7, 0),
            e = 0.16,
            k = [b[1] - a[1], a[0] - b[0]].map((v) => (v / L) * e);
          pane(
            [p[0] + k[0], 0.05, p[2] + k[1]],
            [q[0] + k[0], 0.05, q[2] + k[1]],
            [q[0] + k[0], DH, q[2] + k[1]],
            [p[0] + k[0], DH, p[2] + k[1]],
          );
        }
      }
      for (let k = 0; k <= n; k++) {
        const s = lerp(s0, s1, k / n),
          e = ends.has(s);
        if (k === 0 && i > 0) continue;
        shell.bar(WHITE, vv(s, e ? 0 : y0), vv(s, TOP), e ? 0.1 : 0.055, 8);
      }
    }
    for (const y of [1.45, 6.9]) {
      if (y > DH) shell.bar(WHITE, vv(0, y), vv(L, y), 0.05, 8);
      else for (let i = 0; i < cut.length - 1; i += 2) shell.bar(WHITE, vv(cut[i], y), vv(cut[i + 1], y), 0.035, 8);
    }
    return at;
  }
  // west to south, south, south to east, north. Same slope everywhere
  const D1 = [0.733, 0.681],
    D2 = [0.718, -0.696],
    sw = (t, o = 0) => [-24.2 + D1[0] * t + D1[1] * o, 6.1 + D1[1] * t - D1[0] * o],
    se = (t, o = 0) => [3.5 + D2[0] * t + D2[1] * o, 23.1 + D2[1] * t - D2[0] * o];
  facade(sw(-0.6), sw(22.9), sw(-1.6, -1.35), sw(23.2, -1.35), [[7.9, 12.9]]);
  facade(sw(22.9), [-5.4, 23.7], sw(23.2, -1.35), [-6, 25]);
  facade([-5.4, 23.7], [1.7, 24.1], [-6, 25], [1.9, 25.4], [[0.6, 5.6]]);
  facade([1.7, 24.1], se(0), [1.9, 25.4], se(0.2, -1.35));
  facade(se(0), se(23), se(0.2, -1.35), se(23.6, -1.35), [[11.7, 16.7]]);
  facade(se(23), [20.5, 6.2], se(23.6, -1.35), [21, 6.4]);
  facade(
    [11.4, -12.4],
    [-10.2, -11.1],
    [11.9, -13.75],
    [-10.15, -12.4],
    [
      [1.4, 5.0],
      [8.8, 14.0],
    ],
  );

  // ================================================================ bands: roof edge with lime chamfer and planting, and the grey folded canopy over the doors
  const EDGE = [
    [
      [12, -14],
      [-10.1, -12.7],
    ],
    [
      [-25.3, 5.6],
      [-25.3, 7.3],
      [-8.5, 22.9],
      [-8.7, 27.5],
      [-15.4, 34.6],
      [-17.6, 35.2],
    ],
    [
      [-15.2, 41.1],
      [-11.4, 39.9],
      [21.1, 8.3],
      [21.1, 6.5],
    ],
  ];
  const wave = (s, a, b) => {
    const k = (s / a + b) % 1;
    return clamp(Math.min(k, 1 - k) * 7 - 0.9, 0, 1);
  };
  EDGE.forEach((e, k) => {
    const p = route(e, 2.6, 1.7),
      mid = p[p.length >> 1],
      m2 = p[(p.length >> 1) + 1],
      t = normals([mid, m2], 1)[0],
      side = inside(CC, mid[0] + t[0] * 0.6, mid[1] + t[1] * 0.6) ? -1 : 1,
      n = normals(p, side);
    const pf = low ? p : route(e, 2.6, 0.55, 14),
      nf = low ? n : normals(pf, side);
    sweep(shell, pf, nf, (s) => {
      const h = wave(s, 17, 0.2 + k * 0.3),
        g = wave(s, 23, 0.65 + k * 0.2);
      return [
        [-1.5 - g * 0.5, 8.5, LIME2],
        [-1.5 - g * 0.5, 7.86, LIME],
        [-0.4, 8.3, LIME2],
        [0.55 + g * 0.2, 8.45 - g * 0.15, LIME],
        [0.95, 8.8 + g * 0.45, WHITE],
        [1.0, 9.95 - h * 0.35, LIME],
        [0.55, 10.2 - h * 0.1, LIME2],
        [0.42, 10.55 + h * 0.2, '#e6edc0'],
        [0, 10.55 + h * 0.2, LIME2],
        [-0.02, RY, '#e9ece4'],
        [-0.75, RY + 0.36, '#e9ece4'],
        [-0.78, RY, null],
      ];
    });
    shell.tube(
      PINK,
      pf
        .filter((_, i) => low || i % 2 === 0 || i === pf.length - 1)
        .map(([x, z], i, A) => {
          const q = low ? i : Math.min(pf.length - 1, i * 2);
          return [x + nf[q][0] * 0.2, 11.02, z + nf[q][1] * 0.2];
        }),
      0.035,
      { seg: 6, steps: low ? p.length : pf.length },
    );
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        ma = n[i - 1],
        mb = n[i],
        w = (q, m, o, y) => V(q[0] + m[0] * o, y, q[1] + m[1] * o);
      {
        const y = 8.27,
          e = (q, m, o) => [q[0] + m[0] * o, y, q[1] + m[1] * o];
        quad(glow, '#fff2d6', e(a, ma, -0.3), e(b, mb, -0.3), e(b, mb, -0.42), e(a, ma, -0.42));
      }
      if (i % 2) shell.bar(PINK, w(b, mb, 0.2, 10.5), w(b, mb, 0.2, 11.02), 0.022, 4);
      ctx.wall(a[0], a[1], b[0], b[1], 0.5, RY - 0.6, RY + 1.2, false);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let c = 0; c < l; c += 0.75) {
        const x = lerp(a[0], b[0], c / l) - n[i][0] * 0.32,
          z = lerp(a[1], b[1], c / l) - n[i][1] * 0.32;
        if (hash(x, z) > 0.2)
          plants.push({
            b: [{ p: V(x, RY + 0.62 + hash(z, x) * 0.2, z), r: 0.42, f: 0.75 }],
            n: 9,
            s: 0.2,
            c: hash(x + 3, z) > 0.5 ? '#b9d67c' : '#93b765',
          });
        if (hash(z, x) > 0.62)
          for (let j = 0; j < 5; j++)
            shell.add(
              new T.TetrahedronGeometry(0.04),
              j % 3 ? '#e2559a' : '#fbeef4',
              x + R(-0.35, 0.35),
              RY + 0.95 + R(-0.12, 0.2),
              z + R(-0.35, 0.35),
              R(0, 6),
            );
      }
    }
  });
  // canopy at level 2, folded, with a strip of frosted glass, where the hall itself stands
  for (const [e, r] of [
    [
      [
        [12.6, -14],
        [-10.6, -12.7],
      ],
      1,
    ],
    [
      [
        [-25.9, 6.6],
        [-8.6, 22.7],
        [-6.6, 25],
        [1.8, 25.4],
        [4.6, 24.2],
        [21.6, 7.8],
      ],
      2.2,
    ],
  ]) {
    const p = route(e, r, 2.1),
      t = normals([p[2], p[3]], 1)[0],
      side = inside(CC, p[2][0] + t[0], p[2][1] + t[1]) ? -1 : 1,
      n = normals(p, side);
    const pf = low ? p : route(e, r, 0.6, 14),
      nf = low ? n : normals(pf, side);
    sweep(shell, pf, nf, (s) => {
      const h = wave(s, 13, 0.4);
      return [
        [-0.95, 4.35, '#8d9292'],
        [0.5, 4.5 + h * 0.12, null],
        [1.0, 4.62 + h * 0.1, '#a3a8a8'],
        [1.95, 4.72 + h * 0.18, WHITE],
        [2.05, 5.2, WHITE],
        [1.3, 5.72 - h * 0.2, '#dfe2de'],
        [-0.62, 5.75, null],
      ];
    });
    for (let i = 1; i < p.length; i++) {
      const w = (q, m, o, y) => [q[0] + m[0] * o, y, q[1] + m[1] * o];
      pane(w(p[i - 1], n[i - 1], 0.5, 4.56), w(p[i], n[i], 0.5, 4.56), w(p[i], n[i], 1.0, 4.67), w(p[i - 1], n[i - 1], 1.0, 4.67));
      if (i % 2) {
        const a = w(p[i], n[i], -0.3, 4.36),
          b = w(p[i], n[i], -0.05, 4.4),
          c = w(p[i - 1], n[i - 1], -0.05, 4.4),
          d = w(p[i - 1], n[i - 1], -0.3, 4.36);
        quad(glow, '#fff3d8', a, b, c, d);
      }
    }
  }

  // ================================================================ roof plate with the open well, soffit of folded white triangles
  const HOLE = PLAN.smooth(PLAN.inset(WELL, 0.9), 1.6, 4),
    wellR = [...route([...HOLE, HOLE[0]], 0.05, 0.8)],
    wellF = low
      ? wellR
      : route([...PLAN.smooth(PLAN.inset(WELL, 0.9), 1.6, 12), PLAN.smooth(PLAN.inset(WELL, 0.9), 1.6, 12)[0]], 0.05, 0.35),
    gate = (x, z) => x > 2.5 && x < 4.9 && z < -1.8;
  const FUN = [
    [-11.2, 8.6, 1.75, 3.9],
    [13.4, 8.4, 1.6, 3.6],
    [1.4, 20.1, 1.65, 3.0],
  ]; // x, z, foot, head
  const DECK = PLAN.inset(CC, -0.35);
  {
    const H2 = PLAN.inset(HOLE, -0.55),
      C2 = PLAN.inset(CC, 0.5),
      G = 2.5,
      at = (i, j) => {
        let x = -28 + i * G + ((j % 2) * G) / 2,
          z = -16 + j * G * 0.87;
        if (inside(H2, x, z)) [x, z] = near(H2, x, z)[1];
        else if (!inside(C2, x, z)) [x, z] = near(C2, x, z)[1];
        return [
          x,
          8.5 - 0.06 - hash(x, z) * 0.55 * clamp((near(CC, x, z)[0] - 1.6) * 1.2, 0, 1) * clamp((near(HOLE, x, z)[0] - 1.1) * 1.4, 0, 1),
          z,
        ];
      };
    for (let j = 0; j < 28; j++)
      for (let i = 0; i < 22; i++) {
        const o = j % 2,
          a = at(i, j),
          b = at(i + 1, j),
          c = at(i + o, j + 1),
          d = at(i + 1 + o, j + 1);
        for (const t of o
          ? [
              [a, b, d === c ? c : at(i + 1, j + 1)],
              [a, at(i, j + 1), at(i + 1, j + 1)],
            ]
          : [
              [a, b, c],
              [b, c, d],
            ]) {
          const x = (t[0][0] + t[1][0] + t[2][0]) / 3,
            z = (t[0][2] + t[1][2] + t[2][2]) / 3;
          if (!inside(C2, x, z) || inside(H2, x, z)) continue;
          tri(pale, WHITE, ...t, 0.76 + hash(x * 3, z) * 0.26);
        }
      }
  }
  const wn = normals(
    wellR,
    inside(HOLE, wellR[1][0] + 0.2 * normals(wellR, 1, true)[1][0], wellR[1][1] + 0.2 * normals(wellR, 1, true)[1][1]) ? -1 : 1,
    true,
  ); // away from the hole
  const wside = inside(HOLE, wellR[1][0] + 0.2 * normals(wellR, 1, true)[1][0], wellR[1][1] + 0.2 * normals(wellR, 1, true)[1][1]) ? -1 : 1;
  sweep(
    shell,
    wellF,
    low ? wn : normals(wellF, wside, true),
    (s) => {
      const h = wave(s, 11, 0.3);
      return [
        [1.0 + h * 0.5, 8.5, WHITE],
        [1.0 + h * 0.5, 7.9, PINK2],
        [0, 8.2, PINK],
        [-0.05, 8.75 + h * 0.3, WHITE],
        [0, 9.55 + h * 0.15, PINK2],
        [0.12, 10.45, '#f1c9d4'],
        [0.5, 10.45, WHITE],
        [0.55, RY, null],
      ];
    },
    (x, z) => gate(x, z),
  );
  quad(shell, WHITE, [2.4, 8.4, -3.45], [5, 8.4, -3.45], [5, RY, -3.45], [2.4, RY, -3.45]);
  for (let i = 1; i < wellR.length; i++) {
    const a = wellR[i - 1],
      b = wellR[i],
      mx = (a[0] + b[0]) / 2,
      mz = (a[1] + b[1]) / 2;
    if (gate(mx, mz)) continue;
    const w = (k) => V(wellR[k][0] + wn[k][0] * 0.3, 10.86, wellR[k][1] + wn[k][1] * 0.3);
    shell.bar(PINK, w(i - 1), w(i), 0.03, 10);
    if (i % 3 === 0) shell.bar(PINK, w(i).setY(10.4), w(i), 0.02, 4);
    if (hash(i * 0.37, 2) > 0.45) {
      plants.push({ b: [{ p: V(mx, 10.42, mz), r: 0.4, f: 0.7 }], n: 10, s: 0.17, c: '#a3c46b' });
      for (let j = 0; j < 7; j++)
        shell.add(
          new T.TetrahedronGeometry(0.04),
          j % 4 ? '#e2559a' : '#fbeef4',
          mx + R(-0.4, 0.4),
          10.5 + R(-0.15, 0.25),
          mz + R(-0.4, 0.4),
          R(0, 6),
        );
    }
    ctx.wall(
      ...w(i - 1)
        .toArray()
        .filter((_, k) => k !== 1),
      ...w(i)
        .toArray()
        .filter((_, k) => k !== 1),
      0.5,
      RY - 0.7,
      RY + 1.1,
      false,
    );
  }
  {
    let k = 0,
      bd = 1e9,
      c = 0;
    HOLE.forEach((h, i) =>
      DECK.forEach((d, j) => {
        const l = Math.hypot(h[0] - d[0], h[1] - d[1]);
        if (l < bd) {
          bd = l;
          k = i;
          c = j;
        }
      }),
    );
    const ring = [...HOLE.slice(k), ...HOLE.slice(0, k + 1)];
    ctx.floor([...DECK.slice(0, c + 1), ...ring, ...DECK.slice(c)], RY, { name: 'roof garden' });
  }
  ctx.floor(PLAN.inset(CC, -1), 0, { ceil: 8.1, name: 'Campus Centre' });

  // ---- funnels: white, folded, wide at the head, a ring of light where they meet the soffit
  for (const [x, z, r0, r1] of FUN) {
    const prof = new T.CatmullRomCurve3(
      [
        [r0 * 0.94, 0.0],
        [r0 * 0.86, 0.12],
        [r0 * 0.6, 1.3],
        [r0 * 0.445, 2.9],
        [r0 * 0.5, 4.4],
        [r0 * 0.84, 5.9],
        [r1 * 0.6, 7.1],
        [r1 * 0.84, 7.8],
        [r1 * 1.0, 8.32],
      ].map(([a, y]) => new T.Vector3(a, y, 0)),
      false,
      'centripetal',
    )
      .getPoints(low ? 14 : 60)
      .map((v) => [v.x, v.y]);
    pale
      .surface('plaster')
      .lathe('#e4e5e0', prof, x, 0, z, { seg: low ? 22 : -84 })
      .surface()
      .lathe(
        '#9a9d99',
        [
          [r0 * 0.945, 0.03],
          [r0 * 0.945, 0.1],
          [r0 * 0.9, 0.115],
        ],
        x,
        0,
        z,
        { seg: low ? 22 : -84 },
      );
    pale.add(new T.TorusGeometry(r1, 0.09, 4, 30), LIME, x, 8.2, z, 0, Math.PI / 2);
    glow.add(new T.TorusGeometry(r1 + 0.22, 0.05, 4, 30), '#fff6e2', x, 8.12, z, 0, Math.PI / 2);
    ctx.disc(x, z, r0 * 0.8, 0, 5, true);
    /* stepped timber seat round a part of the foot, as in the plan */ const a0 = z > 15 ? 2.6 : x < 0 ? -1.2 : -1.7,
      N = 12;
    for (let i = 0; i < N; i++) {
      const p = a0 + (i / N) * 2.5,
        q = a0 + ((i + 1) / N) * 2.5,
        w = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
      for (const [ra, rb, y] of [
        [r0 * 0.7, r0 + 0.25, 0.86],
        [r0 + 0.25, r0 + 0.8, 0.44],
      ]) {
        quad(hall, WOOD, w(p, ra, y), w(q, ra, y), w(q, rb, y), w(p, rb, y));
        quad(hall, WHITE, w(p, rb, y), w(q, rb, y), w(q, rb, 0), w(p, rb, 0));
      }
    }
    for (let i = 0; i < 5; i++) {
      const p = a0 + ((i + 0.5) / 5) * 2.5;
      ctx.disc(x + Math.cos(p) * r0, z + Math.sin(p) * r0, 0.75, 0, 0.9, false);
    }
  }
  // round columns
  const COL = [
    sw(3.4, 0.8),
    sw(7.2, 0.8),
    sw(13.7, 0.8),
    sw(19, 0.8),
    se(2.4, 0.8),
    se(6.3, 0.8),
    se(11, 0.8),
    se(17.4, 0.8),
    [-3.7, -10.5],
    [3.3, -10.7],
    [-9.2, -5.2],
    [-5.6, 22.5],
    [0.6, 23.1],
  ];
  for (const [x, z] of COL) {
    pale.cyl('#eceee9', x, 0, z, 0.27, 8.4, 0.27, 14);
    hall.cyl(DARK, x, 0, z, 0.3, 0.12, 0.3, 14);
    ctx.disc(x, z, 0.3, 0, 5, false);
  }
  for (const [x, z] of [
    [-5.2, 28.9],
    [-13.5, 36.6],
    [0.2, 27.6],
    [-8.6, 35.6],
  ]) {
    shell.cyl('#e6e8e3', x, 0, z, 0.4, 8.5, 0.4, 16);
    ctx.disc(x, z, 0.42, 0, 8.5, false);
  }
  // light lines under the soffit
  for (const [x, z, l, r] of [
    [-4, -8.6, 4.5, 0],
    [4.6, -7.4, 4.5, 0],
    [-9.6, -2, 4, 1.45],
    [-17.5, 8, 4.5, -0.75],
    [-14.5, 11.5, 4.5, -0.75],
    [-8.3, 17.6, 4.5, -0.75],
    [-3.2, 20.8, 4.5, -0.1],
    [5.6, 19.4, 4.5, 0.77],
    [9.6, 14.4, 4.5, 0.77],
    [17, 8, 3, 0.77],
    [8.6, 2.4, 3, 1.5],
    [-9.5, 32, 5, 0.85],
  ])
    glow.box('#fff4de', x, 7.86, z, l, 0.05, 0.1, r);
  for (const [x, z] of [
    [0, -8],
    [-8, 0],
    [-16.5, 10.5],
    [-6.5, 17.5],
    [5.6, 16.8],
    [7.6, -1.8],
    [-1, 11.5],
    [10, 12.5],
  ])
    ctx.lamp(x, 5.4, z, 19, 15, '#ffe9c9', 0.3);

  // ================================================================ the white stair in the well: one and a quarter turns, then a bridge north to the roof
  const SC = [1, 4.4],
    SR = 2.7,
    TURN = TAU * 1.25,
    W2 = 1.0,
    sp = (u, r) => {
      const a = TURN * (1 - u);
      return [SC[0] + Math.cos(a) * r, SC[1] + Math.sin(a) * r];
    };
  {
    const N = 60,
      v = (u, r, y) => {
        const p = sp(u, r);
        return [p[0], y, p[1]];
      },
      ri = SR - W2,
      ro = SR + W2;
    for (let i = 0; i < N; i++) {
      const u = i / N,
        w = (i + 1) / N,
        y = ((i + 1) * RY) / N,
        y0 = (i * RY) / N;
      quad(shell, '#8b8f8e', v(u, ri, y), v(w, ri, y), v(w, ro, y), v(u, ro, y));
      quad(shell, '#6d7271', v(u, ri, y0), v(u, ro, y0), v(u, ro, y), v(u, ri, y));
      quad(
        shell,
        '#c9ccc7',
        v(u, ri, y - 0.02),
        v(u + (w - u) * 0.12, ri, y - 0.02),
        v(u + (w - u) * 0.12, ro, y - 0.02),
        v(u, ro, y - 0.02),
      );
      if (i % 2 === 0)
        for (const [r, s] of [
          [ri, -1],
          [ro, 1],
        ]) {
          const r2 = r + s * 0.12,
            a = v(u, r2, y0),
            b = v((i + 2) / N, r2, y + RY / N);
          ctx.wall(a[0], a[2], b[0], b[2], 0.16, Math.max(0, y0 - 0.45), y + 1.1, false);
        }
    }
    const M = low ? 60 : 260,
      face = (f, both = false) =>
        shell
          .surface('plaster')
          .sheet(
            WHITE,
            ID,
            M,
            1,
            (u, q, o) => {
              const [r, y] = f(u, q),
                p = sp(u, r);
              o.set(p[0], y, p[1]);
            },
            { both },
          )
          .surface(),
      lo = (u) => Math.max(0, u * RY - 0.5);
    for (const [r, s] of [
      [ri, -1],
      [ro, 1],
    ]) {
      const r2 = r + s * 0.12;
      face((u, q) => [r, u * RY - 0.02 + q * 1.04]);
      face((u, q) => [r2, lo(u) + q * (u * RY + 1.0 - lo(u))]);
      shell
        .surface('plaster')
        .sheet(WHITE, ID, M, low ? 1 : 5, (u, q, o) => {
          const t = q * Math.PI,
            p = sp(u, (r + r2) / 2 - s * Math.cos(t) * 0.06);
          o.set(p[0], u * RY + 1.0 + Math.sin(t) * 0.05, p[1]);
        })
        .surface();
    }
    face((u, q) => [ri - 0.12 + q * (W2 * 2 + 0.24), lo(u) + 0.0]);
    shell
      .surface('metal')
      .tube(
        '#25292b',
        Array.from({ length: low ? 40 : 90 }, (_, i, A) => {
          const u = i / ((low ? 40 : 90) - 1),
            p = sp(u, ro - 0.07);
          return [p[0], u * RY + 0.9, p[1]];
        }),
        0.024,
        { seg: 8, steps: low ? 60 : 220 },
      )
      .surface();
    for (let i = 0; i < 30; i++) {
      const a = sp(i / 30, SR),
        b = sp((i + 1) / 30, SR),
        e = 0.16,
        ya = (i / 30) * RY,
        yb = ((i + 1) / 30) * RY;
      ctx.ramp(
        [lerp(a[0], b[0], -e), lerp(ya, yb, -e), lerp(a[1], b[1], -e)],
        [lerp(a[0], b[0], 1 + e), Math.min(RY, lerp(ya, yb, 1 + e)), lerp(a[1], b[1], 1 + e)],
        W2 * 2,
      );
    }
    const x = SC[0] + SR,
      z0 = SC[1] + 0.3,
      z1 = -4.2;
    shell.box('#8b8f8e', x, RY - 0.08, (z0 + z1) / 2, 2, 0.08, z0 - z1);
    shell.box(WHITE, x, RY - 0.45, (z0 + z1) / 2, 2.24, 0.36, z0 - z1);
    for (const s of [-1, 1]) {
      shell.box(WHITE, x + s * 1.06, RY - 0.4, (z0 + z1) / 2 + 0.3, 0.12, 1.42, z0 - z1 - 0.6);
      shell.bar('#25292b', V(x + s * 0.94, RY + 0.9, z0), V(x + s * 0.94, RY + 0.9, z1 + 0.6), 0.028, 5);
      ctx.wall(x + s * 1.06, z0, x + s * 1.06, z1 + 0.5, 0.16, RY - 0.6, RY + 1.1, false);
    }
    ctx.floor(
      [
        [x - 1.05, z0],
        [x + 1.05, z0],
        [x + 1.05, z1],
        [x - 1.05, z1],
      ],
      RY,
      { name: 'stair bridge' },
    );
    for (const [a, y0, y1] of [
      [0.4, 3.4, 11.4],
      [2.5, 2.6, 10.2],
      [4.6, 4.4, 12],
    ])
      glow.cyl('#fff2d2', SC[0] + Math.cos(a) * 0.5, y0, SC[1] + Math.sin(a) * 0.5, 0.045, y1 - y0, 0.045, 8);
    shell.cyl('#e6e8e3', SC[0], 0, SC[1], 0.16, 12.2, 0.1, 10);
    ctx.disc(...SC, 0.9, 0, 2, false);
    hall.cyl('#d8dbd5', SC[0], 0, SC[1], 1.25, 0.34, 1.2, 20);
    plants.push({
      b: [0, 1, 2, 3, 4].map((i) => ({ p: V(SC[0] + Math.cos(i * 1.26) * 0.7, 0.75, SC[1] + Math.sin(i * 1.26) * 0.7), r: 0.55, f: 0.9 })),
      n: 14,
      s: 0.24,
      c: '#8fb765',
    });
  }

  // ================================================================ clear lift, west of the north door
  const LX = -7.9,
    LZ = -8.9;
  {
    const h = 12.6;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      shell.bar(WHITE, V(LX + a * 1.05, 0, LZ + b * 1.05), V(LX + a * 1.05, h, LZ + b * 1.05), 0.08, 4);
    for (const y of [2.5, 5, 7.6, 12.1, h])
      for (const [a, b, c, d] of [
        [-1, -1, 1, -1],
        [1, -1, 1, 1],
        [1, 1, -1, 1],
        [-1, 1, -1, -1],
      ])
        shell.bar(WHITE, V(LX + a * 1.05, y, LZ + b * 1.05), V(LX + c * 1.05, y, LZ + d * 1.05), 0.05, 4);
    for (const [a, b, c, d] of [
      [-1, -1, 1, -1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
      [1, -1, 1, 1],
    ])
      pane([LX + a, 0, LZ + b], [LX + c, 0, LZ + d], [LX + c, h, LZ + d], [LX + a, h, LZ + b]);
    shell.box(WHITE, LX, h, LZ, 2.5, 0.16, 2.5);
    hall.box('#c9cdca', LX, 0.08, LZ, 1.8, 0.1, 1.8);
    hall.box('#c9cdca', LX, 2.35, LZ, 1.8, 0.14, 1.8);
    hall.box('#3b4043', LX - 0.86, 0.18, LZ, 0.06, 2.2, 1.8);
    glow.box('#fff6e2', LX, 2.32, LZ, 1.2, 0.03, 1.2);
    hall.box(DARK, LX + 1.12, 1.05, LZ + 1.25, 0.06, 0.34, 0.16);
    ctx.rbox(LX, LZ, 2.2, 2.2, 0, 0, 3.2, true);
    ctx.rbox(LX, LZ, 2.2, 2.2, 0, RY - 0.4, RY + 3, true);
    ctx.lift('cc-lift', 'Campus Centre', [
      { level: 'Level 1', y: 0, x: LX + 2.0, z: LZ, h: Math.PI / 2, note: 'the glass hall' },
      { level: 'Level 3', y: RY, x: LX + 2.0, z: LZ, h: Math.PI / 2, note: 'roof garden, to buildings 1, 2 and 3' },
    ]);
  }

  // ================================================================ floors
  const floorB = new Build();
  flat(floorB, '#c9c7bd', PLAN.inset(CC, 0.02), 0.035);
  flat(floorB, '#8d908d', DECK, RY + 0.01, [HOLE]);
  {
    /* a paler sweep of concrete round the well, and on to building 1 */ const a = PLAN.inset(HOLE, -2.05),
      b = PLAN.inset(HOLE, -1.0);
    flat(floorB, '#d6d5cc', a, RY + 0.018, [b]);
    const c = route(
        [
          [-7.4, 18.6],
          [-7.0, 27.8],
          [-14.6, 37.4],
        ],
        4,
        1.5,
      ),
      m = normals(c, 1);
    for (let i = 1; i < c.length; i++)
      quad(
        floorB,
        '#d6d5cc',
        ...[
          [i - 1, -0.55],
          [i, -0.55],
          [i, 0.55],
          [i - 1, 0.55],
        ].map(([k, o]) => [c[k][0] + m[k][0] * o, RY + 0.019, c[k][1] + m[k][1] * o]),
      );
  }
  const terr = canvas(512, 512, (g, W) => {
    g.fillStyle = '#c6c7c1';
    g.fillRect(0, 0, W, W);
    const c = ['#8d918e', '#e9e8e1', '#a7a49a', '#6b7070', '#d8d4c6', '#b7b9b3'];
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = c[i % 6];
      g.globalAlpha = R(0.35, 0.9);
      const s = R(0.8, 3.4);
      g.beginPath();
      g.ellipse(rnd() * W, rnd() * W, s, s * R(0.5, 1), R(0, 3), 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.5;
    g.fillStyle = '#7f8482';
    g.fillRect(0, 0, W, 2);
    g.fillRect(0, 0, 2, W);
  });
  terr.wrapS = terr.wrapT = T.RepeatWrapping;
  const fg = floorB.geo(),
    fp = fg.attributes.position,
    fu = new Float32Array(fp.count * 2);
  for (let i = 0; i < fp.count; i++) {
    fu[i * 2] = fp.getX(i) / 2.4;
    fu[i * 2 + 1] = fp.getZ(i) / 2.4;
  }
  fg.setAttribute('uv', new T.BufferAttribute(fu, 2));
  const floorM = new T.MeshStandardMaterial({
      map: terr,
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.02,
      emissive: '#ffe6c2',
      emissiveMap: terr,
      emissiveIntensity: 0,
    }),
    floorMesh = new T.Mesh(fg, floorM);
  floorMesh.receiveShadow = floorMesh.castShadow = true;
  // inlaid lines that run together towards the south, from the plan
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const a = [s * (8.2 - i * 1.05) - 0.3, -10.9],
        b = [s * (5.8 - i * 0.62) - 0.6, 9.5],
        c = [s * (4.6 - i * 0.62) - 1, 22.8];
      for (const [p, q] of [
        [a, b],
        [b, c],
      ]) {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        hall.box(
          i === 2 ? LIME : '#8b908d',
          (p[0] + q[0]) / 2,
          0.03,
          (p[1] + q[1]) / 2,
          0.05,
          0.012,
          l,
          Math.atan2(q[0] - p[0], q[1] - p[1]),
        );
      }
    }
  for (const [a, b, w] of [
    [sw(7.9, 0.9), sw(12.9, 0.9), 1.5],
    [[-4.8, 22.8], [0.2, 23.1], 1.5],
    [se(11.7, 0.9), se(16.7, 0.9), 1.5],
    [[-2.6, -10.5], [2.6, -10.8], 1.4],
  ]) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    hall.box('#4c5254', x, 0.03, z, Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.2, 0.02, w, Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
  }

  // ================================================================ things in the hall
  // ---- grand piano, near the south-east glass
  const PN = [6.1, 18.0, -2.5];
  hall.cyl('#d5d7d1', PN[0], 0.02, PN[1], 2.2, 0.03, 2.2, 28);
  // ---- one-stop student counter, backs on to building 2
  const CT = [-15.0, 6.0, 0.575];
  {
    const b = new Build();
    b.box(WHITE, 0, 0.1, 0, 5.6, 0.92, 0.7);
    b.box(DARK, 0, 0, 0, 5.4, 0.1, 0.6);
    b.box(WOOD, 0, 1.02, 0.03, 5.8, 0.05, 0.84);
    b.box(LIME, 0, 0.32, 0.36, 5.6, 0.16, 0.02);
    b.box(WHITE, 0, 0, -1.75, 6.2, 3.1, 0.14);
    b.box(LIME, 0, 3.1, -1.75, 6.2, 0.08, 0.2);
    b.box('#dfe2dd', 0, 0.02, -1.5, 5.6, 0.9, 0.36);
    for (const x of [-1.7, 1.2]) {
      b.box('#1c2022', x, 1.2, -0.05, 0.52, 0.32, 0.03);
      b.box('#1c2022', x, 1.07, -0.05, 0.12, 0.14, 0.1);
    }
    b.box('#e9ebe6', 2.35, 1.07, 0, 0.36, 0.28, 0.34);
    b.box('#2c3133', 2.35, 1.16, 0.18, 0.24, 0.03, 0.02);
    for (let i = 0; i < 9; i++)
      b.box(['#d9674a', '#4f9c93', '#e6b04a', '#33506e'][i % 4], -2.4 + i * 0.36, 0.92, -1.5, 0.26, 0.3 + (i % 3) * 0.06, 0.26);
    for (let i = 0; i < 4; i++) {
      b.bar('#b9bdbb', V(-1.8 + i * 1.2, 0, 1.9), V(-1.8 + i * 1.2, 0.95, 1.9), 0.03, 8);
      b.cyl('#5b6163', -1.8 + i * 1.2, 0, 1.9, 0.17, 0.03, 0.17, 14);
      if (i) b.box('#2f6d8c', -2.4 + i * 1.2, 0.84, 1.9, 1.18, 0.06, 0.015);
    }
    put(hall, b, CT[0], 0, CT[1], CT[2]);
    ctx.rbox(CT[0], CT[1], 5.8, 0.85, CT[2], 0, 1.1, false);
    const w = q2(...CT, 0, -1.75);
    ctx.rbox(w[0], w[1], 6.2, 0.2, CT[2], 0, 3.1, true);
    const o = q2(...CT, 0, 1.9);
    ctx.rbox(o[0], o[1], 3.6, 0.1, CT[2], 0, 1, false);
    print(
      'hall',
      label('ONE-STOP STUDENT COUNTER', 512, 64, '#1f5a44', '#ffffff', 'cards, forms, keys, lost and found, general panic'),
      ...((p) => [p[0], 2.45, p[1]])(q2(...CT, -0.6, -1.66)),
      4.2,
      0.52,
      CT[2],
    );
    print(
      'hall',
      ink(128, 64, (g, w2, h) => {
        g.fillStyle = '#101416';
        g.fillRect(0, 0, w2, h);
        text(g, 'NOW SERVING', 64, 14, 11, '#8fa3a8', 700, 'center');
        text(g, '0047', 64, 40, 36, '#ff9a4a', 800, 'center');
      }),
      ...((p) => [p[0], 2.42, p[1]])(q2(...CT, 2.35, -1.66)),
      1.0,
      0.5,
      CT[2],
    );
  }
  // ---- digital notice pillar
  const NP = [-5.3, 9.3, 0.5];
  const sc = document.createElement('canvas');
  sc.width = 256;
  sc.height = 512;
  const sg = sc.getContext('2d'),
    st = new T.CanvasTexture(sc);
  st.colorSpace = T.SRGBColorSpace;
  st.anisotropy = 4;
  const PAGES = [
    [
      'TODAY',
      '#1f5a44',
      [
        '10.00  Campus tour, meet at the model',
        '12.30  Lunch concert at the piano',
        '15.00  Kite club, field',
        '19.00  Studio talk: joints',
        '21.00  Board games, block 57',
      ],
    ],
    [
      'PLEASE',
      '#8d2f4e',
      [
        'Lab bookings open at 9 am.',
        'Laser slots go in 4 minutes.',
        'Do not cut PVC. Ever.',
        'Do not sleep on the',
        'cutting mats either.',
      ],
    ],
    [
      'LOST',
      '#33506e',
      [
        '1 scale ruler, 1:50 side worn',
        '1 AirCon remote (whose?)',
        '1 left shoe, size 42',
        '3 umbrellas, all black',
        '1 model of a very small house',
      ],
    ],
    [
      'DSBJ',
      '#b0641c',
      ['Leftover catering,', 'building 2 level 3 lobby.', 'Bee hoon, 2 trays.', 'Spring rolls: gone already.', 'Bring your own box.'],
    ],
  ];
  let page = 0;
  const drawPage = () => {
    const [h, c, l] = PAGES[page];
    sg.fillStyle = c;
    sg.fillRect(0, 0, 256, 512);
    sg.fillStyle = 'rgba(255,255,255,.1)';
    sg.beginPath();
    sg.moveTo(0, 512);
    sg.lineTo(256, 330);
    sg.lineTo(256, 512);
    sg.fill();
    text(sg, h, 18, 56, 56, '#fff', 800);
    sg.fillStyle = '#d5e96a';
    sg.fillRect(18, 96, 60, 6);
    let z = 19;
    const clock = l.every((s) => /^\d\d\.\d\d/.test(s)),
      rows = clock ? l.map((s) => [s.slice(0, 5), s.slice(5).trim()]) : l.map((s) => ['', s]);
    do {
      sg.font = `600 ${z}px Archivo, Arial, sans-serif`;
      z -= 0.5;
    } while (rows.some((q) => sg.measureText(q[1]).width > 222));
    rows.forEach(([a, s], i) => {
      const y = 138 + i * (clock ? 62 : 46);
      if (a) text(sg, a, 18, y, 20, '#d5e96a', 800);
      text(sg, s, 18, y + (a ? 23 : 0), z, '#fff', 600);
    });
    PAGES.forEach((_, i) => {
      sg.fillStyle = i === page ? '#fff' : 'rgba(255,255,255,.35)';
      sg.beginPath();
      sg.arc(24 + i * 18, 482, 5, 0, 7);
      sg.fill();
    });
    st.needsUpdate = true;
  };
  drawPage();
  {
    const b = new Build();
    b.box('#23282a', 0, 0, 0, 1.02, 2.5, 0.3);
    b.box(LIME, 0, 2.5, 0, 1.02, 0.05, 0.3);
    b.box('#5b6163', 0, 0, 0, 1.3, 0.05, 0.6);
    put(hall, b, NP[0], 0, NP[1], NP[2]);
    ctx.rbox(NP[0], NP[1], 1.1, 0.4, NP[2], 0, 2.5, false);
  }
  const scr = new T.BufferGeometry();
  {
    const p = [],
      u = [];
    for (const f of [0, Math.PI]) {
      const v = (a, y) => {
        const w = q2(NP[0], NP[1], NP[2] + f, a, 0.156);
        return [w[0], y, w[1]];
      };
      const A = [v(-0.46, 0.45), v(0.46, 0.45), v(0.46, 2.4), v(-0.46, 2.4)],
        U = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        p.push(...A[i]);
        u.push(...U[i]);
      }
    }
    scr.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    scr.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  }
  const scrM = new T.Mesh(scr, new T.MeshBasicMaterial({ map: st }));

  // ---- last year's studio on pin-up boards
  const sky2 = (g, w, h, a, b) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    },
    tree = (g, x, y, s) => {
      g.strokeStyle = '#2b2f30';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - s);
      g.stroke();
      g.beginPath();
      for (let i = 0; i < 9; i++) {
        g.moveTo(x, y - s * 0.6);
        g.lineTo(x + Math.cos(i * 0.7) * s * 0.4, y - s + Math.sin(i * 0.7) * s * 0.35);
      }
      g.stroke();
    };
  const WORK = [
    [
      'Void deck, again',
      '#e8e2d2',
      (g, w) => {
        g.strokeStyle = '#1f2426';
        for (let i = 0; i < 6; i++) {
          g.lineWidth = i ? 1 : 3;
          g.strokeRect(24, 180 - i * 20, w - 48, 20);
        }
        for (let i = 0; i < 9; i++) {
          g.fillStyle = '#1f2426';
          g.fillRect(28 + i * 22, 180, 4, 34);
        }
        tree(g, 40, 214, 24);
        tree(g, 190, 214, 30);
      },
    ],
    [
      'House for one uncle',
      '#f3f0e8',
      (g, w) => {
        g.strokeStyle = '#1f2426';
        g.lineWidth = 4;
        g.strokeRect(50, 70, 140, 120);
        g.beginPath();
        g.moveTo(50, 130);
        g.lineTo(120, 130);
        g.moveTo(140, 130);
        g.lineTo(140, 190);
        g.stroke();
        g.lineWidth = 1;
        g.beginPath();
        g.arc(120, 130, 20, 0, 1.57);
        g.stroke();
        for (let i = 0; i < 8; i++) g.strokeRect(150 + i * 5, 74, 5, 24);
        g.fillStyle = '#d9674a';
        g.fillRect(66, 88, 26, 16);
      },
    ],
    [
      'Rain garden school',
      '#dfe9ea',
      (g, w) => {
        sky2(g, w, 240, '#a9c9d2', '#f1efe2');
        g.fillStyle = '#7fa35a';
        g.beginPath();
        g.moveTo(0, 220);
        g.quadraticCurveTo(120, 150, w, 214);
        g.lineTo(w, 260);
        g.lineTo(0, 260);
        g.fill();
        g.fillStyle = '#fbfaf5';
        for (const [x, y, a] of [
          [50, 170, 60],
          [105, 150, 80],
          [180, 172, 44],
        ])
          g.fillRect(x, y, a, 30);
        g.strokeStyle = '#5b8fa3';
        for (let i = 0; i < 24; i++) {
          g.beginPath();
          g.moveTo(i * 11, 60 + (i % 5) * 14);
          g.lineTo(i * 11 - 6, 84 + (i % 5) * 14);
          g.stroke();
        }
      },
    ],
    [
      'Market under a road',
      '#2b2f33',
      (g, w) => {
        sky2(g, w, 240, '#1b2230', '#6b4a52');
        g.fillStyle = '#12161c';
        g.fillRect(0, 96, w, 18);
        for (let i = 0; i < 5; i++) {
          g.fillRect(16 + i * 52, 110, 10, 100);
          g.fillStyle = ['#ffb35a', '#ff7d5a', '#ffd98a'][i % 3];
          g.fillRect(32 + i * 52, 176, 30, 20);
          g.fillStyle = '#12161c';
        }
        g.fillRect(0, 208, w, 40);
      },
    ],
    [
      '120 joints, no glue',
      '#efe6d4',
      (g) => {
        g.strokeStyle = '#7a4f2c';
        g.lineWidth = 2;
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 5; c++) {
            const x = 28 + c * 42,
              y = 68 + r * 42;
            g.strokeRect(x, y, 26, 8);
            g.strokeRect(x + 9, y - 9, 8, 26);
          }
      },
    ],
    [
      'Tower of balconies',
      '#f4f4f1',
      (g) => {
        g.strokeStyle = '#1f2426';
        g.lineWidth = 1.2;
        for (let i = 0; i < 11; i++) {
          const x = 90 + Math.sin(i * 1.3) * 16,
            y = 212 - i * 14;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 44, y - 16);
          g.lineTo(x + 84, y);
          g.lineTo(x + 40, y + 16);
          g.closePath();
          g.fillStyle = i % 3 ? '#fff' : '#c4d95c';
          g.fill();
          g.stroke();
        }
      },
    ],
    [
      'Shade as structure',
      '#e3e6e2',
      (g, w) => {
        g.fillStyle = '#33506e';
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.moveTo(20 + i * 24, 80 + (i % 2) * 20);
          g.lineTo(46 + i * 24, 70);
          g.lineTo(38 + i * 24, 120 + (i % 3) * 14);
          g.fill();
        }
        g.fillStyle = '#9aa1a0';
        g.fillRect(16, 206, w - 32, 4);
        for (let i = 0; i < 5; i++) tree(g, 40 + i * 44, 206, 26);
      },
    ],
    [
      'Leftover rooms',
      '#f6e3de',
      (g) => {
        for (let i = 0; i < 26; i++) {
          g.fillStyle = ['#c8305f', '#e6b04a', '#4f9c93', '#fbfaf5'][i % 4];
          const x = 24 + ((i * 47) % 190),
            y = 64 + ((i * 31) % 140);
          g.fillRect(x, y, 16 + (i % 4) * 7, 12 + (i % 3) * 8);
          g.strokeStyle = '#2b2f30';
          g.lineWidth = 1;
          g.strokeRect(x, y, 16 + (i % 4) * 7, 12 + (i % 3) * 8);
        }
      },
    ],
  ];
  ax = AW;
  const panel = WORK.map(([t, bg, f], i) =>
    ink(188, 250, (g, w, h) => {
      g.scale(188 / 240, 250 / 320);
      w = 240;
      h = 320;
      g.fillStyle = '#fbfaf6';
      g.fillRect(0, 0, w, h);
      g.save();
      g.beginPath();
      g.rect(10, 48, w - 20, 200);
      g.clip();
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      f(g, w);
      g.restore();
      const dark = '#1f2426';
      text(g, t, 12, 26, 20, dark, 800);
      g.fillStyle = '#c9ccc6';
      for (let k = 0; k < 9; k++) g.fillRect(12 + (k % 3) * 76, 262 + Math.floor(k / 3) * 9, 66 - ((k * 13) % 22), 3);
      text(g, `Studio ${3 + (i % 2)}, last year`, 12, 304, 10, '#7b8280', 600);
    }),
  );
  const BH = Math.atan2(D1[1], -D1[0]),
    BOARD = [15.8, 18, 20.2, 22.3].map((t, i) => [...sw(t, 2.2), BH + (i % 2 ? 0.3 : -0.3)]);
  BOARD.forEach(([x, z, r], i) => {
    const b = new Build();
    b.box('#e2e4de', 0, 0.35, 0, 1.75, 1.95, 0.06);
    b.box(DARK, 0, 2.3, 0, 1.8, 0.04, 0.09);
    for (const s of [-1, 1]) {
      b.box(DARK, s * 0.86, 0, 0, 0.05, 2.3, 0.08);
      b.box(DARK, s * 0.86, 0, 0, 0.06, 0.05, 0.6);
    }
    put(hall, b, x, 0, z, r);
    ctx.rbox(x, z, 1.8, 0.16, r, 0, 2.3, false);
    for (const [k, f, o] of [
      [i * 2, 0, -0.42],
      [i * 2 + 1, 0, 0.42],
      [(i * 2 + 5) % 8, Math.PI, -0.42],
      [(i * 2 + 2) % 8, Math.PI, 0.42],
    ]) {
      const p = q2(x, z, r + f, o, 0.036);
      print('hall', panel[k], p[0], 1.42, p[1], 0.8, 1.07, r + f);
    }
  });
  {
    /* small models on plinths beside the boards */ for (const [k, t] of [
      [0, 17],
      [1, 21.2],
    ]) {
      const [x, z] = sw(t, 3.7),
        b = new Build();
      b.box(WHITE, 0, 0, 0, 0.6, 0.95, 0.6, 0.2);
      for (let i = 0; i < 7; i++)
        b.box(
          i % 3 ? '#efe6d4' : '#d8bf95',
          Math.sin(i * (1.2 + k)) * 0.09,
          0.95 + i * 0.055,
          Math.cos(i * 1.7) * 0.08,
          0.36 - i * 0.025,
          0.045,
          0.3 - i * 0.02,
          i * 0.12 * k,
        );
      put(hall, b, x, 0, z, 0.4);
      ctx.rbox(x, z, 0.65, 0.65, 0.5, 0, 1.2, false);
    }
  }

  // ---- the campus in card, on a table by the north door
  const MT = [5.2, -9.1, 0.0],
    MK = 1 / 105,
    MO = [-50, 10];
  const lit = {};
  {
    const b = new Build();
    b.box(DARK, 0, 0, 0, 1.9, 0.7, 1.3);
    b.box(WHITE, 0, 0.7, 0, 2.5, 0.1, 1.84);
    b.box('#b9c79a', 0, 0.8, 0, 2.4, 0.015, 1.74);
    put(hall, b, ...[MT[0], 0, MT[1]], 0);
    const prism = (B, c, poly, h) => {
      const q = poly.map(([x, z]) => [MT[0] + (x - MO[0]) * MK, MT[1] + (z - MO[1]) * MK]);
      for (let i = 0, j = q.length - 1; i < q.length; j = i++)
        quad(B, c, [q[j][0], 0.81, q[j][1]], [q[i][0], 0.81, q[i][1]], [q[i][0], 0.81 + h, q[i][1]], [q[j][0], 0.81 + h, q[j][1]]);
      return q;
    };
    for (const [n, d, h] of [
      ['1', PLAN.B1, 0.31],
      ['2', PLAN.B2, 0.31],
      ['3', PLAN.B3, 0.31],
      ['5', PLAN.B5, 0.26],
      ['cc', PLAN.CC, 0.1],
    ]) {
      const t = [hall, new Build()];
      t.forEach((B, k) => {
        const c = k ? '#ffb24a' : n === 'cc' ? LIME : '#f3f0e6',
          o = prism(B, c, k ? PLAN.inset(d.outer, -0.6) : d.outer, h),
          hs = (d.courts ?? [d.well]).map((p) => prism(B, c, p, h));
        flat(B, c, o, 0.812 + h, hs);
      });
      lit[n] = t[1];
    }
    for (const [x, z] of [
      [-95, -80],
      [-110, -72],
      [40, 35],
      [30, 50],
      [10, -45],
      [5, -35],
      [2, -28],
      [45, -25],
      [52, -20],
    ])
      hall.add(new T.IcosahedronGeometry(0.045, 0), '#7f9a55', MT[0] + (x - MO[0]) * MK, 0.85, MT[1] + (z - MO[1]) * MK);
    pane(
      [MT[0] - 1.2, 0.8, MT[1] + 0.88],
      [MT[0] + 1.2, 0.8, MT[1] + 0.88],
      [MT[0] + 1.2, 1.2, MT[1] + 0.88],
      [MT[0] - 1.2, 1.2, MT[1] + 0.88],
    );
    ctx.rbox(MT[0], MT[1], 2.5, 1.84, 0, 0, 1.1, false);
  }

  // ---- booths: their tables, banners and toys are in centre_clubs.js
  const BZ = 9.7,
    stall = new Build(),
    packed = new Build(),
    packedS = [];
  // after hours: tables folded flat on a trolley, chairs stacked, banners rolled, one kite left on top
  {
    const x = 10.4,
      z = 9.9;
    packed.box('#33383b', x, 0.16, z, 1.9, 0.05, 0.7);
    for (const a of [-1, 1]) {
      for (const c of [-1, 1]) packed.cyl('#1f2325', x + a * 0.8, 0.02, z + c * 0.26, 0.07, 0.14, 0.07, 8);
      packed.bar('#c9cdca', V(x + 0.94, 0.2, z + a * 0.3), V(x + 0.94, 1.05, z + a * 0.3), 0.02, 6);
    }
    packed.bar('#c9cdca', V(x + 0.94, 1.05, z - 0.3), V(x + 0.94, 1.05, z + 0.3), 0.02, 6);
    ['#f0eee6', '#e4e1d6', '#f0eee6'].forEach((c, i) => packed.box(c, x - 0.05, 0.22, z + 0.22 - i * 0.09, 1.75, 0.7, 0.05, 0, -0.06));
    ['#33506e', '#4e7a35', '#8d2f4e'].forEach((c, i) => {
      const y = 0.26 + (i === 2 ? 0.1 : 0),
        q = z - 0.12 - (i % 2) * 0.13 - (i === 2 ? 0.06 : 0);
      packed.bar(c, V(x - 0.9, y, q), V(x + 0.8, y, q), 0.06, 9);
    });
    quad(packed, '#e4532d', [x - 0.3, 1.36, z + 0.05], [x + 0.02, 0.98, z + 0.2], [x - 0.3, 0.5, z + 0.3], [x - 0.62, 0.98, z + 0.2]);
    for (let i = 0; i < 3; i++) {
      packed.box('#33383b', x - 1.6, 0.42 + i * 0.09, z, 0.42, 0.05, 0.42);
      packed.box('#33383b', x - 1.6, 0.46 + i * 0.09, z - 0.2, 0.42, 0.42, 0.04);
    }
    for (const a of [-1, 1])
      for (const c of [-1, 1])
        packed.bar('#9aa1a0', V(x - 1.6 + a * 0.18, 0, z + c * 0.18), V(x - 1.6 + a * 0.18, 0.43, z + c * 0.18), 0.012, 4);
    packedS.push(ctx.rbox(x, z, 2, 0.75, 0, 0, 1.1, false), ctx.rbox(x - 1.6, z, 0.45, 0.45, 0, 0, 1, false));
  }
  // flyer rack between the booths and the stair
  const FR = [3.4, 10.2];
  hall.box(DARK, FR[0], 0, FR[1], 0.5, 0.05, 0.4);
  hall.box(DARK, FR[0], 0, FR[1] - 0.12, 0.05, 1.5, 0.05);
  for (let i = 0; i < 3; i++) hall.box('#c9cdca', FR[0], 0.7 + i * 0.3, FR[1] - 0.02, 0.48, 0.022, 0.24);
  for (let i = 0; i < 3; i++) ctx.rbox(FR[0], FR[1] - 0.02, 0.48, 0.24, 0, 0.7 + i * 0.3, 0.73 + i * 0.3, false);
  ctx.rbox(FR[0], FR[1] - 0.12, 0.08, 0.08, 0, 0, 1.5, false);

  // ---- seating islands: ring sofas round a planter, with sockets
  const ISLE = [
    [-7.0, -3.0, 1.5, '#c7d94a'],
    [-7.3, 3.9, 1.3, '#e08a3c'],
    [8.0, 4.3, 1.25, '#3f8f8c'],
  ];
  ISLE.forEach(([x, z, r, c]) => {
    const g = new T.LatheGeometry(
      [
        [r - 0.68, 0.7],
        [r - 0.665, 0.755],
        [r - 0.62, 0.785],
        [r - 0.57, 0.775],
        [r - 0.535, 0.72],
        [r - 0.5, 0.5],
        [r - 0.47, 0.455],
        [r - 0.4, 0.445],
        [r - 0.12, 0.45],
        [r - 0.045, 0.435],
        [r - 0.006, 0.39],
        [r, 0.33],
        [r - 0.02, 0.14],
        [r - 0.06, 0.1],
        [r - 0.1, 0.1],
      ].map((p) => new T.Vector2(...p)),
      low ? 28 : 72,
    );
    hall.surface('fabric').add(g, c, x, 0, z).surface();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        s = (q, y) => V(x + Math.cos(a) * q, y, z + Math.sin(a) * q);
      hall.bar('#5b6163', s(r - 0.47, 0.4555), s(r - 0.05, 0.4405), 0.003, 3);
    }
    hall.cyl(DARK, x, 0, z, r - 0.12, 0.12, r - 0.12, 24);
    hall.cyl(WHITE, x, 0.1, z, r - 0.68, 0.72, r - 0.68, 18);
    hall.cyl('#5a4632', x, 0.8, z, r - 0.74, 0.04, r - 0.74, 16);
    plants.push({
      b: [0, 1, 2, 3].map((i) => ({
        p: V(x + Math.cos(i * 1.57) * 0.28, 1.15 + (i % 2) * 0.25, z + Math.sin(i * 1.57) * 0.28),
        r: 0.5,
        f: 1,
      })),
      n: 16,
      s: 0.22,
      c: '#9cc26a',
    });
    ctx.disc(x, z, r - 0.05, 0, 0.8, false);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      hall.box('#23282a', x + Math.cos(a) * (r + 0.005), 0.2, z + Math.sin(a) * (r + 0.005), 0.16, 0.1, 0.03, Math.PI / 2 - a);
    }
  });
  // low tables and stools by the islands
  for (const [x, z] of [
    [-5.0, -4.6],
    [6.0, 5.9],
  ]) {
    hall.cyl('#f2f1ea', x, 0.42, z, 0.4, 0.04, 0.4, 20);
    hall.cyl(DARK, x, 0, z, 0.04, 0.42, 0.04, 8);
    hall.cyl(DARK, x, 0, z, 0.24, 0.03, 0.24, 16);
    ctx.disc(x, z, 0.38, 0, 0.5, false);
    hall.cyl('#7a4a2c', x + 0.12, 0.46, z, 0.035, 0.12, 0.045, 10);
    hall.box('#33506e', x - 0.12, 0.46, z + 0.05, 0.22, 0.025, 0.3, 0.4);
  }

  // ---- bubble tea on the building 3 side
  let NAME = null;
  const BB = [8.0, -2.9];
  {
    const b = new Build();
    b.box('#f7efe0', 0, 0, 0, 4.6, 1.0, 0.7);
    for (let i = 0; i < 23; i++) b.cyl(i % 2 ? '#e9b04a' : '#f0c46d', -2.2 + i * 0.2, 0.06, 0.36, 0.085, 0.86, 0.085, 8);
    b.box('#5b3a26', 0, 1.0, 0.04, 4.8, 0.06, 0.9);
    b.box('#3c2a20', 0, 0, -1.3, 4.6, 2.9, 0.12);
    b.box('#f0c46d', 0, 2.9, -0.45, 4.9, 0.5, 1.9);
    b.box('#5b3a26', 0, 2.84, -0.45, 4.9, 0.06, 1.9);
    for (const s of [-1, 1]) b.box('#5b3a26', s * 2.38, 0, -0.75, 0.1, 2.9, 1.1);
    b.box('#cfd3d1', 0, 0, -1.02, 4.4, 0.92, 0.42);
    for (const [x, c] of [
      [-1.7, '#7a4a2c'],
      [-1.35, '#c98f4a'],
      [-1.0, '#6f8f3f'],
      [-0.65, '#e8d9b8'],
    ]) {
      b.cyl('#d9dcda', x, 0.94, -1.0, 0.13, 0.42, 0.13, 12);
      b.cyl(c, x, 1.36, -1.0, 0.13, 0.05, 0.1, 12);
      b.box('#33383b', x, 1.0, -0.85, 0.03, 0.05, 0.06);
    }
    b.box('#e9ebe8', 0.2, 0.94, -1.0, 0.45, 0.5, 0.36);
    b.box('#33383b', 0.2, 1.05, -0.81, 0.3, 0.22, 0.02);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.cyl('#f4f1ea', 0.75 + i * 0.13, 0.94 + k * 0.16, -1.0, 0.04, 0.16, 0.05, 9);
    b.box('#2b2f30', -1.15, 1.06, 0, 0.34, 0.26, 0.05, 0, -0.35);
    for (let i = 0; i < 3; i++) {
      const x = -2.0 + i * 0.16;
      b.cyl(['#c79a6b', '#9b6b45', '#d8b48c'][i], x, 1.06, 0.08, 0.04, 0.14, 0.052, 10);
      b.cyl('#1f1712', x, 1.06, 0.08, 0.041, 0.035, 0.043, 10);
      b.bar('#e4532d', V(x, 1.15, 0.08), V(x + 0.03, 1.32, 0.09), 0.009, 5);
    }
    put(hall, b, BB[0], 0, BB[1], -Math.PI / 2);
    ctx.rbox(BB[0], BB[1], 4.8, 0.85, -Math.PI / 2, 0, 1.1, false);
    ctx.rbox(BB[0] + 1.3, BB[1], 4.8, 0.2, -Math.PI / 2, 0, 3.3, true);
    for (const s of [-1, 1]) ctx.box(BB[0] + 0.25, BB[0] + 1.35, BB[1] + s * 2.38 - 0.08, BB[1] + s * 2.38 + 0.08, 0, 3, false);
    for (let i = 0; i < 4; i++) glow.add(new T.SphereGeometry(0.11, 10, 8), '#ffd9a0', BB[0] - 0.35, 2.6, BB[1] - 1.7 + i * 1.13);
    ctx.lamp(BB[0] - 1, 2.5, BB[1], 16, 8, '#ffcf8c', 0.8);
    print(
      'hall',
      label('PEARL DEPOSIT', 512, 64, '#f0c46d', '#4a2c1a', 'bubble tea and small consolations'),
      BB[0] - 0.505,
      3.15,
      BB[1],
      4.2,
      0.44,
      -Math.PI / 2,
    );
    const menu = (t, l) =>
      ink(168, 126, (g, w, h) => {
        g.fillStyle = '#2a1d16';
        g.fillRect(0, 0, w, h);
        text(g, t, 10, 18, 15, '#f0c46d', 800);
        l.forEach(([n, p], i) => {
          text(g, n, 10, 42 + i * 20, 11.5, '#f7efe0', 600);
          text(g, p, w - 10, 42 + i * 20, 11.5, '#f0c46d', 700, 'right');
        });
      });
    [
      menu('MILK', [
        ['House milk tea', '5.0'],
        ['Roasted oolong', '5.2'],
        ['Brown sugar', '5.8'],
        ['Taro, very purple', '5.6'],
      ]),
      menu('FRUIT', [
        ['Lime and plum', '4.8'],
        ['Mango green', '5.4'],
        ['Passionfruit', '5.0'],
        ['Winter melon', '4.2'],
      ]),
      menu('EXTRA', [
        ['Pearls', '0.6'],
        ['Grass jelly', '0.6'],
        ['Less sugar', 'free'],
        ['Deadline moved', 'n.a.'],
      ]),
    ].forEach((r, i) => print('hall', r, BB[0] + 1.23, 2.12, BB[1] - 1.45 + i * 1.45, 1.35, 1.0, -Math.PI / 2));
    NAME = label('CAMPUS CENTRE', 500, 56, '#f3f4f0', '#24292b');
  }
  // ---- vending machines and recycling bins in the west nose
  {
    const [x, z] = [-20.6, 6.35];
    for (const [i, c] of [
      [0, '#c23b2e'],
      [1, '#2f6d8c'],
    ]) {
      hall.box(c, x + i * 1.1, 0, z, 1.0, 1.9, 0.75);
      hall.box('#15191b', x + i * 1.1 - 0.12, 0.62, z + 0.37, 0.66, 1.1, 0.03);
      for (let k = 0; k < 12; k++)
        hall.cyl(
          ['#e6b04a', '#4f9c93', '#e8e3d6', '#d9674a'][(k * 3 + i) % 4],
          x + i * 1.1 - 0.36 + (k % 4) * 0.16,
          0.7 + Math.floor(k / 4) * 0.34,
          z + 0.4,
          0.045,
          0.2,
          0.045,
          7,
        );
      hall.box('#15191b', x + i * 1.1, 0.2, z + 0.37, 0.6, 0.2, 0.03);
      glow.box('#eaf6ff', x + i * 1.1 - 0.12, 1.74, z + 0.39, 0.66, 0.04, 0.02);
    }
    ctx.box(x - 0.55, x + 1.65, z - 0.4, z + 0.42, 0, 1.9, false);
    for (let i = 0; i < 3; i++) {
      const [a, b] = sw(14.6 + i * 0.001, 0.5);
      hall.box(
        ['#2f6d8c', '#4e7a35', '#d9a13a'][i],
        a + D1[0] * (i * 0.5 - 0.2),
        0,
        b + D1[1] * (i * 0.5 - 0.2),
        0.42,
        0.85,
        0.4,
        Math.atan2(-D1[1], D1[0]),
      );
    }
  }
  // professor's folding bicycle
  const wheel = (B, x, z, r, h, c = '#1f2325') => {
    B.add(new T.TorusGeometry(h, 0.025, 6, 20), c, x, h + 0.02, z, r);
    for (let k = 0; k < 4; k++) {
      const a = k * 0.785,
        d = h - 0.02,
        u = Math.cos(a) * d,
        y = Math.sin(a) * d,
        cx = Math.cos(r),
        sx = Math.sin(r);
      B.bar('#9aa1a0', V(x - cx * u, h + 0.02 - y, z + sx * u), V(x + cx * u, h + 0.02 + y, z - sx * u), 0.004, 3);
    }
  };
  {
    const [x, z] = sw(5.6, 1.2),
      r = 0.35,
      p = (a) => q2(x, z, r, a, 0),
      y = (a, h) => {
        const q = p(a);
        return V(q[0], h, q[1]);
      };
    for (const a of [-0.5, 0.5]) wheel(hall, ...p(a), r, 0.24);
    hall.bar('#d9674a', y(-0.5, 0.26), y(-0.1, 0.42), 0.022, 6);
    hall.bar('#d9674a', y(-0.1, 0.42), y(0.4, 0.5), 0.028, 6);
    hall.bar('#d9674a', y(0.5, 0.26), y(0.38, 0.95), 0.02, 6);
    hall.bar('#c9cdca', y(-0.12, 0.4), y(-0.24, 0.85), 0.016, 6);
    const s = p(-0.25);
    hall.box('#23282a', s[0], 0.85, s[1], 0.24, 0.05, 0.12, r);
    const h = p(0.38);
    hall.box('#23282a', h[0], 0.95, h[1], 0.04, 0.04, 0.5, r);
    ctx.rbox(x, z, 1.5, 0.4, r, 0, 1, false);
  }

  // ================================================================ roof garden
  const LAWN = [
    [
      [-22.6, 7.3],
      [-19.6, 6.7],
      [-14.6, 5.0],
      [-11.6, 5.2],
      [-10.7, 8],
      [-10.9, 14.2],
      [-12.8, 17.2],
    ],
    [
      [19.4, 8.0],
      [15.4, 6.8],
      [12.2, 4.7],
      [10.6, 5.2],
      [10.1, 9],
      [10.0, 13.6],
      [12.2, 15.3],
    ],
    [
      [-4.4, 20.6],
      [2.6, 20.2],
      [5.0, 21.4],
      [4.4, 23.2],
      [-0.8, 28.2],
      [-4.4, 27.4],
    ],
  ].map((p) => PLAN.smooth(p, 2.2, 4));
  for (const L of LAWN) {
    const o = PLAN.inset(L, -0.22),
      h = RY + 0.24;
    for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
      quad(shell, WHITE, [o[j][0], RY, o[j][1]], [o[i][0], RY, o[i][1]], [o[i][0], h + 0.05, o[i][1]], [o[j][0], h + 0.05, o[j][1]]);
      quad(
        shell,
        LIME2,
        [o[j][0], h + 0.05, o[j][1]],
        [o[i][0], h + 0.05, o[i][1]],
        [L[i][0], h + 0.05, L[i][1]],
        [L[j][0], h + 0.05, L[j][1]],
      );
    }
    flat(shell, '#7f9f45', L, h);
    ctx.floor(o, h, { name: 'roof lawn' });
    const bx = L.reduce(
      (q, p) => [Math.min(q[0], p[0]), Math.max(q[1], p[0]), Math.min(q[2], p[1]), Math.max(q[3], p[1])],
      [99, -99, 99, -99],
    );
    for (let i = 0; i < 1500; i++) {
      const x = R(bx[0], bx[1]),
        z = R(bx[2], bx[3]);
      if (!inside(L, x, z)) continue;
      const a = R(0, 6.3),
        w = 0.035,
        y = h + R(0.07, 0.16);
      tri(
        shell,
        ['#93b552', '#7da03f', '#a9c463'][i % 3],
        [x - Math.cos(a) * w, h, z - Math.sin(a) * w],
        [x + Math.cos(a) * w, h, z + Math.sin(a) * w],
        [x + R(-0.05, 0.05), y, z + R(-0.05, 0.05)],
      );
    }
  }
  // trees: thin trunks, light crowns
  for (const [x, z, h, y0 = 0.24] of [
    [-18.6, 9.2, 4.4],
    [-13.2, 13.6, 5],
    [-12.4, 6.6, 3.8],
    [15.8, 9.6, 4.7],
    [11.6, 12.4, 4.2],
    [-1.6, 25.4, 4.8],
    [2.8, 22.0, 4],
    [6.2, -8.6, 4.3, 0.45],
    [-2.4, -9.0, 4, 0.45],
  ]) {
    const b = RY + y0,
      bend = (hash(x, z) - 0.5) * 0.9;
    shell.bar('#8a7a66', V(x, b, z), V(x + bend * 0.4, b + h * 0.5, z), 0.085, 7, 0.065);
    const bl = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + hash(z, x) * 6,
        r = 0.75 + (i % 2) * 0.35,
        t = V(x + bend + Math.cos(a) * r, b + h * (0.78 + (i % 3) * 0.1), z + Math.sin(a) * r);
      shell.bar('#8a7a66', V(x + bend * 0.4, b + h * 0.5, z), t, 0.05, 5, 0.02);
      bl.push({ p: t, r: 0.85, f: 0.6 });
    }
    plants.push({ b: bl, n: 34, s: 0.3, c: hash(x, z * 2) > 0.5 ? '#a9cb6c' : '#8db45c' });
    ctx.disc(x, z, 0.2, RY, RY + 2.4, false);
    if (y0 > 0.3) {
      shell.cyl(WHITE, x, RY, z, 1.15, 0.45, 1.3, 26);
      shell.cyl('#5a4632', x, RY + 0.45, z, 1.1, 0.02, 1.1, 20);
      shell.add(new T.TorusGeometry(1.24, 0.07, 6, 28), LIME, x, RY + 0.46, z, 0, Math.PI / 2);
      ctx.disc(x, z, 1.3, RY, RY + 0.6, false);
      plants.push({
        b: [0, 1, 2, 3, 4, 5].map((i) => ({
          p: V(x + Math.cos(i * 1.05) * 0.75, RY + 0.66, z + Math.sin(i * 1.05) * 0.75),
          r: 0.4,
          f: 0.7,
        })),
        n: 9,
        s: 0.18,
        c: '#9dc06a',
      });
    }
  }
  // benches, a sink of a planter with chillies for the growers, light bollards, a wash of paler concrete
  const BEN = [
    [-9.6, 16.9, -0.75],
    [8.3, 15.6, 0.77],
    [-2.2, 18.9, 0],
    [2.2, -11.6, 0],
  ];
  for (const [x, z, r] of BEN) {
    const b = new Build();
    for (let i = 0; i < 4; i++) b.box(WOOD, 0, 0.42, -0.18 + i * 0.12, 1.9, 0.045, 0.1);
    for (const s of [-1, 1]) b.box(WHITE, s * 0.7, 0, 0, 0.1, 0.42, 0.44);
    put(shell, b, x, RY, z, r);
    ctx.rbox(x, z, 1.9, 0.5, r, RY, RY + 0.5, false);
  }
  {
    for (let i = 0; i < 2; i++) {
      shell.box(WOOD, -6.9, RY, 21.6 + i * 1.5, 0.75, 0.5, 1.2);
      shell.box('#4a3828', -6.9, RY + 0.46, 21.6 + i * 1.5, 0.65, 0.06, 1.1);
      for (let k = 0; k < 4; k++) {
        plants.push({
          b: [{ p: V(-6.9 + ((k % 2) - 0.5) * 0.3, RY + 0.75, 21.25 + i * 1.5 + k * 0.24), r: 0.24, f: 1.1 }],
          n: 9,
          s: 0.12,
          c: '#8fc25a',
        });
        shell.add(
          new T.ConeGeometry(0.02, 0.09, 5),
          '#d5271e',
          -6.9 + ((k % 2) - 0.5) * 0.4,
          RY + 0.72,
          21.2 + i * 1.5 + k * 0.24,
          0,
          Math.PI,
        );
      }
      ctx.rbox(-6.9, 21.6 + i * 1.5, 0.75, 1.2, 0, RY, RY + 0.6, false);
    }
  }
  for (const [x, z] of [
    [-9.9, 2.4],
    [-9.3, 11],
    [-8.0, 19.4],
    [-6.4, 27.2],
    [-11.2, 32.6],
    [9.3, 1],
    [8.9, 11],
    [6.2, 17.8],
    [-9.6, -10.6],
    [8.6, -11.4],
  ]) {
    shell.cyl('#dfe2dd', x, RY, z, 0.06, 0.62, 0.06, 8);
    glow.cyl('#fff0cc', x, RY + 0.62, z, 0.07, 0.1, 0.07, 8);
  }
  for (const [x, z] of [
    [-9.4, -8],
    [6, -10],
    [-10, 6],
    [9, 7],
    [-7, 23],
    [-11, 34],
  ])
    ctx.lamp(x, RY + 2.6, z, 15, 10, '#ffdca4', 0);
  // round skylights over the funnels
  for (const [x, z, , r] of FUN.slice(2)) {
    shell.cyl(WHITE, x, RY + 0.24, z + 3.3, r * 0.28, 0.3, r * 0.28, 22);
    glow.cyl('#f7f2dc', x, RY + 0.54, z + 3.3, r * 0.24, 0.02, r * 0.24, 22);
  }

  // ================================================================ drop-off: a long oval, open to the south road
  const DO = PLAN.DROPOFF,
    [dx, dz] = DO.c,
    z0 = dz - DO.len / 2 + DO.r,
    arc = (r, a0, a1, n = 18) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = lerp(a0, a1, i / n);
        return [dx + Math.cos(a) * r, z0 + Math.sin(a) * r];
      });
  {
    const S1 = DO.len - DO.r * 2,
      low = (r, a0, a1, n) => arc(r, a0, a1, n).map(([x, z]) => [x, z + S1]);
    flat(drop, '#5a5f61', [...arc(DO.r, Math.PI, TAU), ...low(DO.r, 0, Math.PI, 18)], 0.075);
    const isl = [...arc(4.2, Math.PI, TAU, 12), ...arc(4.2, 0, Math.PI, 12).map(([x, z]) => [x, z + S1])],
      rise = (p, c1, c2, h, w) => {
        const q = PLAN.inset(p, w);
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
          quad(drop, c1, [p[j][0], 0.06, p[j][1]], [p[i][0], 0.06, p[i][1]], [p[i][0], h, p[i][1]], [p[j][0], h, p[j][1]]);
        }
        flat(drop, c1, p, h);
        flat(drop, c2, q, h + 0.015);
      };
    rise(isl, '#e9eae5', '#86a34e', 0.2, 0.35);
    ctx.solid(isl, 0, 0.35, false);
    const kerb = [...low(DO.r, 1.99, Math.PI, 8), ...arc(DO.r, Math.PI, TAU, 22), ...low(DO.r, 0, 1.15, 8)],
      kn = normals(kerb, 1),
      sgn = kn[10][1] > 0 ? -1 : 1,
      K = kn.map((n) => [n[0] * sgn, n[1] * sgn]);
    sweep(drop, kerb, K, () => [
      [0, 0.04, '#d9dbd6'],
      [0, 0.14, '#d9dbd6'],
      [0.3, 0.14, '#c3c5bf'],
      [2.6, 0.13, '#c3c5bf'],
      [2.6, 0.03, null],
    ]);
    for (let i = 1; i < kerb.length; i++)
      for (const [s, c] of [[-0.35, '#f2c94c']]) {
        const w = (k, o) => [kerb[k][0] + K[k][0] * o, 0.09, kerb[k][1] + K[k][1] * o];
        quad(drop, c, w(i - 1, s), w(i, s), w(i, s - 0.12), w(i - 1, s - 0.12));
      }
    ctx.floor([...kerb.map((p, i) => [p[0] + K[i][0] * 2.6, p[1] + K[i][1] * 2.6]), ...kerb.slice().reverse()], 0.13, { name: 'kerb' });
    // rings of white seats round the head, with a gap to walk through
    for (const [r, h] of [[14.6, 0.44]])
      for (const [a0, a1] of [
        [4.05, 4.5],
        [4.93, 5.4],
      ]) {
        const p = arc(r, a0, a1, 10),
          o = arc(r + 0.6, a0, a1, 10);
        for (let i = 1; i < p.length; i++) {
          const f = (q, y) => [q[0], y, q[1]];
          quad(drop, WHITE, f(p[i - 1], h), f(p[i], h), f(o[i], h), f(o[i - 1], h));
          quad(drop, WHITE, f(p[i - 1], 0), f(p[i], 0), f(p[i], h), f(p[i - 1], h));
          quad(drop, WHITE, f(o[i - 1], 0), f(o[i], 0), f(o[i], h), f(o[i - 1], h));
          quad(drop, LIME, f(p[i - 1], 0.02), f(p[i], 0.02), f(p[i], 0.1), f(p[i - 1], 0.1));
          ctx.wall(...line(p[i - 1], o[i - 1], 0.5), ...line(p[i], o[i], 0.5), 0.6, 0, 0.5, false);
        }
      }
    for (let i = 0; i < 7; i++) {
      drop.box('#eef0ea', dx - 7.7, 0.08, 50 + i * 5, 0.12, 0.01, 2.4);
      drop.box('#eef0ea', dx + 7.7, 0.08, 50 + i * 5, 0.12, 0.01, 2.4);
    }
    for (let i = 0; i < 8; i++) drop.box('#eef0ea', dx - 2.1 + i * 0.6, 0.08, z0 - 7.6, 0.34, 0.01, 5.4);
    for (const [i, z] of [
      [0, 52],
      [1, 62],
      [2, 73],
      [3, 81],
    ]) {
      const x = dx + (i % 2 ? 0.8 : -0.8),
        h = 5.5;
      drop.bar('#7d6b58', V(x, 0.2, z), V(x + 0.3, h * 0.6, z), 0.15, 8, 0.1);
      const bl = [];
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05;
        bl.push({ p: V(x + 0.3 + Math.cos(a) * 1.5, h * (0.85 + (k % 3) * 0.12), z + Math.sin(a) * 1.5), r: 1.3, f: 0.6 });
        drop.bar('#7d6b58', V(x + 0.3, h * 0.6, z), bl.at(-1).p, 0.07, 5, 0.03);
      }
      plants.push({ b: bl, n: 38, s: 0.42, c: '#8fb55e' });
      ctx.disc(x, z, 0.3, 0, 3, false);
    }
    // a car waits, a van unloads. No maker, no badge
    const car = (x, z, r, c, van) => {
      const b = new Build(),
        L = van ? 4.7 : 4.4,
        side = (pts, w, col, y0) => {
          const n = pts.length;
          for (let i = 0; i < n; i++) {
            const [a, h] = pts[i],
              [e, f] = pts[(i + 1) % n];
            quad(b, col, [-w, h + y0, a], [-w, f + y0, e], [w, f + y0, e], [w, h + y0, a]);
          }
          for (const s of [-1, 1]) {
            const cx = pts.reduce((q, p) => q + p[0], 0) / n,
              cy = pts.reduce((q, p) => q + p[1], 0) / n;
            for (let i = 0; i < n; i++) {
              const p = [s * w, pts[i][1] + y0, pts[i][0]],
                q = [s * w, pts[(i + 1) % n][1] + y0, pts[(i + 1) % n][0]],
                m = [s * w, cy + y0, cx];
              s > 0 ? tri(b, col, m, q, p) : tri(b, col, m, p, q);
            }
          }
        };
      if (van) {
        side(
          [
            [-2.3, 0],
            [2.3, 0],
            [2.35, 0.7],
            [1.75, 0.95],
            [1.35, 1.65],
            [-2.3, 1.7],
          ].reverse(),
          0.88,
          c,
          0.3,
        );
        b.box('#1d2427', 0, 1.3, 1.62, 1.5, 0.5, 0.05, 0, -0.52);
        for (const s of [-1, 1]) b.box('#1d2427', s * 0.885, 1.25, 0.9, 0.02, 0.5, 0.75);
      } else {
        side(
          [
            [-2.15, 0],
            [2.15, 0],
            [2.2, 0.42],
            [1.2, 0.62],
            [-1.95, 0.66],
            [-2.2, 0.5],
          ].reverse(),
          0.87,
          c,
          0.28,
        );
        side(
          [
            [-1.7, 0.6],
            [1.15, 0.6],
            [0.45, 1.12],
            [-1.15, 1.14],
          ].reverse(),
          0.76,
          '#1d2427',
          0.28,
        );
        b.box(c, 0, 1.39, -0.35, 1.44, 0.05, 1.55);
        b.box('#fff3c4', 0, 1.44, -0.3, 0.5, 0.13, 0.16);
      }
      for (const s of [-1, 1]) {
        for (const e of [-1.38, 1.38]) {
          b.add(new T.CylinderGeometry(0.33, 0.33, 0.2, 16), '#1b1e20', s * 0.8, 0.33, e, 0, 0, Math.PI / 2);
          b.add(new T.CylinderGeometry(0.19, 0.19, 0.21, 10), '#b9bdbb', s * 0.805, 0.33, e, 0, 0, Math.PI / 2);
        }
        b.box('#fff7df', s * 0.62, 0.62, L / 2 - 0.12, 0.34, 0.13, 0.06);
        b.box('#c0281f', s * 0.66, 0.7, -L / 2 + 0.12, 0.28, 0.14, 0.06);
      }
      b.box('#23282a', 0, 0.3, 0, 1.72, 0.12, L - 0.3);
      put(drop, b, x, 0.05, z, r);
      ctx.rbox(x, z, 1.8, L, r, 0, van ? 2 : 1.4, true);
    };
    car(dx + 9.6, 56, 0, '#3f7fb5', false);
    car(dx - 9.6, 58, Math.PI, '#f0efe9', true);
    drop.box('#c69a5b', dx - 9.8, 0.05, 62.3, 0.6, 0.45, 0.5, 0.2);
    drop.box('#b98d5f', dx - 9.7, 0.5, 62.3, 0.4, 0.3, 0.4, 0.5);
    // shelf for food orders and a sign
    drop.box(DARK, -5.8, 0, 31.4, 1.8, 0.06, 0.5);
    for (let i = 0; i < 3; i++) drop.box('#c9cdca', -5.8, 0.35 + i * 0.42, 31.4, 1.8, 0.04, 0.45);
    for (const s of [-1, 1]) drop.box(DARK, -5.8 + s * 0.88, 0, 31.4, 0.05, 1.5, 0.45);
    for (let i = 0; i < 8; i++)
      drop.box(
        ['#efe2c4', '#e4532d', '#4f9c93', '#f4f1ea', '#8fb55e'][i % 5],
        -6.45 + (i % 4) * 0.42,
        0.39 + Math.floor(i / 4) * 0.42,
        31.4,
        0.27,
        0.26,
        0.26,
        i * 0.3,
      );
    ctx.rbox(-5.8, 31.4, 1.9, 0.55, 0, 0, 1.5, false);
    print('out', label('FOOD ORDERS HERE', 256, 40, '#e4532d', '#ffffff'), -5.8, 1.58, 31.62, 1.5, 0.22);
    drop.box('#e4532d', -5.8, 1.47, 31.6, 1.6, 0.24, 0.03);
    drop.cyl('#8b9092', 5.6, 0.1, 35.2, 0.05, 2.02, 0.05, 10);
    drop.box('#1f5a44', 5.6, 2.1, 35.2, 1.3, 0.85, 0.06);
    const ds = ink(192, 124, (g, w, h) => {
      g.fillStyle = '#1f5a44';
      g.fillRect(0, 0, w, h);
      text(g, 'DROP-OFF', 12, 30, 28, '#fff', 800);
      text(g, 'Campus Centre', 12, 60, 17, '#d5e96a', 700);
      text(g, 'No waiting. Yes, you also.', 12, 88, 12, '#fff', 600);
    });
    print('out', ds, 5.6, 2.52, 35.235, 1.26, 0.81);
    print('out', ds, 5.6, 2.52, 35.165, 1.26, 0.81, Math.PI);
    ctx.disc(5.6, 35.2, 0.12, 0, 2.5, false);
    ctx.lamp(-3, 6.8, 29, 30, 15, '#fff0d8', 0.2);
    ctx.lamp(6, 4, 38, 26, 15, '#ffdca4', 0);
  }
  // names on the canopies
  print('out', NAME, -2.4, 4.98, 27.33, 4.6, 0.42, -0.05);
  print('out', NAME, 0.2, 4.98, -15.45, 4.6, 0.42, Math.PI + 0.06);
  {
    const p = sw(10.4, -3.62);
    print('out', NAME, p[0], 4.98, p[1], 4.4, 0.4, Math.atan2(-D1[1], D1[0]));
    const q = se(14.2, -3.62);
    print('out', NAME, q[0], 4.98, q[1], 4.4, 0.4, Math.atan2(-D2[1], D2[0]));
  }

  // ================================================================ things that move. One instanced box for all of them
  const bits = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.6 }), 26),
    bm = new T.Matrix4(),
    bq = new T.Quaternion(),
    be = new T.Euler(),
    bs = V(0, 0, 0),
    setBit = (i, c, x, y, z, w, h, d, r = 0, rx = 0) => {
      bm.compose(V(x, y, z), bq.setFromEuler(be.set(rx, r, 0, 'YXZ')), bs.set(w, h, d));
      bits.setMatrixAt(i, bm);
      if (c) bits.setColorAt(i, C0.set(c));
      bits.instanceMatrix.needsUpdate = true;
      if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
    },
    hide = (i) => setBit(i, '#fff', 0, -5, 0, 0.001, 0.001, 0.001);
  for (let i = 0; i < 26; i++) hide(i);
  bits.frustumCulled = false;
  bits.castShadow = false;
  ISLE.forEach(([x, z, r], i) =>
    setBit(12 + i, '#39d06f', x + Math.cos(0.4) * (r + 0.02), 0.335, z + Math.sin(0.4) * (r + 0.02), 0.03, 0.02, 0.03),
  );
  const litM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    litMesh = new T.Mesh(new T.BufferGeometry(), litM);
  litMesh.visible = false;
  for (const k in lit) lit[k] = lit[k].geo();
  let litT = 0;
  let cardT = 0,
    pageT = 0;
  ctx.update((dt, t, P, S) => {
    const d = Math.hypot(P.x - NP[0], P.z - NP[1]);
    if (cardT > 0) {
      cardT -= dt;
      const k = clamp((6 - cardT) / 1.2, 0, 1),
        p = q2(...CT, 2.35, 0.19 + k * 0.07);
      cardT > 0 ? setBit(0, '#fdfdfa', p[0], 1.175, p[1], 0.09, 0.006, 0.12, CT[2]) : hide(0);
    }
    if (litT > 0 && (litT -= dt) <= 0) litMesh.visible = false;
    else if (litT > 0) litMesh.scale.y = 1 + Math.sin(t * 5) * 0.004;
    if (d < 45 && (pageT += dt) > 7) {
      pageT = 0;
      page = (page + 1) % PAGES.length;
      drawPage();
    }
  });

  // ================================================================ everything for the hands. It adds its fixed parts to hall and shell, so it comes before those become meshes
  await breath();
  const room = new T.Group(),
    roofG = new T.Group(),
    clubG = new T.Group(),
    mat = painted({ roughness: 0.62, emissive: '#ffe6c2', emissiveIntensity: 0 }, 0.12),
    shiny = painted({ roughness: 0.3 }, 0),
    snd = (n, at, l = 0.6, q = 1) => ctx.hands?.sound?.(n, at, l, q);
  room.name = roofG.name = 'centre';
  room.add(clubG);
  ctx.scene.add(room, roofG);
  const tag = (t, x, y, z, w, h, r, bg, fg) =>
      print('hall', label(t, Math.round(Math.min(420, (44 * w) / h)), 44, bg, fg), x, y, z, w, h, r),
    banner = (name, f, c, fg) => {
      const L = label(name, 300, 72, c, fg);
      for (const [d, r] of [
        [-0.498, 0],
        [-0.542, Math.PI],
      ]) {
        const [x, z] = f.at(0, d);
        print('booth', L, x, 2.09, z, 1.7, 0.42, f.r + r);
      }
    };
  const PIANO = piano(ctx, { G: room, PN, snd });
  await breath();
  const TEA = tea(ctx, { G: room, BB: [BB[0], BB[1]], snd, mat, shiny });
  await breath();
  const CLUB = clubs(ctx, { G: clubG, stall, banner, snd, mat, shiny, RY });
  await breath();
  const light = (n) => {
      litMesh.geometry = lit[n];
      litMesh.visible = true;
      litT = 9;
    },
    nextPage = () => {
      page = (page + 1) % PAGES.length;
      pageT = -8;
      drawPage();
      return PAGES[page][0];
    };
  centreHands(ctx, {
    G: room,
    RG: roofG,
    RY,
    CT,
    NP,
    FR,
    ISLE,
    MT,
    BEN,
    BOARD,
    FUN,
    sw,
    se,
    q2,
    mat,
    shiny,
    snd,
    hall,
    shell,
    label: tag,
    light,
    nextPage,
    glowM,
  });
  farCull(ctx, [room, roofG, clubG]);
  await breath();

  // ================================================================ one mesh each
  const solidMesh = (b, m, cast = true) => {
      const o = b.mesh(m, cast);
      return o;
    },
    shellO = solidMesh(shell, shellM),
    paleO = solidMesh(pale, paleM),
    glowO = glow.mesh(glowM, false);
  glowO.receiveShadow = false;
  const glassG = new T.BufferGeometry();
  glassG.setAttribute('position', new T.Float32BufferAttribute(glassP, 3));
  glassG.computeVertexNormals();
  const glassO = new T.Mesh(glassG, glassM);
  glassO.renderOrder = 3;
  const { leafM, crown, depth } = foliage(),
    P3 = [],
    N3 = [],
    U3 = [],
    C3 = [],
    I3 = [];
  for (const q of plants) {
    const g = crown(q.b, q.n, q.s, q.c),
      o = P3.length / 3;
    for (const [A, k] of [
      [P3, 'position'],
      [N3, 'normal'],
      [U3, 'uv'],
      [C3, 'color'],
    ])
      for (const v of g.attributes[k].array) A.push(v);
    for (const i of g.index.array) I3.push(i + o);
  }
  const lg = new T.BufferGeometry();
  for (const [A, k, n] of [
    [P3, 'position', 3],
    [N3, 'normal', 3],
    [U3, 'uv', 2],
    [C3, 'color', 3],
  ])
    lg.setAttribute(k, new T.Float32BufferAttribute(A, n));
  lg.setIndex(I3);
  const leaves = new T.Mesh(lg, leafM);
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  leaves.customDepthMaterial = depth;
  const at = new T.CanvasTexture(ac);
  at.colorSpace = T.SRGBColorSpace;
  at.anisotropy = 8;
  const printM = new T.MeshStandardMaterial({ map: at, roughness: 0.8, emissiveMap: at, emissive: '#fff', emissiveIntensity: 0.22 }),
    sheet = (S) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(S.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(S.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(S.u, 2));
      return new T.Mesh(g, printM);
    };
  for (const m of [shellO, paleO, glowO, glassO, floorMesh, leaves]) m.name = 'centre';
  ctx.scene.add(shellO, paleO, glowO, glassO, floorMesh, leaves, sheet(sheets.out));
  const hallO = solidMesh(hall, hallM),
    packedO = solidMesh(packed, hallM);
  clubG.add(solidMesh(stall, hallM), sheet(sheets.booth));
  room.add(hallO, packedO, sheet(sheets.hall), scrM, bits, litMesh);
  ctx.room(room, 0, 0, 6, 75, 12);
  ctx.room(roofG, -5, RY, 14, 62, 13);
  const dg = new T.Group();
  dg.name = 'centre';
  dg.add(solidMesh(drop, painted({ side: T.DoubleSide, roughness: 0.75 }, 0.5)));
  ctx.room(dg, 0, 0, 60, 130, 40);
  {
    const top = packedS.map((q) => q.y1);
    (ctx.onNight ??= []).push((n, h) => {
      const on = CLUB.open(h);
      CLUB.show(on);
      packedO.visible = !on;
      packedS.forEach((q, i) => {
        q.y1 = on ? -9 : top[i];
      });
    });
  }
  (ctx.onNight ??= []).push((n) => {
    uSoft.value = n;
    floorM.color.setScalar(1 - n * 0.4);
    paleM.color.setScalar(1 - n * 0.4);
    for (const m of [shellM, hallM, mat]) m.color.setScalar(1 - n * 0.3);
    /* under a roof the night sky must not light the hall like the day */ paleM.emissiveIntensity = 0.04 + n * 0.03;
    paleM.emissive.set('#fff3e2').lerp(C0.set('#ffe9c8'), n);
    glowM.color.setScalar(0.9 + n * 0.25);
    floorM.emissiveIntensity = n * 0.035;
    hallM.emissiveIntensity = mat.emissiveIntensity = n * 0.05;
    glassM.opacity = 0.2 - n * 0.06;
    printM.emissiveIntensity = 0.22 + n * 0.12;
  });

  // ================================================================ places, things to do, people
  ctx.place('boba', 6.5, 0, -2.9, Math.PI / 2);
  CENTRE_FOLK(ctx, {
    RY,
    PN,
    CT,
    NP,
    BOARD,
    ISLE,
    MT,
    BEN,
    sw,
    se,
    q2,
    WORK,
    PAGES,
    PIANO,
    TEA,
    CLUB,
    card: () => {
      cardT = 6;
    },
  });
}
