// The garden as something one touches: fish food, turtles, leaves one kicks up, sprinklers, the practice joint, the lattice door.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, V, clamp } from '../../engine/kit.js';
import { aim, joy, pick, rand, ease, wrap, spray, figs, reach, ARM, say } from '../sports/sports_kit.js';
import { strokes } from './landscape_pets.js';

/** The box of pellets on the deck: turn the wheel, a paper cup fills, throw the pellets where the fish shall go. */
export function fishFood(ctx, { at, h, W, wet, feed, ripple }) {
  const s = Math.sin(h),
    c = Math.cos(h),
    Q = (x, y, z) => [at[0] + c * x + s * z, y, at[1] - s * x + c * z],
    g = new T.Group(),
    b = new Build();
  g.position.set(at[0], 0, at[1]);
  g.rotation.y = h;
  ctx.scene.add(g);
  b.rbox('#4a5053', 0, 0, 0, 0.07, 0.86, 0.07, 0.01)
    .rbox('#4a5053', 0, 0, 0, 0.26, 0.03, 0.26, 0.01)
    .rbox('#7a5f45', 0, 0.98, 0, 0.3, 0.3, 0.26, 0.02)
    .rbox('#5d4633', 0, 1.27, 0, 0.35, 0.035, 0.31, 0.012)
    .rbox('#7a5f45', 0, 0.82, 0.05, 0.3, 0.03, 0.34, 0.01)
    .rbox('#4a5053', 0, 0.94, 0.09, 0.09, 0.06, 0.07, 0.015);
  b.surface('glass').box('#cfe0dc', 0, 1.06, 0.131, 0.16, 0.16, 0.004).surface();
  b.box('#9a6a3c', 0, 1.06, 0.129, 0.155, 0.11, 0.004);
  g.add(b.mesh(painted({ roughness: 0.65 }, 0.4)));
  {
    const p = Q(0, 0, 0.03);
    ctx.rbox(p[0], p[2], 0.3, 0.34, h, 0.78, 0.85);
    ctx.rbox(at[0], at[1], 0.2, 0.2, h, 0, 1.25);
  }
  const kb = new Build();
  kb.cyl('#2f3436', 0, 0, 0, 0.05, 0.02, 0.05, 32).tube('#c9602d', [V(0.032, 0.01, 0), V(0.032, 0.05, 0)], 0.009);
  const m = kb.mesh(painted({}, 0));
  m.position.set(0.152, 1.1, 0);
  m.rotation.z = -Math.PI / 2;
  g.add(m);
  const cb = new Build();
  cb.lathe(
    '#f4efe2',
    [
      [0, 0.002],
      [0.026, 0.002],
      [0.036, 0.075],
      [0.034, 0.075],
      [0.025, 0.006],
      [0, 0.005],
    ],
    0,
    0,
    0,
  ).lathe(
    '#c9602d',
    [
      [0.0285, 0.02],
      [0.0335, 0.055],
    ],
    0,
    0,
    0,
  );
  const cm = cb.mesh(painted({}, 0));
  ctx.scene.add(cm);
  const pel = new T.Mesh(new T.CylinderGeometry(0.032, 0.03, 0.008, 24), new T.MeshStandardMaterial({ color: '#8f5f33', roughness: 1 }));
  cm.add(pel);
  let n = 0,
    turn = 0;
  const show = () => {
    pel.visible = n > 0;
    pel.position.y = 0.014 + n * 0.018;
  };
  show();
  const sl = ctx.slot({ at: Q(0, 0.852, 0.12), r: 0.14, accepts: 'pellets', name: 'under the hole' }),
    cup = ctx.thing({
      slot: sl,
      mesh: cm,
      at: Q(0, 0.85, 0.12),
      shape: 'cyl',
      mass: 0.06,
      kind: 'pellets',
      stuff: 'paper',
      name: 'Paper cup',
      keep: true,
      back: 40,
      hold: { at: [-0.24, 1.18, 0.38] },
    });
  let last = 0;
  ctx.knob({
    mesh: m,
    axis: 'y',
    min: 0,
    max: 1,
    turn: 6.3,
    value: 0,
    name: 'Pellets',
    verb: 'turn',
    sound: 'click',
    on: {
      change: (v, _k, api) => {
        const d = Math.abs(v - last);
        last = v;
        turn += d;
        ctx.hands.sound('roll', Q(0, 1, 0), 0.25, 1.6);
        if (turn > 0.45) {
          turn = 0;
          if (cup.slot === sl && n < 3) {
            n++;
            show();
            ctx.hands.sound('ceramic', Q(0, 0.9, 0.1), 0.35, 2);
          } else if (cup.slot === sl) api.toast('Full. One cup, says the lid. The fish have already seen you.', 2.6);
          else {
            ctx.hands.sound('ceramic', Q(0, 0.2, 0.1), 0.3, 2);
            spray(ctx, Q(0, 0.9, 0.1), 0);
            api.toast('Pellets on the deck. A pigeon makes a note.', 2.4);
          }
        }
      },
    },
  });
  const G = new T.InstancedMesh(new T.SphereGeometry(0.011, 8, 6), new T.MeshStandardMaterial({ color: '#8f5f33', roughness: 1 }), 24),
    L = [],
    M = new T.Matrix4();
  G.count = 0;
  G.frustumCulled = false;
  G.userData.live = true;
  ctx.scene.add(G);
  let armT = 0;
  const P = () => ctx.hands?.ear?.();
  aim(ctx, {
    ready: () => ctx.hands?.held === cup && n > 0,
    from: () => {
      const p = P();
      return V(p.x + Math.sin(p.h) * 0.45, p.y + 1.25, p.z + Math.cos(p.h) * 0.45);
    },
    solve: (k, y) => {
      const v = 2 + k * 5.4,
        e = 0.55;
      return V(Math.sin(y) * Math.cos(e) * v, Math.sin(e) * v, Math.cos(y) * Math.cos(e) * v);
    },
    ground: () => W,
    show: 1,
    hint: 'Pull back and let go to scatter.',
    fire: (v) => {
      n--;
      show();
      armT = 0.35;
      const p = P();
      for (let i = 0; i < 24; i++)
        L[i] = {
          p: V(p.x + Math.sin(p.h) * 0.45, p.y + 1.25, p.z + Math.cos(p.h) * 0.45),
          v: v
            .clone()
            .multiplyScalar(rand(0.86, 1.12))
            .add(V(rand(-0.4, 0.4), rand(-0.3, 0.3), rand(-0.4, 0.4))),
          t: 0,
        };
      ctx.hands.sound('whoosh', L[0].p, 0.3, 1.6);
    },
  });
  figs(ctx).push((l, dt) => {
    if (armT <= 0) return;
    armT -= dt;
    const p = P(),
      u = 1 - armT / 0.35;
    reach(
      l.g,
      ARM[0],
      V(p.x + Math.sin(p.h) * (0.2 + u * 0.4), p.y + 1.1 + u * 0.35, p.z + Math.cos(p.h) * (0.2 + u * 0.4)),
      Math.sin(u * Math.PI),
    );
  });
  ctx.update((dt) => {
    if (!L.length) {
      G.count = 0;
      return;
    }
    let k = 0,
      hit = null;
    for (const q of L) {
      if (q.done) {
        q.t += dt;
      } else {
        q.v.y -= 9.8 * dt;
        q.p.addScaledVector(q.v, dt);
        if (q.p.y < W + 0.01 && wet(q.p.x, q.p.z)) {
          q.p.y = W + 0.012;
          q.done = true;
          hit = q.p;
          if (Math.random() < 0.3) ripple(q.p.x, q.p.z, 0.5);
        } else if (q.p.y < 0.02 && !wet(q.p.x, q.p.z)) {
          q.p.y = 0.02;
          q.done = true;
          q.land = true;
        }
      }
      if (q.t < (q.land ? 6 : 3.5)) {
        M.setPosition(q.p);
        G.setMatrixAt(k++, M);
      }
    }
    G.count = k;
    G.instanceMatrix.needsUpdate = true;
    if (hit && !L.fed) {
      L.fed = true;
      const wetL = L.filter((q) => !q.land),
        x = wetL.reduce((a, q) => a + q.p.x, 0) / wetL.length,
        z = wetL.reduce((a, q) => a + q.p.z, 0) / wetL.length;
      feed(x, z);
      ctx.hands.sound('splash', hit, 0.35, 1.5);
      const api = globalThis.__leme?.api;
      if (api) {
        const f = (api.flag('fishfed') ?? 0) + 1;
        api.flag('fishfed', f);
        joy(api, 'fish', { sanity: 7 });
        if (f === 1) api.toast('The water boils orange. Two seconds and everything is gone.', 3);
        else if (f === 6) api.toast('The big orange one comes first now. It knows you.', 3);
      }
    }
    if (!k) {
      L.length = 0;
      L.fed = false;
    }
  });
}

/** Terrapins on a log: they slip in when somebody comes too fast, and climb back up when it is quiet. */
export function turtles(ctx, { log, yaw, W, wet, ripple, food }) {
  const n = ctx.low ? 3 : 5,
    b = new Build(),
    sh = '#3b4230',
    up = '#5a6340',
    sk = '#4b5a37';
  b.ball(sh, 0, 0.05, 0, [0.088, 0.052, 0.112]).lathe(
    up,
    [
      [0.1, 0],
      [0.104, 0.006],
      [0.094, 0.014],
    ],
    0,
    0.034,
    0,
    { scale: [0.88, 1, 1.12] },
  );
  for (let i = 0; i < 5; i++)
    b.ball(
      i % 2 ? '#4e5738' : '#465032',
      (i % 2 ? 0.03 : -0.03) * (i > 0 && i < 4 ? 1 : 0),
      0.088 - Math.abs(i - 2) * 0.012,
      (i - 2) * 0.042,
      [0.024, 0.012, 0.022],
    );
  b.ball('#b9a860', 0, 0.034, 0, [0.078, 0.018, 0.1]);
  b.ball(sk, 0, 0.056, 0.142, [0.021, 0.019, 0.028]);
  b.tube(sk, [V(0, 0.045, 0.09), V(0, 0.055, 0.13)], 0.016);
  for (const s of [-1, 1]) {
    b.ball('#c8402c', s * 0.018, 0.06, 0.138, [0.004, 0.0055, 0.014]);
    b.ball('#111', s * 0.015, 0.066, 0.156, 0.0035);
    b.ball(sk, s * 0.085, 0.022, 0.07, [0.032, 0.011, 0.018]);
    b.ball(sk, s * 0.075, 0.02, -0.08, [0.026, 0.01, 0.02]);
  }
  const m = new T.InstancedMesh(b.geo(), painted({ roughness: 0.55 }, 0.1), n);
  m.userData.live = true;
  m.castShadow = true;
  m.frustumCulled = false;
  ctx.scene.add(m);
  const lb = new Build(),
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  lb.tube('#6a543a', [V(-1.3, -0.12, 0), V(-0.4, 0.02, 0.03), V(0.5, 0.03, -0.02), V(1.4, -0.1, 0.02)], (t) => 0.13 - t * 0.03).tube(
    '#5d4a33',
    [V(0.3, 0.02, 0), V(0.55, 0.2, 0.14), V(0.6, 0.42, 0.2)],
    (t) => 0.045 - t * 0.02,
  );
  const lm = lb.mesh(painted({ roughness: 0.95 }, 0.9));
  lm.position.set(log[0], W + 0.03, log[1]);
  lm.rotation.y = yaw;
  ctx.scene.add(lm);
  const L = Array.from({ length: n }, (_, i) => {
      const o = -0.95 + i * 0.44 * (5 / n),
        x = log[0] + c * o,
        z = log[1] - s * o;
      return {
        i,
        o,
        hx: x,
        hz: z,
        x,
        z,
        y: W + 0.13,
        h: yaw + (i % 2 ? 0.6 : -0.5) + (Math.PI / 2) * ((i % 3) - 1) * 0.5,
        st: 'log',
        t: 0,
        d: rand(0, 6),
        v: 0,
      };
    }),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    one = V(1, 1, 1);
  ctx.update((dt, t, P) => {
    const D = Math.hypot(P.x - log[0], P.z - log[1]);
    m.visible = D < 60;
    if (!m.visible) return;
    const f = food?.();
    for (const q of L) {
      const d = Math.hypot(P.x - q.x, P.z - q.z);
      q.t += dt;
      let y = W + 0.13 + Math.sin(q.o * 2.2 + 1.4) * 0.02,
        pitch = 0;
      if (q.st === 'log') {
        if ((d < 4.2 && P.v > 2.4) || (f && q.i < 3 && Math.random() < dt * 0.6)) {
          q.st = 'in';
          q.t = -q.i * 0.16;
          q.h2 = yaw + (q.i % 2 ? 0 : Math.PI);
        }
      }
      if (q.st === 'in') {
        if (q.t < 0) {
          /* thinks */
        } else {
          q.h += wrap(q.h2 - q.h) * ease(6, dt);
          const u = clamp(q.t / 0.5, 0, 1);
          q.x += Math.sin(q.h) * dt * 0.9;
          q.z += Math.cos(q.h) * dt * 0.9;
          y = W + 0.13 - u * u * 0.2;
          pitch = u * 0.6;
          if (u >= 1) {
            q.st = 'swim';
            q.t = 0;
            ripple(q.x, q.z, 0.9);
            spray(ctx, [q.x, W + 0.02, q.z], 8, { up: 1.3, out: 0.5 });
            ctx.hands?.sound?.('splash', [q.x, W, q.z], 0.35, 1.4);
            q.back = rand(14, 34);
          }
        }
      }
      if (q.st === 'swim') {
        y = W - 0.062 + Math.sin(t * 2 + q.d) * 0.006;
        const tx = f ? f[0] + Math.cos(q.d) * 0.3 : q.t > q.back ? q.hx : q.hx + Math.sin(t * 0.13 + q.d) * 3,
          tz = f ? f[1] + Math.sin(q.d) * 0.3 : q.t > q.back ? q.hz : q.hz + Math.cos(t * 0.11 + q.d) * 3,
          want = Math.atan2(tx - q.x, tz - q.z),
          l = Math.hypot(tx - q.x, tz - q.z);
        q.h += wrap(want - q.h) * ease(1.6, dt);
        const v = Math.min(f ? 0.5 : 0.24, l),
          nx = q.x + Math.sin(q.h) * v * dt,
          nz = q.z + Math.cos(q.h) * v * dt;
        if (wet(nx, nz)) {
          q.x = nx;
          q.z = nz;
        } else q.h += dt * 2;
        if (q.t > q.back && l < 0.35 && !f) {
          q.st = 'log';
          q.x = q.hx;
          q.z = q.hz;
          q.h = yaw + (q.i % 2 ? 0.6 : 2.4);
        }
      }
      Q.setFromEuler(E.set(pitch, q.h, 0, 'YXZ'));
      m.setMatrixAt(q.i, M.compose(V(q.x, y, q.z), Q, one));
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return L;
}

/** Dry leaves in heaps under the big trees. Run through, and they fly. heaps: [[x, z, radius], ...] */
export function leaves(ctx, { heaps, gust }) {
  const { low } = ctx,
    N = low ? 190 : 760,
    per = Math.floor(N / heaps.length),
    g = new T.PlaneGeometry(0.075, 0.12, 2, 3),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      t = y / 0.12 + 0.5,
      w = Math.sin(clamp(t * 1.02, 0, 1) * Math.PI) ** 0.75;
    p.setXYZ(i, x * w, y, Math.abs(x) * 0.35 + Math.sin(t * 3) * 0.012);
  }
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.85 }), N),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    C = new T.Color(),
    one = V(1, 1, 1),
    L = [];
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.userData.live = true;
  m.frustumCulled = false;
  m.receiveShadow = true;
  ctx.scene.add(m);
  const col = ['#c9892f', '#a8632a', '#d9a93f', '#8a5a2e', '#b7a23c', '#7f8a3a'];
  const put = (q) => {
    Q.setFromEuler(E.set(q.rx, q.ry, q.rz));
    m.setMatrixAt(q.i, M.compose(V(q.x, q.y, q.z), Q, one));
  };
  for (let i = 0; i < N; i++) {
    const [hx, hz, r] = heaps[Math.min(heaps.length - 1, Math.floor(i / per))],
      a = rand(0, 6.28),
      d = Math.sqrt(Math.random()) * r * (Math.random() < 0.18 ? 2.3 : 1),
      q = {
        i,
        x: hx + Math.cos(a) * d,
        z: hz + Math.sin(a) * d,
        y: 0.015 + Math.max(0, 1 - d / r) * rand(0, 0.22),
        rx: rand(-0.5, 0.5),
        ry: rand(0, 6.28),
        rz: rand(-0.5, 0.5),
        vx: 0,
        vy: 0,
        vz: 0,
        on: false,
        s: rand(0, 9),
      };
    put(q);
    m.setColorAt(i, C.set(pick(col)));
    L.push(q);
  }
  let snd = 0,
    n = 0;
  ctx.update((dt, t, P) => {
    snd -= dt;
    let near = false;
    for (const h of heaps) if (Math.hypot(P.x - h[0], P.z - h[1]) < 45) near = true;
    m.visible = near;
    if (!near) return;
    const v = P.v,
      w = (gust?.() ?? 1) > 2,
      s = Math.sin(P.h),
      c = Math.cos(P.h);
    let k = 0,
      moved = 0;
    for (const q of L) {
      const dx = q.x - P.x,
        dz = q.z - P.z;
      if (dx * dx + dz * dz < 0.26 && v > 0.8 && P.y < 0.4 && q.y < 0.7) {
        const l = Math.hypot(dx, dz) || 0.1,
          f = v * rand(0.35, 0.95);
        q.vx = s * f + (dx / l) * rand(0.2, 1.1);
        q.vz = c * f + (dz / l) * rand(0.2, 1.1);
        q.vy = rand(0.7, 1.5) + v * rand(0.12, 0.42);
        q.on = true;
        k++;
      } else if (w && !q.on && Math.random() < dt * 0.25) {
        q.vx = 1.4;
        q.vz = 0.5;
        q.vy = rand(0.3, 1);
        q.on = true;
      }
      if (!q.on) continue;
      moved++;
      q.vy -= 5.2 * dt;
      const dr = 1 - 1.9 * dt;
      q.vx *= dr;
      q.vz *= dr;
      if (q.vy < -0.75) q.vy = -0.75;
      q.x += (q.vx + Math.sin(t * 5 + q.s) * 0.45) * dt;
      q.z += (q.vz + Math.cos(t * 4.4 + q.s) * 0.45) * dt;
      q.y += q.vy * dt;
      q.rx += Math.sin(t * 6 + q.s) * dt * 5;
      q.rz += Math.cos(t * 5 + q.s) * dt * 5;
      q.ry += dt * 2;
      if (q.y < 0.02) {
        q.y = 0.015 + Math.random() * 0.02;
        q.on = false;
        q.rx = rand(-0.3, 0.3);
        q.rz = rand(-0.3, 0.3);
        q.vx = q.vz = q.vy = 0;
      }
      put(q);
    }
    if (moved) m.instanceMatrix.needsUpdate = true;
    if (k > 2 && snd <= 0) {
      snd = 0.13;
      ctx.hands?.sound?.('paper', [P.x, 0.1, P.z], Math.min(0.9, 0.2 + k * 0.03), 1.2);
      n += k;
      if (n > 240) {
        n = -900;
        const api = globalThis.__leme?.api;
        if (api) {
          joy(api, 'leaves', { sanity: 6 });
          api.toast('Somebody raked that this morning. You are eight years old for one minute.', 3);
        }
      }
    }
  });
  return {
    add: (x, z, r = 0.4, k = 12) => {
      for (let i = 0; i < k; i++) {
        const q = L[Math.floor(Math.random() * N)];
        q.x = x + rand(-r, r);
        q.z = z + rand(-r, r);
        q.y = rand(5, 7.5);
        q.vy = -0.4;
        q.on = true;
      }
    },
  };
}

/** Two sprinkler heads and the valve in the box beside the path. heads: [[x, z], ...], box: [x, z, yaw] */
export function sprinklers(ctx, { heads, box, folk }) {
  const b = new Build(),
    [bx, bz, by] = box,
    s = Math.sin(by),
    c = Math.cos(by);
  for (const [x, z] of heads) b.cyl('#3b4144', x, 0, z, 0.045, 0.06, 0.04, 20);
  b.rbox('#3f7f57', bx, 0, bz, 0.46, 0.3, 0.34, 0.02, by)
    .rbox('#2f6344', bx, 0.3, bz, 0.5, 0.025, 0.38, 0.01, by)
    .tube('#8b9195', [V(bx, 0.28, bz), V(bx, 0.46, bz)], 0.018);
  ctx.scene.add(b.mesh(painted({ roughness: 0.6 }, 0.5)));
  ctx.rbox(bx, bz, 0.46, 0.34, by, 0, 0.33);
  const kb = new Build();
  kb.add(new T.TorusGeometry(0.075, 0.011, 14, 40).rotateX(Math.PI / 2), '#c8402c', 0, 0, 0).cyl(
    '#8b9195',
    0,
    -0.02,
    0,
    0.018,
    0.04,
    0.018,
    16,
  );
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    kb.bar('#c8402c', V(0, 0, 0), V(Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075), 0.007, 8);
  }
  const m = kb.mesh(painted({ roughness: 0.4 }, 0.1));
  m.position.set(bx, 0.48, bz);
  ctx.scene.add(m);
  void s;
  void c;
  let hand = null,
    st = 0,
    sn = 0,
    wetT = 0,
    told = -99;
  const k = ctx.knob({
      mesh: m,
      axis: 'y',
      min: 0,
      max: 1,
      turn: 7,
      value: 0,
      name: 'Garden valve',
      verb: 'turn',
      sound: 'squeak',
      on: {
        change: (v) => {
          hand = v;
        },
      },
    }),
    hb = new T.InstancedMesh(
      new T.CylinderGeometry(0.012, 0.012, 0.16, 12).rotateX(Math.PI / 2),
      painted({ metalness: 0.4 }, 0),
      heads.length,
    ),
    M = new T.Matrix4(),
    Q = new T.Quaternion();
  hb.userData.live = true;
  ctx.scene.add(hb);
  hb.frustumCulled = false;
  void k;
  ctx.update((dt, t, P) => {
    const D = Math.hypot(P.x - heads[0][0], P.z - heads[0][1]);
    if (D > 60) return;
    const hr = (ctx.hour ?? 10) % 24,
      auto = hr > 6.8 && hr < 7.9 ? 0.8 : 0,
      f = hand ?? auto;
    if (hand !== null && hand < 0.02) hand = null;
    heads.forEach(([x, z], i) => {
      const a = t * 1.7 * (0.3 + f) + i * 2;
      Q.setFromAxisAngle(V(0, 1, 0), a);
      hb.setMatrixAt(i, M.compose(V(x, 0.075 + f * 0.05, z), Q, V(1, 1, 1)));
      if (f > 0.05) {
        if (i === 0) st -= dt;
        if (st <= 0)
          for (const e of [0, Math.PI]) {
            const v = 1.6 + f * 4.2,
              A = a + e;
            spray(ctx, [x + Math.sin(A) * 0.08, 0.12, z + Math.cos(A) * 0.08], ctx.low ? 2 : 4, {
              up: 2 + f * 2.6,
              out: 0.35,
              size: 0.9,
              dir: [Math.sin(A) * v, Math.cos(A) * v],
              life: 1.5,
              ground: 0,
            });
          }
        const d = Math.hypot(P.x - x, P.z - z),
          R = 1 + f * 4.4;
        if (d < R && P.y < 1) {
          wetT += dt * (1.2 - d / R);
          if (wetT > 0.7 && t - told > 25) {
            told = t;
            wetT = 0;
            const api = globalThis.__leme?.api;
            if (api) {
              joy(api, 'sprinkler', { sanity: 5, energy: 1 });
              api.toast(pick(['Cold. Then wonderful.', 'Your shirt changes colour. So does your mood.']), 2.4);
            }
          }
        }
        for (const q of folk?.() ?? [])
          if (q.p && !(q.rt > 0) && Math.hypot(q.x - x, q.z - z) < R * 0.9 && Math.random() < dt)
            say(ctx, q, pick(['WAH, who turned it on?!', 'My laptop!', 'Eh! Cold!']), 'startled', 1.6);
      }
    });
    hb.instanceMatrix.needsUpdate = true;
    if (st <= 0) st = 0.055;
    if (f > 0.05 && (sn -= dt) < 0) {
      sn = 0.16;
      ctx.hands?.sound?.('pour', [heads[0][0], 0.1, heads[0][1]], 0.5 * f, 2.4);
    }
  });
}

/** Three pieces of wood that hold each other: only the right one moves first. at = [x, y, z] on the table, yaw */
export function joint(ctx, { at, yaw }) {
  const g = new T.Group();
  g.position.set(...at);
  g.rotation.y = yaw;
  ctx.scene.add(g);
  const mat = painted({ roughness: 0.6 }, 0.1),
    mk = (f) => {
      const b = new Build();
      f(b.surface('timber'));
      const m = b.mesh(mat);
      g.add(m);
      return m;
    },
    free = { key: 0, short: 0 },
    long = mk((b) => b.rbox('#c39a63', 0, 0.1, 0, 0.42, 0.055, 0.055, 0.005)),
    post = mk((b) =>
      b
        .rbox('#a97b4a', 0, 0, 0, 0.055, 0.1, 0.055, 0.005)
        .rbox('#a97b4a', 0, 0.155, 0, 0.055, 0.075, 0.055, 0.005)
        .rbox('#a97b4a', 0, 0, 0, 0.16, 0.018, 0.16, 0.006),
    ),
    short = mk((b) => b.rbox('#d3ab74', 0, 0.1, 0.105, 0.05, 0.05, 0.155, 0.005).rbox('#d3ab74', 0, 0.1, -0.105, 0.05, 0.05, 0.155, 0.005)),
    key = mk((b) => b.rbox('#7d4f2c', 0, 0.112, 0, 0.024, 0.024, 0.36, 0.004));
  void post;
  ctx.rbox(at[0], at[2], 0.16, 0.16, yaw, at[1], at[1] + 0.1);
  let won = false;
  const done = (api) => {
    if (won || Math.abs(L.value) < 0.12) return;
    won = true;
    api.flag('joint', 1);
    joy(api, 'joint', { sanity: 6 });
    api.sfx('perfect');
    api.toast('Three pieces in your hands. Now put it back before somebody comes.', 3);
  };
  const stuck = (h, max, ok, word) => ({
    on: {
      change: (v, q, api) => {
        if (!ok() && Math.abs(v) > max) {
          q.set(Math.sign(v) * max);
          if (performance.now() - (q.said ?? 0) > 2600) {
            q.said = performance.now();
            ctx.hands.sound('wood', at, 0.5, 0.8);
            api.toast(word, 2);
          }
        }
        h(v, api);
      },
    },
  });
  ctx.slider({
    mesh: key,
    axis: 'z',
    min: 0,
    max: 0.34,
    mass: 1,
    name: 'The dark one',
    on: {
      change: (v) => {
        free.key = v;
      },
    },
  });
  ctx.slider({
    mesh: short,
    axis: 'y',
    min: 0,
    max: 0.14,
    mass: 1,
    name: 'The short one',
    ...stuck(
      (v) => (free.short = v),
      0.004,
      () => free.key > 0.26,
      'It holds. Something goes through it.',
    ),
  });
  const L = ctx.slider({
    mesh: long,
    axis: 'x',
    min: -0.3,
    max: 0.3,
    value: 0,
    mass: 1.2,
    name: 'The long one',
    ...stuck(
      (_v, api) => done(api),
      0.006,
      () => free.key > 0.26 && free.short > 0.09,
      'Nothing. It has held for longer than you have been alive.',
    ),
  });
}

/** A stone lion one strokes on the nose. */
export function lion(ctx, { at, h }) {
  let m = 0;
  strokes(ctx, {
    r: 0.24,
    near: 1.6,
    at: () => V(at[0], at[1], at[2]),
    tail: () => V(0, -1, 0),
    on: (d) => {
      const m0 = m;
      m += d;
      if (Math.floor(m / 0.12) !== Math.floor(m0 / 0.12)) ctx.hands.sound('rub', at, 0.4, 0.8);
      if (m0 < 0.5 && m >= 0.5) {
        const api = globalThis.__leme?.api;
        joy(api, 'lion', { sanity: 4 });
        api.toast(
          api.S.day >= 3
            ? 'Cold, smooth at the nose. Many people had a crit before you.'
            : 'The nose is shiny. Everybody does it, nobody admits it.',
          3,
        );
      }
      if (m > 3) m = 0;
    },
  });
  void h;
}
