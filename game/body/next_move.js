// Crouch, sprint and the ultra sprint. attach(ctx) is called by main.js once; main.js asks it for the speed and tells it when to draw the figure.
// ctx.crouch = { P, on, deep, under(solid, y) } is read by core.js (pushOut) and next_police.js (hiding).
// Which tables are open below is found out from their meshes: a cut 30 cm above the floor. Few lines there = legs, many = a cupboard.
import { inside } from '../engine/plan.js';
import * as ui from '../engine/ui.js';
const max2 = Math.max,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const FAST = { walk: 3.4, run: 6.6, sprint: 9.5, ultra: 26, creep: 1.6 };
export function attach(ctx) {
  const me = { flat: false, down: 0, on: false, duck: 0, deep: 0, dash: 0, sprinting: false, ultra: false },
    C = (ctx.crouch = { P: null, on: false, deep: false, under });
  let low = false /* something is right over him */,
    asked = false,
    held = 0,
    tapT = -9,
    taps = 0,
    wasFar = false,
    farT = -9,
    still = 0,
    said = 0;
  const now = () => performance.now() / 1000;

  // ---- which furniture is open below
  const slices = [],
    known = new WeakSet(),
    done = new WeakMap();
  let cutT = 0;
  function gather() {
    for (const r of ctx.rooms)
      r.group.traverse((o) => {
        if (!o.isMesh || o.isSkinnedMesh || known.has(o)) return;
        known.add(o);
        if (o.geometry?.attributes?.position && !(o.isInstancedMesh && o.count * o.geometry.attributes.position.count > 400000))
          slices.push(o);
      });
  }
  const size = (s) => {
    let l = 0,
      thin = 1e9;
    s.poly.forEach((p, i) => {
      const q = s.poly[(i + 1) % s.poly.length],
        d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      l += d;
      thin = Math.min(thin, d);
    });
    return [l, thin];
  };
  function* cut(o) {
    o.updateWorldMatrix(true, false);
    const g = o.geometry,
      a = g.attributes.position,
      idx = g.index;
    if (!a.count || (a.array && !a.array.length) || (a.data && !a.data.array.length)) return;
    g.boundingBox ?? g.computeBoundingBox();
    const B = g.boundingBox.clone();
    const n = o.isInstancedMesh ? o.count : 1,
      m = o.matrixWorld.clone(),
      q = m.clone();
    for (let i = 0; i < n; i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, q);
        q.premultiply(o.matrixWorld);
      } else q.copy(m);
      const W = B.clone().applyMatrix4(q),
        L = ctx.solids.filter(
          (s) =>
            s.y1 - s.y0 > 0.6 &&
            s.y1 - s.y0 < 1.3 &&
            s.y0 > W.min.y - 1.5 &&
            s.y1 < W.max.y + 1 &&
            s.b[0] < W.max.x &&
            s.b[1] > W.min.x &&
            s.b[2] < W.max.z &&
            s.b[3] > W.min.z,
        );
      if (!L.length) {
        if (i % 20 === 19) yield;
        continue;
      }
      const grid = new Map(),
        ys = new Map();
      for (const s of L) {
        let d = done.get(s);
        if (!d) {
          const [per, thin] = size(s);
          done.set(s, (d = { per, thin, low: 0, top: 0 }));
        }
        for (const [y, k] of [
          [s.y0 + 0.3, 'low'],
          [s.y1 - 0.02, 'top'],
        ]) {
          const key = y.toFixed(3);
          (ys.get(key) ?? ys.set(key, []).get(key)).push(s);
        }
        for (let x = Math.floor(s.b[0] - 0.1); x <= s.b[1] + 0.1; x++)
          for (let z = Math.floor(s.b[2] - 0.1); z <= s.b[3] + 0.1; z++) {
            const k = x + ',' + z;
            (grid.get(k) ?? grid.set(k, []).get(k)).push(s);
          }
      }
      const Y = [...ys.keys()].map(Number),
        y0 = Math.min(...Y),
        y1 = Math.max(...Y),
        e = q.elements,
        N = (idx ? idx.count : a.count) / 3,
        p = new Float64Array(9),
        raw = a.array && !a.isInterleavedBufferAttribute ? a.array : null;
      for (let t = 0; t < N; t++) {
        if ((t & 4095) === 4095) yield;
        for (let c = 0; c < 3; c++) {
          const v = idx ? idx.getX(t * 3 + c) : t * 3 + c,
            x = raw ? raw[v * 3] : a.getX(v),
            y = raw ? raw[v * 3 + 1] : a.getY(v),
            z = raw ? raw[v * 3 + 2] : a.getZ(v);
          p[c * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
          p[c * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          p[c * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        }
        const lo = Math.min(p[1], p[4], p[7]),
          hi = Math.max(p[1], p[4], p[7]);
        if (hi < y0 || lo > y1 || hi - lo < 1e-4) continue;
        for (const y of Y) {
          if (y <= lo || y >= hi) continue;
          const E = [];
          for (let c = 0; c < 3; c++) {
            const u = c * 3,
              v = ((c + 1) % 3) * 3;
            if (p[u + 1] < y !== p[v + 1] < y) {
              const k = (y - p[u + 1]) / (p[v + 1] - p[u + 1]);
              E.push(p[u] + (p[v] - p[u]) * k, p[u + 2] + (p[v + 2] - p[u + 2]) * k);
            }
          }
          if (E.length < 4) continue;
          const l = Math.hypot(E[2] - E[0], E[3] - E[1]),
            k = Math.min(60, Math.max(1, Math.ceil(l / 0.06)));
          for (let j = 0; j < k; j++) {
            const f = (j + 0.5) / k,
              x = E[0] + (E[2] - E[0]) * f,
              z = E[1] + (E[3] - E[1]) * f;
            for (const s of grid.get(Math.floor(x) + ',' + Math.floor(z)) ?? []) {
              const isLow = Math.abs(s.y0 + 0.3 - y) < 0.002;
              if (!isLow && Math.abs(s.y1 - 0.02 - y) > 0.002) continue;
              if (x < s.b[0] - 0.06 || x > s.b[1] + 0.06 || z < s.b[2] - 0.06 || z > s.b[3] + 0.06) continue;
              const cx = (s.b[0] + s.b[1]) / 2,
                cz = (s.b[2] + s.b[3]) / 2;
              if (!inside(s.poly, cx + (x - cx) * 0.93, cz + (z - cz) * 0.93)) continue;
              done.get(s)[isLow ? 'low' : 'top'] += l / k;
            }
          }
        }
      }
    }
  }
  let job = null;
  function slice(ms) {
    const t = performance.now();
    while (performance.now() - t < ms) {
      job ??= slices.length ? cut(slices.shift()) : null;
      if (!job) return;
      try {
        if (job.next().done) job = null;
      } catch {
        job = null;
      }
    }
  }
  /** May he be below this one? True for things that hang, and for tables. */
  function under(s, y) {
    if (!C.on || s.y1 < y + 0.6) return false;
    if (s.y0 > y + 0.6) return true;
    const d = done.get(s);
    if (!d || Math.abs(s.y0 - y) > 0.3) return false;
    return d.thin > 0.35 && d.top > d.per * 0.3 && d.low < d.per * 0.5;
  }
  const cover = (P) => {
    for (const s of ctx.solidsAt(P.x, P.z))
      if (
        s.y1 > P.y + 0.6 &&
        s.y0 < P.y + 1.35 &&
        P.x > s.b[0] - 0.12 &&
        P.x < s.b[1] + 0.12 &&
        P.z > s.b[2] - 0.12 &&
        P.z < s.b[3] + 0.12 &&
        under(s, P.y) &&
        inside(s.poly, P.x + ((s.b[0] + s.b[1]) / 2 - P.x) * 0.12, P.z + ((s.b[2] + s.b[3]) / 2 - P.z) * 0.12)
      )
        return true;
    return false;
  };

  // ---- keys and buttons
  const busy = () => document.documentElement.dataset.mode !== 'walk',
    B = document.getElementById('crouchB');
  const show = () => {
    B?.setAttribute('aria-pressed', me.on);
  };
  const set = (v) => {
    if (v === me.on) return;
    me.on = C.on = v;
    if (!v) me.flat = false;
    show();
    ctx.env?.sfx?.(v ? 'step' : 'hop');
    if (v) for (const f of ctx.heard ?? []) f('crouch');
  };
  const toggle = () => {
    if (busy()) return;
    if (me.on && !me.flat) {
      me.flat = true;
      return;
    }
    if (me.on) return void stand();
    if (ctx.game || ctx.hands?.seat || C.P?.air || ctx.env?.busy) return;
    me.sprinting = false;
    set(true);
  };
  /** Gets up if there is room. true = he was down (so the key press is used up). */
  const stand = () => {
    if (!me.on) return false;
    if (low) {
      if (now() - said > 3) {
        said = now();
        ui.toast('Mind your head. Crawl out first.', 2);
      }
      return true;
    }
    set(false);
    return true;
  };
  /** Flat on the belly, or up again. */
  const prone = () => {
    if (me.flat) return void stand();
    if (!me.on) toggle();
    if (me.on) me.flat = true;
  };
  B?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    toggle();
  });
  const ultra = () => {
    if (me.ultra) return;
    me.ultra = true;
    ctx.env?.sfx?.('good');
  };
  /** Shift: twice = sprint, three times = ultra. */
  const tap = () => {
    const t = now();
    taps = t - tapT < 0.36 ? taps + 1 : 1;
    tapT = t;
    if (taps >= 2) asked = true;
    if (taps >= 3) ultra();
  };
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || busy() || !/^Shift/.test(e.code)) return;
    tap();
  });

  return Object.defineProperties(
    me,
    Object.getOwnPropertyDescriptors({
      toggle,
      prone,
      stand,
      slice,
      gather,
      get under() {
        return low;
      },
      /** Top speed now. runs = Shift, or the stick past its ring; m = how far the stick is pushed, 0 to 1. */
      speed(runs, m, dt, S, P, stick) {
        C.P = P;
        if ((cutT -= dt) < 0) {
          cutT = 2;
          gather();
        }
        if (slices.length || job) slice(ctx.low ? 2 : 3);
        if (me.on && (ctx.game || ctx.hands?.seat)) set(false);
        low = me.on && cover(P);
        C.deep = low;
        const far = stick?.run && (stick.d ?? 0) > (me.sprinting ? 1.5 : 1.8),
          go = m > 0.3;
        // a thumb: out to the edge is a sprint, out and out again within a moment is ultra
        if (far && !wasFar && now() - farT < 0.7) ultra();
        if (far) farT = now();
        wasFar = far;
        still = go ? 0 : still + dt;
        if (still > 0.25) asked = me.ultra = false;
        const wish = (asked || far) && go && !me.on && !P.air;
        if (me.on && asked) {
          asked = false;
        }
        me.sprinting = !!(wish || (me.sprinting && P.air && go));
        if (!me.sprinting && !asked && !far) me.ultra = false;
        const k = ctx.outfit?.speed?.() ?? 1;
        return me.flat
          ? 1.25
          : me.on
            ? FAST.creep * (low ? 0.8 : 1)
            : (me.sprinting ? (me.ultra ? FAST.ultra : FAST.sprint) : runs || asked ? FAST.run : FAST.walk) *
              (runs || me.sprinting ? k : 1);
      },
      /** Metres the camera comes down, share of the wider view, most tilt. */ get low() {
        return me.duck * 0.62 + max2(me.deep * 0.33, me.down * 0.5);
      },
      get fast() {
        return me.dash;
      },
      get tilt() {
        return me.deep > 0.05 ? 0.42 - me.deep * 0.34 : 9;
      },
      get quiet() {
        return me.on;
      },
      get stride() {
        return me.sprinting ? (me.ultra ? 4 : 2.1) : 0;
      },
      figure(leme, dt, P) {
        if (['dance', 'fall', 'phone'].includes(leme.pose) && me.on && !low) set(false);
        me.duck = damp(me.duck, me.on && !P.air ? 1 : 0, 13, dt);
        me.deep = damp(me.deep, low ? 1 : 0, 11, dt);
        me.down = damp(me.down, me.flat && !P.air ? 1 : 0, 9, dt);
        leme.flat = me.flat && !P.air;
        me.dash = damp(me.dash, me.sprinting && P.v > 6 ? (me.ultra ? 2 : 1) : 0, 6, dt);
        leme.duck = me.duck;
        leme.deep = me.deep;
        leme.dash = Math.min(1, me.dash);
      },
    }),
  );
}
