// The buildings of Dunman High: round block (Zhengxin), hall, classroom wings, performing arts centre, porch. Walkable: the galleries of the round block and its two wings on three storeys, the roof courts.
import { Build, canvas, painted, U } from '../../engine/kit.js';
import { X0, CA, SA, DOOR, inn as inside2f, P, HOLE, R0, R1, R2, FH, T0, T1, ring } from './dhs_plan.js';
export default function blocks(ctx, T, K) {
  const inside2 = (u, v) => inside2f(P.deck, u, v),
    { PI, low, V, put, flat, bow } = K,
    w = new Build(),
    s = new Build(),
    m = new Build(),
    WALL = '#f0efea',
    BLUE = '#2f9fd6',
    SLATE = '#4c6173',
    DARK = '#273842',
    FLOOR = '#c9b795';
  const PASSES = [
      [2.02, 2.74],
      [2.99, 3.29],
    ],
    pas = (t, e = 0) => PASSES.some(([a, b]) => t > a - e && t < b + e),
    SH = [3.38, 4.1],
    ts = (a, b, st) => {
      const n = Math.max(1, Math.round((b - a) / st));
      return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]);
    };

  // ---- glass, windows with somebody behind them at night, corridors that glow
  const G = new Build(),
    LIT = [new Build(), new Build()],
    night = { value: 0 };
  let dice = 11;
  const luck = () => (dice = (dice * 16807) % 2147483647) / 2147483647,
    WARM = ['#ffe2a8', '#fff1d0', '#f4f3e2', '#ffd590'];
  const lit = (x, y, z, l, h, d, ry, odds = 0.24) => {
    const n = Math.max(1, Math.round(l / 4)),
      c = Math.cos(ry),
      e = -Math.sin(ry);
    for (let i = 0; i < n; i++) {
      const q = luck();
      if (q > odds) continue;
      const a = -l / 2 + ((i + 0.5) * l) / n,
        b = LIT[q < odds * 0.3 ? 1 : 0],
        col = WARM[Math.floor(luck() * 4)],
        k = luck() < 0.35 ? 0.45 : 1;
      b.box(col, x + c * a, y + h * (1 - k), z + e * a, l / n - 0.1, h * k - 0.03, d + 0.02, ry, 0, 0, 0);
    }
  };
  /** Takes what K.block draws: panes go into the glass, everything else into the walls. */
  const split = (glass, o = {}) => ({
    raw: (...q) => w.raw(...q),
    box(c, x, y, z, bw, h, d, ry, ...q) {
      const part = o.cut?.(x, y, z, bw, h, ry);
      if (part) {
        const { cut: _, ...rest } = o,
          to = split(glass, rest);
        for (const [i, j, l] of part) to.box(c, i, y, j, l, h, d, ry, ...q);
        return this;
      }
      if (c === '#6a8fa6' || c === '#a9473f') {
        w.box('#8e1f28', x, y, z, bw, h, d, ry, ...q).box(
          '#26343b',
          x + Math.cos(ry) * 0.24,
          y + 0.95,
          z - Math.sin(ry) * 0.24,
          0.13,
          0.9,
          d + 0.016,
          ry,
          0,
          0,
          0,
        );
        return this;
      }
      if (c === glass) {
        G.box(o.tint ?? '#465c69', x, y, z, bw, h, d, ry, 0, 0, 0);
        lit(x, y, z, bw, h, d, ry, o.odds);
        return this;
      }
      w.box(c, x, y, z, bw, h, d, ry, ...q);
      return this;
    },
  });
  const block = (p, o, x) => K.block(split('#2c3d49', x), p, o);
  const wallM = painted({ roughness: 0.82 }, 0.28);
  {
    const was = wallM.onBeforeCompile;
    wallM.emissive = new T.Color('#ffdba6');
    wallM.onBeforeCompile = (q, r) => {
      was.call(wallM, q, r);
      q.uniforms.uLampN = night;
      q.fragmentShader = q.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform float uLampN; float inbox(vec2 p,vec4 b){vec2 a=smoothstep(b.xy-.12,b.xy+.12,p)*(1.-smoothstep(b.zw-.12,b.zw+.12,p));return a.x*a.y;}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `{ float lm=0.; if(uLampN>.01){ vec2 a=vec2(vW.x-${X0.toFixed(1)},vW.z),q=vec2(a.x*${CA.toFixed(5)}-a.y*${SA.toFixed(5)},a.x*${SA.toFixed(5)}+a.y*${CA.toFixed(5)}); float r=length(q),up=fract((clamp(vW.y,.0,15.7)+.06)/${FH.toFixed(2)}); float g=step(vW.y,11.7)*smoothstep(${(R0 + 0.12).toFixed(2)},${(R0 + 0.5).toFixed(2)},r)*(1.-smoothstep(${(R1 + 0.1).toFixed(2)},${(R1 + 0.2).toFixed(2)},r))+inbox(q,vec4(27.35,-29.9,29.85,50.))+inbox(q,vec4(-12.,-29.95,51.,-27.35))+inbox(q,vec4(-22.4,-56.9,60.4,-54.35)); lm=clamp(g,0.,1.)*step(vW.y,15.7)*(.3+.7*up); if(vW.y<4.2) lm=max(lm,.55*max(inbox(q,vec4(-138.8,-20.6,-44.2,12.5)),inbox(q,vec4(-126.,-50.,-26.,-20.8)))); } totalEmissiveRadiance*=diffuseColor.rgb*lm*uLampN*.62; }`,
        );
    };
    wallM.customProgramCacheKey = () => 'dhswall';
  }
  const glassM = painted({ roughness: 0.07, metalness: 0.35, surface: 'glass' }, 0.05),
    litM = new T.MeshBasicMaterial({ vertexColors: true });

  // openings in what K.block draws: on the line u (or v), from a to b
  const TOP = 1.55,
    cut = (c) => (x, y, z, bw, h, ry) => {
      if (y > FH * 3 - 0.7) return null;
      const lie = Math.abs(Math.sin(ry)) > 0.7;
      for (const q of c) {
        const on = q.u !== undefined;
        if (on !== lie || Math.abs((on ? x : z) - (on ? q.u : q.v)) > 0.5) continue;
        const m = on ? z : x;
        if (m + bw / 2 <= q.a || m - bw / 2 >= q.b) continue;
        if (bw < 5) return h > 3.5 || m < q.a || m > q.b ? null : [];
        return [
          [m - bw / 2, q.a],
          [q.b, m + bw / 2],
        ]
          .filter(([i, j]) => j - i > 0.02)
          .map(([i, j]) => (on ? [x, (i + j) / 2, j - i] : [(i + j) / 2, z, j - i]));
      }
      return null;
    };
  // ================= round block
  for (let f = 0; f < 3; f++) {
    const y = f * FH;
    s.surface('terrazzo');
    {
      const c = f ? '#cdbfa2' : FLOOR,
        y0 = y - (f ? 0.34 : 0.2),
        h = f ? 0.34 : 0.235,
        [a, b] = [
          [T1, T1],
          [3.415, 3.7],
          [3.775, 4.06],
        ][f],
        all = (p, q) => q - p > 0.001 && bow(s, c, R0 - 0.1, R2 - R0 + 0.1, y0, h, p, q);
      all(T0, a);
      all(b, T1);
      if (f) {
        bow(s, c, R0 - 0.1, R1 - R0 + 0.16, y0, h, a, b);
        bow(s, c, R1 + 2.74, R2 - R1 - 2.74, y0, h, a, b);
      }
    }
    s.surface();
    if (f) {
      bow(w, WALL, R0 - 0.12, 0.2, y - 0.5, 1.58, T0, T1);
      if (f === 2)
        for (const [a, b] of ts(T0 + 0.02, T1 - 0.02, 0.21)) bow(s, BLUE, R0 - 0.16, 0.06, y + 0.12, 0.82, a + 0.014, b - 0.014, 3);
      bow(m, '#c3cacc', R0 - 0.1, 0.07, y + 1.12, 0.05, T0, T1);
    }
    // the wall behind the gallery, doors and louvred windows
    for (const [a, b] of ts(T0, T1, 0.105)) {
      const t = (a + b) / 2,
        open = (f === 0 && pas(t)) || (t > SH[0] && t < SH[1]);
      if (open) {
        if (t > SH[0] && t < SH[1]) bow(w, '#e6e3da', R1 + 2.6, 0.2, y, FH - 0.3, a, b, 2);
        continue;
      }
      bow(w, f === 0 ? '#e9e2d2' : '#efeee8', R1, 0.2, y, FH - 0.3, a, b, 2);
      const i = Math.round((t - T0) / 0.105),
        [u, v] = ring(t, R1 - 0.02),
        ry = -t - PI / 2;
      if (i % 4 === 0)
        s.box('#8e1f28', u, y + 0.03, v, 1, 2.15, 0.09, ry)
          .box('#26343b', u + Math.cos(ry) * 0.24, y + 0.98, v - Math.sin(ry) * 0.24, 0.13, 0.9, 0.106, ry, 0, 0, 0)
          .box('#e7e2d3', u, y + 2.32, v, 0.7, 0.2, 0.06, ry)
          .ball('#d2d6d6', ...((q) => [q[0], y + 1.02, q[1]])(ring(t + 0.014, R1 - 0.1)), 0.035, 10);
      else {
        s.box('#d9dcd8', u, y + 1.04, v, 2.22, 1.52, 0.05, ry);
        G.box('#465c69', u, y + 1.1, v, 2.1, 1.4, 0.07, ry, 0, 0, 0);
        lit(u, y + 1.1, v, 2.1, 1.4, 0.07, ry, 0.2);
        if (!low)
          for (let k = 0; k < 7; k++)
            s.box('#bcc6c8', ...((q) => [q[0], y + 1.12 + k * 0.2, q[1]])(ring(t, R1 - 0.07)), 2.06, 0.025, 0.05, ry, 0, 0, 0);
      }
    }
    for (const [a, b] of ts(T0, T1, 0.21)) {
      const q = ring((a + b) / 2, 23.9);
      s.box('#f3f1e6', q[0], y + FH - 0.42, q[1], 1.2, 0.05, 0.2, -(a + b) / 2 - PI / 2);
      LIT[1].box('#fff6e2', q[0], y + FH - 0.44, q[1], 1.1, 0.03, 0.14, -(a + b) / 2 - PI / 2, 0, 0, 0);
    }
    for (let k = 0; k < 7; k++) {
      const q = ring(T0 + 0.35 + k * 0.62, 23.9);
      K.lamp(q[0], y + 3.2, q[1], 14, 9, '#fff0cf', 0.1);
    }
  }
  for (let i = 0; i <= 20; i++) {
    const t = T0 + 0.02 + ((T1 - T0 - 0.04) * i) / 20,
      [u, v] = ring(t, R0 + 0.12);
    w.cyl('#f4f3ee', u, 0, v, 0.29, FH * 3 + 0.4, 0.29, 24);
    K.disc(u, v, 0.3, 0, FH * 3);
    const q = ring(t, R2 - 0.2);
    w.cyl('#efece4', q[0], 0, q[1], 0.36, FH, 0.36, 22);
    if (pas(t)) {
      K.disc(...q, 0.37, 0, 3.6);
      const c = ring(t, 32.4);
      w.cyl('#efece4', c[0], 0, c[1], 0.36, FH, 0.36, 22);
      K.disc(...c, 0.37, 0, 3.6);
    }
  }
  for (let f = 0; f < 3; f++) {
    const y = f * FH;
    for (const [a, b] of ts(T0, T1, 0.105)) {
      const t = (a + b) / 2;
      if ((f === 0 && pas(t)) || (t > SH[0] && t < SH[1])) continue;
      bow(s, f ? '#a9b7bf' : '#b98f6c', R1 - 0.018, 0.02, y + 0.03, 0.14, a, b, 1);
    }
    for (let i = 0; i <= 20; i++) {
      const t = T0 + 0.02 + ((T1 - T0 - 0.04) * i) / 20,
        sh = t > SH[0] && t < SH[1],
        [u, v] = ring(t, (R0 + R1) / 2 + 0.1);
      if (!sh) w.box('#ecebe5', u, y + FH - 0.62, v, R1 - R0 - 0.2, 0.3, 0.26, -t, 0, 0, 0);
      if (f && !sh && i % 5 === 3) {
        const q = ring(t + 0.075, R1 - 0.1);
        s.box('#b3262b', q[0], y + 0.7, q[1], 0.62, 0.8, 0.2, -t - 0.075 - PI / 2);
      }
    }
  }
  {
    const map = canvas(512, 256, (g, W, h) => {
        g.fillStyle = '#fbfaf5';
        g.fillRect(0, 0, W, h);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        [...'诚信勇忠'].forEach((q, i) => {
          g.fillStyle = '#17181a';
          g.font = '700 96px "Noto Serif SC", "Songti SC", STSong, serif';
          g.fillText(q, 64 + i * 128, 84);
          g.fillStyle = '#8a3128';
          g.fillRect(46 + i * 128, 150, 36, 3);
          g.fillStyle = '#6b7376';
          g.font = '600 13px Archivo, Arial, sans-serif';
          g.fillText(['HONESTY', 'TRUST', 'COURAGE', 'LOYALTY'][i], 64 + i * 128, 172);
          g.fillStyle = '#4e6a55';
          for (let k = 0; k < 7; k++) {
            g.save();
            g.translate(64 + i * 128 + (k - 3) * 7, 236);
            g.rotate((k - 3) * 0.16);
            g.beginPath();
            g.ellipse(0, -16, 2.2, 20 - Math.abs(k - 3) * 3, 0, 0, 7);
            g.fill();
            g.restore();
          }
        });
      }),
      P4 = [],
      N4 = [],
      U4 = [],
      I4 = [],
      n = low ? 4 : 10;
    for (let i = 0; i <= 20; i++) {
      const t = T0 + 0.02 + ((T1 - T0 - 0.04) * i) / 20,
        [u, v] = ring(t, R0 + 0.12);
      for (const back of [0, 1]) {
        const o = P4.length / 3,
          m0 = t + (back ? 0 : PI);
        for (let k = 0; k <= n; k++) {
          const a = m0 + 0.85 - (1.7 * k) / n,
            c = Math.cos(a),
            e = Math.sin(a);
          for (const j of [0, 1]) {
            P4.push(u + c * 0.306, 0.75 + j * 1.45, v + e * 0.306);
            N4.push(c, 0, e);
            U4.push(((i % 4) + k / n) / 4, j);
          }
          if (k) I4.push(o + k * 2 - 2, o + k * 2, o + k * 2 - 1, o + k * 2 - 1, o + k * 2, o + k * 2 + 1);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(P4, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(N4, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(U4, 2));
    geo.setIndex(I4);
    K.far(geo);
    ctx.scene.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 0.6 })));
  }
  // top: beam, gallery roof, set-back upper storey with the slate roof
  bow(w, WALL, R0 - 0.2, 0.5, FH * 3 - 0.35, 0.8, T0, T1);
  bow(w, '#e2e4e0', R0 - 0.26, 0.62, FH * 3 + 0.45, 0.09, T0, T1);
  bow(w, '#aeb3b1', R0, R2 - R0, FH * 3 - 0.3, 0.3, T0, T1);
  bow(m, '#8e999d', R0 - 0.05, 0.06, FH * 3 + 1.15, 0.05, T0, T1);
  for (let i = 0; i < 44; i++) {
    const q = ring(T0 + ((T1 - T0) * i) / 43, R0 - 0.02);
    m.cyl('#8e999d', q[0], FH * 3 + 0.5, q[1], 0.02, 0.67, 0.02, 6);
  }
  {
    const a = 0.55,
      b = 3.3,
      y = FH * 3;
    bow(w, '#9db0bd', 28.4, 0.3, y, 4, a, b);
    bow(w, '#c9d2d6', 28.34, 0.1, y + 2.9, 0.12, a, b);
    for (const [p, q] of ts(a, b, 0.11)) bow(w, '#8a9eac', 28.37, 0.05, y, 3.9, p, p + 0.0016, 1);
    bow(w, WALL, R2 - 0.3, 0.3, y, 2.2, a, b);
    for (const t of [a, b]) {
      const p = ring(t, 28.4),
        q = ring(t, R2);
      w.box(WALL, (p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, R2 - 28.4, 3.2, 0.3, -t);
    }
    const roof = new Build().surface('tiles');
    bow(roof, '#7b8f9e', 32.2, 0.4, y + 6.2, 0.22, a, b);
    roof.sheet(
      '#5d7486',
      new T.Matrix4(),
      low ? 26 : 72,
      low ? 6 : 14,
      (i, j, o) => {
        const t = a - 0.03 + (b - a + 0.06) * i,
          r = R2 + 1.1 - j * (R2 + 1.1 - 27.4),
          k = r > 32.4 ? 1 - (r - 32.4) / (R2 + 1.1 - 32.4) : (r - 27.4) / 5;
        o.set(Math.cos(t) * r, y + (r > 32.4 ? 1.9 : 3.8) + k * (r > 32.4 ? 4.4 : 2.5), Math.sin(t) * r);
      },
      { both: true },
    );
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const t = a + ((b - a) * i) / n,
        p = ring(t, R2 + 1),
        q = ring(t, 32.4),
        e = ring(t, 27.5);
      roof
        .bar('#6c8191', [p[0], y + 1.98, p[1]], [q[0], y + 6.34, q[1]], 0.07, 6)
        .bar('#6c8191', [q[0], y + 6.34, q[1]], [e[0], y + 3.88, e[1]], 0.07, 6);
    }
    put(roof);
    for (let i = 0; i < 22; i++) {
      if (i % 6 === 5) continue;
      const t = 0.62 + i * 0.124,
        [u, v] = ring(t, 23.7),
        c = Math.cos(t),
        e = Math.sin(t),
        ry = -t - PI / 2,
        two = i % 3 !== 1,
        hh = two ? 1.35 : 0.72;
      for (const k of [-0.38, 0.38]) s.box('#8e999d', u - e * k, y, v + c * k, 0.07, 0.3, 0.5, ry, 0, 0, 0);
      s.rbox('#e6e8e4', u, y + 0.3, v, 1, hh, 0.38, 0.05, ry);
      for (let k = 0; k < (two ? 2 : 1); k++) {
        s.cyl('#59646a', u - c * 0.19 + e * 0.12, y + 0.65 + k * 0.62, v - e * 0.19 - c * 0.12, 0.26, 0.025, 0.26, 20, ry, PI / 2);
        if (!low)
          s.cyl('#aab2b4', u - c * 0.205 + e * 0.12, y + 0.65 + k * 0.62, v - e * 0.205 - c * 0.12, 0.08, 0.02, 0.08, 12, ry, PI / 2);
      }
    }
  }
  // outside face: open ground floor, two storeys with boxes that stick out, screens of pierced blocks
  for (let f = 1; f < 3; f++) {
    const y = f * FH;
    for (const [a, b] of ts(0.14, 3.34, 0.1)) {
      const i = Math.round((a - 0.14) / 0.1),
        t = (a + b) / 2,
        box = i % 4 < 2;
      bow(w, box ? '#f6f5f0' : '#e6e4dc', R2 + (box ? 0.9 : -0.1), 0.24, y - 0.3, FH, a, b, 2);
      if (box) {
        bow(w, '#dedbd2', R2, 1.1, y - 0.42, 0.14, a, b, 2);
        if (i % 4 === 0) bow(w, '#f6f5f0', R2, 1.1, y - 0.3, FH, a, a + 0.006, 1);
        else bow(w, '#f6f5f0', R2, 1.1, y - 0.3, FH, b - 0.006, b, 1);
      }
      if (box)
        for (let k = 0; k < 4; k++) {
          const p = a + 0.013 + k * 0.021,
            q = p + 0.0095;
          bow(G, '#3f545f', R2 + 1.1, 0.07, y + 0.62, 2.3, p, q, 1);
          if (luck() < 0.2) bow(LIT[luck() < 0.3 ? 1 : 0], WARM[k], R2 + 1.12, 0.055, y + 0.64, 2.26, p, q, 1);
        }
      else if (!low)
        for (let r = 0; r < 6; r++)
          for (let c = 0; c < 6; c++)
            bow(s, '#7d878a', R2 + 0.12, 0.05, y + 0.35 + r * 0.42, 0.26, a + 0.01 + c * 0.0145, a + 0.019 + c * 0.0145, 1);
      else bow(s, '#9aa3a5', R2 + 0.12, 0.05, y + 0.4, 2.3, a + 0.01, b - 0.01, 1);
    }
  }
  for (const [a, b] of ts(0.14, 3.34, 0.1)) {
    const t = (a + b) / 2;
    if (pas(t)) {
      bow(w, '#dcdad2', R1, R2 - R1, FH - 0.62, 0.14, a, b, 2);
      continue;
    }
    w.surface('plaster');
    bow(w, '#e2ddd1', R2 - 1.6, 0.2, 0, FH, a, b, 2);
    w.surface();
  }

  // ---- red block at the front, bent like the rest
  bow(w, '#8f1c26', R2 + 0.2, 5.6, 0, 7.6, 0.74, 1.72);
  bow(w, '#5f6468', R2 + 0.3, 5.56, 0, 0.35, 0.735, 1.725);
  if (!low) for (const h of [2.1, 6.4]) bow(w, '#7a1620', R2 + 5.78, 0.025, h, 0.035, 0.745, 1.715);
  bow(w, '#7d1720', R2, 6, 7.6, 0.5, 0.73, 1.73);
  bow(G, '#3b4e59', R2 + 5.75, 0.12, 3.9, 2.1, 1.2, 1.66);
  for (let i = 0; i < 15; i++)
    if (i % 5 < 2) bow(LIT[0], '#ffe6b4', R2 + 5.77, 0.11, 3.92, 2.06, 1.203 + i * 0.0305, 1.229 + i * 0.0305, 1);
  for (let i = 0; i < 16; i++) bow(s, '#5d6f78', R2 + 5.8, 0.12, 3.9, 2.1, 1.2 + i * 0.0305, 1.202 + i * 0.0305, 1);
  for (let i = 0; i < 5; i++) bow(G, '#3b4e59', R2 + 5.75, 0.12, 2.6, 3.4, 0.8 + i * 0.08, 0.815 + i * 0.08, 1);
  for (const [a, b] of ts(0.74, 1.72, 0.16)) K.solid([ring(a, R2), ring(a, R2 + 5.9), ring(b, R2 + 5.9), ring(b, R2)], 0, 8);
  // ---- solids, floors
  for (const [a, b] of ts(T0, T1, 0.18)) {
    const t = (a + b) / 2,
      sh = t > SH[0] && t < SH[1],
      r = sh ? R1 + 2.65 : R1,
      gap = pas(t, 0.02),
      out = t > 0.14 && t < 3.34,
      r2 = R2 + (out ? 1 : 0);
    K.solid([ring(a, r), ring(b, r), ring(b, r2), ring(a, r2)], gap || out || sh ? FH - 0.5 : 0, FH * 3 + 4);
    if (sh) K.solid([ring(a, r), ring(b, r), ring(b, r + 0.2), ring(a, r + 0.2)], 0, FH - 0.4);
  }
  {
    const o = R2 - 1.36,
      side = (p, q) => {
        const a = ring(p, R1 + 0.1),
          b = ring(q, o - 0.02),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        w.surface('plaster')
          .box('#e9e2d2', (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, l, FH - 0.2, 0.16, Math.atan2(-(b[1] - a[1]), b[0] - a[0]))
          .surface();
      };
    for (const [i0, o0, i1, o1] of [
      [0.14, 0.14, 2.003, 2.04],
      [2.744, 2.74, 2.956, 3.04],
      [3.273, 3.24, 3.34, 3.34],
    ]) {
      const n = Math.max(1, Math.round((i1 - i0) / 0.12));
      for (let i = 0; i < n; i++) {
        const f = i / n,
          g = (i + 1) / n;
        K.solid(
          [ring(i0 + (i1 - i0) * f, R1), ring(i0 + (i1 - i0) * g, R1), ring(o0 + (o1 - o0) * g, o), ring(o0 + (o1 - o0) * f, o)],
          0,
          FH - 0.4,
        );
      }
      if (i0 > 1) side(i0, o0);
      side(i1, o1);
    }
    K.solid([ring(3.34, R1), ring(3.379, R1), ring(3.379, R1 + 0.2), ring(3.34, R1 + 0.2)], 1.7, FH - 0.4);
    K.solid([ring(3.379, R1 + 2.6), ring(3.41, R1 + 2.6), ring(3.41, R1 + 2.8), ring(3.379, R1 + 2.8)], 0, FH - 0.4);
  }
  for (let i = 0; i <= 20; i++) {
    const t = T0 + 0.02 + ((T1 - T0 - 0.04) * i) / 20;
    if (!pas(t) && (t < 0.72 || t > 1.73 || i === 7)) K.disc(...ring(t, R2 - 0.2), 0.37, 0, 3.6);
  }
  const arc = (a, b, r, n) => Array.from({ length: n + 1 }, (_, i) => ring(a + ((b - a) * i) / n, r)),
    ann = (a, b, r0, r1, n = 40) => [...arc(a, b, r0, n), ...arc(b, a, r1, n)];
  K.floor(ann(T0, T1, R0 - 0.1, R1 + 0.02), 0.035, { ceil: FH - 0.4, name: 'Round block' });
  for (const [a, b] of PASSES) K.floor(ann(a, b, R1, R2 + 0.4, 12), 0.035, { ceil: FH - 0.7 });
  for (const f of [1, 2]) {
    K.floor(ann(T0, T1, R0, R1 + 0.02), f * FH, { ceil: f * FH + FH - 0.4, name: 'Round block' });
    for (const [a, b] of ts(T0, T1, 0.12)) K.wall(ring(a, R0 - 0.02), ring(b, R0 - 0.02), 0.2, f * FH - 0.4, f * FH + TOP, false);
  }

  // ---- two flights of stairs in the bay at the north-west end, open to the gallery
  s.surface('plaster');
  const rs = R1 + 1.28;
  for (const [f, a, b] of [
    [0, 3.42, 3.7],
    [1, 3.78, 4.06],
  ]) {
    const y = f * FH,
      n = 23;
    for (let i = 0; i < n; i++) {
      const t = a + ((b - a) * (i + 0.5)) / n,
        [u, v] = ring(t, rs);
      s.box(i % 2 ? '#cfc8b6' : '#d8d1bf', u, y, v, (rs * (b - a)) / n + 0.03, (FH * (i + 1)) / n, 2.3, -t - PI / 2, 0, 0, 0).box(
        '#3a4a50',
        ...((q) => [q[0], y + (FH * (i + 1)) / n, q[1]])(ring(t - ((b - a) / n) * 0.42, rs)),
        0.05,
        0.012,
        2.3,
        -t - PI / 2,
        0,
        0,
        0,
      );
    }
    const p = ring(a, rs),
      q = ring(b, rs);
    for (let i = 0; i < 4; i++) {
      const D = (b - a) / 4,
        x = 0.006,
        c = ring(a + D * i - x, rs),
        d = ring(a + D * (i + 1) + x, rs),
        h = y + (FH * i) / 4,
        sl = ((FH / 4) * x) / D;
      K.ramp([c[0], h - (i ? sl : 0), c[1]], [d[0], h + FH / 4 + (i < 3 ? sl : 0), d[1]], 2.9);
      if (i) K.wall(ring(a + D * i, R1 + 0.05), ring(a + D * (i + 1), R1 + 0.05), 0.1, h - 0.2, h + FH / 4 + 1, false);
    }
    for (let i = 1; i < n; i++) {
      const c = a + ((b - a) * i) / n,
        d = a + ((b - a) * (i + 1)) / n;
      K.solid([ring(c, R1 + 0.1), ring(d, R1 + 0.1), ring(d, R1 + 2.6), ring(c, R1 + 2.6)], y, y + (FH * (i + 1)) / n - 0.17, true);
    }
    const e = arc(a, b, R1 + 0.1, 8).map(([u, v], i) => [u, y + 0.95 + (FH * i) / 8, v]);
    m.tube('#b8c0c2', e, 0.028);
    for (let i = 0; i <= 8; i++) m.cyl('#b8c0c2', e[i][0], e[i][1] - 0.95, e[i][2], 0.016, 0.95, 0.016, 8);
    K.floor(ann(b - 0.03, b + 0.09, R1 - 0.3, R1 + 2.6, 3), y + FH);
  }
  s.surface();
  for (const [y, a, b] of [
    [FH, 3.4, 3.66],
    [FH * 2, 3.4, 4.03],
  ]) {
    bow(m, '#b8c0c2', R1 + 0.03, 0.05, y + 1.05, 0.05, a, b);
    for (const [p, q] of ts(a, b, 0.05)) {
      const c = ring(p, R1 + 0.05);
      m.cyl('#b8c0c2', c[0], y, c[1], 0.014, 1.07, 0.014, 6);
    }
    for (const [p, q] of ts(a, b, 0.13)) K.wall(ring(p, R1 + 0.05), ring(q, R1 + 0.05), 0.1, y - 0.2, y + 1.1, false);
  }
  for (const [p, q] of ts(3.46, 3.7, 0.12)) K.wall(ring(p, R1 + 0.05), ring(q, R1 + 0.05), 0.1, 0, 0.9, false);
  for (const [p, q] of ts(3.84, 4.0, 0.08)) K.wall(ring(p, R1 + 0.05), ring(q, R1 + 0.05), 0.1, FH - 0.2, FH + 1, false);
  // the two towers above the ends, with the pierced fields
  for (const [t0, t1] of [
    [3.4, 4.1],
    [-0.2, 0.3],
  ]) {
    bow(w, WALL, R0 + 0.4, 5.6, FH * 3, 3.9, t0, t1);
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 16; c++) {
        const t = t0 + (t1 - t0) * (0.2 + (0.6 * c) / 15);
        bow(s, '#7f888a', R0 + 0.36, 0.05, FH * 3 + 1.2 + r * 0.3, 0.17, t - 0.006, t + 0.006, 1);
      }
  }

  // ================= wings beside the court: walk along them on every storey
  const court = (i, out) => out;
  void court;
  const room = (K.room4 = { u0: 29.7, u1: 42.4, v0: -20, v1: -9.4, y: FH });
  block(
    P.east,
    {
      floors: 4,
      fh: FH,
      wall: '#eceae2',
      accent: '#3b4b54',
      kind: (i, o, l, c) => (o[0] < -0.5 ? 'walk' : 'window'),
      skip: (f, c) => f < 2 && c[1] > room.v0 && c[1] < room.v1,
    },
    {
      cut: cut([
        { u: 27.2, a: -9.5, b: -6.05 },
        { v: -27.2, a: 27.3, b: 29.62 },
      ]),
    },
  );
  K.pacDoor = DOOR;
  const GATE = [2, 6.4],
    TOP4 = FH * 4 + 3;
  block(
    P.north,
    {
      gate: GATE,
      skip: (f, c) => !f && c[0] > GATE[0] - 1 && c[0] < GATE[1] + 1,
      floors: 4,
      fh: FH,
      wall: '#eceae2',
      accent: '#3b4b54',
      kind: (i, o) => (o[1] > 0.5 ? 'walk' : Math.abs(o[0]) > 0.5 ? 'blank' : 'window'),
    },
    {
      cut: cut([
        { u: -12, a: -29.7, b: -27.05 },
        { v: -27.2, a: 27.62, b: 29.62 },
      ]),
    },
  );
  const gable = (u0, u1, v0, v1, y, rise, o = 0.8) => {
    const along = u1 - u0 > v1 - v0,
      r = new Build().surface('tiles'),
      cu = (u0 + u1) / 2,
      cv = (v0 + v1) / 2,
      hu = (u1 - u0) / 2 + o,
      hv = (v1 - v0) / 2 + o,
      hip = Math.min(hu, hv),
      A = along
        ? [
            [cu - hu + hip, cv],
            [cu + hu - hip, cv],
          ]
        : [
            [cu, cv - hv + hip],
            [cu, cv + hv - hip],
          ],
      C = [
        [cu - hu, cv - hv],
        [cu + hu, cv - hv],
        [cu + hu, cv + hv],
        [cu - hu, cv + hv],
      ],
      tri = (...q) => {
        const g = new T.BufferGeometry(),
          I = q.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
        g.setAttribute('position', new T.Float32BufferAttribute(q.flat(), 3));
        g.setIndex([...I, ...[...I].reverse()]);
        const h = g.toNonIndexed();
        h.computeVertexNormals();
        r.raw(h, SLATE, new T.Matrix4());
      },
      L = (p) => [p[0], y, p[1]],
      U = (p) => [p[0], y + rise, p[1]];
    if (along) {
      tri(L(C[3]), L(C[2]), U(A[1]), U(A[0]));
      tri(L(C[1]), L(C[0]), U(A[0]), U(A[1]));
      tri(L(C[2]), L(C[1]), U(A[1]));
      tri(L(C[0]), L(C[3]), U(A[0]));
    } else {
      tri(L(C[2]), L(C[1]), U(A[0]), U(A[1]));
      tri(L(C[0]), L(C[3]), U(A[1]), U(A[0]));
      tri(L(C[3]), L(C[2]), U(A[1]));
      tri(L(C[1]), L(C[0]), U(A[0]));
    }
    r.bar('#6c8191', U(A[0]), U(A[1]), 0.12, 8);
    put(r);
  };
  K.gable = gable;
  flat(w, '#e9e8e2', P.east, FH * 3 - 0.06, [], false);
  flat(w, '#e9e8e2', P.north, FH * 3 - 0.07, [], false);
  flat(w, '#e9e8e2', P.east, FH * 4 - 0.06, [], false);
  flat(w, '#e9e8e2', P.north, FH * 4 - 0.07, [], false);
  {
    const a = ring(T0, R1 + 0.05),
      b = [29.75, a[1] - (29.75 - a[0]) * Math.tan(-T0)],
      ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let f = 0; f < 4; f++) {
      const y = f * FH;
      w.box('#efeee8', (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, l, FH - 0.05, 0.16, ry).box(
        '#efeee8',
        29.7,
        y,
        -28.45,
        0.14,
        FH - 0.05,
        2.5,
      );
      K.wall(a, b, 0.2, y - 0.2, y + FH - 0.3);
      K.wall([29.75, -29.8], [29.75, -27.2], 0.14, y - 0.2, y + FH - 0.3);
    }
  }
  // small tiled roofs over every storey, on the side of the yard
  {
    const e = new Build().surface('tiles'),
      run = (a, b, y, ou, ov) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.round(L / (low ? 1.6 : 0.8)),
          along = Math.abs(b[0] - a[0]) > 0.1,
          at = (i, d) => [a[0] + (b[0] - a[0]) * i + ou * d, a[1] + (b[1] - a[1]) * i + ov * d];
        e.sheet(
          '#465561',
          new T.Matrix4(),
          2,
          1,
          (i, j, o) => {
            const q = at(i, 0.12 + 1.05 * j);
            o.set(q[0], y + 0.42 - 0.42 * j, q[1]);
          },
          { both: true },
        );
        const c = at(0.5, 1.16);
        e.box('#39464f', c[0], y - 0.09, c[1], along ? L : 0.07, 0.1, along ? 0.07 : L, 0, 0, 0, 0);
        for (let i = 0; i <= n; i++) {
          const p = at(i / n, 0.14),
            q = at(i / n, 1.17);
          e.bar('#54646f', [p[0], y + 0.44, p[1]], [q[0], y + 0.03, q[1]], 0.035, 5);
        }
      };
    for (const y of [FH, FH * 2, FH * 3]) {
      run([-11.4, -27.2], [27.1, -27.2], y - 0.62, 0, 1);
      run([27.2, -27.1], [27.2, -9.8], y - 0.62, -1, 0);
    }
    put(e, wallM);
  }
  gable(26.8, 43, -38.6, 50.4, FH * 4 + 0.5, 3.6);
  gable(-12.4, 28, -38.8, -26.8, FH * 4 + 0.5, 3);
  for (const f of [1, 2]) {
    const y = f * FH,
      c = { ceil: y + FH - 0.4, name: 'Gallery' };
    K.rect(27.1, 29.75, -30, -2, y, c);
    K.rect(21.4, 27.3, -9.5, -2.4, y, c);
    K.rect(-16, 29.75, -29.85, -27.1, y, c);
    K.rect(-16.4, -11.7, -29.85, -18, y, c);
    s.surface('terrazzo')
      .box('#cdbfa2', 24.4, y - 0.315, -5.9, 5.8, 0.3, 7.2, 0, 0, 0, 0)
      .box('#cdbfa2', -14.1, y - 0.315, -23.95, 5, 0.3, 12.1, 0, 0, 0, 0);
    s.surface();
    w.box(WALL, 24.4, y - 0.4, -9.6, 5.8, 1.5, 0.18)
      .box(WALL, 21.4, y - 0.4, -7.2, 0.18, 1.5, 4.7)
      .box(WALL, -11.6, y - 0.4, -22.9, 0.18, 1.5, 8.8);
    K.wall([21.4, -9.6], [27.3, -9.6], 0.2, y - 0.4, y + TOP, false);
    K.wall([21.4, -9.6], [21.6, -4.7], 0.2, y - 0.4, y + TOP, false);
    K.wall([-11.6, -27.2], [-11.6, -18.4], 0.2, y - 0.4, y + TOP, false);
    K.wall([27.2, -27.2], [27.2, -9.5], 0.2, y - 0.4, y + TOP, false);
    K.wall([-11.6, -27.2], [27.2, -27.2], 0.2, y - 0.4, y + TOP, false);
    K.wall([-16.3, -30], [-16.3, -23], 0.2, y - 0.4, y + 3.5);
    if (f === 1) K.wall([-16.3, -23], ring(4, R1 + 0.05), 0.2, y - 0.4, y + 3.4);
    K.wall(ring(T1, R0 - 0.02), [-11.6, -18.4], 0.2, y - 0.4, y + TOP, false);
    w.box(WALL, -12.05, y - 0.4, -18.5, 1.1, 1.5, 0.18);
    K.wall([-16.4, -29.95], [-11.9, -29.95], 0.2, y - 0.4, y + 3.5);
    w.box('#e9e6dd', -14.2, y, -29.95, 4.56, FH - 0.4, 0.16);
    w.box('#e9e6dd', -16.4, y, -26.5, 0.16, FH - 0.4, 7.2);
  }
  K.rect(27.1, 29.75, -30, 0, 0.035, { ceil: FH - 0.4 });
  K.rect(-16, 29.75, -29.85, -27.1, 0.035, { ceil: FH - 0.4 });
  K.box(29.7, 42.7, -38.4, room.v0, 0, FH - 0.1, true);
  K.box(29.7, 42.7, room.v1, 50, 0, FH - 0.1, true);
  K.box(29.7, 42.7, -38.4, 50, FH * 2 - 0.25, TOP4, true);
  K.box(29.7, 42.7, -38.4, room.v0, FH - 0.1, FH * 2, true);
  K.box(29.7, 42.7, room.v1, 50, FH - 0.1, FH * 2, true);
  K.box(-12.1, GATE[0], -38.4, -29.8, 0, TOP4, true);
  K.box(GATE[1], 51.4, -38.4, -29.8, 0, TOP4, true);
  K.box(GATE[0], GATE[1], -38.4, -29.8, FH - 0.5, TOP4, true);
  K.rect(GATE[0], GATE[1], -38.6, -29.8, 0.035, { ceil: FH - 0.7 });
  K.rect(GATE[0], GATE[1], -66.8, -54, 0.035, { ceil: FH - 0.7 });
  s.box('#c9b795', 4.2, 0, -34, 4.4, 0.035, 9, 0, 0, 0, 0).box('#c9b795', 4.2, 0, -60.4, 4.4, 0.035, 13, 0, 0, 0, 0);
  for (const v of [-34, -60]) K.lamp(4.2, 3, v, 16, 10, '#fff0cf', 0.6);
  for (const u of GATE)
    w.box('#e9e2d2', u + (u < 4 ? -0.1 : 0.1), 0, -34, 0.2, FH - 0.4, 8.6, 0, 0, 0, 0).box(
      '#e9e2d2',
      u + (u < 4 ? -0.1 : 0.1),
      0,
      -60.4,
      0.2,
      FH - 0.4,
      12.6,
      0,
      0,
      0,
      0,
    );

  // in front of the scouts den: round red columns, brick floor (likely, not certain)
  w.surface('plaster');
  for (let j = 2; j < 5; j++) {
    const v = -27.2 + (j * 77.2) / 19;
    w.cyl('#a3222a', 27.08, 0, v, 0.31, FH - 0.55, 0.31, 28).cyl('#7d1a21', 27.08, 0, v, 0.33, 0.12, 0.33, 28);
    K.disc(27.08, v, 0.31, 0, FH - 0.5);
  }
  w.box('#9a4a3c', 28.38, 0.034, -14.7, 2.3, 0.012, 10.6, 0, 0, 0, 0);
  for (let j = 1; j < 36; j++) w.box('#77362c', 28.38, 0.038, -20 + (j * 10.6) / 36, 2.3, 0.011, 0.018, 0, 0, 0, 0);
  if (!low)
    for (let i = 0; i < 36; i++)
      for (let k = 0; k < 4; k++)
        w.box('#77362c', 27.4 + (k + (i % 2) / 2) * 0.55, 0.038, -20 + ((i + 0.5) * 10.6) / 36, 0.018, 0.011, 0.29, 0, 0, 0, 0);
  w.surface();

  // ================= hall and roof courts, on columns: one walks under it to the canteen
  const Y0 = 4.5,
    HT = 21.5;
  w.surface('plaster');
  flat(w, '#d6d3c9', P.hall, Y0 - 0.35, [], false);
  flat(w, '#d6d3c9', P.deck, Y0 - 0.35, [], false);
  w.surface();
  flat(w, '#9ba09f', P.hall, HT, []);
  w.surface('plaster');
  K.sides(P.hall, (c, ry, out, l, i, d) => {
    const at = (a, o) => [c[0] + d[0] * a + out[0] * o, c[1] + d[1] * a + out[1] * o],
      bx = (col, a, y, o, ww, h, dd) => {
        const q = at(a, o);
        w.box(col, q[0], y, q[1], ww, h, dd, ry, 0, 0, 0);
      };
    bx('#f1efe8', 0, Y0 - 0.4, 0.3, l + 0.5, 1.5, 0.22);
    bx('#30404a', 0, Y0 + 1.1, -0.9, l, 1.3, 0.1);
    for (let k = 0; k <= l / 3; k++) bx('#d8d6cc', -l / 2 + (k * l) / Math.max(1, Math.floor(l / 3)), Y0 + 1.1, 0.16, 0.22, 1.3, 0.3);
    if (!low) for (let k = 1; k < 5; k++) bx('#8d9aa0', 0, Y0 + 1.1 + k * 0.26, 0.1, l, 0.05, 0.16);
    bx('#f1efe8', 0, Y0 + 2.4, 0.3, l + 0.5, 0.35, 0.3);
    for (let k = 0; k < l / 1.5 - 0.5; k++) {
      bx(k % 2 ? '#85705f' : '#8c7563', -l / 2 + 0.75 + k * 1.5, Y0 + 2.75, 0.2, 1.46, 2.2, 0.14);
      if (!low) for (let j = 0; j < 7; j++) bx('#75614f', -l / 2 + 0.75 + k * 1.5, Y0 + 2.9 + j * 0.29, 0.28, 1.46, 0.06, 0.06);
    }
    bx('#4f7f98', 0, Y0 + 4.95, 0.3, l + 0.5, 0.22, 0.34);
    bx('#dccfb4', 0, Y0 + 5.17, 0, l + 0.1, HT - Y0 - 5.17, 0.4);
    bx('#efe7d2', 0, HT - 0.1, 0.1, l + 0.5, 0.7, 0.5);
    bx('#8a3128', 0, HT + 0.6, 0.1, l + 0.56, 0.1, 0.56);
    for (let k = 1; k < l / 12; k++) bx('#cbbd9f', -l / 2 + k * 12, Y0 + 5.2, 0.21, 0.06, HT - Y0 - 5.3, 0.03);
  });
  {
    const leaf = canvas(256, 896, (g, W, Hh) => {
        g.fillStyle = '#f1ece0';
        g.fillRect(0, 0, W, Hh);
        const C = ['#d8622a', '#4a2a2a', '#a8472a', '#e08a3c', '#5e2c26', '#c9602c'];
        for (const e of [0, 1]) {
          g.save();
          g.beginPath();
          g.rect(e ? 134 : 14, 12, 108, Hh - 24);
          g.clip();
          for (let i = -2; i < 7; i++) {
            const y = i * 168;
            g.fillStyle = C[(i + e * 3 + 12) % 6];
            g.beginPath();
            const x0 = e ? 134 : 122,
              x1 = e ? 242 : 14;
            g.moveTo(x0, y + 150);
            g.lineTo(x1, y);
            g.lineTo(x1, y + 130);
            g.lineTo(x0, y + 280);
            g.fill();
            g.strokeStyle = '#f6f2e8';
            g.lineWidth = 9;
            g.stroke();
          }
          g.restore();
        }
        g.strokeStyle = '#33404a';
        g.lineWidth = 12;
        g.strokeRect(6, 6, W - 12, Hh - 12);
        g.fillStyle = '#33404a';
        g.fillRect(122, 0, 12, Hh);
      }),
      mt = new T.MeshStandardMaterial({ map: leaf, roughness: 0.65, emissive: '#ffe0b0', emissiveMap: leaf, emissiveIntensity: 0 }),
      geo = new T.BoxGeometry(3.3, 10.2, 0.2),
      n = 8,
      im = new T.InstancedMesh(geo, mt, n * 2),
      M = new T.Matrix4(),
      Q = new T.Quaternion();
    for (let i = 0; i < n * 2; i++) {
      const u = -133 + Math.floor(i / 2) * 10.5 + (i % 2) * 4.2,
        p = K.at(u, 15.6, 13.03);
      im.setMatrixAt(i, M.compose(V(...p), Q.setFromAxisAngle(V(0, 1, 0), K.H(0)), V(1, 1, 1)));
    }
    (ctx.onNight ??= []).push((k) => {
      mt.emissiveIntensity = k * 0.4;
    });
    im.castShadow = true;
    im.userData.live = true;
    im.frustumCulled = false;
    ctx.scene.add(im);
  }
  {
    const map = canvas(1024, 256, (g, W, h) => {
        g.clearRect(0, 0, W, h);
        g.fillStyle = '#17181a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '700 222px "Noto Serif TC", "Noto Serif SC", "Songti TC", STSong, serif';
        [...'誠信勇忠'].forEach((q, i) => g.fillText(q, 128 + i * 256, h / 2 + 8));
      }),
      geo = new T.BufferGeometry(),
      P4 = [],
      N4 = [],
      U4 = [],
      I4 = [];
    for (let i = 0; i < 4; i++) {
      const u = -133 + (i + 4) * 10.5 - 3.15;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        P4.push(u + a * 1.2, 15.6 + b * 1.2, 12.93);
        N4.push(0, 0, 1);
        U4.push((i + (a + 1) / 2) / 4, (b + 1) / 2);
      }
      I4.push(...[0, 1, 2, 0, 2, 3].map((q) => q + i * 4));
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(P4, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(N4, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(U4, 2));
    geo.setIndex(I4);
    K.far(geo);
    ctx.scene.add(
      new T.Mesh(geo, new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })),
    );
  }
  {
    const c = [-48.6, 7.4];
    w.box('#ede5d3', c[0], 0, c[1], 9.2, HT + 2.6, 12.6).box('#f4efe2', c[0], HT + 2.6, c[1], 9.6, 0.4, 13);
    for (let i = 0; i < 5; i++) {
      const y = 5.4 + i * 3.7;
      s.box('#faf6ea', c[0] + 4.62, y - 0.12, c[1] + 2.4, 0.2, 0.12, 5.2)
        .box('#faf6ea', c[0] + 4.62, y + 1.1, c[1] + 2.4, 0.34, 0.12, 5.2)
        .box('#faf6ea', c[0] + 1, y - 0.12, c[1] + 6.32, 4.6, 0.12, 0.2)
        .box('#faf6ea', c[0] + 1, y + 1.1, c[1] + 6.32, 4.6, 0.12, 0.34)
        .box('#d5ccb8', c[0], y + 2.4, c[1], 9.24, 0.05, 12.64, 0, 0, 0, 0);
      G.box('#33464f', c[0] + 4.62, y, c[1] + 2.4, 0.06, 1.1, 5).box('#33464f', c[0] + 1, y, c[1] + 6.32, 4.4, 1.1, 0.06);
      LIT[1]
        .box('#fff0cc', c[0] + 4.62, y + 0.05, c[1] + 2.4, 0.08, 1, 4.9, 0, 0, 0, 0)
        .box('#fff0cc', c[0] + 1, y + 0.05, c[1] + 6.32, 4.3, 1, 0.08, 0, 0, 0, 0);
    }
    K.box(-53.2, -44, 1.1, 13.7, 0, HT + 2);
  }
  block(P.deck, {
    y: Y0,
    floors: 2,
    fh: 3.8,
    wall: '#e9e5db',
    accent: '#d98a3a',
    kind: (i, o, l) => (l > 20 ? 'walk' : 'window'),
    rim: false,
  });
  for (let u = -134; u < -46; u += 8.6)
    for (const v of [-19.6, -8.6, 2.4, 11.8]) {
      if (u > -56 && v > 0) continue;
      w.surface('plaster').box('#e4e0d5', u, 0, v, 0.7, Y0, 0.7, 0, 0, 0, 0.05);
      K.box(u - 0.35, u + 0.35, v - 0.35, v + 0.35, 0, Y0 - 0.6);
    }
  for (let u = -122; u < -30; u += 8.6)
    for (const v of [-29.5, -40, -49.6]) {
      if ((v < -45 && u > -82) || (v < -39 && u > -46 && u < -44)) continue;
      w.box('#e4e0d5', u, 0, v, 0.6, Y0, 0.6, 0, 0, 0, 0.05);
      K.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 0, Y0 - 0.6);
    }
  w.surface('terrazzo');
  flat(
    w,
    '#c4bba8',
    [
      [-138, -20],
      [-138, 12],
      [-44.4, 12],
      [-44.4, -20],
    ],
    0.03,
  );
  flat(w, '#cbbfa8', P.deck, 0.032);
  w.surface();
  K.floor(P.hall, 0.035, { ceil: Y0 - 0.5, name: 'Under the hall' });
  K.floor(P.deck, 0.037, { ceil: Y0 - 0.5, name: 'Canteen' });
  K.solid(P.hall, Y0 - 0.3, HT);
  K.solid(P.deck, Y0 - 0.3, Y0 + 7.4);
  for (let u = -134; u < -46; u += 8.6) w.box('#dedbd1', u, Y0 - 0.95, -3.9, 0.4, 0.6, 32, 0, 0, 0, 0);
  for (const v of [-19.6, -8.6, 2.4]) w.box('#dedbd1', -91, Y0 - 0.9, v, 95, 0.55, 0.4, 0, 0, 0, 0);
  for (let u = -122; u < -30; u += 8.6) w.box('#dedbd1', u, Y0 - 0.95, u < -84 ? -36 : -34, 0.4, 0.6, u < -84 ? 30 : 22, 0, 0, 0, 0);
  for (let u = -129; u < -28; u += 4.3)
    for (const v of [-26, -32, -44])
      if (inside2(u, v)) {
        s.box('#fbf8ea', u, Y0 - 0.5, v, 1.5, 0.06, 0.14, 0, 0, 0, 0);
        LIT[1].box('#fff6e2', u, Y0 - 0.52, v, 1.4, 0.04, 0.1, 0, 0, 0, 0);
      }
  for (let u = -130; u < -30; u += 14) for (const v of [-12, 4, -34]) K.lamp(u, 3.9, v, 18, 13, '#fff2d6', 0.5);
  // roof courts
  {
    const y = Y0 + 7.6,
      R = [-124, -62, -47.5, -23];
    w.surface('carpet');
    w.box('#2f7a5a', (R[0] + R[1]) / 2, y, (R[2] + R[3]) / 2, R[1] - R[0], 0.05, R[3] - R[2], 0, 0, 0, 0);
    w.surface();
    for (let i = 0; i < 4; i++) {
      const c = -116 + i * 15.4,
        v = -35.2,
        X = 5.49,
        Z = 11.6,
        ln = (a, b, d, e) =>
          s.box('#f2f2ec', c + (a + d) / 2, y + 0.05, v + (b + e) / 2, Math.abs(d - a) + 0.06, 0.008, Math.abs(e - b) + 0.06, 0, 0, 0, 0);
      s.box('#3b6f9c', c, y + 0.045, v, X * 2, 0.006, Z * 2, 0, 0, 0, 0);
      for (const e of [-1, 1]) {
        ln(-X, e * Z, X, e * Z);
        ln(e * X, -Z, e * X, Z);
        ln(e * 4.11, -Z, e * 4.11, Z);
        ln(-4.11, e * 6.4, 4.11, e * 6.4);
        m.cyl('#2b3438', c + e * 6.1, y, v, 0.05, 1.1, 0.05, 12);
      }
      ln(0, -6.4, 0, 6.4);
      s.box('#dfe4e2', c, y + 0.95, v, 12.2, 0.07, 0.03);
      for (let k = 0; k < (low ? 12 : 40); k++)
        s.box('#30383b', c - 6 + (k * 12) / (low ? 11 : 39), y + 0.1, v, 0.012, 0.86, 0.012, 0, 0, 0, 0);
      for (let k = 0; k < 6; k++) s.box('#30383b', c, y + 0.15 + k * 0.15, v, 12.2, 0.01, 0.01, 0, 0, 0, 0);
      K.box(c - 6.1, c + 6.1, v - 0.06, v + 0.06, y, y + 1.05);
    }
    K.floor(P.deck, y + 0.05, { name: 'Roof courts' });
    const f = [
      [R[0], R[2]],
      [R[1], R[2]],
      [R[1], R[3]],
      [R[0], R[3]],
    ];
    f.forEach((a, i) => {
      const b = f[(i + 1) % 4],
        n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3);
      for (let k = 0; k < n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        m.cyl('#2d6b52', p[0], y, p[1], 0.04, 3.6, 0.04, 8);
      }
      for (const h of [1.2, 2.4, 3.6]) m.bar('#2d6b52', [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.025, 6);
      K.wall(a, b, 0.2, y - 0.2, y + 3.6, false);
    });
    for (let i = 0; i < 6; i++) K.lamp(-118 + i * 11, y + 6, -35, 34, 18, '#eef3ff', 0);
    K.roof = { u: -66, v: -26, y: y + 0.05 };
  }

  // ================= the other blocks
  w.surface('plaster');
  block(
    P.comb,
    { floors: 5, fh: 3.6, wall: '#efe7d6', band: '#f4eee0', post: '#ece4d2', kind: () => 'window' },
    { odds: 0.4, tint: '#3d7f7b' },
  );
  block(P.labs, {
    gate: GATE,
    skip: (f, c) => !f && c[0] > GATE[0] - 1 && c[0] < GATE[1] + 1,
    floors: 4,
    fh: FH,
    wall: '#ece9e0',
    accent: '#5b8f6a',
    holes: [],
    kind: (i, o) => (o[1] > 0.5 ? 'walk' : 'window'),
  });
  block(P.music, {
    floors: 6,
    fh: 3.6,
    wall: '#ebe6dc',
    accent: '#8b6b9a',
    holes: [HOLE.music],
    kind: (i, o, l) => (i % 3 === 1 && l > 9 ? 'walk' : 'window'),
  });
  const YARD = (i, o, l) => (i % 3 === 1 && l > 9 ? 'walk' : 'window');
  block(P.hostel, { floors: 6, fh: 4.1, wall: '#ecebe5', accent: '#5f8ba3', holes: [HOLE.hostel], kind: YARD });
  for (const [a, b, c, d] of [
    [-139.6, -98, -63.2, -55.6],
    [-111, -74.6, -81.2, -74.7],
    [-91, -67.8, -99.8, -89.6],
    [-60, -29.2, -123.4, -115.6],
    [-60.7, -35, -103.8, -97.5],
    [-37, -9.9, -99.6, -91.3],
    [-44.2, -9, -83.2, -72.2],
    [-34, -22, -111, -106],
  ])
    gable(a, b, c, d, 18.5, Math.min(b - a, d - c) * 0.36, 0.7);
  for (const [a, b, c, d] of [
    [36, 55.5, -189, -178.5],
    [16.5, 30, -169.5, -160.5],
    [36, 66, -158.5, -150.5],
  ])
    w.box('#c3cfd8', (a + b) / 2, 25.6, (c + d) / 2, b - a, 0.16, d - c, 0, 0.03, 0, 0)
      .box('#8d989e', (a + b) / 2, 24.6, (c + d) / 2, b - a - 1.6, 1, d - c - 1.6, 0, 0, 0, 0)
      .box('#22303f', (a + b) / 2, 25.86, (c + d) / 2, b - a - 3, 0.05, d - c - 3, 0, 0.03, 0, 0);
  K.solid(P.comb, 0, 18);
  K.box(-22.6, GATE[0], -66.7, -56.7, 0, 16, true);
  K.box(GATE[1], 60.6, -66.7, -56.7, 0, 16, true);
  K.box(-22.6, 60.6, -56.8, -54.1, FH - 0.5, 16, true);
  K.box(-22.7, -22.3, -56.7, -54.1, 0, FH, true);
  K.box(60.3, 60.7, -56.7, -54.1, 0, FH, true);
  K.box(GATE[0] - 0.2, GATE[0], -56.7, -54, 0, FH, true);
  K.box(GATE[1], GATE[1] + 0.2, -56.7, -54, 0, FH, true);
  {
    const post = (p, on, bay = 4) =>
      K.sides(p, (c, ry, out, l, i, d) => {
        if (l < 1.6 || !on(out, i, l)) return;
        const n = Math.max(1, Math.round(l / bay));
        for (let j = 0; j <= n; j++) {
          const a = -l / 2 + (j * l) / n,
            u = c[0] + d[0] * a + out[0] * 0.12,
            v = c[1] + d[1] * a + out[1] * 0.12;
          if (Math.hypot(u, v) > R1 + 2 && Math.hypot(u, v) < R2 && u > 20 && v > -5) continue;
          K.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 0, FH - 0.5);
        }
      });
    post(P.east, (o) => o[0] < -0.5);
    post(P.north, (o) => o[1] > 0.5);
    post(P.labs, (o) => o[1] > 0.5);
    /* the posts on the back walls stand out a little */ for (const p of [P.north, P.labs])
      K.sides(p, (c, ry, out, l, i, d) => {
        if (out[1] > -0.5 || l < 5) return;
        const n = Math.round(l / 4);
        for (let j = 0; j <= n; j++) {
          const a = -l / 2 + (j * l) / n,
            u = c[0] + d[0] * a,
            v = c[1];
          K.box(u - 0.18, u + 0.18, v - 0.33, v + 0.09, 0, FH - 0.5);
        }
      });
    for (const [u, v] of [
      [GATE[0], -27.8],
      [GATE[1], -27.8],
      [GATE[0], -54.7],
      [GATE[1], -54.7],
      [GATE[0], -66],
      [GATE[1], -66],
    ])
      K.box(u - 0.15, u + 0.15, v - 0.8, v + 0.8, 0, FH - 0.5);
    K.wall([27.2, 50], [29.7, 50], 0.2, 0, FH - 0.1);
    for (const f of [1, 2]) {
      K.box(-12.18, -11.6, -27.29, -26.87, f * FH - 0.1, f * FH + 3.4);
      K.box(26.87, 27.29, -7.06, -6.7, f * FH - 0.1, f * FH + 3.4);
    }
  }
  // the ground floor of the far blocks is closed
  {
    const shut = (p, on, wall) =>
      K.sides(p, (c, ry, out, l, i) => {
        if (l < 1.6 || !on(i, l)) return;
        const x = (o) => [c[0] + out[0] * o, c[1] + out[1] * o],
          a = x(0),
          g = x(-0.16),
          m2 = x(-0.1),
          n = Math.max(3, Math.round(l / 4) * 3),
          dx = Math.cos(ry),
          dz = -Math.sin(ry);
        w.box('#f5f4ef', a[0], 0.03, a[1], l, 1, 0.2, ry, 0, 0, 0).box(wall, a[0], 2.75, a[1], l, 0.6, 0.2, ry, 0, 0, 0);
        G.box('#465c69', g[0], 1, g[1], l - 0.1, 1.8, 0.05, ry, 0, 0, 0);
        lit(g[0], 1, g[1], l - 0.1, 1.8, 0.05, ry);
        if (!low) {
          for (let j = 0; j <= n; j++) {
            const q = -l / 2 + 0.05 + (j * (l - 0.1)) / n;
            w.box('#dfe3e1', m2[0] + dx * q, 1.02, m2[1] + dz * q, 0.05, 1.74, 0.07, ry, 0, 0, 0);
          }
          w.box('#dfe3e1', m2[0], 2.1, m2[1], l, 0.05, 0.06, ry, 0, 0, 0);
        }
      });
    shut(P.music, (i, l) => i % 3 === 1 && l > 9, '#ebe6dc');
    shut(P.hostel, (i, l) => i % 3 === 1 && l > 9, '#ecebe5');
  }
  K.solid(P.music, 0, 22);
  K.solid(P.hostel, 0, 25);
  // ---- performing arts centre: a fan with a round back. Dark glass with an uneven grid below, a thin ribbon of glass, then a plain bent wall
  {
    const F = P.fan,
      Hh = 20.5;
    let n = 0;
    K.sides(F, (c, ry, out, l, i, d) => {
      const at = (a, o) => [c[0] + d[0] * a + out[0] * o, c[1] + d[1] * a + out[1] * o],
        bx = (b, col, a, y, o, ww, h, dd) => {
          const q = at(a, o);
          b.box(col, q[0], y, q[1], ww, h, dd, ry, 0, 0, 0);
        },
        round = i > 0;
      const door = i === K.pacDoor;
      if (!round) {
        bx(w, '#d9cfbf', 0, 0, 0, l, Hh, 0.4);
        for (let k = 0; k < 4; k++) bx(w, '#8f6f57', -l / 2 + 5 + k * 9.6, 3, 0.25, 3, 14, 0.1);
      } else {
        bx(w, '#cbbfae', 0, 0, 0.7, l + 0.5, 0.35, 0.5);
        if (!door) {
          bx(G, '#34444c', 0, 0.35, 0.5, l + 0.1, 6.6, 0.08);
          bx(LIT[0], '#e8b870', 0, 0.4, 0.5, l + 0.09, 3.1, 0.1);
          bx(LIT[0], '#ffdc9c', 0, 3.6, 0.5, l + 0.09, 3.3, 0.1);
        } else {
          bx(G, '#34444c', 0, 2.75, 0.5, l + 0.1, 4.2, 0.08);
          bx(LIT[0], '#ffdc9c', 0, 2.8, 0.5, l + 0.09, 4.1, 0.1);
        }
        bx(w, '#b7a894', 0, 6.95, 0.62, l + 0.45, 1, 0.7);
        bx(G, '#34444c', 0, 7.95, 0.05, l + 0.1, 2.1, 0.08);
        bx(w, '#d8d0c3', 0, 10.05, 0, l + 0.12, Hh - 10.05, 0.4);
        const N = Math.max(1, Math.round(l / 1.5));
        for (let k = l < 1.9 && !door ? 1 : 0; k <= N; k++) {
          const a = -l / 2 + (k * l) / N;
          if (door && k && k < N) {
            bx(s, '#e6e2d8', a, 2.75, 0.6, 0.09, 4.2, 0.14);
          } else bx(s, '#e6e2d8', a, 0.35, 0.6, 0.09, 6.6, 0.14);
          bx(s, '#e6e2d8', a, 7.95, 0.12, 0.06, 2.1, 0.1);
          if (k < N || l < 1.9)
            for (const y of [
              [2.2, 4.4],
              [3.1, 5.2],
              [1.6, 4.0],
              [2.8, 5.6],
            ][n++ % 4])
              if (!door || y > 2.8) bx(s, '#e6e2d8', k < N ? a + l / N / 2 : a - l / N / 2, y, 0.6, l / N, 0.07, 0.12);
          if (k < N) bx(s, '#e6e2d8', a + l / N / 2, 8.4 + (n % 3) * 0.4, 0.12, l / N, 0.05, 0.1);
        }
      }
      bx(w, '#efeae0', 0, Hh, 0.1, l + 0.4, 0.5, 0.6);
    });
    flat(w, '#a3a39d', F, Hh, []);
  }
  // ---- porch over the drive: slate roof on a white lattice
  {
    const u0 = -53,
      u1 = -30.5,
      v0 = 25.5,
      v1 = 39.5,
      y = 5;
    gable(u0, u1, v0, v1, y + 1.36, 2.1, 1);
    w.box('#dfe4e4', (u0 + u1) / 2, y + 1.3, (v0 + v1) / 2, u1 - u0 + 1.9, 0.05, v1 - v0 + 1.9, 0, 0, 0, 0);
    for (const u of [-49, -41.7, -34.5])
      for (const v of [29, 36]) {
        s.cyl('#f3f1e6', u, y + 0.77, v, 0.3, 0.05, 0.3, 20);
        LIT[1].cyl('#fff2d4', u, y + 0.755, v, 0.24, 0.03, 0.24, 20);
      }
    for (const u of [u0, u1]) {
      m.bar('#f1f2ef', [u, y, v0], [u, y, v1], 0.06, 8);
      for (let i = 0; i < 9; i++) {
        const a = v0 + (i * (v1 - v0)) / 9,
          b = a + (v1 - v0) / 9;
        m.bar('#f1f2ef', [u, y, a], [u, y + 0.82, (a + b) / 2], 0.04, 6).bar('#f1f2ef', [u, y + 0.82, (a + b) / 2], [u, y, b], 0.04, 6);
      }
    }
    w.box('#6fa3bb', (u0 + u1) / 2, y + 0.9, (v0 + v1) / 2, u1 - u0 + 0.8, 0.46, v1 - v0 + 0.8, 0, 0, 0, 0).box(
      '#ecebe4',
      (u0 + u1) / 2,
      y + 0.82,
      (v0 + v1) / 2,
      u1 - u0 + 0.4,
      0.08,
      v1 - v0 + 0.4,
      0,
      0,
      0,
      0,
    );
    for (const v of [v0, v1])
      for (let i = 0; i < 15; i++) {
        const a = u0 + (i * (u1 - u0)) / 15,
          b = a + (u1 - u0) / 15;
        m.bar('#f1f2ef', [a, y, v], [(a + b) / 2, y + 0.82, v], 0.04, 6).bar('#f1f2ef', [(a + b) / 2, y + 0.82, v], [b, y, v], 0.04, 6);
      }
    for (const v of [v0, v1]) m.bar('#f1f2ef', [u0, y, v], [u1, y, v], 0.06, 8);
    for (const u of [u0 + 0.6, -41.7, u1 - 0.6])
      for (const v of [v0 + 0.3, v1 - 0.3]) {
        w.cyl('#eceae2', u, 0, v, 0.34, y + 0.9, 0.34, 24).cyl('#b9b2a2', u, 0, v, 0.5, 0.4, 0.44, 24);
        K.disc(u, v, 0.45, 0, 5);
      }
    for (const u of [-49, -36]) K.lamp(u, 4.6, 32, 24, 13, '#ffedc9', 0.2);
  }
  {
    const name = (zh, en, t, rr, y, W0, inn2) => {
      const map = canvas(1024, 160, (g, W, h) => {
          g.fillStyle = '#121416';
          g.fillRect(0, 0, W, h);
          g.strokeStyle = '#b8923c';
          g.lineWidth = 8;
          g.strokeRect(9, 9, W - 18, h - 18);
          g.fillStyle = '#dcb65c';
          g.textBaseline = 'middle';
          g.textAlign = 'left';
          g.font = '700 118px "Noto Serif SC", "Songti SC", STSong, serif';
          const a = g.measureText(zh).width;
          g.font = '600 74px Archivo, Arial, sans-serif';
          const b = g.measureText(en).width,
            x = (W - a - b - 46) / 2;
          g.fillText(en, x + a + 46, h / 2 + 6);
          g.font = '700 118px "Noto Serif SC", "Songti SC", STSong, serif';
          g.fillText(zh, x, h / 2 + 4);
        }),
        q = ring(t, rr),
        b = new T.Mesh(new T.PlaneGeometry(W0, (W0 * 160) / 1024), new T.MeshStandardMaterial({ map, roughness: 0.45 }));
      K.set(b, q[0], y, q[1], inn2 ? -PI / 2 - t : PI / 2 - t);
    };
    name('正心楼', 'Zhengxin Block', 2.24, R2 + 1.27, FH + 0.2, 5, false);
  }
  put(w, wallM);
  put(s, wallM);
  put(m, K.mats.metal);
  put(G, glassM, ctx.scene, false);
  {
    const L = LIT.map((b) => put(b, litM, ctx.scene, false));
    (ctx.onNight ??= []).push((n, h) => {
      night.value = Math.min(1, Math.max(0, (n - 0.25) * 2));
      L[1].visible = n > 0.3;
      L[0].visible = n > 0.3 && h > 12 && h < 23.5;
    });
    for (const q of L) {
      q.visible = false;
      q.name = 'dhs windows';
    }
  }
  // ---- lifts: beside the stairs, and up to the roof courts
  const lift = (id, name, u, v, h, L) => {
    const [x, z] = K.W(u, v);
    ctx.lift(
      id,
      name,
      L.map(([level, y, note, a]) => {
        const q = a ? K.W(a[0], a[1]) : [x, z];
        return { level, y, x: q[0], z: q[1], h: K.H(a?.[2] ?? h), note };
      }),
    );
  };
  {
    const t = 0.42,
      [u, v] = ring(t, R1 - 0.9),
      d = ring(t, R1 - 0.03);
    lift('dhsB', 'Lift, Zhengxin Block', u, v, -t, [
      ['Level 1', 0.035, 'Courtyard'],
      ['Level 2', FH, 'Classroom, gallery'],
      ['Level 3', FH * 2, 'Best view of the court'],
    ]);
    const b = new Build();
    for (let f = 0; f < 3; f++)
      b.box('#aab3b6', d[0], f * FH + 0.03, d[1], 1.7, 2.3, 0.14, -t - PI / 2)
        .box('#d7dcdd', d[0], f * FH + 0.03, d[1], 1.2, 2.1, 0.17, -t - PI / 2)
        .box('#7b8588', d[0], f * FH + 0.03, d[1], 0.015, 2.1, 0.18, -t - PI / 2);
    put(b, K.mats.metal);
  }
  {
    lift('dhsA', 'Lift, Hall Block', -54.4, -2, 0, [
      ['Level 1', 0.037, 'Canteen, parade square'],
      ['Roof', K.roof.y, 'Tennis courts', [K.roof.u, K.roof.v, 0]],
    ]);
    const b = new Build();
    b.box('#e4e0d5', -52.6, 0, -2, 2.6, Y0, 3)
      .box('#c3cacc', -53.93, 0.03, -2, 0.06, 2.1, 1.3)
      .box('#e4e0d5', K.roof.u + 2, K.roof.y, K.roof.v, 2.4, 2.9, 2.6)
      .box('#c3cacc', K.roof.u + 0.78, K.roof.y, K.roof.v, 0.06, 2.1, 1.3);
    put(b);
    K.box(-53.9, -51.3, -3.5, -0.5, 0, Y0, true);
    K.box(K.roof.u + 0.8, K.roof.u + 3.2, K.roof.v - 1.3, K.roof.v + 1.3, K.roof.y, K.roof.y + 3, true);
  }
}
