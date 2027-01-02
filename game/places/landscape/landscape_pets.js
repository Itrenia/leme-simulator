// Cats that come when one waves or shakes the biscuits, dogs on a lead, a stone lion. One strokes them for real: along the back, not against it.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, V, clamp } from '../../engine/kit.js';
import { hub, joy, tame, pick, rand, ease, wrap, spray, say, reach, ARM, figs, bonesOf } from '../sports/sports_kit.js';
const smooth = (x) => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  },
  noise = (x, y, z) => Math.sin(x * 12.9 + y * 7.3) * Math.sin(y * 11.1 + z * 9.7) * Math.sin(z * 13.7 + x * 5.1);

// ================================================================ stroking: o = { at(): Vector3 middle, r, tail(): Vector3 way to the tail, near: metres, on(m, good, pt), end() }
export function strokes(ctx, o) {
  const H = hub(ctx),
    P = () => ctx.hands?.ear?.(),
    a = V(0, 0, 0);
  let last = null,
    on = false;
  H.claim((e) => {
    const p = P(),
      q = o.at();
    if (!q || !p || ctx.game || Math.hypot(q.x - p.x, q.z - p.z) > (o.near ?? 1.7) || Math.abs(q.y - p.y) > 2) return null;
    const s = H.px(q),
      u = H.px(a.copy(q).setY(q.y + o.r)),
      rad = Math.max(26, Math.hypot(u[0] - s[0], u[1] - s[1]) * 1.25);
    if (!s[2] || Math.hypot(e.clientX - s[0], e.clientY - s[1]) > rad) return null;
    if (ctx.hands?.held) return null;
    on = true;
    p.h = Math.atan2(q.x - p.x, q.z - p.z);
    last = q.clone();
    o.start?.();
    return {
      move(dx, dy) {
        const c = o.at(),
          t = o.tail(),
          x = H.px(c),
          y = H.px(a.copy(c).addScaledVector(t, 0.2)),
          vx = (y[0] - x[0]) / 0.2,
          vy = (y[1] - x[1]) / 0.2,
          l = vx * vx + vy * vy || 1,
          m = clamp((dx * vx + dy * vy) / l, -0.12, 0.12);
        last.addScaledVector(t, m);
        const d = a.subVectors(last, c);
        if (d.length() > o.r * 1.5) last.copy(c).addScaledVector(d.normalize(), o.r * 1.5);
        if (Math.abs(m) > 0.0008) o.on(Math.abs(m), m > 0, last);
      },
      up() {
        on = false;
        o.end?.();
      },
      cancel() {
        on = false;
        o.end?.();
      },
    };
  }, true);
  figs(ctx).push((l) => {
    if (!on || !last) return;
    const p = P(),
      b = bonesOf(l.g),
      low = last.y - p.y < 0.8 ? clamp((0.8 - (last.y - p.y)) / 0.6, 0, 1) : 0;
    if (low > 0.05) {
      if (b.spine) {
        b.spine.rotation.x += low * 0.95;
      }
      l.g.position.y -= low * 0.24;
      for (const j of [0, 1]) {
        const k = b['t' + j],
          n = b['k' + j],
          f = b['f' + j];
        if (k && n && f) {
          k.rotation.x -= low * 0.85;
          n.rotation.x += low * 1.35;
          f.rotation.x -= low * 0.5;
        }
      }
      l.g.updateMatrixWorld(true);
    }
    reach(l.g, ARM[0], V(last.x, last.y + o.r * 0.55, last.z), 1);
  });
  return {
    get on() {
      return on;
    },
  };
}

// ================================================================ a four-legged body in parts
const LOOKS = {
  ginger: [['#d98f48', '#b8692c'], '#f3e9da', 1],
  black: [['#33353a', '#222427'], '#33353a', 0],
  calico: [['#ece4d6', '#c98242', '#3a3633'], '#f6f1e8', 2],
  corgi: [['#c9873f', '#a96a2b'], '#f6efe2', 3],
  local: [['#b98a5a', '#8f6236'], '#d9b98c', 3],
  white: [['#efe9dc', '#e3dac8'], '#f6f1e8', 3],
};
export function beast(look, o = {}) {
  const [C, belly, pat] = LOOKS[look],
    low = o.low,
    dog = !!o.dog,
    L = dog ? 0.36 : 0.23,
    R = dog ? 0.115 : 0.074,
    H = o.legs ?? (dog ? 0.26 : 0.165),
    g = new T.Group(),
    body = new T.Group(),
    head = new T.Group(),
    cs = C.map((c) => new T.Color(c)),
    cb = new T.Color(belly);
  const paint = (b, f) => {
      const c = b.c,
        p = b.p;
      for (let i = 0; i < p.length; i += 3) {
        const q = f(p[i], p[i + 1], p[i + 2]);
        if (q) {
          c[i] = q.r;
          c[i + 1] = q.g;
          c[i + 2] = q.b;
        }
      }
      return b;
    },
    coat = (x, y, z) => {
      if (pat === 1) return y < -R * 0.45 ? cb : Math.sin(z * 95 + Math.sin(y * 40) * 1.2) > 0.35 ? cs[1] : cs[0];
      if (pat === 2) {
        const n = noise(x * 14 + 3, y * 12, z * 11 + 1);
        return y < -R * 0.4 ? cb : n > 0.16 ? cs[1] : n < -0.2 ? cs[2] : cs[0];
      }
      if (pat === 3) return y < -R * 0.35 || z > L * 0.42 ? cb : noise(x * 6, y * 9, z * 5) > 0.25 ? cs[1] : cs[0];
      return noise(x * 9, y * 9, z * 9) > 0.3 ? cs[1] : cs[0];
    },
    skin = painted({ roughness: 0.92, surface: 'fabric' }, 0),
    M = (b) => {
      const m = b.mesh(skin);
      m.userData.live = true;
      return m;
    };
  {
    const b = new Build(),
      n = low ? 10 : 18,
      pts = Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1);
        return V(0, Math.sin(t * Math.PI) * -0.012 + t * 0.012, (t - 0.5) * L * 1.5);
      });
    b.tube(C[0], pts, (t) => R * Math.max(0.12, Math.sqrt(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 3.2)) * (0.92 + 0.12 * Math.sin(t * 6))));
    if (dog)
      b.lathe(
        '#c8402c',
        [
          [0.074, -0.012],
          [0.078, 0],
          [0.074, 0.012],
        ],
        0,
        0.075,
        L * 0.66,
        { rx: 0.9 },
      );
    b.tube(C[0], [V(0, R * 0.25, L * 0.5), V(0, R * 0.7, L * 0.68), V(0, R * 1.1, L * 0.78)], (t) => R * (0.78 - t * 0.2));
    body.add(M(paint(b, coat)));
  }
  {
    const b = new Build(),
      r = dog ? 0.078 : 0.055,
      S = (q, x, y, z, s, c = C[0]) =>
        b.ball(
          c,
          x,
          y,
          z,
          s.map((k) => k * q),
        );
    S(r, 0, 0, 0, [1.02, 0.94, 0.98]);
    if (dog) {
      S(r, 0, -0.024, r * 0.95, [0.5, 0.44, 0.85], belly);
      S(r, 0, -0.004, r * 1.72, [0.2, 0.16, 0.14], '#1c1a19');
    } else {
      S(r, -0.014, -0.018, r * 0.78, [0.36, 0.3, 0.36], belly);
      S(r, 0.014, -0.018, r * 0.78, [0.36, 0.3, 0.36], belly);
      S(r, 0, -0.008, r * 1.03, [0.11, 0.08, 0.07], '#c97f78');
      S(r, 0, -0.034, r * 0.72, [0.3, 0.2, 0.34], belly);
    }
    for (const s of [-1, 1]) {
      const e = dog ? 0.032 : 0.024;
      b.ball(dog ? '#3a2616' : '#b9c95a', s * e, r * 0.18, r * 0.8, dog ? 0.0085 : 0.0105);
      b.ball(
        '#0f0f0f',
        s * e * 1.02,
        r * 0.18,
        r * 0.8 + (dog ? 0.0035 : 0.0052),
        dog ? [0.0065, 0.0065, 0.0065] : [0.0035, 0.0082, 0.0062],
      );
      b.ball('#ffffff', s * e * 1.02 + 0.002, r * 0.18 + 0.004, r * 0.8 + 0.0095, 0.0014);
      if (dog && !o.prick) b.pillow(C[1] ?? C[0], s * r * 1.02, -r * 0.55, -0.01, 0.028, r * 1.15, 0.052, {});
      else {
        b.add(new T.ConeGeometry(r * 0.42, r * 0.82, 20).scale(1, 1, 0.45), C[0], s * r * 0.6, r * 1.05, -0.006, s * 0.2, 0, -s * 0.22);
        b.add(new T.ConeGeometry(r * 0.27, r * 0.56, 16).scale(1, 1, 0.3), '#d9a59a', s * r * 0.6, r * 1.0, 0.0055, s * 0.2, 0, -s * 0.22);
      }
      if (!dog && !low)
        for (let i = 0; i < 3; i++)
          b.bar('#f4f1ea', V(s * 0.02, -0.014 - i * 0.004, r * 0.95), V(s * 0.075, -0.008 - i * 0.012, r * 0.85), 0.0006, 3);
    }
    head.add(
      M(
        paint(b, (x, y, z) => {
          if (Math.abs(x) < r * 1.05 && z < r * 0.62 && y < r * 0.85)
            return pat === 1 && Math.sin(x * 260) > 0.4 && y > r * 0.35 ? cs[1] : pat === 2 && x > 0.01 ? cs[1] : null;
          return null;
        }),
      ),
    );
  }
  head.position.set(0, R * 1.35, L * 0.86);
  body.add(head);
  body.position.y = H + R * 0.62;
  g.add(body);
  const legs = [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].map(([sx, sz]) => {
    const top = new T.Group(),
      knee = new T.Group(),
      b = new Build(),
      b2 = new Build(),
      h1 = H * 0.5,
      r = dog ? 0.032 : 0.02,
      hind = sz < 0;
    b.tube(C[0], [V(0, 0.03, 0), V(0, -h1 * 0.5, 0), V(0, -h1, 0)], (t) => r * ((hind ? 1.75 : 1.4) - t * (hind ? 0.85 : 0.5)));
    b2.tube(pat === 0 ? C[0] : belly, [V(0, 0, 0), V(0, -h1 * 0.8, 0)], (t) => r * (0.9 - t * 0.15));
    b2.ball(pat === 0 ? C[0] : belly, 0, -h1 + r * 0.45, r * 0.55, [r * 1.02, r * 0.62, r * 1.5]);
    top.add(M(b));
    knee.add(M(b2));
    knee.position.y = -h1;
    top.add(knee);
    top.position.set(sx * R * 0.56, H + R * 0.35, sz * L * (hind ? 0.5 : 0.46));
    g.add(top);
    return { top, knee, hind, sx, y0: top.position.y, z0: top.position.z };
  });
  const tail = [];
  {
    let par = body,
      n = dog && o.stub ? 2 : dog ? 5 : 8,
      l = (dog ? 0.26 : 0.27) / (dog ? 5 : 8);
    for (let i = 0; i < n; i++) {
      const b = new Build(),
        k = 1 - i / (n + 2),
        s = new T.Group();
      b.tube(
        i > n - 3 ? C.at(-1) : i % 2 && pat === 1 ? C[1] : C[0],
        [V(0, 0, 0.004), V(0, 0, -l * 0.5), V(0, 0, -l * 1.08)],
        (dog ? 0.024 : 0.0145) * (0.55 + 0.45 * k),
      );
      s.add(M(b));
      s.position.set(0, i ? 0 : R * 0.35, i ? -l : -L * 0.68);
      par.add(s);
      par = s;
      tail.push(s);
    }
  }
  // ---- poses: how far the front is up, how low the body lies, how the legs fold
  const me = {
    g,
    body,
    head,
    tail,
    legs,
    H,
    L,
    R,
    dog,
    sit: 0,
    lie: 0,
    roll: 0,
    arch: 0,
    gait: 0,
    v: 0,
    look: 0,
    nod: 0,
    wag: 0,
    curl: 0.4,
    t: rand(0, 9),
    ph: 0,
    want: { sit: 0, lie: 0, roll: 0, arch: 0, nod: 0, look: 0, wag: 0, curl: 0.4 },
    step(dt, v = 0) {
      this.t += dt;
      const W = this.want,
        k = ease(5, dt),
        t = this.t;
      for (const n of ['sit', 'lie', 'roll', 'arch', 'nod', 'look', 'wag', 'curl']) this[n] += (W[n] - this[n]) * k;
      this.v += (v - this.v) * ease(8, dt);
      this.ph += this.v * dt * (dog ? 11 : 17);
      const { sit, lie, roll, arch } = this,
        mv = clamp(this.v / 0.6, 0, 1),
        br = Math.sin(t * (dog ? 3.4 : 2.2)) * 0.004,
        y = H + R * 0.62;
      body.position.y = y - sit * H * 0.36 - lie * (H * 0.78) + br * 0.6 + arch * 0.02 + Math.abs(Math.sin(this.ph)) * 0.006 * mv;
      body.rotation.set(-sit * (dog ? 0.62 : 0.78), 0, roll * 1.35 + Math.sin(this.ph) * 0.03 * mv);
      body.position.z = -sit * L * 0.12;
      body.scale.set(1 + br * 2 + lie * 0.08, 1 + br, 1 - arch * 0.05);
      head.rotation.set(sit * (dog ? 0.55 : 0.7) + this.nod + Math.sin(t * 0.7) * 0.04, this.look + Math.sin(t * 0.33) * 0.12, roll * -0.7);
      head.position.y = R * 1.35 - this.nod * 0.03 + sit * 0.01;
      for (const q of legs) {
        const a = this.ph + (q.sx * (q.hind ? -1 : 1) > 0 ? 0 : Math.PI),
          sw = Math.sin(a) * 0.5 * mv,
          li = Math.max(0, Math.cos(a)) * 0.7 * mv;
        let up = sw,
          lo = q.hind ? 0.12 - li : -li * 0.3 + li,
          yy = q.y0,
          zz = q.z0;
        if (q.hind) {
          up = sw - 0.18 - sit * 0.95;
          lo = li + 0.36 + sit * 1.75;
          yy -= sit * H * 0.44;
          zz -= sit * 0.01;
        } else {
          yy += sit * L * 0.02;
          zz -= sit * L * 0.16;
        }
        up += (q.hind ? -1.3 : -1.45) * lie * (1 - sit);
        lo += (q.hind ? 1.9 : 1.2) * lie;
        yy -= lie * H * 0.74;
        q.top.position.set(q.sx * R * (0.56 + lie * 0.25), yy + (q.hind ? 0 : arch * -0.0), zz);
        q.top.rotation.set(up, 0, roll * 1.1 * (q.sx > 0 ? 1 : 0.7));
        q.knee.rotation.x = lo;
      }
      const n = tail.length;
      tail.forEach((s, i) => {
        const f = i / n;
        s.rotation.x = (i ? (this.curl - 0.4) * 0.34 : 0.25 + this.curl * 0.9 - sit * 0.6) + Math.sin(t * 1.4 - i * 0.7) * 0.05;
        s.rotation.y =
          Math.sin(t * (dog ? 16 : 1.9) - i * (dog ? 0.25 : 0.8)) * (dog ? 0.42 * this.wag * (1 - f * 0.4) : 0.16 + this.wag * 0.2);
      });
    },
  };
  me.step(0.01, 0);
  return me;
}

// ================================================================ the cats of the campus. main.js keeps where they are, this makes them live
export function cats(ctx, { biscuits }) {
  const LK = ['ginger', 'black', 'calico'],
    NAME = ['Kunyit', 'Kopi O', 'Rojak'],
    C = [],
    P = () => ctx.hands?.ear?.(),
    api = () => globalThis.__leme?.api;
  let food = null,
    shook = -99,
    T0 = 0;
  ctx.makeCat = (i) => {
    const b = beast(LK[i % 3], { low: ctx.low });
    b.want.sit = 1;
    b.sit = 1;
    C[i] = { b, i, love: 0, cd: 0, st: 'sit', t: 0, still: 0, name: NAME[i % 3], say: 0 };
    return b.g;
  };
  const meow = (c, k = 1) => {
      if (T0 - c.say < 1.2) return;
      c.say = T0;
      ctx.hands?.sound?.('creak', [c.q.x, 0.2, c.q.z], 0.22 * k, 2.6 + c.i * 0.25);
      setTimeout(() => ctx.hands?.sound?.('squeak', [c.q.x, 0.2, c.q.z], 0.16 * k, 1.5 + c.i * 0.2), 60);
    },
    purr = () => api()?.sfx('purr'),
    full = (c) => {
      const a = api();
      if (!a || c.done) return;
      c.done = true;
      const S = a.S;
      S.cats = (S.cats ?? 0) + 1;
      joy(a, 'cat', { sanity: 12 });
      a.pass(4, false);
      purr();
      ctx.finish?.(
        'cat',
        pick([
          `${c.name} folds in half with happiness. No deadlines in there.`,
          'Purring at 25 hertz. Structurally sound.',
          `${c.name} sits on your shoe. You live here now.`,
        ]),
      );
    };
  const stroke = (c, m, good) => {
    const B = c.b;
    c.st = 'pet';
    c.t = 0;
    if (good) {
      c.love += m * 0.5;
      c.over = (c.over ?? 0) + m;
      B.want.arch = 1;
      B.want.curl = 1.5;
      B.want.nod = -0.15;
      if (T0 - (c.pr ?? -9) > 1.1) {
        c.pr = T0;
        purr();
      }
      if (c.love > 0.55) full(c);
      if (c.love > 1.1) c.st = 'flop';
      if (c.over > 5) {
        c.over = 0;
        c.love = 0.2;
        c.st = 'home';
        meow(c);
        ctx.hands.sound('rip', [c.q.x, 0.2, c.q.z], 0.25, 2);
        api()?.toast(`${c.name} has had enough. One small tooth, as a comment.`, 2.8);
      }
    } else {
      c.love -= m * 0.8;
      B.want.curl = 0.1;
      B.want.wag = 1;
      B.want.arch = 0;
      if (c.love < -0.35) {
        c.love = 0;
        c.st = 'home';
        meow(c);
        api()?.toast('Against the fur. Never against the fur.', 2.4);
      }
    }
  };
  ctx.petCat = async (q, a) => {
    const c = C.find((k) => k?.q === q);
    if (!c) return;
    for (let k = 0; k < 14; k++) {
      stroke(c, 0.055, true);
      await new Promise((r) => setTimeout(r, 34));
    }
    void a;
  };
  ctx.stepCat = (q, i, dt, t, p) => {
    const c = C[i];
    if (!c) return false;
    c.q = q;
    T0 = t;
    const B = c.b,
      G = B.g,
      d = Math.hypot(p.x - q.x, p.z - q.z);
    if (!c.home) {
      c.home = [q.x, q.y, q.z];
      strokes(ctx, {
        r: 0.17,
        near: 1.65,
        at: () => (c.q && Math.abs(c.q.y - p.y) < 1.5 ? V(c.q.x, c.q.y + 0.24, c.q.z) : null),
        tail: () => V(-Math.sin(G.rotation.y), 0, -Math.cos(G.rotation.y)),
        on: (m, good) => stroke(c, m, good),
        end: () => {
          B.want.arch = 0;
        },
      });
      G.rotation.y = rand(-2, 2);
    }
    if (d > 50 && c.st === 'sit') return true;
    c.t += dt;
    c.cd -= dt;
    c.still = d < 6 && p.v < 0.4 ? c.still + dt : 0;
    let v = 0,
      tx = null,
      sp = 0.7;
    const W = B.want,
      waved = d < 13 && globalThis.__leme?.leme?.pose === 'wave';
    if (waved && c.cd <= 0 && c.st !== 'pet') {
      c.st = 'come';
      c.t = 0;
      c.cd = 3;
      meow(c);
    }
    if (T0 - shook < 6 && d < 32 && c.st !== 'eat') {
      c.st = 'come';
      c.t = 0;
      sp = 2.6;
    }
    if (food && food.n > 0 && Math.hypot(food.x - q.x, food.z - q.z) < 26 && c.st !== 'eat') {
      c.st = 'eat';
    }
    if (c.st === 'sit') {
      W.sit = 1;
      W.lie = i === 1 ? 0.0 : 0;
      W.roll = W.arch = 0;
      W.curl = 0.4;
      W.wag = 0;
      W.nod = 0;
      if (c.still > 2.4 && d > 1.4 && c.cd <= 0 && i !== 1) {
        c.st = 'come';
        c.t = 0;
      }
      if (i === 1 && d < 2.2 && p.v > 3.6 && c.cd <= 0) {
        c.st = 'run';
        c.t = 0;
        meow(c);
      }
    }
    if (c.st === 'come') {
      W.sit = 0;
      W.lie = W.roll = 0;
      W.curl = 1.5;
      tx = [p.x, p.z];
      if (d < 0.75) {
        c.st = 'rub';
        c.t = 0;
        c.a = Math.atan2(q.x - p.x, q.z - p.z);
      }
      if (d > 16 || c.t > 14) c.st = 'home';
      if (T0 - shook < 6) sp = 2.6;
    }
    if (c.st === 'rub') {
      W.sit = 0;
      W.arch = 0.7;
      W.curl = 1.6;
      W.nod = -0.1;
      if (p.v > 0.5) {
        c.st = d > 3 ? 'home' : 'come';
      }
      c.a += dt * 1.25;
      const x = p.x + Math.sin(c.a) * 0.52,
        z = p.z + Math.cos(c.a) * 0.52;
      tx = [x, z];
      sp = 0.75;
      if (c.t > 5) {
        c.st = 'by';
        c.t = 0;
      }
    }
    if (c.st === 'by') {
      W.sit = 1;
      W.arch = 0;
      W.curl = 0.4;
      if (d > 2.4 && c.t > 1) c.st = c.t > 6 ? 'home' : 'come';
      if (c.t > 22) c.st = 'home';
    }
    if (c.st === 'pet') {
      W.sit = 0;
      if (c.t > 1.6) {
        c.st = 'by';
        c.t = 0;
        W.arch = 0;
      }
    }
    if (c.st === 'flop') {
      W.sit = 0;
      W.lie = 1;
      W.roll = 1;
      W.arch = 0;
      W.wag = 0.3;
      if (c.t > 6) {
        W.roll = W.lie = 0;
        c.st = 'by';
        c.t = 0;
        c.love = 0.4;
      }
    }
    if (c.st === 'run') {
      W.sit = 0;
      W.curl = 0.6;
      const a = Math.atan2(q.x - p.x, q.z - p.z);
      tx = [q.x + Math.sin(a) * 3, q.z + Math.cos(a) * 3];
      sp = 4.2;
      if (c.t > 1.6) {
        c.st = 'home';
        c.cd = 8;
      }
    }
    if (c.st === 'home') {
      W.sit = W.lie = W.roll = 0;
      W.arch = 0;
      W.curl = 1.1;
      tx = [c.home[0], c.home[2]];
      if (Math.hypot(q.x - c.home[0], q.z - c.home[2]) < 0.3) {
        c.st = 'sit';
        c.cd = 6;
        c.done = false;
      }
    }
    if (c.st === 'eat') {
      if (!food || food.n <= 0) {
        c.st = 'by';
        c.t = 0;
      } else {
        const e = Math.hypot(food.x - q.x, food.z - q.z),
          a = i * 2.1;
        W.sit = 0;
        if (e > 0.42) {
          tx = [food.x + Math.sin(a) * 0.3, food.z + Math.cos(a) * 0.3];
          sp = 2.8;
          W.nod = 0;
          W.curl = 1.2;
        } else {
          W.nod = 0.75;
          W.curl = 0.5;
          food.n -= dt * 2.4;
          c.love = Math.max(c.love, 0.3);
          G.rotation.y += wrap(Math.atan2(food.x - q.x, food.z - q.z) - G.rotation.y) * ease(6, dt);
          if (Math.random() < dt * 5) ctx.hands.sound('click', [q.x, 0.05, q.z], 0.1, 2.2);
        }
      }
    }
    if (tx) {
      const dx = tx[0] - q.x,
        dz = tx[1] - q.z,
        l = Math.hypot(dx, dz);
      if (l > 0.06) {
        v = Math.min(sp, l * 3);
        const o2 = { x: q.x + (dx / l) * v * dt, z: q.z + (dz / l) * v * dt };
        ctx.pushOut(o2, q.y, 0.14);
        const real = Math.hypot(o2.x - q.x, o2.z - q.z) / Math.max(dt, 1e-3);
        c.stuck = real < v * 0.3 ? (c.stuck ?? 0) + dt : 0;
        q.x = o2.x;
        q.z = o2.z;
        q.y = ctx.heightAt(q.x, q.z, q.y);
        G.rotation.y += wrap(Math.atan2(dx, dz) - G.rotation.y) * ease(8, dt);
        if (c.stuck > 2.5) {
          c.stuck = 0;
          if (c.st === 'home') {
            q.x = c.home[0];
            q.y = c.home[1];
            q.z = c.home[2];
          } else c.st = 'home';
        }
      }
    } else if (d < 7 && c.st !== 'eat') {
      const a = wrap(Math.atan2(p.x - q.x, p.z - q.z) - G.rotation.y);
      W.look = clamp(a, -1, 1);
      if (Math.abs(a) > 1.3 && c.st !== 'pet' && c.st !== 'flop') G.rotation.y += a * dt * 1.6;
    } else W.look = 0;
    if (tx) W.look = 0;
    G.position.set(q.x, q.y + 0.01, q.z);
    B.step(dt, v);
    return true;
  };
  // the box of biscuits: shake it, they hear it from everywhere; tip some out
  const b = new Build();
  b.rbox('#e0b13e', 0, 0, 0, 0.13, 0.2, 0.06, 0.006)
    .box('#f6efe0', 0, 0.05, 0.0305, 0.1, 0.09, 0.001)
    .ball('#c8402c', 0, 0.105, 0.03, [0.03, 0.026, 0.004]);
  for (const s of [-1, 1]) b.add(new T.ConeGeometry(0.011, 0.02, 12).scale(1, 1, 0.3), '#c8402c', s * 0.018, 0.133, 0.031);
  const m = b.mesh(painted({ roughness: 0.7 }, 0.1));
  ctx.scene.add(m);
  const kib = new T.InstancedMesh(new T.SphereGeometry(0.008, 8, 6), new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.9 }), 26);
  kib.visible = false;
  ctx.scene.add(kib);
  let left = 6;
  ctx.thing({
    mesh: m,
    at: biscuits,
    r: 0.5,
    mass: 0.3,
    kind: 'biscuits',
    stuff: 'paper',
    name: 'Cat biscuits',
    useText: 'Shake',
    back: 60,
    hold: { at: [-0.26, 1.2, 0.38], rot: [0, 0, 0] },
    use: async (a, t) => {
      const r = t.o.hold.rot;
      if (t.o.useText === 'Tip some out') {
        if (left-- <= 0) {
          left = 6;
          a.toast('Only dust. Mdm Salmah will fill it tomorrow. You shake it anyway.', 3);
          t.o.useText = 'Shake';
          return;
        }
        for (let k = 0; k <= 10; k++) {
          r[0] = (k / 10) * 2;
          await new Promise((q) => setTimeout(q, 22));
        }
        const p = P(),
          x = p.x + Math.sin(p.h) * 0.62,
          z = p.z + Math.cos(p.h) * 0.62,
          y = ctx.heightAt(x, z, p.y),
          M = new T.Matrix4();
        for (let k = 0; k < 26; k++)
          kib.setMatrixAt(k, M.makeTranslation(x + rand(-0.09, 0.09), y + 0.012 + Math.random() * 0.012, z + rand(-0.09, 0.09)));
        kib.instanceMatrix.needsUpdate = true;
        kib.computeBoundingSphere();
        kib.visible = true;
        food = { x, z, y, n: 8 };
        ctx.hands.sound('ceramic', [x, y, z], 0.3, 1.8);
        r[0] = 0;
        t.o.useText = 'Shake';
        return;
      }
      for (let k = 0; k < 12; k++) {
        r[2] = Math.sin(k * 2.1) * 0.4;
        if (k % 2) ctx.hands.sound('click', t.at, 0.5, 1.7);
        await new Promise((q) => setTimeout(q, 45));
      }
      r[2] = 0;
      shook = T0;
      t.o.useText = 'Tip some out';
      const n = C.filter((c) => c?.q && Math.hypot(c.q.x - P().x, c.q.z - P().z) < 32).length;
      if (!n) a.toast('Somewhere far away an ear turns.', 2.2);
    },
  });
  ctx.update(() => {
    if (food && food.n < 7) kib.count = Math.max(0, Math.ceil((food.n / 8) * 26));
    else kib.count = 26;
    if (food && food.n <= 0) {
      kib.visible = false;
      food = null;
    }
  });
  return C;
}

// ================================================================ dogs out for a walk
export function dogWalk(ctx, { path, look, name, dog, breed = 'local', hours, lines, speed = 1, legs, prick, stub, lead = 1.5 }) {
  const { person } = tame(ctx),
    o = person({ at: [path[0][0], 0, path[0][1]], look, pose: 'walk', path, speed, name, hours, lines }),
    D = beast(breed, { dog: true, low: ctx.low, legs, prick, stub }),
    S = { x: path[0][0] + 1, z: path[0][1], h: 0, love: 0, st: 'go', t: 0 },
    N = 8,
    rope = new T.InstancedMesh(
      new T.CylinderGeometry(0.006, 0.006, 1, 6),
      new T.MeshStandardMaterial({ color: '#c8402c', roughness: 0.8 }),
      N,
    ),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    up = V(0, 1, 0),
    a = V(0, 0, 0),
    b = V(0, 0, 0),
    c0 = V(0, 0, 0),
    h0 = V(0, 0, 0);
  ctx.scene.add(D.g, rope);
  rope.frustumCulled = false;
  rope.userData.live = true;
  D.g.visible = rope.visible = false;
  let barkT = 6;
  const woof = (k = 1) => {
    for (const d of [0, 130])
      setTimeout(() => {
        ctx.hands?.sound?.('latch', [S.x, 0.3, S.z], 0.4 * k, 0.75);
        ctx.hands?.sound?.('thud', [S.x, 0.3, S.z], 0.35 * k, 2.2);
      }, d);
  };
  strokes(ctx, {
    r: 0.24,
    near: 1.7,
    at: () => (D.g.visible ? V(S.x, D.H + 0.16, S.z) : null),
    tail: () => V(-Math.sin(S.h), 0, -Math.cos(S.h)),
    on: (m, good) => {
      S.st = 'pet';
      S.t = 0;
      S.love += m;
      D.want.wag = good ? 1.4 : 0.6;
      D.want.nod = -0.2;
      if (S.love > 1.1 && !S.done) {
        S.done = true;
        const api = globalThis.__leme?.api;
        joy(api, 'dog:' + dog, { sanity: 9 });
        api.toast(pick([`${dog} leans on your leg with the whole weight of ${dog}.`, `${dog} has decided about you.`]), 2.6);
        woof(0.5);
      }
      if (S.love > 2.4) D.want.roll = 1;
    },
  });
  ctx.update((dt, t, P) => {
    const f = o.body,
      on = !!f?.p;
    D.g.visible = rope.visible = on;
    if (!on) {
      if (f) {
        S.x = f.x + 0.8;
        S.z = f.z;
      }
      return;
    }
    const d = Math.hypot(P.x - S.x, P.z - S.z);
    S.t += dt;
    const W = D.want;
    let tx,
      tz,
      v = 0;
    const s = Math.sin(f.h),
      c = Math.cos(f.h);
    if (Math.hypot(S.x - f.x, S.z - f.z) > 5) {
      S.x = f.x + s;
      S.z = f.z + c;
    }
    if (d < 2.6 && S.st === 'go' && P.v < 3) {
      S.st = 'hi';
      S.t = 0;
      if (barkT < 0) {
        woof();
        barkT = 9;
      }
    }
    barkT -= dt;
    f.stop = S.st !== 'go' ? Math.max(f.stop, 0.4) : f.stop;
    if (S.st === 'go') {
      const a2 = Math.sin(t * 0.37 + speed * 9) * 0.5,
        l = lead * 0.75 + Math.sin(t * 0.23) * 0.3;
      tx = f.x + (s * Math.cos(a2) + c * Math.sin(a2)) * l;
      tz = f.z + (c * Math.cos(a2) - s * Math.sin(a2)) * l;
      W.sit = W.lie = W.roll = 0;
      W.wag = 0.45;
      W.nod = Math.sin(t * 0.31) > 0.6 ? 0.55 : 0.05;
      W.curl = 0.9;
      if (S.done && S.t > 40) S.done = false;
    }
    if (S.st === 'hi') {
      tx = P.x + ((S.x - P.x) / d) * 0.62;
      tz = P.z + ((S.z - P.z) / d) * 0.62;
      const l = Math.hypot(tx - f.x, tz - f.z);
      if (l > lead + 0.3) {
        tx = f.x + ((tx - f.x) / l) * (lead + 0.3);
        tz = f.z + ((tz - f.z) / l) * (lead + 0.3);
      }
      W.wag = 1.2;
      W.curl = 1.1;
      W.sit = d < 0.9 && P.v < 0.3 ? 1 : 0;
      W.nod = -0.25;
      if (d > 3.4 || S.t > 14) {
        S.st = 'go';
        S.t = 0;
        S.love = 0;
      }
    }
    if (S.st === 'pet') {
      W.sit = W.roll > 0.5 ? 0 : 0.8;
      W.lie = W.roll > 0.5 ? 1 : 0;
      if (S.t > 1.8) {
        S.st = 'hi';
        S.t = 6;
        W.roll = W.lie = 0;
      }
    }
    if (tx !== undefined) {
      const dx = tx - S.x,
        dz = tz - S.z,
        l = Math.hypot(dx, dz);
      if (l > 0.12) {
        v = Math.min(3.4, l * 3);
        const q = { x: S.x + (dx / l) * v * dt, z: S.z + (dz / l) * v * dt };
        ctx.pushOut(q, 0, 0.16);
        S.x = q.x;
        S.z = q.z;
        S.h += wrap(Math.atan2(dx, dz) - S.h) * ease(7, dt);
      } else if (S.st === 'hi') S.h += wrap(Math.atan2(P.x - S.x, P.z - S.z) - S.h) * ease(5, dt);
    }
    D.g.position.set(S.x, 0.03, S.z);
    D.g.rotation.y = S.h;
    D.step(dt, v);
    const hb = bonesOf(f.p.g).h0;
    if (hb) {
      hb.getWorldPosition(h0);
    } else h0.set(f.x - c * 0.25, 0.85, f.z + s * 0.25);
    c0.set(S.x + Math.sin(S.h) * D.L * 0.55, D.H + 0.16 + D.sit * 0.08, S.z + Math.cos(S.h) * D.L * 0.55);
    const slack = clamp(lead * 1.05 - h0.distanceTo(c0), 0, 0.7);
    for (let i = 0; i < N; i++) {
      const p = (u, o2) => o2.lerpVectors(h0, c0, u).setY(h0.y + (c0.y - h0.y) * u - Math.sin(u * Math.PI) * slack * 0.65);
      p(i / N, a);
      p((i + 1) / N, b);
      const l = a.distanceTo(b);
      b.sub(a).normalize();
      Q.setFromUnitVectors(up, b);
      a.addScaledVector(b, l / 2);
      M.compose(a, Q, V(1, l, 1));
      rope.setMatrixAt(i, M);
    }
    rope.instanceMatrix.needsUpdate = true;
  });
  return { o, D, S };
}
void spray;
void say;
void smooth;
