// The part of the hostel room that the player chooses (room_look.js): paint, bed cover, curtains, rug, picture, plants, lights, and what stands in the free half.
// ctx.myRoom.draw(S.room) builds it again in one go, as one mesh. Coordinates as in hostelroom.js: x along the window, v into the room.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, slab } from '../../engine/kit.js';
import { cloth } from '../../engine/indoor.js';
import { cleanRoom } from './room_look.js';
const PI = Math.PI,
  WOOD = '#c89f6c',
  PALE = '#ddc49a',
  STEEL = '#aeb5b8',
  BLACK = '#1c1e20',
  DARK = '#363c40',
  LIGHT = { warm: ['#ffe8c6', '#fff4dd'], white: ['#f2f5ff', '#f6f9ff'], sunset: ['#ffb070', '#ffc79a'], pink: ['#ff9fc4', '#ffc2da'], blue: ['#8fb8ff', '#bcd4ff'] }, // prettier-ignore
  PARTY = ['#ffcf6b', '#ff7f8a', '#7fd0ff', '#9be28a', '#d7a0ff'];

export default function (ctx, { h, xl, xr, F, C, roomLamp, parts, curtains, model, plant }) {
  const mat = painted({ roughness: 0.8 }, 0.1),
    shine = new T.MeshBasicMaterial({ vertexColors: true }),
    g = new T.Group(),
    L = (d) => xl + d;
  g.userData.live = true; // rebuilt while one plays: never baked into the scenery
  h.g.add(g);
  let R = cleanRoom(null),
    solids = [];
  const mix = (c, to, k) => '#' + new T.Color(c).lerp(new T.Color(to), k).getHexString();
  /** A bed cover. X(d) = d metres from the wall the bed stands at. */
  const cover = (b, X, c, made) => {
    const c1 = c ?? '#2b2f36',
      c2 = c ? mix(c, '#ffffff', 0.1) : '#343840',
      c3 = c ? mix(c, '#ffffff', 0.35) : '#4a4e56',
      wave = (x, v) => Math.sin(x * 9 + v * 5) * 0.5 + Math.sin(x * 4 - v * 11 + 1) * 0.35 + Math.sin(x * 17 + v * 13) * 0.2;
    if (made)
      cloth(
        T,
        b,
        12,
        14,
        (u, w) => {
          const d = -0.02 + u * 0.99,
            v = 2.62 + w * 1.3,
            edge = Math.max(0, d - 0.88);
          return [X(d - edge * 0.45), 0.545 + wave(d, v) * 0.007 + (w < 0.16 ? 0.02 : 0) - edge * 2.6 + (w < 0.02 ? -0.03 : 0), -v];
        },
        (u, w) => (w < 0.13 ? c3 : Math.floor(w * 14) % 4 === 0 ? c2 : c1),
      );
    // yours has been slept in and left
    else
      cloth(
        T,
        b,
        16,
        18,
        (u, w) => {
          const d = -0.03 + u * 1.0,
            v = 2.86 + w * 1.12 + Math.sin(u * 3.3) * 0.16 - u * 0.12,
            edge = Math.max(0, d - 0.86),
            lump =
              Math.exp(-((u - 0.45) ** 2 * 9 + (w - 0.2) ** 2 * 22)) * 0.15 +
              Math.exp(-((u - 0.8) ** 2 * 20 + (w - 0.62) ** 2 * 14)) * 0.08;
          return [
            X(d - edge * 0.5),
            0.545 + wave(d, v) * 0.026 + lump - edge * 2.3 - Math.max(0, v - 3.88) * 0.4 + (w < 0.06 ? -0.025 : 0),
            -v,
          ];
        },
        (u, w) => (w > 0.85 && u < 0.5 ? c3 : (Math.floor(w * 18) + Math.floor(u * 16)) % 7 === 0 ? c2 : c1),
      );
  };
  // ---- the free half. f = the frame of the room, drawing into the new mesh; f.solid = one bumps into it
  const SIDE = {
    none() {},
    sofa(f) {
      const c = '#7d8f86',
        v = 2.75;
      f.b.surface('fabric');
      f.b
        .rbox(c, L(0.44), F + 0.1, -v, 0.86, 0.2, 1.9, 0.04)
        .rbox(c, L(0.14), F + 0.3, -v, 0.24, 0.5, 1.9, 0.07)
        .rbox(c, L(0.46), F + 0.28, -(v - 0.86), 0.84, 0.3, 0.18, 0.06)
        .rbox(c, L(0.46), F + 0.28, -(v + 0.86), 0.84, 0.3, 0.18, 0.06);
      for (const s of [-0.385, 0.385]) f.b.rbox('#8c9e95', L(0.56), F + 0.28, -(v + s), 0.62, 0.15, 0.75, 0.05);
      f.b.pillow('#d9a441', L(0.36), F + 0.58, -(v - 0.55), 0.42, 0.14, 0.42, { rz: -1.1 });
      f.b.pillow('#e9e4d8', L(0.36), F + 0.58, -(v + 0.6), 0.4, 0.13, 0.4, { rz: -1.15, ry: 0.2 });
      f.b.surface('auto');
      for (const s of [-0.85, 0.85]) for (const d of [0.1, 0.8]) f.cyl(WOOD, L(d), F, v + s, 0.025, 0.1);
      f.solid(L(0.44), v, 0.88, 1.9, 0, 0.45);
      f.add(slab(0.5, 0.9, 0.1, 0.03), PALE, L(1.33), F + 0.33, v);
      for (const s of [-0.34, 0.34])
        for (const d of [-0.17, 0.17]) f.bar(WOOD, [L(1.33 + d), F, v + s], [L(1.33 + d * 0.8), F + 0.34, v + s * 0.9], 0.014, 6);
      f.box('#c9582a', L(1.3), F + 0.36, v - 0.2, 0.21, 0.02, 0.28, 0.3);
      f.box('#e8e3d6', L(1.31), F + 0.38, v - 0.2, 0.19, 0.016, 0.26, 0.15);
      f.cyl('#f2efe6', L(1.36), F + 0.36, v + 0.22, 0.036, 0.09, 0.04, 12);
      f.solid(L(1.33), v, 0.5, 0.9, 0, 0.36);
    },
    table(f) {
      const v = 2.3;
      f.box(PALE, L(0.48), 0.72, v, 0.92, 0.035, 2.1);
      for (const s of [-0.95, 0.95]) for (const d of [0.08, 0.88]) f.box(DARK, L(d), F, v + s, 0.045, 0.69, 0.045);
      f.box('#2f7a5b', L(0.58), 0.756, v - 0.4, 0.5, 0.005, 0.72);
      for (let i = 1; i < 7; i++) f.box('#6fae8d', L(0.58), 0.7615, v - 0.76 + i * 0.1, 0.49, 0.001, 0.004);
      model(f, L(0.42), 0.757, v + 0.5, 0.34, 3);
      model(f, L(0.55), 0.762, v - 0.42, 0.2, 7);
      f.box(STEEL, L(0.78), 0.763, v - 0.2, 0.03, 0.004, 0.36, 0.3);
      f.cyl('#f4f2ea', L(0.2), 0.757, v - 0.85, 0.03, 0.12, 0.018, 8);
      for (let i = 0; i < 5; i++)
        f.box(['#b88f5c', '#e8e3d6', '#d8bf95'][i % 3], L(0.45), F + 0.14 + i * 0.035, v + 0.1, 0.7, 0.03, 1.3 - i * 0.12, i * 0.03);
      f.solid(L(0.48), v, 0.92, 2.1, 0, 0.76);
      f.cyl(WOOD, L(1.3), 0.46, v - 0.3, 0.17, 0.035, 0.17, 18);
      for (let i = 0; i < 4; i++)
        f.bar(
          DARK,
          [L(1.3) + Math.cos(i * 1.57 + 0.8) * 0.2, F, v - 0.3 + Math.sin(i * 1.57 + 0.8) * 0.2],
          [L(1.3) + Math.cos(i * 1.57 + 0.8) * 0.1, 0.47, v - 0.3 + Math.sin(i * 1.57 + 0.8) * 0.1],
          0.013,
          6,
        );
      f.solid(L(1.3), v - 0.3, 0.34, 0.34, 0, 0.5);
    },
    games(f) {
      const v = 2.3;
      f.box(WOOD, L(0.22), F + 0.08, v, 0.42, 0.36, 1.7);
      for (const s of [-0.42, 0.42]) f.box(PALE, L(0.44), F + 0.11, v + s, 0.02, 0.3, 0.8);
      f.box(BLACK, L(0.2), 0.48, v, 0.16, 0.02, 0.5);
      f.box(BLACK, L(0.16), 0.55, v, 0.04, 0.72, 1.24);
      f.glow('#16324a', L(0.182), 0.58, v, 0.004, 0.66, 1.18);
      f.glow('#3f9a86', L(0.185), 0.58, v, 0.004, 0.2, 1.18);
      for (let i = 0; i < 5; i++)
        f.glow(['#e2b23f', '#d9743a', '#dc9aa8'][i % 3], L(0.188), 0.78 + (i % 2) * 0.1, v - 0.45 + i * 0.21, 0.004, 0.06, 0.1);
      f.glow('#f4f1e6', L(0.189), 0.8, v + 0.48, 0.004, 0.11, 0.07);
      f.box('#f1efe9', L(0.26), 0.48, v - 0.62, 0.2, 0.06, 0.26);
      f.box('#2c3134', L(0.27), 0.48, v + 0.6, 0.1, 0.03, 0.15, 0.4);
      f.solid(L(0.22), v, 0.44, 1.7, 0, 1.2);
      f.b.surface('fabric');
      for (const [s, c] of [
        [-0.15, '#d9743a'],
        [0.75, '#2f7f7a'],
      ]) {
        f.b.pillow(c, L(1.5), F + 0.15, -(v + s), 0.72, 0.36, 0.72, { square: 2.6 });
        f.b.pillow(c, L(1.72), F + 0.34, -(v + s), 0.4, 0.3, 0.6, { square: 2.6, rz: 0.5 });
      }
      f.b.surface('auto');
    },
    gym(f) {
      const v = 2.5;
      f.add(slab(0.7, 1.85, 0.04, 0.014), '#5b4a8a', L(1.05), F, v + 0.55);
      f.box('#7a69a8', L(1.05), F + 0.0145, v + 0.55, 0.012, 0.001, 1.7);
      f.box(DARK, L(0.24), F, v, 0.34, 0.05, 1.3);
      for (const y of [0.3, 0.62]) f.box(DARK, L(0.24), F + y, v, 0.34, 0.03, 1.3);
      for (const s of [-0.63, 0.63]) f.box(DARK, L(0.24), F, v + s, 0.34, 0.66, 0.04);
      for (let i = 0; i < 10; i++) {
        const y = F + (i < 5 ? 0.33 : 0.65) + 0.055,
          w = v - 0.48 + (i % 5) * 0.24,
          r = 0.042 + (i % 5) * 0.004,
          c = ['#c9582a', '#2f7f7a', '#e2b23f', '#3b4a6e', '#1f2125'][i % 5];
        f.bar(STEEL, [L(0.12), y, w], [L(0.36), y, w], 0.012, 8);
        for (const d of [0.13, 0.35]) f.bar(c, [L(d - 0.03), y, w], [L(d + 0.03), y, w], r, 10);
      }
      f.ball('#4f9c93', L(0.4), F + 0.3, 3.75, 0.3);
      f.solid(L(0.24), v, 0.36, 1.3, 0, 0.75);
      f.solid(L(0.4), 3.75, 0.5, 0.5, 0, 0.6);
    },
    guest(f, r) {
      f.box(WOOD, L(0.475), 0.2, 2.95, 0.95, 0.12, 2.0);
      for (const v of [1.99, 3.93]) f.box(WOOD, L(0.475), F, v, 0.95, v < 2.5 ? 0.86 : 0.4, 0.04);
      f.add(slab(0.9, 1.9, 0.09, 0.19), '#e9e6dc', L(0.475), 0.32, 2.96);
      cover(f.b, L, r.bed ?? '#5f7f93', true);
      f.b.surface('fabric').pillow('#f4f3ee', L(0.47), 0.58, -2.28, 0.37, 0.15, 0.56, { sag: 0.02 }).surface('auto');
      f.solid(L(0.475), 2.95, 0.95, 2.0, 0, 0.5);
      f.box(WOOD, L(0.25), F, 1.66, 0.42, 0.45, 0.42);
      f.cyl('#e8e3d6', L(0.25), F + 0.45, 1.66, 0.05, 0.12, 0.03, 12);
      f.cyl('#f4ead2', L(0.25), F + 0.56, 1.66, 0.11, 0.15, 0.08, 16);
      f.solid(L(0.25), 1.66, 0.42, 0.42, 0, 0.5);
    },
  };
  const ART = {
    none() {},
    gig(f) {
      f.box('#1b2540', L(0.006), 1.35, 2.75, 0.01, 0.95, 0.7);
      f.add(new T.CylinderGeometry(0.2, 0.2, 0.004, 32), '#f2c14b', L(0.014), 1.92, 2.75, 0, 0, PI / 2);
      for (let i = 0; i < 4; i++) f.box('#f4f1e6', L(0.013), 1.43 + i * 0.05, 2.75, 0.004, 0.022, 0.5 - i * 0.1);
    },
    sun(f) {
      ['#3b3f6b', '#7a4f7d', '#c9647a', '#ec8f5e', '#f6bd60'].forEach((c, i) => f.box(c, L(0.006), 1.94 - i * 0.14, 2.75, 0.01, 0.14, 1.2));
      f.add(new T.CylinderGeometry(0.17, 0.17, 0.004, 32), '#fff0c2', L(0.014), 1.6, 2.75, 0, 0, PI / 2);
      f.box('#27445c', L(0.0165), 1.38, 2.75, 0.004, 0.15, 1.2);
    },
    blocks(f) {
      f.box('#f1ede3', L(0.006), 1.35, 2.75, 0.01, 0.74, 1.2);
      for (const [v, y, w, H, c] of [
        [2.35, 1.42, 0.26, 0.5, '#c9582a'],
        [2.66, 1.42, 0.28, 0.3, '#2f7a5b'],
        [2.66, 1.76, 0.28, 0.24, '#e2b23f'],
        [3.03, 1.42, 0.36, 0.2, '#26344f'],
        [3.03, 1.66, 0.36, 0.34, '#8fb4cf'],
      ])
        f.box(c, L(0.013), y, v, 0.004, H, w);
    },
    hills(f) {
      f.box('#cfe3ea', L(0.006), 1.35, 2.75, 0.01, 0.74, 1.2);
      ['#8fb59c', '#5f9378', '#2f6a55'].forEach((c, i) => {
        for (let k = 0; k < 24; k++) {
          const v = 2.175 + k * 0.05,
            H = 0.44 - i * 0.13 + Math.sin(k * (0.3 + i * 0.13) + i * 2) * 0.07;
          f.box(c, L(0.013 + i * 0.002), 1.35, v, 0.004, H, 0.05);
        }
      });
      f.add(new T.CylinderGeometry(0.06, 0.06, 0.004, 24), '#f6d98a', L(0.013), 1.97, 3.1, 0, 0, PI / 2);
    },
  };
  const frame = (b, gl) => ({
    b,
    box: (c, x, y, v, W, H, D, ry = 0, rx = 0, rz = 0) => b.box(c, x, y, -v, W, H, D, ry, rx, rz),
    cyl: (c, x, y, v, r, H, r2, seg) => b.cyl(c, x, y, -v, r, H, r2, seg),
    add: (geo, c, x, y, v, ry = 0, rx = 0, rz = 0, s = 1) => b.add(geo, c, x, y, -v, ry, rx, rz, s),
    bar: (c, p, q, r, seg) => b.bar(c, new T.Vector3(p[0], p[1], -p[2]), new T.Vector3(q[0], q[1], -q[2]), r, seg),
    ball: (c, x, y, v, r) => b.ball(c, x, y, -v, r, 20),
    glow: (c, x, y, v, W, H, D) => gl.box(c, x, y, -v, W, H, D),
    solid: (...a) => solids.push(h.solid(...a)),
  });
  function draw(room, cups = 0) {
    R = cleanRoom(room);
    for (const s of solids) ctx.moveSolid(s, []);
    solids = [];
    for (const m of [...g.children]) {
      g.remove(m);
      m.geometry.dispose();
    }
    const b = new Build(),
      gl = new Build(),
      f = frame(b, gl);
    if (R.wall) {
      for (const x of [xl + 0.0015, xr - 0.0015]) f.box(R.wall, x, 0, 2.57, 0.003, C, 4.5);
      for (const [x, w] of [[4.58, 1.24], [7.9, 1.24]]) f.box(R.wall, x, 0, 4.848, w, C, 0.003); // prettier-ignore
    }
    cover(b, (d) => xr - d, R.bed, false);
    SIDE[R.side](f, R);
    ART[R.art](f);
    if (R.rug !== 'none') {
      const c = R.rugC,
        c2 = mix(c, '#ffffff', 0.45),
        x = 6.42,
        v = 2.55,
        y = F + 0.002;
      b.surface('fabric');
      if (R.rug === 'round') {
        f.cyl(c2, x, y, v, 0.82, 0.008, 0.82, 48);
        f.cyl(c, x, y + 0.008, v, 0.72, 0.002, 0.72, 48);
      } else {
        f.add(slab(1.35, 1.9, 0.03, 0.008), c2, x, y, v);
        if (R.rug === 'square') f.add(slab(1.19, 1.74, 0.02, 0.002), c, x, y + 0.008, v);
        else for (let i = 0; i < 6; i++) f.box(c, x, y + 0.008, v - 0.77 + i * 0.308, 1.35, 0.002, 0.16);
      }
      b.surface('auto');
    }
    if (R.plants !== 'none') {
      plant(f, L(0.34), F, 4.42, 3.4);
      solids.push(h.solid(L(0.34), 4.42, 0.4, 0.4, 0, 0.9));
    }
    if (R.plants === 'many') {
      plant(f, L(0.38), F, 0.72, 4.2, '#b5623c');
      solids.push(h.solid(L(0.38), 0.72, 0.4, 0.4, 0, 0.9));
      f.box(WOOD, L(0.12), 2.1, 1.75, 0.22, 0.025, 1.3);
      for (let i = 0; i < 3; i++) plant(f, L(0.13), 2.125, 1.3 + i * 0.44, 1.1 + (i % 2) * 0.3, ['#e9e4d8', '#6b7a80', '#b5623c'][i]);
    }
    // what one won at the boxing ring, on a shelf
    if (cups > 0) {
      f.box(WOOD, L(0.11), 1.62, 4.3, 0.2, 0.025, 0.95);
      b.surface('metal');
      for (let i = 0; i < Math.min(cups, 4); i++) {
        const v = 4.0 + i * 0.2,
          c = ['#e0b13c', '#e8c55e', '#d39a2c', '#f0d06a'][i];
        f.cyl(BLACK, L(0.11), 1.645, v, 0.045, 0.035, 0.05, 14);
        f.cyl(c, L(0.11), 1.68, v, 0.012, 0.06, 0.014, 10);
        f.cyl(c, L(0.11), 1.74, v, 0.026, 0.1, 0.056, 16);
        for (const s of [-1, 1]) f.bar(c, [L(0.11), 1.77, v + s * 0.04], [L(0.11), 1.82, v + s * 0.078], 0.007, 6);
      }
      b.surface('auto');
    }
    if (R.bulbs !== 'none') {
      const P = [[xl + 0.03, 4.75], [xl + 0.03, 0.55], [xr - 0.03, 0.55], [xr - 0.03, 3.9]]; // prettier-ignore
      let n = 0;
      for (let k = 0; k < 3; k++) {
        const [x0, v0] = P[k],
          [x1, v1] = P[k + 1],
          m = Math.round(Math.hypot(x1 - x0, v1 - v0) / 0.28);
        let was = null;
        for (let i = 0; i <= m; i++) {
          const t = i / m,
            p = [x0 + (x1 - x0) * t, C - 0.14 - 0.1 * Math.abs(Math.sin(t * PI * 3)), v0 + (v1 - v0) * t];
          if (was) f.bar(DARK, was, p, 0.003, 4);
          gl.ball(R.bulbs === 'warm' ? '#ffd48a' : PARTY[n % 5], p[0], p[1] - 0.03, -p[2], 0.022, 8);
          n++;
          was = p;
        }
      }
    }
    g.add(b.mesh(mat));
    if (gl.p.length) g.add(gl.mesh(shine, false));
    for (const m of g.children) m.castShadow = m.castShadow && !ctx.low;
    g.updateMatrixWorld(true);
    for (const q of curtains) q.m.material.color.set(R.curtain ? (q.edge ? mix(R.curtain, '#000000', 0.12) : R.curtain) : q.was);
    const [lamp, tube] = LIGHT[R.light];
    roomLamp.color = lamp;
    parts.lit.value = tube;
    if (roomLamp.power) parts.tube.material.color.set(tube);
  }
  for (const s of [-0.385, 0.385])
    ctx.seat({
      at: h.at(L(0.6), 2.75 + s, F),
      h: h.h(PI / 2),
      height: 0.43,
      kind: 'sofa',
      name: 'sofa',
      verb: 'sit',
      when: () => R.side === 'sofa',
    });
  ctx.seat({
    at: h.at(L(1.3), 2.0, F),
    h: h.h(-PI / 2),
    height: 0.49,
    kind: 'chair',
    name: 'stool',
    verb: 'sit',
    when: () => R.side === 'table',
  });
  for (const s of [-0.15, 0.75])
    ctx.seat({
      at: h.at(L(1.46), 2.3 + s, F),
      h: h.h(-PI / 2),
      height: 0.36,
      kind: 'sofa',
      name: 'bean bag',
      verb: 'sit',
      when: () => R.side === 'games',
    });
  /** Is somebody in this room? */
  const [ox, oz] = h.w(0, 0),
    [ux, uz] = h.w(1, 0).map((q, i) => q - [ox, oz][i]),
    [wx, wz] = h.w(0, 1).map((q, i) => q - [ox, oz][i]),
    inside = (p) => {
      const dx = p.x - ox,
        dz = p.z - oz,
        x = dx * ux + dz * uz,
        v = dx * wx + dz * wz;
      return Math.abs(p.y - h.y) < 1.2 && x > xl - 0.1 && x < xr + 0.1 && v > 0.2 && v < 5.35;
    };
  const eye = h.w(6.35, 4.15),
    aim = h.w(6.28, 1.75);
  ctx.myRoom = { draw, inside, eye: [eye[0], h.y + 2.4, eye[1]], aim: [aim[0], h.y + 0.85, aim[1]], at: h.at(6.2, 3.6) };
  draw(ctx.roomLook?.(), ctx.cups?.());
}
