// Zhengxin Yuan, the round courtyard: lawn, the grey stone Confucius on black granite, weeping trees, palms, stone benches, red banners.
import { Build, canvas } from '../../engine/kit.js';
import { R0, FH, ring, A } from './dhs_plan.js';
export default function court(ctx, T, K, veg) {
  const { PI, low, V, put } = K,
    g = new Build(),
    s = new Build(),
    st = new Build(),
    S = (K.statue = { u: 13.6, v: -15.4, h: -PI / 4.6 }),
    BARE = [[-5, 15.6, 0.9]];
  g.surface('grass');
  {
    const p = [];
    for (let i = 0; i <= 90; i++) p.push(ring(-0.24 + (i / 90) * 4.38, R0 - 0.55));
    p.push([-11, -26.6], [26.4, -26.6]);
    K.flat(g, '#749a3b', p, 0.03);
  }
  g.surface('concrete');
  {
    const p = [];
    for (let i = 0; i <= 90; i++) p.push(ring(-0.24 + (i / 90) * 4.38, R0 - 0.35));
    K.band(g, '#a8a498', p, 0.42, 0.05);
    K.band(g, '#a8a498', [[-11, -26.6], [26.4, -26.6], ring(-0.24, R0 - 0.35)], 0.36, 0.05);
  }
  g.surface();
  // ---- the statue, built round 0,0,0 and turned to look across the lawn
  {
    const b = new Build().surface('plaster'),
      C = '#a9aaa6',
      D = '#989a95',
      I4 = new T.Matrix4(),
      hq = (a, l) => (low ? l : Math.ceil(a * 0.66)),
      gs = (x, s) => Math.exp((-x * x) / (s * s)),
      ss = (a, z, x) => {
        const q = Math.min(1, Math.max(0, (x - a) / (z - a)));
        return q * q * (3 - 2 * q);
      };
    // the robe as one surface: rob(angle, height, out) gives a point on it, so that bands, belt and apron lie on the cloth
    const prof = new T.CatmullRomCurve3(
        [
          [0.6, 0.5, 0],
          [0.585, 0.485, 0.12],
          [0.51, 0.41, 0.6],
          [0.45, 0.355, 1.1],
          [0.415, 0.325, 1.45],
          [0.43, 0.315, 1.8],
          [0.425, 0.29, 2.06],
          [0.33, 0.235, 2.25],
          [0.175, 0.17, 2.36],
          [0.115, 0.125, 2.42],
          [0.11, 0.12, 2.52],
        ].map((q) => V(...q)),
      ),
      PT = Array.from({ length: 161 }, (_, i) => prof.getPoint(i / 160)),
      kAt = (y) => {
        let i = 0;
        while (i < 159 && PT[i + 1].z < y) i++;
        const p = PT[i],
          q = PT[i + 1],
          k = Math.min(1, Math.max(0, (y - p.z) / (q.z - p.z || 1)));
        return [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k];
      };
    const fold = (a, y) => {
        const w = 1 - ss(0.5, 1.5, y),
          s = Math.sin(a * 13 + Math.sin(a * 3 + y * 1.1) * 0.7),
          front = 1 - 0.85 * gs(Math.sin(a / 2), 0.17);
        return ((1 - Math.abs(s) ** 0.6 * 1.5) * -0.021 * w + Math.sin(a * 5 + y * 3) * 0.006) * front;
      },
      rob = (a, y, d, o) => {
        const k = kAt(y),
          f = fold(a, y) + d;
        return o.set(Math.sin(a) * (k[0] + f), y, Math.cos(a) * (k[1] + f));
      },
      onto = (x, y, d, o) => rob(Math.asin(Math.max(-0.98, Math.min(0.98, x / kAt(y)[0]))), y, d, o);
    b.sheet(C, I4, hq(170, 36), hq(80, 20), (i, j, o) => rob(i * 2 * PI, j * 2.5, 0, o), { loop: true });
    const strip = (col, x0, x1, y0, y1, w, d, n = hq(26, 8)) =>
      b.sheet(
        col,
        I4,
        n,
        4,
        (i, j, o) => {
          const e = (j - 0.5) * 2;
          onto(x0 + (x1 - x0) * i - e * w * 0.7, y0 + (y1 - y0) * i + e * w * 0.7 * Math.sign(x0 - x1), d * (1 - e ** 4 * 1.3), o);
        },
        { both: true },
      );
    strip(D, -0.13, 0.0, 2.36, 2.1, 0.045, 0.016);
    strip(D, 0.13, -0.26, 2.36, 1.62, 0.05, 0.028); // collar, left side over right
    b.sheet(D, I4, hq(90, 24), 5, (i, j, o) => rob(i * 2 * PI, 1.4 + j * 0.13, 0.022 * Math.sin(j * PI) ** 0.4, o), { loop: true });
    b.sheet(
      D,
      I4,
      hq(18, 6),
      hq(40, 10),
      (i, j, o) => {
        const e = Math.abs(i - 0.5) * 2;
        onto((i - 0.5) * (0.27 + j * 0.13), 1.41 - j * 1.22, 0.026 * (1 - e ** 8 * 1.4) + (e > 0.72 && e < 0.8 ? -0.008 : 0), o);
      },
      { both: true },
    );
    for (const e of [-1, 1]) {
      for (const [x, l] of [
        [0.022, 0.62],
        [0.05, 0.5],
      ])
        b.sheet(
          C,
          I4,
          4,
          hq(20, 6),
          (i, j, o) =>
            onto(e * (x + 0.012 * j) + (i - 0.5) * 0.034, 1.46 - j * l, 0.042 + Math.sin(j * 5 + e) * 0.004 - Math.abs(i - 0.5) * 0.012, o),
          { both: true },
        );
      b.ball(D, e * 0.14, 0.02, 0.455, [0.085, 0.05, 0.12], 22);
    }
    // arms in wide sleeves: a tube that hangs down like a bag towards the wrist
    const arm = (e) => {
      const c = new T.CatmullRomCurve3([
          V(e * 0.3, 2.13, -0.02),
          V(e * 0.43, 2.02, 0),
          V(e * 0.52, 1.8, 0.06),
          V(e * 0.5, 1.63, 0.2),
          V(e * 0.33, 1.63, 0.38),
          V(e * 0.1, 1.71, 0.47),
        ]),
        tg = V(0, 0, 0),
        sd = V(0, 0, 0),
        up = V(0, 0, 0);
      return (i, f, d, o) => {
        const q = Math.min(1, Math.max(0, i)),
          p = c.getPoint(q);
        c.getTangent(q, tg);
        const m = ss(0.35, 0.75, q);
        sd.set(e * (1 - m * 0.45), 0, m * 0.85)
          .addScaledVector(tg, -(e * (1 - m * 0.45) * tg.x + m * 0.85 * tg.z))
          .normalize();
        up.copy(sd).cross(tg).multiplyScalar(-e).normalize();
        const sn = Math.sin(f),
          cs = Math.cos(f),
          r = (0.155 - q * 0.05) * Math.sqrt(Math.min(1, 0.02 + q / 0.1)),
          drop = 0.92 * ss(0.38, 0.86, q) * (1 - 0.1 * ss(0.86, 1, q)),
          dn = Math.max(0, -cs) ** 0.75,
          wd =
            r * (1 - 0.35 * dn * ss(0.4, 0.8, q)) +
            (Math.sin(q * 34 + dn * 2.5) * 0.013 + Math.sin(q * 15 - dn * 5) * 0.012) * Math.min(1, dn * 2.5) * m,
          end = 1 - ss(0.985, 1, i) * 0.96;
        return o
          .copy(p)
          .addScaledVector(sd, sn * (wd + d) * end)
          .addScaledVector(up, cs * (r + d) * end)
          .add(V(0, -dn * drop * (end < 0.5 ? 0.3 : 1) - (dn > 0 ? d * dn : 0), 0));
      };
    };
    for (const e of [-1, 1]) {
      const F = arm(e);
      b.sheet(C, I4, hq(70, 18), hq(64, 16), (i, j, o) => F(i * 1.0, e * j * 2 * PI, 0, o), { both: true });
      b.ball(C, e * 0.055, 1.74, 0.5, [0.085, 0.06, 0.065], 22);
      for (let k = 0; k < 4; k++)
        b.tube(
          C,
          [
            [e * 0.085, 1.785 - k * 0.028, 0.53],
            [e * 0.03, 1.79 - k * 0.029, 0.565 + (e > 0 ? 0.012 : 0)],
            [-e * 0.035, 1.78 - k * 0.029, 0.55 + (e > 0 ? 0.012 : 0)],
          ],
          0.0165,
          { seg: hq(10, 5) },
        );
      b.tube(
        C,
        [
          [e * 0.07, 1.8, 0.5],
          [e * 0.03, 1.835, 0.52],
          [0, 1.835, 0.53],
        ],
        0.019,
        { seg: hq(10, 5) },
      );
    }
    // head: one carved surface with brow, eye hollows, nose and cheeks; long beard, hair knot under a cap
    {
      const Y = 2.63,
        hd = (a, h, d, o) => {
          const y = h * 0.225,
            r = Math.sqrt(Math.max(0, 1 - h * h)) ** 0.86,
            A = Math.abs(a),
            low1 = 1 - 0.16 * ss(0, -0.9, h);
          let f = d;
          f += 0.05 * gs(a, 0.12 + 0.07 * ss(0.1, -0.2, h)) * ss(0.3, -0.12, h) * (1 - ss(-0.13, -0.2, h) * 0.95);
          f -= 0.02 * gs(A - 0.4, 0.2) * gs(h - 0.11, 0.12);
          f += 0.014 * gs(A - 0.42, 0.34) * gs(h - 0.29 + (A - 0.42) ** 2 * 0.5, 0.07);
          f += 0.013 * gs(A - 0.62, 0.24) * gs(h + 0.13, 0.16);
          f += 0.008 * gs(a, 0.6) * gs(h - 0.6, 0.25);
          f *= r;
          return o.set(Math.sin(a) * (0.162 * r * low1 + f), Y + y, 0.02 + Math.cos(a) * (0.18 * r * low1 + f));
        };
      const q3 = V(0, 0, 0);
      b.sheet(C, I4, hq(120, 28), hq(80, 20), (i, j, o) => hd((i - 0.5) * 2 * PI, -Math.cos(j * PI), 0, o), { loop: true });
      b.sheet(
        D,
        I4,
        hq(80, 24),
        hq(26, 8),
        (i, j, o) => {
          const a = (i - 0.5) * 2 * PI,
            A = Math.abs(a),
            h0 = 0.62 - 0.78 * ss(0.75, 1.35, A) - 0.3 * ss(1.6, 2.6, A);
          hd(a, h0 + (1 - h0) * j, 0.014 + Math.sin(a * 44) * 0.0018 * (1 - j), o);
        },
        { loop: true },
      );
      b.lathe(
        D,
        [
          [0.001, 0],
          [0.085, 0],
          [0.09, 0.03],
          [0.078, 0.05],
          [0.082, 0.13],
          [0.07, 0.15],
          [0.001, 0.155],
        ],
        0,
        2.835,
        -0.02,
      ).bar(D, [-0.15, 2.89, -0.02], [0.15, 2.89, -0.02], 0.012, 10);
      for (const e of [-1, 1]) {
        b.ball(C, e * 0.066, Y + 0.022, 0.158, [0.031, 0.018, 0.022], 20);
        for (const s of [1, -1])
          b.tube(
            D,
            [-1, -0.4, 0.3, 1].map((k) => [
              e * (0.066 + k * 0.034),
              Y + 0.022 + s * 0.0125 * (1 - k * k) - k * 0.004,
              0.1735 - k * 0.013 - Math.abs(k) * 0.008,
            ]),
            0.0055,
            { seg: hq(8, 4) },
          );
        b.tube(
          D,
          [0, 0.35, 0.7, 1].map((k) => {
            hd(e * (0.16 + k * 0.62), 0.3 + 0.13 * Math.sin(k * 2.3) - k * 0.1, 0.012, q3);
            return [q3.x, q3.y, q3.z];
          }),
          (k) => 0.013 - k * 0.007,
          { seg: hq(10, 5) },
        );
        b.ball(C, e * 0.162, Y - 0.01, 0.005, [0.018, 0.06, 0.036], 18).ball(C, e * 0.161, Y - 0.066, 0.012, [0.014, 0.024, 0.018], 14);
        b.ball(C, e * 0.024, Y - 0.031, 0.226, [0.014, 0.012, 0.016], 12);
        b.tube(
          D,
          [
            [e * 0.008, Y - 0.057, 0.212],
            [e * 0.05, Y - 0.072, 0.203],
            [e * 0.082, Y - 0.12, 0.176],
            [e * 0.09, Y - 0.2, 0.17],
          ],
          (k) => 0.014 - k * 0.009,
          { seg: hq(10, 5) },
        );
      }
      b.tube(
        C,
        [
          [-0.03, Y - 0.083, 0.2],
          [0, Y - 0.085, 0.209],
          [0.03, Y - 0.083, 0.2],
        ],
        0.0095,
        { seg: 8 },
      );
      b.sheet(
        D,
        I4,
        hq(90, 20),
        hq(44, 12),
        (i, j, o) => {
          const c = (i - 0.5) * 2,
            a = c * 1.42,
            A = Math.abs(c),
            y0 = Y - 0.098 + 0.07 * ss(0.45, 1, A),
            y1 = 2.12 + 0.32 * ss(0.15, 1, A),
            y = y0 + (y1 - y0) * j,
            w = (0.155 - 0.112 * j ** 0.8) * (1 + 0.02 * Math.sin(i * 60 + j * 5) + 0.018 * Math.sin(i * 131)),
            z = 0.026 + Math.cos(a) * w * 1.12 + 0.075 * Math.sin(j * 2.2) * (1 - A * 0.5);
          o.set(Math.sin(a) * w + Math.sin(j * 6) * 0.006 * j, y, z);
        },
        { both: true },
      );
    }
    const mesh = b.mesh(K.mats.wall);
    K.set(mesh, S.u, 1.72, S.v, S.h).scale.setScalar(1.18);
    // red cloth over the arm, lying on the sleeve
    {
      const c = new Build().surface('fabric'),
        F = arm(1);
      c.sheet(
        '#b9222b',
        I4,
        hq(14, 5),
        hq(60, 14),
        (i, j, o) => F(0.24 + i * 0.13 + 0.012 * Math.sin(j * 9), (j - 0.5) * 2 * PI, 0.013 + 0.006 * Math.sin(i * 15 + j * 6), o),
        { both: true },
      ).ball('#b9222b', 0.67, 1.86, 0.08, [0.045, 0.06, 0.06], 18);
      for (const [z, l, q] of [
        [0.05, 0.62, 1],
        [0.12, 0.5, -1],
      ])
        c.sheet(
          '#b9222b',
          I4,
          6,
          hq(24, 8),
          (i, j, o) =>
            o.set(
              0.685 + Math.sin(j * 6 + i * 3 + q) * 0.014 + j * 0.02,
              1.86 - j * l + i * 0.03 * j,
              z + (i - 0.5) * (0.05 + j * 0.09) + q * j * 0.03,
            ),
          { both: true },
        );
      K.set(c.mesh(K.mats.wall), S.u, 1.72, S.v, S.h).scale.setScalar(1.18);
    }
    const p = new Build()
      .surface('concrete')
      .box('#9b9c98', 0, 1.5, 0, 1.5, 0.22, 1.25)
      .surface('glass')
      .box('#17191b', 0, 0, 0, 2.6, 1.5, 1.7, 0, 0, 0, 0.02);
    K.set(p.mesh(K.mats.shiny), S.u, 0.02, S.v, S.h);
    const plate = (w, h, f) => new T.MeshStandardMaterial({ map: canvas(w, h, f), transparent: true, roughness: 0.35, metalness: 0.2 }),
      face = plate(1024, 560, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#e2c98a';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '700 150px "Noto Serif SC", "Songti SC", STSong, serif';
        c.fillText('孔　子', w / 2, 200);
        c.font = '600 62px "Noto Serif SC", "Songti SC", STSong, serif';
        c.fillText('（公元前551年—前479年）', w / 2, 400, w - 60);
      }),
      side = plate(700, 560, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#e8e2d2';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '600 58px "Noto Serif SC", "Songti SC", STSong, serif';
        ['其身正，不令而行；', '其身不正，虽令不从。', '《论语 · 子路》'].forEach((t, i) => c.fillText(t, w / 2, 150 + i * 120, w - 40));
      });
    const grp = new T.Group();
    K.set(grp, S.u, 0.02, S.v, S.h);
    const f = new T.Mesh(new T.PlaneGeometry(2.4, 1.3), face);
    f.position.set(0, 0.76, 0.86);
    grp.add(f);
    const q = new T.Mesh(new T.PlaneGeometry(1.6, 1.28), side);
    q.position.set(1.31, 0.76, 0);
    q.rotation.y = PI / 2;
    grp.add(q);
    const q2 = q.clone();
    q2.position.x = -1.31;
    q2.rotation.y = -PI / 2;
    grp.add(q2);
    const lens = new Build(),
      BED = [5.3, 2.95, -0.9],
      hill = (r) => 0.03 + 0.12 * (1 - r ** 3),
      hAt = (a, z) => hill(Math.min(1, Math.hypot(a / BED[0], (z - BED[2]) / BED[1]))),
      c4 = Math.cos(S.h),
      s4 = Math.sin(S.h),
      D2 = (a, b2) => [S.u + a * c4 + b2 * s4, S.v - a * s4 + b2 * c4];
    K.solid([D2(-1.3, -0.85), D2(1.3, -0.85), D2(1.3, 0.85), D2(-1.3, 0.85)], 0, 1.5, false);
    K.disc(S.u, S.v, 0.62, 1.4, 4.6);
    K.Sd = D2;
    for (const e of [-1, 1]) {
      const l = D2(e * 1.75, 1.72),
        q = D2(e * 1.5, 2.5);
      s.cyl('#3b4043', l[0], 0.03, l[1], 0.03, 0.12, 0.03, 12).rbox('#4a5053', l[0], 0.13, l[1], 0.24, 0.15, 0.14, 0.02, S.h, -0.7);
      lens.box('#fff1cf', ...((c) => [c[0], 0.2, c[1]])(D2(e * 1.75, 1.685)), 0.19, 0.1, 0.02, S.h, -0.7, 0, 0);
      K.lamp(q[0], 2.5, q[1], 24, 8, '#ffe9bd', 0);
    }
    {
      const n = low ? 40 : 110;
      s.surface('asphalt')
        .sheet(
          '#54402f',
          new T.Matrix4(),
          n,
          low ? 5 : 12,
          (i, j, o) => {
            const a = -i * 2 * PI,
              p0 = D2(Math.sin(a) * BED[0] * (1 - j), BED[2] + Math.cos(a) * BED[1] * (1 - j));
            o.set(p0[0], hill(1 - j) + (j ? Math.sin(p0[0] * 5) * Math.sin(p0[1] * 6) * 0.012 : 0), p0[1]);
          },
          { both: true },
        )
        .surface('concrete');
      const m = 120,
        sl = low ? 0.5 : 0.3;
      let a = 0;
      for (let i = 0; i < m; i++) {
        const nx = Math.cos(a) * BED[0],
          nz = Math.sin(a) * BED[1],
          st = sl / Math.hypot(nx, nz);
        if (a > 2 * PI - st * 0.6) break;
        const am = a + st / 2,
          p0 = D2(Math.sin(am) * BED[0], BED[2] + Math.cos(am) * BED[1]);
        s.box(
          ['#aaa596', '#9c988b', '#b3aea0'][i % 3],
          p0[0],
          0,
          p0[1],
          sl - 0.015,
          0.12 + (i % 2) * 0.008,
          0.13,
          S.h + Math.atan2(Math.sin(am) * BED[1], Math.cos(am) * BED[0]),
        );
        a += st;
      }
      s.surface();
    }
    // striped agaves and round bushes
    for (const [a, z, k] of [
      [-2.3, 0.6, 1],
      [2.3, 0.6, 1],
      [-3.6, -0.4, 0.8],
      [3.7, -0.3, 0.8],
    ]) {
      const p0 = D2(a, z),
        n = low ? 14 : 34;
      for (let i = 0; i < n; i++) {
        const t = i * 2.4,
          up = 0.35 + (i / n) * 1.05,
          L = (0.85 - (i / n) * 0.25) * k,
          d = [Math.cos(t), Math.sin(t)];
        for (const [w, col, dy] of [
          [0.05, '#cfd19a', 0],
          [0.037, '#5f8344', 0.005],
        ])
          s.sheet(
            col,
            new T.Matrix4(),
            2,
            6,
            (x, y, o) => {
              const r = y * L * Math.cos(up) + 0.04,
                h = y * L * Math.sin(up) - y * y * 0.12 * k,
                ww = w * (1 - y * y) * (x - 0.5) * 2;
              o.set(p0[0] + d[0] * r - d[1] * ww, hAt(a, z) - 0.02 + h + dy, p0[1] + d[1] * r + d[0] * ww);
            },
            { both: true },
          );
      }
    }
    for (const [a, z, r] of [
      [1.9, -1.3, 0.7],
      [-1.9, -1.4, 0.75],
      [3.1, -1.6, 0.85],
      [-3.2, -1.8, 0.8],
      [0.4, -1.9, 0.8],
      [4.6, -1.8, 0.7],
    ]) {
      const p0 = D2(a, z);
      veg.add('shrub', ...K.at(p0[0], hAt(a, z) - 0.03, p0[1]), r * 1.5);
    }
    for (let i = 0; i < 17; i++) {
      const a = (i / 16 - 0.5) * 2.6,
        x = Math.sin(a) * BED[0] * 0.86,
        z = BED[2] + Math.cos(a) * BED[1] * 0.86,
        p0 = D2(x, z);
      veg.add('fern', ...K.at(p0[0], hAt(x, z) - 0.02, p0[1]), 0.4 + (i % 3) * 0.05);
    }
    const lm = lens.mesh(
      new T.MeshStandardMaterial({ color: '#d9d6cb', roughness: 0.3, emissive: '#ffe6b0', emissiveIntensity: 0 }),
      false,
    );
    K.far(lm.geometry);
    ctx.scene.add(lm);
    (ctx.onNight ??= []).push((n) => {
      lm.material.emissiveIntensity = n * 2.2;
    });
  }
  // ---- weeping trees: a short trunk, arching boughs, long hanging strings of narrow leaves
  {
    const mk = (hi) => {
      const P0 = [],
        n = [],
        u = [],
        c = [],
        ix = [],
        C = new T.Color(),
        uv = (cell, a, b) => [((cell % 4) + 0.012 + a * 0.976) / 4, (cell > 3 ? 0 : 0.5) + (0.012 + b * 0.976) / 2],
        R = (() => {
          let q = 11;
          return (a, b) => a + (b - a) * ((q = (q * 16807) % 2147483647) / 2147483647);
        })();
      const tube = (p, r, seg) => {
        p.forEach((q, i) => {
          const d = (p[i + 1] ?? q)
              .clone()
              .sub(p[i - 1] ?? q)
              .normalize(),
            x = V(d.z, 0.01, -d.x).normalize(),
            y = d.clone().cross(x),
            k = P0.length / 3;
          C.set('#6d5c4a');
          for (let j = 0; j <= seg; j++) {
            const a = (j / seg) * 2 * PI,
              m = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
            P0.push(q.x + m.x * r[i], q.y + m.y * r[i], q.z + m.z * r[i]);
            n.push(m.x, m.y, m.z);
            u.push(...uv(7, j / seg, i / p.length));
            c.push(C.r, C.g, C.b);
            if (i && j) ix.push(k + j - 1, k + j, k + j - seg - 2, k + j, k + j - seg - 1, k + j - seg - 2);
          }
        });
      };
      tube([V(0, -0.1, 0), V(0.05, 0.9, 0.03), V(-0.03, 1.9, 0.02), V(0.05, 2.7, 0)], [0.17, 0.13, 0.115, 0.1], hi ? 12 : 5);
      const B = hi ? 15 : 7;
      for (let i = 0; i < B; i++) {
        const a = i * 2.4 + R(-0.2, 0.2),
          l = R(0.9, 2.0),
          top = R(3.3, 4.3),
          p = [
            V(0.05, R(2.2, 2.7), 0),
            V(Math.cos(a) * l * 0.4, top - 0.3, Math.sin(a) * l * 0.4),
            V(Math.cos(a) * l * 0.85, top, Math.sin(a) * l * 0.85),
            V(Math.cos(a) * l * 1.2, top - 0.5, Math.sin(a) * l * 1.2),
          ];
        tube(p, [0.07, 0.045, 0.028, 0.012], hi ? 6 : 3);
        const cu = new T.CatmullRomCurve3(p),
          M = hi ? 15 : 5;
        for (let k = 0; k < M; k++) {
          const q = cu.getPoint(0.25 + (0.75 * k) / (M - 1)).add(V(R(-0.2, 0.2), R(-0.05, 0.1), R(-0.2, 0.2))),
            L = Math.min(q.y - R(0.5, 1.1), R(0.8, 2.7)),
            w = hi ? R(0.09, 0.16) : 0.4,
            b = R(0, PI),
            dx = Math.cos(b) * w,
            dz = Math.sin(b) * w,
            sg = hi ? 5 : 2;
          C.set(['#a3b750', '#8fa948', '#7c9a42', '#b2c060'][(k + i) % 4]).multiplyScalar(R(0.62, 1.02));
          for (const e of hi ? [0, 1] : [0]) {
            const DX = e ? -dz : dx,
              DZ = e ? dx : dz,
              k0 = P0.length / 3;
            for (let j = 0; j <= sg; j++) {
              const t = j / sg,
                y = q.y + 0.1 * Math.sin(Math.min(1, t * 3.2) * PI) - t * t * L * 0.35 - t * L * 0.65,
                bow = 0.16 * Math.sin((Math.min(1, t * 1.3) * PI) / 2),
                ox = q.x * (1 + bow),
                oz = q.z * (1 + bow);
              P0.push(ox - DX, y, oz - DZ, ox + DX, y, oz + DZ);
              const nx = q.x * 0.5,
                nz = q.z * 0.5,
                nl = Math.hypot(nx, 0.8, nz);
              n.push(nx / nl, 0.8 / nl, nz / nl, nx / nl, 0.8 / nl, nz / nl);
              u.push(...uv(1, 0.12, 1 - ((t * 2.2) % 1)), ...uv(1, 0.88, 1 - ((t * 2.2) % 1)));
              c.push(C.r, C.g, C.b, C.r, C.g, C.b);
              if (j) {
                const m = k0 + j * 2;
                ix.push(m - 2, m - 1, m, m - 1, m + 1, m);
              }
            }
          }
        }
      }
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.Float32BufferAttribute(P0, 3));
      G.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      G.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      G.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      G.setIndex(ix);
      return G;
    };
    veg.KINDS.weep = { cr: 2.2, near: 45, max: 400, tr: 0.2, g: [{ geo: () => mk(true) }, { geo: () => mk(false) }] };
    for (const [a, z, k] of [
      [-3.4, -2.6, 1],
      [-6.2, -1.8, 0.92],
      [2.8, -3, 1.08],
      [5.4, -2.4, 0.95],
      [8, -1.2, 0.7],
      [-8.6, -0.4, 0.72],
    ]) {
      const p = K.Sd(a, z);
      veg.add('weep', ...K.at(p[0], 0, p[1]), k);
      K.disc(p[0], p[1], 0.2, 0, 2.4);
      BARE.push([p[0], p[1], 1.1]);
    }
  }
  // ---- palms: a leaning row along the south-east, a group at the west
  const PLANT = [...[0.2, 0.42, 0.64, 0.86, 1.08].map((t) => [t, 0.086]), ...[2.5, 2.66, 2.82, 2.98].map((t) => [t, 0.058])];
  PLANT.forEach(([t, w], n) => {
    for (const e of w > 0.07 ? [-0.5, 0.5] : t < 2.8 ? [0] : []) {
      const [u, v] = ring(t + e * w, 19.45 + e * 0.3);
      veg.add('palm', ...K.at(u, 0.36, v), 0.5 + ((n * 2 + e * 2 + 3) % 3) * 0.05, n * 1.7 + e * 5, 0.58);
    }
  });
  {
    const [u, v] = ring(3.5, 19.4);
    veg.add('palm', ...K.at(u, 0, v), 0.5, 31, 0.48);
    K.disc(u, v, 0.16, 0, 3);
    BARE.push([u, v, 0.65]);
  }
  for (const [u, v] of [
    [4, -24.4],
    [8, -25],
    [20.6, -24.6],
    [24, -21],
    [24.6, -15],
  ]) {
    veg.add('palm', ...K.at(u, 0, v), 0.6);
    K.disc(u, v, 0.16, 0, 3);
    BARE.push([u, v, 0.65]);
  }
  // ---- stone benches, stones, a small bent pine
  for (const [t, w] of PLANT) {
    const [u, v] = ring(t, 18.3),
      r = -t + PI / 2,
      a = t - w,
      z = t + w,
      TAN = '#c2ae8b',
      arc = (r0, p, q) => Array.from({ length: 7 }, (_, i) => ring(p + ((q - p) * i) / 6, r0)),
      box = [...arc(18.04, a, z), ...arc(20.4, z, a)];
    s.surface('concrete');
    K.bow(s, TAN, 18.06, 0.44, 0, 0.4, a, z);
    K.bow(s, '#cdbb99', 18.03, 0.5, 0.4, 0.06, a - 0.001, z + 0.001);
    K.bow(s, TAN, 20.2, 0.2, 0, 0.44, a, z);
    for (const q of [a, z - 0.0105]) K.bow(s, TAN, 18.5, 1.7, 0, 0.44, q, q + 0.0105, 1);
    s.surface('asphalt');
    K.bow(s, '#54402f', 18.5, 1.7, 0.3, 0.07, a + 0.01, z - 0.01);
    s.surface();
    K.solid(box, 0, 0.46, false);
    K.floor(box, 0.46);
    for (let i = 0, n = Math.round(w * 90); i < n; i++) {
      const q = ring(a + 0.02 + ((z - a - 0.04) * (i + 0.5)) / n, i % 2 ? 19.85 : 18.95);
      veg.add(t > 2.8 && i % 3 === 1 ? 'shrub' : 'fern', ...K.at(q[0], 0.35, q[1]), 0.42);
    }
    for (const e of w > 0.07 ? [-0.5, 0.5] : t < 2.8 ? [0] : []) {
      const q = ring(t + e * w, 19.45 + e * 0.3);
      K.disc(q[0], q[1], 0.14, 0.4, 3.4);
    }
    for (const a of [-0.6, 0.6]) K.seat(u + a * Math.cos(r), 0.02, v - a * Math.sin(r), r + PI, { height: 0.46, name: 'Stone bench' });
  }
  const rock = (col, u, v, r, k) => {
    s.surface('concrete')
      .sheet(
        col,
        new T.Matrix4(),
        low ? 10 : 24,
        low ? 5 : 12,
        (i, j, o) => {
          const a = -i * 2 * PI,
            h = (j * PI) / 2,
            q = r * (1 + 0.13 * Math.sin(a * 2 + k) + 0.07 * Math.sin(a * 5 + k * 3 + j * 4) + 0.04 * Math.sin(a * 9 + j * 11 + k));
          o.set(
            u + Math.cos(a) * Math.cos(h) * q,
            -0.03 + Math.sin(h) ** 0.8 * q * 0.78 * (1 + 0.12 * Math.sin(a + k)),
            v + Math.sin(a) * Math.cos(h) * q * 0.82,
          );
        },
        { both: true },
      )
      .surface();
  };
  for (const [u, v, r] of [
    [6.4, -17.6, 0.5],
    [5.2, -16.8, 0.32],
    [19.6, -8.2, 0.55],
    [18.6, -7, 0.34],
  ]) {
    rock('#8a8781', u, v, r, u);
    K.disc(u, v, r * 0.88, 0, r * 0.7);
  }
  {
    const u = -5,
      v = 15.6;
    s.surface('timber').tube(
      '#57483a',
      [
        [u - 0.04, -0.05, v],
        [u + 0.12, 0.35, v],
        [u - 0.16, 0.8, v + 0.05],
        [u + 0.2, 1.25, v],
        [u + 0.05, 1.68, v],
      ],
      (t) => 0.085 - t * 0.06,
      { seg: 14 },
    );
    for (const [a, y, b, r] of [
      [-0.42, 0.98, 0.1, 0.52],
      [0.52, 1.24, -0.05, 0.56],
      [-0.26, 1.5, -0.1, 0.44],
      [0.06, 1.72, 0, 0.5],
      [0.52, 0.8, 0.15, 0.4],
    ]) {
      s.tube(
        '#57483a',
        [
          [u + 0.02, y - 0.12, v],
          [u + a * 0.6, y - 0.03, v + b * 0.6],
          [u + a, y + 0.02, v + b],
        ],
        (t) => 0.03 - t * 0.018,
        { seg: 8 },
      );
      veg.add('hedge', ...K.at(u + a, y - r * 0.12, v + b), r, a * 7, r * 0.42);
    }
    s.surface();
    for (let i = 0; i < 7; i++)
      rock(i % 2 ? '#8f8b83' : '#7f7c76', u + Math.cos(i * 0.9) * 0.55, v + Math.sin(i * 0.9) * 0.5, 0.13 + (i % 3) * 0.035, i * 2.1);
    K.disc(u, v, 0.6, 0, 0.3);
    K.disc(u, v, 0.14, 0, 2);
  }
  // ---- worn grass on the short cuts, bare earth round every trunk
  {
    const Z = 52,
      w = canvas(1024, 1024, (c, W0, H0) => {
        c.clearRect(0, 0, W0, H0);
        const k = W0 / Z,
          X = (u) => (u + Z / 2) * k,
          dab = (u, v, r, col, a) => {
            const q = c.createRadialGradient(X(u), X(v), 0, X(u), X(v), r * k);
            q.addColorStop(0, `rgba(${col},${a})`);
            q.addColorStop(0.55, `rgba(${col},${a * 0.7})`);
            q.addColorStop(1, `rgba(${col},0)`);
            c.fillStyle = q;
            c.fillRect(X(u - r), X(v - r), 2 * r * k, 2 * r * k);
          };
        let q = 5;
        const rn = () => (q = (q * 16807) % 2147483647) / 2147483647,
          soil = '104,80,52',
          dry = '150,146,78',
          deep = '58,92,34';
        for (let i = 0; i < 90; i++) {
          const a = rn() * 6.3,
            r = Math.sqrt(rn()) * 19;
          dab(Math.cos(a) * r, Math.sin(a) * r, 1 + rn() * 3, i % 2 ? dry : deep, 0.12 + rn() * 0.16);
        }
        for (const [u, v, r] of BARE)
          for (let i = 0; i < 9; i++) dab(u + (rn() - 0.5) * r * 0.7, v + (rn() - 0.5) * r * 0.7, r * (0.5 + rn() * 0.4), soil, 0.3);
        c.globalCompositeOperation = 'destination-in';
        c.fillStyle = '#000';
        c.beginPath();
        for (let i = 0; i <= 90; i++) {
          const e = ring(-0.24 + (i / 90) * 4.38, R0 - 0.6);
          c.lineTo(X(e[0]), X(e[1]));
        }
        c.lineTo(X(-11), X(-26.4));
        c.lineTo(X(26), X(-26.4));
        c.fill();
      }),
      o = new T.Mesh(
        new T.PlaneGeometry(Z, Z).rotateX(-PI / 2),
        new T.MeshStandardMaterial({
          map: w,
          transparent: true,
          roughness: 0.95,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
    o.receiveShadow = true;
    o.renderOrder = -1;
    K.set(o, 0, 0.036, 0);
  }
  // ---- red banners on the west side, ribbon on the rails
  {
    const ban = (t, txt, f) => {
      const tx = canvas(192, 900, (c, w, h) => {
          const q = c.createLinearGradient(0, 0, w, 0);
          q.addColorStop(0, '#c71f33');
          q.addColorStop(0.5, '#dc2c40');
          q.addColorStop(1, '#c71f33');
          c.fillStyle = q;
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#16100e';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = '700 116px "Kaiti SC", KaiTi, STKaiti, "Noto Serif SC", serif';
          [...txt].forEach((k, i) => c.fillText(k, w / 2, 120 + i * ((h - 200) / (txt.length - 1))));
        }),
        b = new T.Mesh(
          new T.PlaneGeometry(1.25, 5.9, 4, low ? 8 : 24),
          new T.MeshStandardMaterial({ map: tx, roughness: 0.75, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0 }),
        ),
        back = new T.Mesh(b.geometry, new T.MeshStandardMaterial({ color: '#b01c2e', side: T.BackSide, roughness: 0.8 })),
        [u, v] = ring(t, R0 - 0.38),
        rod = new Build(),
        P1 = b.geometry.attributes.position,
        z0 = Float32Array.from(P1.array);
      K.set(b, u, FH + 3.4, v, -t - PI / 2);
      b.userData.live = back.userData.live = true;
      b.castShadow = true;
      b.add(back);
      rod.bar('#8b9296', [-0.68, 2.95, 0], [0.68, 2.95, 0], 0.022, 14);
      for (const e of [-0.6, 0.6]) rod.bar('#d8d4c8', [e, 2.95, 0], [e, 4.3, -0.17], 0.006, 6);
      K.set(rod.mesh(K.mats.metal, false), u, FH + 3.4, v, -t - PI / 2);
      (ctx.onNight ??= []).push((n) => {
        b.material.emissiveIntensity = n * 0.16;
      });
      ctx.update((dt, time, p) => {
        if (Math.abs(p.x - 2000) > 200) return;
        for (let i = 0; i < P1.count; i++) {
          const y = z0[i * 3 + 1],
            k = (2.95 - y) / 5.9;
          P1.setZ(i, (0.6 + 0.5 * Math.sin(time * 1.6 + y * 1.4 + f) + 0.12 * Math.sin(time * 2.7 + z0[i * 3] * 3)) * 0.13 * k * k);
        }
        P1.needsUpdate = true;
      });
    };
    ban(2.86, '饮水思源', 0);
    ban(3.06, '百年树人', 1.7);
    const r = new Build().surface('fabric');
    for (const [a, b] of [
      [2.3, 3.3],
      [0.2, 1.3],
    ]) {
      const n = Math.round((b - a) / 0.12);
      for (let i = 0; i < n; i++) {
        const p = [];
        for (let k = 0; k <= 6; k++) {
          const q = ring(a + (i + k / 6) * 0.12, R0 - 0.2);
          p.push([q[0], FH + 0.92 - Math.sin((k / 6) * PI) * 0.34 - (a < 1 ? 0 : 0), q[1]]);
        }
        r.tube('#c62a37', p, 0.045, { seg: low ? 4 : -7 });
      }
    }
    put(r);
  }
  // ---- the time capsule: laid in 2006, to be opened in 2031
  {
    const [u, v] = ring(1.6, 19.6),
      t = canvas(512, 320, (c, w, h) => {
        c.fillStyle = '#7f6a3c';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#d9c386';
        c.lineWidth = 8;
        c.strokeRect(14, 14, w - 28, h - 28);
        c.fillStyle = '#f0dfa8';
        c.textAlign = 'center';
        c.font = '800 50px Archivo, Arial';
        c.fillText('Time capsule', w / 2, 110);
        c.font = '600 34px Archivo, Arial';
        c.fillText('Laid in 2006', w / 2, 178);
        c.fillText('To be opened in 2031', w / 2, 230);
      });
    s.surface('concrete').cyl('#b4afa3', u, 0, v, 0.62, 0.3, 0.55, 36).surface();
    const p = new T.Mesh(new T.PlaneGeometry(0.72, 0.45), new T.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.6 }));
    {
      const h = -1.6 - PI / 2,
        e = (y, z) => [u + z * Math.sin(h), y, v + z * Math.cos(h)];
      K.set(
        new Build()
          .surface('concrete')
          .box('#9f9a8e', 0, 0.281, -0.029, 0.8, 0.1, 0.5, 0, 0.371)
          .box('#a7a296', 0, 0.375, 0, 0.86, 0.06, 0.56, 0, 0.371)
          .surface('brushed')
          .box('#6f5b31', 0, 0.4365, 0.0137, 0.75, 0.016, 0.48, 0, 0.371)
          .mesh(K.mats.wall),
        u,
        0,
        v,
        h,
      );
      K.set(p, ...e(0.459, 0.0203), h);
    }
    p.rotateX(-1.2);
    K.disc(u, v, 0.6, 0, 0.45);
    K.capsule = [u, v];
  }
  put(g);
  put(s);
  void st;
  void A;
}
