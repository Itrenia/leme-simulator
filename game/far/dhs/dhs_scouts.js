// The scouts of Dunman High: boys of about 12 to 14 in full uniform. They stop and bow when Leme comes by, fall in on his order and lend a hand at the pioneering.
// They are not in ctx.people on purpose: nothing that pushes, punches, throws, topples or befriends people can ever reach them. Looks and poses: dhs_scouts_body.js.
import { L as local } from './dhs_plan.js';
import { createBodies } from './dhs_scouts_body.js';
import { createNav, home as fenced, road } from './dhs_scouts_nav.js';
const { sin, cos, abs, min, max, PI, hypot, atan2, random } = Math,
  clamp = (v, a, b) => min(b, max(a, v)),
  wrap = (a) => atan2(sin(a), cos(a)),
  pick = (a) => a[Math.floor(random() * a.length)],
  rnd = (a, b) => a + random() * (b - a);
const NAMES = [
  'Yu Heng',
  'Rui Yang',
  'Jing Kai',
  'Zhen Yu',
  'Harith',
  'Luqman',
  'Kavin',
  'Vikram',
  'Rohan',
  'Rayyan',
  'Kai Wen',
  'Hao Ran',
  'Pranav',
  'Jia Le',
  'Xavier',
  'Ming Hao',
  'Kai Jie',
  'Shawn',
  'Yi Xuan',
  'Aqil',
  'Shan Wei',
  'Nabil',
  'Nikhil',
  'Zi Yang',
  'Caleb',
  'Hong Yi',
  'Ze Xuan',
  'Lucas',
  'Jayden',
  'Imran',
];
const TALK = [
  'Sir, my clove hitch passed. Third try, sir.',
  'We boiled water on one match, sir. Then we spilled it.',
  'Sir, is it true your square lashing never moved?',
  'I polished the buckle until I can see my own ears, sir.',
  'Next camp I am bringing two pairs of socks, sir. I learned.',
  'My mother says the uniform stands by itself after camp, sir.',
  'Sir, the Eagle patrol flag is safe. We checked twice.',
  'Lion patrol tied faster, sir. Owl patrol tied it right.',
  'Seahorse patrol has the tents, sir. Tiger patrol has the pegs. Rayfish patrol has the snacks.',
  'I can tie a bowline behind my back, sir. Slowly.',
  'We counted the spars, sir. Forty-one. Yesterday forty.',
  'Sir, permission to say the gateway looks good, sir.',
  'Square lash in two and a half minutes, sir. The rope said three.',
  'We build till four, sir. Then 拆掉, all of it comes down.',
];
const LINES = {
  fallin: '集合! Fall in!',
  attention: 'Squad, attention!',
  atease: 'At ease.',
  follow: 'Follow me. Two files.',
  dismiss: 'Dismissed. Drink water.',
  build: 'To the spars. Build.',
};
export default function scouts(ctx, T, K) {
  const { low } = K,
    N = low ? 22 : 30,
    cam = () => ctx.env?.camera,
    me = () => ctx.env?.P ?? globalThis.__leme?.P,
    nav = createNav(ctx),
    kids = [],
    bodies = createBodies(ctx, T, K, N),
    up = new T.Vector3();
  const greet = () => {
    const h = (ctx.env?.S?.min ?? 600) / 60;
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  };
  const snd = (n, k, l = 1, p = 1) => ctx.hands?.sound?.(n, [k.x, k.y + 0.8, k.z], l, p);
  /** Would the player see somebody there? */
  const seen = (x, y, z, r = 60) => {
    const c = cam();
    if (!c || hypot(c.position.x - x, c.position.z - z) > r) return false;
    up.set(x, y + 1, z).project(c);
    return up.z < 1 && abs(up.x) < 1.15 && abs(up.y) < 1.3;
  };
  const clear = (ax, ay, az, bx, bz) => {
    const d = hypot(bx - ax, bz - az),
      n = Math.ceil(d / 0.6);
    for (let i = 1; i < n; i++) if (ctx.blocked(ax + ((bx - ax) * i) / n, ay + 1.25, az + ((bz - az) * i) / n)) return false;
    return true;
  };

  // ---- where they spend the day: small groups, each with its own few places
  const Q = K.parade ?? { u0: -158.4, u1: -141.4, v0: -34, v1: 16 },
    posts = [],
    post = (zone, u, v, h, pose = 'stand', y = 0, room = 0) => {
      const [x, z] = K.W(u, v),
        o = { x, z };
      y = y || ctx.heightAt(x, z, 0.3);
      if (room) {
        ctx.pushOut(o, y, room);
        if (hypot(o.x - x, o.z - z) > 0.02) return;
      }
      if (pose !== 'sit') {
        if (nav.top(x, z, ctx.heightAt(x, z, y + 0.12))) return;
        ctx.pushOut(o, y, 0.3);
        if (hypot(o.x - x, o.z - z) > 0.6 || (zone !== 'room' && (!fenced(o.x, o.z) || road(o.x, o.z, 0.4)))) return;
      }
      posts.push({ zone, x: o.x, z: o.z, y, h: K.H(h), pose, who: null });
    };
  const pair = (zone, u, v, a, pose = 'talk') => {
    post(zone, u + cos(a) * 0.55, v + sin(a) * 0.55, atan2(-cos(a), -sin(a)), pose);
    post(zone, u - cos(a) * 0.55, v - sin(a) * 0.55, atan2(cos(a), sin(a)), pose);
  };
  const moved = !!K.camp || Q.v0 > 0,
    F = K.camp ?? (moved ? { u: -156, v: 27 } : { u: -108, v: 40.5 });
  if (moved) {
    for (const [u, v, a] of [
      [-124, 22, 0.4],
      [-104, 38, 1.2],
      [-92, 21.5, 2.1],
      [-74, 38, 0.1],
    ])
      pair('parade', u, v, a);
    for (let i = 0; i < 4; i++) post('parade', -129, 27 + i * 2, -PI / 2, i % 2 ? 'atease' : 'stand');
  } else {
    const cu = (Q.u0 + Q.u1) / 2;
    for (const [u, v, a] of [
      [cu - 4, -22, 0.4],
      [cu + 3.5, -12, 1.2],
      [cu - 3, 1, 2.1],
      [cu + 4, 9, 0.1],
    ])
      pair('parade', u, v, a);
    for (let i = 0; i < 4; i++) post('parade', cu - 3 + i * 2, -27, PI, i % 2 ? 'atease' : 'stand');
  }
  for (const [u, v, a] of [
    [-9, 9, 0.6],
    [8, 11, 2.2],
    [13, -3, 1.4],
    [-14, -4, 0.2],
  ])
    pair('court', u, v, a);
  for (const a of [0.7, 1.9, 2.8]) post('court', cos(a) * 18, sin(a) * 18, atan2(-cos(a), -sin(a)));
  for (const [u, v, a] of [
    [4, -1.5, 0.8],
    [-4, 4.5, 2.4],
    [-10, -0.5, 0.1],
  ])
    pair('camp', F.u + u, F.v + v, a);
  for (const [u, v, h] of [
    [-5.8, 1.1, 0],
    [-4.2, 1.1, 0],
    [7, 3.5, -1],
  ])
    post('camp', F.u + u, F.v + v, h, 'lash');
  // the way in, the porch, the lawn's edge, under the hall and along the canteen: only on open ground, a good metre from walls, posts and doors
  for (const [zone, u, v, h] of [
    ['gate', -39.5, 66, 1.2],
    ['gate', -24.5, 69, -1.6],
    ['gate', -38.5, 61.5, 1.3],
    ['gate', -24, 63.5, -1.4],
    ['gate', -18, 68, -1.5],
    ['gate', -45, 64, 1.3],
    ['gate', -52, 61, 1.4],
    ['porch', -21.5, 53, -1.4],
    ['porch', -21, 46, -1.6],
    ['porch', -22, 38, -1.3],
    ['porch', -22, 30, -1],
    ['porch', -29, 20.5, 0.3],
    ['porch', -38, 19.5, 0.1],
    ['porch', -47, 21, 0.4],
    ['porch', -57, 30, 1.4],
    ['porch', -57, 42, 1.6],
    ['court', 5, 16, 3],
    ['court', -6, 17, 2.9],
    ['court', -17, 6, 1.9],
    ['court', 17, 5, -1.9],
    ['court', 12, -13, -0.7],
    ['court', -4, -16, 0.2],
    ['canteen', -76, -26, 0],
    ['canteen', -88, -24.5, 0.2],
    ['canteen', -101, -26, 0],
    ['canteen', -112, -24.5, -0.2],
    ['canteen', -124, -26, 0],
    ['canteen', -66, -30, -1.2],
    ['canteen', -64, -40, -1.3],
    ['canteen', -98, -47, PI],
    ['canteen', -110, -46.5, PI],
    ['canteen', -52, -33, -1.5],
    ['canteen', -48, -45, -1.5],
  ])
    post(zone, u, v, h, 'stand', 0, 0.9);
  for (const [zone, u, v, a] of [
    ['gate', -20.5, 65, 1.1],
    ['porch', -24, 24.5, 0.5],
    ['canteen', -94, -25, 0.3],
    ['canteen', -57, -37, 1.2],
  ])
    pair(zone, u, v, a);
  for (const s of K.scoutroom?.spots ?? []) post('room', s.u, s.v, s.h ?? 0, s.pose ?? 'stand', s.y ?? 0);
  const zones = [...new Set(posts.map((q) => q.zone))],
    roomN = min(5, posts.filter((q) => q.zone === 'room').length),
    rest = ['gate', 'court', 'porch', 'parade', 'canteen', 'camp'].filter((z) => zones.includes(z));
  for (let i = 0; i < N; i++) {
    const zone = i < roomN ? 'room' : i < 17 ? rest[(i - roomN) % max(1, rest.length - 1)] : rest[(rest.length - 1 + i - 17) % rest.length],
      all = posts.filter((p) => p.zone === zone),
      free = all.filter((q) => !q.who),
      q = free.length ? pick(free) : null,
      b = q ?? pick(all);
    const k = {
      kid: true,
      solid: true,
      i,
      name: NAMES[i],
      zone,
      x: b.x,
      y: b.y,
      z: b.z,
      h: b.h,
      v: 0,
      mode: 'free',
      post: q,
      pose: q?.pose ?? 'stand',
      wait: q ? rnd(4, 40) : 1,
      bowed: -1e3,
      bow: null,
      path: null,
      act: null,
      claim: null,
      k: 0.86,
      get u() {
        return local(this.x, this.z)[0];
      },
      get w() {
        return local(this.x, this.z)[1];
      },
    };
    if (q) q.who = k;
    kids.push(k);
    bodies.add(k);
  }

  // ---- walking
  let clock = 0;
  const jobs = [];
  const stop = (k) => {
    const g = k.go;
    k.go = null;
    k.path = null;
    g?.f?.(false);
  };
  /** Walk to a place; f is called with true on arrival, false when something else came up. */
  const walk = (k, x, z, y, h, run, f) => {
    stop(k);
    k.go = { x, z, y: y ?? 0, h, run, f, t: 0, tries: 0, best: 1e9, since: 0 };
    jobs.push(k);
  };
  const arrive = (k) => {
    const g = k.go;
    k.go = null;
    k.path = null;
    if (g.h !== undefined) k.face = g.h;
    g.f?.(true);
  };
  const jump = (k, g) => {
    k.x = g.x;
    k.z = g.z;
    k.y = g.y;
    arrive(k);
  };
  /** Too far, or no way there: come round the corner, where nobody is looking. */
  const appear = (k, g) => {
    const P = me(),
      c = cam();
    if (abs(g.y) > 1) return false;
    for (let i = 0; i < 26; i++) {
      const a = random() * 2 * PI,
        r = g.near === 2 ? rnd(3, 13) : rnd(9, 22),
        x = g.x + cos(a) * r,
        z = g.z + sin(a) * r;
      if (!nav.ok(x, z) || (seen(x, 0, z) && clear(P.x, P.y, P.z, x, z)) || (c && hypot(c.position.x - x, c.position.z - z) < 7)) continue;
      const p = nav.path(x, z, g.x, g.z);
      if (p) {
        k.x = x;
        k.z = z;
        k.y = ctx.heightAt(x, z, 0.3);
        k.path = p;
        g.since = 0;
        g.best = 1e9;
        return true;
      }
    }
    return false;
  };
  /** A free spot on an upper floor behind the camera, with a way to Leme on the level. */
  const level = (ax, az, bx, bz, y) => {
    const n = Math.ceil(hypot(bx - ax, bz - az) / 0.35);
    for (let i = 1; i <= n; i++) if (abs(ctx.heightAt(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, y + 0.1) - y) > 0.3) return false;
    return true;
  };
  const behind = (y) => {
    const P = me(),
      c = cam();
    for (let r = rnd(4.5, 7); r < 14; r += 0.7)
      for (const w of [0, 0.35, -0.35, 0.7, -0.7]) {
        const a = P.h + PI + w,
          x = P.x + sin(a) * r,
          z = P.z + cos(a) * r;
        if (
          hypot(x - c.position.x, z - c.position.z) < 1.2 ||
          !fits(x, z, y) ||
          seen(x, y, z) ||
          kids.some((q) => abs(q.y - y) < 1 && hypot(q.x - x, q.z - z) < 0.45) ||
          !level(x, z, P.x, P.z, y)
        )
          continue;
        return { x, z, by: [P.x + sin(a) * 1.2, P.z + cos(a) * 1.2] };
      }
    return null;
  };
  const plan = (k) => {
    const g = k.go;
    if (!g || k.path) return;
    const d = hypot(g.x - k.x, g.z - k.z),
      via = g.via;
    g.via = null;
    if (via && d < 40 && abs(g.y - k.y) < 1.2) {
      k.path = [...via, [g.x, g.z]];
      return;
    }
    const other = abs(g.y - k.y) > 1.2,
      hid = !seen(k.x, k.y, k.z, 45);
    if (g.near && hid && d > 20 && appear(k, g)) return;
    if (other || (d > 48 && (hid || d > 60))) {
      if (appear(k, g)) return;
      if (g.y > 1 && seen(g.x, g.y, g.z)) {
        const o = behind(g.y);
        if (o) {
          k.x = o.x;
          k.z = o.z;
          k.y = g.y;
          k.path = [o.by, [g.x, g.z]];
          return;
        }
      }
      if (other || !seen(g.x, g.y, g.z)) return jump(k, g);
    }
    if (d < 0.6 || (!other && abs(g.y) > 1) || (d < 6 && nav.line(k.x, k.z, g.x, g.z))) {
      k.path = [[g.x, g.z]];
      return;
    }
    const p = other ? null : nav.path(k.x, k.z, g.x, g.z);
    if (p) k.path = p;
    else if (!(hid && appear(k, g))) {
      if (hid) jump(k, g);
      else k.path = [[g.x, g.z]];
    }
  };
  const turn = (k, h, dt, r = 7) => {
    const d = wrap(h - k.h);
    k.h += clamp(d * min(1, dt * r), -6 * dt, 6 * dt);
    return abs(d);
  };
  const move = (k, tx, tz, v, dt) => {
    const dx = tx - k.x,
      dz = tz - k.z,
      d = hypot(dx, dz) || 1e-4,
      a = atan2(dx, dz),
      off = d < 0.12 ? 0 : abs(wrap(a - k.h));
    if (d > 0.12) turn(k, a, dt, 9);
    k.v += (v * (off > 1.2 ? 0.25 : 1) - k.v) * min(1, dt * 6);
    const s = min(d, k.v * dt);
    k.x += (dx / d) * s;
    k.z += (dz / d) * s;
    return d - s;
  };
  function going(k, dt) {
    const g = k.go;
    if (!k.path) {
      k.v *= 1 - min(1, dt * 8);
      return;
    }
    g.t += dt;
    const last = k.path.length === 1,
      q = k.path[0],
      left = hypot(q[0] - k.x, q[1] - k.z),
      top = g.speed ?? (g.run ? 2.9 + (k.i % 5) * 0.13 : 1.08 + (k.i % 5) * 0.05),
      v = last ? min(top, 0.35 + left * 2.4) : top,
      d = move(k, q[0], q[1], v, dt);
    if (d < (last ? 0.06 : 0.35)) {
      k.path.shift();
      if (!k.path.length) {
        arrive(k);
        return;
      }
    }
    if (g.t < 90 && !(last && left < 0.8)) ctx.pushOut(k, k.y, 0.22);
    const total = left + (k.path.length - 1) * 2;
    if (total < g.best - 0.12) {
      g.best = total;
      g.since = 0;
    } else if ((g.since += dt) > 1.5) {
      g.since = 0;
      g.best = 1e9;
      if (g.tries++ > 2 && !seen(k.x, k.y, k.z)) jump(k, g);
      else if (g.tries > 5) {
        k.path = [[g.x, g.z]];
        g.t = 99;
      } else {
        k.path = null;
        jobs.push(k);
      }
    }
  }

  // ---- the squad
  const SQ = { name: 'dismiss', at: null, h: 0, slots: [], t: 0, away: 0, told: true },
    squad = () => kids.filter((k) => !k.claim),
    trail = [];
  const fits = (x, z, y) => {
    if (abs(y) < 1) return nav.free(x, z);
    const o = { x, z };
    ctx.pushOut(o, y, 0.25);
    return hypot(o.x - x, o.z - z) < 0.05 && abs(ctx.heightAt(x, z, y + 0.1) - y) < 0.3;
  };
  const spread = (n) => {
    const P = me(),
      h = SQ.h,
      [X, y, Z] = SQ.at,
      cols = n > 20 ? 8 : n > 14 ? 6 : 5,
      out = [],
      fx = sin(h),
      fz = cos(h);
    for (let r = 0; r < 14 && out.length < n; r++)
      for (let j = 0; j < cols && out.length < n; j++) {
        const a = ((j % 2 ? 1 : -1) * Math.ceil(j / 2) + (cols % 2 ? 0 : -0.5)) * 0.82,
          x = X - fx * r * 0.95 + fz * a,
          z = Z - fz * r * 0.95 - fx * a;
        if (hypot(x - P.x, z - P.z) > 0.9 && fits(x, z, y) && clear(X, y, Z, x, z) && (abs(y) < 1 || level(P.x, P.z, x, z, y)))
          out.push([x, z]);
      }
    return out;
  };
  function order(name, o = {}) {
    const P = me();
    if (!P) return;
    if (name === 'build') {
      const f = K.squad.onBuild ?? K.pioneer?.order;
      if (f) {
        SQ.name = 'build';
        f('build');
      } else order('atease');
      return;
    }
    SQ.name = name;
    SQ.t = 0;
    SQ.away = 0;
    const list = squad();
    if (name === 'fallin') {
      const h0 = o.h !== undefined ? K.H(o.h) : wrap(P.h + PI);
      if (o.at) {
        const w = K.W(...o.at);
        SQ.h = h0;
        SQ.at = [w[0], o.y ?? P.y, w[1]];
        SQ.slots = spread(list.length);
      } else {
        let best = null;
        for (const i of [0, 1, -1, 2, -2, 3, -3, 4]) {
          const a = P.h + (i * PI) / 4;
          SQ.h = wrap(a + PI);
          for (const r of [3, 4.2, 5.4, 1.6]) {
            SQ.at = [P.x + sin(a) * r, P.y, P.z + cos(a) * r];
            if (!fits(SQ.at[0], SQ.at[2], P.y) || !clear(P.x, P.y, P.z, SQ.at[0], SQ.at[2])) continue;
            const s = spread(list.length);
            if (!best || s.length > best[0].length) best = [s, SQ.h, SQ.at];
            if (s.length === list.length) break;
          }
          if (best?.[0].length === list.length) break;
        }
        if (best) [SQ.slots, SQ.h, SQ.at] = best;
        else {
          SQ.slots = [];
          SQ.at = [P.x, P.y, P.z];
        }
        if (SQ.slots.length < min(15, list.length)) {
          ctx.env?.api?.toast?.('No room for ranks here. They follow you.');
          return order('follow');
        }
      }
      SQ.told = false;
      const S = SQ.slots,
        small = [...list].sort((a, b) => a.k - b.k),
        cols = list.length > 20 ? 8 : 6;
      for (let r = 0; r < S.length; r += cols) {
        const row = small.slice(r, min(r + cols, S.length));
        for (const s of S.slice(r, r + cols)) {
          row.sort((a, b) => hypot(a.x - s[0], a.z - s[1]) - hypot(b.x - s[0], b.z - s[1]));
          const k = row.shift();
          leave(k);
          k.mode = 'slot';
          k.slot = s;
          k.lag = rnd(0.15, 0.9);
        }
      }
      for (const k of small.slice(S.length)) if (k.mode !== 'free') home(k); // the small ones in front, inside a row whoever is closest
    } else if (name === 'attention' || name === 'atease') {
      for (const k of list)
        if (k.mode === 'slot' || (hypot(k.x - P.x, k.z - P.z) < 16 && abs(k.y - P.y) < 1.5)) {
          if (k.mode !== 'slot') {
            leave(k);
            k.mode = 'slot';
            k.face = atan2(P.x - k.x, P.z - k.z);
          }
          k.next = [rnd(0.12, 0.42), name];
        }
      setTimeout(() => {
        const k = list.find((q) => q.mode === 'slot');
        if (k) snd('step', k, 1.2, 0.7);
      }, 380);
    } else if (name === 'follow') {
      trail.length = 0;
      trail.push([P.x, P.y, P.z]);
      [...list]
        .sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z))
        .forEach((k, i) => {
          leave(k);
          k.mode = 'follow';
          k.n = i;
          k.lag = rnd(0.1, 0.6) + i * 0.03;
          k.on = false;
        });
    } else if (name === 'dismiss')
      for (const k of list)
        if (k.mode !== 'free') {
          home(k, rnd(1.6, 4));
          if (hypot(k.x - P.x, k.z - P.z) < 14) act(k, 'salute', 1.3, rnd(0.05, 0.3));
        }
  }
  const leave = (k) => {
    stop(k);
    if (k.post) {
      k.post.who = null;
      k.post = null;
    }
    k.slot = null;
    k.next = null;
    k.act = null;
    k.face = undefined;
    k.bow = null;
    k.lag = 0;
    k.pose = 'stand';
  };
  const home = (k, w = 0) => {
    leave(k);
    k.mode = 'free';
    k.wait = w;
  };
  /** One gesture, then back to what he did. */
  const act = (k, pose, secs, lag = 0) => {
    k.act = { pose, t: -lag, secs };
  };
  const head = (o) => ({
    rt: 0,
    stop: 0,
    o: { lines: [] },
    p: {},
    get x() {
      return o.x;
    },
    get y() {
      return o.y - (o.kid ? 1.95 - 1.95 * o.k : 0);
    },
    get z() {
      return o.z;
    },
  });
  let last = -9;
  const say = (k, text, t = 1.8) => {
    if (!ctx.env?.react || clock - last < 0.4) return false;
    last = clock;
    ctx.env.react(head(k), null, text, t);
    k.talk = t;
    return true;
  };
  /** Under a roof the camera hangs low and close behind Leme: the files keep behind it. */
  let gap = 0;
  const room = (P, dt) => {
    const w = ctx.ceilAt?.(P.x, P.z, P.y) < P.y + 6 ? 3 : 0;
    gap += clamp(w - gap, -2 * dt, 2 * dt);
  };
  function follow(k, dt) {
    const P = me(),
      s0 = 1.5 + gap + Math.floor(k.n / 2) * 0.78,
      side = k.n % 2 ? 0.36 : -0.36,
      D = hypot(P.x - k.x, P.z - k.z);
    if (D > 26 || abs(P.y - k.y) > (k.on ? 3 : 1.2)) {
      k.on = false;
      if (trail.length > 3 && !seen(k.x, k.y, k.z, 40)) {
        const q = trail[max(0, trail.length - 9 - Math.floor(s0 / 0.45))];
        if (!seen(q[0], q[1], q[2], 40)) {
          [k.x, k.y, k.z] = q;
          k.on = true;
          stop(k);
        }
      }
    }
    if (!k.on) {
      if (D < s0 + 2.5 && abs(P.y - k.y) < 1) {
        stop(k);
        k.on = true;
      } else {
        if (!k.go) {
          if (abs(P.y - k.y) < 1.2) walk(k, P.x, P.z, P.y, undefined, true, null);
          else if (P.y > 1 && (k.again = (k.again ?? rnd(0, 0.8)) - dt) < 0) {
            k.again = rnd(0.5, 1.1);
            const o = seen(k.x, k.y, k.z, 30) && clear(P.x, P.y, P.z, k.x, k.z) ? null : behind(P.y);
            if (o) {
              k.x = o.x;
              k.z = o.z;
              k.y = P.y;
              k.h = atan2(P.x - o.x, P.z - o.z);
            }
          }
        } else if (k.path && hypot(k.go.x - P.x, k.go.z - P.z) > 6) stop(k);
        return;
      }
    }
    let s = s0,
      a = [P.x, P.y, P.z],
      i = trail.length - 1,
      t = null;
    for (; i >= 0; i--) {
      const b = trail[i],
        d = hypot(a[0] - b[0], a[2] - b[2]);
      if (d >= s) {
        const f = s / d;
        t = [a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f];
        break;
      }
      s -= d;
      a = b;
    }
    let o = { x: k.x, z: k.z };
    if (t) {
      const p0 = trail[i],
        dx = a[0] - p0[0],
        dz = a[2] - p0[2],
        l = hypot(dx, dz) || 1;
      o = { x: t[0] + (dz / l) * side, z: t[2] - (dx / l) * side };
      ctx.pushOut(o, t[1], 0.24);
    }
    const d = hypot(o.x - k.x, o.z - k.z);
    if (d > (k.v > 0.3 ? 0.12 : 0.4)) {
      move(k, o.x, o.z, clamp(d * 2.6, 0.5, 6.8), dt);
      ctx.pushOut(k, k.y, 0.2);
    } else {
      k.v *= 1 - min(1, dt * 9);
      turn(k, atan2(P.x - k.x, P.z - k.z), dt, 4);
    }
  }
  /** He sees Leme: stop, turn, heels together, bow, and on with the day. */
  function greeting(k, dt) {
    const P = me(),
      b = k.bow;
    b.t += dt;
    if (k.act) k.act.t += dt;
    if (b.t < b.lag * 0.6) return false;
    k.v *= 1 - min(1, dt * 9);
    if (b.t < b.lag) return true;
    const t = b.t - b.lag,
      off = b.on ? 0 : turn(k, atan2(P.x - k.x, P.z - k.z), dt, 8);
    if (!b.go) {
      k.act = { pose: 'attention', t: 0, secs: 9 };
      if (off < 0.22 || t > 1.1) {
        b.go = t + 0.15;
        if (b.say) say(k, `${greet()}, sir!`, 2);
      }
      return true;
    }
    if (t > b.go && !b.on) {
      b.on = 1;
      k.act = { pose: 'bow', t: 0, secs: 9 };
    }
    if (t > b.go + 1.8 && b.on === 1) {
      b.on = 2;
      k.act = { pose: 'attention', t: 0, secs: 9 };
    }
    if (b.on === 2 && b.sal && t > b.go + 2) {
      b.on = 3;
      b.go += 1.7;
      k.act = { pose: 'salute', t: 0, secs: 1.6 };
    }
    if (t > b.go + 2.3) {
      k.bow = null;
      k.act = null;
      k.bowed = clock + rnd(0, 50);
      k.wait += 1;
      return false;
    }
    return true;
  }
  /** Between the camera and Leme: after a moment he steps out of the picture if he is free to, else he goes faint. */
  const over = (x, y, z, P, tall) => {
    const c = cam().position,
      dx = P.x - c.x,
      dz = P.z - c.z,
      l = hypot(dx, dz);
    if (l < 0.6 || abs(y - P.y) > 1.5) return false;
    const t = ((x - c.x) * dx + (z - c.z) * dz) / (l * l);
    return t > 0 && t < 1 - 0.3 / l && abs((x - c.x) * dz - (z - c.z) * dx) / l < 0.46 && c.y + (P.y + 1.1 - c.y) * t < y + tall;
  };
  const view = (k, P, dt) => {
    if (ctx.game?.id === 'pioneer') {
      k.over = 0;
      k.ghost = false;
      return;
    }
    if (!cam()) return;
    const tall = ['sit', 'lash'].includes(k.act?.pose ?? k.pose) && !k.go ? 1.15 : 1.6,
      on = over(k.x, k.y, k.z, P, tall);
    k.over = on ? min(1.6, (k.over ?? 0) + dt) : max(0, min(1, k.over ?? 0) - dt * 2.5);
    k.ghost = k.over > (k.ghost ? 0.4 : 1);
    k.aside = max(0, (k.aside ?? 0) - dt);
    if (!on || k.over < 0.6 || k.aside || k.mode !== 'free' || k.go || k.bow || k.act || abs(k.y) > 1) return;
    k.aside = 3;
    const c = cam().position,
      a = atan2(P.x - c.x, P.z - c.z);
    for (const r of [0.8, 1.1, 1.5, 2])
      for (const s of k.i % 2 ? [1, -1] : [-1, 1])
        for (const w of [0, 0.5, -0.5]) {
          const b = a + (s * PI) / 2 + w,
            x = k.x + sin(b) * r,
            z = k.z + cos(b) * r;
          if (
            !nav.free(x, z) ||
            road(x, z) ||
            over(x, k.y, z, P, 1.6) ||
            hypot(x - P.x, z - P.z) < 0.8 ||
            kids.some((q) => q !== k && hypot((q.go ?? q).x - x, (q.go ?? q).z - z) < 0.6) ||
            !nav.line(k.x, k.z, x, z)
          )
            continue;
          if (k.pose !== 'attention') k.pose = 'stand';
          if (k.post) {
            k.post.who = null;
            k.post = null;
          }
          k.wait = max(k.wait, 6);
          walk(k, x, z, k.y, k.h, false, null);
          return;
        }
  };
  const narrow = (k) => {
    if (road(k.x, k.z)) return true;
    if (!k.go) return false;
    const o = { x: k.x, z: k.z };
    ctx.pushOut(o, k.y, 0.75);
    return hypot(o.x - k.x, o.z - k.z) > 0.05;
  };
  let lookT = 0,
    saidT = -9;
  function notice() {
    const P = me();
    let now = kids.filter((k) => k.bow).length;
    for (const k of kids) {
      if (now > 7) return;
      if (k.bow || k.mode === 'slot' || k.mode === 'follow' || k.nobow || clock - k.bowed < 80 || k.act || (k.claim && k.go)) continue;
      const dx = P.x - k.x,
        dz = P.z - k.z,
        d = hypot(dx, dz);
      if (
        d > 7.5 ||
        d < 0.8 ||
        abs(P.y - k.y) > 1.2 ||
        (d > 3 && !seen(k.x, k.y, k.z)) ||
        narrow(k) ||
        (d > 4.5 && abs(wrap(atan2(dx, dz) - k.h)) > 2.3) ||
        !clear(k.x, k.y, k.z, P.x, P.z)
      )
        continue;
      const talk = clock - saidT > 6 && random() < 0.55;
      if (talk) saidT = clock;
      k.bow = { t: 0, lag: rnd(0.2, 1.15), say: talk, sal: random() < 0.3 };
      now++;
    }
  }
  /** Now and then a boy picks a place near Leme, so that he meets some wherever he walks; never more than a handful. */
  const nearby = (k) => {
    const P = me();
    if (!P || k.zone === 'room' || clock - k.bowed < 80 || random() > 0.8) return null;
    if (
      kids.filter(
        (q) =>
          q !== k &&
          q.mode === 'free' &&
          hypot((q.go ?? q).x - P.x, (q.go ?? q).z - P.z) < 14 &&
          abs(q.y - P.y) < 1.2 &&
          clock - q.bowed > 80,
      ).length > 5
    )
      return null;
    const fx = sin(P.h),
      fz = cos(P.h),
      l = posts.filter((p) => {
        const dx = p.x - P.x,
          dz = p.z - P.z,
          d = hypot(dx, dz);
        return !p.who && p.zone !== 'room' && abs(p.y - P.y) < 1 && d > 4 && d < 22 && dx * fx + dz * fz > -3;
      });
    return l.length ? pick(l) : null;
  };
  /** Nobody has asked him for anything. */
  function life(k, dt) {
    if (k.go) return going(k, dt);
    k.v *= 1 - min(1, dt * 8);
    const q = k.post;
    if (q) {
      turn(k, q.h, dt, 4);
      k.pose = q.pose;
    }
    if ((k.wait -= dt) > 0) return;
    k.wait = rnd(9, 30);
    const by = nearby(k),
      l = by ? [by] : posts.filter((p) => p.zone === k.zone && !p.who);
    if (!l.length) return;
    const n = pick(l);
    leave(k);
    n.who = k;
    k.post = n;
    walk(k, n.x, n.z, n.y, n.h, false, null);
    k.go.near = !!by;
  }
  /** Everybody keeps a little room; for Leme they step aside. */
  function space(k, P, dt) {
    let ax = 0,
      az = 0;
    const dx = k.x - P.x,
      dz = k.z - P.z,
      d = hypot(dx, dz);
    if (abs(k.y - P.y) < 1.2 && d < 4.2) {
      const fx = sin(P.h),
        fz = cos(P.h),
        ahead = dx * fx + dz * fz,
        side = dx * fz - dz * fx;
      if (P.v > 0.8 && ahead > -0.2 && ahead < 0.7 + P.v * 0.4 && abs(side) < 0.72) {
        const s = (side || (k.i % 2 ? 1 : -1)) > 0 ? 1 : -1,
          w = P.v > 4 ? 4.6 : 2.4;
        ax += fz * s * w;
        az -= fx * s * w;
        k.dodge = 0.5;
      }
      if (d < 0.55) {
        const f = (0.55 - d) * 9;
        ax += (dx / (d || 1)) * f;
        az += (dz / (d || 1)) * f;
      }
    }
    for (const q of kids)
      if (q !== k && abs(q.x - k.x) < 0.5 && abs(q.z - k.z) < 0.5 && abs(q.y - k.y) < 1) {
        const ex = k.x - q.x,
          ez = k.z - q.z,
          e = hypot(ex, ez) || 0.01;
        if (e < 0.46) {
          const f = (0.46 - e) * (k.go || q.go ? 2.6 : 1.2);
          ax += (ex / e + ez * 0.6) * f;
          az += (ez / e - ex * 0.6) * f;
        }
      }
    k.dodge = max(0, (k.dodge ?? 0) - dt);
    if (!ax && !az) return;
    const o = { x: k.x + ax * dt, z: k.z + az * dt };
    ctx.pushOut(o, k.y, 0.22);
    if (abs(ctx.heightAt(o.x, o.z, k.y + 0.1) - k.y) < 0.4) {
      k.x = o.x;
      k.z = o.z;
    }
  }
  function brain(k, dt, P) {
    if (k.lag > 0) {
      k.lag -= dt;
      return;
    }
    if (k.bow && greeting(k, dt)) return;
    if (k.act && !k.bow) {
      if ((k.act.t += dt) > k.act.secs) k.act = null;
      else if (k.act.t > 0 && !k.go) {
        k.v *= 1 - min(1, dt * 9);
        if (k.face !== undefined) turn(k, k.face, dt, 7);
        return;
      }
    }
    if (k.next && (k.next[0] -= dt) <= 0) {
      k.pose = k.next[1];
      k.next = null;
    }
    if (k.claim) {
      const c = k.claim;
      if (k.go) going(k, dt);
      else {
        k.v *= 1 - min(1, dt * 8);
        if (k.face !== undefined) turn(k, k.face, dt, 6);
        if (k.there && !k.dodge && hypot(c.x - k.x, c.z - k.z) > 0.3) walk(k, c.x, c.z, c.y, c.h, false, null);
      }
      return;
    }
    if (k.mode === 'slot') {
      if (k.slot && !k.go && !k.dodge) {
        const far = hypot(k.slot[0] - k.x, k.slot[1] - k.z);
        if (far > 0.09 || abs(k.y - SQ.at[1]) > 0.8)
          walk(k, k.slot[0], k.slot[1], SQ.at[1], SQ.h, far > 2.5, (ok) => {
            if (ok && !k.set) k.pose = 'attention';
          });
        else if (k.pose === 'stand') k.pose = 'attention';
      }
      if (k.go) going(k, dt);
      else {
        k.v *= 1 - min(1, dt * 9);
        turn(k, k.slot ? SQ.h : (k.face ?? k.h), dt, 7);
      }
      return;
    }
    if (k.mode === 'follow') {
      if (k.go) going(k, dt);
      return follow(k, dt);
    }
    life(k, dt);
  }
  /** Helmet for building, beret for everything else. Out of sight he simply has it on; close by he changes it with both hands. */
  const hat = (k, dt) => {
    const w = k.mode === 'work';
    if (k.hatT > 0) {
      if ((k.hatT -= dt) <= 0) k.hat = w;
    } else if (!!k.hat !== w) {
      if (!seen(k.x, k.y, k.z, 28)) k.hat = w;
      else if (!k.act && !k.bow && !k.go && k.v < 0.15) {
        act(k, 'hat', 0.9);
        k.hatT = 0.42;
      }
    }
  };
  /** Free boys come out to where Leme is going. They start out of sight, keep to open ground, and no more than four at a time. */
  const shut = (x, z) => {
    const [u, v] = local(x, z);
    return moved && ((v > 44.8 && v < 52.4 && u > -169 && u < -53) || (u > -161 && u < -142 && v > -58 && v < 6));
  };
  let meetT = 3;
  const meet = (dt) => {
    if ((meetT -= dt) > 0) return;
    meetT = 1.3;
    const P = me();
    if (abs(P.y) > 1) return;
    const fresh = kids.filter((q) => q.mode === 'free' && q.zone !== 'room' && !q.bow && !q.act && clock - q.bowed > 80);
    if (fresh.filter((q) => hypot((q.go ?? q).x - P.x, (q.go ?? q).z - P.z) < 20).length > 3) return;
    const l = fresh.filter((q) => hypot(q.x - P.x, q.z - P.z) > 24 && !seen(q.x, q.y, q.z, 60));
    if (!l.length) return;
    const k = pick(l);
    for (let i = 0; i < 14; i++) {
      const a = P.h + rnd(-0.55, 0.55) * (P.v > 1 ? 1 : 3),
        r = P.v > 1 ? clamp(P.v * rnd(3, 7), 9, 26) : rnd(6, 13),
        x = P.x + sin(a) * r,
        z = P.z + cos(a) * r,
        o = { x, z };
      if (
        !nav.ok(x, z) ||
        road(x, z, 0.6) ||
        shut(x, z) ||
        abs(ctx.heightAt(x, z, 0.3)) > 0.3 ||
        kids.some((q) => hypot((q.go ?? q).x - x, (q.go ?? q).z - z) < 1.3)
      )
        continue;
      ctx.pushOut(o, 0, 0.9);
      if (hypot(o.x - x, o.z - z) > 0.02) continue;
      leave(k);
      k.wait = rnd(5, 9);
      walk(k, x, z, 0, undefined, true, null);
      k.go.near = 2;
      return;
    }
  };
  /** Short calls from the boys at work, when Leme is near enough to hear. */
  let callT = 9;
  const CALLS = {
    lash: ['报时! Call the time!', '定! Hold it!'],
    haul: ['定! Hold it!', '顶! Brace it!'],
    stand: ['报时! Call the time!'],
  };
  const calls = (dt) => {
    if ((callT -= dt) > 0) return;
    callT = rnd(3, 5);
    const P = me(),
      l = kids.filter(
        (k) => k.mode === 'work' && !k.go && !k.act && CALLS[k.pose] && hypot(k.x - P.x, k.z - P.z) < 13 && abs(k.y - P.y) < 1.5,
      );
    if (!l.length || ctx.env?.busy || ctx.game) return;
    const k = pick(l);
    if (say(k, pick(CALLS[k.pose]), 1.5)) callT = rnd(16, 32);
  };
  let menuB = null,
    talkTo = null;
  ctx.update((dt, t, P) => {
    const here = P.x > 900;
    if (!menuB) orderB();
    if (menuB) menuB.hidden = !here || ctx.env?.mode !== 'walk' || !!ctx.game;
    bodies.show(here);
    if (!here) {
      trail.length = 0;
      if (SQ.name !== 'dismiss' && SQ.name !== 'build') {
        for (const k of squad()) home(k);
        SQ.name = 'dismiss';
        SQ.at = null;
      }
      return;
    }
    if (!(dt > 0)) return;
    clock += dt;
    for (let n = 0; jobs.length && n < 2; n++) plan(jobs.shift());
    if ((lookT -= dt) < 0) {
      lookT = 0.2;
      notice();
    }
    if (SQ.name === 'follow') {
      room(P, dt);
      const q = trail.at(-1),
        d = q ? hypot(q[0] - P.x, q[2] - P.z) : 9;
      if (d > 0.45) {
        if (q && d > 6) trail.length = 0;
        if (!P.air && !nav.top(P.x, P.z, P.y)) trail.push([P.x, P.y, P.z]);
        if (trail.length > 90) trail.shift();
      }
    }
    if (SQ.name !== 'follow') meet(dt);
    calls(dt);
    for (const k of kids) {
      const x = k.x,
        z = k.z;
      hat(k, dt);
      brain(k, dt, P);
      space(k, P, dt);
      view(k, P, dt);
      if (k.pose !== 'sit' || k.go) {
        let y = ctx.heightAt(k.x, k.z, k.y + 0.12);
        if (y > k.y + 0.25 && nav.top(k.x, k.z, y)) {
          if (!nav.top(x, z, ctx.heightAt(x, z, k.y + 0.12))) {
            k.x = x;
            k.z = z;
          }
          y = k.y;
        }
        if (k.y > 1 && y < k.y - 0.6) {
          const f = (a, b) => ctx.heightAt(a, b, k.y + 0.12);
          if (f(k.x, z) > k.y - 0.6) k.z = z;
          else if (f(x, k.z) > k.y - 0.6) k.x = x;
          else {
            k.x = x;
            k.z = z;
          }
          y = f(k.x, k.z);
        } else if (k.mode === 'slot' && SQ.at?.[1] > 1 && abs(k.y - SQ.at[1]) < 0.3 && abs(y - SQ.at[1]) > 0.3) {
          k.x = x;
          k.z = z;
          y = ctx.heightAt(x, z, k.y + 0.12);
        }
        k.y += (y - k.y) * min(1, dt * 14);
        if (abs(y - k.y) < 0.004) k.y = y;
      }
      k.real = min(8, hypot(k.x - x, k.z - z) / dt);
      k.talk = max(0, (k.talk ?? 0) - dt);
    }
    if (SQ.name === 'fallin' && !SQ.told) {
      SQ.t += dt;
      const S = kids.filter((k) => k.mode === 'slot'),
        set = S.filter((k) => !k.go && k.pose === 'attention' && !k.hat && !k.act);
      if (S.length && (set.length === S.length || (SQ.t > 14 && set.length > S.length * 0.7))) {
        SQ.told = true;
        for (const k of set) act(k, 'salute', 2.3, rnd(0.35, 0.75));
        const k = set.reduce((a, b) => (hypot(a.x - P.x, a.z - P.z) < hypot(b.x - P.x, b.z - P.z) ? a : b));
        setTimeout(() => say(k, `${S.length} present. ${greet()}, sir!`, 2.4), 500);
      }
    }
    if (['fallin', 'attention', 'atease'].includes(SQ.name) && SQ.at) {
      SQ.away = hypot(P.x - SQ.at[0], P.z - SQ.at[2]) > 45 ? SQ.away + dt : 0;
      if (SQ.away > 20) order('dismiss');
    }
    talkTo = null;
    let bd = 1.7;
    for (const k of kids)
      if (abs(k.y - P.y) < 1 && !k.go && !k.bow) {
        const d = hypot(k.x - P.x, k.z - P.z),
          f = ((k.x - P.x) * sin(P.h) + (k.z - P.z) * cos(P.h)) / (d || 1);
        if (d < bd && f > 0.6) {
          bd = d;
          talkTo = k;
        }
      }
    if (chat.act) {
      chat.at = talkTo ? [talkTo.x, talkTo.y, talkTo.z] : [0, -99, 0];
      if (talkTo) chat.text = `Talk to ${talkTo.name}`;
    }
    bodies.frame(kids, dt, t, P, cam());
  });
  ctx.spot({
    id: 'dhs-scout',
    at: [0, -99, 0],
    r: 1.7,
    text: 'Talk to the scout',
    act: async (api) => {
      const k = talkTo;
      if (!k) return;
      k.bow = null;
      const f0 = k.face;
      k.face = k.h = atan2(api.P.x - k.x, api.P.z - k.z);
      k.wait = max(k.wait, 5);
      act(k, 'attention', 1.5);
      k.said = ((k.said ?? k.i) + 3) % TALK.length;
      const r = await api.ask(k.name, TALK[k.said], [
        ['Good. Carry on', 1],
        ['Show me your knot', 2],
        ['Scarf straight, please', 3],
      ]);
      if (r === 1) act(k, 'salute', 1.4);
      if (r === 2) {
        act(k, 'knot', 3.4);
        say(k, 'Right over left, sir. Left over right.', 2.6);
      }
      if (r === 3) {
        act(k, 'attention', 1.2);
        say(k, 'Yes, sir! Fixed, sir!', 1.8);
      }
      setTimeout(() => {
        k.face = f0;
      }, 3500);
    },
  });
  const chat = ctx.spots.at(-1);

  // ---- giving orders: key O, or the round button
  const ROWS = [
    ['fallin', 'Fall in', 'Rows in front of you', 'people'],
    ['attention', 'Attention', 'Heels together, nobody breathes', 'mark'],
    ['atease', 'At ease', 'Hands behind the back', 'chat'],
    ['follow', 'Follow me', 'Two files behind you', 'here'],
    ['build', 'Build', 'To the spars and ropes', 'work'],
    ['dismiss', 'Dismiss', 'Back to what they were doing', 'leave'],
  ];
  const whistle = (n) => {
    const s = ctx.env?.sound?.();
    if (!s?.ac || ctx.env.S?.mute) return;
    const t = s.ac.currentTime;
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) s.tone(2350 + (j % 2) * 160, t + i * 0.34 + j * 0.045, 0.06, 0.05, 'triangle');
  };
  let open = false;
  async function menu() {
    const E = ctx.env;
    if (open || !E || E.mode !== 'walk' || E.busy || ctx.game || E.P.x < 900 || E.P.air) return;
    open = true;
    let name = null;
    try {
      name = await E.api.play(() => {
        const s = E.ui.sheet({
          title: 'Orders',
          sub: `${squad().length} scouts are listening`,
          place: 'dock',
          body: E.ui.list(
            ROWS.filter(([n]) => n !== 'build' || K.squad.onBuild || K.pioneer?.order).map(([n, t, sub, lead]) =>
              E.ui.row(t, { sub, lead, pressed: n === SQ.name, on: () => s.close(n) }),
            ),
            { cols: 2 },
          ),
        });
        return s.done;
      });
    } finally {
      open = false;
    }
    if (name) command(name);
  }
  function command(name) {
    whistle(name === 'fallin' ? 2 : 1);
    last = clock;
    ctx.env?.react?.(head(me()), null, LINES[name], 1.6);
    order(name);
  }
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyO' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) menu();
  });
  const orderB = () => {
    const ui = ctx.env?.ui,
      side = document.getElementById('side');
    if (ui && side) {
      menuB = ui.iconButton('people', 'Scout orders', { round: true, id: 'orderB', key: 'O', on: () => menu() });
      menuB.hidden = true;
      side.prepend(menuB);
    }
  };
  orderB();

  K.squad = {
    kids,
    size: N,
    onBuild: null,
    order,
    get state() {
      return SQ.name;
    },
    command,
    menu,
    greet,
    act,
    /** One boy to a place, then he takes the pose there and stays until free(). true = he is there, false = something else came up. y: floor height, h: local heading, run; bow: false keeps him at it when Leme comes by; to: [u, y, v] = where the rope of 'haul' leads; low: lash on one knee; speed: metres a second, one for all who carry together; via: [[x, z]] world points to pass on the way; prop: false = no rope, spar or mallet in his hands. */
    send(k, o) {
      k.claim = null;
      leave(k);
      const [x, z] = K.W(o.u, o.v),
        y = o.y ?? 0,
        h = o.h === undefined ? undefined : K.H(o.h);
      k.mode = 'work';
      k.nobow = o.bow === false;
      k.carry = o.pose === 'carry' || !!o.carry;
      k.opt = o;
      k.there = false;
      const c = (k.claim = { x, z, y, h });
      return new Promise((r) => {
        walk(k, x, z, y, h, !!o.run, (ok) => {
          ok = ok && k.claim === c;
          if (ok) {
            k.pose = o.pose ?? 'stand';
            k.there = true;
          }
          r(ok);
        });
        k.go.speed = o.speed;
        k.go.via = o.via;
      });
    },
    free(k) {
      for (const q of k ? [k] : kids) {
        if (!q.claim) continue;
        q.claim = null;
        q.nobow = q.carry = false;
        q.opt = null;
        home(q, rnd(0.2, 1.5));
      }
    },
    busy: (k) => !!k.claim,
    say,
  };
  ctx.squad = K.squad;
  K.squad.bodies = bodies;
}
