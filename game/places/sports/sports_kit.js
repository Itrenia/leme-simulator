// Shared by the sports, the toys outside and the street: aiming by pulling back, arms that reach, a line of score, people who run, and joy that wears off within a day.
import * as T from '../../engine/three.module.min.js';
import { V, clamp } from '../../engine/kit.js';
import * as ui from '../../engine/ui.js';
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ease = (k, dt) => 1 - Math.exp(-k * dt),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  rand = (a, b) => a + Math.random() * (b - a);
const mode = () => document.documentElement.dataset.mode;

// ---------------------------------------------------------------- joy: the first time today counts, the second a little, the fourth nothing
const LEFT = [1, 0.45, 0.2, 0];
/** Gives o = { sanity, energy, cash } for the act `id`. What one pays for with money is never cut. Returns the share that was given. */
export function joy(api, id, o, once = {}) {
  const S = api.S,
    d = S.week * 10 + S.day;
  let j = api.flag('joy');
  if (!j || j.d !== d) j = { d, c: {} };
  if (once.k === undefined) {
    const n = j.c[id] ?? 0;
    once.k = LEFT[Math.min(n, 3)];
    if ((o.sanity > 0 || o.energy > 0) && !(o.cash < 0)) {
      j.c[id] = n + 1;
      api.flag('joy', j);
    } else once.k = undefined;
  }
  const k = o.cash < 0 ? 1 : (once.k ?? 1),
    q = { ...o };
  for (const n of ['sanity', 'energy']) if (q[n] > 0) q[n] = Math.round(q[n] * k * 2) / 2;
  api.fx(q);
  return k;
}
/** spot and person as in ctx, but what they give wears off. */
export function tame(ctx) {
  const shell = (api, id) => {
    const once = {};
    return Object.create(api, { fx: { value: (o) => joy(api, id, o, once) } });
  };
  return {
    spot: (o) => {
      if (!o.act && o.fx) {
        const { fx, min, say, ...q } = o;
        o = {
          ...q,
          act: async (api) => {
            api.sfx('tick');
            if (min) await api.fade(() => api.pass(min, false));
            api.fx(fx);
            if (say) api.toast(Array.isArray(say) ? pick(say) : say, 4.5);
          },
        };
      }
      const f = o.act;
      ctx.spot(f ? { ...o, act: (api) => f(shell(api, o.id)) } : o);
      return ctx.spots.at(-1);
    },
    person: (o) => {
      const f = o.talk;
      ctx.person(f ? { ...o, talk: (api) => f(shell(api, 'p:' + (o.name ?? o.look))) } : o);
      return ctx.people.at(-1);
    },
  };
}

// ---------------------------------------------------------------- one line of score that stays while one plays
export function pill() {
  let n = null,
    last = '';
  const span = ui.el('span', {}, '');
  return {
    set(text, icon = 'hand') {
      if (!n) {
        n = ui.el('p', { class: 'u-toast', role: 'status' }, ui.icon(icon), span);
      }
      if (!n.isConnected) document.getElementById('toasts')?.prepend(n);
      if (text !== last) span.textContent = last = text;
    },
    off() {
      n?.remove();
    },
  };
}

// ---------------------------------------------------------------- fingers and mouse: who asks first gets them
/** hub(ctx).claim((e) => handler | null): handler = { move(dx, dy, e), up(tap, e, q), cancel() }. Runs before hands.js and before looking round. */
export function hub(ctx) {
  if (ctx.hub) return ctx.hub;
  const cv = document.getElementById('view'),
    L = [],
    on = new Map();
  if (!cv) return (ctx.hub = { claim() {}, on });
  const free = () => mode() === 'walk';
  cv.addEventListener(
    'pointerdown',
    (e) => {
      if (!free() || e.button > 0) return;
      for (const c of L) {
        const h = c(e);
        if (!h) continue;
        on.set(e.pointerId, { h, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, far: 0, t: performance.now(), trail: [] });
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          /* gone already */
        }
        e.stopImmediatePropagation();
        return;
      }
    },
    true,
  );
  cv.addEventListener(
    'pointermove',
    (e) => {
      const q = on.get(e.pointerId);
      if (!q) return;
      e.stopImmediatePropagation();
      const dx = e.clientX - q.x,
        dy = e.clientY - q.y;
      q.x = e.clientX;
      q.y = e.clientY;
      q.far = Math.max(q.far, Math.hypot(q.x - q.x0, q.y - q.y0));
      const now = performance.now();
      q.trail.push([now, q.x, q.y]);
      while (q.trail.length > 2 && now - q.trail[0][0] > 90) q.trail.shift();
      q.h.move?.(dx, dy, e, q);
    },
    true,
  );
  const end = (e) => {
    const q = on.get(e.pointerId);
    if (!q) return;
    on.delete(e.pointerId);
    if (e.type !== 'lostpointercapture') e.stopImmediatePropagation();
    const a = q.trail[0],
      b = q.trail.at(-1),
      s = a && b && b[0] > a[0] ? (b[0] - a[0]) / 1000 : 1;
    q.vx = a && b && performance.now() - b[0] < 80 ? (b[1] - a[1]) / s : 0;
    q.vy = a && b && performance.now() - b[0] < 80 ? (b[2] - a[2]) / s : 0;
    if (e.type === 'pointerup' && free()) q.h.up?.(q.far < 10 && performance.now() - q.t < 350, e, q);
    else q.h.cancel?.();
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, end, true);
  return (ctx.hub = {
    on,
    claim(f, first = false) {
      first ? L.unshift(f) : L.push(f);
      return f;
    },
    /** The thumb that walks belongs to the stick. */ stick: (e) =>
      e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 === (ui.settings.hand !== 'left'),
    /** World point to screen pixels: [x, y, in front]. */ px: (p) => {
      const c = cam(ctx);
      tv.copy(p).project(c);
      return [(tv.x / 2 + 0.5) * innerWidth, (0.5 - tv.y / 2) * innerHeight, tv.z < 1];
    },
  });
}
const tv = V(0, 0, 0);
let camera = null;
const cam = () => (camera ??= globalThis.__leme?.camera);

// ---------------------------------------------------------------- pull back, see the arc, let go
let dots = null,
  armed = null;
const G9 = 9.8,
  DOTS = 22;
/** o = { ready(): bool, from(): Vector3, solve(k, yaw): Vector3 of speed, show: share of the way that is drawn, g: gravity, fire(v, k), hint, near(e)?: only presses here }. */
export function aim(ctx, o) {
  const H = hub(ctx),
    P = () => ctx.hands?.ear?.() ?? { x: 0, y: 0, z: 0, h: 0 };
  if (!dots) {
    dots = new T.InstancedMesh(
      new T.SphereGeometry(0.045, 12, 8),
      new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.92, depthWrite: false }),
      DOTS,
    );
    dots.frustumCulled = false;
    dots.visible = false;
    dots.userData.live = true;
    dots.renderOrder = 6;
    ctx.scene.add(dots);
    const m = new T.Matrix4();
    ctx.update(() => {
      const a = armed;
      dots.visible = !!a && a.k > 0.04;
      if (!dots.visible) return;
      const v = a.o.solve(a.k, a.yaw()),
        p = a.o.from(),
        g = a.o.g ?? G9,
        T1 =
          ((v.y + Math.sqrt(Math.max(0.01, v.y * v.y + 2 * g * Math.max(0.05, p.y - (a.o.ground?.() ?? P().y))))) / g) * (a.o.show ?? 0.7);
      for (let i = 0; i < DOTS; i++) {
        const t = ((i + 1) / DOTS) * T1,
          s = 1.25 - (i / DOTS) * 0.75;
        m.makeScale(s, s, s).setPosition(p.x + v.x * t, p.y + v.y * t - (g * t * t) / 2, p.z + v.z * t);
        dots.setMatrixAt(i, m);
      }
      dots.instanceMatrix.needsUpdate = true;
    });
    addEventListener('blur', () => (armed = null));
  }
  const me = { o, k: 0, key: -1, yaw: () => ctx.eye?.yaw ?? P().h },
    off = () => {
      if (armed === me) armed = null;
      me.k = 0;
      me.key = -1;
      o.aiming?.(false);
    };
  const go = () => {
    const k = me.k,
      v = o.solve(k, me.yaw());
    off();
    if (k > 0.07) {
      P().h = me.yaw();
      o.fire(v, k);
    } else if (o.hint && !me.told) {
      me.told = 1;
      ui.toast(o.hint, 3);
    }
  };
  H.claim((e) => {
    if (H.stick(e) || armed || ctx.game?.still || !o.ready() || (o.near && !o.near(e))) return null;
    armed = me;
    me.k = 0;
    o.aiming?.(true);
    return {
      move: (dx, dy, _e, q) => {
        if (ctx.eye) ctx.eye.yaw -= dx * 0.0024 * ui.settings.look;
        P().h = me.yaw();
        me.k = clamp((Math.abs(q.y - q.y0) - 6) / (Math.min(innerHeight, 720) * 0.3), 0, 1);
      },
      up: go,
      cancel: off,
    };
  });
  addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'KeyQ' || mode() !== 'walk' || ctx.game?.still || !o.ready()) return;
      e.stopImmediatePropagation();
      if (e.repeat || armed) return;
      armed = me;
      me.key = 0;
      o.aiming?.(true);
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'KeyQ' && me.key >= 0) {
        e.stopImmediatePropagation();
        go();
      }
    },
    true,
  );
  ctx.update((dt) => {
    if (armed === me && me.key >= 0) {
      me.key += dt;
      const u = (me.key / 1.15) % 2;
      me.k = u < 1 ? u : 2 - u;
      P().h = me.yaw();
    }
    if (armed === me && !o.ready()) off();
  });
  me.off = off;
  return me;
}
export const aiming = () => armed;

// ---------------------------------------------------------------- arms and legs to a point in the world, for any body with bones u0 e0 h0 (right) u1 e1 h1 (left), t k f for legs
const BN = new WeakMap(),
  a0 = V(0, 0, 0),
  a1 = V(0, 0, 0),
  a2 = V(0, 0, 0),
  k0 = V(0, 0, 0),
  d1 = V(0, 0, 0),
  d2 = V(0, 0, 0),
  po = V(0, 0, 0),
  q0 = new T.Quaternion(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion();
export function bonesOf(g) {
  let b = BN.get(g);
  if (!b) {
    b = {};
    g.traverse((n) => {
      if (n.isBone || n.type === 'Bone') b[n.name] ??= n;
    });
    BN.set(g, b);
  }
  return b;
}
/** Bends limb (names of three joints) of body g so that its end comes to `to`; pole = where the elbow or knee points. */
export function reach(g, names, to, w = 1, pole = null) {
  const b = bonesOf(g),
    [A, B, C] = names.map((n) => b[n]);
  if (!A || !B || !C || w <= 0) return false;
  A.updateWorldMatrix(true, false);
  B.updateWorldMatrix(false, false);
  C.updateWorldMatrix(false, false);
  a0.setFromMatrixPosition(A.matrixWorld);
  a1.setFromMatrixPosition(B.matrixWorld);
  a2.setFromMatrixPosition(C.matrixWorld);
  const l = a0.distanceTo(a1),
    m = a1.distanceTo(a2);
  k0.subVectors(to, a0);
  const d = clamp(k0.length(), Math.abs(l - m) + 0.02, l + m - 0.003);
  k0.normalize();
  po.copy(pole ?? d1.set(0, -1, 0));
  po.addScaledVector(k0, -po.dot(k0));
  if (po.lengthSq() < 1e-4) po.set(k0.y, -k0.x, 0.01);
  po.normalize();
  const cs = clamp((l * l + d * d - m * m) / (2 * l * d), -1, 1),
    sn = Math.sqrt(1 - cs * cs);
  d2.copy(k0).multiplyScalar(cs).addScaledVector(po, sn);
  d1.subVectors(a1, a0).normalize();
  q0.setFromUnitVectors(d1, d2);
  A.parent.getWorldQuaternion(q1);
  A.getWorldQuaternion(q2).premultiply(q0).premultiply(q1.invert());
  A.quaternion.slerp(q2, w);
  A.updateMatrix();
  A.updateWorldMatrix(false, false);
  B.updateWorldMatrix(false, false);
  C.updateWorldMatrix(false, false);
  a1.setFromMatrixPosition(B.matrixWorld);
  a2.setFromMatrixPosition(C.matrixWorld);
  d1.subVectors(a2, a1).normalize();
  d2.copy(a0).addScaledVector(k0, d).sub(a1).normalize();
  q0.setFromUnitVectors(d1, d2);
  B.parent.getWorldQuaternion(q1);
  B.getWorldQuaternion(q2).premultiply(q0).premultiply(q1.invert());
  B.quaternion.slerp(q2, w);
  B.updateMatrix();
  return true;
}
export const ARM = [
    ['u0', 'e0', 'h0'],
    ['u1', 'e1', 'h1'],
  ],
  LEG = [
    ['t0', 'k0', 'f0'],
    ['t1', 'k1', 'f1'],
  ];
/** Puts a mesh into the hand of somebody; it goes with the body. */
export function inHand(g, mesh, j = 0) {
  const h = bonesOf(g)['h' + j];
  if (h && mesh.parent !== h) h.add(mesh);
  return !!h;
}

// ---------------------------------------------------------------- people who run
/** One step of f towards x, z at speed v; keeps out of walls. Gives the speed for the legs. */
export function run(ctx, f, x, z, v, dt, stopAt = 0.25) {
  const dx = x - f.x,
    dz = z - f.z,
    d = Math.hypot(dx, dz);
  if (d < stopAt) return 0;
  const s = Math.min(v, d * 4) * dt,
    o = { x: f.x + (dx / d) * s, z: f.z + (dz / d) * s };
  ctx.pushOut(o, f.y, 0.3);
  f.x = o.x;
  f.z = o.z;
  f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 9);
  return Math.min(v, d * 4);
}
export const face = (f, x, z, dt, k = 8) => (f.h += wrap(Math.atan2(x - f.x, z - f.z) - f.h) * Math.min(1, dt * k));
export const act = (f, pose, t = 0.6) => {
  f.rp = pose;
  f.rt = t;
};
/** Words over somebody's head for a moment. */
export function say(ctx, f, text, pose = f.o.pose, t = 1.6) {
  if (f.p) globalThis.__leme?.react?.(f, pose, text, t);
}
/** The player as main.js keeps it. */
export const me = (ctx) => ctx.hands?.ear?.();
export { ui };

// ---------------------------------------------------------------- drops of water: one pool of them for everybody
let DR = null; /** spray(ctx, [x, y, z], n, { up, out, size, dir: [x, z] }) */
export function spray(ctx, p, n = 12, o = {}) {
  if (!DR) {
    const N = ctx.low ? 70 : 220,
      m = new T.InstancedMesh(
        new T.IcosahedronGeometry(0.018, 1),
        new T.MeshStandardMaterial({
          color: '#dff1f5',
          roughness: 0.1,
          metalness: 0.1,
          transparent: true,
          opacity: 0.75,
          emissive: '#9fc3cc',
          emissiveIntensity: 0.25,
        }),
        N,
      ),
      L = Array.from({ length: N }, () => ({ t: 0 })),
      M = new T.Matrix4();
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.userData.live = true;
    m.visible = false;
    ctx.scene.add(m);
    DR = { L, i: 0, n: 0 };
    ctx.update((dt) => {
      if (!DR.n) {
        m.visible = false;
        return;
      }
      m.visible = true;
      let k = 0;
      for (const d of L) {
        if (d.t <= 0) continue;
        d.t -= dt;
        d.vy -= 9.8 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        if (d.y < d.g) d.t = 0;
        const s = d.s * Math.min(1, d.t * 6);
        if (d.t > 0) {
          M.makeScale(s, s * (1 + Math.min(2, Math.abs(d.vy) * 0.25)), s).setPosition(d.x, d.y, d.z);
          m.setMatrixAt(k++, M);
        }
      }
      m.count = k;
      DR.n = k;
      m.instanceMatrix.needsUpdate = true;
    });
  }
  const { up = 2.2, out = 1, size = 1, dir = null, life = 1.1, ground = p[1] - 0.02 } = o;
  if (ctx.low) n = Math.ceil(n * 0.5);
  for (let i = 0; i < n; i++) {
    const d = DR.L[(DR.i = (DR.i + 1) % DR.L.length)],
      a = Math.random() * 6.28,
      r = Math.random() * out;
    Object.assign(d, {
      x: p[0],
      y: p[1],
      z: p[2],
      vx: Math.cos(a) * r + (dir ? dir[0] * rand(0.8, 1.15) : 0),
      vz: Math.sin(a) * r + (dir ? dir[1] * rand(0.8, 1.15) : 0),
      vy: up * rand(0.5, 1.1),
      t: life * rand(0.7, 1.2),
      s: size * rand(0.6, 1.5),
      g: ground,
    });
  }
  DR.n = Math.max(1, DR.n);
}
/** Adds something that is done to the player's figure after every frame of walking. */
export function figs(ctx) {
  if (!ctx.figs2) {
    ctx.figs ??= [];
    ctx.figs2 = true;
    ctx.figure = (l, dt) => {
      for (const f of ctx.figs) f(l, dt);
    };
    ctx.kitReach = (g, j, p, w) => reach(g, ARM[j], p, w);
  }
  return ctx.figs;
}
/** For ctx.seat({ when }): nobody sits there already. */
export const vacant = (ctx, x, z) => () => !ctx.people.some((o) => o.body?.p?.sit && Math.hypot(o.body.x - x, o.body.z - z) < 0.5);
