// Things are handled, not pressed. ctx.thing slot hinge slider knob button surface pushable seat pour. How to use them: docs/HANDS.md
// Everything is found through a grid, asleep until touched, and drawn by its own mesh. Rigid bodies: hands_phys.js. Sounds: hands_sound.js.
import { twin } from './kit.js';
import * as T from './three.module.min.js';
import { Body, collide, step, GAP } from './hands_phys.js';
import { createSounds, STUFF } from './hands_sound.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  hypot = Math.hypot,
  ease = (k, dt) => 1 - Math.exp(-k * dt),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  sm = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
const CELL = 4,
  REACH = 2.8,
  UP = V(0, 1, 0),
  gk = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
const vec = (a, d) =>
  typeof a === 'function'
    ? vec(a(), d)
    : a?.isVector3
      ? a.clone()
      : a && Number.isFinite(a.x) && Number.isFinite(a.z)
        ? V(a.x, a.y || 0, a.z)
        : Array.isArray(a)
          ? V(+a[0] || 0, +a[1] || 0, +a[2] || 0)
          : d;
const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] };
const VERB = {
  thing: 'take',
  slot: 'put here',
  hinge: 'pull',
  slider: 'pull',
  knob: 'turn',
  button: 'press',
  surface: 'draw',
  pushable: 'grip',
  seat: 'sit',
};

export function attach(ctx) {
  const { scene, low } = ctx,
    MAXAWAKE = low ? 12 : 40,
    all = new Set(),
    grid = new Map(),
    waiting = [],
    awake = new Set(),
    rails = new Set(),
    carts = new Set(),
    cartsAll = new Set(),
    rules = [],
    sources = [],
    vessels = new Set();
  const loose = new Set(); // things that left home
  let host = null,
    P = { x: 0, y: 0, z: 0, h: 0, v: 0 },
    time = 0,
    warned = 0;
  const sound = createSounds(
    () => host?.audio(),
    () => ({ x: P.x, y: P.y + 1.5, z: P.z, yaw: host?.yaw?.() ?? 0 }),
  );
  const api = () => host?.api,
    flag = (k, v) => {
      try {
        return api()?.flag('h:' + k, v);
      } catch {
        return undefined;
      }
    };
  const fire = (h, name, ...a) => {
    const f = typeof h.o.on === 'function' ? (name === 'change' || name === 'press' || name === 'put' ? h.o.on : null) : h.o.on?.[name];
    if (!f) return;
    try {
      const r = f(...a);
      r?.catch?.((e) => warn(e));
    } catch (e) {
      warn(e);
    }
  };
  const warn = (e) => {
    if (warned++ < 12) console.warn('hands:', e?.stack ?? e);
  };

  // ---- what every handled thing has: a middle, a radius, a box to point at
  const put = (h) => {
    const k = gk(h.c.x, h.c.z);
    if (h.cell === k) return;
    if (h.cell !== undefined) {
      const l = grid.get(h.cell);
      const i = l?.indexOf(h) ?? -1;
      if (i >= 0) l.splice(i, 1);
    }
    h.cell = k;
    (grid.get(k) ?? grid.set(k, []).get(k)).push(h);
  };
  function near(x, z, r, f) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
        const l = grid.get((i + 4096) * 8192 + j + 4096);
        if (l) for (let k = l.length - 1; k >= 0; k--) f(l[k]);
      }
  }
  function boxOf(node, out = new T.Box3()) {
    out.makeEmpty();
    const inv = new T.Matrix4(),
      m = new T.Matrix4(),
      b = new T.Box3();
    node.updateWorldMatrix(true, true);
    inv.copy(node.matrixWorld).invert();
    node.traverse((n) => {
      if (!n.geometry || n.userData.hull) return;
      n.geometry.boundingBox ?? n.geometry.computeBoundingBox();
      b.copy(n.geometry.boundingBox);
      if (n !== node) b.applyMatrix4(m.multiplyMatrices(inv, n.matrixWorld));
      out.union(b);
    });
    if (out.isEmpty() || !isFinite(out.min.x + out.max.x)) out.set(V(-0.05, 0, -0.05), V(0.05, 0.1, 0.05));
    return out;
  }
  function measure(h) {
    const m = h.mw;
    h.box.getCenter(h.c).applyMatrix4(m);
    const e = m.elements,
      s = h.box.getSize(V()).multiplyScalar(0.5);
    h.R = Math.max(0.03, hypot(s.x * hypot(e[0], e[1], e[2]), s.y * hypot(e[4], e[5], e[6]), s.z * hypot(e[8], e[9], e[10])));
    put(h);
  }
  /** An instance of an InstancedMesh ({ mesh, index }) is treated like a mesh of its own. */
  function nodeOf(o) {
    const m = o.mesh;
    if (!m) return null;
    if (m.isInstancedMesh && o.index !== undefined) {
      const n = new T.Object3D();
      n.geometry = m.geometry;
      n.material = m.material;
      m.getMatrixAt(o.index, n.matrix);
      n.matrix.decompose(n.position, n.quaternion, n.scale);
      n.userData.inst = [m, o.index];
      n.parent = m;
      return n;
    }
    return m;
  }
  function wrote(node) {
    node.updateMatrix();
    node.updateWorldMatrix(true, true);
    const i = node.userData.inst;
    if (i) {
      i[0].setMatrixAt(i[1], node.matrix);
      i[0].instanceMatrix.needsUpdate = true;
      i[0].frustumCulled = false;
    }
  }
  let N = 0;
  function make(type, o = {}, init) {
    const h = {
      type,
      o,
      id: ++N,
      mesh: o.mesh ?? null,
      node: null,
      value: o.value ?? 0,
      c: V(),
      R: 0.1,
      box: new T.Box3(),
      mw: new T.Matrix4(),
      ready: false,
      gone: false,
      reach: o.reach ?? REACH,
      name: o.name ?? '',
      kind: o.kind ?? '',
      save: o.save,
      set(v) {
        h.value = v;
        return h;
      },
      remove() {
        drop(h);
      },
      get verb() {
        return typeof o.verb === 'function' ? o.verb(h) : o.verb;
      },
    };
    h.init = () => {
      if (h.ready || h.gone) return;
      h.ready = true;
      try {
        if (!o.mesh && !['slot', 'seat', 'pour'].includes(type)) {
          h.gone = true;
          return warn(new Error(`ctx.${type} ${o.name ?? o.kind ?? ''} has no mesh`));
        }
        if (o.mesh && !o.mesh.parent) scene.add(o.mesh);
        h.node = nodeOf(o);
        init(h);
        if (h.gone) return;
        measure(h);
        all.add(h);
      } catch (e) {
        warn(e);
        h.gone = true;
      }
    };
    host ? queueMicrotask(h.init) : waiting.push(h.init);
    return h;
  }
  function drop(h) {
    if (h.gone) return;
    h.gone = true;
    all.delete(h);
    awake.delete(h);
    rails.delete(h);
    carts.delete(h);
    cartsAll.delete(h);
    vessels.delete(h);
    loose.delete(h);
    const l = grid.get(h.cell),
      i = l?.indexOf(h) ?? -1;
    if (i >= 0) l.splice(i, 1);
    if (grab?.h === h) grab = null;
    if (held === h) held = null;
    if (focus === h) setFocus(null);
    if (seat === h) stand();
    if (h.slot?.thing === h) emptied(h.slot, h);
    try {
      h.gather?.();
      h.node?.userData?.inst ? (h.node.scale.setScalar(1e-5), wrote(h.node)) : h.node?.removeFromParent?.();
    } catch {
      /* fine */
    }
    if (h.solid) ctx.moveSolid(h.solid, []);
  }
  const worldAxis = (h, a, d) => {
    const o = h.o,
      q = h.node.getWorldQuaternion(new T.Quaternion());
    if (typeof a === 'string' || a === undefined)
      return vec(AX[a ?? d] ?? AX[d])
        .applyQuaternion(q)
        .normalize();
    const v = vec(a, vec(AX[d]));
    if (o.local && h.node.parent) v.transformDirection(h.node.parent.matrixWorld);
    return v.normalize();
  };
  const worldAt = (h, a) => {
    const v = vec(a, null);
    if (!v) return null;
    if (h.o.local && h.node?.parent) h.node.parent.localToWorld(v);
    return v;
  };

  // ================================================================ loose things
  const SHAPES = { ball: 'ball', sphere: 'ball', cyl: 'cyl', cylinder: 'cyl', box: 'box' };
  ctx.thing = (o = {}) =>
    make('thing', o, (h) => {
      const n = h.node;
      if (!n) throw new Error('thing needs a mesh');
      const b = boxOf(n, h.box),
        at = worldAt(h, o.at);
      if (at) {
        n.updateWorldMatrix(true, false);
        const q = n.parent.getWorldQuaternion(new T.Quaternion()).invert(),
          yaw = typeof o.r === 'number' ? new T.Quaternion().setFromAxisAngle(UP, o.r) : null;
        if (yaw) n.quaternion.copy(q).multiply(yaw);
        else if (o.r === undefined && n.parent !== scene && !o.keep && !n.userData.inst) {
          /* keeps how it is turned */
        }
        n.position.copy(n.parent.worldToLocal(at.clone()));
        wrote(n);
      }
      h.mw = n.matrixWorld;
      const s = n.getWorldScale(V()),
        sz = b.getSize(V()).multiply(s);
      if (Array.isArray(o.size)) sz.set(o.size[0] || sz.x, o.size[1] || sz.y, o.size[2] || o.size[0] || sz.z);
      const shape = SHAPES[o.shape] ?? 'box';
      h.size = [sz.x, sz.y, sz.z];
      h.mass = Math.max(0.02, o.mass ?? clamp(sz.x * sz.y * sz.z * 300, 0.05, 40));
      h.stuff = o.stuff ?? STUFF[h.kind] ?? (shape === 'ball' ? 'rubber' : 'wood');
      const B = (h.body = new Body(shape, sz.multiplyScalar(0.5).clampScalar(0.004, 5), h.mass));
      B.of = h;
      B.e = clamp(o.bounce ?? (shape === 'ball' ? 0.62 : h.stuff === 'rubber' ? 0.4 : 0.12), 0, 0.9);
      B.mu = o.grip ?? (h.stuff === 'rubber' ? 0.9 : h.stuff === 'paper' || h.stuff === 'cloth' ? 0.7 : 0.5);
      B.drag = o.drag ?? (h.stuff === 'paper' && h.mass < 0.05 ? 1.2 : 0.02);
      if (o.roll) B.roll = o.roll;
      h.off = b.getCenter(V()).multiply(s);
      readBody(h);
      h.home = { p: B.p.clone(), q: B.q.clone(), slot: null };
      h.riders = null;
      h.held = false;
      h.mode = '';
      h.still = 0;
      Object.assign(h, {
        wake: () => wake(h),
        sleep: () => sleep(h),
        throw: (v) => {
          const w = vec(v, V());
          free(h);
          wake(h);
          B.v.copy(w);
        },
        home_: h.home,
        goHome: () => goHome(h),
        putIn: (s) => putIn(h, s),
      });
      Object.defineProperty(h, 'at', { get: () => B.p });
      Object.defineProperty(h, 'value', {
        get: () => h.level ?? 0,
        set: (v) => {
          if (typeof v === 'number') setLevel(h, v);
        },
      });
      h.set = (v) => {
        if (typeof v === 'number') setLevel(h, v);
        else if (vec(v, null)) {
          free(h);
          B.p.copy(vec(v)).y += bottom(h);
          B.v.set(0, 0, 0);
          B.w.set(0, 0, 0);
          wake(h);
          write(h);
        }
        return h;
      };
      if (o.level !== undefined || o.liquid) {
        h.color = typeof o.liquid === 'string' ? o.liquid : undefined;
        h.level = o.level ?? 0;
      }
      if (rules.length) vessel(h);
      let s0 = h.save ? flag(h.save) : null;
      if (s0 && Array.isArray(s0) && s0.every(isFinite) && s0.length === 7) {
        B.p.fromArray(s0);
        B.q.fromArray(s0, 3).normalize();
        B.axes();
        solo(h);
        write(h);
      }
      if (o.slot) later(() => o.slot.type === 'slot' && !o.slot.full && putIn(h, o.slot, true));
      if (o.awake) wake(h);
      h.nearest = Math.max(12, Math.min(60, Math.max(...h.size) * 90));
      if (n.parent === scene && !n.userData.inst) own.push(h);
    });
  const own = [],
    later = (f) => (host?.started ? f() : waiting.push(f)),
    bottom = (h) => h.body.axes().up;
  function readBody(h) {
    const B = h.body;
    h.node.updateWorldMatrix(true, false);
    h.node.getWorldQuaternion(B.q);
    B.p.copy(h.off).applyQuaternion(B.q);
    B.p.add(tmp.setFromMatrixPosition(h.node.matrixWorld));
    B.axes();
  }
  const tmp = V(),
    tmp2 = V(),
    tmp3 = V(),
    tq = new T.Quaternion(),
    tq2 = new T.Quaternion(),
    tm = new T.Matrix4();
  /** Takes it out of its group (or its instance) so that it can go anywhere. */
  function solo(h) {
    const n = h.node;
    if (h.solo) return;
    h.solo = true;
    loose.add(h);
    const i = n.userData.inst;
    h.was = { parent: n.parent, p: n.position.clone(), q: n.quaternion.clone(), s: n.scale.clone(), inst: i };
    if (i) {
      const m = new T.Mesh(i[0].geometry, i[0].material);
      if (i[0].instanceColor) {
        const c = new T.Color();
        i[0].getColorAt(i[1], c);
        m.material = twin(i[0].material);
        m.material.color?.multiply(c);
      }
      i[0].updateWorldMatrix(true, false);
      tm.multiplyMatrices(i[0].matrixWorld, n.matrix).decompose(m.position, m.quaternion, m.scale);
      m.castShadow = i[0].castShadow;
      m.receiveShadow = true;
      const z = n.scale.clone();
      n.scale.setScalar(1e-5);
      n.updateMatrix();
      i[0].setMatrixAt(i[1], n.matrix);
      i[0].instanceMatrix.needsUpdate = true;
      n.scale.copy(z);
      scene.add(m);
      h.proxy = n;
      h.node = m;
      h.mesh = m;
      h.mw = m.matrixWorld;
      m.updateMatrixWorld(true);
    } else if (n.parent !== scene) scene.attach(n);
    if (!own.includes(h)) own.push(h);
  }
  function write(h) {
    const n = h.node,
      B = h.body;
    n.quaternion.copy(B.q);
    n.position.copy(h.off).applyQuaternion(B.q).negate().add(B.p);
    n.updateMatrix();
    n.updateMatrixWorld(true);
    h.c.copy(B.p);
    put(h);
    if (h.riders) carryRiders(h, B.p, B.q, B.v);
    if (h.liquid) h.liquid.visible = (h.level ?? 0) > 0.02;
  }
  const wake = (h) => {
    if (h.gone || !h.ready) return;
    if (h.carrier) free(h);
    if (h.held || h.mode === 'place') return;
    if (!awake.has(h)) {
      if (awake.size >= MAXAWAKE) {
        let o = null;
        for (const q of awake) if (!q.held && (!o || q.body.v.lengthSq() < o.body.v.lengthSq())) o = q;
        if (o) settle(o);
      }
      solo(h);
      awake.add(h);
      h.body.awake = true;
      h.body.calm = 0;
      h.age = 0;
    } else h.body.calm = 0;
  };
  const sleep = (h) => {
    awake.delete(h);
    h.body.awake = false;
    h.body.v.set(0, 0, 0);
    h.body.w.set(0, 0, 0);
    h.still = 0;
  };
  /** To rest at once, wherever it is: under it something carries it. */
  function settle(h) {
    const B = h.body,
      s = support(B.p.x, B.p.z, B.p.y + 0.02, h);
    if (B.p.y - B.up > s + 0.02) {
      B.p.y = s + B.up;
      write(h);
    }
    sleep(h);
    keep(h);
  }
  const keep = (h) => {
    if (h.save) {
      const B = h.body;
      flag(
        h.save,
        [...B.p.toArray(), ...B.q.toArray()].map((x) => Math.round(x * 1e4) / 1e4),
      );
    }
  };
  function free(h) {
    if (h.slot) {
      const s = h.slot;
      h.slot = null;
      emptied(s, h);
    }
    if (h.carrier) {
      h.carrier.riders = h.carrier.riders?.filter((r) => r.t !== h) ?? null;
      h.carrier = null;
    }
  }
  function wakeAround(h, pad = 0.03) {
    const B = h.body,
      r = B.R + pad;
    near(B.p.x, B.p.z, r + 0.4, (q) => {
      if (q.type !== 'thing' || q === h || q.held || q.slot || q.carrier || awake.has(q) || !q.ready) return;
      if (q.body.p.distanceTo(B.p) < r + q.body.R && q.body.p.y > B.p.y - 0.02) wake(q);
    });
  }
  function goHome(h) {
    free(h);
    if (held === h) held = null;
    const B = h.body,
      w = h.was;
    h.held = false;
    h.mode = '';
    h.spill = 0;
    sleep(h);
    B.p.copy(h.home.p);
    B.q.copy(h.home.q);
    B.axes();
    if (h.proxy && w) {
      h.node.removeFromParent();
      h.node = h.proxy;
      h.proxy = null;
      h.node.position.copy(w.p);
      h.node.quaternion.copy(w.q);
      h.node.scale.copy(w.s);
      wrote(h.node);
      h.mw = h.node.matrixWorld;
      h.mesh = h.o.mesh;
      h.c.copy(B.p);
      put(h);
    } else if (w && w.parent && w.parent !== scene) {
      w.parent.add(h.node);
      h.node.position.copy(w.p);
      h.node.quaternion.copy(w.q);
      h.node.scale.copy(w.s);
      h.node.updateMatrixWorld(true);
      h.c.copy(B.p);
      put(h);
    } else write(h);
    h.solo = false;
    loose.delete(h);
    if (h.home.level !== undefined) setLevel(h, h.home.level);
    if (h.home.slot && !h.home.slot.full) putIn(h, h.home.slot, true);
    if (h.save) flag(h.save, 0);
  }

  // ---- things that lie on a tray, in a drawer, on a trolley go along
  function collect(h, m, isIn) {
    const L = [];
    const inv = tq.copy(m.q).invert().clone();
    near(m.p.x, m.p.z, h.R + 1, (q) => {
      if (q === h || q.type !== 'thing' || q.held || q.carrier || q.slot || q.gone || q.body.v.lengthSq() > 0.09) return;
      if (isIn(q)) L.push(q);
    });
    const add = (q) => {
      solo(q);
      sleep(q);
      q.carrier = h;
      const r = { t: q, p: q.body.p.clone().sub(m.p).applyQuaternion(inv), q: inv.clone().multiply(q.body.q) };
      (h.riders ??= []).push(r);
      near(q.body.p.x, q.body.p.z, q.body.R + 0.4, (u) => {
        if (u.type === 'thing' && u !== h && !u.held && !u.carrier && !u.slot && ontop(u.body, q.body)) add(u);
      });
    };
    L.forEach((q) => !q.carrier && add(q));
    return h.riders;
  }
  const ontop = (a, b) => {
    const y = a.p.y - a.axes().up - (b.p.y + b.axes().up);
    if (Math.abs(y) > 0.025) return false;
    b.local(a.p, tmp3);
    return Math.abs(tmp3.x) < b.h.x + 0.01 && Math.abs(tmp3.z) < b.h.z + 0.01;
  };
  function carryRiders(h, p, q, v) {
    for (const r of h.riders) {
      const B = r.t.body;
      B.p.copy(r.p).applyQuaternion(q).add(p);
      B.q.copy(q).multiply(r.q);
      B.axes();
      if (v) B.v.copy(v);
      write(r.t);
    }
  }
  function letRiders(h, dyn) {
    const L = h.riders;
    h.riders = null;
    L?.forEach(({ t }) => {
      const v = t.body.v.clone();
      t.carrier = null;
      if (dyn) {
        wake(t);
        t.body.v.copy(v);
      } else {
        sleep(t);
        keep(t);
      }
    });
  }

  // ---- what carries: floors, solids with a top, other things
  let supHit = null;
  const polyIn = (p, x, z) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[i],
        [d, e] = p[j];
      if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c;
    }
    return c;
  };
  function floorY(x, z, y) {
    let h = 0;
    for (const f of ctx.floors)
      if (f.y > h && f.y <= y + 0.03 && x > f.b[0] && x < f.b[1] && z > f.b[2] && z < f.b[3] && polyIn(f.poly, x, z)) h = f.y;
    return h;
  }
  function rampAt(x, z, y, out) {
    let h = -1e9;
    for (const r of ctx.ramps) {
      const dx = r.b[0] - r.a[0],
        dz = r.b[2] - r.a[2],
        L = dx * dx + dz * dz,
        t = ((x - r.a[0]) * dx + (z - r.a[2]) * dz) / L;
      if (t < 0 || t > 1 || Math.abs((x - r.a[0]) * dz - (z - r.a[2]) * dx) / Math.sqrt(L) > r.w / 2) continue;
      const q = r.a[1] + (r.b[1] - r.a[1]) * t;
      if (q <= y + 0.3 && q > h) {
        h = q;
        const s = (r.b[1] - r.a[1]) / L;
        out?.set(-dx * s, 1, -dz * s).normalize();
      }
    }
    return h;
  }
  function support(x, z, y, skip = null, things = true) {
    let h = Math.max(floorY(x, z, y), rampAt(x, z, y));
    supHit = null;
    for (const s of ctx.solidsAt(x, z))
      if (s.y1 <= y && s.y1 > h && x > s.b[0] && x < s.b[1] && z > s.b[2] && z < s.b[3] && polyIn(s.poly, x, z)) h = s.y1;
    if (things)
      near(x, z, 0.6, (q) => {
        if (q === skip || q.gone) return;
        const B = q.type === 'thing' && !q.held && q.carrier !== skip ? q.body : q.type === 'pushable' ? q.body : null;
        if (!B || (skip && q.carrier && q.carrier === skip.carrier && skip.carrier)) return;
        const t = B.p.y + B.up;
        if (t > y || t <= h) return;
        if (hypot(x - B.p.x, z - B.p.z) > B.R) return;
        B.local(tmp3.set(x, B.p.y, z), tmp3);
        if (
          B.shape === 'box'
            ? Math.abs(tmp3.x) < B.h.x && Math.abs(tmp3.z) < B.h.z + (Math.abs(B.ax[1].y) < 0.7 ? 1 : 0)
            : hypot(tmp3.x, tmp3.z) < B.r
        ) {
          h = t;
          supHit = q;
        }
      });
    return h;
  }

  // ---- fixed shapes near a body, kept for as long as it stays there
  function shapeOf(s) {
    if (s.shape !== undefined && s.shape !== null) return s.shape;
    const p = s.poly,
      y0 = Math.max(s.y0, s.y1 - 4),
      hy = (s.y1 - y0) / 2,
      cy = (s.y1 + y0) / 2;
    let B = false;
    if (hy > 0.001) {
      if (p.length === 4) {
        const ux = p[1][0] - p[0][0],
          uz = p[1][1] - p[0][1],
          vx = p[2][0] - p[1][0],
          vz = p[2][1] - p[1][1],
          a = hypot(ux, uz),
          b = hypot(vx, vz);
        if (a > 1e-3 && b > 1e-3 && Math.abs(ux * vx + uz * vz) / (a * b) < 0.06) {
          B = new Body('box', V(a / 2, hy, b / 2));
          B.p.set((p[0][0] + p[2][0]) / 2, cy, (p[0][1] + p[2][1]) / 2);
          B.q.setFromAxisAngle(UP, Math.atan2(-uz, ux));
        }
      } else if (p.length >= 7) {
        let x = 0,
          z = 0;
        for (const q of p) {
          x += q[0] / p.length;
          z += q[1] / p.length;
        }
        const r = p.map((q) => hypot(q[0] - x, q[1] - z)),
          m = Math.max(...r);
        if (Math.min(...r) > m * 0.93) {
          B = new Body('cyl', V(m, hy, m));
          B.p.set(x, cy, z);
        }
      }
      if (B) {
        B.axes();
        B.mu = 0.55;
        B.e = 0.3;
      }
    }
    return (s.shape = B);
  }
  function around(h) {
    const B = h.body,
      c = (h.env ??= { p: V(1e9), S: [], F: [], R: false });
    if (c.p.distanceToSquared(B.p) < 0.16 && time < c.t) return c;
    c.p.copy(B.p);
    c.t = time + 0.5;
    const r = B.R + 0.55,
      { x, y, z } = B.p;
    const inB = (b) => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r;
    c.S = [];
    for (const s of ctx.solidsAt(x, z)) if (y + r > s.y0 && y - r < s.y1 && inB(s.b)) c.S.push(s);
    c.F = ctx.floors.filter((f) => f.y < y + r && f.y > y - r - 6 && inB(f.b));
    c.R = ctx.ramps.some((q) => {
      const m = Math.max(q.w, 1) + r;
      return (
        x > Math.min(q.a[0], q.b[0]) - m &&
        x < Math.max(q.a[0], q.b[0]) + m &&
        z > Math.min(q.a[2], q.b[2]) - m &&
        z < Math.max(q.a[2], q.b[2]) + m
      );
    });
    return c;
  }
  const PT = Array.from({ length: 8 }, () => V()),
    nrm = V(),
    pq = V();
  function points(B) {
    const a = B.ax;
    if (B.shape === 'ball') {
      PT[0].copy(B.p).y -= B.r;
      return 1;
    }
    if (B.shape === 'box') {
      for (let i = 0; i < 8; i++)
        PT[i]
          .copy(B.p)
          .addScaledVector(a[0], i & 1 ? B.h.x : -B.h.x)
          .addScaledVector(a[1], i & 2 ? B.h.y : -B.h.y)
          .addScaledVector(a[2], i & 4 ? B.h.z : -B.h.z);
      return 8;
    }
    const c = a[1].y,
      s = c > 0 ? -1 : 1;
    pq.set(0, -1, 0).addScaledVector(a[1], c);
    if (pq.lengthSq() < 4e-4) pq.copy(a[0]);
    else pq.normalize();
    nrm.crossVectors(a[1], pq);
    let n = 0;
    for (let k = 0; k < 6; k++)
      PT[n++]
        .copy(B.p)
        .addScaledVector(a[1], s * B.h.y)
        .addScaledVector(pq, Math.cos(k * 1.0472) * B.r)
        .addScaledVector(nrm, Math.sin(k * 1.0472) * B.r);
    PT[n++]
      .copy(B.p)
      .addScaledVector(a[1], -s * B.h.y)
      .addScaledVector(pq, B.r);
    return n;
  }
  function surroundings(B, add) {
    const h = B.of;
    if (h.mode === 'hand') return;
    const e = around(h),
      n = points(B),
      top = B.p.y + Math.min(0.05, B.h.y);
    for (let i = 0; i < n; i++) {
      const p = PT[i];
      let f = 0;
      for (const q of e.F)
        if (q.y > f && q.y <= top && p.x > q.b[0] && p.x < q.b[1] && p.z > q.b[2] && p.z < q.b[3] && polyIn(q.poly, p.x, p.z)) f = q.y;
      if (p.y < f + GAP) add(0, 1, 0, p, Math.min(0.08, f - p.y), null);
      if (e.R) {
        const y = rampAt(p.x, p.z, B.p.y, nrm);
        if (p.y < y + GAP) add(nrm.x, nrm.y, nrm.z, p, Math.min(0.08, (y - p.y) * nrm.y), null);
      }
    }
    for (const s of e.S) {
      const S = shapeOf(s);
      if (S) {
        if (Math.abs(S.p.x - B.p.x) < S.R + B.R + 0.1) collide(B, S, (x, y, z, p, d) => add(x, y, z, p, Math.min(d, 0.12), S));
      } else walls(B, s, n, add);
    }
    for (const q of h.mates ?? [])
      if (!q.body.awake || q.type === 'pushable') {
        if (q.mode === 'hand' || q.held === 'hand') continue;
        collide(B, q.body, (x, y, z, p, d) => {
          if (q.type === 'thing' && !q.slot && !q.carrier) {
            const v = Math.abs(B.v.x * x + B.v.y * y + B.v.z * z) * B.mass;
            if (v / q.mass > 0.25 || h.held) {
              toWake.add(q);
            }
          }
          add(x, y, z, p, d, q.type === 'pushable' ? q.body : still(q.body));
        });
      }
  }
  const toWake = new Set(),
    STILL = new WeakMap();
  function still(b) {
    let s = STILL.get(b);
    if (!s) {
      s = { im: 0, v: V(), w: V(), id: b.id, mu: b.mu, e: b.e, hit: 0, p: b.p, of: b.of, touch: 0, on: null };
      STILL.set(b, s);
    }
    return s;
  }
  function walls(B, s, n, add) {
    for (let i = 0; i < n; i++) {
      const p = B.shape === 'ball' ? pq.copy(B.p) : PT[i],
        r = B.shape === 'ball' ? B.r : 0;
      if (p.y - r > s.y1 || p.y + r < s.y0) continue;
      const P2 = s.poly;
      let bd = 1e9,
        bx = 0,
        bz = 0;
      for (let k = 0, j = P2.length - 1; k < P2.length; j = k++) {
        const [ax, az] = P2[j],
          [cx, cz] = P2[k],
          dx = cx - ax,
          dz = cz - az,
          t = clamp(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
          d = hypot(p.x - ax - dx * t, p.z - az - dz * t);
        if (d < bd) {
          bd = d;
          bx = ax + dx * t;
          bz = az + dz * t;
        }
      }
      const inn = polyIn(P2, p.x, p.z);
      if (!inn && bd > r) continue;
      const over = s.y1 - (p.y - r);
      if (inn && over < 0.12 + r) {
        add(0, 1, 0, nrm.set(p.x, p.y - r, p.z), over, null);
        continue;
      }
      const l = Math.max(1e-4, bd),
        sg = inn ? 1 : -1;
      add(((bx - p.x) / l) * sg, 0, ((bz - p.z) / l) * sg, nrm.set(bx, p.y, bz), Math.min(0.1, inn ? bd + r : r - bd), null);
    }
  }

  // ---- the bodies that are awake
  const toSleep = [];
  function physics(dt) {
    for (const c of carts) c.body.axes();
    if (!awake.size) return;
    const L = [],
      pairs = [];
    for (const h of awake) {
      L.push(h.body);
      h.mates = [];
      const r = h.body.R + 0.25 + h.body.v.length() * dt;
      near(h.body.p.x, h.body.p.z, r + 1.2, (q) => {
        if (q === h || (q.type !== 'thing' && q.type !== 'pushable') || !q.body || q.gone || q === h.carrier || q.mode === 'place') return;
        if (q.body.p.distanceTo(h.body.p) > r + q.body.R) return;
        h.mates.push(q);
        if (q.type === 'thing' && awake.has(q) && q.id > h.id && !(h.mode === 'hand' || q.mode === 'hand')) pairs.push([h.body, q.body]);
      });
    }
    const n = clamp(Math.ceil(dt * (low ? 90 : 120)), 1, 7),
      d = dt / n;
    for (let i = 0; i < n; i++) {
      steer(d);
      step(L, pairs, d, surroundings);
      if (toWake.size) {
        for (const q of toWake)
          if (!awake.has(q)) {
            wake(q);
            if (awake.has(q)) {
              L.push(q.body);
              q.mates = [];
              for (const h of awake)
                if (h !== q && h.body.p.distanceTo(q.body.p) < h.body.R + q.body.R + 0.3) {
                  pairs.push([h.body, q.body]);
                }
            }
          }
        toWake.clear();
      }
    }
    for (const h of awake) {
      const B = h.body;
      h.age += dt;
      if (!isFinite(B.p.x + B.p.y + B.p.z + B.q.x)) {
        goHome(h);
        continue;
      }
      const f = floorY(B.p.x, B.p.z, B.p.y + 0.6);
      if (B.p.y < f - 0.02) {
        B.p.y = f + B.up;
        B.v.y = Math.max(0, B.v.y);
      }
      if (B.hit) {
        const v = B.hit,
          by = B.hitBy;
        B.hit = 0;
        if (v > 0.5 && !h.held && time - (h.lastHit ?? -1) > 0.07) {
          h.lastHit = time;
          const k = clamp((v - 0.35) / 4, 0.05, 1) * clamp(0.5 + h.mass * 0.25, 0.4, 1.3);
          sound(h.stuff, B.p, k, clamp(1.25 - Math.max(...h.size) * 0.7, 0.6, 1.3));
          if (h.mass > 1.5 || v > 3) sound(by?.of?.stuff ?? 'thud', B.p, k * 0.7);
          fire(h, 'hit', v, h, api());
          if (h.level > 0.05 && v > 1.6) spill(h, Math.min(h.level, 0.15 * v));
        } else if (v > 0.9 && h.held && time - (h.lastHit ?? -1) > 0.12) {
          h.lastHit = time;
          sound(h.stuff, B.p, 0.25);
        }
      }
      if (!h.held) {
        if (B.v.lengthSq() > 5) person(h);
        const quiet = B.v.lengthSq() < 0.004 && B.w.lengthSq() < 0.12;
        B.calm = quiet && B.touch > 0 ? B.calm + dt : 0;
        if (B.calm > 0.4 || (h.age > 14 && B.v.lengthSq() < 0.05 && B.touch > 0)) toSleep.push(h);
        else if (
          B.v.lengthSq() > 0.02 &&
          B.touch > 0 &&
          B.shape !== 'ball' &&
          B.v.x * B.v.x + B.v.z * B.v.z > 0.1 &&
          Math.random() < dt * 9
        )
          sound('scrape', B.p, 0.18);
      }
      write(h);
    }
    while (toSleep.length) {
      const h = toSleep.pop();
      sleep(h);
      keep(h);
      fire(h, 'rest', h, api());
      const c = h.body.on?.of;
      if (c?.type === 'pushable' && c.riders) collect(c, pose2(c), (q) => q === h);
    }
  }
  function person(h) {
    const B = h.body;
    for (const f of host.folk?.() ?? []) {
      if (!f.p) continue;
      const dx = B.p.x - f.x,
        dz = B.p.z - f.z,
        d = hypot(dx, dz);
      if (d < 0.28 + B.r * 0.6 && B.p.y > f.y && B.p.y < f.y + (f.p.sit ? 1.35 : 1.8)) {
        const n = (B.v.x * dx + B.v.z * dz) / (d || 1);
        if (n < -1) {
          B.v.x -= (dx / d) * n * 1.4;
          B.v.z -= (dz / d) * n * 1.4;
          sound(h.stuff, B.p, 0.6);
          host.hitPerson?.(f, -n, h);
          fire(h, 'person', f, api());
        }
      }
    }
  }

  // ================================================================ taking hold: with the pointer, with a finger, with both hands
  const ptr = { x: 0, y: 0, nx: 0, ny: 0, on: false, touch: low, id: -1, t: -9, down: false },
    ray = new T.Ray(),
    inv = new T.Matrix4(),
    lray = new T.Ray(),
    lhit = V(),
    hits = [];
  let focus = null,
    focusBy = '',
    focusPt = V(),
    focusT = 0,
    grab = null,
    held = null,
    seat = null,
    charge = -1,
    seen = {},
    lastKey = -9,
    turnHeld = 0,
    walkMul = 1,
    k3 = 0,
    palm = null;
  const W = () => innerWidth,
    H = () => innerHeight,
    chest = () => tmp2.set(P.x, P.y + (seat ? 0.85 : 1.15), P.z),
    locked = () => document.pointerLockElement;
  function aimRay(x = ptr.x, y = ptr.y) {
    const c = host.camera;
    if (locked()) {
      x = W() / 2;
      y = H() / 2;
    }
    ray.origin.setFromMatrixPosition(c.matrixWorld);
    ray.direction
      .set((x / W()) * 2 - 1, 1 - (y / H()) * 2, 0.5)
      .unproject(c)
      .sub(ray.origin)
      .normalize();
    return ray;
  }
  const px = (d) => H() / (2 * Math.tan((host.camera.fov * Math.PI) / 360) * Math.max(0.2, d)); // pixels per metre at a distance
  const usable = (h) => h.o.when === undefined || h.o.when === true || (typeof h.o.when === 'function' && !!h.o.when(host.hour?.(), h));
  function pickable(h) {
    if (h.gone || h.held || h.mode === 'place' || h.o.off) return false;
    if (h.type === 'slot') return !!held && !h.full && takes(h, held);
    if (h.type === 'seat') return seat !== h && !h.cart;
    if (h.type === 'pushable' && seat?.cart === h) return false;
    if (h.type === 'thing' && h.carrier?.held) return false;
    return h.type !== 'pour';
  }
  /** What is under a point of the screen: boxes first, the real triangles only to choose between several. */
  function pick(x, y, pad = 4) {
    aimRay(x, y);
    hits.length = 0;
    const C = chest().clone();
    near(P.x, P.z, REACH + 1.5, (h) => {
      if (!pickable(h)) return;
      if (ray.distanceSqToPoint(h.c) > (h.R + 0.25) ** 2 || h.c.distanceTo(C) > h.reach + h.R || !usable(h)) return;
      const d0 = ray.origin.distanceTo(h.c),
        p = pad / px(d0);
      inv.copy(h.mw).invert();
      const e = h.mw.elements,
        sc = hypot(e[0], e[1], e[2]) || 1;
      lray.copy(ray).applyMatrix4(inv);
      bx.copy(h.box);
      const grow = Math.max(0.004, h.R < 0.02 ? 0.01 : 0);
      bx.expandByScalar(grow / sc);
      let exact = true,
        q = lray.intersectBox(bx, lhit);
      if (!q) {
        bx.expandByScalar(p / sc);
        q = lray.intersectBox(bx, lhit);
        exact = false;
      }
      if (!q) return;
      const pt = lhit.clone().applyMatrix4(h.mw);
      if (exact === false) pt.lerp(h.c, 0.4);
      if (pt.distanceTo(C) > h.reach) return;
      hits.push({ h, pt, d: ray.origin.distanceTo(pt), exact, off: ray.distanceToPoint(h.c) });
    });
    if (!hits.length) return null;
    hits.sort((a, b) => a.d - b.d);
    let best = null;
    if (hits.length > 1)
      for (const q of hits.slice(0, 5)) {
        const n = q.h.node;
        if (!n || n.userData?.inst || !q.exact) continue;
        rc.ray.copy(ray);
        rc.far = 12;
        const r = rc.intersectObject(n, true).find((i) => !i.object.userData.hull);
        if (r && (!best || r.distance < best.d - (q.h.type === 'button' || q.h.type === 'knob' ? 0.03 : 0))) {
          best = q;
          q.d = r.distance;
          q.pt.copy(r.point);
        }
      }
    if (!best)
      best = hits.reduce((a, b) => {
        const s = (q) => q.d + (q.exact ? 0 : 0.25) + q.off * 0.6 + q.h.R * 0.25;
        return s(b) < s(a) ? b : a;
      }); // no hand through a wall
    const n = 8;
    for (let i = 1; i < n - 1; i++)
      if (ctx.blocked(C.x + ((best.pt.x - C.x) * i) / n, C.y + ((best.pt.y - C.y) * i) / n, C.z + ((best.pt.z - C.z) * i) / n)) {
        const s = best.h.solid;
        if (s) {
          const b = s.b;
          s.b = [1e9, -1e9, 1e9, -1e9];
          const w = ctx.blocked(C.x + ((best.pt.x - C.x) * i) / n, C.y + ((best.pt.y - C.y) * i) / n, C.z + ((best.pt.z - C.z) * i) / n);
          s.b = b;
          if (!w) continue;
        }
        return null;
      }
    return best;
  }
  const bx = new T.Box3(),
    rc = new T.Raycaster();
  /** Without a pointer: what stands right in front. */
  function ahead() {
    let b = null,
      bs = 1e9;
    const fx = Math.sin(P.h),
      fz = Math.cos(P.h);
    near(P.x, P.z, 2, (h) => {
      if (!pickable(h) || !usable(h)) return;
      const dx = h.c.x - P.x,
        dz = h.c.z - P.z,
        r = Math.min(h.R, 0.6),
        d = Math.max(0, hypot(dx, dz) - r * 0.6),
        y = h.c.y - P.y;
      if (d > 1.35 || y < -0.3 || y > 2.2 + clamp(h.R - 0.8, 0, 0.4)) return; // a long thing, like the punch bag, hangs down to where one is
      const a = (dx * fx + dz * fz) / (hypot(dx, dz) || 1);
      if (a < 0.55 && d > 0.25) return;
      const s =
        d +
        (1 - a) * 1.6 +
        Math.abs(y - 1) * 0.12 +
        (h.type === 'seat' ? 0.25 : 0) +
        (h.type === 'thing' && h.mass > 25 ? 0.4 : 0) -
        (seat && /^(eat|drink)$/.test(h.verb) ? 3 : 0);
      if (s < bs) {
        bs = s;
        b = h;
      }
    });
    return b;
  }
  /** Where the pointer meets the world: { p, hit, y }. */
  const aimAt = { p: V(), hit: false, side: false };
  function aimWorld(max, skip) {
    const o = ray.origin,
      d = ray.direction,
      C = chest(),
      t0 = Math.max(0.3, (C.x - o.x) * d.x + (C.y - o.y) * d.y + (C.z - o.z) * d.z - 1.2);
    aimAt.hit = false;
    const st = low ? 0.1 : 0.07;
    for (let t = t0; t < t0 + max + 1.2; t += st) {
      const x = o.x + d.x * t,
        y = o.y + d.y * t,
        z = o.z + d.z * t;
      if (t > t0 + 0.8 && ctx.blocked(x, y, z)) {
        aimAt.p.set(x - d.x * st * 2, y - d.y * st * 2, z - d.z * st * 2);
        aimAt.hit = aimAt.side = true;
        return aimAt;
      }
      for (const q of ctx.solidsAt(x, z))
        if (
          y < q.y1 - 0.004 &&
          y > q.y0 &&
          y + -d.y * st < q.y1 &&
          x > q.b[0] &&
          x < q.b[1] &&
          z > q.b[2] &&
          z < q.b[3] &&
          q.y1 - q.y0 > 0.03 &&
          polyIn(q.poly, x, z)
        ) {
          /* the front of a table means its edge */ aimAt.hit = true;
          if (q.y1 - y < 0.6 && q.y1 < P.y + 1.5) {
            aimAt.p.set(x + d.x * 0.12, q.y1, z + d.z * 0.12);
            if (!polyIn(q.poly, aimAt.p.x, aimAt.p.z)) aimAt.p.set(x, q.y1, z);
            aimAt.side = false;
          } else aimAt.side = true;
          return aimAt;
        }
      const s = support(x, z, y - d.y * st + 0.01, skip);
      if (y <= s) {
        const u = d.y < -1e-3 ? clamp((s - y) / -d.y, 0, st) : 0;
        aimAt.p.set(x - d.x * u, s, z - d.z * u);
        aimAt.hit = true;
        aimAt.side = false;
        return aimAt;
      }
      aimAt.p.set(x, y, z);
    }
    aimAt.side = false;
    return aimAt;
  }

  const small = (h) => h.R < 0.35 || h.type === 'knob' || h.type === 'button' || h.type === 'surface',
    twoHands = (h) => h.mass > 3 || Math.max(...h.size) > 0.3;
  function learn(h) {
    const k = h.type;
    seen[k] = (seen[k] ?? 0) + 1;
    if (seen[k] < 7) flag('seen', { ...seen });
  }
  function begin(h, pt, by) {
    // take hold of h at pt
    wakeUp();
    const g = (grab = {
      h,
      by,
      pt: pt.clone(),
      t: 0,
      dx: 0,
      dy: 0,
      moved: 0,
      lx: ptr.x,
      ly: ptr.y,
      sx: ptr.x,
      sy: ptr.y,
      vx: 0,
      vy: 0,
      z: host.camera.position.distanceTo(pt),
      lift: 0,
      keys: { x: 0, y: 0 },
    });
    const L = h.node ? h.node.worldToLocal(pt.clone()) : pt.clone();
    g.l = L;
    if (h.type === 'thing') startDrag(h, g);
    else if (h.type === 'hinge' || h.type === 'slider' || h.type === 'knob') {
      h.tv = h.value;
      h.grip = true;
      rails.add(h);
      if (h.type === 'slider' && !h.riders) collectIn(h);
      sound(h.type === 'knob' ? 'click' : 'lift', pt, 0.3);
    } else if (h.type === 'button') press(h, true);
    else if (h.type === 'surface') startDraw(h, g);
    else if (h.type === 'pushable') {
      gripCart(h, g);
    } else if (h.type === 'seat') {
      sit(h);
      grab = null;
    } else if (h.type === 'slot') {
      if (held) placeAt(held, null, h);
      grab = null;
    }
    if (h.type !== 'thing') fire(h, 'grab', h, api());
    return grab;
  }
  function end(cancel = false) {
    const g = grab;
    if (!g) return;
    grab = null;
    const h = g.h,
      tap = !cancel && g.t < 0.32 && g.moved < (ptr.touch ? 12 : 6);
    try {
      if (g.kind === 'pour') {
        if (g.keep) held && (held.mode = 'hand');
        pouring = null;
        return;
      }
      if (h.type === 'thing') endDrag(h, g, tap, cancel);
      else if (h.grip) {
        h.grip = false;
        if (tap && g.by !== 'wheel') tapRail(h);
        if (h.type === 'knob' && h.steps) h.tv = null;
        learn(h);
      } else if (h.type === 'button') {
        press(h, false);
        learn(h);
      } else if (h.type === 'surface') endDraw(h, g);
      else if (h.type === 'pushable') {
        h.gripped = null;
        learn(h);
        if (tap && h.seats?.length) {
          sit(h.seats[0]);
          return;
        }
        if (tap && g.by === 'key') return;
      }
      fire(h, 'release', h, api());
    } catch (e) {
      warn(e);
    }
  }
  const wakeUp = () => host.wake?.();

  // ---- a thing on the spring
  function startDrag(h, g) {
    const c = h.carrier;
    free(h);
    if (c && c.type === 'slider') {
      /* out of the drawer */
    }
    wakeAround(h);
    solo(h);
    h.held = 'drag';
    h.mode = 'drag';
    awake.add(h);
    h.body.awake = true;
    h.body.g = 0;
    h.age = 0;
    g.yaw = Math.atan2(h.body.ax[2].x, h.body.ax[2].z) - host.yaw();
    g.up = h.body.ax[1].y > 0.6 || h.o.upright !== false ? 1 : 0;
    collect(h, { p: h.body.p, q: h.body.q }, (q) => ontop(q.body, h.body));
    sound('lift', h.body.p, 0.5);
    g.target = h.body.p.clone();
    g.base = V(h.body.p.x - g.pt.x, h.body.p.y - h.body.up - g.pt.y, h.body.p.z - g.pt.z);
    g.z = host.camera.position.distanceTo(h.body.p);
    fire(h, 'grab', h, api());
  }
  function endDrag(h, g, tap, cancel) {
    h.held = false;
    h.mode = '';
    h.body.g = 1;
    const B = h.body;
    if (tap && h.mass <= 25) {
      h.body.v.set(0, 0, 0);
      return take(h);
    }
    learn(h);
    if (pouring?.t === h) pouring = null;
    const s = cancel ? null : slotNear(h, g);
    if (s) return placeAt(h, null, s);
    const sp = B.v.length(),
      top = 10 / (1 + h.mass * 0.09);
    if (g.by === 'ptr' && !cancel) {
      const fast = hypot(g.vx, g.vy) / H();
      if (fast > 1.1) {
        aimRay();
        const f = tmp.copy(ray.direction),
          k = clamp(fast * 2.6, 3, top);
        f.y = clamp(f.y + 0.32, -0.1, 0.9);
        const r = tmp3.set(1, 0, 0).applyQuaternion(host.camera.quaternion);
        B.v.copy(f.normalize().multiplyScalar(k * clamp(0.45 - (g.vy / H()) * 0.35, 0.4, 1.15))).addScaledVector(r, (g.vx / H()) * 1.6);
        B.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(6);
        sound('whoosh', B.p, 0.5);
        letRiders(h, true);
        h.thrown = time;
        fire(h, 'throw', h, api());
      } else if (sp > 2.2) B.v.multiplyScalar(2.2 / sp);
    } else B.v.multiplyScalar(0.3);
    letRiders(h, false);
    h.age = 0;
    B.calm = 0;
    fire(h, 'drop', h, api());
  }
  function take(h) {
    if (held && held !== h) {
      const o = held;
      held = null;
      o.held = false;
      o.mode = '';
      o.body.g = 1;
      letRiders(o, false);
      wake(o);
    }
    if (h.mass > 25) {
      sayHeavy(h);
      return;
    }
    const g0 = h.held;
    if (!g0) {
      free(h);
      wakeAround(h);
      solo(h);
      collect(h, { p: h.body.p, q: h.body.q }, (q) => ontop(q.body, h.body));
      fire(h, 'grab', h, api());
    }
    h.held = 'hand';
    h.mode = 'hand';
    h.body.g = 0;
    awake.add(h);
    h.body.awake = true;
    held = h;
    h.turn = 0;
    h.tk = 0;
    learn(h);
    sound('lift', h.body.p, 0.6);
    sound(h.stuff, h.body.p, 0.12);
    fire(h, 'take', h, api());
    dress();
  }
  const sayHeavy = (h) => api()?.toast(`${h.name || 'This'} is too heavy to lift. Drag it.`, 2.4);
  const takes = (s, t) => {
    const a = s.o.accepts;
    if (a === undefined || a === null) return true;
    if (typeof a === 'function') {
      try {
        return !!a(t);
      } catch (e) {
        warn(e);
        return false;
      }
    }
    return (Array.isArray(a) ? a : [a]).some((k) => k === t.kind || k === t || k === t.name);
  };
  function slotNear(h, g) {
    let b = null,
      bd = 1e9;
    const B = h.body,
      y = B.p.y - B.up;
    near(B.p.x, B.p.z, 1.6, (s) => {
      if (s.type !== 'slot' || s.full || s.gone || !takes(s, h)) return;
      const p = nextAt(s, tmp),
        d = hypot(p.x - B.p.x, (p.y - y) * 0.6, p.z - B.p.z);
      let e = d;
      if (g?.aim) e = Math.min(d, g.aim.distanceTo(p) + 0.02);
      if (e < s.r * (ptr.touch ? 1.5 : 1.2) + 0.04 && e < bd) {
        bd = e;
        b = s;
      }
    });
    return b;
  }
  /** Puts what is held at a point (bottom middle) or into a slot, with a small arc. */
  function placeAt(h, p, s = null, still = false) {
    if (!h) return;
    if (held === h) {
      held = null;
      dress();
    }
    h.held = false;
    h.mode = 'place';
    awake.delete(h);
    h.body.awake = false;
    h.body.g = 1;
    const B = h.body,
      q = new T.Quaternion(),
      to = V();
    let r = null;
    if (s) {
      r = poseIn(s, h);
      to.copy(r.p);
      q.copy(r.q);
      s.coming = (s.coming ?? 0) + 1;
      s.full = s.things.length + s.coming >= s.max;
    } else {
      const yaw = Math.atan2(B.ax[2].x, B.ax[2].z);
      q.setFromAxisAngle(UP, yaw);
      if (h.o.lay) q.multiply(tq2.setFromEuler(new T.Euler(...h.o.lay)));
      tq.copy(B.q);
      B.q.copy(q);
      B.axes();
      to.copy(p).y += B.up + 0.004;
      B.q.copy(tq);
      B.axes();
    }
    moving.push({ h, s, a: B.p.clone(), qa: B.q.clone(), b: to, qb: q, t: 0, d: clamp(B.p.distanceTo(to) * 0.28 + 0.14, 0.16, 0.42) });
  }
  const moving = [];
  function moveOn(dt) {
    for (let i = moving.length - 1; i >= 0; i--) {
      const m = moving[i],
        h = m.h,
        B = h.body;
      if (h.gone) {
        moving.splice(i, 1);
        continue;
      }
      m.t += dt / m.d;
      const k = sm(m.t);
      B.p.lerpVectors(m.a, m.b, k);
      B.p.y += Math.sin(Math.PI * k) * 0.06;
      B.q.slerpQuaternions(m.qa, m.qb, k);
      B.axes();
      write(h);
      if (m.t >= 1) {
        moving.splice(i, 1);
        h.mode = '';
        if (m.s) {
          m.s.coming--;
          putIn(h, m.s);
          letRiders(h, false);
        } else {
          letRiders(h, false);
          h.age = 0;
          wake(h);
          B.v.set(0, -0.35, 0);
          fire(h, 'drop', h, api());
        }
      }
    }
  }
  /** Where E would put it: under the pointer, or right in front. */
  const placeP = V();
  let placeS = null,
    placeOk = false;
  function whereTo(h) {
    placeS = null;
    const B = h.body,
      C = chest().clone();
    if (focusBy === 'ptr' && focus?.type === 'slot') {
      placeS = focus;
      nextAt(focus, placeP);
      return (placeOk = true);
    }
    if (ptr.on && !ptr.touch) {
      aimRay();
      aimWorld(3, h);
      if (aimAt.hit && !aimAt.side && hypot(aimAt.p.x - P.x, aimAt.p.z - P.z) < 1.9 && aimAt.p.y < P.y + 1.9) {
        placeP.copy(aimAt.p);
        return (placeOk = true);
      }
    }
    let best = null,
      bs = 1e9;
    const fx = Math.sin(P.h),
      fz = Math.cos(P.h);
    near(P.x, P.z, 1.6, (s) => {
      if (s.type !== 'slot' || s.full || !takes(s, h)) return;
      const dx = s.c.x - P.x,
        dz = s.c.z - P.z,
        d = hypot(dx, dz),
        a = (dx * fx + dz * fz) / (d || 1);
      if (d > 1.55 || (a < 0.5 && d > 0.3)) return;
      const q = d + (1 - a) * 2;
      if (q < bs) {
        bs = q;
        best = s;
      }
    });
    if (best) {
      placeS = best;
      nextAt(best, placeP);
      return (placeOk = true);
    }
    const r = Math.max(h.size[0], h.size[2]) / 2;
    let y = -1e9;
    for (const d of [0.55 + r * 0.7, 0.75 + r * 0.7, 0.4 + r * 0.6]) {
      const x = P.x + fx * d,
        z = P.z + fz * d;
      if (ctx.blocked(x, P.y + 1, z)) continue;
      const s = support(x, z, P.y + 1.35, h);
      if (s > y + 0.15) {
        y = s;
        placeP.set(x, s, z);
      }
    }
    if (y < -1e8) placeP.set(P.x + fx * 0.3, P.y, P.z + fz * 0.3);
    return (placeOk = true);
  }
  function putDown() {
    const h = held;
    if (!h) return;
    whereTo(h);
    placeAt(h, placeP, placeS);
  }
  function throwHeld(k = 0.6) {
    const h = held;
    if (!h) return;
    held = null;
    h.held = false;
    h.mode = '';
    const B = h.body;
    B.g = 1;
    const f = tmp;
    if (ptr.on && !ptr.touch) {
      aimRay();
      aimWorld(9, h);
      f.subVectors(aimAt.p, B.p);
      if (f.length() < 1) f.set(Math.sin(P.h), 0, Math.cos(P.h));
    } else {
      const c = host.camera.getWorldDirection(tmp3);
      f.set(Math.sin(P.h), clamp(c.y + 0.15, -0.3, 0.6), Math.cos(P.h));
    }
    const d = hypot(f.x, f.z),
      top = 11 / (1 + h.mass * 0.1),
      s = 2.5 + (top - 2.5) * clamp(k, 0, 1),
      t = d / Math.max(2, s * 0.85);
    f.normalize();
    B.v.set(f.x * s, clamp(f.y * s + (ptr.on && !ptr.touch ? 4.9 * Math.min(t, 0.9) * 0.9 : 2.2), -4, 7), f.z * s);
    B.v.x += Math.sin(P.h) * P.v * 0.6;
    B.v.z += Math.cos(P.h) * P.v * 0.6;
    B.p.x += Math.sin(P.h) * 0.12;
    B.p.z += Math.cos(P.h) * 0.12;
    B.w.set(Math.cos(P.h) * 4, (Math.random() - 0.5) * 3, -Math.sin(P.h) * 4);
    letRiders(h, true);
    h.age = 0;
    h.thrown = time;
    wake(h);
    h.nokick = time + 0.5;
    sound('whoosh', B.p, 0.4 + k * 0.5);
    host.vibrate?.(10);
    fire(h, 'throw', h, api());
    fire(h, 'drop', h, api());
    learn({ type: 'throw' });
    dress();
  }
  async function useHeld() {
    const h = held;
    if (!h?.o.use || h.using) return;
    h.using = true;
    try {
      await h.o.use(api(), h);
    } catch (e) {
      warn(e);
    }
    h.using = false;
    dress();
  }

  // the pull of the hand on what it holds, before every small step
  const want = V(),
    wq = new T.Quaternion(),
    dq = new T.Quaternion();
  function steer(d) {
    for (const h of awake) {
      if (h.mode !== 'drag' && h.mode !== 'hand') continue;
      const B = h.body,
        g = h.mode === 'drag' ? grab : null,
        w = clamp(17 / (1 + h.mass * 0.13), 4.5, 16) * (h.mode === 'hand' ? 1.1 : 1),
        tgt = h.mode === 'drag' ? g?.target : h.want;
      if (!tgt) continue;
      const pv = h.mode === 'hand' || g?.walk ? 0.92 : 0,
        vx = Math.sin(P.h) * P.v * pv,
        vz = Math.cos(P.h) * P.v * pv;
      want.subVectors(tgt, B.p);
      const far = want.length();
      if (far > 2.6 && h.mode === 'hand') {
        B.p.copy(tgt);
        B.v.set(0, 0, 0);
        continue;
      }
      if (far > 0.8) want.multiplyScalar(0.8 / far);
      want.multiplyScalar(w * w).addScaledVector(tmp.set(B.v.x - vx, B.v.y, B.v.z - vz), -1.75 * w);
      const a = want.length(),
        m = 160 / (1 + h.mass * 0.09);
      if (a > m) want.multiplyScalar(m / a);
      B.v.addScaledVector(want, d);
      wq.copy(h.aimQ ?? B.q);
      dq.copy(B.q).invert().premultiply(wq);
      if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
      const s = hypot(dq.x, dq.y, dq.z),
        an = 2 * Math.atan2(s, dq.w),
        kr = clamp(15 / (1 + h.mass * 0.1), 4, 14);
      if (s > 1e-5) {
        const k = (an / s) * kr;
        want.set(dq.x * k, dq.y * k, dq.z * k);
      } else want.set(0, 0, 0);
      B.w.lerp(want, ease(26, d));
    }
  }
  const tiltQ = (yaw, v, k, out) => {
    out.setFromAxisAngle(UP, yaw);
    const x = v.z * k,
      z = -v.x * k,
      l = hypot(x, z);
    if (l > 1e-4) {
      const a = Math.min(l, 0.42);
      tq2.setFromAxisAngle(tmp3.set(-x / l, 0, -z / l), a);
      out.premultiply(tq2);
    }
    return out;
  };
  function dragging(h, g, dt) {
    const B = h.body,
      C = chest().clone();
    h.aimQ ??= new T.Quaternion();
    g.lift += ((ptr.touch && g.by === 'ptr' ? 1 : 0) - g.lift) * ease(6, dt);
    g.walk = P.v > 0.3;
    g.spin = g.spin ?? 0;
    if (g.moved > 5 || g.t > 0.18) {
      aimRay();
      /* what counts is where its underside would be, seen past the finger */ {
        const z = clamp(g.z, 0.5, 9);
        ray.direction.multiplyScalar(z).add(tmp.copy(g.base)).normalize();
      }
      aimWorld(3.2, h);
      const t = g.target;
      if (aimAt.hit && !aimAt.side && hypot(aimAt.p.x - P.x, aimAt.p.z - P.z) < 2.6) {
        (g.aim ??= V()).copy(aimAt.p);
        t.copy(aimAt.p);
        t.y += B.up + (h.mass > 25 ? 0.02 : 0.07 + 0.09 * g.lift);
        const z = host.camera.position.distanceTo(t);
        g.z += (z - g.z) * 0.3;
      } else {
        g.aim = null;
        const z = clamp(g.z, 0.6, 9);
        t.copy(ray.origin).addScaledVector(ray.direction, z);
        t.y += B.up;
      }
      tmp.subVectors(t, C);
      const l = tmp.length(),
        m = 2.1 + (h.size[0] + h.size[2]) * 0.25;
      if (l > m) t.copy(C).addScaledVector(tmp, m / l);
      const s = support(t.x, t.z, Math.max(t.y, B.p.y) + 0.35, h) + B.up + (h.mass > 25 ? 0.01 : 0.03);
      if (t.y < s && s < P.y + 2.2) t.y = s;
      if (h.mass > 25) t.y = Math.min(t.y, support(B.p.x, B.p.z, B.p.y, h) + B.up + 0.01);
      const q = slotNear(h, g);
      g.slot = q;
      if (q) {
        const r = poseIn(q, h);
        t.lerp(r.p.add(tmp3.set(0, 0.05, 0)), 0.75);
      }
    }
    if (pouring?.t === h) return;
    tiltQ(g.yaw + host.yaw() + g.spin, B.v, 0.055, h.aimQ);
    if (g.slot) h.aimQ.slerp(poseIn(g.slot, h).q, 0.8);
  }
  function carrying(h, dt) {
    h.want ??= B0.clone();
    h.aimQ ??= new T.Quaternion();
    h.tk = (h.tk ?? 0) + dt;
    const two = twoHands(h),
      o = h.o.hold?.at,
      big = Math.max(h.size[0], h.size[2]) / 2,
      s = Math.sin(P.h),
      c = Math.cos(P.h),
      bob = Math.sin(time * 9.5) * 0.012 * clamp(P.v / 3, 0, 1.4),
      wind = charge >= 0 ? clamp((time - charge) / 0.8, 0, 1) : 0,
      x = o ? o[0] : two ? 0 : -0.31,
      y = (o ? o[1] : two ? clamp(1.12 - h.mass * 0.012, 0.86, 1.12) : 1.24) + bob + (seat ? (seat.sink ?? -0.32) : 0) + wind * 0.28,
      z = (o ? o[2] : two ? 0.24 + big : 0.34) - wind * 0.42;
    const f = o ? 0 : h.size[1] * (two ? 0.1 : 0.2);
    h.want.set(P.x + x * c + z * s, P.y + y + f, P.z - x * s + z * c);
    tiltQ(P.h + (h.turn ?? 0) + (h.o.hold?.yaw ?? 0), tmp.set(h.body.v.x - s * P.v, 0, h.body.v.z - c * P.v), 0.09, h.aimQ);
    if (h.o.hold?.rot) h.aimQ.multiply(tq2.setFromEuler(new T.Euler(...h.o.hold.rot)));
    if (h.pose) h.aimQ.multiply(h.pose);
  }
  const B0 = V();

  // ================================================================ slots
  ctx.slot = (o = {}) => {
    const h = make('slot', o, (h) => {
      const m = o.mesh;
      h.r = o.r ?? 0.3;
      h.max = o.max ?? 1;
      const at = worldAt(h, o.at) ?? (m ? boxOf(m).getCenter(V()).applyMatrix4(m.matrixWorld) : V());
      h.pos = at;
      h.q = new T.Quaternion();
      if (typeof o.yaw === 'number') h.q.setFromAxisAngle(UP, o.yaw);
      if (Array.isArray(o.rot)) h.q.multiply(new T.Quaternion().setFromEuler(new T.Euler(...o.rot)));
      h.free = o.yaw === undefined && !o.rot;
      if (o.local && h.node?.parent) h.q.premultiply(h.node.parent.getWorldQuaternion(new T.Quaternion()));
      const r = Math.max(0.05, h.r * 0.7);
      h.box.set(V(-r, -0.02, -r), V(r, Math.max(0.12, r), r));
      h.mw = new T.Matrix4().compose(h.pos, h.q, V(1, 1, 1));
      h.node = null;
    });
    h.things = [];
    h.full = false;
    h.max = o.max ?? 1;
    Object.defineProperty(h, 'thing', { get: () => h.things[h.things.length - 1] ?? null });
    Object.defineProperty(h, 'value', { get: () => h.things.length });
    h.set = (t) => {
      if (t) putIn(t, h, true);
      else
        [...h.things].forEach((t) => {
          free(t);
          wake(t);
        });
      return h;
    };
    return h;
  };
  const stepOf = (s) => vec(s.o.step, V());
  const nextAt = (s, out, i = s.things.length + (s.coming ?? 0)) =>
    out
      .copy(stepOf(s))
      .multiplyScalar(i)
      .applyQuaternion(s.free ? tq.identity() : s.q)
      .add(s.pos);
  function poseIn(s, h) {
    const B = h.body,
      q = s.free ? new T.Quaternion().setFromAxisAngle(UP, Math.atan2(B.ax[2].x, B.ax[2].z)) : s.q.clone(),
      p = nextAt(s, V());
    tq.copy(B.q);
    B.q.copy(q);
    B.axes();
    p.y += B.up;
    B.q.copy(tq);
    B.axes();
    return { p, q };
  }
  function putIn(h, s, quiet = false) {
    if (!s || !h.body) {
      if (h && !h.ready) later(() => putIn(h, s, quiet));
      return;
    }
    if (!s.ready || !s.pos) return later(() => putIn(h, s, quiet));
    if (h.slot === s) return;
    free(h);
    const r = poseIn(s, h),
      B = h.body;
    if (quiet && !h.home.slot && !host?.started) {
      h.home.slot = s;
      h.home.p.copy(r.p);
      h.home.q.copy(r.q);
    }
    solo(h);
    sleep(h);
    B.p.copy(r.p);
    B.q.copy(r.q);
    B.axes();
    write(h);
    h.slot = s;
    s.things.push(h);
    s.full = s.things.length + (s.coming ?? 0) >= s.max;
    if (s.o.swallow && !quiet) {
      s.things.pop();
      s.full = false;
      h.slot = null;
    }
    if (!quiet) {
      sound(s.o.sound ?? h.stuff, B.p, 0.5);
      sound('click', B.p, 0.35);
      host.vibrate?.(8);
      fire(s, 'put', h, api());
      if (typeof s.o.on !== 'function') fire(h, 'put', s, api());
      if (s.o.swallow) {
        h.o.keep ? goHome(h) : hide(h);
      }
      keep(h);
    }
  }
  const hide = (h) => {
    h.node.visible = false;
    h.hidden = true;
    h.c.set(0, -999, 0);
    h.body.p.set(0, -999, 0);
    put(h);
    loose.add(h);
    h.still = 60;
  };
  function emptied(s, h) {
    const i = s.things.indexOf(h);
    if (i >= 0) s.things.splice(i, 1);
    s.full = false;
    if (host?.started) fire(s, 'take', h, api());
  }

  // ================================================================ one way to move: hinge, slider, knob
  function rail(h, d) {
    const o = h.o;
    h.min = Number.isFinite(o.min) ? o.min : d.min;
    h.max = Number.isFinite(o.max) ? o.max : d.max;
    if (h.min > h.max) [h.min, h.max] = [h.max, h.min];
    h.vel = 0;
    h.tv = null;
    h.mass = o.mass ?? d.mass;
    h.steps = o.steps;
    h.start = h.value;
    const s = h.save ? flag(h.save) : undefined;
    h.value = clamp(typeof s === 'number' ? s : (o.value ?? clamp(0, h.min, h.max)), h.min, h.max);
    h.range = h.max - h.min || 1;
    h.shut = h.min <= 0 && h.max >= 0 ? 0 : h.min;
    h.catch = o.catch ?? d.catch;
    h.open = Math.abs(h.value - h.shut) > h.catch;
    h.solid = o.solid?.poly ? o.solid : null;
    if (h.solid) {
      h.poly = h.solid.poly.map((p) => [p[0], p[1]]);
      h.sy = [h.solid.y0, h.solid.y1];
      h.solid.of = h;
    }
    h.set = (v, quiet) => {
      v = +v;
      if (!Number.isFinite(v)) return h;
      if (!h.ready || !h.apply) {
        h.o.value = v;
        h.value = v;
        return h;
      }
      h.value = clamp(v, h.min, h.max);
      h.vel = 0;
      h.tv = null;
      h.apply(h.value);
      say(h, quiet);
      return h;
    };
    h.move = (v) => {
      h.goal = clamp(v, h.min, h.max);
      rails.add(h);
      return h;
    };
    h.last = h.value;
    h.apply(h.value);
    if (h.value !== h.shut || typeof s === 'number')
      later(() => {
        fire(h, 'change', h.value, h, api());
      });
  }
  function say(h, quiet) {
    const v = h.steps ? (Math.round(((h.value - h.min) / h.range) * h.steps) / h.steps) * h.range + h.min : h.value;
    if (Math.abs(v - h.last) > h.range * 1e-4) {
      h.last = v;
      if (!quiet) fire(h, 'change', v, h, api());
    }
    const op = Math.abs(h.value - h.shut) > h.catch;
    if (op !== h.open) {
      h.open = op;
      if (!quiet) fire(h, op ? 'open' : 'close', h, api());
    }
  }
  function moved(h) {
    h.node.updateMatrix();
    wrote(h.node);
    h.mw = h.node.matrixWorld;
    h.box.getCenter(h.c).applyMatrix4(h.mw);
    put(h);
  }
  ctx.hinge = (o = {}) =>
    make('hinge', o, (h) => {
      const n = h.node;
      boxOf(n, h.box);
      h.mw = n.matrixWorld;
      h.wp = worldAt(h, o.pivot) ?? pivotOf(h);
      h.wa = worldAxis(h, o.axis, 'y');
      const par = n.parent,
        pi = new T.Matrix4().copy(par.matrixWorld).invert(),
        lp = h.wp.clone().applyMatrix4(pi),
        pq = par.getWorldQuaternion(new T.Quaternion()).invert(),
        la = h.wa.clone().applyQuaternion(pq).normalize(),
        p0 = n.position.clone().sub(lp),
        q0 = n.quaternion.clone(),
        q = new T.Quaternion();
      h.arm = Math.max(0.1, Math.min(1.5, h.R));
      h.apply = (v) => {
        q.setFromAxisAngle(la, v);
        n.position.copy(p0).applyQuaternion(q).add(lp);
        n.quaternion.copy(q).multiply(q0);
        moved(h);
        if (h.solid) {
          if (Math.abs(h.wa.y) > 0.7) {
            const c = Math.cos(v * Math.sign(h.wa.y)),
              s = Math.sin(v * Math.sign(h.wa.y)),
              { x, z } = h.wp;
            ctx.moveSolid(
              h.solid,
              h.poly.map(([a, b]) => [x + (a - x) * c + (b - z) * s, z - (a - x) * s + (b - z) * c]),
            );
          } else ctx.moveSolid(h.solid, Math.abs(v - h.shut) > h.range * 0.5 ? null : h.poly);
        }
      };
      rail(h, { min: 0, max: 1.75, mass: clamp(h.R * 14, 0.6, 30), catch: 0.05 });
    });
  const pivotOf = (h) => {
    const p = V().setFromMatrixPosition(h.mw),
      l = V();
    h.node.worldToLocal(l.copy(p));
    const b = bx.copy(h.box);
    b.expandByScalar(b.getSize(tmp).length() * 0.2);
    return b.containsPoint(l) ? p : h.box.getCenter(V()).applyMatrix4(h.mw);
  };
  ctx.slider = (o = {}) =>
    make('slider', o, (h) => {
      const n = h.node;
      boxOf(n, h.box);
      h.mw = n.matrixWorld;
      h.wa = worldAxis(h, o.axis, 'z');
      if (Array.isArray(o.axis) && !o.local) {
        /* world */
      }
      const par = n.parent,
        li = new T.Matrix4().copy(par.matrixWorld).invert(),
        la = h.wa.clone().applyMatrix4(li.setPosition(0, 0, 0)),
        p0 = n.position.clone();
      const b0 = V();
      par.updateWorldMatrix(true, false);
      h.apply = (v) => {
        n.position.copy(p0).addScaledVector(la, v);
        moved(h);
        if (h.solid) {
          h.solid.y0 = h.sy[0] + h.wa.y * v;
          h.solid.y1 = h.sy[1] + h.wa.y * v;
          ctx.moveSolid(
            h.solid,
            h.poly.map(([a, b]) => [a + h.wa.x * v, b + h.wa.z * v]),
          );
        }
        if (h.riders) carryRiders(h, b0.copy(h.wa).multiplyScalar(v), IDQ, tmp2.copy(h.wa).multiplyScalar(h.vel));
      };
      rail(h, { min: 0, max: 0.4, mass: clamp(h.R * 8, 0.3, 20), catch: 0.012 });
    });
  const IDQ = new T.Quaternion();
  function collectIn(h) {
    const b = bx.copy(h.box).applyMatrix4(h.mw).clone();
    b.expandByScalar(0.02);
    b.max.y += 0.1;
    if (h.o.rides === false) return;
    collect(h, { p: V().copy(h.wa).multiplyScalar(h.value), q: IDQ }, (q) => b.containsPoint(q.body.p));
  }
  ctx.knob = (o = {}) =>
    make('knob', o, (h) => {
      const n = h.node;
      boxOf(n, h.box);
      h.mw = n.matrixWorld;
      h.wp = worldAt(h, o.pivot) ?? pivotOf(h);
      h.wa = worldAxis(h, o.axis, 'y');
      h.turn = o.turn ?? ((o.max ?? 1) - (o.min ?? 0) <= 6.4 && (o.max ?? 1) !== 1 && !o.steps ? (o.max ?? 1) - (o.min ?? 0) : 4.6);
      const par = n.parent,
        lp = h.wp.clone().applyMatrix4(new T.Matrix4().copy(par.matrixWorld).invert()),
        la = h.wa.clone().applyQuaternion(par.getWorldQuaternion(new T.Quaternion()).invert()).normalize(),
        p0 = n.position.clone().sub(lp),
        q0 = n.quaternion.clone(),
        q = new T.Quaternion();
      h.apply = (v) => {
        q.setFromAxisAngle(la, -((v - h.min) / h.range) * h.turn);
        n.position.copy(p0).applyQuaternion(q).add(lp);
        n.quaternion.copy(q).multiply(q0);
        moved(h);
      };
      rail(h, { min: 0, max: 1, mass: 0.3, catch: 1e-3 });
    });
  const scr = (p, out) => {
      out.copy(p).project(host.camera);
      return out.set((out.x * 0.5 + 0.5) * W(), (0.5 - out.y * 0.5) * H(), out.z);
    },
    s1 = V(),
    s2 = V(),
    gp = V();
  /** What a movement of the pointer means along the way of a hinge or slider at the place where it is held. */
  function pull(h, g, dx, dy) {
    if (h.type === 'knob') {
      const w = ptr.touch ? 190 : 230;
      let k = (Math.abs(dx) > Math.abs(dy) ? dx : -dy) / w;
      return k * h.range;
    }
    gp.copy(g.l).applyMatrix4(h.mw);
    const t = h.type === 'hinge' ? tmp.crossVectors(h.wa, tmp3.subVectors(gp, h.wp)) : tmp.copy(h.wa);
    scr(gp, s1);
    scr(tmp2.copy(gp).addScaledVector(t, 0.02), s2);
    let jx = (s2.x - s1.x) / 0.02,
      jy = (s2.y - s1.y) / 0.02;
    const d = host.camera.position.distanceTo(gp),
      full = Math.max(20, px(d) * t.length()),
      j = hypot(jx, jy),
      low2 = 0.7 * full;
    if (j < low2) {
      const a = t.dot(host.camera.getWorldDirection(tmp3)) > 0 ? -1 : 1;
      jy += a * (low2 - j) * 1.1;
    }
    const q = Math.max(jx * jx + jy * jy, (0.7 * full) ** 2);
    return (dx * jx + dy * jy) / q;
  }
  function tapRail(h) {
    if (h.type === 'knob') {
      if (h.steps) {
        const n = Math.round(((h.value - h.min) / h.range) * h.steps);
        h.goal = h.min + (((n + 1) % (h.steps + 1)) / h.steps) * h.range;
      } else h.goal = h.value > h.min + h.range * 0.5 ? h.min : h.max;
    } else
      h.goal =
        Math.abs(h.value - h.shut) < h.range * 0.35 ? (Math.abs(h.max - h.shut) >= Math.abs(h.min - h.shut) ? h.max : h.min) : h.shut;
    rails.add(h);
  }
  function runRails(dt) {
    for (const h of rails) {
      const v0 = h.value;
      h.grips = h.grip || h.nudge > 0;
      if (h.nudge > 0) h.nudge -= dt;
      const n = 3,
        d = dt / n,
        w = h.type === 'knob' ? 30 : clamp(26 / (1 + h.mass * 0.06), 7, 24),
        was = h.value;
      let stop = 0;
      for (let i = 0; i < n; i++) {
        let a;
        if (h.grips && h.tv !== null) a = w * w * (h.tv - h.value) - 1.8 * w * h.vel;
        else if (h.goal !== undefined && h.goal !== null) {
          const e = h.goal - h.value,
            top = h.type === 'knob' ? h.range * 5 : (h.type === 'hinge' ? 3.4 : Math.max(1.1, h.range * 3)) / (1 + h.mass * 0.012),
            vt = clamp(e * 7, -top, top);
          a = (vt - h.vel) * 20;
          if (Math.abs(e) < h.range * 0.006 && Math.abs(h.vel) < h.range * 0.12) {
            h.value = h.goal;
            h.vel = a = 0;
            h.goal = null;
          }
        } else {
          a = -h.vel * (h.o.friction ?? (h.type === 'hinge' ? 1.5 : h.type === 'knob' ? 14 : 4.5));
          if (h.o.closer) a += (h.shut - h.value) * h.o.closer * 4 - h.vel * h.o.closer * 2.2;
          if (h.steps && h.type === 'knob') {
            const g = (Math.round(((h.value - h.min) / h.range) * h.steps) / h.steps) * h.range + h.min;
            a += (g - h.value) * 500 - h.vel * 26;
          }
        }
        h.vel += a * d;
        h.value += h.vel * d;
        if (h.value > h.max) {
          stop = h.vel;
          h.value = h.max;
          h.vel *= h.vel > 0 ? -0.22 : 1;
        }
        if (h.value < h.min) {
          stop = h.vel;
          h.value = h.min;
          h.vel *= h.vel < 0 ? -0.22 : 1;
        }
      }
      const u = h.type === 'hinge' ? h.arm : h.type === 'knob' ? 0.4 / h.range : 1;
      if (Math.abs(stop) * u > 0.35 && h.type !== 'knob')
        sound(
          h.o.sound ?? (h.stuffed ??= h.o.stuff ?? (h.type === 'hinge' ? 'thud' : 'wood')),
          h.c,
          clamp(Math.abs(stop) * u * 0.35, 0.1, 1) * clamp(0.4 + h.mass * 0.05, 0.4, 1),
        );
      if (
        h.type !== 'knob' &&
        !(h.grips && Math.abs((h.tv ?? 0) - h.shut) > h.catch) &&
        Math.abs(h.value - h.shut) < h.catch &&
        Math.abs(h.vel * u) < 2.5 &&
        h.goal == null &&
        (h.open || Math.abs(h.value - h.shut) > 1e-5)
      ) {
        const wasOpen = h.open;
        h.value = h.shut;
        h.vel = 0;
        if (wasOpen) {
          sound('latch', h.c, 0.7, clamp(1.4 - h.mass * 0.02, 0.8, 1.4));
          if (h.grip) host.vibrate?.(8);
        }
      }
      if (h.type === 'knob' && h.steps) {
        const q = (x) => Math.round(((x - h.min) / h.range) * h.steps);
        if (q(was) !== q(h.value)) {
          sound('click', h.c, 0.6);
          if (h.grip) host.vibrate?.(4);
        }
      } else if (h.type === 'knob' && Math.floor((was / h.range) * 14) !== Math.floor((h.value / h.range) * 14))
        sound('click', h.c, 0.16, 0.7);
      const sp = Math.abs(h.vel) * u;
      if (h.type !== 'knob' && sp > 0.12 && Math.random() < dt * (3 + sp * 5))
        sound(h.type === 'hinge' ? (h.mass > 4 ? 'creak' : 'lift') : 'roll', h.c, clamp(sp * 0.4, 0.05, 0.4) * (h.o.quiet ? 0 : 1));
      if (h.value !== v0 || h.grips) {
        h.apply(h.value);
        say(h);
      }
      if (!h.grips && h.goal == null && Math.abs(h.vel) < h.range * 0.002) {
        h.vel = 0;
        if (h.steps && h.type === 'knob' && Math.abs(h.last - h.value) > h.range * 1e-4) {
          h.value = h.last;
          h.apply(h.value);
        }
        rails.delete(h);
        letRiders(h, false);
        if (h.save) flag(h.save, Math.round(h.value * 1e4) / 1e4);
        fire(h, 'rest', h.value, h, api());
      }
    }
  }
  /** Doors one can walk into give way. */
  function shove(dt) {
    if (P.v < 0.4) return;
    near(P.x, P.z, 1.6, (h) => {
      if (
        h.type !== 'hinge' ||
        !h.solid ||
        Math.abs(h.wa.y) < 0.7 ||
        h.o.push === false ||
        h.solid.y0 > P.y + 1.5 ||
        h.solid.y1 < P.y + 0.3 ||
        h.grip
      )
        return;
      const p = h.solid.poly;
      if (h.solid.b[0] > 1e8) return;
      let bd = 1e9,
        x = 0,
        z = 0;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [ax, az] = p[j],
          [cx, cz] = p[i],
          dx = cx - ax,
          dz = cz - az,
          t = clamp(((P.x - ax) * dx + (P.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
          d = hypot(P.x - ax - dx * t, P.z - az - dz * t);
        if (d < bd) {
          bd = d;
          x = ax + dx * t;
          z = az + dz * t;
        }
      }
      if (bd > 0.4) return;
      const rx = x - h.wp.x,
        rz = z - h.wp.z,
        r = hypot(rx, rz);
      if (r < 0.15) return;
      const nx = (x - P.x) / (bd || 1),
        nz = (z - P.z) / (bd || 1),
        into = Math.sin(P.h) * nx + Math.cos(P.h) * nz;
      if (into < 0.25) return;
      const s = Math.sign(h.wa.y) || 1,
        dir = (s * (rz * nx - rx * nz)) / r;
      if (Math.abs(dir) < 0.2) return;
      const v = clamp(((P.v * into * 1.15) / r) * dir, -5, 5),
        room = v > 0 ? h.max - h.value : h.value - h.min;
      if (room < 0.02) return;
      h.goal = null;
      if (Math.abs(h.vel) < Math.abs(v) || Math.sign(h.vel) !== Math.sign(v)) {
        if (!h.open) sound('latch', h.c, 0.6);
        h.vel = v;
        if (Math.abs(h.value - h.shut) <= h.catch) h.value = h.shut + Math.sign(v) * (h.catch + 0.01);
        h.value = clamp(h.value, h.min, h.max);
        rails.add(h);
      }
    });
  }

  // ================================================================ buttons
  ctx.button = (o = {}) =>
    make('button', o, (h) => {
      const n = h.node;
      const b = boxOf(n, h.box);
      h.mw = n.matrixWorld;
      h.travel = o.travel ?? 0.006;
      h.x = 0;
      h.down = false;
      const s = b.getSize(V());
      h.axis = o.axis !== undefined ? worldAxis(h, o.axis, '-y') : null;
      if (!h.axis) {
        const k = s.x < s.y && s.x < s.z ? 'x' : s.y < s.z ? 'y' : 'z';
        h.axis = worldAxis(h, k, k);
        h.auto = true;
        if (k === 'y') {
          h.auto = false;
          if (h.axis.y > 0) h.axis.negate();
        }
      }
      h.p0 = n.position.clone();
      h.li = new T.Matrix4().copy(n.parent.matrixWorld).invert().setPosition(0, 0, 0);
      if (o.toggle && h.save && flag(h.save) !== undefined) h.value = flag(h.save);
      h.set = (v) => {
        h.value = +v || 0;
        if (o.toggle) h.x = h.value ? 1 : 0;
        showButton(h);
        return h;
      };
      if (o.toggle && h.value) {
        h.x = 1;
        showButton(h);
        later(() => fire(h, 'change', h.value, h, api()));
      }
    });
  const btns = new Set(),
    showButton = (h) => {
      h.node.position.copy(h.p0).add(
        tmp
          .copy(h.axis)
          .multiplyScalar(h.travel * h.x)
          .applyMatrix4(h.li),
      );
      wrote(h.node);
    };
  let last = null;
  function press(h, on) {
    if (h.down === on || !h.ready) return;
    h.down = on;
    last = h;
    btns.add(h);
    if (h.auto) {
      h.auto = false;
      if (tmp.subVectors(h.c, chest()).dot(h.axis) < 0) h.axis.negate();
    }
    if (on) {
      if (h.o.toggle) {
        h.value = h.value ? 0 : 1;
        if (h.save) flag(h.save, h.value);
      } else h.value = 1;
      if (h.o.sound !== false) sound(h.o.sound ?? (h.o.toggle ? 'clack' : 'click'), h.c, 0.7, h.o.pitch ?? 1);
      host.vibrate?.(6);
      fire(h, 'press', h, api());
      if (h.o.toggle && typeof h.o.on !== 'function') fire(h, 'change', h.value, h, api());
    } else {
      if (!h.o.toggle) h.value = 0;
      if (h.o.sound !== false && !h.o.toggle) sound('click', h.c, 0.25, 0.8);
      fire(h, 'release', h, api());
    }
  }
  const runButtons = (dt) => {
    for (const h of btns) {
      const to = h.down ? 1 : h.o.toggle ? (h.value ? 0.65 : 0) : 0;
      h.x += (to - h.x) * ease(h.down ? 45 : 22, dt);
      if (Math.abs(h.x - to) < 0.01) {
        h.x = to;
        if (!h.down) btns.delete(h);
      }
      showButton(h);
    }
  };

  // ================================================================ surfaces one can draw on
  const INK = { pen: '#22282b', chalk: '#f4f1e6', tape: '#e9d9a6' },
    WIDE = { pen: 0.009, eraser: 0.09, chalk: 0.016, tape: 0.025 };
  ctx.surface = (o = {}) =>
    make('surface', o, (h) => {
      const n = h.node,
        b = boxOf(n, h.box);
      h.mw = n.matrixWorld;
      const s = b.getSize(V()),
        c = b.getCenter(V());
      let f = o.face ?? (s.x < s.y && s.x < s.z ? 'x' : s.y < s.z && s.y < s.x ? 'y' : 'z');
      h.f = f;
      const k = f.at(-1),
        sg = f[0] === '-' ? -1 : 1,
        nrmL = vec(AX[f] ?? AX.z),
        r = k === 'x' ? V(0, 0, -sg) : V(sg, 0, 0);
      if (k === 'y') r.set(1, 0, 0);
      const u = V().crossVectors(nrmL, r);
      h.w = o.w ?? (k === 'x' ? s.z : s.x);
      h.hh = o.h ?? (k === 'y' ? s.z : s.y);
      const p = c.clone().addScaledVector(nrmL, (k === 'x' ? s.x : k === 'y' ? s.y : s.z) / 2 + (o.gap ?? 0.002));
      h.pl = { p, r, u, n: nrmL };
      h.tools = Array.isArray(o.tools) && o.tools.length ? o.tools : ['pen', 'eraser'];
      h.tool = h.tools[0];
      h.color = o.color ?? (Array.isArray(o.colors) ? o.colors[0] : (INK[h.tool] ?? '#22282b'));
      h.value = 0;
      h.show = () => {
        if (h.tex) return h;
        const ppm = Math.min(low ? 200 : 380, (low ? 512 : 1024) / Math.max(h.w, h.hh)),
          cv = document.createElement('canvas');
        cv.width = Math.max(32, Math.round(h.w * ppm));
        cv.height = Math.max(32, Math.round(h.hh * ppm));
        h.canvas = cv;
        h.g = cv.getContext('2d');
        h.ppm = ppm;
        h.g.lineCap = h.g.lineJoin = 'round';
        if (o.fill) {
          h.g.fillStyle = o.fill;
          h.g.fillRect(0, 0, cv.width, cv.height);
        }
        try {
          o.draw?.(h.g, cv.width, cv.height);
        } catch (e) {
          warn(e);
        }
        h.tex = new T.CanvasTexture(cv);
        h.tex.colorSpace = T.SRGBColorSpace;
        h.tex.anisotropy = 4;
        const m = new T.Mesh(
          new T.PlaneGeometry(h.w, h.hh),
          new T.MeshStandardMaterial({
            map: h.tex,
            transparent: true,
            roughness: 0.6,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
            depthWrite: false,
          }),
        );
        m.userData.hull = true;
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        m.matrix.makeBasis(r, u, nrmL).setPosition(p);
        n.add(m);
        m.updateMatrixWorld(true);
        h.plane = m;
        const q = h.save ? flag(h.save) : null;
        if (typeof q === 'string') {
          const i = new Image();
          i.onload = () => {
            h.g.globalCompositeOperation = 'source-over';
            h.g.clearRect(0, 0, cv.width, cv.height);
            h.g.drawImage(i, 0, 0, cv.width, cv.height);
            h.tex.needsUpdate = true;
            h.count();
          };
          i.src = q;
        }
        return h;
      };
      h.count = () => {
        const t = (h.tiny ??= document.createElement('canvas'));
        t.width = t.height = 24;
        const g = t.getContext('2d', { willReadFrequently: true });
        g.drawImage(h.canvas, 0, 0, 24, 24);
        const d = g.getImageData(0, 0, 24, 24).data;
        let c = 0;
        for (let i = 3; i < d.length; i += 4) c += Math.min(1, d[i] / 90);
        return (h.value = c / 576);
      };
      h.clear = () => {
        h.show();
        h.g.globalCompositeOperation = 'source-over';
        h.g.clearRect(0, 0, h.canvas.width, h.canvas.height);
        if (o.fill) {
          h.g.fillStyle = o.fill;
          h.g.fillRect(0, 0, h.canvas.width, h.canvas.height);
        }
        h.tex.needsUpdate = true;
        h.count();
        return h;
      };
      h.set = (v) => {
        if (!v) h.clear();
        else if (typeof v === 'string' && h.tools.includes(v)) h.tool = v;
        return h;
      };
      h.line = (a, b, t, c) => stroke(h.show(), a, b, t, c);
      if (o.fill || o.draw || (h.save && flag(h.save))) later(() => h.show());
    });
  /** a, b: [x, y] in metres from the middle of the surface, y up. */
  function stroke(h, a, b, tool = h.tool, color = h.color) {
    const g = h.g,
      k = h.ppm,
      X = (p) => (p[0] + h.w / 2) * k,
      Y = (p) => (h.hh / 2 - p[1]) * k,
      w = Math.max(1.5, (h.o.width?.[tool] ?? h.o.width ?? WIDE[tool] ?? 0.01) * k);
    g.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    g.globalAlpha = tool === 'eraser' ? 0.75 : 1;
    g.strokeStyle = color;
    g.lineWidth = w;
    if (tool === 'chalk') {
      const n = Math.max(1, Math.ceil(hypot(X(b) - X(a), Y(b) - Y(a)) / 1.6));
      g.fillStyle = color;
      for (let i = 0; i <= n; i++) {
        const x = X(a) + ((X(b) - X(a)) * i) / n,
          y = Y(a) + ((Y(b) - Y(a)) * i) / n;
        for (let j = 0; j < 5; j++) {
          g.globalAlpha = 0.25 + Math.random() * 0.5;
          g.fillRect(x + (Math.random() - 0.5) * w, y + (Math.random() - 0.5) * w, 1.6, 1.6);
        }
      }
      g.globalAlpha = 1;
    } else if (tool === 'tape') {
      g.globalAlpha = 0.72;
      g.lineCap = 'butt';
      g.beginPath();
      g.moveTo(X(a), Y(a));
      g.lineTo(X(b), Y(b));
      g.stroke();
      g.lineCap = 'round';
      g.globalAlpha = 1;
    } else {
      g.beginPath();
      g.moveTo(X(a), Y(a));
      g.lineTo(X(b) + 0.01, Y(b));
      g.stroke();
    }
    g.globalAlpha = 1;
    h.tex.needsUpdate = true;
  }
  function onPlane(h) {
    aimRay();
    inv.copy(h.mw).invert();
    lray.copy(ray).applyMatrix4(inv);
    const { p, r, u, n } = h.pl,
      d = lray.direction.dot(n);
    if (Math.abs(d) < 1e-4) return null;
    const t = tmp.subVectors(p, lray.origin).dot(n) / d;
    if (t < 0) return null;
    tmp.copy(lray.origin).addScaledVector(lray.direction, t).sub(p);
    return [clamp(tmp.dot(r), -h.w / 2, h.w / 2), clamp(tmp.dot(u), -h.hh / 2, h.hh / 2)];
  }
  const toolOf = (h) => {
    const k = held?.kind;
    if (k && (h.tools.includes(k) || INK[k] || WIDE[k])) return [k, held.o.ink ?? held.o.color ?? (k === h.tool ? h.color : INK[k])];
    if (k === 'marker') return ['pen', held.o.ink ?? h.color];
    if (k === 'sponge' || k === 'cloth') return ['eraser'];
    return [h.tool, h.tool === 'pen' ? h.color : (INK[h.tool] ?? h.color)];
  };
  function startDraw(h, g) {
    h.show();
    const q = g.by === 'key' ? (h.pen ??= [0, 0]) : onPlane(h);
    g.last = q;
    g.from = q;
    g.n = 0;
    g.wait = ptr.touch ? 0.05 : 0;
    [g.tool, g.color] = toolOf(h);
    if (q && g.tool !== 'tape' && !ptr.touch) stroke(h, q, q, g.tool, g.color);
    sound(g.tool === 'chalk' ? 'chalk' : g.tool === 'eraser' ? 'rub' : g.tool === 'tape' ? 'rip' : 'pen', h.c, 0.5);
    toolbar(h);
  }
  function drawing(h, g, dt) {
    let q;
    if (g.by === 'key') {
      q = [clamp(g.last[0] + g.keys.x * dt * 0.45, -h.w / 2, h.w / 2), clamp(g.last[1] + g.keys.y * dt * 0.45, -h.hh / 2, h.hh / 2)];
      h.pen = q;
    } else q = onPlane(h);
    if (!q) return;
    g.tip = q;
    if (!g.last) {
      g.last = g.from = q;
      return;
    }
    if (g.tool === 'tape') return;
    const d = hypot(q[0] - g.last[0], q[1] - g.last[1]);
    if (d < 0.0015) return;
    stroke(h, g.last, q, g.tool, g.color);
    g.last = q;
    g.n += d;
    if (g.n > 0.05) {
      g.n = 0;
      sound(
        g.tool === 'chalk' ? 'chalk' : g.tool === 'eraser' ? 'rub' : Math.random() < 0.04 ? 'squeak' : 'pen',
        h.c,
        clamp((d / dt) * 0.6, 0.15, 0.7),
      );
    }
    fire(h, 'stroke', g.last, h, api());
  }
  function endDraw(h, g) {
    if (g.tool === 'tape' && g.from && g.tip && hypot(g.tip[0] - g.from[0], g.tip[1] - g.from[1]) > 0.02) {
      stroke(h, g.from, g.tip, 'tape', g.color);
      sound('rip', h.c, 0.8);
    } else if (ptr.touch && g.last && g.tool !== 'tape') stroke(h, g.last, g.last, g.tool, g.color);
    learn(h);
    h.count();
    fire(h, 'change', h.value, h, api());
    if (h.save) {
      clearTimeout(h.st);
      h.st = setTimeout(() => {
        try {
          const c = document.createElement('canvas'),
            k = Math.min(1, 420 / Math.max(h.canvas.width, h.canvas.height));
          c.width = h.canvas.width * k;
          c.height = h.canvas.height * k;
          c.getContext('2d').drawImage(h.canvas, 0, 0, c.width, c.height);
          const u = c.toDataURL('image/webp', 0.6);
          if (u.length < 9e4) flag(h.save, u);
        } catch {
          /* no room */
        }
      }, 900);
    }
  }

  // ================================================================ trolleys, boards on wheels, chairs
  ctx.pushable = (o = {}) =>
    make('pushable', o, (h) => {
      const n = h.node,
        b = boxOf(n, h.box),
        at = worldAt(h, o.at);
      if (at) {
        n.position.copy(n.parent.worldToLocal(at));
        if (typeof o.r === 'number')
          n.quaternion.copy(n.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(tq.setFromAxisAngle(UP, o.r));
        wrote(n);
      }
      h.mw = n.matrixWorld;
      const e = new T.Euler().setFromQuaternion(n.getWorldQuaternion(new T.Quaternion()), 'YXZ'),
        s = b.getSize(V()).multiply(n.getWorldScale(V()));
      if (Array.isArray(o.size)) s.set(...o.size);
      h.size = s.toArray();
      h.mass = o.mass ?? 18;
      h.wheels = o.wheels !== false;
      h.yaw = e.y;
      h.stuff = o.stuff ?? 'metal';
      const c = b.getCenter(V()).applyMatrix4(h.mw),
        y = V().setFromMatrixPosition(h.mw).y;
      h.body = new Body('box', s.clone().multiplyScalar(0.5), 0);
      h.body.of = h;
      h.body.p.set(c.x, y + s.y / 2, c.z);
      h.body.e = 0.2;
      h.y = y;
      h.vw = 0;
      h.home = { p: h.body.p.clone(), yaw: h.yaw };
      h.q0 = tq.setFromAxisAngle(UP, -h.yaw).multiply(n.getWorldQuaternion(new T.Quaternion())).clone();
      h.o0 = V().setFromMatrixPosition(h.mw).sub(h.body.p).applyAxisAngle(UP, -h.yaw);
      h.body.q.setFromAxisAngle(UP, h.yaw);
      h.body.axes();
      const rr = (Math.min(s.x, s.z) / 2) * 0.96,
        L = Math.max(s.x, s.z) / 2 - rr,
        m = Math.max(1, Math.ceil(L / rr) + 1);
      h.discs = Array.from({ length: m }, (_, i) => {
        const q = m === 1 ? 0 : -L + (2 * L * i) / (m - 1);
        return s.x > s.z ? [q, 0] : [0, q];
      });
      h.rr = rr;
      if (o.solid) ctx.moveSolid(o.solid, []);
      h.set = (v) => {
        const p = vec(v, null);
        if (p) {
          h.body.p.x = p.x;
          h.body.p.z = p.z;
          if (Array.isArray(v) && typeof v[3] === 'number') h.yaw = v[3];
          carts.add(h);
        }
        return h;
      };
      Object.defineProperty(h, 'at', { get: () => h.body.p });
      const q = h.save ? flag(h.save) : null;
      if (Array.isArray(q) && q.length === 4) {
        h.y = q[1];
        h.body.p.set(q[0], q[1] + s.y / 2, q[2]);
        h.yaw = q[3];
        h.soloed = true;
        scene.attach(n);
        placeCart(h);
      }
      cartsAll.add(h);
    });
  const pose2 = (h) => ({ p: h.body.p, q: h.body.q });
  function placeCart(h) {
    const B = h.body,
      n = h.node;
    B.q.setFromAxisAngle(UP, h.yaw);
    B.axes();
    n.position.copy(h.o0).applyAxisAngle(UP, h.yaw).add(B.p);
    n.quaternion.copy(B.q).multiply(h.q0);
    n.updateMatrix();
    n.updateMatrixWorld(true);
    h.mw = n.matrixWorld;
    h.box.getCenter(h.c).applyMatrix4(h.mw);
    put(h);
    if (h.riders) carryRiders(h, B.p, B.q, B.v);
    for (const s of h.seats ?? []) s.follow();
  }
  function rollCart(h) {
    if (!carts.has(h)) {
      carts.add(h);
      if (!h.soloed) {
        h.soloed = true;
        if (h.node.parent !== scene) scene.attach(h.node);
      }
      if (!h.riders)
        collect(h, pose2(h), (q) => {
          const B = h.body,
            b = q.body.p.y - q.body.up;
          B.local(q.body.p, tmp3);
          return Math.abs(tmp3.x) < B.h.x && Math.abs(tmp3.z) < B.h.z && b > h.y + 0.05 && b < B.p.y + B.h.y + 0.06;
        });
      fire(h, 'move', h, api());
    }
    h.rest = 0;
  }
  function gripCart(h, g) {
    rollCart(h);
    const B = h.body,
      l = B.local(g.pt, V());
    if (g.by !== 'ptr') {
      B.local(tmp.set(P.x, B.p.y, P.z), l);
    }
    l.x = clamp(l.x, -B.h.x, B.h.x);
    l.z = clamp(l.z, -B.h.z, B.h.z);
    h.gripped = { l, y: g.pt.y };
    sound(h.stuff, g.pt, 0.3);
  }
  const oxz = { x: 0, z: 0 };
  function hitCart(h, wx, wz, nx, nz, d) {
    const B = h.body,
      rx = wx - B.p.x,
      rz = wz - B.p.z;
    B.p.x += nx * d;
    B.p.z += nz * d;
    const I = (h.mass * (B.h.x ** 2 + B.h.z ** 2)) / 3,
      t = rz * nx - rx * nz,
      vn = (B.v.x + h.vw * rz) * nx + (B.v.z - h.vw * rx) * nz;
    if (vn < 0) {
      const j = (-1.25 * vn) / (1 / h.mass + (t * t) / I);
      B.v.x += (nx * j) / h.mass;
      B.v.z += (nz * j) / h.mass;
      h.vw += (t * j) / I;
      if (vn < -0.5 && time - (h.bang ?? -1) > 0.15) {
        h.bang = time;
        sound(h.stuff, [wx, B.p.y, wz], clamp(-vn * 0.3, 0.1, 0.9));
        fire(h, 'hit', -vn, h, api());
        if (vn < -1.7 && h.riders) {
          const L = h.riders.map((r) => r.t);
          letRiders(h, true);
          for (const t of L) t.body.v.set(nx * vn * -0.2 - nx * -vn * 0.9, 0.3, nz * vn * -0.2 - nz * -vn * 0.9);
        }
      }
    }
    h.yaw += clamp(t * d * 0.8, -0.05, 0.05);
  }
  function runCarts(dt) {
    for (const h of carts) {
      const B = h.body,
        g = h.gripped;
      let ax = 0,
        az = 0,
        at = 0;
      if (g) {
        tmp.set(g.l.x, 0, g.l.z).applyAxisAngle(UP, h.yaw);
        const wx = B.p.x + tmp.x,
          wz = B.p.z + tmp.z;
        let tx, tz;
        const lead = grab?.h === h && grab.by === 'ptr' && P.v < 0.25;
        if (lead) {
          aimRay();
          const y = clamp(g.y, h.y + 0.1, h.y + 1.3),
            t = (y - ray.origin.y) / (ray.direction.y || -1e-3);
          if (t > 0 && t < 9) {
            tx = ray.origin.x + ray.direction.x * t;
            tz = ray.origin.z + ray.direction.z * t;
          } else {
            tx = wx;
            tz = wz;
          }
          const dx = tx - P.x,
            dz = tz - P.z,
            d = hypot(dx, dz);
          if (d > 1.7) {
            tx = P.x + (dx / d) * 1.7;
            tz = P.z + (dz / d) * 1.7;
          }
          if (d < 0.45) {
            tx = P.x + (dx / (d || 1)) * 0.45;
            tz = P.z + (dz / (d || 1)) * 0.45;
          }
        } else {
          tx = P.x + Math.sin(P.h) * 0.52;
          tz = P.z + Math.cos(P.h) * 0.52;
        }
        const w = 11 / (1 + h.mass * 0.018),
          vx = B.v.x + h.vw * tmp.z,
          vz = B.v.z - h.vw * tmp.x,
          pv = lead ? 0 : 0.9;
        ax = (tx - wx) * w * w - (vx - Math.sin(P.h) * P.v * pv) * 1.7 * w;
        az = (tz - wz) * w * w - (vz - Math.cos(P.h) * P.v * pv) * 1.7 * w;
        const a = hypot(ax, az),
          m = 900 / (h.mass + 12);
        if (a > m) {
          ax *= m / a;
          az *= m / a;
        }
        const I = (B.h.x ** 2 + B.h.z ** 2) / 3;
        at = (tmp.z * ax - tmp.x * az) / (I + tmp.x ** 2 + tmp.z ** 2);
        if (hypot(tx - wx, tz - wz) > 1.6 && grab?.h === h) end();
      }
      const n = 2,
        d = dt / n;
      for (let i = 0; i < n; i++) {
        const fr = Math.exp(-d * (h.wheels ? (g ? 1.5 : 0.85) : 7)),
          fw = Math.exp(-d * (h.wheels ? (g ? 4 : 1.8) : 8));
        B.v.x = (B.v.x + ax * d) * fr;
        B.v.z = (B.v.z + az * d) * fr;
        h.vw = clamp((h.vw + at * d) * fw, -7, 7);
        const x0 = B.p.x,
          z0 = B.p.z,
          y0 = h.yaw;
        B.p.x += B.v.x * d;
        B.p.z += B.v.z * d;
        h.yaw += h.vw * d;
        const s = Math.sin(h.yaw),
          c = Math.cos(h.yaw);
        let fall = false;
        for (const [lx, lz] of h.discs) {
          const wx = B.p.x + lx * c + lz * s,
            wz = B.p.z - lx * s + lz * c;
          const fy = ctx.heightAt(wx, wz, h.y - 0.3);
          if (Math.abs(fy - h.y) > 0.16) {
            fall = true;
          }
          oxz.x = wx;
          oxz.z = wz;
          ctx.pushOut(oxz, h.y, h.rr);
          let dx = oxz.x - wx,
            dz = oxz.z - wz,
            l = hypot(dx, dz);
          if (l > 1e-4) hitCart(h, wx - (dx / l) * h.rr, wz - (dz / l) * h.rr, dx / l, dz / l, Math.min(l, 0.3));
          near(wx, wz, 1.6, (q) => {
            if (q === h || q.type !== 'pushable') return;
            const qs = Math.sin(q.yaw),
              qc = Math.cos(q.yaw);
            for (const [a, b] of q.discs) {
              const ux = q.body.p.x + a * qc + b * qs,
                uz = q.body.p.z - a * qs + b * qc,
                ex = wx - ux,
                ez = wz - uz,
                e = hypot(ex, ez) || 1e-3,
                o = h.rr + q.rr - e;
              if (o > 0 && Math.abs(q.y - h.y) < 1) {
                const k = q.mass / (q.mass + h.mass);
                rollCart(q);
                const vx = B.v.x - q.body.v.x,
                  vz = B.v.z - q.body.v.z,
                  vn = (vx * ex + vz * ez) / e;
                if (vn < 0) {
                  const j = (-1.3 * vn) / (1 / h.mass + 1 / q.mass);
                  B.v.x += ((ex / e) * j) / h.mass;
                  B.v.z += ((ez / e) * j) / h.mass;
                  q.body.v.x -= ((ex / e) * j) / q.mass;
                  q.body.v.z -= ((ez / e) * j) / q.mass;
                  if (vn < -0.4) sound(h.stuff, B.p, clamp(-vn * 0.3, 0, 1));
                }
                B.p.x += (ex / e) * o * k;
                B.p.z += (ez / e) * o * k;
                q.body.p.x -= (ex / e) * o * (1 - k);
                q.body.p.z -= (ez / e) * o * (1 - k);
              }
            }
          });
          for (const f of host.folk?.() ?? [])
            if (f.p && Math.abs(f.y - h.y) < 1) {
              const ex = wx - f.x,
                ez = wz - f.z,
                e = hypot(ex, ez) || 1e-3,
                o = h.rr + 0.27 - e;
              if (o > 0) {
                const v = hypot(B.v.x, B.v.z);
                hitCart(h, wx - (ex / e) * h.rr, wz - (ez / e) * h.rr, ex / e, ez / e, Math.min(o, 0.2));
                if (v > 1.2) host.hitPerson?.(f, v, h);
              }
            }
        }
        if (fall) {
          B.p.x = x0;
          B.p.z = z0;
          h.yaw = y0;
          B.v.x *= -0.3;
          B.v.z *= -0.3;
          h.vw *= -0.3;
        }
      }
      const fy = ctx.heightAt(B.p.x, B.p.z, h.y - 0.3);
      if (Math.abs(fy - h.y) < 0.5) h.y += (fy - h.y) * ease(14, dt);
      B.p.y = h.y + B.h.y;
      B.w.set(0, h.vw, 0);
      placeCart(h);
      const v = hypot(B.v.x, B.v.z) + Math.abs(h.vw) * 0.3;
      if (v > 0.15 && Math.random() < dt * (h.wheels ? 14 : 10))
        sound(h.wheels ? (Math.random() < 0.05 ? 'squeak' : 'roll') : 'scrape', B.p, clamp(v * 0.25, 0.04, 0.45));
      h.rest = v < 0.02 && !g ? (h.rest ?? 0) + dt : 0;
      if (h.rest > 0.4) {
        B.v.set(0, 0, 0);
        h.vw = 0;
        carts.delete(h);
        letRiders(h, false);
        if (h.save)
          flag(
            h.save,
            [B.p.x, h.y, B.p.z, h.yaw].map((x) => Math.round(x * 1e3) / 1e3),
          );
        fire(h, 'rest', h, api());
      }
    }
  }

  // ---- the player's own body against all this
  const lp = V();
  function body(dt) {
    if (seat) return;
    const vx = Math.sin(P.h) * P.v,
      vz = Math.cos(P.h) * P.v;
    shove(dt);
    near(P.x, P.z, 1.8, (h) => {
      if (h.gone || h.held || h.carrier || (h.type !== 'thing' && h.type !== 'pushable')) return;
      const B = h.body,
        dx0 = B.p.x - P.x,
        dz0 = B.p.z - P.z;
      if (hypot(dx0, dz0) > B.R + 0.34) return;
      const lo = B.p.y - B.up,
        hi = B.p.y + B.up;
      if (lo > P.y + 1.55 || hi < P.y + 0.015) return;
      const cart = h.type === 'pushable',
        heavy = cart || h.mass > 14;
      B.local(lp.set(P.x, clamp(B.p.y, P.y, P.y + 1.5), P.z), lp);
      let cx, cz, d, nx, nz;
      if (cart) {
        cx = clamp(lp.x, -B.h.x, B.h.x);
        cz = clamp(lp.z, -B.h.z, B.h.z);
        let ex = lp.x - cx,
          ez = lp.z - cz;
        d = hypot(ex, ez);
        if (d < 1e-4) {
          const a = B.h.x - Math.abs(lp.x),
            b = B.h.z - Math.abs(lp.z);
          if (a < b) {
            ex = Math.sign(lp.x) || 1;
            ez = 0;
            cx = ex * B.h.x;
            d = -a;
          } else {
            ex = 0;
            ez = Math.sign(lp.z) || 1;
            cz = ez * B.h.z;
            d = -b;
          }
        } else {
          ex /= d;
          ez /= d;
        }
        const s = Math.sin(h.yaw),
          c = Math.cos(h.yaw);
        nx = ex * c + ez * s;
        nz = -ex * s + ez * c;
        tmp.set(cx, 0, cz).applyAxisAngle(UP, h.yaw).add(B.p);
      } else {
        const l = hypot(dx0, dz0) || 1e-3;
        nx = -dx0 / l;
        nz = -dz0 / l;
        d = l - B.proj(tmp.set(nx, 0, nz));
        tmp.set(B.p.x + nx * (l - d), B.p.y, B.p.z + nz * (l - d));
      }
      const o = 0.29 - d;
      if (o <= 0) return;
      const into = -(vx * nx + vz * nz);
      if (cart) {
        if (h.gripped && o < 0.1) return;
        if (into > 0.1 && !h.gripped) {
          rollCart(h);
          const k = clamp(1.25 - h.mass * 0.007, 0.35, 1.15),
            rx = tmp.x - B.p.x,
            rz = tmp.z - B.p.z,
            vn = -((B.v.x + h.vw * rz) * nx + (B.v.z - h.vw * rx) * nz),
            w = into * k;
          if (vn < w) {
            const t = -(rz * nx - rx * nz),
              I = (B.h.x ** 2 + B.h.z ** 2) / 3,
              j = (w - vn) / (1 + (t * t) / I);
            B.v.x -= nx * j;
            B.v.z -= nz * j;
            h.vw += (t * j) / I;
            if (w - vn > 0.8) sound(h.stuff, B.p, 0.3);
          }
        }
        const m = h.gripped ? 1 : 0.7;
        P.x += nx * o * m;
        P.z += nz * o * m;
        return;
      }
      if (lo > P.y + 0.62 && !awake.has(h)) return;
      if ((h.nokick ?? 0) > time) return;
      if (heavy && hi > P.y + 0.3) {
        P.x += nx * o;
        P.z += nz * o;
        if (into > 0.5) {
          wake(h);
          B.v.x -= ((nx * into * 4) / (h.mass + 6)) * 0.6;
          B.v.z -= ((nz * into * 4) / (h.mass + 6)) * 0.6;
        }
        return;
      }
      const rel = into + (B.v.x * nx + B.v.z * nz);
      if (into < 0.15 || rel < 0.05) return;
      wake(h);
      if (!awake.has(h)) return;
      const ball = B.shape === 'ball',
        k = ball ? 1.35 : clamp(7 / (h.mass + 6), 0.3, 1.1),
        run = P.v > 4.4;
      B.v.x -= nx * rel * k;
      B.v.z -= nz * rel * k;
      if (ball) {
        B.v.y = Math.max(B.v.y, Math.min(3.4, P.v * (run ? 0.5 : 0.22) * (0.6 + Math.random() * 0.7)));
        if (P.air) B.v.y += 2;
        if (rel > 1) {
          sound('kick', B.p, clamp(rel * 0.18, 0.2, 1));
          fire(h, 'kick', rel, h, api());
        }
      } else {
        B.w.addScaledVector(tmp.set(nz, 0, -nx), -rel * 1.4);
        B.v.y = Math.max(B.v.y, 0.35 * Math.min(3, rel));
        if (rel > 1) sound(h.stuff, B.p, clamp(rel * 0.12, 0.1, 0.7));
      }
      h.nokick = time + 0.12;
      fire(h, 'bump', rel, h, api());
    });
    for (const p of puddles)
      if (
        p.a > 0.5 &&
        P.v > 4.6 &&
        !P.air &&
        Math.abs(p.m.position.y - P.y) < 0.2 &&
        hypot(p.m.position.x - P.x, p.m.position.z - P.z) < p.r * 0.8 &&
        time - (p.slip ?? -9) > 6
      ) {
        p.slip = time;
        host.slip?.();
        sound('splash', p.m.position, 0.8);
        sound('squeak', p.m.position, 0.8);
      }
  }

  // ================================================================ sitting
  ctx.seat = (o = {}) => {
    const h = make('seat', o, (h) => {
      const at =
        worldAt(h, o.at) ??
        (o.mesh ? boxOf(o.mesh).getCenter(V()).applyMatrix4(o.mesh.matrixWorld).setY(new T.Box3().setFromObject(o.mesh).min.y) : V());
      h.pos = at;
      h.h = o.h ?? 0;
      h.height = o.height ?? { chair: 0.46, bench: 0.45, sofa: 0.42, floor: 0.02, bed: 0.5 }[h.kind] ?? 0.46;
      h.kind ||= 'chair';
      const cart = o.rides?.type === 'pushable' ? o.rides : null;
      h.cart = cart;
      const w = h.kind === 'bed' ? 0.45 : h.kind === 'floor' ? 0.35 : 0.25;
      h.box.set(
        V(-w, h.kind === 'floor' ? 0 : h.height * 0.5, -(h.kind === 'bed' ? 0.95 : w)),
        V(w, h.height + (h.kind === 'bed' ? 0.12 : 0.18), h.kind === 'bed' ? 0.95 : w),
      );
      h.mw = new T.Matrix4();
      h.sink = { floor: -0.62, bed: -0.5 }[h.kind] ?? h.height - 0.78;
      if (cart) {
        const inC = () => {
          const B = cart.body,
            l = B.local(at, V()),
            dh = h.h - cart.yaw;
          h.follow = () => {
            h.pos.copy(l).applyAxisAngle(UP, cart.yaw).add(cart.body.p);
            h.h = cart.yaw + dh;
            h.mw.makeRotationY(h.h).setPosition(h.pos);
            h.c.copy(h.pos).y += h.height;
            put(h);
          };
          (cart.seats ??= []).push(h);
          h.follow();
        };
        cart.ready ? inC() : later(inC);
      }
      h.mw.makeRotationY(h.h).setPosition(h.pos);
      h.node = null;
    });
    Object.defineProperty(h, 'value', { get: () => (seat === h ? 1 : 0) });
    h.set = (v) => {
      v ? sit(h) : seat === h && stand();
      return h;
    };
    return h;
  };
  function sit(h) {
    if (seat === h || P.air) return;
    if (seat) stand(true);
    seat = h;
    h.t = 0;
    h.from = { x: P.x, y: P.y, z: P.z, h: P.h };
    P.v = 0;
    learn(h);
    sound(h.kind === 'sofa' || h.kind === 'bed' ? 'cloth' : 'wood', h.pos, 0.5);
    if (h.kind === 'sofa' || h.kind === 'bed') sound('squeak', h.pos, 0.25, 0.6);
    fire(h, 'sit', h, api());
    dress();
  }
  function stand(quiet) {
    const h = seat;
    if (!h) return;
    seat = null;
    const s = Math.sin(h.h),
      c = Math.cos(h.h);
    let out = null;
    for (const [f, r] of [
      [0.62, 0],
      [0.62, 0.5],
      [0.62, -0.5],
      [0, 0.75],
      [0, -0.75],
      [-0.75, 0],
    ]) {
      const p = { x: h.pos.x + s * f + c * r, z: h.pos.z + c * f - s * r },
        x = p.x,
        z = p.z;
      ctx.pushOut(p, h.pos.y, 0.3);
      if (hypot(p.x - x, p.z - z) < 0.12) {
        out = p;
        break;
      }
      out ??= p;
    }
    P.x = out.x;
    P.z = out.z;
    P.y = h.from.y !== undefined && Math.abs(h.from.y - h.pos.y) < 1.2 ? ctx.heightAt(P.x, P.z, h.pos.y + 0.2) : h.pos.y;
    if (!quiet) {
      sound('cloth', h.pos, 0.3);
      fire(h, 'up', h, api());
    }
    dress();
  }
  function seated(dt, mx, my, m) {
    const h = seat;
    h.t += dt;
    const k = sm(h.t / 0.35),
      back = h.kind === 'bed' ? 0 : -0.02;
    P.x = h.from.x + (h.pos.x + Math.sin(h.h) * back - h.from.x) * k;
    P.z = h.from.z + (h.pos.z + Math.cos(h.h) * back - h.from.z) * k;
    P.y = h.pos.y;
    P.h = h.from.h + wrap(h.h - h.from.h) * k;
    P.v = 0;
    if (k < 1 || grab) return true;
    if (h.cart?.wheels && m > 0.3 && h.o.scoot !== false) {
      const c = h.cart,
        y = host.yaw(),
        a = Math.atan2(-mx, -my) + y,
        f = hypot(c.body.v.x, c.body.v.z) < 2.4 ? 5.5 : 0;
      rollCart(c);
      c.body.v.x += Math.sin(a) * f * m * dt;
      c.body.v.z += Math.cos(a) * f * m * dt;
      c.vw += clamp(wrap(a - h.h), -1, 1) * 5 * dt * m;
      h.kick = (h.kick ?? 0) + dt;
      if (h.kick > 0.6) {
        h.kick = 0;
        sound('scrape', h.pos, 0.3);
      }
      return true;
    }
    if (m > 0.4 && h.t > 0.6) {
      stand();
      return false;
    }
    return true;
  }

  // ================================================================ pouring, spilling, puddles
  ctx.pour = (o = {}) => {
    const h = make('pour', o, (h) => {
      h.box.set(V(), V(0.01, 0.01, 0.01));
      if (fixed(h)) {
        h.pos = vec(o.from.at, null);
        if (!h.pos) throw new Error('ctx.pour: from.at should be [x, y, z]');
        sources.push(h);
        h.mw = new T.Matrix4().setPosition(h.pos);
      }
      h.node = null;
    });
    if (o.from === undefined || o.into === undefined) {
      warn(new Error('ctx.pour needs from and into'));
      return h;
    }
    rules.push(h);
    const rm = h.remove;
    h.remove = () => {
      rules.splice(rules.indexOf(h), 1);
      const i = sources.indexOf(h);
      if (i >= 0) sources.splice(i, 1);
      rm();
    };
    h.rate = o.rate ?? 0.14;
    later(() => {
      for (const t of all) if (t.type === 'thing') vessel(t);
    });
    return h;
  };
  const fixed = (r) => !!r.o.from && typeof r.o.from === 'object' && !!r.o.from.at && !r.o.from.type;
  const isKind = (a, t) =>
    a === undefined || (typeof a === 'function' ? !!a(t) : (Array.isArray(a) ? a : [a]).some((k) => k === t.kind || k === t));
  function vessel(h) {
    for (const r of rules) {
      const src = !fixed(r) && isKind(r.o.from, h),
        dst = isKind(r.o.into, h);
      if (!src && !dst) continue;
      if (h.level === undefined) h.level = src ? 1 : 0;
      h.vol ??= h.o.volume ?? clamp(h.size[0] * h.size[1] * h.size[2] * 500, 0.12, 3);
      if (src) h.color ??= r.o.color ?? '#5a3420';
      h.source ||= src;
      h.home.level ??= h.level;
      vessels.add(h);
      if (dst && h.o.fill !== false && !(h.o.spout && !h.o.fill) && !h.liquid) {
        const g =
          h.body.shape === 'box'
            ? new T.PlaneGeometry(h.size[0] * 0.84, h.size[2] * 0.84)
            : new T.CircleGeometry(h.o.inner ?? h.size[0] * 0.43, low ? 20 : 36);
        g.rotateX(-Math.PI / 2);
        h.liquid = new T.Mesh(g, new T.MeshStandardMaterial({ color: h.color ?? r.o.color ?? '#5a3420', roughness: 0.12, metalness: 0 }));
        h.liquid.userData.hull = true;
        h.node.add(h.liquid);
        showLevel(h);
      }
    }
    if (h.level > 0 && h.liquid) showLevel(h);
  }
  function showLevel(h) {
    const L = h.liquid;
    if (!L) return;
    const c = h.box.getCenter(tmp),
      y0 = h.box.min.y,
      y1 = h.box.max.y,
      s = h.node.scale;
    L.visible = h.level > 0.02;
    L.position.set(c.x, y0 + (y1 - y0) * (0.12 + 0.76 * clamp(h.level, 0, 1)), c.z);
    L.scale.set(1 / (s.x || 1), 1, 1 / (s.z || 1));
    if (h.color) L.material.color.set(h.color);
  }
  function setLevel(h, v) {
    h.level = clamp(+v || 0, 0, 1.05);
    showLevel(h);
  }
  const puddles = [],
    pg = new T.CircleGeometry(1, 28);
  function puddle(x, y, z, amount, color = '#5a3420') {
    let p = puddles.find(
      (q) => q.a > 0 && hypot(q.m.position.x - x, q.m.position.z - z) < q.r + 0.12 && Math.abs(q.m.position.y - y) < 0.06,
    );
    if (!p) {
      p = puddles.find((q) => q.a <= 0);
      if (!p) {
        if (puddles.length >= 14) p = puddles.reduce((a, b) => (b.a < a.a ? b : a));
        else {
          const m = new T.Mesh(
            pg,
            new T.MeshStandardMaterial({
              transparent: true,
              roughness: 0.08,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            }),
          );
          m.material.onBeforeCompile = (s) => {
            s.vertexShader = s.vertexShader
              .replace('#include <common>', '#include <common>\nvarying vec2 vP;')
              .replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nfloat an=atan(position.y,position.x);transformed.xy*=.82+.13*sin(an*3.+modelMatrix[3].x*9.)+.07*sin(an*7.+modelMatrix[3].z*5.);vP=position.xy;',
              );
            s.fragmentShader = s.fragmentShader
              .replace('#include <common>', '#include <common>\nvarying vec2 vP;')
              .replace(
                '#include <opaque_fragment>',
                'diffuseColor.a*=smoothstep(1.,.86,length(vP))*(.75+.25*smoothstep(.5,.95,length(vP)));\n#include <opaque_fragment>',
              );
          };
          m.material.customProgramCacheKey = () => 'puddle';
          m.rotation.x = -Math.PI / 2;
          m.receiveShadow = true;
          m.renderOrder = 1;
          scene.add(m);
          p = { m, r: 0, v: 0, a: 0 };
          puddles.push(p);
        }
      }
      p.v = 0;
      p.r = 0.03;
      p.m.position.set(x, y + 0.004, z);
      p.m.material.color.set(color);
    }
    p.v += amount;
    p.a = 1;
    p.t = 0;
    return p;
  }
  function spill(h, share) {
    if (!(share > 0.002) || !(h.level > 0)) return;
    share = Math.min(share, h.level);
    h.level -= share;
    const B = h.body,
      a = B.ax[1],
      x = B.p.x + a.x * B.h.y + (a.y > 0.9 ? B.v.x * 0.03 : 0),
      z = B.p.z + a.z * B.h.y + (a.y > 0.9 ? B.v.z * 0.03 : 0),
      y = support(x, z, B.p.y, h);
    puddle(x, y, z, share * (h.vol ?? 0.3), h.color);
    if (Math.random() < 0.7)
      for (let i = 0; i < Math.min(8, 2 + share * 20); i++)
        dropAt(
          B.p.x + a.x * B.h.y,
          B.p.y + a.y * B.h.y * 0.8,
          B.p.z + a.z * B.h.y,
          B.v.x * 0.5 + (Math.random() - 0.5) * 1.4,
          0.6 + Math.random(),
          B.v.z * 0.5 + (Math.random() - 0.5) * 1.4,
          y,
          h.color,
        );
    if (share > 0.03 || Math.random() < 0.2) sound('splash', B.p, clamp(share * 3, 0.2, 0.9));
    showLevel(h);
    if (time - (h.said ?? -9) > 0.6) {
      h.said = time;
      fire(h, 'spill', share, h, api());
      for (const r of rules) if (isKind(r.o.into, h)) fire(r, 'spill', share, h, api());
    }
  }
  const DROPS = low ? 24 : 60,
    dropM = new T.InstancedMesh(new T.SphereGeometry(0.008, 6, 5), new T.MeshStandardMaterial({ roughness: 0.15 }), DROPS),
    dropL = [];
  dropM.count = 0;
  dropM.frustumCulled = false;
  dropM.visible = false;
  scene.add(dropM);
  const dc = new T.Color();
  function dropAt(x, y, z, vx, vy, vz, f, color) {
    if (dropL.length < DROPS) dropL.push({ x, y, z, vx, vy, vz, f, c: color ?? '#5a3420' });
  }
  function runDrops(dt) {
    if (!dropL.length) {
      if (dropM.visible) dropM.visible = false;
      return;
    }
    let n = 0;
    for (let i = dropL.length - 1; i >= 0; i--) {
      const d = dropL[i];
      d.vy -= 9.8 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < d.f) {
        if (Math.random() < 0.18) puddle(d.x, d.f, d.z, 0.004, d.c);
        dropL.splice(i, 1);
      }
    }
    for (const d of dropL) {
      tm.makeTranslation(d.x, d.y, d.z);
      dropM.setMatrixAt(n, tm);
      dropM.setColorAt(n++, dc.set(d.c));
    }
    dropM.count = n;
    dropM.visible = n > 0;
    dropM.instanceMatrix.needsUpdate = true;
    if (dropM.instanceColor) dropM.instanceColor.needsUpdate = true;
  }
  const dry = (dt) => {
    for (const p of puddles) {
      if (p.a <= 0) continue;
      p.t += dt;
      const r = 0.05 + Math.sqrt(p.v) * 0.42;
      p.r += (r - p.r) * ease(2.2, dt);
      p.m.scale.setScalar(p.r);
      if (p.t > 14) p.a -= dt / 40;
      p.m.material.opacity = clamp(p.a, 0, 1) * 0.72;
      p.m.visible = p.a > 0;
      if (p.a <= 0) p.v = 0;
    }
  };
  /** A stream from a to b. */
  const streams = [];
  function stream(i, a, y1, r, color) {
    let m = streams[i];
    if (!m) {
      m = streams[i] = new T.Mesh(
        new T.CylinderGeometry(1, 0.7, 1, 10, 1, true),
        new T.MeshStandardMaterial({ roughness: 0.1, transparent: true, opacity: 0.85 }),
      );
      scene.add(m);
    }
    m.visible = true;
    m.used = true;
    const l = Math.max(0.01, a.y - y1);
    m.position.set(a.x, y1 + l / 2, a.z);
    const w = r * (1 + 0.12 * Math.sin(time * 31));
    m.scale.set(w, l, w);
    m.material.color.set(color ?? '#cfe6ee');
  }
  let pouring = null;
  const spout = V(),
    pdir = V();
  const ruleFor = (t, u) => rules.find((r) => !fixed(r) && isKind(r.o.from, t) && isKind(r.o.into, u) && u !== t && t.level > 0);
  function pourTarget(t, x, z) {
    let b = null,
      bd = 0.24;
    near(x, z, 1, (u) => {
      if (u.type !== 'thing' || u === t || u.held || u.level === undefined || !ruleFor(t, u) || u.body.ax[1].y < 0.8) return;
      const d = hypot(u.body.p.x - x, u.body.p.z - z) - u.size[0] * 0.3;
      if (d < bd) {
        bd = d;
        b = u;
      }
    });
    return b;
  }
  function runPour(dt) {
    let si = 0;
    for (const s of streams) s.used = false;
    const t = grab?.h?.type === 'thing' && grab.h.mode === 'drag' ? grab.h : held;
    let u = null;
    if (t?.source && t.level > 0) {
      if (grab?.kind === 'pour') u = grab.u;
      else if (grab?.h === t) {
        const a = grab.aim ?? t.body.p;
        u = pourTarget(t, a.x, a.z);
        if (u && grab.t < 0.25) u = null;
      }
    }
    if (u) {
      const r = ruleFor(t, u);
      if (!r) u = null;
      else {
        if (pouring?.u !== u || pouring.t !== t) pouring = { t, u, r, k: 0, a: 0 };
        const p = pouring;
        p.a += dt;
        const B = t.body,
          C = u.body;
        pdir.set(C.p.x - P.x, 0, C.p.z - P.z).normalize();
        let lx, ly, yaw;
        const so = vec(t.o.spout, null);
        if (so) {
          so.sub(t.box.getCenter(tmp));
          yaw = Math.atan2(pdir.x, pdir.z) - Math.atan2(so.x, so.z) + (p.side ??= Math.PI / 2);
          lx = hypot(so.x, so.z);
          ly = so.y;
        } else {
          yaw = Math.atan2(pdir.x, pdir.z) + (p.side ??= Math.PI / 2);
          lx = B.shape === 'box' ? B.h.z : B.r;
          ly = B.h.y;
        }
        const full = t.level,
          need = so ? 0.35 + (1 - full) * 0.75 : 0.5 + (1 - full) * 0.95;
        p.k += (Math.min(1, Math.max(0, p.a - 0.22) * 1.6) - p.k) * ease(6, dt);
        const ang = p.k * (need + 0.22),
          dx = Math.sin(Math.atan2(pdir.x, pdir.z) + p.side),
          dz = Math.cos(Math.atan2(pdir.x, pdir.z) + p.side);
        t.aimQ ??= new T.Quaternion();
        t.aimQ.setFromAxisAngle(UP, yaw).premultiply(tq2.setFromAxisAngle(tmp3.set(dz, 0, -dx), ang));
        const ox = lx * Math.cos(ang) + ly * Math.sin(ang),
          oy = -lx * Math.sin(ang) + ly * Math.cos(ang),
          top = C.p.y + u.size[1] / 2 + 0.05 + Math.min(0.06, t.size[1] * 0.2);
        const go = grab?.kind === 'pour' ? (t.want ??= V()) : grab.target;
        go.set(C.p.x - dx * ox, top - oy, C.p.z - dz * ox);
        if (ang > need - 0.12 && B.p.distanceTo(go) < 0.16) {
          const f = clamp((ang - need + 0.12) / 0.34, 0, 1),
            q = Math.min(t.level * t.vol, r.rate * f * dt * (1 + u.vol));
          spout.set(B.p.x + dx * ox, B.p.y + oy, B.p.z + dz * ox);
          t.level = Math.max(0, t.level - q / t.vol);
          if (!u.color || u.level < 0.02) u.color = t.color;
          else if (u.color !== t.color)
            u.color =
              '#' +
              dc
                .set(u.color)
                .lerp(new T.Color(t.color), clamp(q / u.vol / Math.max(0.1, u.level), 0, 1))
                .getHexString();
          const l0 = u.level;
          u.level += q / u.vol;
          stream(si++, spout, C.p.y - u.size[1] / 2 + u.size[1] * (0.12 + 0.76 * Math.min(1, u.level)), 0.004 + 0.005 * f, t.color);
          if (Math.random() < dt * 14) sound('pour', C.p, 0.5, 0.7 + u.level * 0.9);
          if (u.level > 1) {
            const ex = (u.level - 1) * u.vol;
            u.level = 1;
            const a = Math.random() * 6.28,
              x = C.p.x + Math.cos(a) * u.size[0] * 0.4,
              z = C.p.z + Math.sin(a) * u.size[0] * 0.4;
            puddle(C.p.x, support(C.p.x + Math.cos(a) * u.size[0], C.p.z + Math.sin(a) * u.size[0], C.p.y, u), C.p.z, ex, t.color);
            if (Math.random() < dt * 12)
              dropAt(x, C.p.y + u.size[1] / 2, z, Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3, C.p.y - u.size[1] / 2, t.color);
            if (!u.over || time - u.over > 1.2) {
              u.over = time;
              sound('splash', C.p, 0.5);
              fire(r, 'spill', ex, u, api());
              fire(u, 'spill', ex, u, api());
            }
          }
          showLevel(u);
          showLevel(t);
          if (Math.floor(l0 * 50) !== Math.floor(u.level * 50)) fire(r, 'level', u.level, u, api());
          if (t.level <= 0) {
            fire(r, 'empty', t, api());
            fire(t, 'empty', t, api());
          }
        }
      }
    }
    if (!u) pouring = null;
    // what stands crooked or is swung about loses what is in it
    for (const h of awake) {
      if (!(h.level > 0) || pouring?.t === h || h.o.lid) continue;
      const B = h.body,
        up = B.ax[1].y,
        lim = up > (h.source ? 0.7 : 0.98) ? 1 : clamp((up + 0.1) / 1.0, 0, 1);
      let ex = h.level - lim;
      if (h.held && h.level > 0.75 && !h.source) {
        const a = tmp.subVectors(B.v, h.pv ?? B.v).length() / Math.max(dt, 0.008);
        if (a > 34) ex = Math.max(ex, 0.02);
      }
      (h.pv ??= V()).copy(B.v);
      if (ex > 0.004) spill(h, Math.min(ex, dt * 2.4));
    }
    for (const s of sources) {
      if (typeof s.o.from.at === 'function') s.pos = vec(s.o.from.at, s.pos);
      if (Math.abs(s.pos.x - P.x) > 12 || Math.abs(s.pos.z - P.z) > 12) continue;
      let f = 0;
      try {
        f = clamp(+(s.o.from.flow?.() ?? 0) || 0, 0, 1);
      } catch (e) {
        warn(e);
      }
      if (f < 0.03) continue;
      const { x, y, z } = s.pos;
      let u = null,
        top = s.o.from.drain ?? support(x, z, y, null, false);
      near(x, z, 0.6, (q) => {
        if (q.type !== 'thing' || q.level === undefined || q.gone || !isKind(s.o.into, q) || q.body.ax[1].y < 0.7) return;
        if (hypot(q.body.p.x - x, q.body.p.z - z) < q.size[0] * 0.6 + 0.02 && q.body.p.y < y) u = q;
      });
      if (u) {
        if (u.level < 0.02 || !u.color) u.color = s.o.color ?? '#cfe6ee';
        const l0 = u.level;
        u.level = Math.min(1, u.level + (s.rate * f * dt) / u.vol);
        top = u.body.p.y - u.size[1] / 2 + u.size[1] * (0.12 + 0.76 * u.level);
        showLevel(u);
        if (Math.floor(l0 * 50) !== Math.floor(u.level * 50)) fire(s, 'level', u.level, u, api());
        if (u.level >= 1 && Math.random() < dt * 8) {
          dropAt(x, top, z, Math.random() - 0.5, 0.6, Math.random() - 0.5, top - u.size[1], u.color);
        }
      }
      stream(si++, s.pos, top, 0.0035 + 0.0065 * f, s.o.color ?? '#cfe6ee');
      if (Math.random() < dt * (6 + 9 * f)) sound('pour', s.pos, 0.22 + 0.3 * f, u ? 0.7 + u.level * 0.9 : 1.5);
    }
    for (const s of streams) if (!s.used) s.visible = false;
  }

  // ================================================================ soft outline, rings, the word at the pointer
  const hullM = new T.ShaderMaterial({
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: { c: { value: V() }, s: { value: V(1, 1, 1) }, w: { value: 2.4 }, a: { value: 0 }, r: { value: new T.Vector2(1, 1) } },
      vertexShader:
        'uniform vec3 c,s;uniform vec2 r;uniform float w;\n#include <common>\nvoid main(){vec3 d=normalize((position-c)/s+1e-5);d=normalize(d/s);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec4 q=projectionMatrix*modelViewMatrix*vec4(position+d*.01,1.);vec2 e=q.xy/q.w-p.xy/p.w;float l=length(e*r);if(l>1e-7)p.xy+=e/l*w*2.*p.w;vec4 b=projectionMatrix*(modelViewMatrix*vec4(position,1.)-vec4(0.,0.,.005,0.));p.z=b.z/b.w*p.w;gl_Position=p;}',
      fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(1.,.93,.72,a);}',
    }),
    glowM = new T.MeshBasicMaterial({
      color: '#fff3d0',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  const hulls = [];
  let hullOf = null,
    hullA = 0;
  function outline(h) {
    if (hullOf === h) return;
    for (const m of hulls) m.visible = false;
    hullOf = h;
    if (!h) return;
    hullA = 0;
    const n = h.node ?? h.o.mesh;
    if (!n) return;
    let i = 0;
    n.updateWorldMatrix(true, true);
    const box = boxOf(n),
      c = box.getCenter(V()),
      s = box.getSize(V()).multiplyScalar(0.5).addScalar(0.004);
    const L = [];
    n.traverse((q) => {
      if (q.isMesh && !q.isInstancedMesh && !q.userData.hull && q.visible && L.length < 6) L.push(q);
    });
    if (!L.length && n.geometry) L.push(n);
    for (const q of L)
      for (const mat of [hullM, glowM]) {
        let m = hulls[i];
        if (!m) {
          m = hulls[i] = new T.Mesh(q.geometry, mat);
          m.matrixAutoUpdate = false;
          m.userData.hull = true;
          m.frustumCulled = false;
          scene.add(m);
        }
        m.geometry = q.geometry;
        m.material = mat;
        m.renderOrder = 2;
        m.userData.src = q;
        m.visible = true;
        if (mat === hullM) {
          const l = c.clone(),
            k = tm.copy(q.matrixWorld).invert().multiply(n.matrixWorld);
          l.applyMatrix4(k);
          const z = s.clone();
          if (q !== n) {
            q.geometry.boundingBox ?? q.geometry.computeBoundingBox();
            q.geometry.boundingBox.getCenter(l);
            q.geometry.boundingBox.getSize(z).multiplyScalar(0.5).addScalar(0.004);
          }
          m.userData.c = l;
          m.userData.s = z;
          m.onBeforeRender = () => {
            hullM.uniforms.c.value.copy(m.userData.c);
            hullM.uniforms.s.value.copy(m.userData.s);
            hullM.uniformsNeedUpdate = true;
          };
        } else m.onBeforeRender = () => {};
        i++;
      }
  }
  function glow(dt) {
    const h =
      grab && grab.h.type !== 'surface' && !grab.kind ? grab.h : focus && focus.type !== 'surface' && focus.type !== 'slot' ? focus : null;
    outline(h && h !== held && !h.gone ? h : null);
    if (!hullOf) return;
    hullA += ((grab ? 0.45 : 0.9) - hullA) * ease(14, dt);
    hullM.uniforms.a.value = hullA;
    hullM.uniforms.r.value.set(W(), H());
    hullM.uniforms.w.value = low ? 3 : 2.8;
    glowM.opacity = hullA * 0.09;
    for (const m of hulls)
      if (m.visible) {
        m.userData.src.updateWorldMatrix(true, false);
        m.matrix.copy(m.userData.src.matrixWorld);
        m.matrixWorld.copy(m.matrix);
      }
  }
  const rings = [];
  function ring(i, p, r, a) {
    let m = rings[i];
    if (!m) {
      m = rings[i] = new T.Mesh(
        new T.RingGeometry(0.86, 1, 40),
        new T.MeshBasicMaterial({
          color: '#ffe9b8',
          transparent: true,
          depthWrite: false,
          depthTest: true,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 2;
      scene.add(m);
    }
    m.visible = true;
    m.position.copy(p).y += 0.006;
    m.scale.setScalar(r);
    m.material.opacity = a;
  }
  function ringsOn() {
    let i = 0;
    const h = held ?? (grab?.h.type === 'thing' && grab.t > 0.15 ? grab.h : null);
    if (h && !pouring) {
      near(P.x, P.z, 3.2, (s) => {
        if (s.type !== 'slot' || s.full || s.o.ring === false || i > 7 || !takes(s, h)) return;
        const hot = s === placeS || s === grab?.slot || s === focus;
        ring(i++, nextAt(s, tmp), clamp(Math.max(h.size[0], h.size[2]) * 0.62, 0.04, 0.5), hot ? 0.95 : 0.32 + 0.14 * Math.sin(time * 4));
      });
      if (h === held && placeOk && !placeS && !ptr.touch) ring(i++, placeP, clamp(Math.max(h.size[0], h.size[2]) * 0.6, 0.05, 0.5), 0.4);
      if (h !== held && grab?.aim && !grab.slot) ring(i++, grab.aim, clamp(Math.max(h.size[0], h.size[2]) * 0.55, 0.04, 0.5), 0.4);
    }
    if (focus?.type === 'seat' && !focus.o.mesh) ring(i++, tmp.copy(focus.pos).setY(focus.pos.y + focus.height), 0.2, 0.7);
    for (; i < rings.length; i++) rings[i].visible = false;
  }

  // ---- the few words and buttons on the screen
  let ui = null;
  function build() {
    const d = document.createElement('div');
    d.id = 'hands';
    d.innerHTML =
      '<p id="hand-verb" class="u-verb" hidden><kbd></kbd><span></span></p><div id="hand-tools" class="u-tools" role="toolbar" aria-label="What to draw with" hidden></div><div id="hand-btns" class="u-hands" hidden><button type="button" data-k="use"></button><button type="button" data-k="turn">Turn</button><button type="button" data-k="throw">Throw</button><button type="button" data-k="put">Put down</button></div>';
    const st = document.createElement('style');
    st.textContent = `#hands{display:none}[data-mode=walk] #hands{display:block}#hand-verb{position:fixed;left:0;top:0;z-index:3;margin:0;display:flex;gap:7px;align-items:center;pointer-events:none;white-space:nowrap;padding:3px 11px;border-radius:14px;background:var(--ink,#22282b);color:#fff;font-weight:700;font-size:15px;line-height:1.5}#hand-verb[hidden],#hand-btns[hidden],#hand-tools[hidden],#hands button[hidden],#hand-verb kbd[hidden]{display:none}#hand-verb kbd{font:inherit;font-size:13px;background:#fff;color:#22282b;border-radius:5px;padding:0 6px}
#hand-btns{position:fixed;z-index:3;left:50%;translate:-50% 0;bottom:calc(20px + env(safe-area-inset-bottom,0px));display:flex;gap:10px}#hand-btns button,#hand-tools button{min-height:52px;min-width:56px;padding:0 18px;border-radius:26px;background:var(--paper,#f6f3ea);color:var(--ink,#22282b);font-weight:750;font-size:15px;box-shadow:0 3px 12px #0004;touch-action:none;white-space:nowrap}#hand-btns [data-k=put]{background:var(--accent,var(--red,#e4714e));color:#1d1310}#hand-btns button:active{scale:.95}[data-touch="0"] #hand-btns{display:none}
#hand-tools{position:fixed;z-index:3;left:50%;translate:-50% 0;bottom:calc(20px + env(safe-area-inset-bottom,0px));display:flex;gap:6px;max-width:calc(100vw - 24px)}#hand-tools button{min-width:48px;min-height:48px;padding:0 14px;border-radius:24px}#hand-tools [data-c]{padding:0;width:48px;background:none;box-shadow:none;display:grid;place-items:center}#hand-tools [data-c]::before{content:'';width:28px;height:28px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3px #fff,0 3px 10px #0006}#hand-tools [aria-pressed=true]{outline:3px solid var(--accent,var(--red,#e4714e));outline-offset:1px}
@media(orientation:portrait){[data-touch="1"] #hand-btns,[data-touch="1"] #hand-tools{bottom:calc(178px + env(safe-area-inset-bottom,0px))}}`;
    document.head.append(st);
    document.body.append(d);
    const q = (s) => d.querySelector(s);
    ui = { d, verb: q('#hand-verb'), key: q('#hand-verb kbd'), word: q('#hand-verb span'), btns: q('#hand-btns'), tools: q('#hand-tools') };
    ui.btns.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      b.setPointerCapture?.(e.pointerId);
      if (b.dataset.k === 'throw') charge = time;
    });
    ui.btns.addEventListener('pointerup', (e) => {
      const k = e.target.closest('button')?.dataset.k;
      if (k === 'put') putDown();
      if (k === 'throw' && charge >= 0) {
        throwHeld(clamp(0.35 + (time - charge) / 0.9, 0.35, 1));
      }
      if (k === 'use') useHeld();
      if (k === 'turn') turn(1);
      charge = -1;
    });
    ui.btns.addEventListener('pointercancel', () => (charge = -1));
    ui.btns.addEventListener('click', (e) => {
      if (e.detail !== 0) return;
      const k = e.target.closest('button')?.dataset.k;
      if (k === 'put') putDown();
      if (k === 'throw') throwHeld(0.6);
      if (k === 'use') useHeld();
      if (k === 'turn') turn(1);
    });
    ui.tools.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button'),
        h = ui.for;
      if (!b || !h) return;
      e.preventDefault();
      e.stopPropagation();
      if (b.dataset.t) h.tool = b.dataset.t;
      if (b.dataset.c) {
        h.color = b.dataset.c;
        h.tool = h.tools.find((t) => t === 'pen' || t === 'chalk') ?? h.tool;
      }
      sound('click', null, 0.4);
      toolbar(h, true);
    });
    dress();
  }
  const turn = (n) => {
    const h = held ?? (grab?.h.type === 'thing' ? grab.h : null);
    if (!h) return;
    if (h === held) h.turn = (h.turn ?? 0) + (n * Math.PI) / 8;
    else grab.spin = (grab.spin ?? 0) + (n * Math.PI) / 8;
    sound('lift', h.body.p, 0.2);
  };
  function dress() {
    if (!ui) return;
    const h = held;
    ui.btns.hidden = !h;
    if (h) {
      const u = ui.btns.firstChild;
      u.hidden = !h.o.use;
      u.textContent = cap(h.o.useText ?? 'Use');
      ui.btns.children[1].hidden = h.body.shape !== 'box';
    }
    document.documentElement.toggleAttribute('data-carry', !!h);
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1),
    NAME = { pen: 'Pen', eraser: 'Wipe', chalk: 'Chalk', tape: 'Tape' };
  let toolT = 0;
  function toolbar(h, force) {
    if (!ui) return;
    toolT = 1.6;
    if (ui.for === h && !force && !ui.tools.hidden) return;
    ui.for = h;
    if (!h || (h.tools.length < 2 && !(h.o.colors?.length > 1))) {
      ui.tools.hidden = true;
      return;
    }
    ui.tools.replaceChildren(
      ...h.tools.map((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.t = t;
        b.textContent = NAME[t] ?? cap(t);
        b.setAttribute('aria-pressed', h.tool === t);
        return b;
      }),
      ...(h.o.colors ?? []).slice(0, 5).map((c) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.c = c;
        b.style.setProperty('--c', c);
        b.setAttribute('aria-label', 'Colour ' + c);
        b.setAttribute('aria-pressed', h.color === c && h.tool === 'pen');
        return b;
      }),
    );
    ui.tools.hidden = false;
  }
  let word = '';
  function verb() {
    if (!ui) return;
    let w = '',
      k = '',
      p = null;
    const h = grab?.h ?? focus;
    if (pouring) w = '';
    else if (held && focus?.type === 'thing' && ruleFor(held, focus) && (seen.pour ?? 0) < 4) {
      w = 'hold to pour';
      p = focus.c;
    } else if (grab?.h.type === 'pushable' && grab.by === 'key' && (seen.pushable ?? 0) < 4) {
      w = 'let go';
      k = 'E';
      p = h.c;
    } else if (
      !grab &&
      focus &&
      (seen[focus.type] ?? 0) < 4 &&
      !(
        held &&
        (focus.type === 'thing' ||
          (!ptr.touch && focus.type !== 'slot' && (focus.type === 'seat' ? !!seat || (focusBy === 'near' && !meal()) : focusBy === 'near')))
      )
    ) {
      w =
        focus.verb ??
        (focus.type === 'hinge' && focus.open && Math.abs(focus.value - focus.shut) > focus.range * 0.6
          ? 'close'
          : focus.type === 'button' && focus.o.toggle
            ? 'switch'
            : focus.type === 'thing' && focus.mass > 25
              ? 'drag'
              : focus.type === 'pushable' && focus.seats?.length
                ? 'sit'
                : VERB[focus.type]);
      if (focus.type === 'thing' && focus.name) w += ' ' + (focus.bites?.every((b) => !b.visible) ? 'empty dish' : focus.name);
      p = focus.c;
      if (!ptr.touch && focus.type !== 'surface' && !H2.actFirst()) k = 'E';
    } else if (held && !ptr.touch && (seen.throw ?? 0) < 2 && held.tk < 7) {
      w = held.o.use ? `put down · Q throw · X ${held.o.useText ?? 'use'}` : 'put down · Q throw';
      k = 'E';
      p = held.body.p;
    }
    const s = w + k;
    if (s !== word) {
      word = s;
      ui.verb.hidden = !w;
      ui.word.textContent = w;
      ui.key.textContent = k;
      ui.key.hidden = !k;
      ui.vw = w ? ui.verb.offsetWidth : 0;
    }
    if (!w) return;
    let x, y;
    if (focusBy === 'ptr' && !ptr.touch && !locked() && h === focus && ptr.on) {
      x = ptr.x + 18;
      y = ptr.y + 16;
    } else {
      scr(p, s1);
      x = s1.x - ui.vw / 2;
      y = s1.y - 24 - clamp(px(host.camera.position.distanceTo(p)) * (h?.R ?? 0.15) * 0.8, 10, 110);
      if (s1.z > 1) {
        ui.verb.style.visibility = 'hidden';
        return;
      }
    }
    ui.verb.style.visibility = '';
    ui.verb.style.translate = `${clamp(x, 8, W() - ui.vw - 8)}px ${clamp(y, 8, H() - 40)}px`;
  }

  const meal = () => /^(tray|food|drink)$/.test(held?.kind);
  function setFocus(h, by = '', pt = null) {
    if (pt) focusPt.copy(pt);
    focusBy = h ? by : '';
    if (focus === h) return;
    focus = h;
    focusT = 0;
    const c = host?.canvas;
    if (c && !ptr.touch)
      c.style.cursor =
        !h || by !== 'ptr'
          ? ''
          : h.type === 'surface'
            ? 'crosshair'
            : h.type === 'button' || h.type === 'seat' || h.type === 'slot'
              ? 'pointer'
              : 'grab';
    if (h?.type === 'surface' && by === 'ptr') toolbar(h);
  }
  // ================================================================ what comes in: pointer, fingers, wheel, keys
  const active = () => host && host.mode() === 'walk' && !host.busy?.();
  const H2 = {
    get held() {
      return held;
    },
    get seat() {
      return seat;
    },
    get focus() {
      return focus;
    },
    /** The button or switch pressed last. */ get last() {
      return last;
    },
    get grab() {
      return grab;
    },
    all,
    near,
    sound,
    sources,
    puddles,
    awake,
    carts,
    rails,
    support,
    get slow() {
      return walkMul;
    },
    /** Lets go of what he holds, with a small toss. */ fling() {
      if (held) throwHeld(0.25);
    },
    things: (kind) => [...all].filter((h) => h.type === 'thing' && (!kind || h.kind === kind)),
    pick: (x, y, pad) => pick(x, y, pad)?.h ?? null,
    take: (h) => h?.ready && take(h),
    putDown,
    throwHeld,
    sit,
    stand,
    outline,
    spill,
    puddle,
    /** main.js calls these. */
    start(h) {
      host = h;
      P = h.P;
      seen = { ...(flag('seen') || {}) };
      const L = waiting.splice(0);
      for (const f of L) {
        try {
          f();
        } catch (e) {
          warn(e);
        }
      }
      host.started = true;
      for (const f of waiting.splice(0))
        try {
          f();
        } catch (e) {
          warn(e);
        }
      build();
      const c = h.canvas;
      c.addEventListener(
        'wheel',
        (e) => {
          if (!active()) return;
          e.preventDefault();
          H2.wheel(Math.sign(e.deltaY) * (Math.abs(e.deltaY) > 40 ? 1 : 0.35));
        },
        { passive: false },
      );
      c.addEventListener('pointerleave', () => {
        if (!ptr.touch && !grab) {
          ptr.on = false;
          setFocus(null);
        }
      });
      for (const t of ['blur', 'resize', 'orientationchange', 'pagehide']) addEventListener(t, () => H2.letGo());
      document.addEventListener('visibilitychange', () => document.hidden && H2.letGo());
      c.addEventListener('webglcontextlost', () => H2.letGo());
    },
    settle() {
      while (waiting.length)
        try {
          waiting.shift()();
        } catch (e) {
          warn(e);
        }
    },
    letGo() {
      charge = -1;
      turnHeld = 0;
      palm = null;
      for (const h of btns) h.down && press(h, false);
      end(true);
    },
    /** true = the hand has it, the camera and the stick do not. */
    down(e) {
      if (!active()) return false;
      const t = e.pointerType !== 'mouse';
      if (grab && e.pointerId !== ptr.id && grab.by === 'ptr') {
        if (t && hypot(e.clientX - ptr.x, e.clientY - ptr.y) < 150 && (grab.h.type === 'thing' || grab.h.type === 'knob')) {
          palm = { id: e.pointerId, x: e.clientX, y: e.clientY, a: Math.atan2(e.clientY - ptr.y, e.clientX - ptr.x) };
          return true;
        }
        return false;
      }
      if (e.button > 0) return false;
      if (grab) end();
      ptr.touch = t;
      ptr.on = !t;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.t = time;
      tapAt = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      const stickZone = t && e.clientX < W() * 0.42 && e.clientY > H() * 0.62,
        q = pick(e.clientX, e.clientY, t ? (stickZone ? 6 : 24) : 4);
      if (!q || (stickZone && !q.exact)) return false;
      const h = q.h;
      if (held && h.type === 'thing') {
        const r = ruleFor(held, h);
        if (r) {
          ptr.id = e.pointerId;
          grab = {
            h,
            kind: 'pour',
            u: h,
            by: 'ptr',
            t: 0,
            moved: 0,
            keep: true,
            pt: q.pt,
            sx: e.clientX,
            sy: e.clientY,
            vx: 0,
            vy: 0,
            dx: 0,
            dy: 0,
            keys: { x: 0, y: 0 },
          };
          learn({ type: 'pour' });
          return true;
        }
        return false;
      }
      if (held && h.type === 'seat') {
        /* a table in front of the seat, or the floor beside it, is a place for what he holds */ aimRay(e.clientX, e.clientY);
        aimWorld(3, held);
        if (
          aimAt.hit &&
          !aimAt.side &&
          (aimAt.p.distanceTo(ray.origin) < q.d - (aimAt.p.y > h.c.y + 0.15 ? 0 : 0.1) ||
            (!q.exact && hypot(aimAt.p.x - h.c.x, aimAt.p.z - h.c.z) > h.R + 0.05))
        )
          return false;
      }
      ptr.id = e.pointerId;
      focusBy = 'ptr';
      focusPt.copy(q.pt);
      begin(h, q.pt, 'ptr');
      tapAt = null;
      if (!grab) return true;
      grab.px = e.clientX;
      grab.py = e.clientY;
      if (!t && host.canvas) host.canvas.style.cursor = h.type === 'surface' ? 'crosshair' : 'grabbing';
      tapAt = null;
      return true;
    },
    move(e) {
      if (palm && e.pointerId === palm.id && grab) {
        const a = Math.atan2(e.clientY - ptr.y, e.clientX - ptr.x),
          d = wrap(a - palm.a);
        palm.a = a;
        if (grab.h.type === 'thing') grab.spin = (grab.spin ?? 0) - d;
        else grab.h.tv = clamp((grab.h.tv ?? grab.h.value) + (d / (grab.h.turn || 4)) * grab.h.range, grab.h.min, grab.h.max);
        return true;
      }
      if (grab && grab.by === 'ptr' && e.pointerId === ptr.id) {
        const L = locked(),
          x = L ? ptr.x : e.clientX,
          y = L ? ptr.y : e.clientY,
          dx = L ? e.movementX : x - ptr.x,
          dy = L ? e.movementY : y - ptr.y,
          now = e.timeStamp,
          dt = Math.max(4, now - (grab.mt ?? now - 16)) / 1000;
        grab.mt = now;
        grab.dx += dx;
        grab.dy += dy;
        const k = 1 - Math.exp(-dt / 0.045);
        grab.vx += (dx / dt - grab.vx) * k;
        grab.vy += (dy / dt - grab.vy) * k;
        ptr.x = x;
        ptr.y = y;
        grab.moved = Math.max(grab.moved, hypot(x - grab.sx, y - grab.sy));
        if (L) grab.moved += Math.abs(dx) + Math.abs(dy);
        return true;
      }
      if (e.pointerType === 'mouse') {
        ptr.touch = false;
        ptr.on = true;
        ptr.x = e.clientX;
        ptr.y = e.clientY;
        ptr.t = time;
      }
      return false;
    },
    up(e) {
      if (palm?.id === e.pointerId) {
        palm = null;
        return true;
      }
      const cancel = e.type !== 'pointerup';
      if (grab && grab.by === 'ptr' && e.pointerId === ptr.id) {
        if (grab.mt && e.timeStamp - grab.mt > 90) grab.vx = grab.vy = 0;
        end(cancel);
        ptr.id = -1;
        if (!ptr.touch && host.canvas) host.canvas.style.cursor = '';
        return true;
      }
      const q = tapAt;
      if (q && q.id === e.pointerId) {
        tapAt = null;
        if (!cancel && active() && e.timeStamp - q.t < 320 && hypot(e.clientX - q.x, e.clientY - q.y) < (ptr.touch ? 12 : 6))
          this.tap(e.clientX, e.clientY);
      }
      return false;
    },
    tap(x, y) {
      if (!held) return;
      const h = held;
      ptr.x = x;
      ptr.y = y;
      aimRay(x, y);
      if (
        !ptr.touch &&
        ray.distanceToPoint(h.body.p) < Math.max(h.body.R * 0.8, 24 / px(host.camera.position.distanceTo(h.body.p))) &&
        h.o.use
      ) {
        useHeld();
        return;
      }
      aimWorld(3, h);
      if (aimAt.hit && !aimAt.side && hypot(aimAt.p.x - P.x, aimAt.p.z - P.z) < 2 && aimAt.p.y < P.y + 2) {
        placeP.copy(aimAt.p);
        let s = null,
          b = 1e9;
        if (meal() && !seat) {
          /* the plank of a bench, between two places */ let on = null,
            d1 = 0.8;
          near(placeP.x, placeP.z, 1, (q) => {
            if (q.type !== 'seat' || !pickable(q) || !usable(q) || Math.abs(placeP.y - q.pos.y - (q.height ?? 0.45)) > 0.12) return;
            const d = hypot(q.pos.x - placeP.x, q.pos.z - placeP.z);
            if (d < d1) {
              d1 = d;
              on = q;
            }
          });
          if (on) {
            sit(on);
            return;
          }
        }
        near(placeP.x, placeP.z, 1, (q) => {
          if (q.type === 'slot' && !q.full && takes(q, h)) {
            const d = q.c.distanceTo(placeP);
            if (d < q.r + 0.1 && d < b) {
              b = d;
              s = q;
            }
          }
        });
        placeAt(h, placeP, s);
      } else if (h.o.use && !ptr.touch) useHeld();
    },
    wheel(n) {
      const h = grab?.h ?? focus;
      if (held && (!focus || focus.type === 'thing' || focus.type === 'slot')) {
        turn(-Math.sign(n) * (Math.abs(n) > 0.9 ? 1 : 0.4));
        return true;
      }
      if (!h) return false;
      if (h.type === 'thing') {
        if (grab) turn(-Math.sign(n) * (Math.abs(n) > 0.9 ? 1 : 0.4));
        return true;
      }
      if (h.type === 'hinge' || h.type === 'slider' || h.type === 'knob') {
        this.nudge(h, -n);
        return true;
      }
      if (h.type === 'surface' && h.tools.length > 1) {
        const i = h.tools.indexOf(h.tool);
        h.tool = h.tools[(i + (n > 0 ? 1 : h.tools.length - 1)) % h.tools.length];
        if (Math.abs(n) > 0.9) sound('click', null, 0.4);
        toolbar(h, true);
        return true;
      }
      return false;
    },
    nudge(h, n) {
      h.goal = null;
      const st = h.steps ? h.range / h.steps : h.range * 0.09;
      if (h.grip && !h.nudge) h.tv ??= h.value;
      h.tv = clamp(
        (h.nudge > 0 || h.grip ? (h.tv ?? h.value) : h.value) + n * st * (h.type !== 'knob' && !h.steps && h.shut === h.max ? -1 : 1),
        h.min,
        h.max,
      );
      if (h.type === 'slider' && !h.riders && !rails.has(h)) collectIn(h);
      h.nudge = 0.25;
      rails.add(h);
      learn(h);
    },
    /** Somebody to talk to or a lift goes before what merely lies near by. */
    actFirst() {
      const a = host.act?.();
      return (
        !!a &&
        !a.off &&
        grab?.by !== 'key' &&
        (focus?.type === 'seat' && focusBy === 'ptr' && !held && !seat
          ? true
          : (a.id === 'lift' || a.id === 'talk') && !(focus && focusBy === 'ptr' && !held))
      );
    },
    wantsE() {
      return (
        active() &&
        !this.actFirst() &&
        (!!held || (!!grab && grab.by === 'key') || (!!focus && (focusBy === 'ptr' || focusBy === 'near')) || !!seat)
      );
    },
    /** true = used. */
    key(e) {
      if (!active()) return false;
      const c = e.code;
      lastKey = time;
      const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[c];
      if (arrow && grab?.by === 'key' && grab.h.type !== 'pushable') {
        grab.keys.x = arrow[0] || grab.keys.x;
        grab.keys.y = arrow[1] || grab.keys.y;
        grab.used = true;
        if (grab.h.steps && !e.repeat) this.nudge(grab.h, arrow[0] || arrow[1]);
        return true;
      }
      if (e.repeat) return grab?.by === 'key' && c === 'KeyE';
      if (c === 'KeyQ' && held) {
        charge = time;
        return true;
      }
      if (c === 'KeyX' && held?.o.use) {
        useHeld();
        return true;
      }
      if (c === 'Escape' && (grab || held)) {
        if (grab) end(true);
        else putDown();
        return true;
      }
      if (c === 'Space' && seat) {
        stand();
        return true;
      }
      if (c === 'BracketLeft' || c === 'BracketRight') {
        if (held || grab) {
          turn(c === 'BracketLeft' ? -1 : 1);
          return true;
        }
      }
      if (c !== 'KeyE' || this.actFirst()) return false;
      if (grab?.by === 'key' && grab.h.type === 'pushable') {
        end();
        return true;
      }
      const f = focus;
      if (held) {
        if (f?.type === 'thing' && ruleFor(held, f)) {
          grab = {
            h: f,
            kind: 'pour',
            u: f,
            by: 'key',
            t: 0,
            moved: 0,
            keep: true,
            pt: f.c,
            vx: 0,
            vy: 0,
            dx: 0,
            dy: 0,
            keys: { x: 0, y: 0 },
          };
          learn({ type: 'pour' });
          return true;
        }
        if (
          f &&
          f.type !== 'thing' &&
          f.type !== 'slot' &&
          (f.type === 'seat' ? !seat && (focusBy === 'ptr' || meal()) : focusBy === 'ptr')
        ) {
          begin(f, focusBy === 'ptr' ? focusPt : f.c, 'key');
          return true;
        }
        putDown();
        return true;
      }
      if (f && (focusBy === 'ptr' || focusBy === 'near')) {
        if (f.type === 'thing') {
          take(f);
          return true;
        }
        if (f.type === 'pushable' && f.seats?.length) {
          sit(f.seats[0]);
          return true;
        }
        begin(f, focusBy === 'ptr' ? focusPt : f.c, 'key');
        return true;
      }
      if (seat) {
        const a = host.act?.();
        if (a && !a.off) return false;
        stand();
        return true;
      }
      return false;
    },
    keyup(e) {
      const c = e.code;
      if (c === 'KeyQ' && charge >= 0) {
        const t = time - charge;
        charge = -1;
        throwHeld(clamp(0.3 + t / 0.9, 0.42, 1));
        return true;
      }
      if (grab?.by === 'key') {
        if (c === 'ArrowLeft' || c === 'ArrowRight') grab.keys.x = 0;
        if (c === 'ArrowUp' || c === 'ArrowDown') grab.keys.y = 0;
        if (c === 'KeyE' && grab.h.type !== 'pushable') {
          if (grab.used) grab.t = 9;
          end();
          return true;
        }
      }
      return false;
    },

    /** Before the steps of the player: returns false when the legs are not free. */
    legs(dt, x, y, m) {
      return seat ? !seated(dt, x, y, m) : true;
    },
    body,
    get free() {
      return !seat;
    },
    /** Every frame while walking about. */
    update(dt) {
      if (!host) return;
      time += dt;
      H2.settle();
      const ok = host.mode() === 'walk';
      if (!ok) {
        if (grab) H2.letGo();
        if (focus) setFocus(null);
        if (hullOf) outline(null);
      }
      if (ok && !grab) {
        if ((focusT -= dt) <= 0 || ptr.t === time - dt) {
          focusT = low ? 0.1 : 0.05;
          let q = null;
          if (!ptr.touch && ptr.on) q = pick(ptr.x, ptr.y, 5);
          if (q) {
            const t = focusT;
            setFocus(q.h, 'ptr', q.pt);
            focusT = t;
          } else {
            let n = ptr.touch || time - ptr.t > 0.5 || !ptr.on ? ahead() : null;
            const t = focusT;
            if (ptr.touch && n?.type === 'thing') {
              scr(n.c, s1);
              if (s1.z < 1) n = pick(s1.x, s1.y, 24)?.h ?? n;
            }
            /* the word is for what a tap there takes */ setFocus(n, 'near');
            focusT = t;
          }
        }
      }
      if (grab && !grab.h.gone) {
        const g = grab,
          h = g.h;
        g.t += dt;
        if (h.type !== 'pushable' && h.type !== 'surface' && tmp.copy(h.c).distanceTo(chest()) > h.reach + h.R + 1.2) end(true);
        else if (h.type === 'thing' && !g.kind) dragging(h, g, dt);
        else if (h.type === 'hinge' || h.type === 'slider' || h.type === 'knob') {
          if (g.dx || g.dy) {
            const v = pull(h, g, g.dx, g.dy);
            h.goal = null;
            h.tv = clamp((h.tv ?? h.value) + v, h.min - h.range * 0.05, h.max + h.range * 0.05);
            if (h.type !== 'knob') h.tv = clamp(h.tv, h.value - h.range * 0.5, h.value + h.range * 0.5);
          }
          if ((g.keys.x || g.keys.y) && !h.steps) {
            h.goal = null;
            let s = g.keys.x || g.keys.y;
            if (h.type !== 'knob') {
              /* right is right, up is away or up */ gp.copy(g.l).applyMatrix4(h.mw);
              const t = h.type === 'hinge' ? tmp.crossVectors(h.wa, tmp3.subVectors(gp, h.wp)).normalize() : tmp.copy(h.wa),
                y = host.yaw(),
                q = g.keys.x * (-t.x * Math.cos(y) + t.z * Math.sin(y)) + g.keys.y * (t.x * Math.sin(y) + t.z * Math.cos(y) + t.y);
              if (Math.abs(q) > 0.12) s = Math.sign(q);
            }
            h.tv = clamp((h.tv ?? h.value) + (s * dt * h.range) / 1.1, h.min, h.max);
          }
          g.dx = g.dy = 0;
        } else if (h.type === 'surface') {
          drawing(h, g, dt);
          toolT = 1.6;
        } else if (h.type === 'button' && g.by === 'ptr' && g.moved > 4) {
          const q = pick(ptr.x, ptr.y, 2);
          if (q && q.h !== h && q.h.type === 'button') {
            press(h, false);
            g.h = q.h;
            press(q.h, true);
          }
        }
      }
      if (held) {
        carrying(held, dt);
        if (grab?.kind !== 'pour') whereTo(held);
        if (P.v < 0.01 && !seat && charge < 0 && ptr.on && !ptr.touch) {
          /* looks where it points */
        }
      } else placeOk = false;
      if (ui && toolT > 0 && (toolT -= dt) <= 0) {
        if (focus?.type === 'surface' || (ptr.touch && ui.for && hypot(ui.for.c.x - P.x, ui.for.c.z - P.z) < 2.6)) toolT = 0.4;
        else {
          ui.tools.hidden = true;
          ui.for = null;
        }
      }
      const w =
        grab?.h.type === 'pushable'
          ? clamp(1 - grab.h.mass * 0.006, 0.5, 0.95)
          : held
            ? clamp(1.04 - held.mass * 0.032, 0.4, 1)
            : grab?.h.type === 'thing'
              ? clamp(0.9 - grab.h.mass * 0.03, 0.35, 0.8)
              : grab
                ? 0.55
                : 1;
      walkMul += (w - walkMul) * ease(8, dt);
      runPour(dt);
      physics(dt);
      moveOn(dt);
      if (rails.size) runRails(dt);
      if (btns.size) runButtons(dt);
      if (carts.size) runCarts(dt);
      dry(dt);
      runDrops(dt);
      if ((homeT -= dt) < 0) {
        homeT = 1;
        homing();
        cull();
      }
      glow(dt);
      ringsOn();
      if (ok) verb();
      document.documentElement.dataset.e = ok && H2.wantsE() ? 'hands' : '';
      const near3 = ok && P.v < 1.3 && ((grab && grab.t > 0.12 && (small(grab.h) || grab.kind)) || grab?.h.type === 'surface') ? 1 : 0;
      k3 += (near3 - k3) * ease(near3 ? 3.2 : 2.2, dt);
      if (k3 < 0.002) k3 = 0;
    },
    /** With something small in the hands the camera stays closer. */
    dist: (d) => (far2 += ((held && !twoHands(held) ? 0.7 : held ? 0.86 : seat ? 0.88 : 1) - far2) * 0.06) * d,
    /** Sitting: the camera sits down too. */
    lean(yaw, out) {
      out.x = out.z = 0;
      out.y = seat ? (seat.sink ?? -0.32) * 0.8 * sm(seat.t / 0.35) : 0;
      return out;
    },
    /** Small things: the camera moves in along the line to the place that is held, so what is under the pointer stays under it. Never into the player. */
    dolly(cam) {
      veil = false;
      if (k3 <= 0.001) return;
      if (grab && grab.t < 0.2) anchor.copy(grab.pt);
      const c = cam.position,
        dx = anchor.x - c.x,
        dy = anchor.y - c.y,
        dz = anchor.z - c.z,
        d = hypot(dx, dy, dz);
      let f = clamp(1 - (ptr.touch ? 1.25 : 1.7) / d, 0, 0.75);
      const hx = c.x - P.x,
        hz = c.z - P.z,
        A = dx * dx + dz * dz,
        B = hx * dx + hz * dz,
        C = hx * hx + hz * hz - 0.72,
        q = B * B - A * C;
      if (q > 0 && C > 0 && B < 0) {
        const t = (-B - Math.sqrt(q)) / A;
        if (c.y + dy * t < P.y + 2) f = Math.min(f, Math.max(0, t));
      }
      f *= sm(k3);
      c.x += dx * f;
      c.y += dy * f;
      c.z += dz * f;
      if (k3 > 0.5 && grab) {
        const o = grab.h.type === 'surface' ? anchor : grab.h.c,
          ax = o.x - c.x,
          az = o.z - c.z,
          L = ax * ax + az * az,
          t = ((P.x - c.x) * ax + (P.z - c.z) * az) / (L || 1);
        if (t > 0 && t < 0.94 && hypot(c.x + ax * t - P.x, c.z + az * t - P.z) < 0.27 && c.y + (o.y - c.y) * t < P.y + 1.86) veil = true;
      }
    },
    /** The player stands in the way of what the hands do. */ get hides() {
      return veil;
    },
    pose() {
      return seat && seat.t > 0.12 ? (seat.kind === 'bed' ? 'stand' : 'sit') : null;
    },
    get sitting() {
      return !!seat && seat.t > 0.12 && seat.kind !== 'bed';
    },
    /** After the figure has moved: arms to what they hold, body to the seat. */
    figure(me, dt) {
      const g = me.g;
      if (seat) {
        const k = sm((seat.t - 0.05) / 0.3);
        if (seat.kind === 'bed') {
          g.rotation.order = 'YXZ';
          g.rotation.x = (-Math.PI / 2) * k;
          g.position.y = seat.pos.y + (seat.height + 0.1) * k;
          g.position.x = seat.pos.x - Math.sin(seat.h) * 0.85 * k;
          g.position.z = seat.pos.z - Math.cos(seat.h) * 0.85 * k;
        } else {
          g.position.y = seat.pos.y + 0.03 + (seat.kind === 'floor' ? -0.68 : seat.height - 0.78) * k;
          g.rotation.x = 0;
        }
      } else if (g.rotation.x) g.rotation.x = 0;
      arms(me, dt);
    },
    ear: () => P,
    get close() {
      return k3;
    },
  };
  for (const k of ['update', 'body', 'legs', 'figure', 'dolly', 'down', 'move', 'up', 'key', 'keyup', 'cull']) {
    const f = H2[k];
    if (f)
      H2[k] = function (...a) {
        try {
          return f.apply(H2, a);
        } catch (e) {
          warn(e);
          if (k !== 'cull') {
            grab = null;
            pouring = null;
          }
          return k === 'legs' ? true : undefined;
        }
      };
  } // whatever goes wrong here, the walk goes on
  const anchor = V();
  let veil = false,
    far2 = 1,
    tapAt = null,
    homeT = 1;
  function homing() {
    for (const h of loose) {
      if (h.gone || h.held || h.slot || h.carrier || awake.has(h) || h.mode) {
        h.still = 0;
        continue;
      }
      h.still += 1;
      const far = hypot(h.body.p.x - P.x, h.body.p.z - P.z),
        off = h.body.p.distanceTo(h.home.p);
      if (h.o.stays || (h.save && !h.hidden && off < 60)) continue;
      if (h.still > (h.o.back ?? 180) && off > 0.6 && far > 9 && hypot(h.home.p.x - P.x, h.home.p.z - P.z) > 5) {
        h.hidden = false;
        h.node.visible = true;
        goHome(h);
      }
    }
    for (const h of awake)
      if (h.body.p.y < -3 || Math.abs(h.body.p.x - (h.body.p.x > 900 ? 2000 : 0)) > 420 || Math.abs(h.body.p.z) > 420) goHome(h);
    for (const h of cartsAll)
      if (!carts.has(h) && h.soloed && !h.save) {
        h.away = (h.away ?? 0) + 1;
        if (
          h.away > 240 &&
          hypot(h.body.p.x - P.x, h.body.p.z - P.z) > 14 &&
          h.body.p.distanceTo(h.home.p) > 3 &&
          hypot(h.home.p.x - P.x, h.home.p.z - P.z) > 8
        ) {
          h.body.p.copy(h.home.p);
          h.yaw = h.home.yaw;
          h.y = h.body.p.y - h.body.h.y;
          placeCart(h);
          h.away = 0;
        }
      } else h.away = 0;
  }
  function cull(x = P.x, y = P.y, z = P.z) {
    for (let i = own.length - 1; i >= 0; i--) {
      const h = own[i];
      if (h.gone || (!h.solo && h.node.parent !== scene)) {
        own.splice(i, 1);
        continue;
      }
      if (h.hidden) continue;
      h.node.visible = h.held || (hypot(h.c.x - x, h.c.z - z) < h.nearest * (low ? 0.6 : 1) && Math.abs(h.c.y - y) < 8);
    }
  }
  H2.cull = cull;

  // ---- arms: any figure with bones named u0 e0 h0 (right) and u1 e1 h1 (left)
  const BN = new WeakMap(),
    aS = V(),
    aE = V(),
    aH = V(),
    aT = [V(), V()],
    aW = [0, 0],
    q0 = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    d1 = V(),
    d2 = V(),
    pole = V();
  function arm(b, j, to, w) {
    const U = b['u' + j],
      E = b['e' + j],
      Hn = b['h' + j];
    if (!U || !E || !Hn) return;
    U.updateWorldMatrix(true, false);
    E.updateWorldMatrix(false, false);
    Hn.updateWorldMatrix(false, false);
    aS.setFromMatrixPosition(U.matrixWorld);
    aE.setFromMatrixPosition(E.matrixWorld);
    aH.setFromMatrixPosition(Hn.matrixWorld);
    const a = aS.distanceTo(aE),
      c = aE.distanceTo(aH),
      k = V0.subVectors(to, aS);
    let d = k.length();
    d = clamp(d, Math.abs(a - c) + 0.03, a + c - 0.004);
    k.normalize();
    const s = j ? 1 : -1;
    pole.set(Math.cos(P.h) * s * 0.55 - Math.sin(P.h) * 0.3, -1, -Math.sin(P.h) * s * 0.55 - Math.cos(P.h) * 0.3);
    pole.addScaledVector(k, -pole.dot(k)).normalize();
    const cs = clamp((a * a + d * d - c * c) / (2 * a * d), -1, 1),
      sn = Math.sqrt(1 - cs * cs);
    d2.copy(k).multiplyScalar(cs).addScaledVector(pole, sn);
    d1.subVectors(aE, aS).normalize();
    q0.setFromUnitVectors(d1, d2);
    U.parent.getWorldQuaternion(q1);
    U.getWorldQuaternion(q2).premultiply(q0).premultiply(q1.invert());
    U.quaternion.slerp(q2, w);
    U.updateMatrix();
    U.updateWorldMatrix(false, false);
    E.updateWorldMatrix(false, false);
    Hn.updateWorldMatrix(false, false);
    aE.setFromMatrixPosition(E.matrixWorld);
    aH.setFromMatrixPosition(Hn.matrixWorld);
    d1.subVectors(aH, aE).normalize();
    d2.copy(aS).addScaledVector(k, d).sub(aE).normalize();
    q0.setFromUnitVectors(d1, d2);
    E.parent.getWorldQuaternion(q1);
    E.getWorldQuaternion(q2).premultiply(q0).premultiply(q1.invert());
    E.quaternion.slerp(q2, w);
    E.updateMatrix();
    const G = b['g' + j];
    if (G) G.rotation.z += ((j ? -1 : 1) * 0.95 - G.rotation.z) * w;
  }
  const V0 = V();
  function arms(me, dt) {
    let b = BN.get(me.g);
    if (!b) {
      b = {};
      me.g.traverse((n) => {
        if (n.isBone || n.type === 'Bone') b[n.name] ??= n;
      });
      BN.set(me.g, b);
    }
    if (!b.u0 && !b.u1) {
      me.carry = !!held;
      return;
    }
    const s = Math.sin(P.h),
      c = Math.cos(P.h);
    let r = 0,
      l = 0;
    const h = held;
    if (h) {
      const B = h.body;
      if (twoHands(h)) {
        const w = Math.min(0.3, B.proj(d1.set(c, 0, -s)) + 0.015),
          y = -Math.min(B.up * 0.5, 0.1);
        aT[0].set(B.p.x - c * w, B.p.y + y, B.p.z + s * w);
        aT[1].set(B.p.x + c * w, B.p.y + y, B.p.z - s * w);
        r = l = 1;
      } else {
        const w = Math.min(0.07, B.proj(d1.set(c, 0, -s)) + 0.01);
        aT[0].set(B.p.x - c * w - s * 0.05, B.p.y - 0.01, B.p.z + s * w - c * 0.05);
        r = 1;
      }
    }
    const g = grab;
    if (g && !g.kind && g.h !== h) {
      const p =
        g.h.type === 'surface' && (g.tip ?? g.last)
          ? tmp3
              .copy(g.h.pl.p)
              .addScaledVector(g.h.pl.r, (g.tip ?? g.last)[0])
              .addScaledVector(g.h.pl.u, (g.tip ?? g.last)[1])
              .applyMatrix4(g.h.mw)
          : g.h.type === 'thing'
            ? tmp3.copy(g.h.body.p)
            : g.h.type === 'pushable'
              ? tmp3
                  .set(g.h.gripped?.l.x ?? 0, 0, g.h.gripped?.l.z ?? 0)
                  .applyAxisAngle(UP, g.h.yaw)
                  .add(g.h.body.p)
                  .setY(clamp(g.h.gripped?.y ?? 1, g.h.y + 0.5, g.h.y + 1.15))
              : tmp3.copy(g.l).applyMatrix4(g.h.mw);
      const both = g.h.type === 'pushable' || (g.h.type === 'thing' && twoHands(g.h));
      if (both && !h) {
        aT[0].set(p.x - c * 0.17, p.y, p.z + s * 0.17);
        aT[1].set(p.x + c * 0.17, p.y, p.z - s * 0.17);
        r = l = 1;
      } else if (h) {
        aT[1].copy(p);
        l = 1;
      } else {
        aT[0].copy(p);
        r = 1;
      }
      const a = wrap(Math.atan2(p.x - P.x, p.z - P.z) - P.h);
      if (P.v < 0.2 && !seat && hypot(p.x - P.x, p.z - P.z) > 0.25) P.h += clamp(a, -1, 1) * ease(7, dt) * (Math.abs(a) > 0.25 ? 1 : 0);
    }
    for (const [j, w] of [
      [0, r],
      [1, l],
    ]) {
      aW[j] += (w - aW[j]) * ease(12, dt);
      if (aW[j] > 0.01) arm(b, j, aT[j], aW[j]);
    }
  }
  return (ctx.hands = H2);
}
