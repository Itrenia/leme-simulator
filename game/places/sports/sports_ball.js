// Balls with real throws and kicks: basketball in the hall, football on the field. Aim by pulling back, the rest is physics (hands.js).
import { Build, painted, canvas, V, clamp } from '../../engine/kit.js';
import { aim, aiming, pill, run, face, act, say, reach, ARM, joy, pick, rand, wrap, tame } from './sports_kit.js';
const skinB = (T) => {
  const map = canvas(512, 256, (g, w, h) => {
    g.fillStyle = '#c8642a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = i % 2 ? 'rgba(120,50,15,.32)' : 'rgba(240,150,90,.25)';
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 1.3, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#1f1a17';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    for (const x of [0, w / 2, w]) {
      g.moveTo(x, 0);
      g.lineTo(x, h);
    }
    g.stroke();
    for (const x of [w / 4, (w * 3) / 4]) {
      g.beginPath();
      g.ellipse(x, h / 2, w * 0.115, h * 0.36, 0, 0, 7);
      g.stroke();
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.72 });
};
const skinF = (T) => {
  const map = canvas(512, 256, (g, w, h) => {
    g.fillStyle = '#f3f1ea';
    g.fillRect(0, 0, w, h);
    const pent = (x, y, r, sx) => {
      g.save();
      g.translate(x, y);
      g.scale(sx, 1);
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566 - 1.57;
        g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.fillStyle = '#23272b';
      g.fill();
      g.restore();
    };
    pent(0, 6, 22, 4);
    pent(w, 6, 22, 4);
    pent(w / 2, 4, 20, 9);
    pent(w / 2, h - 4, 20, 9);
    for (let i = 0; i < 6; i++) {
      pent((i * w) / 5, h * 0.35, 19, 1.15);
      pent(((i + 0.5) * w) / 5, h * 0.65, 19, 1.15);
    }
    g.strokeStyle = '#b9b6ac';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo((i * w) / 5, h * 0.42);
      g.lineTo(((i + 0.5) * w) / 5, h * 0.58);
      g.lineTo(((i + 1) * w) / 5, h * 0.42);
      g.stroke();
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.5 });
};
/** The speed that brings something from a to b when it leaves at angle e. */
const lob = (dx, dy, e, g = 9.8) => {
  const c = Math.cos(e),
    q = 2 * c * c * (dx * Math.tan(e) - dy);
  return q > 0.05 ? Math.sqrt((g * dx * dx) / q) : 12;
};

const WIND = 0.0032;
export function basketball(ctx, Q) {
  const { T, g, L, pr, FY, H } = Q,
    [cx, cz] = H.bb,
    { person } = tame(ctx),
    RIM = 3.05 + FY,
    hoops = [-1, 1].map((s) => {
      const rx = cx + s * 12.425,
        bx = cx + s * 12.8,
        p = L(rx, cz);
      return { s, rx, bx, x: p[0], z: p[1], net: null, swish: 0 };
    });
  const f = new Build(),
    rimB = new Build(),
    line = L(0, 0);
  for (const q of hoops) {
    const { s, rx, bx } = q; // glass board in a frame, arms to the ceiling, true rings one can hit
    const bd = new T.Mesh(
      new T.BoxGeometry(0.03, 1.05, 1.8),
      new T.MeshStandardMaterial({ color: '#dfeef0', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1 }),
    );
    bd.position.set(bx, RIM + 0.37, cz);
    g.add(bd);
    const F = (y0, h, z, w) => f.box('#f4f2ec', bx - s * 0.018, y0, z, 0.012, h, w);
    F(RIM - 0.155, 0.05, cz, 1.8);
    F(RIM + 0.845, 0.05, cz, 1.8);
    F(RIM - 0.155, 1.05, cz - 0.875, 0.05);
    F(RIM - 0.155, 1.05, cz + 0.875, 0.05);
    F(RIM + 0.0, 0.04, cz, 0.59);
    F(RIM + 0.42, 0.04, cz, 0.59);
    F(RIM, 0.45, cz - 0.275, 0.04);
    F(RIM, 0.45, cz + 0.275, 0.04);
    f.rbox('#c6df3a', bx, RIM - 0.2, cz, 0.07, 0.06, 1.84, 0.02);
    for (const z of [-0.5, 0.5]) {
      f.tube(
        '#6d7276',
        [V(bx + s * 0.04, RIM + 0.1, cz + z), V(bx + s * 0.8, RIM + 1.4, cz + z * 1.4), V(bx + s * 1.2, H.h, cz + z * 2)],
        0.05,
      );
      f.tube('#6d7276', [V(bx + s * 0.04, RIM + 0.75, cz + z), V(bx + s * 1.2, RIM + 0.9, cz + z), V(bx + s * 1.25, H.h, cz + z)], 0.04);
    }
    f.box('#6d7276', bx + s * 0.05, RIM - 0.05, cz, 0.06, 0.9, 1.2);
    rimB.add(new T.TorusGeometry(0.23, 0.011, 12, 48).rotateX(Math.PI / 2), '#e0561f', rx, RIM, cz);
    rimB.box('#e0561f', bx - s * 0.09, RIM - 0.05, cz, 0.17, 0.05, 0.14);
    const bp = L(bx, cz);
    ctx.rbox(bp[0], bp[1], 0.05, 1.8, pr, RIM - 0.15, RIM + 0.9);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2,
        p = L(rx + Math.cos(a) * 0.232, cz + Math.sin(a) * 0.232);
      ctx.rbox(p[0], p[1], 0.1, 0.022, pr - a - Math.PI / 2, RIM - 0.012, RIM + 0.012);
    }
    // the net: twelve strings in diamonds, it lifts when a ball goes through
    const P = [];
    const rr = [0.225, 0.19, 0.16, 0.14, 0.13],
      ring = (k, i) => {
        const a = ((i + (k % 2) * 0.5) / 12) * Math.PI * 2;
        return V(Math.cos(a) * rr[k], -k * 0.105, Math.sin(a) * rr[k]);
      };
    const nb = new Build();
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 12; i++) for (const e of [0, k % 2 ? 1 : -1]) nb.bar('#f6f3ea', ring(k, i), ring(k + 1, i + e), 0.0045, 4);
    void P;
    const net = nb.mesh(painted({ roughness: 0.9 }, 0), true);
    net.position.set(rx, RIM, cz);
    net.userData.live = true;
    g.add(net);
    q.net = net;
  }
  g.add(f.mesh(painted({ roughness: 0.4, metalness: 0.2 }, 0.1)), rimB.mesh(painted({ roughness: 0.35, metalness: 0.3 }, 0)));
  void line;
  // a cage with balls beside the court, two of them on the floor
  const mat = skinB(T),
    geo = new T.SphereGeometry(0.121, ctx.low ? 20 : 40, ctx.low ? 14 : 28),
    balls = [],
    S = { you: 0, them: 0, run: 0, last: null, on: false, t: 0 },
    P = () => ctx.hands?.ear?.();
  let shotT = 0,
    bounce = 0,
    bp = 0;
  {
    const x = cx - 1,
      z = cz + 9.4,
      c = new Build();
    for (const [a, e] of [
      [-0.55, -0.3],
      [0.55, -0.3],
      [-0.55, 0.3],
      [0.55, 0.3],
    ])
      c.bar('#5d6468', V(x + a, 0.08, z + e), V(x + a, 1, z + e), 0.018, 12);
    for (const y of [0.16, 0.45, 1]) {
      for (const e of [-0.3, 0.3]) c.bar('#5d6468', V(x - 0.55, y, z + e), V(x + 0.55, y, z + e), 0.012, 10);
      for (const a of [-0.55, 0.55]) c.bar('#5d6468', V(x + a, y, z - 0.3), V(x + a, y, z + 0.3), 0.012, 10);
    }
    c.box('#5d6468', x, 0.15, z, 1.1, 0.02, 0.6);
    g.add(c.mesh(painted({ metalness: 0.4, roughness: 0.4 }, 0.1)));
    Q.solid(x, z, 1.15, 0.65, 0, 0.17);
    for (const s of [-1, 1]) {
      Q.solid(x, z + s * 0.31, 1.15, 0.03, 0.17, 1);
      Q.solid(x + s * 0.56, z, 0.03, 0.62, 0.17, 1);
    }
    for (const [bx, by, bz] of [
      [cx + 3, 0.12 + FY, cz + 1],
      [cx - 5, 0.12 + FY, cz - 3],
      [x - 0.3, 0.3, z - 0.08],
      [x + 0.02, 0.3, z + 0.1],
      [x + 0.32, 0.3, z - 0.05],
    ]) {
      const m = new T.Mesh(geo, mat);
      m.castShadow = true;
      g.add(m);
      const p = L(bx, bz);
      const t = ctx.thing({
        mesh: m,
        at: [p[0], by, p[1]],
        shape: 'ball',
        mass: 0.62,
        bounce: 0.78,
        kind: 'basketball',
        stuff: 'rubber',
        name: 'Basketball',
        roll: 0.012,
        drag: 0.003,
        hold: { at: [-0.12, 1.16, 0.34] },
        back: 90,
        on: {
          take: () => {
            S.on = true;
          },
          hit: (v, h) => {
            const a = h.at;
            for (const q of hoops)
              if (Math.hypot(a.x - q.x, a.z - q.z) < 0.6 && a.y > 2.7) ctx.hands.sound('latch', a, Math.min(1, v * 0.3), 0.7);
          },
        },
      });
      balls.push(t);
    }
  }
  const held = () => {
      const h = ctx.hands?.held;
      return h && balls.includes(h) ? h : null;
    },
    near = () => {
      const p = P();
      return p ? hoops.reduce((a, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a)) : hoops[0];
    },
    from = () => {
      const p = P();
      return V(p.x + Math.sin(p.h) * 0.28, p.y + 2.02, p.z + Math.cos(p.h) * 0.28);
    },
    inHall = (p) => Math.hypot(p.x - hoops[0].x, p.z - hoops[0].z) + Math.hypot(p.x - hoops[1].x, p.z - hoops[1].z) < 62;
  const solve = (k, yaw) => {
    const a = from(),
      q = near(),
      dx = q.x - a.x,
      dz = q.z - a.z,
      D = Math.hypot(dx, dz),
      ang = 0.9 + 0.5 * Math.atan(1.07 / Math.max(0.6, D)),
      v0 = 4.4 + k * 6.6;
    let v = v0,
      h = yaw; // a little help: the hand knows roughly what it wants
    const want = lob(D, RIM - a.y, ang) * (1 + D * WIND),
      off = wrap(Math.atan2(dx, dz) - yaw),
      help = ctx.low ? 1.35 : 1;
    if (D > 1.2 && Math.abs(off) < 0.16 * help) h = yaw + off * 0.75;
    if (D > 1.2 && Math.abs(v0 / want - 1) < 0.085 * help) v = v0 + (want - v0) * 0.8;
    return V(Math.sin(h) * Math.cos(ang) * v, Math.sin(ang) * v, Math.cos(h) * Math.cos(ang) * v);
  };
  aim(ctx, {
    ready: () => !!held(),
    from,
    solve,
    show: 0.5,
    ground: () => FY,
    hint: 'Pull back and let go to shoot.',
    aiming: (on) => {
      const t = held();
      if (t) t.o.hold.at = on ? [-0.05, 1.78, 0.2] : [-0.12, 1.16, 0.34];
    },
    fire: (v) => {
      const t = held();
      if (!t) return;
      ctx.hands.throwHeld(0.3);
      t.o.hold.at = [-0.12, 1.16, 0.34];
      t.body.p.copy(from());
      t.throw(v);
      t.body.w.set(v.z, 0, -v.x).multiplyScalar(-1.6);
      shotT = 0.55;
      S.last = { who: 'you', t, d: Math.hypot(near().x - P().x, near().z - P().z), at: performance.now() };
      S.t = 0;
      ctx.hands.sound('whoosh', t.at, 0.4);
    },
  });
  // arms: both hands at the ball, follow through after the shot; on the move the ball is bounced
  (ctx.figs ??= []).push((me, dt) => {
    const t = held(),
      p = P(),
      s = Math.sin(p.h),
      c = Math.cos(p.h);
    if (shotT > 0) {
      shotT -= dt;
      const w = Math.min(1, shotT * 5);
      for (const j of [0, 1]) {
        const o = j ? 0.1 : -0.06;
        reach(me.g, ARM[j], V(p.x + s * 0.42 + c * o, p.y + 2.02, p.z + c * 0.42 - s * o), w);
      }
      return;
    }
    if (!t) return;
    const b = t.body.p;
    if (aiming()?.k >= 0 && aiming() && t.o.hold.at[1] > 1.5) {
      for (const j of [0, 1])
        reach(me.g, ARM[j], V(b.x + c * (j ? 0.1 : -0.07) - s * 0.05, b.y - 0.07, b.z - s * (j ? 0.1 : -0.07) - c * 0.05), 1);
      return;
    }
    if (p.v > 0.9 && !p.air) {
      bp += dt * (1.75 + p.v * 0.12);
      const u = bp % 1,
        y = Math.abs(Math.cos(u * Math.PI));
      if (u < bounce) {
        ctx.hands.sound('kick', b, 0.16, 0.6);
      }
      bounce = u;
      t.o.hold.at = [-0.36, 0.14 + y * 0.72, 0.42];
      reach(me.g, ARM[0], V(b.x + c * 0, Math.max(b.y + 0.12, p.y + 0.72), b.z), 1);
    } else {
      t.o.hold.at = [-0.05, 1.12, 0.33];
      for (const j of [0, 1]) reach(me.g, ARM[j], V(b.x + c * (j ? 0.12 : -0.12), b.y - 0.03, b.z - s * (j ? 0.12 : -0.12)), 1);
    }
  });
  // the others: they chase what is loose, pass back to you, or take the shot themselves
  const team = [
    [
      'Jun Wei, CSD',
      34,
      'm',
      [4, -2],
      ['Losers buy isotonic. I am very hydrated.', 'Box out! Eh, box OUT!', 'You are ASD? Then you must have good angles.'],
    ],
    [
      'Aisyah, EPD',
      47,
      'f',
      [8, 3],
      ['Left hand only today. Training.', 'The rim is not the enemy.', 'I have lab at eight. Ten more minutes.'],
    ],
  ].map(([name, look, sex, home, lines], i) => {
    const p = L(cx + home[0], cz + home[1]),
      o = person({
        at: [p[0], FY, p[1]],
        look: { like: look, sex, top: 'tee', topC: i ? '#3f7fae' : '#c6df3a', bottom: 'shorts', shoe: 'sneaker', bag: null },
        pose: 'stand',
        name,
        hours: [9.5, 22.5],
        lines,
        bump: 'Foul! Foul!',
      });
    return { o, home, st: 'idle', t: 0, ball: null, i };
  });
  const loose = () =>
    balls.find(
      (t) =>
        !t.held &&
        t.mode !== 'place' &&
        t.body.v.length() < 7 &&
        t.body.p.y < 2.2 &&
        S.t < 25 &&
        Math.hypot(t.body.p.x - hoops[1].x, t.body.p.z - hoops[1].z) < 13 &&
        !team.some((m) => m.ball === t) &&
        (t.awake_ || t === S.last?.t || t.body.awake),
    );
  let play = null;
  const toss = (m, f, to, e, spread = 0) => {
    const t = m.ball,
      D = Math.hypot(to.x - t.body.p.x, to.z - t.body.p.z),
      v = lob(D, to.y - t.body.p.y, e) * (1 + rand(-spread, spread)),
      h = Math.atan2(to.x - t.body.p.x, to.z - t.body.p.z) + rand(-spread, spread) * 0.8;
    m.ball = null;
    t.throw([Math.sin(h) * Math.cos(e) * v, Math.sin(e) * v, Math.cos(h) * Math.cos(e) * v]);
    act(f, 'highfive', 0.5);
  };
  for (const m of team)
    m.o.steer = (f, dt, p) => {
      const near2 = inHall(p) && Math.hypot(p.x - f.x, p.z - f.z) < 32;
      m.t += dt;
      if (!near2 || !S.on) {
        m.st = 'idle';
        if (m.ball) m.ball = null;
        const h = L(cx + m.home[0], cz + m.home[1]),
          v = run(ctx, f, h[0], h[1], 1.6, dt, 0.3);
        if (!v) face(f, hoops[1].x, hoops[1].z, dt, 4);
        return v;
      }
      if (m.ball && (m.ball.held || m.ball.gone)) {
        m.ball = null;
        m.st = 'idle';
        say(ctx, f, pick(['Eh, steal!', 'Wah, hands!']), 'laugh', 1.2);
      }
      if (m.ball) {
        const t = m.ball,
          s = Math.sin(f.h),
          c = Math.cos(f.h); // dribbles to a place, then decides
        m.t2 = (m.t2 ?? 0) + dt * 1.9;
        const u = m.t2 % 1;
        if (u < (m.u ?? 0)) ctx.hands.sound('kick', t.body.p, 0.14, 0.62);
        m.u = u;
        if (m.st !== 'aim')
          t.set([f.x + s * 0.42 - c * -0.3 * -1, FY + Math.abs(Math.cos(u * Math.PI)) * 0.68, f.z + c * 0.42 + s * -0.3 * -1]);
        if (m.st === 'drive') {
          const v = run(ctx, f, m.to[0], m.to[1], 3.4, dt, 0.35);
          if (!v || m.t > 3) {
            m.st = 'aim';
            m.t = 0;
          }
          return v;
        }
        if (m.st === 'aim') {
          const tgt = m.pass ? V(p.x, p.y + 1.35, p.z) : V(hoops[1].x, RIM, hoops[1].z);
          face(f, tgt.x, tgt.z, dt, 9);
          t.set([f.x + s * 0.3, FY + (m.pass ? 1.2 : 1.62), f.z + c * 0.3]);
          if (m.t > 0.55) {
            S.last = { who: m.pass ? 'pass' : m, t, at: performance.now(), d: 0 };
            S.t = 0;
            toss(m, f, tgt, m.pass ? 0.3 : 0.95, m.pass ? 0.02 : 0.035);
            if (m.pass) say(ctx, f, pick(['Yours!', 'Shoot lah!', 'Catch.']), 'highfive', 0.8);
            m.st = 'idle';
            m.t = 0;
          }
          return 0;
        }
        return 0;
      }
      const t = play;
      if (
        t &&
        !t.held &&
        m ===
          team.reduce((a, q) => {
            const d = (k) => (k.o.body?.p ? Math.hypot(k.o.body.x - t.body.p.x, k.o.body.z - t.body.p.z) : 99);
            return d(q) < d(a) ? q : a;
          }) &&
        Math.hypot(p.x - t.body.p.x, p.z - t.body.p.z) > 1.1
      ) {
        const v = run(ctx, f, t.body.p.x + t.body.v.x * 0.25, t.body.p.z + t.body.v.z * 0.25, 4.6, dt, 0.1);
        if (Math.hypot(t.body.p.x - f.x, t.body.p.z - f.z) < 0.55 && t.body.p.y < 1.9) {
          m.ball = t;
          m.t = 0;
          m.st = 'drive';
          m.pass = Math.random() < 0.62;
          const a = rand(-1.2, 1.2),
            q = L(hoops[1].rx - Math.cos(a) * rand(2.5, 6), cz + Math.sin(a) * rand(2.5, 6));
          m.to = q;
        }
        return v || 0.01;
      }
      // makes room, faces the ball
      const h = L(
          cx + m.home[0] + Math.sin(performance.now() / 2300 + m.i * 2) * 1.5,
          cz + m.home[1] + Math.cos(performance.now() / 1900 + m.i) * 1.2,
        ),
        v = run(ctx, f, h[0], h[1], 2.2, dt, 0.6);
      if (!v) face(f, p.x, p.z, dt, 5);
      return v;
    };
  const bar = pill(),
    prev = new Map();
  ctx.update((dt, t, p) => {
    const inn = inHall(p) && p.y < 3;
    if (!inn) {
      if (S.shown) {
        S.shown = false;
        bar.off();
        S.on = false;
      }
      return;
    }
    S.t += dt;
    play = S.on ? (loose() ?? null) : null;
    if (S.on && S.t > 60 && !held()) {
      S.on = false;
      S.shown = false;
      bar.off();
    }
    for (const q of hoops) {
      q.swish = Math.max(0, q.swish - dt * 1.7);
      const k = q.swish;
      q.net.scale.set(1 + Math.sin(k * 16) * 0.12 * k, 1 - Math.sin(k * 11) * 0.35 * k, 1 + Math.cos(k * 14) * 0.12 * k);
    }
    for (const b of balls) {
      const y = b.body.p.y,
        y0 = prev.get(b) ?? y;
      prev.set(b, y);
      if (b.held || !(y0 > RIM && y <= RIM)) continue;
      const q = hoops.find((h) => Math.hypot(h.x - b.body.p.x, h.z - b.body.p.z) < 0.2);
      if (!q) continue;
      q.swish = 1;
      ctx.hands.sound('cloth', b.body.p, 0.9, 1.4);
      b.body.v.x *= 0.35;
      b.body.v.z *= 0.35;
      const w = S.last?.t === b ? S.last : null,
        a = globalThis.__leme?.api;
      if (!w) continue;
      if (w.who === 'you') {
        const n = w.d > 6.7 ? 3 : 2;
        S.you += n;
        S.run++;
        a?.sfx(w.d > 6.7 ? 'perfect' : 'good');
        if (a) {
          const best = a.flag('hoops') ?? 0;
          if (S.run > best) a.flag('hoops', S.run);
          if (S.run === 3 || S.run === 10) joy(a, 'hoops', { sanity: S.run === 3 ? 7 : 12, energy: -2 });
          if (S.run > 2 && S.run > best) a.toast(`${S.run} in a row. Your record.`, 2.2);
        }
        const f = team.map((m) => m.o.body).find((k) => k?.p);
        if (f && Math.random() < 0.5)
          say(
            ctx,
            f,
            pick(w.d > 6.7 ? ['From THERE?', 'Okay, okay, show-off.', 'Which studio is this?'] : ['Nice one!', 'Clean.', 'Again!']),
            'laugh',
            1.3,
          );
      } else if (w.who?.o) {
        S.them += 2;
        if (Math.random() < 0.6 && w.who.o.body?.p) say(ctx, w.who.o.body, pick(['Too easy!', 'And that is two.']), 'dance', 1.2);
      }
      S.last = null;
    }
    if (S.last?.who === 'you' && performance.now() - S.last.at > 2600) {
      S.run = 0;
      S.last = null;
    }
    if (S.last?.who === 'pass' && !ctx.hands.held && performance.now() - S.last.at > 180) {
      const b = S.last.t.body.p;
      if (Math.hypot(b.x - p.x, b.z - p.z) < 1.05 && b.y > p.y + 0.3 && b.y < p.y + 2.3) {
        ctx.hands.take(S.last.t);
        ctx.hands.sound('kick', b, 0.4, 0.8);
        S.last = null;
      }
    }
    if (S.on) {
      S.shown = true;
      bar.set(`You ${S.you}, them ${S.them}${S.run > 1 ? `, ${S.run} in a row` : ''}`, 'hand');
    }
  });
}

export function football(ctx, { T, tw, th, X = 50 }) {
  const { person } = tame(ctx),
    m = new T.Mesh(new T.SphereGeometry(0.11, ctx.low ? 20 : 40, ctx.low ? 14 : 28), skinF(T));
  m.castShadow = true;
  const c0 = tw(39, 0),
    P = () => ctx.hands?.ear?.(),
    inv = (x, z) => {
      const o = tw(0, 0),
        a = tw(1, 0),
        b = tw(0, 1);
      return [(x - o[0]) * (a[0] - o[0]) + (z - o[1]) * (a[1] - o[1]), (x - o[0]) * (b[0] - o[0]) + (z - o[1]) * (b[1] - o[1])];
    };
  ctx.scene.add(m);
  m.name = 'sports';
  const S = { goals: 0, saves: 0, shot: -9, wait: 0, on: 0 },
    t = ctx.thing({
      mesh: m,
      at: [c0[0], 0.18, c0[1]],
      shape: 'ball',
      mass: 0.43,
      bounce: 0.66,
      kind: 'football',
      stuff: 'rubber',
      name: 'Football',
      roll: 0.05,
      drag: 0.012,
      back: 120,
      on: { kick: () => (S.on = 30) },
    }),
    near = () => {
      const p = P();
      return p && !t.held && p.y < 0.6 && Math.hypot(t.body.p.x - p.x, t.body.p.z - p.z) < 1.15 && t.body.p.y < 0.7;
    };
  let legT = 0;
  const solve = (k, yaw) => {
    const v = 7 + k * 17,
      e = 0.1 + k * 0.2;
    return V(Math.sin(yaw) * Math.cos(e) * v, Math.sin(e) * v, Math.cos(yaw) * Math.cos(e) * v);
  };
  aim(ctx, {
    ready: near,
    from: () => t.body.p,
    solve,
    show: 0.55,
    ground: () => 0.05,
    hint: 'Pull back and let go to kick.',
    fire: (v, k) => {
      t.wake();
      t.throw(v);
      t.body.w.set(v.z, 0, -v.x).multiplyScalar(3);
      legT = 0.4;
      S.shot = performance.now();
      S.on = 30;
      ctx.hands.sound('kick', t.body.p, 0.5 + k * 0.5);
    },
  });
  (ctx.figs ??= []).push((me, dt) => {
    if (legT <= 0) return;
    legT -= dt;
    const p = P(),
      u = 1 - legT / 0.4,
      s = Math.sin(p.h),
      c = Math.cos(p.h),
      z = u < 0.35 ? (-0.45 * u) / 0.35 : -0.45 + 1.15 * Math.min(1, (u - 0.35) / 0.35),
      y = u < 0.35 ? 0.35 : 0.2 + Math.max(0, z) * 0.55;
    reach(
      me.g,
      ['t0', 'k0', 'f0'],
      V(p.x + s * z - c * 0.08, p.y + y, p.z + c * z + s * 0.08),
      Math.sin(Math.min(1, u * 1.3) * Math.PI) ** 0.5,
      V(s, 0.2, c),
    );
  });
  const gp = tw(X - 0.7, 0),
    keeper = person({
      at: [gp[0], 0.05, gp[1]],
      h: Math.atan2(tw(0, 0)[0] - gp[0], tw(0, 0)[1] - gp[1]),
      look: { like: 22, sex: 'm', top: 'long', topC: '#e0803a', bottom: 'shorts', shoe: 'sneaker', bag: null, hands: 'hang' },
      name: 'Wei Jie, keeper',
      hours: [15.5, 22.4],
      lines: [
        'I play keeper because my model fell on my foot.',
        'Shoot. I am emotionally prepared.',
        'Lights go off at half past ten, so score fast.',
      ],
    });
  let dive = 0,
    gone = false,
    side = 1;
  keeper.steer = (f, dt) => {
    const [a, b] = inv(t.body.p.x, t.body.p.z),
      [va, vb] = [inv(tw(0, 0)[0] + t.body.v.x, tw(0, 0)[1] + t.body.v.z)].map(([x, y]) => [x, y])[0];
    if (dive > 0) {
      dive -= dt;
      if (dive > 0.9) {
        const p = tw(X - 0.7, S.db);
        f.x += (p[0] - f.x) * Math.min(1, dt * 6);
        f.z += (p[1] - f.z) * Math.min(1, dt * 6);
      }
      return 0;
    }
    const tt = va > 3 ? (X - 0.7 - a) / va : 99,
      hit = b + vb * tt;
    if (tt < 0.55 && tt > 0 && Math.abs(hit) < 4.4 && S.shot > 0 && !gone) {
      gone = true;
      const [, fb] = inv(f.x, f.z),
        late = rand(0.3, 1.25);
      S.db = clamp(hit * 1, -3.4, 3.4);
      S.db = fb + (S.db - fb) * clamp(late * 1.05, 0, 1);
      side = Math.sign(S.db - fb) || 1;
      dive = 1.6;
      S.big = Math.abs(S.db - fb) > 0.8;
      act(f, S.big ? 'jump' : 'highfive', 1.5);
      ctx.hands.sound('thud', [f.x, 0.5, f.z], 0.5);
      return 0;
    }
    const wb = clamp(b * 0.09, -1.6, 1.6),
      q = tw(X - 0.9, wb),
      v = run(ctx, f, q[0], q[1], 2.4, dt, 0.15);
    f.h += wrap(Math.atan2(t.body.p.x - f.x, t.body.p.z - f.z) - f.h) * Math.min(1, dt * 6);
    return v;
  };
  const mates = [
    ['Arif, ESD', 41, [28, -9], ['Pass lah, pass!', 'I am open. I have been open since Term 1.']],
    ['Yong Sheng, ASD', 58, [31, 8], ['Man on! Man on!', 'I have crit tomorrow. I am here because I have crit tomorrow.']],
  ].map(([name, like, h, lines], i) => {
    const p = tw(...h),
      o = person({
        at: [p[0], 0.05, p[1]],
        look: { like, sex: 'm', top: 'tee', topC: i ? '#e9e5db' : '#3f7fae', bottom: 'shorts', shoe: 'sneaker', bag: null, hands: 'hang' },
        name,
        hours: [16.5, 22.3],
        lines,
      });
    let cool = 0;
    o.steer = (f, dt, p2) => {
      cool -= dt;
      const d = Math.hypot(t.body.p.x - f.x, t.body.p.z - f.z),
        mine = Math.hypot(t.body.p.x - p2.x, t.body.p.z - p2.z),
        [ba] = inv(t.body.p.x, t.body.p.z);
      if (S.on > 0 && d < 15 && mine > 2.2 && t.body.v.length() < 6 && !t.held && ba < X - 1 && i === (S.turn ?? 0)) {
        const v = run(ctx, f, t.body.p.x, t.body.p.z, 4.4, dt, 0.1);
        if (d < 0.7 && cool <= 0) {
          cool = 1.2;
          S.turn = 1 - i;
          const go = Math.random() < 0.7 && mine < 26 ? [p2.x + Math.sin(p2.h) * 1.5, p2.z + Math.cos(p2.h) * 1.5] : tw(X, rand(-3, 3)),
            l = Math.hypot(go[0] - f.x, go[1] - f.z) || 1,
            s = clamp(l * 0.75, 5, 15);
          t.throw([((go[0] - f.x) / l) * s, 1.4, ((go[1] - f.z) / l) * s]);
          ctx.hands.sound('kick', t.body.p, 0.5);
          if (Math.random() < 0.4) say(ctx, f, pick(['One-two!', 'To you!', 'Shoot, shoot!']), 'stand', 1);
        }
        return v || 0.01;
      }
      const [pa, pb] = inv(p2.x, p2.z),
        on = S.on > 0 && Math.hypot(p2.x - f.x, p2.z - f.z) < 40,
        q = on
          ? tw(clamp(pa + (i ? 6 : 9), -40, 42), clamp(pb + (i ? 8 : -8), -28, 28))
          : tw(h[0] + Math.sin(performance.now() / 4100 + i * 3) * 3, h[1] + Math.cos(performance.now() / 3700) * 3),
        v = run(ctx, f, q[0], q[1], on ? 3.6 : 1.4, dt, 0.9);
      if (!v) face(f, t.body.p.x, t.body.p.z, dt, 5);
      return v;
    };
    return o;
  });
  void mates;
  const bar = pill();
  let pa = 0,
    home = 0;
  ctx.update((dt, _t, p) => {
    const far = Math.hypot(p.x - t.body.p.x, p.z - t.body.p.z);
    S.on -= dt;
    if (far > 60) {
      if (S.shown) {
        S.shown = false;
        bar.off();
      }
      return;
    }
    if (S.on > 0) {
      S.shown = true;
      bar.set(`${S.goals} ${S.goals === 1 ? 'goal' : 'goals'}, ${S.saves} saved`, 'hand');
    } else if (S.shown) {
      S.shown = false;
      bar.off();
    }
    const b = t.body,
      [a, bb] = inv(b.p.x, b.p.z),
      f = keeper.body,
      api = globalThis.__leme?.api; // the keeper's hands
    if (f?.p) {
      const G = f.p.g,
        u = dive > 0 && S.big ? Math.min(1, (1.6 - dive) / 0.32) * Math.min(1, dive / 0.35) : 0;
      G.rotation.order = 'YXZ';
      if (u > 0) {
        const o = tw(0, 0),
          e = tw(0, side),
          s = Math.cos(f.h) * (e[0] - o[0]) - Math.sin(f.h) * (e[1] - o[1]);
        G.rotation.z = -Math.sign(s) * u * 1.4;
        G.position.y += Math.sin(Math.min(1, (1.6 - dive) / 0.5) * Math.PI) * 0.35 + u * 0.12;
      } else G.rotation.z = 0;
    }
    if (f?.p && b.v.lengthSq() > 9 && a > X - 1.6 && a < X - 0.2) {
      const [, fb] = inv(f.x, f.z),
        reachS = dive > 0 ? 1.15 : 0.55,
        dd = (bb - fb) * (dive > 0 ? side : 1);
      if ((dive > 0 ? dd > -0.5 && dd < reachS : Math.abs(dd) < reachS) && b.p.y < (dive > 0 ? 1.5 : 2.1)) {
        const o = tw(0, 0),
          n = tw(-1, rand(-0.9, 0.9));
        t.throw([(n[0] - o[0]) * rand(3, 6), rand(1, 3.5), (n[1] - o[1]) * rand(3, 6)]);
        ctx.hands.sound('kick', b.p, 0.8, 0.8);
        S.saves++;
        S.shot = -9;
        say(ctx, f, pick(['Not today!', 'Read you like a floor plan.', 'Hands of glue.']), dive > 0 ? 'jump' : 'laugh', 1.4);
      }
    }
    if (a > X + 0.05 && pa <= X + 0.05 && a < X + 1.8 && Math.abs(bb) < 3.66 && b.p.y < 2.44 && !t.held) {
      S.goals++;
      gone = false;
      home = 3;
      b.v.multiplyScalar(0.25);
      if (api) {
        api.sfx('good');
        api.flag('goals', (api.flag('goals') ?? 0) + 1);
        if (S.goals % 3 === 1) joy(api, 'football', { sanity: 7, energy: -2 });
        api.toast(
          pick([
            'In. The net does the thing.',
            'Goal! One crow leaves.',
            'Goal. You run three steps with your arms out, then remember who you are.',
          ]),
          2.8,
        );
      }
      if (f?.p) say(ctx, f, pick(['Wind. It was the wind.', 'Okay that one can.', 'My foot, remember?']), 'angry', 1.6);
    }
    if (b.v.lengthSq() < 4) gone = false;
    pa = a;
    if (home > 0 && (home -= dt) <= 0) {
      const q = tw(36, rand(-4, 4));
      t.set([q[0], 0.1, q[1]]);
    }
    if (!t.held && (Math.abs(a) > X + 9 || Math.abs(bb) > 40) && b.v.lengthSq() < 1 && far > 6) {
      const q = tw(30, 0);
      t.set([q[0], 0.1, q[1]]);
    }
  });
  return { t, S, inv };
}
