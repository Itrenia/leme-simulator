// Block 59 level 7 (your twin room, corridor, pantry), the block 57 lounge with laundry, the viewing deck on the roof of block 59, and the lift that ties them together.
// Every place is built in its own frame: x runs along the front of the block, v goes from the campus side into the building, y up. Heading 0 looks out at the campus.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, slab, foliage, clamp, canvas } from '../../engine/kit.js';
import { art, board } from './hostelroom_art.js';
import { indoor, cloth } from '../../engine/indoor.js';
import handsOn from './hostelroom_hands.js';
import { gain } from '../centre/centre_close.js';
export const part = { kind: 'place', order: 140, title: 'your room', weight: 4, first: true };
const V = (x, y, z) => new T.Vector3(x, y, z),
  PI = Math.PI,
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const WHITE = '#efede6',
  DARK = '#363c40',
  RUST = '#cb5a28',
  GREY = '#8d9395',
  WOOD = '#c89f6c',
  PALE = '#ddc49a',
  STEEL = '#aeb5b8',
  BLACK = '#1c1e20';

export default function (ctx, { PLAN }) {
  const { map, uv } = art(),
    wall = painted({ side: T.FrontSide }, 0.45),
    sheetM = new T.MeshStandardMaterial({ map, roughness: 0.7, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.16 }),
    litM = new T.MeshBasicMaterial({ map }),
    glowM = new T.MeshBasicMaterial({ vertexColors: true }),
    nightM = new T.MeshBasicMaterial({ vertexColors: true }),
    glassM = new T.MeshStandardMaterial({
      color: '#a9c4cb',
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
      side: T.DoubleSide,
      depthWrite: false,
    });
  let nightNow = 0;
  (ctx.onNight ??= []).push((n) => {
    nightNow = n;
    nightM.color.setScalar(0.35 + 0.65 * n);
  });
  // indoors at night: the far end of a long lit room is not black (only a few real lamps exist at once), so its own colour glows a little
  const lift = { value: 0 },
    inner = painted({}, 0.45),
    base = inner.onBeforeCompile;
  inner.onBeforeCompile = (q) => {
    base(q);
    q.uniforms.uLift = lift;
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLift;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLift;');
  };
  inner.customProgramCacheKey = () => 'hostel-inner';
  indoor(inner);
  ctx.onNight.push((n) => {
    lift.value = 0.02 + n * 0.13;
  });
  const sheetGeo = (Q) => {
      const g = new T.BufferGeometry();
      for (const [k, n] of [
        ['position', 3],
        ['normal', 3],
        ['uv', 2],
      ])
        g.setAttribute(k, new T.Float32BufferAttribute(Q[k], n));
      return g;
    },
    newQ = () => ({ position: [], normal: [], uv: [] });
  const putQ = (Q, k, x, y, z, w, h, ry, rx) => {
    const g = new T.PlaneGeometry(w, h).toNonIndexed(),
      [u0, v0, u1, v1] = uv(k);
    g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0, 'YXZ')), V(1, 1, 1)));
    Q.position.push(...g.attributes.position.array);
    Q.normal.push(...g.attributes.normal.array);
    const a = g.attributes.uv;
    for (let i = 0; i < a.count; i++) Q.uv.push(u0 + (u1 - u0) * a.getX(i), v0 + (v1 - v0) * a.getY(i));
  };
  // ---- a frame: origin, direction of x, floor height
  function frame(ox, oz, dx, dz, y, skin = wall) {
    const l = Math.hypot(dx, dz),
      ux = dx / l,
      uz = dz / l,
      r = -Math.atan2(uz, ux),
      g = new T.Group(),
      b = new Build(),
      gl = new Build(),
      gn = new Build(),
      gs = new Build(),
      sh = newQ(),
      lt = newQ();
    g.position.set(ox, y, oz);
    g.rotation.y = r;
    const w = (x, v) => [ox + ux * x + uz * v, oz + uz * x - ux * v];
    const f = {
      g,
      b,
      gl,
      gn,
      gs,
      w,
      r,
      y,
      box: (c, x, h, v, W, H, D, ry = 0, rx = 0, rz = 0) => b.box(c, x, h, -v, W, H, D, ry, rx, rz),
      cyl: (c, x, h, v, rr, H, r2, seg) => b.cyl(c, x, h, -v, rr, H, r2, seg),
      add: (geo, c, x, h, v, ry = 0, rx = 0, rz = 0, s = 1) => b.add(geo, c, x, h, -v, ry, rx, rz, s),
      bar: (c, p, q, rr, seg) => b.bar(c, V(p[0], p[1], -p[2]), V(q[0], q[1], -q[2]), rr, seg),
      ball: (c, x, h, v, rr, s = 1) => b.add(new T.SphereGeometry(rr, 10, 8), c, x, h, -v, 0, 0, 0, s),
      glow: (c, x, h, v, W, H, D) => gl.box(c, x, h, -v, W, H, D),
      glass: (x, h, v, W, H, D, ry = 0) => gs.box('#fff', x, h, -v, W, H, D, ry),
      sheet: (k, x, h, v, W, H, ry = 0, rx = 0) => putQ(sh, k, x, h, -v, W, H, ry, rx),
      lit: (k, x, h, v, W, H, ry = 0, rx = 0) => putQ(lt, k, x, h, -v, W, H, ry, rx),
      solid: (x, v, W, D, y0 = 0, y1 = 1, cam = false, ry = 0) => {
        const [X, Z] = w(x, v);
        return ctx.rbox(X, Z, W, D, r + ry, y + y0, y + y1, cam);
      },
      /** A wall one sees and bumps into. */ wall: (c, x, v, W, D, y0, y1) => {
        f.box(c, x, y0, v, W, y1 - y0, D);
        if (y0 < 1.5) f.solid(x, v, W, D, y0, y1, true);
      },
      /** Furniture box with a solid. */ fur: (c, x, h, v, W, H, D) => {
        f.box(c, x, h, v, W, H, D);
        f.solid(x, v, W, D, 0, h + H);
      },
      at: (x, v, h = 0.04) => {
        const [X, Z] = w(x, v);
        return [X, y + h, Z];
      },
      h: (a) => a + r,
      floor: (x0, x1, v0, v1, h, ceil) =>
        ctx.floor([w(x0, v0), w(x1, v0), w(x1, v1), w(x0, v1)], y + h, { ceil: ceil === undefined ? undefined : y + ceil }),
      lamp: (x, h, v, p, range, c, day) => {
        const [X, Z] = w(x, v);
        ctx.lamp(X, y + h, Z, p, range, c, day);
        return ctx.lamps[ctx.lamps.length - 1];
      },
      spot: (id, x, v, text, act, o = {}) => ctx.spot({ id, at: f.at(x, v), text, act, ...o }),
      who: ({ x, v, h = 0, path, ...o }) => ctx.person({ at: f.at(x, v), h: h + r, ...(path && { path: path.map((p) => w(...p)) }), ...o }),
      place: (id, x, v, h) => {
        const a = f.at(x, v);
        ctx.place(id, ...a, h + r);
      },
      part: (draw, mat = wall, x = 0, h = 0, v = 0) => {
        const q = new Build();
        draw(q);
        const m = q.mesh(mat);
        m.position.set(x, h, -v);
        g.add(m);
        return m;
      },
      done: (near, dy, cx, cv) => {
        const m = b.mesh(skin);
        g.add(m);
        if (gl.p.length) g.add(gl.mesh(glowM, false));
        if (gn.p.length) g.add(gn.mesh(nightM, false));
        if (gs.p.length) {
          const q = gs.mesh(glassM, false);
          q.receiveShadow = false;
          g.add(q);
        }
        if (sh.uv.length) {
          const q = new T.Mesh(sheetGeo(sh), sheetM);
          q.receiveShadow = true;
          g.add(q);
        }
        if (lt.uv.length) g.add(new T.Mesh(sheetGeo(lt), litM));
        const [X, Z] = w(cx, cv);
        g.updateMatrixWorld();
        return ctx.room(g, X, y, Z, near, dy);
      },
    };
    return f;
  }
  const stamp = (S) => (S.week * 5 + S.day) * 1440 + S.min,
    today = (S) => S.week * 5 + S.day,
    once = (api, k) => {
      k = 'hr_' + k;
      if (api.flag(k) === today(api.S)) return false;
      api.flag(k, today(api.S));
      return true;
    },
    sleep = (ms) => new Promise((q) => setTimeout(q, ms));
  const pay = (api, n) => {
    if (api.S.cash < n) {
      api.sfx('bad');
      api.toast('Not enough cash. The balsa wood got there first.');
      return false;
    }
    api.fx({ cash: -n });
    return true;
  };
  /** Count in your head, then press. 1 = spot on. */
  const timing = async (api, who, text, label, target, tol) => {
    const t0 = performance.now();
    await api.ask(who, text, [[label, 1]]);
    const off = (performance.now() - t0) / 1000 - target;
    return { k: clamp(1 - Math.abs(off) / tol, 0, 1), off };
  };
  const chair = (f, x, v, ry, c = BLACK, H = 0.45) => {
    f.add(slab(0.44, 0.42, 0.08, 0.06), c, x, H - 0.05, v, ry);
    const s = Math.sin(ry),
      k = Math.cos(ry);
    f.box(c, x - s * 0.21, H + 0.12, v + k * 0.21, 0.4, 0.42, 0.045, ry, -0.12);
    f.cyl(DARK, x, 0.09, v, 0.03, H - 0.12);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + ry;
      f.bar(DARK, [x, 0.12, v], [x + Math.sin(a) * 0.27, 0.07, v + Math.cos(a) * 0.27], 0.018, 5);
      f.ball(BLACK, x + Math.sin(a) * 0.27, 0.07, v + Math.cos(a) * 0.27, 0.03);
    }
  }; // looks to heading ry
  const shoes = (f, x, v, c, ry = 0, slip = false) => {
    for (const s of [-1, 1]) {
      const q = s * 0.065,
        a = x + Math.cos(ry) * q,
        d = v - Math.sin(ry) * -q;
      if (slip) {
        f.add(slab(0.09, 0.26, 0.04, 0.025), c, a, 0.045, d, ry + s * 0.12);
        f.box(BLACK, a + Math.sin(ry) * 0.03, 0.07, d - Math.cos(ry) * 0.03, 0.09, 0.02, 0.035, ry);
      } else {
        f.add(slab(0.095, 0.27, 0.042, 0.03), '#eceae2', a, 0.045, d, ry + s * 0.08);
        f.add(new T.SphereGeometry(0.052, 8, 6), c, a, 0.095, d, ry, 0, 0, [0.9, 0.85, 2.3]);
      }
    }
  };
  const model = (f, x, y, v, s, seed) => {
    f.box('#c9b48c', x, y, v, s * 1.5, 0.012, s * 1.5);
    let h = y + 0.012;
    for (let i = 0; i < 3 + (seed % 3); i++) {
      const a = ((seed * 7 + i * 5) % 5) / 5 - 0.4,
        w = s * (1 - i * 0.14);
      f.box(i % 2 ? '#d8bf95' : '#f1ede3', x + a * s * 0.3, h, v - a * s * 0.2, w, s * 0.05, w * 0.8, seed + i * 0.2);
      f.box('#e6e1d5', x + a * s * 0.3, h + s * 0.05, v - a * s * 0.2, w * 0.7, s * 0.22, w * 0.5, seed + i * 0.2);
      h += s * 0.27;
    }
  };
  const plant = (f, x, y, v, s = 1, pot = '#e9e4d8') => {
    const big = s > 2,
      u = big ? 2 + (s - 2) * 0.35 : s,
      n = big ? 20 : 9;
    f.cyl(pot, x, y, v, 0.07 * u, 0.13 * u, 0.09 * u, 14);
    f.cyl('#4a3a2c', x, y + 0.128 * u, v, 0.08 * u, 0.006, 0.08 * u, 12);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        up = big ? 0.25 + (i / n) * (s * 0.2) : (0.2 + (i % 4) * 0.05) * s,
        out = big ? 0.12 + ((i * 7) % 5) * 0.035 + (1 - i / n) * 0.14 : (0.12 + (i % 3) * 0.05) * 0.6 * s,
        X = x + Math.sin(a) * out,
        Z = v + Math.cos(a) * out,
        k = big ? 1.15 : 0.5 * s;
      if (big) f.bar('#5d7a3a', [x + Math.sin(a) * 0.02, y + 0.13 * u, v + Math.cos(a) * 0.02], [X, y + up, Z], 0.007, 4);
      f.add(new T.SphereGeometry(0.06, 8, 5), ['#5f8f3c', '#7dab49', '#4d7d38'][i % 3], X, y + up, Z, PI - a, big ? 0.55 : 0.5, 0, [
        k,
        0.18 * (big ? 1.2 : s),
        k * (big ? 2.4 : 3),
      ]);
    }
  };

  // ================================================================ BLOCK 59, LEVEL 7
  const O = [87.8, -122.6],
    D = [28.7, 28.9],
    X0 = 21.2; // the campus side of block 59
  const L59 = (x) => [O[0] + (D[0] / 40.73) * x, O[1] + (D[1] / 40.73) * x];
  const rp = PLAN.ROOM.hostelroom.poly,
    h = frame(...rp[3], rp[2][0] - rp[3][0], rp[2][1] - rp[3][1], PLAN.ROOM.hostelroom.y, inner),
    C = 2.76,
    F = 0.04,
    W = 12.9,
    xl = 3.96,
    xr = 8.54;
  h.floor(0, W, 0.2, 6.9, F, C - 0.02);
  h.box('#c9cac6', W / 2, 0, 5.93, W, F, 1.94);
  h.box('#b9905f', 6.25, 0, 2.6, 4.6, F, 4.75);
  h.box('#a9aeb0', 10.75, 0, 2.6, 4.3, F, 4.75);
  for (let i = 1; i < 23; i++) h.box('#8f6c45', xl + i * 0.2, F, 2.6, 0.006, 0.0015, 4.6); // vinyl planks
  h.box('#f3f1ea', W / 2, C, 3.5, W, 0.08, 7);
  for (const [a, b] of [
    [xl, xr],
    [8.66, 12.84],
  ])
    h.box('#dcd9d0', (a + b) / 2, F, 4.82, b - a, 0.08, 0.02);
  // front: sill, lintel, dark window frames as outside
  h.wall(WHITE, 6.25, 0.24, 4.7, 0.16, 0, 0.86);
  h.wall(WHITE, 6.25, 0.24, 4.7, 0.16, 2.36, C);
  h.wall(WHITE, 4.08, 0.24, 0.36, 0.16, 0.86, 2.36);
  h.wall(WHITE, 8.42, 0.24, 0.36, 0.16, 0.86, 2.36);
  h.solid(6.25, 0.24, 4.7, 0.16, 0, C, true);
  h.box(PALE, 6.25, 0.86, 0.38, 4.0, 0.03, 0.2);
  for (const x of [4.28, 5.26, 6.25, 7.24, 8.22]) h.box(BLACK, x, 0.88, 0.22, 0.06, 1.5, 0.09);
  for (const y of [0.88, 1.32, 2.31]) h.box(BLACK, 6.25, y, 0.22, 3.98, 0.055, 0.085);
  for (const [x, y, H] of [
    [4.77, 0.93, 0.4],
    [5.75, 0.93, 0.4],
    [6.74, 0.93, 0.4],
    [7.73, 0.93, 0.4],
    [4.77, 1.37, 0.95],
    [5.75, 1.37, 0.95],
    [7.73, 1.37, 0.95],
  ])
    h.glass(x, y, 0.2, 0.92, H, 0.01);
  h.bar(STEEL, [4.1, 2.52, 0.43], [8.4, 2.52, 0.43], 0.012, 6); // curtains
  const sash = h.part(
    (q) => {
      for (const [x, y, w, H] of [
        [0.46, 0, 0.92, 0.05],
        [0.46, 0.89, 0.92, 0.05],
        [0.025, 0, 0.05, 0.94],
        [0.895, 0, 0.05, 0.94],
      ])
        q.box(BLACK, x, y, 0, w, H, 0.05);
      q.box('#7fa3ad', 0.46, 0.05, 0, 0.82, 0.84, 0.008);
      q.box(STEEL, 0.84, 0.4, -0.05, 0.025, 0.12, 0.05);
    },
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, transparent: true, opacity: 0.55 }),
    6.28,
    1.37,
    0.19,
  );
  sash.castShadow = false;
  // walls between
  h.wall('#f0eee7', 3.9, 2.6, 0.12, 4.7, 0, C);
  h.wall('#f0eee7', 8.6, 2.6, 0.12, 4.7, 0, C);
  h.wall(WHITE, 4.6, 4.92, 1.3, 0.14, 0, C);
  h.wall(WHITE, 7.93, 4.92, 1.36, 0.14, 0, C);
  h.wall(WHITE, 6.25, 4.92, 2.0, 0.14, 2.16, C);
  (ctx.dens ??= []).push({
    y: h.y,
    from: [h.w(3.96, 0.3), h.w(8.54, 0.3), h.w(8.54, 3.5), h.w(3.96, 3.5)],
    keep: [h.w(3.9, 0.2), h.w(8.6, 0.2), h.w(8.6, 4.8), h.w(3.9, 4.8)],
  });
  /* main.js view(): standing in here, the camera stays this side of the open door */ h.wall(WHITE, 1.95, 4.92, 3.9, 0.14, 0, C);
  h.wall(WHITE, W / 2, 6.94, W, 0.12, 0, C);
  h.wall(WHITE, -0.05, 5.9, 0.12, 2.1, 0, C);
  h.wall(WHITE, W + 0.05, 3.5, 0.12, 7, 0, C);
  h.box('#b9bdbd', 1.95, F, 4.995, 3.9, 1.0, 0.012);
  h.box('#b9bdbd', W / 2, F, 6.875, W, 1.0, 0.012);
  h.box('#b9bdbd', 4.6, F, 4.995, 1.3, 1.0, 0.012);
  h.box('#b9bdbd', 7.93, F, 4.995, 1.36, 1.0, 0.012); // grey dado in the corridor
  for (const x of [5.22, 7.28]) h.box(DARK, x, F, 4.92, 0.06, 2.14, 0.2);
  h.box(DARK, 6.25, 2.14, 4.92, 2.12, 0.06, 0.2);
  h.box(PALE, 5.27, F, 4.36, 0.045, 2.08, 1.0);
  h.solid(5.27, 4.36, 0.06, 1, 0, 2.1, true);
  h.sheet('tagYou', 7.75, 1.62, 5.005, 0.3, 0.19, PI);
  h.sheet('wbYou', 7.75, 1.3, 5.005, 0.44, 0.32, PI);
  // two beds, two desks, two wardrobes: left the neat side, right yours
  for (const s of [-1, 1]) {
    const X = (d) => (s < 0 ? xl + d : xr - d),
      me = s > 0,
      bed = me ? '#2b2e33' : '#5f7f93';
    (me ? h.box : h.fur)(WOOD, X(0.31), 0.7, 1.15, 0.62, 0.035, 1.4);
    h.box(WOOD, X(0.31), F, 1.83, 0.58, 0.66, 0.03);
    if (!me) h.box(WOOD, X(0.24), F, 0.62, 0.44, 0.66, 0.36);
    if (!me)
      for (let i = 0; i < 3; i++) {
        h.box(PALE, X(0.47), 0.08 + i * 0.205, 0.62, 0.02, 0.19, 0.34);
        h.box(DARK, X(0.485), 0.17 + i * 0.205, 0.62, 0.012, 0.015, 0.12);
      }
    for (const y of [1.32, 1.72]) h.box(WOOD, X(0.13), y, 1.15, 0.26, 0.025, 1.4);
    for (const v of [0.46, 1.15, 1.84]) h.box(WOOD, X(0.13), 1.32, v, 0.26, 0.42, 0.02);
    h.box('#e7e4da', X(0.01), 0.76, 1.15, 0.015, 0.55, 1.38);
    h.box(WOOD, X(0.475), 0.2, 2.95, 0.95, 0.12, 2.0);
    h.solid(X(0.475), 2.95, 0.95, 2.0, 0, 0.5);
    h.box(WOOD, X(0.475), F, 1.99, 0.95, 0.86, 0.04);
    h.box(WOOD, X(0.475), F, 3.93, 0.95, 0.4, 0.04);
    h.add(slab(0.9, 1.9, 0.09, 0.19), '#e9e6dc', X(0.475), 0.32, 2.96);
    // bedding: his is folded, yours has been slept in and left
    const wave = (x, v) => Math.sin(x * 9 + v * 5) * 0.5 + Math.sin(x * 4 - v * 11 + 1) * 0.35 + Math.sin(x * 17 + v * 13) * 0.2;
    if (me)
      cloth(
        T,
        h.b,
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
        (u, w) => (w > 0.85 && u < 0.5 ? '#4a4e56' : (Math.floor(w * 18) + Math.floor(u * 16)) % 7 === 0 ? '#343840' : '#2b2f36'),
      );
    else
      cloth(
        T,
        h.b,
        12,
        14,
        (u, w) => {
          const d = -0.02 + u * 0.99,
            v = 2.62 + w * 1.3,
            edge = Math.max(0, d - 0.88);
          return [X(d - edge * 0.45), 0.545 + wave(d, v) * 0.007 + (w < 0.16 ? 0.02 : 0) - edge * 2.6 + (w < 0.02 ? -0.03 : 0), -v];
        },
        (u, w) => (w < 0.13 ? '#dfe7ea' : Math.floor(w * 14) % 4 === 0 ? '#6c8ea2' : '#5f7f93'),
      );
    if (me) h.add(slab(0.4, 0.5, 0.03, 0.05), '#8c8472', X(0.62), 0.6, 3.62, 0.5);
    else {
      h.add(slab(0.44, 0.34, 0.04, 0.05), '#e8e3d6', X(0.46), 0.57, 3.66, 0.05);
      h.add(slab(0.4, 0.3, 0.04, 0.04), '#d9674a', X(0.46), 0.62, 3.66, 0.1);
    }
    const pil = (c, d, y, v, r, tilt = 0) => {
      const q = new T.SphereGeometry(1, 18, 10),
        p = q.attributes.position,
        pw = (t, e) => Math.sign(t) * Math.abs(t) ** e;
      for (let i = 0; i < p.count; i++) {
        const x = pw(p.getX(i), 0.62),
          z = pw(p.getZ(i), 0.62),
          m = Math.max(Math.abs(x), Math.abs(z));
        p.setXYZ(
          i,
          x * 0.31,
          p.getY(i) * 0.085 * (1 - 0.55 * m ** 3) +
            (x * x + z * z) * 0.012 -
            Math.exp(-(x * x * 5 + z * z * 7)) * (p.getY(i) > 0 ? 0.022 : 0),
          z * 0.2,
        );
      }
      q.computeVertexNormals();
      h.add(q, c, X(d), y, v, r, tilt);
    };
    if (!me) pil('#f4f3ee', 0.47, 0.585, 2.27, 0.02);
    h.solid(X(0.3), 4.42, 0.6, 0.84, 0, 2.1, true);
    if (!me) {
      h.box(WOOD, X(0.29), F, 4.42, 0.58, 2.06, 0.84);
      for (const v of [4.21, 4.63]) {
        h.box(PALE, X(0.585), 0.1, v, 0.02, 1.96, 0.4);
        h.box(DARK, X(0.6), 1.05, v + (v < 4.4 ? 0.15 : -0.15), 0.015, 0.16, 0.02);
      }
    } else {
      for (const v of [4.01, 4.83]) h.box(WOOD, X(0.29), F, v, 0.58, 2.06, 0.025);
      h.box(WOOD, X(0.29), 2.08, 4.42, 0.58, 0.03, 0.84);
      h.box(WOOD, X(0.29), 0.5, 4.42, 0.56, 0.025, 0.82);
      h.box('#a98254', X(0.02), F, 4.42, 0.02, 2.04, 0.82);
      h.bar(STEEL, [X(0.29), 1.93, 4.02], [X(0.29), 1.93, 4.82], 0.012, 6);
      for (let i = 0; i < 11; i++)
        if (i !== 4) {
          const c = ['#1b1c1e', '#212326', '#17181a', '#2a2b2d'][i % 4];
          h.box(c, X(0.29), 1.24, 4.07 + i * 0.068, 0.4, 0.62, 0.028, (i % 3) * 0.05 - 0.05);
          h.box(c, X(0.29), 1.68, 4.07 + i * 0.068, 0.54, 0.17, 0.03, (i % 3) * 0.05 - 0.05);
        }
      h.box('#d9d4c4', X(0.29), 1.2, 4.35, 0.4, 0.66, 0.028);
      for (let i = 0; i < 4; i++)
        h.box(['#1b1c1e', '#8c8472', '#24262a', '#3b4a5c'][i], X(0.3), 0.53 + i * 0.06, 4.3, 0.36, 0.055, 0.4, i * 0.13);
      h.box('#d8cfb8', X(0.3), F, 4.3, 0.42, 0.3, 0.5);
      model(h, X(0.3), 2.11, 4.2, 0.26, 3);
      model(h, X(0.3), 2.11, 4.62, 0.2, 5);
    }
  }
  chair(h, xl + 1.02, 1.15, -PI / 2);
  // Darren's side
  h.box(BLACK, xl + 0.2, 0.735, 0.95, 0.16, 0.012, 0.22);
  h.box(BLACK, xl + 0.17, 0.745, 0.95, 0.03, 0.2, 0.04);
  h.box(BLACK, xl + 0.16, 0.9, 0.95, 0.02, 0.33, 0.56);
  h.lit('code', xl + 0.172, 1.065, 0.95, 0.53, 0.3, PI / 2);
  h.box(BLACK, xl + 0.16, 0.83, 1.5, 0.02, 0.44, 0.27);
  h.lit('code', xl + 0.172, 1.05, 1.5, 0.25, 0.41, PI / 2);
  h.box('#e6e6e2', xl + 0.42, 0.735, 0.98, 0.14, 0.025, 0.42);
  for (let i = 0; i < 4; i++) h.box(i % 2 ? '#6fa7b8' : '#dfd6c5', xl + 0.375 + i * 0.03, 0.76, 0.98, 0.022, 0.008, 0.4);
  h.box('#3b4046', xl + 0.43, 0.735, 1.32, 0.1, 0.03, 0.06);
  h.cyl('#d9674a', xl + 0.42, 0.735, 0.6, 0.04, 0.1);
  for (let i = 0; i < 12; i++)
    h.box(
      ['#33506e', '#4f9c93', '#e6b04a', '#e8e3d6', '#9a4a3a'][i % 5],
      xl + 0.13,
      1.345,
      0.52 + i * 0.045,
      0.17,
      0.2 + (i % 4) * 0.022,
      0.04,
    );
  plant(h, xl + 0.13, 1.345, 1.55, 0.9);
  plant(h, xl + 0.13, 1.745, 0.7, 0.9, '#6b7a80');
  h.box('#e8e3d6', xl + 0.13, 1.745, 1.3, 0.2, 0.14, 0.3);
  h.sheet('gig', xl + 0.012, 1.6, 2.7, 0.5, 0.69, PI / 2);
  h.box('#6fa7b8', xl + 0.012, 1.45, 3.4, 0.012, 0.35, 0.5);
  {
    const gx = 5.42,
      gv = 0.62;
    for (const q of [-0.13, 0.13]) {
      h.bar(BLACK, [gx + q, F, gv + 0.16], [gx, 0.42, gv - 0.12], 0.011, 5);
      h.bar(BLACK, [gx + q, 0.17, gv + 0.12], [gx + q, 0.17, gv - 0.02], 0.011, 5);
    }
    h.solid(gx, gv, 0.34, 0.3, 0, 0.42);
  }
  // your side: models, trace, cutting mat, coffee cups, foam under the bed
  h.box('#2f7a5b', xr - 0.34, 0.735, 1.5, 0.44, 0.006, 0.6);
  for (let i = 1; i < 6; i++) h.box('#6fae8d', xr - 0.34, 0.741, 1.2 + i * 0.1, 0.43, 0.001, 0.004);
  model(h, xr - 0.3, 0.742, 1.55, 0.26, 4);
  h.box(STEEL, xr - 0.52, 0.742, 1.3, 0.03, 0.004, 0.32, 0.4);
  h.box('#e6b04a', xr - 0.42, 0.742, 1.22, 0.02, 0.02, 0.15, 0.8);
  h.box('#3b4046', xr - 0.3, 0.735, 0.86, 0.26, 0.016, 0.36);
  h.box('#3b4046', xr - 0.14, 0.75, 0.86, 0.015, 0.25, 0.36, 0, 0, -0.2);
  h.lit('cad', xr - 0.165, 0.88, 0.86, 0.34, 0.22, -PI / 2, -0.2);
  for (const [a, b] of [
    [0.5, 0.56],
    [0.56, 0.66],
    [0.13, 0.5],
  ])
    h.cyl(b === 0.66 ? '#b5442c' : '#f2efe6', xr - a, 0.735, b, 0.034, 0.1, 0.04, 10);
  h.cyl('#f4f2ea', xr - 0.18, 0.735, 1.12, 0.03, 0.12, 0.018, 8); // the white glue
  for (const [d, v, y, s, k] of [
    [0.13, 0.62, 1.345, 0.17, 2],
    [0.13, 0.92, 1.345, 0.18, 7],
    [0.13, 1.35, 1.745, 0.2, 1],
    [0.13, 1.66, 1.745, 0.16, 4],
  ])
    model(h, xr - d, y, v, s, k);
  for (let i = 0; i < 9; i++)
    h.box(
      ['#e8e3d6', '#c9582a', '#1d1f22', '#d8d2c2', '#37424a'][i % 5],
      xr - 0.13,
      1.345,
      1.22 + i * 0.05,
      0.2,
      0.26 - (i % 3) * 0.04,
      0.043,
      0,
      i === 8 ? 0.2 : 0,
    );
  for (let i = 0; i < 5; i++) {
    const g = new T.CylinderGeometry(0.03, 0.03, 0.9, 9);
    h.add(
      g,
      i % 2 ? '#efe6c4' : '#f4f0df',
      xr - 1.42 + (i % 2) * 0.06,
      0.48 + (i % 3) * 0.05,
      0.6 + i * 0.035,
      0,
      0.06 * (i - 2),
      0.07 * (i - 2),
    );
  }
  h.cyl('#6b7276', xr - 1.4, F, 0.66, 0.13, 0.34, 0.15, 14);
  h.solid(xr - 1.4, 0.66, 0.28, 0.28, 0, 0.9);
  for (const [v, c, d] of [
    [2.5, '#b88f5c', 0.5],
    [3.1, '#d9d4c6', 0.62],
    [3.62, '#b88f5c', 0.42],
  ])
    h.box(c, xr - 0.6, F, v, 0.75, 0.15, d - 0.05);
  h.add(slab(0.45, 0.62, 0.02, 0.012), '#1d1f22', xr - 1.18, F, 3.5, 0.5);
  model(h, xr - 1.2, F + 0.014, 3.45, 0.3, 6);
  h.solid(xr - 1.2, 3.45, 0.42, 0.42, 0, 0.5);
  const BALLS = [1.15, 1.45, 1.25, 1.9, 1.2, 1.6, 2.2].map((a, i) => [xr - a, [0.95, 1.95, 2.6, 0.75, 2.05, 2.3, 0.62][i]]); // crumpled trace
  h.sheet('section', xr - 0.012, 1.7, 2.62, 0.82, 0.48, -PI / 2);
  h.sheet('plan', xr - 0.012, 1.55, 3.42, 0.44, 0.58, -PI / 2);
  h.sheet('trace', xr - 0.014, 1.2, 2.6, 0.52, 0.38, -PI / 2 + 0.02);
  h.sheet('axo', xr - 0.012, 2.25, 3.2, 0.36, 0.44, -PI / 2);
  const bulb = h.part(
    (q) => q.add(new T.SphereGeometry(0.05, 10, 8), '#ffe9b8'),
    new T.MeshBasicMaterial({ vertexColors: true }),
    xr - 0.38,
    1.07,
    1.48,
  );
  bulb.castShadow = false;
  bulb.visible = false;
  const deskLamp = h.lamp(xr - 0.42, 1.0, 1.45, 0, 4, '#ffd596', 1);
  h.box('#f4f4f0', xl + 0.13, 2.22, 3.3, 0.24, 0.3, 0.86);
  h.box('#c9cdcd', xl + 0.2, 2.21, 3.3, 0.12, 0.03, 0.8);
  h.gl.box('#7fe0a0', xl + 0.255, 2.28, -3.6, 0.005, 0.012, 0.03);
  h.box('#f4f4f0', xl + 0.05, 1.3, 3.82, 0.03, 0.12, 0.08); // aircon and its remote
  h.box('#e8e8e4', xr - 0.06, 2.1, 1.0, 0.1, 0.14, 0.12);
  h.bar('#e8e8e4', [xr - 0.1, 2.15, 1.0], [xr - 0.3, 2.13, 1.1], 0.02, 6);
  const cage = new T.TorusGeometry(0.2, 0.008, 5, 26);
  h.add(cage, '#d6d8d6', xr - 0.36, 2.13, 1.13, -PI / 2 + 0.5);
  h.add(new T.TorusGeometry(0.12, 0.004, 4, 20), '#d6d8d6', xr - 0.39, 2.13, 1.145, -PI / 2 + 0.5);
  const fan = h.part(
    (q) => {
      for (let i = 0; i < 3; i++)
        q.box('#8fb6c0', Math.cos(i * 2.094) * 0.09, -0.04 + Math.sin(i * 2.094) * 0.09, 0, 0.15, 0.08, 0.006, 0, 0.4, i * 2.094);
      q.add(new T.SphereGeometry(0.035, 8, 6), '#d6d8d6');
    },
    wall,
    xr - 0.36,
    2.13,
    1.13,
  );
  fan.rotation.order = 'YXZ';
  fan.rotation.y = -PI / 2 + 0.5;
  fan.castShadow = false;
  const tube = new T.Mesh(new T.BoxGeometry(0.16, 0.045, 1.2), new T.MeshBasicMaterial({ color: '#fff4dd' }));
  tube.position.set(6.25, C - 0.0275, -2.6);
  h.g.add(tube);
  h.box('#dcdcd6', 6.25, C - 0.03, 2.6, 0.22, 0.035, 1.26);
  for (const [x, v, w, d] of [
    [1.6, 5.9, 1.2, 0.12],
    [5.2, 5.9, 1.2, 0.12],
    [8.8, 5.9, 1.2, 0.12],
    [12, 5.9, 1.2, 0.12],
    [10.8, 2.8, 1.2, 0.14],
  ]) {
    h.glow('#fff4dd', x, C - 0.05, v, w, 0.045, d);
    h.box('#dcdcd6', x, C - 0.03, v, w + 0.06, 0.035, d + 0.06);
  }
  const roomLamp = h.lamp(6.25, 2.45, 2.7, 9, 9, '#ffe8c6', 0.75);
  h.lamp(2.2, 2.45, 5.9, 6, 8, '#fff0d6', 0.9);
  h.lamp(8.8, 2.45, 5.9, 6, 8, '#fff0d6', 0.9);
  h.lamp(10.8, 2.45, 2.8, 8, 9, '#ffe8c6', 0.7);
  // corridor: neighbours' doors, shoes, lift, showers, notices
  for (const [x, t, wbd] of [
    [4.5, 'tagA', null],
    [7.7, 'tagB', 'wbB'],
    [10.9, 'tagC', 'wbC'],
  ]) {
    h.box(DARK, x, F, 6.86, 1.06, 2.14, 0.05);
    h.box(PALE, x, F, 6.84, 0.94, 2.08, 0.05);
    h.box(STEEL, x + 0.38, 0.98, 6.79, 0.12, 0.025, 0.05);
    h.box(STEEL, x + 0.42, 0.95, 6.81, 0.04, 0.18, 0.02);
    h.sheet(t, x - 0.02, 1.68, 6.812, 0.3, 0.19);
    if (wbd) h.sheet(wbd, x - 0.02, 1.36, 6.812, 0.46, 0.32);
    h.box(['#7a4a3c', '#5b6470', '#4a5f45'][Math.round(x / 3) % 3], x, F, 6.6, 0.6, 0.012, 0.36);
  }
  const wbd = board(),
    bd = new T.Mesh(
      new T.PlaneGeometry(0.5, 0.344),
      new T.MeshStandardMaterial({ map: wbd.map, roughness: 0.4, emissive: '#fff', emissiveMap: wbd.map, emissiveIntensity: 0.15 }),
    );
  bd.position.set(4.46, 1.36, -6.812);
  h.g.add(bd);
  shoes(h, 3.75, 6.7, '#d9674a');
  shoes(h, 4.15, 6.62, '#4f9c93', 0.4, true);
  shoes(h, 6.95, 6.7, '#2f3a4d', -0.2);
  shoes(h, 8.45, 6.68, '#e8e3d6', 0.3);
  shoes(h, 8.8, 6.7, '#33506e', 0, true);
  shoes(h, 11.65, 6.7, '#8a5a3c', 0.1);
  shoes(h, 5.0, 5.2, '#ece8df', PI + 0.2);
  shoes(h, 4.62, 5.18, '#1d1f22', PI - 0.3, true);
  shoes(h, 7.6, 5.18, '#1d1f22', PI);
  h.box(WOOD, 6.1, F, 6.74, 0.9, 0.42, 0.24);
  h.box('#8f6c45', 6.1, 0.2, 6.7, 0.84, 0.02, 0.24);
  h.solid(6.1, 6.74, 0.9, 0.26, 0, 0.5);
  for (let i = 0; i < 4; i++) shoes(h, 5.78 + i * 0.21, 6.7, ['#d9d4c4', '#b5442c', '#33506e', '#1d1f22'][i]);
  {
    const u = [0.3, 0.55];
    for (const q of u) h.add(new T.ConeGeometry(0.05, 0.7, 8), q > 0.4 ? '#33506e' : '#c33b2b', 5.45 + q * 0.4, 0.4, 6.78, 0, 0.1, PI);
  }
  h.sheet('notice', 9.3, 1.55, 6.865, 1.5, 0.95);
  h.box(WOOD, 9.3, 1.05, 6.872, 1.58, 0.04, 0.02);
  h.box(WOOD, 9.3, 2.02, 6.872, 1.58, 0.04, 0.02);
  const liftFront = (f, x, v, lv, cl = '#a7aeb1') => {
    f.box(DARK, x, F, v - 0.03, 1.9, 2.5, 0.08);
    f.box('#565e62', x, 2.18, v - 0.08, 1.2, 0.05, 0.05);
    for (const s of [-1, 1]) f.box(cl, x + s * 0.275, F, v - 0.075, 0.54, 2.12, 0.03);
    f.box('#15181a', x, F, v - 0.092, 0.012, 2.12, 0.01);
    f.box(STEEL, x + 0.76, 0.98, v - 0.08, 0.13, 0.32, 0.02);
    f.gl.box('#ff9a4a', x + 0.76, 1.18, -(v - 0.095), 0.04, 0.04, 0.012);
    f.gl.box('#dfe8ea', x + 0.76, 1.07, -(v - 0.095), 0.04, 0.04, 0.012);
    f.lit('going', x, 2.36, v - 0.075, 0.34, 0.165);
    f.sheet(lv, x - 0.76, 1.7, v - 0.075, 0.26, 0.26);
  };
  liftFront(h, 1.5, 6.88, 'l7');
  h.box(DARK, 2.3, F, 4.985, 1.0, 2.1, 0.06);
  const bath = h.part(
    (q) => {
      q.box('#8fa3a6', 0.43, 0, 0, 0.86, 2.0, 0.045);
      q.box(STEEL, 0.76, 0.95, 0.04, 0.05, 0.16, 0.04);
      q.box('#5b6d70', 0.43, 0.1, 0.025, 0.7, 0.3, 0.006);
    },
    wall,
    1.87,
    0.07,
    5.02,
  );
  bath.rotation.order = 'YXZ';
  let bathTo = 0;
  bath.rotation.y = PI;
  bath.position.x = 2.73;
  h.gl.box('#e9fbff', 2.3, 0.1, -5.017, 0.84, 1.95, 0.004);
  h.sheet('shower', 3.35, 1.85, 5.0, 0.48, 0.16, PI);
  h.box('#e8e3d6', 3.3, F, 5.12, 0.3, 0.26, 0.22);
  h.box('#4f9c93', 3.3, 0.28, 5.12, 0.26, 0.04, 0.2);
  h.box(DARK, 12.86, F, 5.95, 0.05, 2.1, 1.1);
  h.box('#5a7f68', 12.83, F, 5.95, 0.05, 2.04, 0.98);
  h.box(STEEL, 12.79, 0.95, 5.95, 0.05, 0.04, 0.7);
  h.sheet('stairs', 12.8, 2.3, 5.95, 0.48, 0.16, -PI / 2);
  h.gl.box('#4fd88a', 12.78, 2.4, -5.95, 0.02, 0.04, 0.5);
  h.box('#c33b2b', 0.05, 0.35, 5.3, 0.16, 0.5, 0.18);
  h.cyl('#c33b2b', 0.12, 0.35, 5.3, 0.07, 0.48); // extinguisher
  // corridor walls: what 24 people stick, hang and forget there
  {
    const Q = (k, x, y, w, H2, s) => h.sheet(k, x, y, s > 0 ? 6.868 : 5.002, w, H2, s > 0 ? 0 : PI),
      tapeC = (x, y, w, H2, s, c = '#e6d9a0') => {
        for (const q of [-1, 1]) h.box(c, x + q * w * 0.42, y + H2 / 2 - 0.03, s > 0 ? 6.866 : 5.004, 0.07, 0.035, 0.004, 0, 0, q * 0.3);
      };
    for (const [k, x, y, w, H2, s] of [
      ['exitplan', 2.95, 1.58, 0.4, 0.3, 1],
      ['quiet', 3.42, 1.62, 0.28, 0.38, 1],
      ['gig', 5.55, 1.72, 0.34, 0.47, 1],
      ['supper', 6.05, 1.62, 0.34, 0.42, 1],
      ['trace', 6.55, 1.85, 0.36, 0.26, 1],
      ['cat', 6.58, 1.5, 0.3, 0.3, 1],
      ['plan', 11.95, 1.65, 0.36, 0.48, 1],
      ['quiet', 12.35, 1.62, 0.26, 0.35, 1],
      ['aircon', 0.75, 1.6, 0.34, 0.3, -1],
      ['supper', 1.35, 1.66, 0.3, 0.37, -1],
      ['photos', 4.55, 1.66, 0.62, 0.42, -1],
      ['exitplan', 8.3, 1.66, 0.36, 0.27, -1],
    ]) {
      Q(k, x, y, w, H2, s);
      if (k !== 'exitplan') tapeC(x, y, w, H2, s, x % 1 > 0.5 ? '#9fc4d8' : '#e6d9a0');
      else h.box('#33393d', x, y - H2 / 2 - 0.02, s > 0 ? 6.878 : 4.993, w + 0.04, H2 + 0.04, 0.01);
    }
    // services under the ceiling, sprinklers, detector, sockets, fuse box
    h.bar('#c33b2b', [0.1, C - 0.1, 6.72], [W - 0.1, C - 0.1, 6.72], 0.022, 6);
    h.bar('#e4e4df', [0.1, C - 0.05, 6.6], [W - 0.1, C - 0.05, 6.6], 0.014, 5);
    for (const x of [2.9, 6.6, 10.2]) {
      h.bar('#c33b2b', [x, C - 0.1, 6.72], [x, C - 0.1, 5.75], 0.014, 5);
      h.cyl('#c9ced0', x, C - 0.17, 5.75, 0.02, 0.07, 0.03, 6);
    }
    for (const x of [3.6, 7.2, 10.7]) {
      h.cyl('#f0f0ec', x, C - 0.05, 6.1, 0.06, 0.05, 0.07, 12);
      h.gl.box('#ff5a4a', x + 0.03, C - 0.055, -6.1, 0.012, 0.012, 0.012);
    }
    for (const x of [3.7, 8.6]) {
      h.box('#f4f4f0', x, 0.32, 5.006, 0.13, 0.08, 0.012);
      h.box('#f4f4f0', x, 0.32, 6.866, 0.13, 0.08, 0.012);
    }
    h.box('#d5d8d6', 0.75, 0.9, 5.05, 0.5, 0.36, 0.1);
    h.box('#8d9395', 0.95, 1.06, 5.105, 0.03, 0.06, 0.01);
    // hooks with umbrellas and a tote, a drying line's worth of towels, the box of lost socks
    h.box(WOOD, 12.1, 1.18, 6.85, 0.7, 0.07, 0.03);
    for (let i = 0; i < 4; i++) h.bar(STEEL, [11.86 + i * 0.16, 1.2, 6.83], [11.86 + i * 0.16, 1.22, 6.77], 0.008, 4);
    h.add(new T.ConeGeometry(0.05, 0.72, 8), '#2b2e33', 11.86, 0.82, 6.77, 0, 0, PI);
    h.add(new T.ConeGeometry(0.045, 0.68, 8), '#4f9c93', 12.02, 0.84, 6.77, 0, 0, PI);
    h.box('#e8e3d6', 12.2, 0.72, 6.78, 0.26, 0.32, 0.05);
    h.box('#c9582a', 12.2, 0.84, 6.752, 0.12, 0.09, 0.004);
    for (const q of [-0.07, 0.07]) h.bar('#e8e3d6', [12.2 + q, 1.03, 6.78], [12.2 + q * 0.3, 1.2, 6.78], 0.007, 4);
    h.box('#b98f5c', 9.75, F, 6.72, 0.42, 0.26, 0.28);
    for (let i = 0; i < 7; i++)
      h.ball(['#e8e3d6', '#33506e', '#d9674a', '#1d1f22'][i % 4], 9.62 + (i % 4) * 0.09, 0.3, 6.65 + (i % 3) * 0.06, 0.05, [1.3, 0.6, 0.8]);
    h.sheet('socks', 9.75, 0.17, 6.577, 0.3, 0.13);
    h.solid(9.75, 6.72, 0.42, 0.28, 0, 0.35);
    // paper flags over Hui Min's door
    for (let i = 0; i < 9; i++) {
      const x = 3.95 + i * 0.14,
        y = 2.36 - Math.sin((i / 8) * PI) * 0.09;
      h.add(
        new T.CylinderGeometry(0.055, 0.001, 0.1, 3, 1),
        ['#d9674a', '#e6b04a', '#4f9c93', '#9a8fb5'][i % 4],
        x,
        y - 0.05,
        6.85,
        0,
        0,
        0,
        [1, 1, 0.06],
      );
      if (i) h.bar('#e8e3d6', [x - 0.14, 2.36 - Math.sin(((i - 1) / 8) * PI) * 0.09, 6.85], [x, y, 6.85], 0.003, 3);
    }
  }
  // pantry with a balcony in the rust orange recess one sees from outside
  h.box(RUST, 8.665, F, 2.6, 0.012, C - F, 4.6);
  h.box(RUST, 12.835, F, 1.0, 0.012, C - F, 1.5);
  h.box('#c9713f', 10.75, C - 0.012, 1.0, 4.2, 0.012, 1.5);
  h.solid(10.75, 0.24, 4.3, 0.1, 0, C, true);
  h.box(DARK, 10.75, 1.08, 0.24, 4.2, 0.05, 0.06);
  h.box(DARK, 10.75, 0.12, 0.24, 4.2, 0.04, 0.04);
  for (let i = 0; i <= 35; i++) h.box('#5b6266', 8.7 + i * 0.119, 0.12, 0.24, 0.018, 0.96, 0.018);
  h.sheet('pantry', 9.3, 2.45, 4.99, 0.75, 0.2, PI);
  h.fur('#dfe0dc', 12.5, F, 2.95, 0.6, 0.8, 2.6);
  h.box('#5b6266', 12.49, 0.84, 2.95, 0.64, 0.045, 2.64);
  for (let i = 0; i < 4; i++) {
    h.box('#cfd2ce', 12.19, 0.12, 1.95 + i * 0.65, 0.02, 0.66, 0.6);
    h.box(DARK, 12.175, 0.68, 1.95 + i * 0.65, 0.015, 0.02, 0.2);
  }
  h.box('#e8e8e2', 12.63, 1.5, 2.95, 0.36, 0.62, 2.6);
  for (let i = 0; i < 4; i++) h.box('#dadcd8', 12.445, 1.52, 1.98 + i * 0.65, 0.015, 0.58, 0.62);
  h.box('#c8cdce', 12.5, 0.875, 2.1, 0.42, 0.014, 0.6);
  h.box('#7b8487', 12.5, 0.886, 2.1, 0.34, 0.006, 0.5);
  h.bar(STEEL, [12.74, 0.88, 2.1], [12.74, 1.14, 2.1], 0.014, 6);
  h.bar(STEEL, [12.74, 1.14, 2.1], [12.56, 1.12, 2.1], 0.012, 6);
  h.box(BLACK, 12.48, 0.886, 3.2, 0.42, 0.018, 0.62);
  for (const v of [3.05, 3.36]) h.add(new T.TorusGeometry(0.085, 0.006, 5, 20), '#c94a35', 12.48, 0.906, v, 0, PI / 2);
  h.cyl('#2b2e30', 12.48, 0.91, 3.05, 0.11, 0.035, 0.13, 16);
  h.bar(BLACK, [12.38, 0.935, 3.05], [12.12, 0.96, 3.1], 0.012, 6);
  h.cyl(STEEL, 12.5, 0.91, 3.37, 0.1, 0.14, 0.1, 16);
  h.box('#e9e9e4', 12.56, 0.89, 3.95, 0.34, 0.26, 0.46);
  h.box(BLACK, 12.385, 0.92, 3.9, 0.008, 0.2, 0.3);
  h.sheet('mugs', 12.43, 1.72, 2.35, 0.34, 0.17, -PI / 2);
  h.sheet('fish', 12.43, 1.72, 3.9, 0.36, 0.155, -PI / 2);
  h.fur('#d9dcda', 12.5, F, 4.56, 0.6, 1.64, 0.56);
  h.box('#b7bcbb', 12.19, 1.12, 4.56, 0.015, 0.012, 0.54);
  h.box(DARK, 12.17, 1.2, 4.36, 0.025, 0.36, 0.025);
  h.sheet('wbB', 12.19, 1.45, 4.62, 0.24, 0.18, -PI / 2);
  for (let i = 0; i < 6; i++)
    h.box(['#f6d04d', '#e07a6a', '#86a8e7'][i % 3], 12.19, 0.6 + (i % 3) * 0.16, 4.45 + (i % 2) * 0.2, 0.006, 0.08, 0.1);
  for (let i = 0; i < 3; i++) h.box('#d9a95f', 12.5, 0.9 + i * 0.02, 2.62, 0.3, 0.012, 0.3);
  for (let i = 0; i < 9; i++) h.ball('#b97b3c', 12.4 + (i % 3) * 0.09, 0.955, 2.53 + Math.floor(i / 3) * 0.09, 0.036, [1, 0.45, 1]); // the cookies
  h.cyl(DARK, 10.4, F, 3.0, 0.24, 0.03, 0.24, 18);
  h.cyl(DARK, 10.4, F, 3.0, 0.035, 0.68);
  h.cyl('#e9e6dc', 10.4, 0.72, 3.0, 0.45, 0.035, 0.45, 26);
  h.solid(10.4, 3.0, 0.7, 0.7, 0, 0.8);
  for (const [x, v, c] of [
    [9.65, 3.0, RUST],
    [10.45, 3.75, '#4f7f86'],
    [11.1, 2.75, RUST],
  ]) {
    h.cyl(c, x, 0.42, v, 0.17, 0.05, 0.17, 16);
    for (let i = 0; i < 3; i++) h.bar(DARK, [x, 0.42, v], [x + Math.sin(i * 2.1) * 0.19, F, v + Math.cos(i * 2.1) * 0.19], 0.012, 5);
  }
  h.box('#e07a3a', 10.5, 0.755, 2.9, 0.16, 0.05, 0.11, 0.4);
  h.cyl('#f4f0e6', 10.25, 0.755, 3.1, 0.04, 0.09, 0.045, 10);
  {
    const x0 = 9.0,
      x1 = 10.5;
    for (const x of [x0, x1]) {
      h.bar(STEEL, [x, F, 0.55], [x, 1.35, 1.15], 0.012, 5);
      h.bar(STEEL, [x, F, 1.15], [x, 1.35, 0.55], 0.012, 5);
    }
    for (let i = 0; i < 4; i++) h.bar(STEEL, [x0, 1.35, 0.55 + i * 0.2], [x1, 1.35, 0.55 + i * 0.2], 0.007, 4);
    [
      ['#1d1f22', 0],
      ['#e8e3d6', 1],
      ['#1d1f22', 2],
      ['#4f9c93', 0],
      ['#d9674a', 3],
      ['#1d1f22', 1],
    ].forEach(([c, r], i) => {
      h.box(c, x0 + 0.18 + i * 0.23, 0.82, 0.55 + r * 0.2, 0.36, 0.53, 0.018, 0.04);
      h.box(c, x0 + 0.18 + i * 0.23, 1.18, 0.55 + r * 0.2, 0.2 + 0.3, 0.16, 0.02, 0.04);
    });
    h.solid(9.75, 0.85, 1.6, 0.66, 0, 1.4);
    plant(h, 11.3, F, 0.55, 2.2, '#b5673f');
    plant(h, 11.75, F, 0.6, 2.9, '#6b7276');
    plant(h, 12.2, F, 0.55, 2.3, '#b5673f');
    h.solid(11.75, 0.55, 1.3, 0.35, 0, 0.7);
  }
  const egg = h.part(
    (q) => {
      q.cyl('#fbf8ee', 0, 0, 0, 0.075, 0.008, 0.07, 14);
      q.add(new T.SphereGeometry(0.028, 10, 6), '#f2b01e', 0.01, 0.012, 0, 0, 0, 0, [1, 0.6, 1]);
    },
    wall,
    12.48,
    0.942,
    3.05,
  );
  egg.visible = false;
  egg.castShadow = false;
  h.done(45, 9, W / 2, 3.4);
  handsOn(ctx, { h, xl, xr, F, C, wall, balls: BALLS, roomLamp, parts: { sash, fan, bulb, deskLamp, tube } });

  // ---- level 7: things to do
  h.place('sleep', xr - 1.35, 3.15, PI / 2);
  h.place('wake', xr - 1.85, 1.9, 0);
  h.spot(
    'snooze',
    6.7,
    1.75,
    'Your phone is buzzing',
    async (api) => {
      const n = (api.snz = api.snz?.d === today(api.S) ? api.snz : { d: today(api.S), n: 0 });
      const v = await api.ask(
        'Alarm 3 of 7',
        n.n ? `Snooze number ${n.n + 1}. Darren sighs from his side.` : 'It says "GET UP. YOU PROMISED."',
        [
          ['Snooze', 1],
          ['Get up', 0],
        ],
      );
      if (v) {
        n.n++;
        await api.fade(() => {
          api.pass(10, false);
          api.fx({ energy: n.n < 3 ? 4 : 1, sanity: n.n < 3 ? 1 : -4 });
        });
        api.toast(n.n < 3 ? 'Ten minutes. Felt like two.' : 'This is no longer sleep. This is hiding.');
      } else {
        api.sfx('good');
        if (once(api, 'getup')) api.fx({ sanity: 3 });
        api.toast('Feet on the floor. Hardest part of the day, done.');
      }
    },
    { r: 1, when: (k) => k < 11 },
  );
  h.spot(
    'graveyard',
    xr - 1.3,
    3.95,
    'The pile of old models',
    async (api) => {
      const v = await api.ask(
        'Model graveyard',
        pick([
          'Week 4 massing. The roof has a footprint on it. A real foot.',
          'Study model 11 of 30. Tutor said "interesting". You kept it.',
          'This one was going to be a library. Now it holds coins.',
        ]),
        [
          ['Keep it, sentimental', 0],
          ['Salvage the balsa', 1],
          ['Bin it', 2],
        ],
      );
      if (v === 1) {
        const n = once(api, 'balsa');
        api.sfx('snap');
        api.fx({ cash: n ? 2 : 0, sanity: 1 });
        api.toast(n ? 'Two dollars of good balsa back in the box.' : 'Only the glue is left now.');
      } else if (v === 2) {
        api.sfx('drop');
        api.toast('You carry it to the bin. You carry it back. Every time.');
      } else {
        if (once(api, 'pile')) api.fx({ sanity: 2 });
        api.toast('It goes back on the pile. The pile leans.');
      }
    },
    { r: 1.1 },
  );
  h.spot(
    'call',
    5.6,
    3.55,
    'Call home',
    async (api) => {
      const v = await api.ask(
        'Ma',
        pick([
          'Eh, you eat already or not?',
          'So late then call. Never mind. You eat already?',
          'Your father asks if you are building houses yet.',
        ]),
        [
          ['"Eaten, Ma"', 0],
          ['"Not yet"', 1],
          ['"I miss home"', 2],
        ],
      );
      await api.talk(
        'Ma',
        [
          ['Eaten what? Bread is not food.', "Saturday I cook. You bring your laundry, don't bring the wood."],
          ['Aiyo. Go and eat now. I wait.', 'I send you $5, buy rice. Not glue ah, rice.'],
          ['Then come home lah, the train is one hour only.', 'Your room is still there. I put the ironing board inside.'],
        ][v][0],
        [
          ["Saturday I cook. You bring your laundry, don't bring the wood."],
          ['I send you $5, buy rice. Not glue ah, rice.'],
          ['Your room is still there. I put the ironing board inside.'],
        ][v][0],
      );
      api.pass(10, false);
      if (once(api, 'home')) {
        api.fx({ sanity: v === 2 ? 12 : 8, cash: v === 1 ? 5 : 0 });
        api.sfx('good');
      } else api.toast('Twice in one day. Now she is worried.');
    },
    { r: 1.2 },
  );
  h.spot(
    'shower',
    2.55,
    5.4,
    'Shower',
    async (api) => {
      if (api.flag('hr_shower') === today(api.S)) {
        api.toast('Second shower today? The heater says no.');
        return;
      }
      const v = await api.ask(
        'Showers',
        api.hour < 9 ? 'Peak hour. One cubicle free, the one with the weak drain.' : 'Nobody inside. Whole place to yourself.',
        [
          ['Hot', 0],
          ['Cold, wake up', 1],
          ['Later', 2],
        ],
      );
      if (v === 2) return;
      bathTo = 1;
      api.sfx('tick');
      await sleep(500);
      await api.fade(() => {
        api.pass(15, false);
        api.fx(v ? { energy: 12, sanity: 3 } : { energy: 5, sanity: 11 });
      });
      once(api, 'shower');
      bathTo = 0;
      api.toast(
        v
          ? 'Cold. You remember your matric number, your name and all your sins.'
          : 'PVA glue leaves the fingers. Ideas arrive. None of them written down.',
        4.5,
      );
    },
    { r: 0.95 },
  );
  ctx.surface({
    mesh: bd,
    w: 0.47,
    h: 0.31,
    tools: ['pen', 'eraser'],
    colors: ['#c33b2b', '#26459a', '#3b7a78'],
    width: 0.006,
    save: 'hr-board',
    name: 'whiteboard',
    verb: 'write',
    on: {
      change: (v, q, api) => {
        if (v > 0.01 && api && !api.flag('hr_wrote')) {
          api.flag('hr_wrote', 1);
          gain(api, 'hrboard', { sanity: 3 });
          api.toast('Squeaky. The whole corridor heard you write that.', 2.6);
        }
      },
    },
  });
  {
    const door = new T.Mesh(
      new T.PlaneGeometry(0.8, 1.7).rotateY(PI),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    );
    door.position.set(10.86, 1.1, -6.79);
    h.g.add(door);
    let n = 0,
      t0 = 0;
    ctx.button({
      mesh: door,
      axis: 'z',
      travel: 0,
      sound: 'wood',
      pitch: 0.7,
      name: '07-17',
      verb: 'knock',
      on: {
        press: (q, api) => {
          const t = performance.now();
          n = t - t0 < 1600 ? n + 1 : 1;
          t0 = t;
          if (n === 3)
            setTimeout(() => {
              ctx.hands?.sound?.('wood', h.at(10.9, 6.9, 1.2), 0.5, 0.6);
              api.toast(
                api.hour < 11
                  ? 'A pillow hits the inside of the door.'
                  : pick([
                      'Nobody. They are in studio. Everybody is in studio.',
                      '"We are asleep!" Two voices, very awake.',
                      'Somebody turns down a drama. Then turns it up again.',
                    ]),
                2.6,
              );
            }, 700);
          else if (n === 9) api.toast('"WHO?" The whole corridor wants to know.', 2.2);
        },
      },
    });
  }
  h.spot(
    'notices',
    9.3,
    6.15,
    'Read the notice board',
    async (api) => {
      const v = await api.ask('Notice board', 'Fire drill, movie night, curry puffs, one lost sock.', [
        ['DSBJ curry puffs?', 0],
        ['Lost sock', 1],
        ['Tear off "mini fridge"', 2],
      ]);
      api.sfx('note');
      if (v === 0) {
        const n = api.hour >= 21 && once(api, 'puff');
        if (n) {
          api.fx({ energy: 8, sanity: 6 });
          api.toast('Level 7 pantry, last two puffs. One is now yours.');
        } else api.toast('9 pm, it says. Come back hungry, come back fast.');
      } else api.toast(v === 1 ? 'Grey, brave. Last seen in washer 3. You salute.' : 'The phone number is only six digits. Long gone.');
    },
    { r: 1.3 },
  );
  h.spot(
    'egg',
    11.75,
    3.1,
    'Fry an egg',
    async (api) => {
      const n = await api.ask('Pantry', 'Egg from the shared tray, 50 cents in the mug.', [
        ['Crack it', 1],
        ['Not now', 0],
      ]);
      if (!n || !pay(api, 0.5)) return;
      egg.visible = true;
      api.sfx('burn');
      await sleep(500);
      const { k, off } = await timing(
        api,
        'The pan',
        'Sizzling. Runny yolk takes four seconds. Count in your head, then lift.',
        'Lift it',
        4,
        3,
      );
      api.pass(8, false);
      if (k > 0.75) {
        api.sfx('perfect');
        api.fx({ energy: 12, sanity: 8 });
        api.toast('Runny middle, crispy edge. Soya sauce, white pepper. Chef.');
      } else if (off > 0) {
        api.sfx('bad');
        api.fx({ energy: 7, sanity: -1 });
        api.toast('Hard and brown. It has structural capacity now.');
      } else {
        api.sfx('ok');
        api.fx({ energy: 8, sanity: 2 });
        api.toast('Still see-through at the edge. You eat it standing up.');
      }
      await sleep(2500);
      egg.visible = false;
    },
    { r: 1.3 },
  );
  h.spot(
    'fridge',
    11.7,
    4.45,
    'Open the fridge',
    async (api) => {
      api.sfx('drop');
      if (api.flag('hr_pudding') === today(api.S)) {
        api.toast('No pudding. A new label: "I KNOW IT WAS 07-14."', 3);
        return;
      }
      const v = await api.ask('Shared fridge', 'One pudding. The label says "KUMAR. I COUNT THEM."', [
        ['Close the fridge', 0],
        ['Eat the pudding', 1],
        ['Add a sticker: "same"', 2],
      ]);
      if (v === 1) {
        api.fx({ energy: 7, sanity: -5 });
        api.flag('hr_pudding', today(api.S));
        api.sfx('ok');
        api.toast('Delicious. Then the guilt, at 0.3 seconds.');
      } else if (v === 2) {
        api.sfx('note');
        if (once(api, 'sticker')) api.fx({ sanity: 3 });
        api.toast('The fridge now has nine stickers and one pudding.');
      } else api.toast('You are a good person. A hungry one.');
    },
    { r: 1.2 },
  );

  // ---- level 7: people
  h.who({
    x: xl + 1.02,
    v: 1.15,
    h: -PI / 2,
    look: {
      like: 7,
      sex: 'm',
      tone: 1,
      hair: 'short',
      top: 'hoodie',
      topC: '#8b8d90',
      bottom: 'shorts',
      shoe: 'slipper',
      glasses: 'square',
      bag: null,
      lanyard: false,
      cap: null,
    },
    pose: 'type',
    seat: 0.47,
    name: 'Darren',
    hours: [7, 10.8],
    lines: [
      'Morning. Your alarm rang seven times.',
      'It works on my machine.',
      'There is foam in my cereal again.',
      'You sleep already or you never sleep?',
      'My side, your side. The tape is there for a reason.',
    ],
  });
  h.who({
    x: xl + 1.02,
    v: 1.15,
    h: -PI / 2,
    look: {
      like: 7,
      sex: 'm',
      tone: 1,
      hair: 'short',
      top: 'hoodie',
      topC: '#8b8d90',
      bottom: 'shorts',
      shoe: 'slipper',
      glasses: 'square',
      bag: null,
      lanyard: false,
      cap: null,
    },
    pose: 'type',
    seat: 0.47,
    name: 'Darren',
    hours: [20, 30],
    lines: [
      'Compiling. Do not talk to me. Okay, can talk.',
      'Why your homework got smell?',
      'I deploy at 2 am. You glue at 2 am. We are the same.',
      'If you use spray mount in here I will move out.',
      'Your model fell down at four. I put it back. Wrongly, I think.',
    ],
    talk: async (api) => {
      const v = await api.ask('Darren', 'Eh. My demo is tomorrow and the login page looks like a tax form. You design people, right?', [
        ['Give him a grid', 0],
        ['"Make the logo bigger"', 1],
        ['Ask him to hold a joint', 2],
        ['Say goodnight', 3],
      ]);
      if (v === 3) return void (await api.ask('Darren', 'Night. I use headphones.'));
      if (v === 0) {
        await api.ask('Darren', 'Wait. You just moved everything to the left and now it looks expensive?');
        if (once(api, 'darren')) {
          api.fx({ sanity: 7, cash: 2 });
          api.toast('He pays in canteen money. $2.');
        }
      } else if (v === 1) {
        await api.ask('Darren', 'I made it bigger. It is worse. You did this on purpose.');
        api.fx({ sanity: 4 });
      } else {
        await api.ask('Darren', 'How long must I hold? ... How long? ... I have a degree to finish.');
        api.pass(12);
        if (once(api, 'darren')) api.fx({ sanity: 6 });
        api.sfx('perfect');
      }
    },
  });
  h.who({
    x: 11.65,
    v: 3.35,
    h: PI / 2,
    look: {
      like: 4,
      sex: 'f',
      hair: 'bun',
      top: 'tee',
      topC: '#d8c08a',
      bottom: 'shorts',
      shoe: 'slipper',
      apron: '#c4644a',
      bag: null,
      lanyard: false,
    },
    name: 'Hui Min',
    hours: [23, 30],
    lines: [
      '1 am is when the oven is free. And the brain.',
      "Brown butter. Don't rush brown butter.",
      'My FYP is due so I made forty cookies.',
      'Whole corridor smells good, nobody complains.',
      'Take one. Take two. Not that tray.',
    ],
    talk: async (api) => {
      const w = api.flag('hr_wrote'),
        v = await api.ask(
          'Hui Min',
          w
            ? 'So it is you who wrote on my door! Okay, you get the first tray. How is it?'
            : 'You smell it and you came. How is it? Be honest.',
          [
            ['Honest: more salt', 0],
            ['"Best thing this week"', 1],
            ['Just chew and nod', 2],
          ],
        );
      await api.ask(
        'Hui Min',
        [
          'Finally somebody says it. More salt. Okay. Tomorrow, 1 am, version nine.',
          'It is Thursday-level sad that this is the best thing. But thank you.',
          'That is the correct answer. Bring one for Darren.',
        ][v],
      );
      if (once(api, 'cookie')) {
        api.fx({ energy: 9, sanity: w ? 12 : 9 });
        api.sfx('good');
      } else api.toast('She slaps your hand. One round per night.');
    },
  });
  h.who({
    x: 9.6,
    v: 5.6,
    h: -PI / 2,
    look: {
      like: 10,
      sex: 'f',
      skin: '#9c6642',
      tone: 5,
      hair: 'pony',
      hairC: '#17151a',
      top: 'polo',
      topC: '#cb5a28',
      bottom: 'slim',
      lanyard: true,
      bag: null,
      age: 0.3,
    },
    name: 'Priya, house guardian',
    hours: [18.5, 23],
    lines: [
      'Quiet hours at eleven. Yes, sanding counts.',
      'I do the rounds, I am not spying, I am bored.',
      'Whose slippers are these? Left foot only.',
      "If the alarm rings it is always somebody's toast.",
      'Drink water. That is my whole advice.',
    ],
    talk: async (api) => {
      const v = await api.ask('Priya, house guardian', 'Hello 07-14! How are you, on a scale from "okay" to "studio week"?', [
        ['"Okay"', 0],
        ['"Studio week"', 1],
        ['Report the 2 am sanding', 2],
      ]);
      if (v === 1) {
        const q = await api.ask('Priya, house guardian', 'Right. When did you last eat something that is not from a machine?', [
          ['"Today"', 0],
          ['"Define eat"', 1],
        ]);
        await api.ask(
          'Priya, house guardian',
          q
            ? 'Take this banana. It is an order from the hostel office.'
            : 'Good. Then one early night. The model will still be ugly tomorrow, promise.',
        );
        if (once(api, 'priya')) api.fx({ sanity: 9, energy: q ? 8 : 0 });
      } else {
        await api.ask(
          'Priya, house guardian',
          v
            ? 'The 2 am sanding is coming from your room. I have the log here.'
            : 'Okay with those eyebags? I put you down as "okay, monitored".',
        );
        if (once(api, 'priya')) api.fx({ sanity: 2 });
      }
    },
  });
  h.who({
    x: 2.9,
    v: 6.15,
    h: -PI / 2,
    look: {
      like: 6,
      sex: 'f',
      hair: 'bangs',
      top: 'tee',
      topC: '#e9e5db',
      print: '#d9694a',
      bottom: 'cargo',
      bag: 'pack',
      bagC: '#3b4a5e',
      lanyard: true,
    },
    name: 'Sara, freshmore',
    hours: [8, 13],
    lines: [
      'Is this 57? Every door looks the same.',
      'This suitcase has one good wheel.',
      'They said "the one with the lounge".',
      'I packed three umbrellas and no towel.',
      "The lift asked me which level. I don't know, uncle lift.",
    ],
    talk: async (api) => {
      if (api.flag('hr_sara'))
        return void (await api.ask(
          'Sara, freshmore',
          pick([
            'I found it! Then I forgot my suitcase here.',
            'I am only here for the lift. I like this lift.',
            'My roommate is also archi. We have so much foam.',
          ]),
        ));
      const v = await api.ask('Sara, freshmore', 'Hi, sorry, I think I am lost. My card says 57-03. This is 57... right?', [
        ['"57 is next door"', 0],
        ['"This is 59. Lounge block is 57"', 1],
        ['"Welcome home, roomie"', 2],
      ]);
      await api.ask(
        'Sara, freshmore',
        v === 2
          ? '...There is a guy in there with a guitar. You are joking, right? Please be joking.'
          : 'So I took the wrong lift, dragged this up seven floors, and it is the building beside. Okay. Good start.',
      );
      await api.ask('Sara, freshmore', "Is it true you all don't sleep?", [
        ['"Lies"', 0],
        ['Point at own face', 1],
      ]);
      api.flag('hr_sara', 1);
      api.fx({ sanity: 9 });
      api.sfx('good');
    },
  });
  h.who({
    x: 1.0,
    v: 5.75,
    look: { like: 'cleaner', sex: 'f', hair: 'tudung', tudungC: '#8d98a6' },
    pose: 'walk',
    speed: 0.6,
    path: [
      [1.0, 5.75],
      [11.8, 5.75],
    ],
    name: 'Auntie Rosnah',
    hours: [7, 11.5],
    lines: [
      'Morning! Mind the wet floor.',
      'You all throw away good cardboard. I keep for you.',
      'Room 14, your bin is only paper. Never eat ah?',
      'Shoes inside the line, thank you darling.',
      'Friday crit? I pray for you.',
    ],
  });
  h.who({
    x: 11.5,
    v: 5.5,
    look: {
      like: 9,
      sex: 'm',
      skin: '#7d4e33',
      tone: 6,
      hair: 'curly',
      hairC: '#17151a',
      top: 'tee',
      topC: '#33506e',
      bottom: 'shorts',
      shoe: 'slipper',
      bag: null,
      lanyard: false,
    },
    pose: 'walk',
    path: [
      [11.5, 5.55],
      [3.6, 5.55],
      [3.6, 6.05],
      [11.5, 6.05],
    ],
    name: 'Kumar',
    hours: [17, 24],
    lines: [
      'Did you see a pudding? Small one. With my name.',
      'I am walking up and down because the shower is full.',
      'Gym later? I also say that every day.',
      'Zhi Hao is on a call with his mother. One hour already.',
      'Lift is faster at 3 am. Science.',
    ],
  });
  {
    const [X, Z] = h.w(2.62, 6.35),
      s = h.r;
    const sc = new Build();
    sc.add(slab(0.42, 0.26, 0.06, 0.62), '#3b7a78', 0, 0.08, 0);
    for (let i = 0; i < 4; i++) sc.box('#2d605e', -0.14 + i * 0.09, 0.14, 0.132, 0.02, 0.5, 0.008);
    for (const q of [-1, 1]) {
      sc.bar(STEEL, V(q * 0.12, 0.7, -0.08), V(q * 0.12, 1.02, -0.08), 0.008, 5);
      sc.add(new T.SphereGeometry(0.04, 8, 6), BLACK, q * 0.15, 0.04, 0);
    }
    sc.box(BLACK, 0, 1.02, -0.08, 0.28, 0.025, 0.03);
    sc.box('#e6b04a', 0.05, 0.7, 0.02, 0.3, 0.14, 0.2, 0.3);
    const m = sc.mesh(wall);
    m.position.set(X, h.y + F, Z);
    m.rotation.y = s + 0.4;
    ctx.room(m, X, h.y, Z, 30, 5);
    ctx.updates.push((d, t, P, S) => {
      const k = S.min / 60;
      if (k < 8 || k >= 13) m.visible = false;
    });
  }

  // ================================================================ BLOCK 57, GROUND: LAUNDRY AND LOUNGE
  const l = frame(...PLAN.ROOM.lounge.poly[0], 1, 1, 0, inner),
    LW = 40.9,
    LV = 6.9,
    LC = 3.05;
  l.floor(0, LW, 0, LV, F, LC - 0.03);
  l.box('#dadbd6', 3.9, 0, LV / 2, 7.8, F, LV);
  l.box('#c7a273', 13.3, 0, LV / 2, 11.0, F, LV);
  l.box('#b4b8b8', 29.85, 0, LV / 2, 22.1, F, LV);
  for (let i = 0; i < 34; i++) l.box('#ad895b', 13.3, F, 0.2 + i * 0.2, 11, 0.0015, 0.008);
  for (let i = 1; i < 13; i++) l.box('#b9bbb6', i * 0.6, F, LV / 2, 0.008, 0.0015, LV);
  l.box('#f1efe9', LW / 2, LC, LV / 2, LW, 0.1, LV);
  l.wall('#ebe8df', LW / 2, LV - 0.06, LW, 0.14, 0, LC);
  l.wall(WHITE, 0.06, LV / 2, 0.14, LV, 0, LC);
  l.wall('#ebe8df', 7.86, 1.0, 0.14, 2.0, 0, LC);
  l.wall('#ebe8df', 7.86, 5.7, 0.14, 2.4, 0, LC);
  l.wall('#ebe8df', 7.86, 3.25, 0.14, 2.5, 2.4, LC);
  l.box(RUST, 7.94, F, 5.7, 0.015, LC - F, 2.36);
  l.box(RUST, 24, 0.0 + F, LV - 0.14, 6.4, LC - F, 0.015);
  l.box('#54656b', 13, F, LV - 0.14, 6, LC - F, 0.015);
  const front = (x0, x1) => {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    l.solid(x, 0.06, w, 0.14, 0, LC, true);
    l.box(DARK, x, 0, 0.06, w, 0.14, 0.14);
    l.box(DARK, x, 2.62, 0.06, w, LC - 2.62, 0.14);
    l.box(DARK, x, 2.1, 0.06, w, 0.05, 0.09);
    for (let i = 0, n = Math.round(w / 1.6); i <= n; i++) l.box(DARK, x0 + (w * i) / n, 0.1, 0.06, 0.07, 2.55, 0.12);
    l.glass(x, 0.14, 0.06, w, 2.5, 0.012);
  };
  front(0, 19);
  front(21.6, LW);
  l.box(DARK, 20.3, 2.62, 0.06, 2.6, LC - 2.62, 0.14);
  for (const [v, w] of [
    [0.8, 1.6],
    [5.6, 2.6],
  ]) {
    l.solid(LW, v, 0.14, w, 0, LC, true);
    l.box(DARK, LW, 0, v, 0.14, 0.14, w);
    l.glass(LW, 0.14, v, 0.012, 2.5, w);
    for (const s of [-1, 1]) l.box(DARK, LW, 0.1, v + s * w * 0.49, 0.12, 2.55, 0.07);
  }
  l.box(DARK, LW, 2.62, LV / 2, 0.14, LC - 2.62, LV);
  l.box('#33393d', LW + 0.02, 2.22, 2.95, 0.08, 0.42, 2.2);
  l.box('#33393d', 20.3, 2.22, 0.03, 2.2, 0.42, 0.08);
  l.sheet('n57', LW + 0.07, 2.43, 2.95, 1.9, 0.38, PI / 2);
  l.sheet('n57', 20.3, 2.43, -0.02, 1.9, 0.38);
  l.box('#6b7276', 20.3, F, 0.9, 2.2, 0.012, 1.2);
  l.box('#6b7276', 40, F, 2.95, 1.4, 0.012, 2.2);
  l.sheet('laundry', 7.95, 2.72, 3.25, 1.6, 0.36, PI / 2);
  for (let i = 0; i < 12; i++) {
    const x = 1.9 + i * 3.4;
    l.glow('#fff6e4', x, LC - 0.045, 2.2, 1.5, 0.05, 0.18);
    l.glow('#fff6e4', x, LC - 0.045, 4.9, 1.5, 0.05, 0.18);
  }
  for (const x of [2.6, 6.4, 11, 16, 24, 31.5, 37.5]) l.lamp(x, 2.6, 3.5, 13, 11, '#ffeccd', 0.8);
  // washers and dryers
  const wx = (i) => 0.75 + i * 0.74;
  for (let i = 0; i < 5; i++) {
    const x = wx(i),
      v = 6.42;
    l.box(i === 2 ? '#f6f6f2' : '#eceeec', x, F, v, 0.68, 0.98, 0.68);
    l.box('#cdd3d5', x, 0.84, v - 0.345, 0.66, 0.17, 0.015);
    l.add(new T.TorusGeometry(0.21, 0.035, 8, 26), '#9aa4a8', x, 0.46, v - 0.35);
    if (i !== 2) l.b.add(new T.CircleGeometry(0.19, 20), '#2b3539', x, 0.46, -(v - 0.352));
    l.box('#8c979b', x - 0.2, 0.89, v - 0.355, 0.18, 0.07, 0.01);
    l.gl.box(i === 1 ? '#ff6a4a' : '#7fe0a0', x + 0.12, 0.92, -(v - 0.355), 0.09, 0.03, 0.01);
  }
  l.solid(2.23, 6.42, 3.72, 0.72, 0, 1.05);
  for (let i = 0; i < 3; i++)
    for (const y of [F, 1.0]) {
      const x = 5.1 + i * 0.76,
        v = 6.38;
      l.box('#e4e6e3', x, y, v, 0.72, 0.94, 0.76);
      l.add(new T.TorusGeometry(0.24, 0.03, 8, 26), '#7b868a', x, y + 0.42, v - 0.39);
      if (!(i === 1 && y > 0.5)) l.b.add(new T.CircleGeometry(0.22, 20), '#242c30', x, y + 0.42, -(v - 0.392));
      l.box('#5b666a', x, y + 0.79, v - 0.385, 0.68, 0.11, 0.012);
      l.gl.box(i === 1 ? '#ffc45a' : '#5a7a80', x + 0.2, y + 0.825, -(v - 0.394), 0.12, 0.035, 0.01);
    }
  l.solid(5.86, 6.38, 2.3, 0.8, 0, 2);
  const tub = (x, y, v, r, cols) =>
    l.part(
      (q) => {
        const c = new T.CircleGeometry(r, 20);
        q.add(c, '#39454a', 0, 0, -0.02);
        for (let i = 0; i < 3; i++)
          q.box('#56646a', Math.cos(i * 2.094) * r * 0.8, -0.01 + Math.sin(i * 2.094) * r * 0.8, 0, 0.05, 0.03, 0.02, 0, 0, i * 2.094);
        cols.forEach((k, i) =>
          q.add(
            new T.SphereGeometry(r * 0.42, 9, 7),
            k,
            Math.cos(i * 1.4) * r * 0.42,
            Math.sin(i * 1.4) * r * 0.42 - r * 0.12,
            0.005,
            i,
            0,
            0,
            [1.1, 0.75, 0.16],
          ),
        );
      },
      wall,
      x,
      y,
      v,
    );
  const drum = tub(wx(2), 0.46, 6.062, 0.18, ['#1b1c1e', '#24262a', '#8c8472', '#17181a']),
    dryer = tub(5.86, 1.42, 5.982, 0.21, ['#d9674a', '#e8e3d6', '#4f9c93', '#33506e']);
  const heap = (q, x, y, z, cs, s = 1) =>
    cs.forEach((c, i) =>
      q.add(
        new T.SphereGeometry(0.15 * s, 9, 7),
        c,
        x + Math.sin(i * 2.3) * 0.13 * s,
        y + 0.05 * s + i * 0.035 * s,
        z + Math.cos(i * 2.3) * 0.1 * s,
        i,
        0.2,
        0.2,
        [1.3, 0.5, 0.95],
      ),
    );
  const pile = l.part(
    (q) => heap(q, 0, 0, 0, ['#1b1c1e', '#24262a', '#17181a', '#8c8472', '#1f2023', '#2a2b2d']),
    wall,
    wx(2) + 0.02,
    1.02,
    6.42,
  );
  pile.visible = false;
  heap(l.b, wx(1), 1.02, -6.42, ['#d9674a', '#e6b04a', '#33506e', '#e8e3d6', '#9a8fb5', '#d9674a', '#e8e3d6']);
  l.sheet('wash', wx(1) + 0.02, 1.75, LV - 0.14, 0.52, 0.68);
  l.fur('#e3dfd3', 3.4, 0.82, 3.0, 2.4, 0.05, 0.85);
  for (const [a, b] of [
    [-1.1, -0.35],
    [1.1, -0.35],
    [-1.1, 0.35],
    [1.1, 0.35],
  ])
    l.box(DARK, 3.4 + a, F, 3.0 + b, 0.05, 0.8, 0.05);
  for (let i = 0; i < 5; i++)
    l.box(['#1b1c1e', '#e8e3d6', '#4f9c93', '#1b1c1e', '#d9674a'][i], 2.7, 0.87 + i * 0.035, 3.05, 0.34, 0.032, 0.3, i * 0.05);
  heap(l.b, 4.1, 0.87, -2.95, ['#e8e3d6', '#33506e', '#d9c9a8']);
  for (const [x, v, c] of [
    [1.0, 1.0, '#4f7f86'],
    [1.6, 0.85, '#d9d4c4'],
    [6.9, 1.2, '#c9582a'],
  ]) {
    l.add(new T.CylinderGeometry(0.24, 0.19, 0.34, 16, 1, false), c, x, F + 0.17, v);
    heap(l.b, x, 0.34, -v, ['#33506e', '#e8e3d6', '#8a5a3c'], 0.9);
    l.solid(x, v, 0.4, 0.4, 0, 0.5);
  }
  l.fur(WOOD, 4.6, 0.4, 0.75, 2.4, 0.05, 0.4);
  l.box(DARK, 3.6, F, 0.75, 0.05, 0.36, 0.36);
  l.box(DARK, 5.6, F, 0.75, 0.05, 0.36, 0.36);
  l.cyl('#3c6fb0', 6.9, 0.99 - 0.95 + F, 5.4, 0.1, 0.26);
  l.box('#4f8a8c', 3.9, F, LV - 0.135, 7.7, 1.35, 0.012);
  l.box('#4f8a8c', 0.14, F, LV / 2, 0.012, 1.35, LV);
  for (let i = 1; i < 6; i++) {
    l.box('#7fb0af', 3.9, F + i * 0.225, LV - 0.143, 7.7, 0.008, 0.004);
    l.box('#7fb0af', 0.148, F + i * 0.225, LV / 2, 0.004, 0.008, LV);
  }
  l.box('#8c979b', LW / 2, F, LV - 0.14, LW - 0.2, 0.1, 0.02);
  // laundry: soap on a shelf, hangers on a rail, a drying rack somebody forgot
  l.box(WOOD, 3.0, 1.62, 6.62, 2.2, 0.03, 0.24);
  for (const x of [2.1, 3.9]) l.box(DARK, x, 1.5, 6.66, 0.03, 0.12, 0.16);
  [
    ['#3c6fb0', 0.26, 0.12],
    ['#e8b72c', 0.2, 0.1],
    ['#f2efe6', 0.24, 0.16],
    ['#d9674a', 0.22, 0.11],
    ['#5da356', 0.26, 0.12],
    ['#f2efe6', 0.18, 0.09],
    ['#8b5fb0', 0.2, 0.1],
  ].forEach(([c, H2, w], i) => {
    const x = 2.1 + i * 0.29;
    if (i % 3 === 2) l.box(c, x, 1.65, 6.6, w, H2, 0.09, 0.1 * i);
    else {
      l.cyl(c, x, 1.65, 6.6, w / 2, H2 - 0.06, w / 2, 9);
      l.cyl('#fff', x, 1.59 + H2, 6.6, 0.025, 0.05, 0.02, 7);
    }
  });
  l.sheet('quiet', 5.0 - 3.95, 1.75, LV - 0.14, 0.34, 0.46);
  {
    const x0 = 0.5,
      x1 = 0.95;
    for (const v of [2.0, 3.5]) {
      l.bar(STEEL, [x0, F, v], [x1 + 0.1, 1.2, v], 0.012, 5);
      l.bar(STEEL, [x1 + 0.1, F, v], [x0, 1.2, v], 0.012, 5);
    }
    for (let i = 0; i < 4; i++) l.bar(STEEL, [x0 + i * 0.18, 1.2, 2.0], [x0 + i * 0.18, 1.2, 3.5], 0.007, 4);
    [
      ['#1d1f22', 0],
      ['#e8e3d6', 1],
      ['#4f9c93', 3],
      ['#1d1f22', 2],
      ['#d9674a', 0],
    ].forEach(([c, r], i) => l.box(c, x0 + r * 0.18, 0.66 + (i % 2) * 0.06, 2.2 + i * 0.27, 0.018, 0.54, 0.34, 0.03));
    l.solid(0.78, 2.75, 0.7, 1.6, 0, 1.2);
  }
  // TV corner
  const tvx = 13;
  l.box(BLACK, tvx, 1.12, LV - 0.2, 2.1, 1.2, 0.07);
  const tvQ = newQ();
  putQ(tvQ, 'tv0', tvx, 1.72, -(LV - 0.24), 2.02, 1.12, 0, 0);
  const tv = new T.Mesh(sheetGeo(tvQ), litM);
  l.g.add(tv);
  let ch = 0;
  const setTv = (k) => {
    const [a, b, c, d] = uv('tv' + k),
      q = newQ();
    putQ(q, 'tv' + k, 0, 0, 0, 1, 1, 0, 0);
    (void a, b, c, d);
    tv.geometry.setAttribute('uv', new T.Float32BufferAttribute(q.uv, 2));
  };
  l.fur(WOOD, tvx, F, 6.5, 2.8, 0.42, 0.42);
  for (let i = 0; i < 3; i++) l.box(PALE, tvx - 0.92 + i * 0.92, 0.1, 6.28, 0.86, 0.3, 0.02);
  l.box(BLACK, tvx + 0.8, 0.46, 6.45, 0.34, 0.07, 0.24);
  const sofa = (x, v, w, ry, c, c2) => {
    const s = Math.sin(ry),
      k = Math.cos(ry),
      at = (a, d) => [x + k * a - s * d, v - s * -a * 1 - k * d];
    const B = (col, a, d, y, W2, H2, D2) => {
      const X = x + k * a + s * d,
        Z = -v - s * a + k * d;
      l.b.add(slab(W2, D2, 0.07, H2), col, X, y, Z, ry);
    };
    void at;
    B(c, 0, 0, 0.12, w, 0.22, 0.86);
    B(c, 0, -0.33, 0.12, w, 0.68, 0.22);
    for (const q of [-1, 1]) B(c, q * (w / 2 - 0.1), 0, 0.12, 0.2, 0.46, 0.86);
    const n = Math.round((w - 0.4) / 0.62);
    for (let i = 0; i < n; i++) {
      const W3 = (w - 0.42) / n,
        a = -(w - 0.42) / 2 + W3 * (i + 0.5);
      B(c2, a, 0.08, 0.34, W3 - 0.02, 0.13, 0.62);
      B(c2, a, -0.2, 0.47, W3 - 0.04, 0.34, 0.14);
    }
    l.solid(x, v, w, 0.86, 0, 0.8, false, ry);
  };
  l.add(slab(4.6, 2.9, 0.1, 0.012), '#8d6f5e', 13, F, 3.9);
  l.add(slab(4.3, 2.6, 0.1, 0.006), '#a98a74', 13, F + 0.012, 3.9);
  sofa(13, 2.55, 2.9, PI, '#3e6f76', '#4a828a');
  sofa(10.4, 4.1, 1.9, PI / 2, '#bf5a2c', '#d06d3c');
  sofa(15.7, 4.1, 0.95, -PI / 2, '#5c6468', '#6d767a');
  l.fur(WOOD, 13, 0.34, 4.1, 1.3, 0.05, 0.65);
  for (const a of [-0.55, 0.55]) l.box(DARK, 13 + a, F, 4.1, 0.05, 0.31, 0.5);
  l.box('#e07a3a', 12.7, 0.39, 4.0, 0.2, 0.05, 0.14, 0.5);
  l.box('#22272a', 13.35, 0.39, 4.2, 0.05, 0.02, 0.17, 0.4);
  l.cyl('#e7e2d4', 13.1, 0.39, 4.25, 0.04, 0.14, 0.05);
  for (const [x, y, v, c] of [
    [12.1, 0.5, 2.55, '#e6b04a'],
    [10.35, 0.5, 4.5, '#33506e'],
    [14, 0.5, 2.5, '#d9d4c4'],
  ])
    l.add(new T.SphereGeometry(0.2, 10, 8), c, x, y + 0.14, v, 0.4, 0.5, 0, [1, 1, 0.42]);
  for (const [x, c] of [
    [11.2, '#d98a2b'],
    [14.9, '#6b8f3c'],
  ]) {
    l.add(new T.SphereGeometry(0.4, 14, 10), c, x, 0.26, 1.1, x, 0, 0, [1.05, 0.62, 1]);
    l.solid(x, 1.1, 0.66, 0.66, 0, 0.5);
  }
  l.fur(WOOD, 8.12, F, 5.75, 0.32, 1.5, 1.7);
  for (let i = 0; i < 4; i++) {
    l.box('#5c4327', 8.285, 0.1 + i * 0.36, 5.75, 0.006, 0.32, 1.6);
    for (let k = 0; k < 7; k++)
      if ((k * 3 + i) % 5)
        l.box(
          ['#b8332a', '#2f6b4f', '#e6b04a', '#33506e', '#e8e3d6', '#6b4a8c'][(k + i * 2) % 6],
          8.24,
          0.105 + i * 0.36,
          5.08 + k * 0.22,
          0.12,
          0.13 + ((k * 7 + i) % 4) * 0.05,
          0.17,
        );
  }
  l.sheet('games', 8.295, 0.94, 5.4, 0.5, 0.25, PI / 2);
  l.box('#c9b48c', 8.12, 1.54, 5.3, 0.24, 0.08, 0.34);
  l.fur('#dfe0dc', 17.6, F, 6.5, 2.0, 0.86, 0.6);
  l.box('#5b6266', 17.6, 0.9, 6.49, 2.04, 0.04, 0.64);
  for (const x of [17.0, 17.6]) {
    l.box('#e9e9e4', x, 0.94, 6.52, 0.5, 0.29, 0.36);
    l.box(BLACK, x - 0.05, 0.97, 6.335, 0.33, 0.23, 0.008);
    l.gl.box('#7fe0a0', x + 0.18, 1.16, -6.335, 0.07, 0.03, 0.008);
  }
  l.sheet('fish', 17.3, 1.6, LV - 0.14, 0.5, 0.21);
  l.cyl('#d8e6ea', 18.3, 0.94, 6.55, 0.13, 0.36);
  l.box('#e9e9e4', 18.3, 0.94, 6.6, 0.3, 0.1, 0.3);
  for (let i = 0; i < 3; i++) l.cyl('#e7d9b0', 17.95, 0.94 + i * 0.075, 6.4, 0.045, 0.1, 0.055, 12);
  // pool table
  const px = 24.2,
    pv = 3.5,
    ph = 0.8;
  l.solid(px, pv, 2.66, 1.5, 0, 0.9);
  l.box('#5a3a24', px, 0.56, pv, 2.6, 0.2, 1.44);
  l.box('#1f7352', px, 0.755, pv, 2.34, 0.025, 1.18);
  for (const s of [-1, 1]) {
    l.box('#6b452b', px, 0.76, pv + s * 0.67, 2.6, 0.085, 0.12);
    l.box('#6b452b', px + s * 1.25, 0.76, pv, 0.12, 0.085, 1.44);
    l.box('#185f43', px, 0.77, pv + s * 0.6, 2.2, 0.055, 0.04);
    l.box('#185f43', px + s * 1.18, 0.77, pv, 0.04, 0.055, 1.04);
    for (const q of [-1, 1]) l.box('#4a2f1d', px + s * 1.05, F, pv + q * 0.5, 0.16, 0.55, 0.16);
    for (const q of [-1, 0, 1]) l.cyl('#0d0e0f', px + q * 1.16, 0.8, pv + s * 0.58, 0.062, 0.05, 0.062, 14);
  }
  l.box(DARK, px, 2.02, pv, 1.7, 0.1, 0.36);
  l.glow('#fff1cf', px, 2.0, pv, 1.6, 0.025, 0.28);
  for (const s of [-0.7, 0.7]) l.bar(BLACK, [px + s, 2.1, pv], [px + s, LC, pv], 0.008, 4);
  l.lamp(px, 1.95, pv, 7, 5, '#ffe7b0', 1);
  l.box('#5a3a24', px, 0.9, LV - 0.16, 1.2, 0.07, 0.06);
  l.box('#5a3a24', px, 1.75, LV - 0.16, 1.2, 0.07, 0.06);
  for (let i = 0; i < 5; i++)
    l.bar(i === 3 ? '#e6cf9f' : '#c99b5a', [px - 0.45 + i * 0.22, 0.75, LV - 0.2], [px - 0.45 + i * 0.22, 2.15, LV - 0.17], 0.011, 5);
  const BR = 0.032,
    balls = new T.InstancedMesh(new T.SphereGeometry(BR, 12, 9), new T.MeshStandardMaterial({ roughness: 0.18 }), 16),
    BC = ['#f7f4ea', '#e8b72c', '#2a4fa0', '#c8362b', '#5c3a86', '#e07a2c', '#1f7a4a', '#7a2a2a', '#141414'],
    B = Array.from({ length: 16 }, () => ({ x: 0, z: 0, vx: 0, vz: 0, on: true }));
  balls.frustumCulled = false;
  l.g.add(balls);
  for (let i = 0; i < 16; i++) balls.setColorAt(i, new T.Color(BC[i > 8 ? i - 8 : i]));
  let rolling = false;
  const mt = new T.Matrix4();
  const lay = () => {
      B.forEach((b, i) => {
        mt.makeTranslation(px + b.x, b.on ? ph + BR - 0.018 : -5, -pv + b.z);
        balls.setMatrixAt(i, mt);
      });
      balls.instanceMatrix.needsUpdate = true;
    },
    rack = () => {
      B[0] = { x: -0.65, z: 0.02, vx: 0, vz: 0, on: true };
      let i = 1;
      for (let r = 0; r < 5; r++)
        for (let k = 0; k <= r; k++) B[i++] = { x: 0.45 + r * BR * 1.76, z: (k - r / 2) * BR * 2.03, vx: 0, vz: 0, on: true };
      lay();
    };
  rack();
  const roll = (dt) => {
    const n = 4,
      d = dt / n;
    let go = false;
    for (let s = 0; s < n; s++) {
      for (const b of B) {
        if (!b.on) continue;
        const v = Math.hypot(b.vx, b.vz);
        if (v < 0.015) {
          b.vx = b.vz = 0;
          continue;
        }
        go = true;
        const f = Math.max(0, 1 - (0.42 * d) / v - 0.25 * d);
        b.vx *= f;
        b.vz *= f;
        b.x += b.vx * d;
        b.z += b.vz * d;
        for (const q of [-1, 0, 1])
          for (const e of [-1, 1])
            if (Math.hypot(b.x - q * 1.14, b.z - e * 0.56) < 0.07) {
              b.on = false;
              b.vx = b.vz = 0;
            }
        if (Math.abs(b.x) > 1.12) {
          b.x = Math.sign(b.x) * 1.12;
          b.vx *= -0.75;
        }
        if (Math.abs(b.z) > 0.54) {
          b.z = Math.sign(b.z) * 0.54;
          b.vz *= -0.75;
        }
      }
      for (let i = 0; i < 16; i++)
        for (let j = i + 1; j < 16; j++) {
          const a = B[i],
            c = B[j];
          if (!a.on || !c.on) continue;
          const dx = c.x - a.x,
            dz = c.z - a.z,
            q = Math.hypot(dx, dz);
          if (q >= BR * 2 || q < 1e-5) continue;
          const nx = dx / q,
            nz = dz / q,
            k = ((a.vx - c.vx) * nx + (a.vz - c.vz) * nz) * 0.97,
            o = (BR * 2 - q) / 2;
          a.x -= nx * o;
          a.z -= nz * o;
          c.x += nx * o;
          c.z += nz * o;
          if (k > 0) {
            a.vx -= k * nx;
            a.vz -= k * nz;
            c.vx += k * nx;
            c.vz += k * nz;
          }
        }
    }
    rolling = go;
    lay();
  };
  // table tennis, vending machines, a tall table
  const tx = 31.6,
    tvv = 3.45;
  l.solid(tx, tvv, 2.74, 1.52, 0, 0.8);
  l.box('#24557a', tx, 0.74, tvv, 2.74, 0.03, 1.525);
  for (const s of [-1, 1]) {
    l.box('#eef', tx, 0.771, tvv + s * 0.75, 2.74, 0.002, 0.02);
    l.box('#eef', tx + s * 1.36, 0.771, tvv, 0.02, 0.002, 1.52);
    l.box(DARK, tx + s * 0.9, F, tvv, 0.06, 0.7, 1.2);
  }
  l.box('#eef', tx, 0.771, tvv, 2.74, 0.002, 0.01);
  l.glass(tx, 0.77, tvv, 0.01, 0.15, 1.8);
  l.box('#eef', tx, 0.915, tvv, 0.015, 0.015, 1.8);
  const pip = l.part((q) => q.add(new T.SphereGeometry(0.024, 8, 6), '#fff'), glowM, tx, 1, tvv);
  l.fur('#24485e', 36.0, F, 6.42, 1.0, 1.85, 0.74);
  l.lit('vendA', 36.0, 0.98, 6.04, 0.98, 1.78);
  l.fur('#7d3520', 37.1, F, 6.42, 1.0, 1.85, 0.74);
  l.lit('vendB', 37.1, 0.98, 6.04, 0.98, 1.78);
  l.fur('#4d5a55', 38.2, F, 6.45, 0.6, 0.95, 0.5);
  l.box(BLACK, 38.2, 0.8, 6.2, 0.36, 0.1, 0.02);
  const can = l.part(
    (q) => {
      const c = new T.CylinderGeometry(0.033, 0.033, 0.12, 12);
      c.rotateZ(PI / 2);
      q.add(c, '#59a14f');
      q.box('#eee', 0, -0.034, 0, 0.05, 0.068, 0.0675);
    },
    wall,
    35.75,
    0.21,
    6.0,
  );
  can.visible = false;
  l.sheet('notice', 34, 1.65, LV - 0.155, 1.7, 1.08);
  for (const [x, v] of [
    [36.6, 1.2],
    [38.6, 1.2],
  ]) {
    l.cyl(DARK, x, F, v, 0.26, 0.03, 0.26, 18);
    l.cyl(DARK, x, F, v, 0.035, 1.0);
    l.cyl('#e9e6dc', x, 1.03, v, 0.38, 0.035, 0.38, 24);
    l.solid(x, v, 0.5, 0.5, 0, 1.05);
  }
  plant(l, 19.0 - 0.4, F, 0.6, 5, '#b5673f');
  plant(l, 22.2, F, 0.6, 5, '#6b7276');
  plant(l, 40.3, F, 5.6, 5, '#b5673f');
  l.solid(18.6, 0.6, 0.6, 0.6, 0, 1.4);
  l.solid(22.2, 0.6, 0.6, 0.6, 0, 1.4);
  l.solid(40.3, 5.6, 0.6, 0.6, 0, 1.4);
  l.fur(WOOD, 28, 0.4, 6.4, 2.4, 0.05, 0.42);
  l.box(DARK, 27, F, 6.4, 0.05, 0.36, 0.38);
  l.box(DARK, 29, F, 6.4, 0.05, 0.36, 0.38);
  l.box('#e4e1d8', LW / 2, 2.52, 6.68, LW - 0.2, LC - 2.52, 0.34); // boxed-in services
  for (const [c, y, H, a, b] of [
    ['#4f8a8c', 1.0, 0.34, 27.4, 40.8],
    [RUST, 1.34, 0.22, 29.5, 40.8],
    ['#e2b04e', 1.56, 0.12, 31.6, 40.8],
  ])
    l.box(c, (a + b) / 2, y, LV - 0.136, b - a, H, 0.012);
  l.box(WOOD, 34, 1.65 - 0.6, LV - 0.15, 1.8, 0.05, 0.04);
  l.box(WOOD, 34, 2.17, LV - 0.15, 1.8, 0.05, 0.04);
  l.done(48, 6, LW / 2, 3);

  // ---- lounge: things to do
  let washing = false;
  const machine = l.spot(
    'laundry',
    wx(2),
    5.4,
    'Washer 3',
    async (api) => {
      const w = api.flag('hr_wash'),
        now = stamp(api.S);
      if (!w) {
        const v = await api.ask('Washer 3', 'Free! Free at this hour! $1 a load, about 45 minutes.', [
          ['Wash everything black', 1],
          ['Walk past', 0],
        ]);
        if (!v || !pay(api, 1)) return;
        api.flag('hr_wash', { at: now });
        api.sfx('snap');
        api.pass(4, false);
        api.toast('It starts to turn. Come back in 45 minutes. Set an alarm. You will not.', 4.5);
        return;
      }
      const late = now - w.at - 45;
      if (late < 0) {
        api.toast(`${Math.ceil(-late)} minutes left. You watch it turn. Good programme.`);
        api.fx({ sanity: 1 });
        return;
      }
      api.flag('hr_wash', 0);
      api.sfx(late < 150 ? 'good' : 'ok');
      api.pass(6, false);
      if (late < 150) {
        api.fx({ sanity: 9 });
        api.toast('Warm, clean, eleven black things. You are an adult.');
      } else {
        const n = await api.ask(
          'On top of washer 3',
          'Your clothes, in a heap. Somebody waited, lost patience, and moved them. One sock is missing.',
          [
            ['Fair enough', 0],
            ['Investigate', 1],
          ],
        );
        api.fx({ sanity: n ? -1 : 3 });
        api.toast(
          n ? 'Marcus is standing right there. Very relaxed. Too relaxed.' : 'You take them. They smell clean, with a hint of judgement.',
          4.5,
        );
        api.flag('hr_sock', 1);
      }
    },
    { r: 1.4 },
  );
  l.spot(
    'note',
    wx(1) - 0.25,
    5.35,
    'Read the note over washer 2',
    async (api) => {
      const v = await api.ask('Note over washer 2', 'These clothes have been here since 9 am. The note has replies now.', [
        ['Add "+1"', 0],
        ['Fold them, be kind', 1],
        ['Not my problem', 2],
      ]);
      if (v === 1) {
        api.pass(8, false);
        if (once(api, 'fold')) api.fx({ sanity: 7 });
        api.sfx('good');
        api.toast("You fold a stranger's shorts. Hostel karma, up.");
      } else {
        api.sfx('note');
        api.toast(v ? 'You walk away. The pile watches.' : '+1. The people have spoken.');
      }
    },
    { r: 0.9 },
  );
  l.spot(
    'pool',
    px - 1.75,
    pv - 0.3,
    'Play a frame of pool',
    async (api) => {
      rack();
      api.sfx('tick');
      const a = await timing(api, 'Ash', 'You break. Pull back, count to three, then hit. Not two. Not four.', 'Hit', 3, 1.6);
      B[0].vx = 2.2 + a.k * 2.6;
      B[0].vz = (1 - a.k) * (a.off > 0 ? 0.5 : -0.5) - 0.05;
      rolling = true;
      api.sfx('drop');
      await sleep(120);
      api.sfx('snap');
      await sleep(3600);
      const n = B.filter((b) => !b.on).length;
      const c = await timing(
        api,
        'Ash',
        `${n ? `${n} down on the break, wah.` : 'Nothing down. Never mind.'} Skip ahead: only the black is left. Middle pocket. Count to two, soft hands.`,
        'Shoot',
        2,
        1.1,
      );
      const won = c.k > 0.55;
      B.forEach((b, i) => {
        if (i) b.on = i === 8;
        b.vx = b.vz = 0;
      });
      Object.assign(B[8], { x: 0.05, z: -0.28, on: true });
      Object.assign(B[0], { x: 0.1 - 0.05 * 0.28 * 4, z: 0.22, on: true, vz: -1.5, vx: won ? 0.02 : 0.32 });
      if (won) Object.assign(B[0], { x: 0.075, vx: 0 });
      rolling = true;
      lay();
      api.sfx('drop');
      await sleep(1900);
      if (won) {
        B[8].on = false;
        lay();
      }
      api.pass(15, false);
      api.fx({ sanity: won ? 10 : 5, energy: -2 });
      api.sfx(won ? 'perfect' : 'bad');
      await api.ask(
        'Ash',
        won
          ? 'Clean. Okay, you archi people understand angles. Rematch when I am not tired.'
          : 'Aiyo. So close. The table is slanted, everybody says so.',
      );
    },
    { r: 1.7 },
  );
  l.spot(
    'tt',
    tx,
    tvv - 1.35,
    'Join the table tennis',
    async (api) => {
      const a = await timing(api, 'Yi Ling', 'Winner stays! Ball coming, high one. One... two... now?', 'Smash', 2, 1.0);
      api.pass(12);
      api.sfx(a.k > 0.55 ? 'perfect' : 'drop');
      api.fx({ sanity: a.k > 0.55 ? 9 : 5 });
      api.toast(
        a.k > 0.55
          ? 'Smash. It goes under the vending machine. Point is a point.'
          : 'You hit it with the finger side. They count it as 21 to 3.',
        4.5,
      );
    },
    { r: 1.2, when: (k) => (k >= 15 && k < 24 ? true : 'Nobody to play with now. After 3 pm.') },
  );
  l.spot(
    'vending',
    36.0,
    5.4,
    'Buy a drink, $1.50',
    async (api) => {
      const v = await api.ask('Cold drinks', 'The display says EXACT CHANGE. It always says that.', [
        ['Barley', 'Barley'],
        ['Green tea', 'Green tea'],
        ['Kopi in a can', 'Kopi can'],
        ['Nothing', 0],
      ]);
      if (!v || !pay(api, 1.5)) return;
      api.sfx('tick');
      await sleep(450);
      const drop = () => {
        can.visible = true;
        api.sfx('drop');
        setTimeout(() => (can.visible = false), 9000);
      };
      if (Math.random() < 0.6) {
        drop();
        api.fx({ energy: v === 'Kopi can' ? 10 : 6, sanity: 3 });
        api.toast(`${v}, ice cold. The good kind of thud.`);
        return;
      }
      api.sfx('bad');
      const k = await api.ask('Cold drinks', `It keeps the coin. The ${v.toLowerCase()} hangs there by one corner, looking at you.`, [
        ['Shake it gently', 0],
        ['Shoulder, bottom left', 1],
        ['Write a letter to the hostel office', 2],
      ]);
      if (k === 1) {
        api.sfx('drop');
        await sleep(300);
        if (Math.random() < 0.75) {
          drop();
          api.fx({ energy: 12, sanity: 8 });
          api.toast('Two cans! Physics is on your side tonight.');
        } else {
          api.fx({ sanity: -2 });
          api.toast('Nothing. Your shoulder will remember this.');
        }
      } else if (k === 0) {
        if (Math.random() < 0.4) {
          drop();
          api.fx({ energy: 6, sanity: 5 });
          api.toast('Polite people do win sometimes.');
        } else api.toast('It hums. It has your money and it hums.');
      } else {
        api.fx({ sanity: 2 });
        api.pass(5, false);
        api.toast('Letter number 48 this term, says the box.');
      }
    },
    { r: 1.3 },
  );
  l.spot(
    'snack',
    37.1,
    5.4,
    'Snack machine, $2',
    async (api) => {
      if (!pay(api, 2)) return;
      api.sfx('drop');
      api.fx({ energy: 7, sanity: 3 });
      api.toast(
        pick([
          'Prawn crackers. Mostly air, very light structure.',
          'Seaweed. You eat it in one minute, standing.',
          'You pressed B4. It gave D2. You accept D2.',
        ]),
      );
    },
    { r: 1.0 },
  );
  l.spot(
    'tv',
    12.6,
    5.35,
    'Change the channel',
    async (api) => {
      ch = (ch + 1) % 3;
      setTv(ch);
      api.sfx('tick');
      api.toast(
        [
          'Football. Nil nil. It has been nil nil for eighty minutes.',
          'The drama. She is his sister. He is also his sister.',
          'Weather: 33 degrees, rain in the afternoon. They could just play the same tape.',
        ][ch],
        4,
      );
      if (ch === 1) api.fx({ sanity: 2 });
    },
    { r: 1.2 },
  );
  l.spot(
    'games',
    9.2,
    5.75,
    'Pick a board game',
    async (api) => {
      const v = await api.ask('Board games', 'Nobody has ever finished the big one.', [
        ['Property Tycoon', 0],
        ['Block tower', 1],
        ['Word tiles', 2],
      ]);
      if (v === 1) {
        const a = await timing(api, 'Block tower', 'Loose block, middle of row six. Breathe. Two seconds, then pull.', 'Pull', 2, 1.2);
        api.sfx(a.k > 0.5 ? 'perfect' : 'drop');
        api.fx({ sanity: a.k > 0.5 ? 7 : 3 });
        api.pass(15, false);
        api.toast(
          a.k > 0.5 ? 'It holds. Four semesters of structures, for this.' : 'Down it goes. Somebody shouts "TIMBER" from the sofa.',
        );
      } else {
        api.pass(v ? 25 : 60, false);
        api.fx({ sanity: v ? 6 : 8 });
        api.sfx('ok');
        api.toast(v ? 'You play "GLUEGUN". They allow it out of pity.' : 'One hour. You own Changi. Two people no longer speak.');
      }
    },
    { r: 1.2 },
  );
  l.spot(
    'noodle',
    17.2,
    5.7,
    'Cup noodles, $1.80',
    async (api) => {
      if (!pay(api, 1.8)) return;
      api.sfx('tick');
      const a = await timing(api, 'Microwave', 'Three minutes on the lid. You feel lucky: open it after three seconds.', 'Open', 3, 1.6);
      api.pass(6, false);
      api.fx(a.k > 0.5 ? { energy: 15, sanity: 5 } : { energy: 10, sanity: 1 });
      api.sfx(a.k > 0.5 ? 'good' : 'ok');
      api.toast(a.k > 0.5 ? 'Perfect bite. Dinner of champions and second years.' : 'Crunchy in the middle. You eat it. Obviously.');
    },
    { r: 1.2 },
  );
  l.spot(
    'sofa',
    13,
    3.35,
    'Sink into the sofa',
    async (api) => {
      const v = await api.ask('Sofa', 'Everybody who sits here says "ten minutes".', [
        ['Ten minutes', 1],
        ['Stay strong', 0],
      ]);
      if (!v) return;
      await api.fade(() => {
        api.pass(25, false);
        api.fx({ energy: 7, sanity: 6 });
      });
      api.toast('Twenty five. The sofa takes its share.');
    },
    { r: 1.0 },
  );
  // ---- lounge: people
  l.who({
    x: 5.0,
    v: 5.05,
    h: PI / 2,
    look: {
      like: 3,
      sex: 'm',
      hair: 'curtain',
      top: 'tee',
      topC: '#3d6b62',
      bottom: 'bermuda',
      shoe: 'slipper',
      bag: null,
      lanyard: false,
    },
    name: 'Marcus',
    hours: [13, 24],
    lines: [
      'I am just waiting for my dryer. For three hours.',
      "I never touch anybody's clothes. Who said that?",
      'Socks go missing. It is thermodynamics.',
      "Washer 2, not mine. Don't look at me.",
      'Nice black shirts. I mean, I assume.',
    ],
    talk: async (api) => {
      const v = await api.ask('Marcus', 'What. I am a normal guy, doing normal laundry.', [
        ['"Seen a grey sock?"', 0],
        ['"That is my hoodie"', 1],
        ['Make small talk', 2],
      ]);
      if (v === 0) {
        const q = await api.ask(
          'Marcus',
          api.flag('hr_sock')
            ? 'Okay. Okay! I moved your things. One sock fell behind the dryer and I panicked. Here.'
            : 'Grey? No. Why, who is asking? Did Priya send you?',
          [
            ['Forgive him', 0],
            ['Stare', 1],
          ],
        );
        if (api.flag('hr_sock')) {
          api.flag('hr_sock', 0);
          api.fx({ sanity: 11 });
          api.sfx('good');
          api.toast('One grey sock, returned. Case closed.');
        } else await api.ask('Marcus', q ? 'Stop looking at me like a tutor.' : 'I did nothing! But thanks.');
      } else if (v === 1) {
        await api.ask('Marcus', 'This? It is... two sizes too small for me and says "ASD Studio" on it. Huh.');
        if (once(api, 'hoodie')) {
          api.fx({ sanity: 6 });
          api.toast('Hoodie recovered. Still warm.');
        }
      } else {
        await api.ask('Marcus', 'Dryer 2 is the best one. It eats the coin but it dries like the desert. You did not hear it from me.');
        api.fx({ sanity: 3 });
      }
    },
  });
  l.who({
    x: px + 1.75,
    v: pv + 0.2,
    h: -PI / 2,
    look: { like: 8, sex: 'm', hair: 'swept', top: 'shirt', topC: '#c4644a', bag: null, lanyard: false },
    name: 'Ash',
    hours: [11, 27],
    lines: [
      'Table is slanted to the window side. Local knowledge.',
      'Loser buys barley.',
      'I am in engineering, I calculate, then I miss.',
      'One frame. One frame is never one frame.',
      'You hold the cue like a scale ruler.',
    ],
  });
  l.who({
    x: tx - 1.85,
    v: tvv,
    h: PI / 2,
    look: { like: 5, sex: 'f', hair: 'pony', top: 'tee', topC: '#7fa6b8', bottom: 'shorts', shoe: 'sneaker', bag: null, lanyard: false },
    pose: 'talk',
    name: 'Yi Ling',
    hours: [15, 24],
    lines: [
      'Eleven nine! It was in!',
      "Don't smash, the ball goes under the machine.",
      'We book this table by standing here.',
      'I have a quiz tomorrow. Serve.',
    ],
  });
  l.who({
    x: tx + 1.85,
    v: tvv,
    h: -PI / 2,
    look: {
      like: 11,
      sex: 'm',
      skin: '#bd8259',
      tone: 4,
      hair: 'crop',
      top: 'tee',
      topC: '#d8c08a',
      bottom: 'shorts',
      shoe: 'sneaker',
      bag: null,
      lanyard: false,
    },
    pose: 'talk',
    name: 'Hafiz',
    hours: [15, 24],
    lines: [
      'That was a let. LET!',
      'She plays for the school. I play for the exercise.',
      'Two dollar ball, five dollar bat, no regrets.',
      'After this supper? Prata?',
    ],
  });
  l.who({
    x: 13.6,
    v: 2.65,
    h: PI,
    look: { like: 12, sex: 'f', hair: 'bob', top: 'hoodie', topC: '#5b3a46', bottom: 'shorts', bag: null, sit: true },
    pose: 'sit',
    seat: 0.48,
    name: 'Jo, on the sofa',
    hours: [10, 28],
    lines: [
      'I came down to study. Two days ago.',
      'Shh. She is about to find out he is the brother.',
      'The aircon here is free. That is why.',
      "If my group mates ask, you didn't see me.",
      'Can pass the remote? No? Okay. We stay here then.',
    ],
  });
  l.who({
    x: 10.55,
    v: 4.5,
    h: PI / 2,
    look: { like: 14, sex: 'f', hair: 'long', bag: null },
    pose: 'sit',
    seat: 0.48,
    name: 'Wen',
    hours: [14, 25],
    lines: [
      'Four people for block tower? I am three of them.',
      'Is that glue on your elbow?',
      'Tonight movie. Bring pillow. Not mine.',
      'Somebody microwaved fish. We will find them.',
    ],
  });
  l.who({
    x: 35,
    v: 2.95,
    look: 'guard',
    pose: 'walk',
    speed: 0.8,
    path: [
      [39.4, 3],
      [34.6, 2.0],
      [29, 1.7],
      [21, 1.6],
      [16.8, 1.7],
      [21, 1.6],
      [29, 1.6],
      [34.6, 2.2],
    ],
    name: 'Mr Rahim, night guard',
    hours: [20, 30],
    lines: [
      'Late already. Eat something, then sleep.',
      'I walk eleven kilometres a night. My watch says.',
      'You are the one with the big box last week. It passed the door?',
      'Two cats behind block 55. I know their timetable.',
      'Before exams it is noisy. During exams, silent. Scary.',
      "Lights on in studio also. I greet them, they don't hear.",
    ],
  });
  l.who({
    x: 39.3,
    v: 4.1,
    h: PI / 2,
    look: { like: 13, sex: 'm', skin: '#7d4e33', tone: 6, hair: 'short', hairC: '#17151a', bag: null },
    pose: 'phone',
    name: 'Bala',
    hours: [18, 23],
    lines: [
      'Food coming. Rider says 4 minutes. Rider said that 20 minutes ago.',
      'He is at the wrong block. They are always at the wrong block.',
      'No, uncle, FIFTY-seven. The one with the lounge.',
      'I ordered for five people. I am the five people.',
    ],
  });

  // ================================================================ BLOCK 59, ROOF
  const t = frame(...O, ...D, PLAN.ROOM.rooftop.y),
    poly = PLAN.ROOM.rooftop.poly,
    loc = ([X, Z]) => {
      const a = X - O[0],
        c = Z - O[1],
        ux = D[0] / 40.73,
        uz = D[1] / 40.73;
      return [a * ux + c * uz, a * uz - c * ux];
    };
  const ring = [
      [94.9, -128.5],
      [87.8, -122.6],
      [116.5, -93.7],
      [125.5, -100.3],
      [121.4, -106.2],
      [101.8, -122.6],
    ].map(loc),
    RF = 0.08;
  ctx.floor(poly, t.y + RF);
  {
    const s = new T.Shape(ring.map(([x, v]) => new T.Vector2(x, v))),
      g = new T.ShapeGeometry(s);
    g.rotateX(-PI / 2);
    t.b.add(g, '#c4c3bb', 0, RF - 0.01, 0);
  }
  for (let i = 0; i < 27; i++) t.box('#aeada5', -0.2 + i * 1.5, RF - 0.008, 5, 0.012, 0.0015, 9.6);
  for (let i = 0; i < 6; i++) t.box('#aeada5', 20, RF - 0.008, 1 + i * 1.5, 40, 0.0015, 0.012);
  const dk0 = 12,
    dk1 = 37;
  for (let i = 0; i < 40; i++) t.box(i % 3 ? '#a87b50' : '#9b6f46', (dk0 + dk1) / 2, RF - 0.005, 0.95 + i * 0.145, dk1 - dk0, 0.035, 0.135);
  t.floor(dk0, dk1, 0.85, 6.7, RF + 0.03);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length],
      n = i === ring.length - 1,
      dx = q[0] - p[0],
      dv = q[1] - p[1],
      len = Math.hypot(dx, dv),
      a = Math.atan2(dv, dx),
      nx = -dv / len,
      nv = dx / len,
      s = i === 0 ? 0.3 : 0.22,
      mx = (p[0] + q[0]) / 2 + nx * s,
      mv = (p[1] + q[1]) / 2 + nv * s;
    const mesh = i === 0;
    t.solid(mx, mv, len, 0.3, 0, 3, true, a);
    void n;
    if (mesh) {
      for (let k = 0; k * 0.16 < len; k++) {
        const e = k * 0.16 - len / 2;
        t.box(DARK, mx + (dx / len) * e, RF, mv + (dv / len) * e, 0.05, 2.5, 0.07, a);
      }
      return;
    }
    t.box('#eceae2', mx, 0, mv, len, 0.42, 0.24, a);
    t.box(DARK, mx, 1.2, mv, len, 0.06, 0.09, a);
    t.box(DARK, mx, 0.5, mv, len, 0.03, 0.04, a);
    const c = Math.round(len / 1.5);
    for (let k = 0; k <= c; k++) {
      const e = (k / c - 0.5) * (len - 0.1);
      t.box(DARK, mx + (dx / len) * e, 0.4, mv + (dv / len) * e, 0.05, 0.82, 0.05, a);
    }
    t.glass(mx, 0.55, mv, len, 0.62, 0.012, a);
  });
  // lift house, plant room behind the fence
  const hx = X0 + 1.5;
  t.box('#eceae2', hx, 0, 8.65, 3.6, 3.0, 1.9);
  t.box(DARK, hx, 3.0, 8.4, 4.2, 0.16, 3.0);
  t.solid(hx, 8.65, 3.6, 1.9, 0, 3, true);
  liftFront(t, hx, 7.7, 'l12');
  t.sheet('rules', hx - 1.35, 1.6, 7.69, 0.62, 0.74);
  t.gn.box('#fff0cf', hx, 2.94, -7.2, 1.2, 0.04, 0.14);
  t.lamp(hx, 2.7, 7.0, 9, 9, '#ffe2b0', 0);
  // white frame with timber slats over the benches, with string lights
  const px0 = 27,
    px1 = 35.5;
  for (const x of [px0, (px0 + px1) / 2, px1])
    for (const v of [1.7, 5.7]) {
      t.box('#eceae2', x, RF, v, 0.18, 2.75, 0.18);
      t.solid(x, v, 0.18, 0.18, 0, 2.8);
    }
  for (const v of [1.7, 5.7]) t.box('#eceae2', (px0 + px1) / 2, 2.8, v, px1 - px0 + 0.8, 0.2, 0.18);
  for (let i = 0; i < 24; i++) t.box('#b98555', px0 - 0.1 + i * 0.378, 3.0, 3.7, 0.07, 0.12, 5.0);
  for (const v of [2.3, 5.1])
    for (let i = 0; i < 17; i++) {
      const x = px0 + (i / 16) * (px1 - px0),
        s = Math.sin(((i % 8) / 8) * PI);
      t.gn.add(new T.SphereGeometry(0.045, 7, 5), '#ffd98f', x, 2.72 - s * 0.24, -v);
      if (i < 16)
        t.bar(BLACK, [x, 2.77 - s * 0.24, v], [x + (px1 - px0) / 16, 2.77 - Math.sin((((i + 1) % 8) / 8) * PI) * 0.24, v], 0.006, 4);
    }
  t.lamp(29, 2.5, 3.7, 9, 9, '#ffcf86', 0);
  t.lamp(33.5, 2.5, 3.7, 9, 9, '#ffcf86', 0);
  t.lamp(15, 1.6, 3.7, 7, 9, '#ffdca8', 0);
  const bench = (x, v, w, ry = 0, back = true) => {
    const s = Math.sin(ry),
      k = Math.cos(ry),
      Bx = (c, a, d, y, W2, H2, D2) => t.b.box(c, x + k * a + s * d, y, -v - s * a + k * d, W2, H2, D2, ry);
    for (let i = 0; i < 4; i++) Bx('#b98555', 0, -0.17 + i * 0.12, 0.47, w, 0.035, 0.1);
    for (const q of [-1, 1]) {
      Bx(DARK, q * (w / 2 - 0.2), 0, RF, 0.07, 0.4, 0.42);
      if (back) Bx(DARK, q * (w / 2 - 0.2), -0.24, 0.45, 0.05, 0.5, 0.04);
    }
    if (back) for (let i = 0; i < 3; i++) Bx('#b98555', 0, -0.22, 0.6 + i * 0.13, w, 0.1, 0.03);
    t.solid(x, v, w, 0.5, 0, 0.55, false, ry);
  };
  bench(29.2, 4.9, 2.2, 0);
  bench(33.4, 4.9, 2.2, 0);
  bench(31.3, 2.1, 1.8, PI, false);
  bench(17, 4.6, 2.2, 0);
  bench(30.5, 8.6, 2.2, PI);
  t.fur('#b98555', 31.3, 0.42, 3.6, 1.2, 0.05, 0.6);
  for (const a of [-0.5, 0.5]) t.box(DARK, 31.3 + a, RF, 3.6, 0.06, 0.36, 0.5);
  t.cyl('#59a14f', 31.0, 0.47, 3.6, 0.033, 0.12);
  t.cyl('#d8432f', 31.2, 0.47, 3.75, 0.033, 0.12);
  t.box('#e8d9b0', 31.65, 0.47, 3.5, 0.24, 0.05, 0.18, 0.3);
  const boxes = [
    [14.5, 1.35, 3.4, 0.8],
    [20.6, 1.35, 3.8, 0.8],
    [25, 1.35, 2.2, 0.8],
    [13.0, 6.1, 1.2, 1.2],
    [36.6, 4.6, 0.9, 3.6],
    [35.2, 9.7, 5, 0.9],
    [15.5, 9.05, 5, 0.8],
    [6, 1.1, 5, 0.9],
    [7, 8.6, 4, 0.9],
  ];
  const { leafM, crown, depth } = foliage(),
    blob = [];
  const leafMesh = (bl, n, s, tint) => {
    const m = new T.Mesh(crown(bl, n, s, tint), leafM);
    m.customDepthMaterial = depth;
    m.castShadow = m.receiveShadow = true;
    t.g.add(m);
    return m;
  };
  boxes.forEach(([x, v, w, d], i) => {
    t.box(i % 3 === 1 ? '#8a5f3b' : '#e2e0d8', x, RF, v, w, 0.52, d);
    t.box('#4a3a2c', x, 0.56, v, w - 0.12, 0.05, d - 0.12);
    t.solid(x, v, w, d, 0, 0.75);
    const n = Math.max(2, Math.round((w * d) / 0.55));
    for (let k = 0; k < n; k++) {
      const long = w > d,
        e = (k + 0.5) / n - 0.5;
      blob.push({
        p: V(x + (long ? e * w * 0.9 : 0), 0.78 + ((k * 7 + i) % 3) * 0.1, -v + (long ? 0 : e * d * 0.9)),
        r: 0.3 + ((k * 5 + i) % 3) * 0.07,
        f: 1,
      });
    }
  });
  leafMesh(blob, ctx.low ? 9 : 15, 0.2, '#8fae62'); // the big ones
  const herb = leafMesh(
    [-0.45, -0.15, 0.15, 0.45].map((x, i) => ({ p: V(x, 0.12 + (i % 2) * 0.03, 0), r: 0.15, f: 1.1 })),
    14,
    0.085,
    '#9fce5a',
  );
  herb.position.set(25.4, 0.86, -3.0);
  t.box('#b98555', 25.4, 0.62, 3.0, 1.3, 0.24, 0.42);
  t.box('#3c2c20', 25.4, 0.83, 3.0, 1.2, 0.035, 0.34);
  for (const a of [-0.55, 0.55]) t.box(DARK, 25.4 + a, RF, 3.0, 0.06, 0.55, 0.36);
  t.solid(25.4, 3.0, 1.3, 0.42, 0, 0.9);
  t.sheet('chilli', 25.4, 0.74, 2.78, 0.42, 0.2);
  t.cyl('#3f8a86', 26.25, RF, 3.1, 0.11, 0.22, 0.09, 12);
  t.bar('#3f8a86', [26.35, 0.16, 3.1], [26.55, 0.36, 3.1], 0.015, 6);
  for (const x of [-0.0]) {
    void x;
  }
  for (const [x, v] of [
    [3.5, 3],
    [3.5, 6],
    [6.6, 4.6],
  ]) {
    t.cyl('#c9d0d2', x, 0.3, v, 0.95, 1.9, 0.95, 20);
    t.cyl('#aab2b5', x, 2.2, v, 0.95, 0.18, 0.4, 20);
    t.box(DARK, x, RF, v, 1.7, 0.24, 1.7);
    t.solid(x, v, 1.9, 1.9, 0, 2.4);
  }
  for (let i = 0; i < 26; i++) t.box('#5f676a', 9.6, RF, 1.6 + i * 0.27, 0.05, 1.75, 0.2);
  t.solid(9.6, 4.95, 0.12, 7.2, 0, 1.9);
  model(t, 33.4, 0.5, 4.95, 0.3, 8);
  t.done(62, 9, 20, 5);

  // planes: low over the airport side, now and then
  const plane = new T.Group(),
    pb = new Build(),
    pg = new Build(),
    fog = painted({ fog: false, roughness: 0.45 }, 0),
    hull = '#f2f3f1';
  {
    const f = new T.CapsuleGeometry(2, 32, 6, 16);
    f.rotateX(PI / 2);
    pb.add(f, hull);
    pb.add(new T.ConeGeometry(1.7, 8, 14), hull, 0, 0.5, -20, 0, -PI / 2);
    const wing = (x, y, z, span, c0, c1, sw, col, up = false) => {
      for (const s of up ? [1] : [-1, 1]) {
        const q = new T.Shape(
            [
              [0, 0],
              [span, -sw],
              [span, -sw - c1],
              [0, -c0],
            ].map(([a, b]) => new T.Vector2(a * s, b)),
          ),
          g = new T.ExtrudeGeometry(s < 0 ? new T.Shape(q.getPoints().reverse()) : q, { depth: 0.35, bevelEnabled: false });
        if (up) {
          g.rotateY(-PI / 2);
          g.rotateX(0);
          const p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const X = p.getX(i),
              Y = p.getY(i),
              Z = p.getZ(i);
            p.setXYZ(i, X, Z, Y);
          }
          g.computeVertexNormals();
        } else g.rotateX(PI / 2);
        pb.add(g, col, x, y, z, 0, 0, up ? 0 : s * 0.06);
      }
    };
    wing(0, -0.6, 6, 18, 7, 2.2, 9, '#d8dcdc');
    wing(0, 0.8, -15, 6.5, 3.6, 1.6, 3.4, '#d8dcdc');
    wing(0, 1, -13, 7, 5, 2.4, 5, '#9bbf2f', true);
    for (const s of [-1, 1]) {
      const e = new T.CylinderGeometry(1.15, 0.95, 4.4, 14);
      e.rotateX(PI / 2);
      pb.add(e, '#c9cecf', s * 6, -2.1, 4.5);
      pb.box(BLACK, s * 2.0, 0.3, 0, 0.06, 0.4, 27);
      pb.box('#444', s * 2.6, -4.0, -1, 0.5, 2.4, 0.5);
      pb.add(new T.SphereGeometry(0.7, 8, 6), BLACK, s * 2.6, -4.0, -1);
    }
    pb.box('#444', 0, -4, 13, 0.4, 2.6, 0.4);
    for (const [x, y, z, r, c] of [
      [-2.4, -1, 7, 0.75, '#fffbe6'],
      [2.4, -1, 7, 0.75, '#fffbe6'],
      [0, -2.6, 14, 0.6, '#fffbe6'],
      [-18, 0.5, -3.5, 0.35, '#37ff7a'],
      [18, 0.5, -3.5, 0.35, '#ff3b30'],
      [0, 7.5, -20, 0.35, '#fff'],
    ])
      pg.add(new T.SphereGeometry(r, 8, 6), c, x, y, z);
    for (const s of [-1, 1]) for (let i = 0; i < 20; i++) pg.box('#ffe9b0', s * 2.02, 0.35, -12.5 + i * 1.3, 0.04, 0.3, 0.45);
  }
  const glare = new T.Sprite(
    new T.SpriteMaterial({
      map: canvas(64, 64, (g) => {
        const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        q.addColorStop(0, 'rgba(255,250,225,1)');
        q.addColorStop(0.18, 'rgba(255,244,205,.38)');
        q.addColorStop(0.5, 'rgba(255,242,205,.09)');
        q.addColorStop(1, 'rgba(255,240,200,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 64);
      }),
      fog: false,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  glare.position.set(0, -1.5, 20);
  const pm = pb.mesh(fog, false);
  pm.receiveShadow = false;
  const lights = pg.mesh(new T.MeshBasicMaterial({ vertexColors: true, fog: false }), false),
    beacon = new T.Mesh(new T.SphereGeometry(0.6, 8, 6), new T.MeshBasicMaterial({ color: '#ff4030', fog: false }));
  beacon.position.y = -2.4;
  plane.add(pm, lights, beacon, glare);
  plane.visible = false;
  ctx.scene.add(plane);
  let fly = -1,
    nextFly = 14;
  const PA = V(275, 124, 330),
    PB = V(205, 34, -620),
    going = () => {
      fly = 0;
    };
  plane.rotation.order = 'YXZ';
  plane.rotation.y = Math.atan2(PB.x - PA.x, PB.z - PA.z);
  plane.rotation.x = -0.035;

  // ---- roof: things to do
  const R = (id, x, v, text, act, o = {}) => ctx.spot({ id, at: t.at(x, v, RF), text, act, ...o });
  R(
    'planes',
    30.2,
    10.6,
    'Watch the planes',
    async (api) => {
      if (fly < 0) going();
      api.pass(5, false);
      if (once(api, 'planes')) api.fx({ sanity: 8 });
      api.toast(
        pick([
          'There: low, wheels out, right over the airport side. You can almost read it.',
          'Somebody up there is looking down at a white building with green edges.',
          'Wheels down. A hundred people about to say "so humid".',
        ]),
        5,
      );
    },
    { r: 2.4 },
  );
  R(
    'herbs',
    25.4,
    2.25,
    'Water the plants',
    async (api) => {
      if (api.flag('hr_herbs') === today(api.S)) {
        api.toast('Soil is wet. Overwatering is also a design error.');
        return;
      }
      once(api, 'herbs');
      const n = (api.flag('hr_grown') || 0) + 1;
      api.flag('hr_grown', n);
      api.sfx('plot');
      api.pass(5, false);
      api.fx({ sanity: 7 });
      api.toast(
        n < 3
          ? 'They lift their heads. At least something here is growing on schedule.'
          : 'Chilli flowers! Do not pick. The label was very clear.',
        4.5,
      );
    },
    { r: 1.2 },
  );
  R(
    'stars',
    17,
    3.9,
    'Lie down on the bench',
    async (api) => {
      const k = api.hour % 24,
        dark = k > 19.3 || k < 6.5;
      await api.fade(() => {
        api.pass(20, false);
        api.fx({ energy: 5, sanity: dark ? 10 : 4 });
      });
      api.toast(dark ? 'Three stars and eleven planes. Good ratio, for Singapore.' : 'Hot. The bench prints its slats on your back.');
    },
    { r: 1.2 },
  );
  R(
    'view',
    24,
    0.95,
    'Lean on the railing',
    async (api) => {
      const k = api.hour % 24,
        dark = k > 19.3 || k < 6.5;
      const v = await api.ask(
        'The view',
        dark
          ? 'Campus at night. Building 2, level 5: the lights are on. They are always on.'
          : 'The whole campus: white bands, green edges, the timber houses like models somebody left behind.',
        [
          [dark ? 'Count the lit windows' : 'Sketch it', 1],
          ['Just look', 0],
        ],
      );
      if (v) {
        api.sfx('plot');
        api.pass(15);
        if (once(api, 'sketch')) {
          api.fx({ sanity: 9 });
          if (!dark) api.S.best.site = Math.min(1, api.S.best.site + 0.1);
        }
        api.toast(
          dark ? 'Fourteen. One waves. You wave back.' : 'Six lines and a wash. Better than the render. It goes in the site notes.',
          4.5,
        );
      } else {
        api.fx({ sanity: 3 });
        api.toast('Nobody can ask you for a section up here.');
      }
    },
    { r: 1.5 },
  );
  // ---- roof: people
  const RP = (o) => ctx.person({ ...o, at: t.at(o.x, o.v, o.x > dk0 && o.x < dk1 && o.v < 6.7 ? RF + 0.03 : RF), h: (o.h ?? 0) + t.r });
  RP({
    x: 28.85,
    v: 4.85,
    look: { like: 15, sex: 'f', hair: 'long', top: 'tee', topC: '#d9a7a0', bag: null },
    pose: 'sit',
    seat: 0.5,
    name: 'Clara',
    hours: [18.5, 26],
    lines: [
      'Shh. This one is a cargo, you can hear.',
      'He brought me to see planes. For the fifth time.',
      'It is nice here until somebody plays guitar.',
      'We share one bubble tea. It is very romantic and very stingy.',
      'You are archi, right? You have the face.',
    ],
  });
  RP({
    x: 29.6,
    v: 4.85,
    look: { like: 18, sex: 'm', hair: 'fringe', top: 'shirt', topC: '#9fb6c4', bag: null },
    pose: 'sit',
    seat: 0.5,
    name: 'Jun Wei',
    hours: [18.5, 26],
    lines: [
      'That one is from Tokyo. I check on the app.',
      'She says the stars are nice. That is a crane.',
      "Don't tell the guard about the prata.",
      'Our first date was a fire drill.',
    ],
    talk: async (api) => {
      const v = await api.ask('Jun Wei', 'Eh, settle something. Is this romantic, or is it just hot?', [
        ['Romantic', 0],
        ['Just hot', 1],
        ['"Can I have a prata?"', 2],
      ]);
      await api.ask(
        v === 1 ? 'Clara' : 'Jun Wei',
        [
          'See! Architects know. It is about the space between the people, right?',
          'THANK you. We can go down now. After the next plane.',
          'One piece. With the curry. Then you never saw us here.',
        ][v],
      );
      if (once(api, 'couple')) api.fx(v === 2 ? { energy: 10, sanity: 5 } : { sanity: 6 });
      if (v !== 2 && fly < 0) going();
    },
  });
  RP({
    x: 33,
    v: 10.3,
    h: PI * 0.75,
    look: 'uncle',
    name: 'Mr Goh, plane spotter',
    hours: [9, 19],
    lines: [
      'I fixed the lifts here. Now I check them. By riding them.',
      'South wind, so they land from this side.',
      'Forty years I look up. Neck is still okay.',
      'Listen first, then look.',
      'That one, wheels late. Pilot is confident.',
    ],
  });
  RP({
    x: 15.4,
    v: 2.4,
    h: 0.2,
    look: {
      like: 2,
      sex: 'f',
      skin: '#9c6642',
      tone: 5,
      hair: 'pony',
      hairC: '#17151a',
      top: 'tee',
      topC: '#7d8a7b',
      bottom: 'straight',
      cap: '#b9aa8d',
      bag: null,
    },
    name: 'Nisha, rooftop gardener',
    hours: [7, 11],
    lines: [
      'The chilli is for my thesis. And for my noodles.',
      'Ladybirds came up to level 12 by themselves. Respect.',
      'If you water, water slow.',
      'Somebody planted a spring onion from the canteen. It is winning.',
    ],
  });

  // ================================================================ LIFT
  const e = frame(...L59(8), ...D, 0);
  {
    e.box('#eceae2', 0, 0, 0.02, 3.4, 3.1, 0.3);
    e.box(DARK, 0, 3.0, -0.75, 4.0, 0.14, 1.9);
    for (const x of [-1.85, 1.85]) {
      e.box(DARK, x, 0, -1.55, 0.1, 3.0, 0.1);
      e.solid(x, -1.55, 0.12, 0.12, 0, 3);
    }
    e.box(RUST, -1.55, 0, -0.16, 0.24, 3.0, 0.1);
    liftFront(e, 0.1, -0.1, 'l1');
    e.sheet('n59', -1.2, 2.62, -0.142, 0.6, 0.4);
    e.gn.box('#fff2d2', 0, 2.95, 0.75, 1.6, 0.04, 0.16);
    e.box('#b9bab4', 0, 0, -0.95, 3.6, 0.03, 1.6);
    e.solid(0, 0.05, 3.4, 0.4, 0, 3.1, true);
    e.lamp(0, 2.7, -0.9, 9, 9, '#ffe2b0', 0);
    e.done(150, 14, 0, 0);
  }
  const st = (f, x, v, a, level, note, y) => {
    const [X, , Z] = f.at(x, v);
    return { level, note, x: X, z: Z, y, h: a + f.r };
  };
  ctx.lift('b59', 'Lift, block 59', [
    st(e, 0.1, -1.35, 0, 'Level 1', 'to campus', 0),
    st(h, 1.5, 6.0, PI / 2, 'Level 7', 'your room', h.y + F),
    st(t, hx, 6.9, 0, 'Level 12', 'viewing deck', t.y + RF),
  ]);

  // ================================================================ WHAT MOVES
  let hs = 0.7,
    last = '';
  ctx.update((dt, time, P, S) => {
    const up = P.y > 14,
      low = P.y < 5 && l.g.visible;
    if (h.g.visible) {
      bath.rotation.y += (PI + bathTo * 1.3 - bath.rotation.y) * Math.min(1, dt * 5);
    }
    if (low) {
      const w = S.flags?.hr_wash,
        a = w ? stamp(S) - w.at : -1;
      washing = a >= 0 && a < 45;
      pile.visible = a >= 195;
      drum.visible = true;
      if (washing) drum.rotation.z += dt * (Math.sin(time * 0.5) > -0.6 ? 6.5 : -5);
      const s = `Washer 3${!w ? ': free' : washing ? ': turning' : ': collect your clothes'}`;
      if (s !== last) machine.text = last = s;
      dryer.rotation.z -= dt * 4.2;
      const k = S.min / 60;
      pip.visible = k >= 15 && k < 24;
      if (pip.visible) {
        const p = (time * 0.85) % 2,
          q = p < 1 ? p : 2 - p,
          u = p % 1;
        pip.position.set(
          tx - 1.5 + q * 3,
          0.8 + Math.abs(Math.sin((u < 0.7 ? u / 0.7 : 1 + (u - 0.7) / 0.3) * PI)) * (u < 0.7 ? 0.42 : 0.22),
          -tvv + Math.sin(time * 1.3) * 0.35,
        );
      }
      if (rolling) roll(Math.min(dt, 0.04));
    }
    if (t.g.visible) {
      const g = 0.7 + Math.min(5, S.flags?.hr_grown ?? 0) * 0.13,
        wet = S.flags?.hr_herbs === today(S) ? 1 : 0.72;
      hs += (g - hs) * Math.min(1, dt * 1.5);
      herb.scale.set(hs + 0.15, herb.scale.y + (hs * wet * 1.2 - herb.scale.y) * Math.min(1, dt * 1.2), hs + 0.1);
    }
    if (fly < 0) {
      nextFly -= dt;
      if (nextFly < 0 && up) going();
    }
    if (fly >= 0) {
      fly += dt / 17;
      plane.visible = up && fly < 1;
      plane.position.lerpVectors(PA, PB, fly);
      beacon.visible = (time * 1.1) % 1 < 0.16;
      beacon.scale.setScalar(1 + nightNow * 0.5);
      glare.scale.setScalar(3 + nightNow * 8);
      plane.scale.setScalar(1.25);
      if (fly >= 1) {
        fly = -1;
        nextFly = 32 + Math.random() * 30;
        plane.visible = false;
      }
    }
  });
}
