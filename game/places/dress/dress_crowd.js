// The crowd: a few hundred students and staff who walk the campus, stand and talk, sit, hurry before nine and to lunch, and thin out at night.
// All of them are one draw call (dress_crowd_body.js) on ways that go round every solid thing (dress_crowd_ways.js). Whoever comes within a few metres
// becomes a real person of main.js (talk, wave, push) with the same clothes at the same moment of the same step, and a drawing again when he has gone.
import * as T from '../../engine/three.module.min.js';
import { LOW } from '../../engine/kit.js';
import { makeBodies, lay as bend, CLIP } from './dress_crowd_body.js';
import { lay as layWays, place } from './dress_crowd_ways.js';
import { pick, NAMES } from './dress_crowd_lines.js';
export const part = { kind: 'dress', order: 100 };

const WALK = 0,
  STAND = 1,
  SIT = 2,
  GRASS = 3,
  TAU = Math.PI * 2,
  wrap = (a) => a - Math.round(a / TAU) * TAU,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  hyp = Math.hypot,
  rnd = Math.random,
  any = (a) => a[Math.floor(rnd() * a.length)];
/** How full the campus is at each hour (0 to 1). */
const DAY = [
  [0, 0.1],
  [2, 0.05],
  [5.5, 0.05],
  [7, 0.4],
  [8.1, 1],
  [9.1, 1],
  [9.8, 0.62],
  [11.4, 0.7],
  [12, 1],
  [13.5, 0.95],
  [14.3, 0.66],
  [16.8, 0.7],
  [18, 0.88],
  [19.5, 0.72],
  [21.5, 0.42],
  [23, 0.22],
  [24, 0.1],
];
const full = (h) => {
  for (let i = 1; i < DAY.length; i++)
    if (h <= DAY[i][0]) {
      const [a, u] = DAY[i - 1],
        [b, v] = DAY[i];
      return u + ((v - u) * (h - a)) / (b - a);
    }
  return 0.1;
};
const zone = (id) =>
  /^covered/.test(id)
    ? 'covered'
    : /^spine/.test(id)
      ? 'spine'
      : /^(lawn|southW|roadE)/.test(id)
        ? 'lawn'
        : /^(behind|between|pond|side55|north)/.test(id)
          ? 'hostel'
          : /^(track|lane)/.test(id)
            ? 'track'
            : /^garden/.test(id)
              ? 'garden'
              : /^u\d/.test(id)
                ? 'upstairs'
                : /^mrt/.test(id)
                  ? 'mrt'
                  : '';
/** Who they are: mostly students, a few with their things, a few who work here. */
const style = (i) => {
  const n = 1000 + i * 37;
  return i % 13 === 5
    ? [{ like: 'staff' + (1 + (i % 7)), sex: i % 2 ? 'f' : 'm' }, { staff: 1 }]
    : i % 13 === 9
      ? [{ like: n, tube: true, bag: 'pack' }, { with: 'tube' }]
      : i % 13 === 11
        ? [{ like: n, prop: 'laptop' }, { carry: 1 }]
        : i % 17 === 7
          ? [{ like: n, prop: 'cup' }, { carry: 1 }]
          : i === 20
            ? ['prof4', { staff: 1 }]
            : i === 33
              ? [
                  { like: n, prop: 'board' },
                  { with: 'board', carry: 1 },
                ]
              : [n, {}];
};

export default async function (D) {
  if (new URLSearchParams(globalThis.location?.search ?? '').get('crowd') === '0') return; // for measuring: the campus without them
  const { ctx, PLAN } = D,
    N = LOW ? 80 : 300,
    NL = LOW ? 14 : 44,
    NP = LOW ? 3 : 8,
    R_IN = 6.5,
    R_OUT = 11,
    SEE = LOW ? 45 : 60,
    AROUND = LOW ? 100 : 185,
    /* most of them are where the player is: that far round him */ E = [],
    pool = [],
    q = { x: 0, y: 0, z: 0, dx: 0, dz: 1, L: 0, R: 0 },
    C = (ctx.crowd = { E, pool, on: 0, live: 0, ready: false, ms: 0 });
  let bodies = null,
    ways = [],
    okAt = null,
    onRoad = null,
    seats = [],
    spots = [],
    frame = 0,
    lastH = -99,
    lx = 0,
    lz = 0,
    checkT = 0,
    cx = 0,
    cz = 0,
    fx = 0,
    fz = 1,
    wet = false,
    FA = 0,
    FB = 0,
    FM = 0;
  // ---- the real people one meets: a few who wait under the ground until somebody of the crowd comes close
  const steer = (s, f, dt, P) => {
    const e = s.e;
    if (!e || !s.had) return 0;
    if (f.stop > 0 || f.rt > 0) {
      (e.lead ?? e).hold = 0.3;
      /* his friends wait for him */ if (e.kind === WALK && !(f.rt > 0))
        f.h += wrap(Math.atan2(P.x - f.x, P.z - f.z) - f.h) * Math.min(1, dt * 5);
      return 0;
    }
    f.x = e.x;
    f.y = e.y;
    f.z = e.z;
    f.h = e.h;
    return e.kind === WALK ? e.va : 0;
  };
  for (let k = 0; k < NP; k++) {
    const s = { k, e: null, o: null, had: false, blend: 0, wait: 0 };
    ctx.person({
      at: [0, -900, 0],
      h: 0,
      look: 1000,
      pose: 'walk',
      name: 'Student',
      lines: [],
      hours: [0, 0],
      crowd: true,
      follows: () => false,
      steer: (f, dt, P) => steer(s, f, dt, P),
    });
    s.o = ctx.people.at(-1);
    pool.push(s);
  }
  const frames = (e) => {
    const c = e.c;
    if (c.loop) {
      const u = e.ph * c.n,
        a = Math.floor(u) % c.n;
      FA = c.at + a;
      FB = c.at + ((a + 1) % c.n);
      FM = u - Math.floor(u);
    } else {
      let u = (e.ct / c.secs) % 2;
      if (u > 1) u = 2 - u;
      u *= c.n - 1;
      const a = Math.min(c.n - 2, Math.floor(u));
      FA = c.at + a;
      FB = c.at + a + 1;
      FM = u - a;
    }
    if (e.xf > 0) {
      FB = FM > 0.5 ? FB : FA;
      FA = e.xa;
      FM = 1 - e.xf / 0.35;
    }
  };
  const clip = (e, k) => {
    const c = CLIP[k];
    if (e.c === c) return;
    e.ck = k;
    if (e.c) {
      e.xf = 0;
      frames(e);
      e.xa = FM > 0.5 ? FB : FA;
      e.xf = 0.35;
    }
    e.c = c;
    if (!c.loop) e.ct = rnd() * c.secs * 2;
    else if (c.secs) e.ph = 0;
  };
  const unseen = (x, z) => {
    const dx = x - cx,
      dz = z - cz,
      d = hyp(dx, dz);
    return d > SEE || (d > 14 && dx * fx + dz * fz < -0.25 * d);
  };
  const say = (e, h) => {
    const L = bodies.looks[e.look],
      g = e.g;
    return pick(
      {
        h: h < 5 ? h + 24 : h,
        wet,
        at: g.zone,
        do: g.run
          ? 'run'
          : e.kind === GRASS
            ? 'grass'
            : e.kind === SIT
              ? 'sit'
              : e.c === CLIP.phone || e.c === CLIP.text
                ? 'phone'
                : g.m.length > 2
                  ? 'group'
                  : undefined,
        with: L.tags.with,
        staff: L.tags.staff,
      },
      5,
    );
  };
  const take = (s, e, h) => {
    const o = s.o,
      f = o.body,
      L = bodies.looks[e.look],
      m = e.memo ?? {};
    s.e = e;
    e.slot = s;
    s.had = false;
    s.wait = 0;
    o.look = L.style;
    o.name = e.name;
    if (!e.lines || Math.abs(e.linesH - h) > 1.5) {
      e.lines = say(e, h);
      e.linesH = h;
    }
    o.lines = e.lines.length ? e.lines : ['Can.'];
    o.pose =
      e.kind === WALK
        ? 'walk'
        : e.kind === SIT
          ? 'sit'
          : e.kind === GRASS
            ? 'stand'
            : e.c === CLIP.phone
              ? 'phone'
              : e.g.m.length > 1
                ? 'talk'
                : 'stand';
    o.seat = e.seatH;
    o.h = e.h;
    o.at[0] = e.x;
    o.at[1] = e.y;
    o.at[2] = e.z;
    o.met = m.met ?? 0;
    o.hours = [0, 31];
    Object.assign(f, {
      x: e.x,
      y: e.y,
      z: e.z,
      h: e.h,
      n: m.n,
      angry: m.angry ?? 0,
      waved: m.waved ?? 0,
      five: m.five ?? 0,
      pic: m.pic ?? 0,
      stop: 0,
      rt: 0,
      home: null,
      push: null,
      back: 0,
      lost: 0,
    });
  };
  const free = (s, back = true) => {
    const e = s.e,
      o = s.o,
      f = o.body;
    if (e) {
      e.memo = { n: f.n, angry: f.angry, waved: f.waved, five: f.five, pic: f.pic, met: o.met };
      e.slot = null;
      e.live = false;
      if (back && e.on) bodies.shown[e.i] = 1;
    }
    s.e = null;
    s.had = false;
    o.hours = [0, 0];
    f.y = -900;
    f.home = f.push = null;
    f.rt = 0;
    f.stop = 0;
    if (f.p) f.p.g.position.y = -900;
  };
  /** Before the crowd moves: the real ones take the place and the pose of their drawing, and fade into their own. */
  const real = (s, dt, P) => {
    const f = s.o.body,
      e = s.e;
    if (!f || !e) return;
    if (!f.p) {
      if (s.had || (s.wait += dt) > 4 || e.pd > R_OUT || !e.on) return free(s);
      f.x = e.x;
      f.y = e.y;
      f.z = e.z;
      f.h = e.h;
      return;
    }
    if (!s.had) {
      s.had = true;
      s.blend = 1;
      e.live = true;
      bodies.shown[e.i] = 0;
      f.p.sit = e.kind === SIT;
      if (e.kind === WALK) f.p.setPhase?.(e.ph, e.va);
      f.p.g.position.set(e.x, e.y + 0.03 + (e.kind === SIT ? e.seatH - 0.78 : 0), e.z);
      f.p.g.rotation.y = e.h;
    }
    const busy = !!f.p.limp || !!f.home || f.rt > 0 || f.stop > 0 || f.p.getup > 0;
    if (busy) {
      e.hold = (e.lead ?? e).hold = 0.3;
      if (e.kind === WALK) {
        e.ox = f.x - e.px;
        e.oz = f.z - e.pz;
        e.x = f.x;
        e.z = f.z;
        e.h = f.h;
      }
      s.blend = Math.min(s.blend, 0.01);
      return;
    }
    if (s.blend > 0 || e.kind === GRASS) {
      const w = e.kind === GRASS ? 1 : s.blend * s.blend * (3 - 2 * s.blend);
      frames(e);
      bend(bodies.looks[e.look], f.p.bones, FA, FB, FM, w, w);
      s.blend -= dt / 0.45;
    }
    if (e.kind === WALK && e.c === CLIP.brolly) {
      frames(e);
      bend(bodies.looks[e.look], f.p.bones, FA, FB, FM, 1, 0, 3, 6);
    } // the arm stays up under the umbrella
    if (e.pd > R_OUT || (e.pd > 8 && unseen(e.x, e.z))) free(s);
  };

  // ---- two more draw calls: a dark patch under everybody who is too far away for a real shadow, and umbrellas when it rains
  const NB = LOW ? 60 : 150,
    NU = LOW ? 24 : 70,
    m4 = new T.Matrix4(),
    col = new T.Color();
  const blobs = (() => {
    const g = new T.CircleGeometry(0.4, 10);
    g.rotateX(-Math.PI / 2);
    const a = new Float32Array(g.attributes.position.count);
    a[0] = 1;
    g.setAttribute('a', new T.BufferAttribute(a, 1));
    const m = new T.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float a;varying float vA;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=a;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vA;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=vA*vA;');
    };
    const o = new T.InstancedMesh(g, m, NB);
    o.count = 0;
    o.frustumCulled = false;
    o.renderOrder = 1;
    o.name = 'crowd feet';
    o.userData.live = true;
    o.raycast = () => {};
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return o;
  })();
  const brollies = (() => {
    const parts = [
        [
          new T.LatheGeometry(
            [
              [0.001, 0.19],
              [0.2, 0.165],
              [0.4, 0.1],
              [0.57, 0],
            ].map((p) => new T.Vector2(p[0], p[1])),
            8,
          ),
          0.72,
          1,
        ],
        [new T.CylinderGeometry(0.007, 0.007, 0.95, 5), 0.4, 0.22],
        [new T.CylinderGeometry(0.016, 0.014, 0.12, 6), -0.05, 0.1],
        [new T.ConeGeometry(0.012, 0.07, 5), 0.94, 0.22],
      ],
      P = [],
      Nn = [],
      Cc = [];
    for (const [g0, y, c] of parts) {
      const g = g0.toNonIndexed();
      g.translate(0, y, 0);
      P.push(...g.attributes.position.array);
      Nn.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) Cc.push(c, c, c);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    const o = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.6 }), NU);
    o.count = 0;
    o.visible = false;
    o.frustumCulled = false;
    o.name = 'crowd umbrellas';
    o.userData.live = true;
    o.raycast = () => {};
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const tint = ['#23272e', '#23272e', '#1f3a5f', '#7a2230', '#2f6b4f', '#d9d2c0', '#d79a1e', '#5b4a8a', '#c0563b'];
    for (let i = 0; i < NU; i++) o.setColorAt(i, col.set(tint[i % tint.length]));
    return o;
  })();
  const dry = (e) => e.kind !== WALK || e.W.roof || e.W.inside || e.y > 1;
  // ---- who is where: groups of one to five, on a way, round a spot, on a bench or on the grass
  const drop = (g) => {
    for (const e of g.m) {
      e.on = false;
      e.g = null;
      e.lead = null;
      bodies.shown[e.i] = 0;
    }
    if (g.W) {
      const l = g.W.list;
      for (const e of g.m) {
        const k = l.indexOf(e);
        if (k >= 0) l.splice(k, 1);
      }
      const b = g.W.block.indexOf(g);
      if (b >= 0) g.W.block.splice(b, 1);
    }
    for (const s of g.seats ?? []) s.e = null;
    const k = spots.indexOf(g);
    if (k >= 0) spots.splice(k, 1);
  };
  const pickWay = (f) => {
    let t = 0;
    for (const w of ways) t += w.pk = w.pw * f(w);
    t *= rnd();
    for (const w of ways) if (w.pk > 0 && (t -= w.pk) <= 0) return w;
    return null;
  };
  const clear = (x, z, r, P) => {
    if (hyp(x - P.x, z - P.z) < 9) return false;
    for (const g of spots) if (hyp(g.x - x, g.z - z) < r + g.r + 0.6) return false;
    for (const o of ctx.people) if (!o.crowd && Math.abs(o.at[0] - x) < r + 0.9 && Math.abs(o.at[2] - z) < r + 0.9) return false;
    return true;
  };
  const start = (g, kind, W) => {
    g.kind = kind;
    g.W = W;
    g.zone = W ? zone(W.id) : '';
    g.life = 50 + rnd() * 110;
    g.m.forEach((e, j) => {
      Object.assign(e, {
        on: true,
        g,
        kind,
        lead: j && kind === WALK ? g.m[0] : null,
        hold: 0,
        ox: 0,
        oz: 0,
        xf: 0,
        loose: false,
        dodge: 0,
        stuck: 0,
        c: null,
        cap: 9,
        scan: rnd() * 0.3,
        acc: 0,
        pd: 99,
        va: 0,
        vn: 0,
        lines: null,
        seatH: 0.45,
        swap: 3 + rnd() * 7,
      });
      bodies.shown[e.i] = e.slot ? 0 : 1;
    });
    return true;
  };
  /** How he walks: as he likes, under an umbrella, or fast because he has none. */
  const gait = (e) => {
    const out = wet && !dry(e),
      k = e.g.run || !out ? e.wk0 : e.um ? 'brolly' : 'hurry';
    if (e.wk === k && e.c) return;
    const walks = !e.c || e.c === e.wc;
    e.wk = k;
    e.wc = CLIP[k];
    e.v0 = k === 'hurry' ? Math.max(e.v1, 1.75) : k === 'brolly' ? Math.min(e.v1, 1.45) : e.v1;
    if (walks) clip(e, k);
  };
  /** Somewhere for these people at this hour. strict: only where nobody looks. */
  function settle(m, kind, h, strict, P) {
    const g = { m, r: 0.5, x: 0, z: 0 },
      n = m.length,
      rush = h > 7.6 && h < 9.2,
      noon = h > 11.6 && h < 12.7,
      night = h >= 21.5 || h < 6,
      eve = h >= 17 && h < 20.6;
    const wayW = (w) =>
      (wet && !(w.roof || w.inside) ? 0.25 : 1) *
      (w.far ?? 1) *
      (w.z === 'hostel'
        ? night || h < 8.4
          ? 2.2
          : eve
            ? 1.5
            : 0.8
        : w.z === 'track'
          ? eve
            ? 2.4
            : night
              ? 0.15
              : 0.5
          : w.z === 'lawn'
            ? night
              ? 0.3
              : 1
            : w.z === 'mrt'
              ? rush || (h > 17 && h < 19)
                ? 2.2
                : 0.8
              : w.z === 'upstairs' || w.z === 'garden'
                ? night
                  ? 0.4
                  : 1
                : rush || noon
                  ? 1.5
                  : 1);
    const there = (x, z) => {
      const d = hyp(x - P.x, z - P.z);
      return d < 9 || d > AROUND + 15 || (strict && !unseen(x, z));
    };
    for (const w of ways) {
      let d = 1e9;
      for (let i = 0; i < w.p.length; i += 6) d = Math.min(d, hyp(w.p[i][0] - P.x, w.p[i][1] - P.z));
      w.far = d > AROUND || (LOW && Math.abs(w.y - P.y) > 12) ? 0.03 : 1;
    }
    for (let tries = 0; tries < 9; tries++) {
      if (kind === 'walk' || kind === 'run') {
        const run = kind === 'run',
          W = pickWay((w) => (run ? (w.run || w.id === 'track' ? (w.far ?? 1) : 0) : w.run ? 0 : wayW(w)));
        if (!W) continue;
        const s = rnd() * W.len;
        place(W, s, 0, q);
        if (there(q.x, q.z)) continue;
        const aim = rush || noon ? [-60, 0] : night || h < 6 ? [100, -110] : null;
        let dir = rnd() < 0.5 ? 1 : -1;
        if (aim && !W.loop && rnd() < 0.72) {
          const a = W.p[0],
            b = W.p.at(-1);
          dir = hyp(a[0] - aim[0], a[1] - aim[1]) < hyp(b[0] - aim[0], b[1] - aim[1]) ? -1 : 1;
        }
        const fast = !run && n < 3 && rnd() < (wet && !W.roof ? 0.7 : rush ? 0.65 : noon ? 0.4 : 0.08),
          texts = !run && !fast && n === 1 && rnd() < 0.14,
          v0 = run ? 2.9 + rnd() * 0.6 : fast ? 1.7 + rnd() * 0.3 : texts ? 0.9 + rnd() * 0.15 : (n > 1 ? 1.02 : 1.1) + rnd() * 0.32,
          lane = -dir * (n > 2 ? 0.2 : 0.25 + rnd() * Math.min(1.1, W.w * 0.25));
        g.run = run;
        start(g, WALK, W);
        m.forEach((e, j) => {
          Object.assign(e, {
            W,
            s,
            dir,
            v0,
            lane,
            side: lane,
            sideT: lane,
            ds: j ? (n === 2 ? 0.12 : j === 3 ? 0.75 : 0.25 + 0.3 * (j % 2)) + rnd() * 0.15 : 0,
            dside: j ? (j === 3 ? 0.1 : j % 2 ? 0.62 : -0.6) : 0,
            ph: rnd(),
            h: Math.atan2(q.dx * dir, q.dz * dir),
          });
          e.wk0 = run ? 'run' : fast ? 'hurry' : texts ? 'text' : 'walk';
          e.v1 = v0;
          gait(e);
          e.vn = e.va = e.v0;
          W.list.push(e);
          move(e, 0, P);
        });
        return true;
      }
      if (kind === 'sit') {
        const S = seats.filter((s) => !s.e && (!wet || s.roof));
        if (!S.length) return false;
        const s = any(S),
          s2 = n > 1 ? S.find((t) => t !== s && hyp(t.x - s.x, t.z - s.z) < 1.1 && Math.abs(wrap(t.h - s.h)) < 0.5) : null;
        if (n > 1 && !s2) {
          if (tries < 5) continue;
          m.length = 1;
        }
        if (!clear(s.x, s.z, 0.3, P) || there(s.x, s.z)) continue;
        g.seats = [s, s2].filter(Boolean);
        g.x = s.x;
        g.z = s.z;
        g.dry = !s.roof;
        start(g, SIT, null);
        g.zone = s.zone;
        spots.push(g);
        g.m.forEach((e, j) => {
          const t = g.seats[j];
          t.e = e;
          Object.assign(e, { x: t.x, y: t.y, z: t.z, h: t.h, seatH: t.height, px: t.x, pz: t.z, hx: t.x, hz: t.z });
          clip(e, g.m.length > 1 ? (j ? 'sit' : 'sittalk') : rnd() < 0.5 ? 'sitphone' : 'sit');
        });
        return true;
      }
      // round a spot beside a way, or out on the grass
      const lawn = kind === 'grass',
        W = pickWay((w) => (w.run ? 0 : lawn ? (w.z === 'lawn' || w.z === 'hostel' ? (w.far ?? 1) : 0) : w.w >= 2 ? wayW(w) : 0));
      if (!W) continue;
      const s = 2 + rnd() * (W.len - 4);
      place(W, s, 0, q);
      const off = (rnd() < 0.5 ? -1 : 1) * (lawn ? 3.5 + rnd() * 7 : n === 1 ? 0.9 + rnd() * 1.6 : 1.5 + rnd() * 2.4),
        x = q.x - q.dz * off,
        z = q.z + q.dx * off,
        y = q.y,
        r = lawn ? 0.5 + 0.22 * n : n === 1 ? 0 : 0.36 + 0.13 * n,
        turn = rnd() * TAU;
      if (!clear(x, z, r + 0.3, P) || there(x, z) || (lawn ? !D.free(x, z, r + 0.5) || PLAN.inside(PLAN.POND, x, z) : onRoad(x, z)))
        continue;
      const at = m.map((_, j) => {
        const a = turn + (j / n) * TAU + (rnd() - 0.5) * 0.5,
          k = r * (0.85 + rnd() * 0.3);
        return [
          x + Math.sin(a) * k,
          z + Math.cos(a) * k,
          n === 1 ? (lawn ? turn : Math.atan2(-q.dz * -off, q.dx * -off) + (rnd() - 0.5)) : a + Math.PI + (rnd() - 0.5) * 0.3,
        ];
      });
      if (at.some((p) => !okAt(p[0], p[1], y, W.inside, 0.34))) continue;
      g.x = x;
      g.z = z;
      g.r = r + 0.35;
      g.side = off;
      g.s = s;
      g.dry = !(W.roof || W.inside);
      start(g, lawn ? GRASS : STAND, W);
      spots.push(g);
      if (!lawn && Math.abs(off) < 2.6 + r) W.block.push(g);
      m.forEach((e, j) => {
        Object.assign(e, { x: at[j][0], y, z: at[j][1], h: at[j][2], px: at[j][0], pz: at[j][1], hx: at[j][0], hz: at[j][1] });
        clip(
          e,
          lawn
            ? n > 1 && !j
              ? 'grasstalk'
              : 'grass'
            : n === 1
              ? kind === 'phone' || rnd() < 0.6
                ? 'phone'
                : 'stand'
              : j % 2
                ? 'stand'
                : 'talk',
        );
      });
      return true;
    }
    return false;
  }
  /** Who should be here at this hour, and who has stayed long enough. */
  function census(h, jump, P) {
    const want = full(h) * (wet ? 0.55 : 1),
      rush = h > 7.6 && h < 9.2,
      noon = h > 11.6 && h < 13.6,
      night = h >= 21.5 || h < 6,
      eve = h >= 17 && h < 20.6,
      wait = [],
      groups = new Set();
    for (const e of E)
      if (e.on) {
        groups.add(e.g);
        if (e.kind === WALK) gait(e);
      } else if (e.thr < want) wait.push(e);
    for (const g of groups) {
      const a = g.m[0];
      g.life -= 0.6;
      if (g.m.some((e) => e.slot)) continue;
      const d = hyp(a.x - cx, a.z - cz);
      if (
        jump === 2
          ? hyp(a.x - P.x, a.z - P.z) > AROUND
          : jump
            ? d > 12
            : (a.thr > want + 0.03 || g.life < 0 || (wet && g.dry) || d > AROUND + 50) && (unseen(a.x, a.z) || (wet && g.dry && d > 28))
      ) {
        drop(g);
        for (const e of g.m) if (e.thr < want) wait.push(e);
      }
    }
    const W = {
        walk: rush ? 80 : 52,
        stand: rush ? 3 : night ? 9 : 15,
        phone: rush ? 2 : night ? 9 : 5,
        sit: rush ? 3 : wet ? 4 : 9,
        grass: wet || night || h < 9.5 ? 0 : 4,
        run: wet ? 0 : eve ? 9 : h > 6 && h < 8 ? 5 : night ? 0.5 : 1.5,
      },
      sum = Object.values(W).reduce((a, b) => a + b, 0);
    let left = jump ? 999 : 10;
    while (wait.length && left-- > 0) {
      let t = rnd() * sum,
        kind = 'walk';
      for (const k in W)
        if ((t -= W[k]) <= 0) {
          kind = k;
          break;
        }
      const u = rnd(),
        n = Math.min(
          wait.length,
          kind === 'walk'
            ? rush || night
              ? u < 0.78
                ? 1
                : 2
              : noon
                ? u < 0.42
                  ? 1
                  : u < 0.72
                    ? 2
                    : u < 0.9
                      ? 3
                      : 4
                : u < 0.6
                  ? 1
                  : u < 0.86
                    ? 2
                    : u < 0.96
                      ? 3
                      : 4
            : kind === 'stand'
              ? u < 0.35
                ? 2
                : u < 0.7
                  ? 3
                  : u < 0.9
                    ? 4
                    : 5
              : kind === 'phone'
                ? 1
                : kind === 'sit'
                  ? u < 0.6
                    ? 1
                    : 2
                  : kind === 'grass'
                    ? 1 + Math.floor(u * 2.8)
                    : u < 0.8
                      ? 1
                      : 2,
        ),
        m = wait.splice(0, n);
      if (!settle(m, kind, h, !jump, P)) wait.push(...m.splice(0));
    }
    C.on = 0;
    for (const e of E) if (e.on) C.on++;
    C.live = pool.filter((s) => s.had).length;
  }

  /** A group goes on along another way, or turns round: everybody keeps his place for now and walks over to the new one. */
  const rebase = (e, b, sb, dir) => {
    const W = e.W,
      lane = -dir * Math.abs(e.lane),
      swap = b === W;
    for (const o of e.g.m) {
      if (!swap) {
        const k = W.list.indexOf(o);
        if (k >= 0) W.list.splice(k, 1);
        b.list.push(o);
        o.W = b;
      }
      place(b, clamp(sb - dir * o.ds, 0, b.len), (swap ? e.side : lane) + o.dside * dir, q);
      o.ox = o.x - q.x;
      o.oz = o.z - q.z;
    }
    Object.assign(e, { s: sb, dir, lane, sideT: lane });
    if (!swap) e.side = lane;
    e.g.W = b;
    e.g.zone = zone(b.id);
  };
  // ---- every frame
  function move(e, dt, P) {
    const ox = e.x,
      oz = e.z;
    if (e.hold > 0) e.hold -= dt;
    if (e.xf > 0) e.xf -= dt;
    if (e.kind !== WALK) {
      e.ct += dt;
      if (e.c.loop) {
        e.ph += dt / e.c.secs;
        if (e.ph >= 1 && (e.c === CLIP.laugh || e.c === CLIP.wave)) {
          e.ph = 0;
          clip(e, e.kind === STAND ? 'stand' : 'sit');
        }
      }
      if ((e.swap -= dt) < 0 && e.xf <= 0) {
        e.swap = 4 + rnd() * 8;
        const n = e.g.m.length,
          u = rnd();
        if (e.kind === STAND && n > 1) clip(e, u < 0.45 ? 'talk' : u < 0.9 ? 'stand' : 'laugh');
        else if (e.kind === STAND && e.c !== CLIP.phone) clip(e, u < 0.5 ? 'stand' : 'shade');
        else if (e.kind === SIT && n > 1) clip(e, u < 0.5 ? 'sittalk' : 'sit');
        else if (e.kind === GRASS && n > 1) clip(e, u < 0.5 ? 'grasstalk' : 'grass');
      }
      e.x = e.hx + e.ox;
      e.z = e.hz + e.oz;
    } else {
      const l = e.lead,
        W = l ? l.W : e.W;
      let v = 0;
      if (l) {
        if (e.W !== W) {
          const k = e.W.list.indexOf(e);
          if (k >= 0) e.W.list.splice(k, 1);
          W.list.push(e);
          e.W = W;
        }
        e.dir = l.dir;
        e.s = clamp(l.s - l.dir * e.ds, 0, W.len);
        e.side = l.side + e.dside * l.dir;
        e.vn = l.vn;
      } else {
        if ((e.scan -= dt) < 0) {
          e.scan = 0.22 + rnd() * 0.1;
          let to = e.lane,
            cap = 9;
          for (const o of W.list) {
            if (o.g === e.g) continue;
            const ds = (o.s - e.s) * e.dir,
              lat = o.side - e.side;
            if (ds < 0.2 || ds > 4 || Math.abs(lat) > 0.6) continue;
            if (o.dir === e.dir) {
              if (ds < 2.4 && o.vn < e.v0 - 0.12) {
                to = o.side + (o.side < 0 ? 0.75 : -0.75);
                if (ds < 1.1) cap = Math.min(cap, o.vn + 0.1);
              }
            } else to = o.side - e.dir * 0.75;
          }
          for (const b of W.block) {
            const ds = (b.s - e.s) * e.dir;
            if (ds > -1 && ds < 4 + b.r) {
              const edge = b.side > 0 ? b.side - b.r - 0.4 : b.side + b.r + 0.4;
              if (b.side > 0 ? to > edge : to < edge) to = edge;
            }
          }
          if (!(e.dodge > 0)) e.sideT = to;
          e.cap = cap;
        }
        v = e.hold > 0 ? 0 : Math.min(e.v0, e.cap);
        if (e.pd < 3.6 && Math.abs(P.y - e.y) < 1.6) {
          place(W, e.s, e.side, q);
          const dx = P.x - e.x,
            dz = P.z - e.z,
            al = (dx * q.dx + dz * q.dz) * e.dir,
            la = dx * -q.dz + dz * q.dx,
            wide = 0.8 + (e.g.m.length > 1 ? 0.5 : 0);
          if (al > -0.3 && al < 3.2 && Math.abs(la) < wide) {
            const ps = e.side + la;
            let to = la > 0 ? ps - wide - 0.15 : ps + wide + 0.15;
            if (to < -q.L || to > q.R) to = la > 0 ? ps + wide + 0.15 : ps - wide - 0.15;
            if (to >= -q.L && to <= q.R) {
              e.sideT = to;
              e.dodge = 0.7;
            } else {
              /* no room on the way: a step off it, if nothing stands there */ const L0 = q.L,
                R0 = q.R,
                y = q.y;
              let out = 0;
              for (const t of la > 0 ? [ps - wide - 0.15, ps + wide + 0.15] : [ps + wide + 0.15, ps - wide - 0.15]) {
                if (t < -L0 - 1.3 || t > R0 + 1.3) continue;
                place(W, clamp(e.s + e.dir * Math.max(0.3, al), 0, W.len), t, q, true);
                if (okAt(q.x, q.z, y, W.inside, 0.3) && !onRoad(q.x, q.z)) {
                  out = t;
                  break;
                }
              }
              if (out) {
                e.sideT = out;
                e.dodge = 1;
                e.loose = true;
              } else v = Math.min(v, Math.max(0, (al - 1) * 1.4));
            }
            if (al < 1.5 && Math.abs(la) < 0.5) v = Math.min(v, Math.max(0, (al - 0.8) * 2));
          }
        }
        if (e.dodge > 0) e.dodge -= dt;
        const off = hyp(e.ox, e.oz);
        if (off > 0.4) v *= 0.4;
        e.vn += clamp(v - e.vn, -4 * dt, 2.4 * dt);
        e.s += e.vn * e.dir * dt;
        e.side += clamp(e.sideT - e.side, -0.7 * dt, 0.7 * dt) * Math.min(1, e.vn + (e.dodge > 0 ? 0.75 : 0.25));
        if (e.vn < 0.1 && e.pd < 1.7 && !(e.hold > 0) && !(e.dodge > 0)) {
          if ((e.stuck += dt) > 2.5 && !W.loop) {
            e.stuck = 0;
            rebase(e, W, e.s, -e.dir);
          }
        } else e.stuck = 0; // the player stands in the only way through: back, then
        if (W.loop) e.s = (e.s + W.len) % W.len;
        else if (e.s > W.len || e.s < 0) {
          const opts = W.ends[e.s < 0 ? 0 : 1];
          e.s = clamp(e.s, 0, W.len);
          if (opts.length && rnd() < 0.78) {
            const [b, sb] = any(opts);
            rebase(e, b, sb, sb < b.len * 0.3 ? 1 : sb > b.len * 0.7 ? -1 : rnd() < 0.5 ? 1 : -1);
          } else rebase(e, W, e.s, -e.dir);
        }
      }
      const A = l ? l.W : e.W;
      place(A, e.s, e.side, q, (l ?? e).loose);
      if (e.loose && !(e.dodge > 0) && e.side >= -q.L && e.side <= q.R) e.loose = false;
      e.px = q.x;
      e.pz = q.z;
      e.y = q.y;
      {
        const o = hyp(e.ox, e.oz);
        if (o > 1e-3) {
          const k = Math.max(0, o - dt * (o > 3 ? 1.6 : 1.15)) / o;
          e.ox *= k;
          e.oz *= k;
        }
      }
      e.x = q.x + e.ox;
      e.z = q.z + e.oz;
    }
    // never through the player: a drawing steps aside, a real one is firm (main.js keeps the player out of him)
    const dx = e.x - P.x,
      dz = e.z - P.z,
      d = hyp(dx, dz);
    e.pd = Math.abs(P.y - e.y) < 2.6 ? d : 99;
    if (!e.live && d < 0.62 && d > 1e-3 && Math.abs(P.y - e.y) < 1.5) {
      const k = (0.62 - d) / d;
      e.ox += dx * k;
      e.oz += dz * k;
      e.x += dx * k;
      e.z += dz * k;
    } else if (e.kind !== WALK && d > 1.2 && (e.ox || e.oz)) {
      const k = Math.exp(-2 * dt);
      e.ox *= k;
      e.oz *= k;
    }
    if (e.kind === WALK && dt > 0) {
      const mx = e.x - ox,
        mz = e.z - oz,
        sp = hyp(mx, mz) / dt;
      e.va += (Math.min(sp, 4) - e.va) * Math.min(1, dt * 8);
      if (sp > 0.25) e.h += wrap(Math.atan2(mx, mz) - e.h) * Math.min(1, dt * 6);
      else if (e.pd < 2.2 && e.va < 0.2) e.h += wrap(Math.atan2(-dx, -dz) - e.h) * Math.min(1, dt * 3);
      const go = e.va > (e.c === e.wc ? 0.12 : 0.3);
      if (go !== (e.c === e.wc) && e.xf <= 0) clip(e, go ? e.wk : 'stand');
      if (e.c === e.wc) e.ph = (e.ph + dt * (e.va < 2.4 ? 0.5 + 0.45 * Math.min(1.25, e.va / 1.25) : 1.35)) % 1;
      else e.ct += dt;
    }
  }
  ctx.update((dt, t, P, S) => {
    if (!C.ready) return;
    const away = P.x > 900;
    bodies.mesh.visible = !away;
    if (away) {
      blobs.visible = brollies.visible = false;
      for (const s of pool) if (s.e) free(s);
      return;
    }
    frame++;
    const h = (S.min / 60) % 24,
      cam = ctx.env?.camera;
    wet = (ctx.U?.wet?.value ?? 0) > 0.55;
    /* the ground is wet: it rains, or it just has */ if (cam) {
      const m = cam.matrixWorld.elements,
        l = hyp(m[8], m[10]) || 1;
      cx = m[12];
      cz = m[14];
      fx = -m[8] / l;
      fz = -m[10] / l;
    } else {
      cx = P.x;
      cz = P.z;
      fx = Math.sin(P.h);
      fz = Math.cos(P.h);
    }
    for (const s of pool) real(s, dt, P);
    const jump = lastH < -50 || (Math.abs(h - lastH) > 0.3 && Math.abs(h - lastH) < 23.7) ? 1 : hyp(P.x - lx, P.z - lz) > 25 ? 2 : 0;
    /* another hour all at once, or the player is suddenly somewhere else */ lastH = h;
    lx = P.x;
    lz = P.z;
    if ((checkT -= dt) < 0 || jump) {
      checkT = 0.6;
      census(h, jump, P);
    }
    const far2 = (LOW ? 55 : 100) ** 2,
      b0 = LOW ? 0 : 23 * 23,
      b1 = (LOW ? 50 : 95) ** 2,
      BM = blobs.instanceMatrix.array,
      UM = brollies.instanceMatrix.array;
    let near = null,
      nd = R_IN,
      nb = 0,
      nu = 0;
    for (const e of E) {
      if (!e.on) continue;
      let d = dt;
      const d2 = (e.x - cx) ** 2 + (e.z - cz) ** 2;
      if (d2 < b1) {
        if (d2 > b0 && nb < NB && !e.live) {
          const o = nb++ * 16,
            r = e.kind === WALK ? 1 : 1.25;
          BM[o] = BM[o + 10] = r;
          BM[o + 5] = 1;
          BM[o + 12] = e.x;
          BM[o + 13] = e.y + 0.025;
          BM[o + 14] = e.z;
          BM[o + 15] = 1;
        }
        if (wet && e.um && nu < NU && e.c === CLIP.brolly && !(e.live && e.hold > 0)) {
          const o = nu++ * 16,
            k = bodies.looks[e.look].k,
            s = Math.sin(e.h) * k,
            c = Math.cos(e.h) * k;
          UM[o] = c;
          UM[o + 1] = 0;
          UM[o + 2] = -s;
          UM[o + 4] = 0;
          UM[o + 5] = k;
          UM[o + 6] = 0;
          UM[o + 8] = s;
          UM[o + 9] = 0;
          UM[o + 10] = c;
          UM[o + 12] = e.x - 0.17 * c + 0.27 * s;
          UM[o + 13] = e.y + 1.16 * k;
          UM[o + 14] = e.z + 0.17 * s + 0.27 * c;
          UM[o + 15] = 1;
        }
      }
      if (d2 > far2) {
        e.acc += dt;
        if ((frame + e.i) & 3) continue;
        d = e.acc;
        e.acc = 0;
      }
      move(e, d, P);
      if (!e.slot && e.pd < nd) {
        nd = e.pd;
        near = e;
      }
      if (!e.live) {
        frames(e);
        bodies.put(e.i, e.x, e.y + (e.kind === SIT ? e.seatH - 0.78 : 0), e.z, e.h);
        bodies.pose(e.i, FA, FB, FM);
      }
    }
    if (near) {
      const s = pool.find((s) => !s.e && !s.o.body?.p);
      if (s?.o.body) take(s, near, h);
      else if (!s) {
        let far = null;
        /* nobody is free: the one who is furthest away goes back to being a drawing */ for (const s of pool)
          if (
            s.had &&
            s.e.pd > nd + 2.5 &&
            !(s.o.body.stop > 0 || s.o.body.rt > 0 || s.o.body.home || s.o.body.p?.limp) &&
            (!far || s.e.pd > far.e.pd)
          )
            far = s;
        if (far) free(far);
      }
    }
    bodies.sent();
    blobs.count = nb;
    blobs.visible = nb > 0;
    blobs.instanceMatrix.needsUpdate = true;
    blobs.material.opacity = 0.2 + 0.3 * (ctx.U?.day?.value ?? 1);
    brollies.count = nu;
    brollies.visible = nu > 0;
    if (nu) brollies.instanceMatrix.needsUpdate = true;
  });

  // ---- built while the game already runs: the ways, then one kind of person after the other
  const build = async () => {
    const t0 = performance.now();
    let work = 0,
      t1 = t0;
    const rest = async () => {
      work += performance.now() - t1;
      await D.breath();
      t1 = performance.now();
    };
    const made = await layWays(D, rest);
    ways = made.ways;
    okAt = made.ok;
    onRoad = made.road;
    for (const w of ways) {
      w.list = [];
      w.block = [];
      w.z = zone(w.id);
      w.pw = ((w.run ? 0.6 : w.w) * clamp(w.len, 20, 170)) / 60;
    }
    const shells = [PLAN.B1, PLAN.B2, PLAN.B3, PLAN.B5, PLAN.SRC, PLAN.CC, ...Object.values(PLAN.HOSTEL)].map((b) => b.outer),
      A = ctx.hands?.all,
      all = A ? (Array.isArray(A) ? A : [...(A.values?.() ?? [])]) : [];
    for (const s of all) {
      if (s.type !== 'seat' || s.kind !== 'bench' || s.cart || !s.pos || s.pos.x > 900 || s.pos.y > 0.6 || s.height < 0.3) continue;
      const x = s.pos.x,
        z = s.pos.z;
      if (shells.some((p) => PLAN.inside(p, x, z)) || ctx.people.some((o) => !o.crowd && hyp(o.at[0] - x, o.at[2] - z) < 0.7)) continue;
      seats.push({ x, y: s.pos.y, z, h: s.h ?? 0, height: s.height, e: null, roof: ctx.ceilAt(x, z, s.pos.y) < s.pos.y + 12, zone: '' });
    }
    await rest();
    bodies = makeBodies({ max: N, looks: NL, near: !LOW });
    for (let i = 0; i < NL; i++) {
      const [st, tags] = style(i);
      bodies.add(st, tags);
      await rest();
    }
    const used = new Set(ctx.people.map((o) => o.name)),
      order = Array.from({ length: N }, (_, i) => i).sort(() => rnd() - 0.5);
    for (let i = 0; i < N; i++) {
      const look = i % NL,
        L = bodies.looks[look],
        pre = NAMES[L.sex === 'f' ? 'f' : 'm'];
      let name = '';
      for (let k = 0; k < 9 && (!name || used.has(name)); k++) name = `${any(pre)}, ${L.tags.staff ? 'staff' : any(NAMES.of)}`;
      used.add(name);
      E.push({
        um: L.tags.staff ? rnd() < 0.9 : !L.tags.carry && !L.tags.with && rnd() < 0.62,
        i: bodies.slot(look),
        look,
        thr: (order[i] + 0.5) / N,
        name,
        on: false,
        slot: null,
        live: false,
        g: null,
        x: 0,
        y: 0,
        z: 0,
        h: 0,
        ph: 0,
        ct: 0,
        memo: null,
      });
    }
    ctx.scene.add(bodies.mesh, blobs, brollies);
    C.bodies = bodies;
    C.ways = ways;
    C.seats = seats;
    C.ms = Math.round(work + performance.now() - t1);
    C.spread = Math.round(performance.now() - t0);
    C.ready = true;
    if (ctx.dress?.crowd) ctx.dress.crowd.work = C.ms;
  };
  build().catch((e) => console.error('dress_crowd:', e.stack ?? e));
}
