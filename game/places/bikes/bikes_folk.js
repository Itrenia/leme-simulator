// Other people on bicycles: a few students on the long paths by day, and Stef when she comes along.
import * as T from '../../engine/three.module.min.js';
import { makeBike } from './bikes_model.js';
import { ride, pedal, READY } from '../../body/anim_bike.js';
import { put } from './bikes_rig.js';
const { sin, cos, PI, max, min, abs, hypot, atan2, exp } = Math,
  wrap = (a) => atan2(sin(a), cos(a)),
  clamp = (v, a, b) => min(b, max(a, v));
void pedal;
/** State of somebody on a bicycle: legs, lean, wheels. go(dt, v, turn rate, wants to stop) then show(). */
export function rider(kind, colour, q) {
  const b = makeBike(kind, colour, q),
    G = b.G,
    s = { crank: READY, chain: 0, front: 0, rear: 0, lean: 0, steer: 0, foot: 1, power: 0, t: Math.random() * 40, look: 0, bell: null },
    M = new T.Matrix4(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    qt = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1),
    at = new T.Vector3();
  b.set({ stand: 0, lock: 1 });
  return {
    b,
    G,
    s,
    step(dt, v, w, x, y, z, h, pitch = 0) {
      s.t += dt;
      const k = (r) => 1 - exp(-r * dt);
      s.foot = clamp(s.foot + (v < 0.35 ? dt / 0.3 : -dt / 0.4), 0, 1);
      s.lean += (atan2(v * w, 9.8) - s.lean) * k(6);
      s.steer += (Math.atan((w * G.k.wb) / max(v, 1)) - s.steer) * k(9);
      const push = v > 0.2 && sin(s.t * 0.55 + v) > -0.62;
      s.power += ((push ? 0.35 : 0) - s.power) * k(4);
      const rate = push ? (2 * PI * v) / clamp(1.6 + v * 0.62, 2, 6.4) : 0;
      s.crank += rate * dt;
      s.chain += rate * dt * (G.chain?.rc ?? 0.088);
      if (s.foot > 0.4) {
        const d = wrap(READY - s.crank);
        s.crank += d * k(8);
      }
      s.front += (v * dt) / G.R;
      s.rear += (v * dt) / G.R;
      if (s.bell !== null && (s.bell += dt / 0.95) > 1) s.bell = null;
      const P = (s.pose = ride(G, {
        ...s,
        crank: s.crank,
        coast: 1 - s.power / 0.35,
        slow: clamp((1.5 - v) / 1.2, 0, 1) * (v > 0.1 ? 1 : 0),
      }));
      b.g.position.set(x, y, z);
      b.g.rotation.set(pitch, h, -P.lean);
      b.set({ steer: s.steer, front: s.front, rear: s.rear, crank: s.crank, chain: s.chain, feet: P.tilt, brake: [0, 0] });
      M.compose(at.set(x, y, z), qt.setFromEuler(e.set(pitch, h, 0)), one);
      return P;
    },
    sit(person, x, y, z, h) {
      person.g.position.set(x, y, z);
      person.g.rotation.set(0, h, 0);
      person.g.updateMatrix();
      return put(person, s.pose, M, 1);
    },
  };
}
/** A closed way to and fro along a line, keeping left, smoothed, only where one can really ride. */
function loop(ctx, line, off = 0.9) {
  const P = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      l = hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = 0; d < l; d += 1)
      P.push([a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, (b[0] - a[0]) / l, (b[1] - a[1]) / l]);
  }
  let best = [],
    run = [];
  const lane = (p, s) => {
    const q = { x: p[0] + p[3] * s * off, z: p[1] - p[2] * s * off },
      x = q.x,
      z = q.z;
    for (let i = 0; i < 3; i++) ctx.pushOut(q, 0, 0.5);
    return hypot(q.x - x, q.z - z) > 0.8 || ctx.heightAt(q.x, q.z, 0.3) > 0.2 ? null : [q.x, q.z];
  };
  for (const p of P) {
    const a = lane(p, 1),
      b = lane(p, -1);
    if (a && b) run.push([a, b]);
    else {
      if (run.length > best.length) best = run;
      run = [];
    }
  }
  if (run.length > best.length) best = run;
  if (best.length < 40) return null;
  best = best.slice(2, -2);
  let R = [...best.map((q) => q[0]), ...best.map((q) => q[1]).reverse()];
  const n = R.length;
  for (let k = 0; k < 14; k++)
    R = R.map((p, i) => {
      const a = R[(i + n - 1) % n],
        b = R[(i + 1) % n];
      return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25];
    });
  const c = new T.CatmullRomCurve3(
    R.filter((_, i) => i % 3 === 0).map((p) => new T.Vector3(p[0], 0, p[1])),
    true,
    'centripetal',
  );
  c.arcLengthDivisions = 700;
  return { c, len: c.getLength() };
}
export function others(ctx, PLAN, q, sound) {
  const W = PLAN.WALKS,
    w = PLAN.w,
    L = [
      [[w(110, 454), w(160, 460.5), w(258, 461.5), w(365, 463)], 0.95],
      [[w(446, 466.5), w(530, 471), w(655, 478)], 1.1],
      [W.find((k) => k.name === 'to blocks 57 and 55')?.p ?? [], 0.75],
      [W.find((k) => k.name === 'covered walk')?.p ?? [], 0.95],
    ]
      .map(([p, o]) => (p.length > 1 ? loop(ctx, p, o) : null))
      .filter(Boolean),
    R = [];
  const WHO = [
    {
      look: { like: 23, sex: 'm', top: 'tee', topC: '#e8b04a', bottom: 'shorts', bag: 'pack' },
      name: 'Wen Jie',
      kind: 'road',
      c: '#e9e6dd',
      v: 4.4,
      lines: ['On your left!', 'Hostel to studio, two minutes. Walking is nine. I measured.', 'Tyres 90 psi. My life, 20.'],
      wave: 'Cannot wave, going too fast!',
    },
    {
      look: { like: 31, sex: 'f', top: 'tee', topC: '#7fa7c9', bottom: 'slacks', bag: 'pack' },
      name: 'Nadiah',
      kind: 'fold',
      c: '#e4714e',
      v: 3.3,
      lines: [
        'It folds. It goes on the train. It also pinches your fingers.',
        'I ring the bell and nobody moves. Then I say excuse me and everybody moves.',
        'Late for nothing. Just riding.',
      ],
      wave: 'Hi! Wah, wobbly already.',
    },
    {
      look: { like: 12, sex: 'm', top: 'polo', topC: '#3f6f57', bottom: 'slacks', bag: 'sling' },
      name: 'Kai Xiang',
      kind: 'mtb',
      c: '#3b6ea5',
      v: 3.8,
      lines: [
        'There is no mountain here. I know. Do not say it.',
        'The grass behind the sports centre is the best road on campus.',
        'You ride also? The racks by block 57 always have one free.',
      ],
      wave: 'Oi! Race you to 59. After this lap.',
    },
  ].slice(0, ctx.low ? 2 : 3);
  WHO.forEach((o, i) => {
    const way = L[i % L.length];
    if (!way) return;
    let r = null,
      u = (i * 0.37 + 0.1) % 1,
      v = 0,
      h = 0,
      hPrev = null,
      wr = 0,
      gone = 0;
    const p = new T.Vector3(),
      d = new T.Vector3();
    way.c.getPointAt(u, p);
    ctx.person({
      at: [p.x, 0, p.z],
      h: 0,
      look: o.look,
      name: o.name,
      pose: 'stand',
      hours: [8.5, 19],
      lines: o.lines,
      wave: o.wave,
      bump: 'Eh! Bicycle! Bell also got!',
      steer(f, dt, P) {
        const near = hypot(P.x - f.x, P.z - f.z),
          ang = abs(wrap(atan2(P.x - f.x, P.z - f.z) - h));
        let want = f.stop > 0 ? 0 : o.v;
        way.c.getTangentAt(u, d);
        const u2 = (u + 5 / way.len) % 1;
        way.c.getTangentAt(u2, p);
        want *= 1 - 0.55 * min(1, abs(wrap(atan2(p.x, p.z) - atan2(d.x, d.z))) * 0.8);
        if (near < 7 && ang < 0.45 && !P.ride) {
          want = min(want, max(0, (near - 1.7) * 1.1));
          if (near < 6 && r && r.s.bell === null && gone <= 0) {
            r.s.bell = 0;
            sound.bell(near);
            gone = 6;
          }
        }
        gone -= dt;
        v += clamp(want - v, -4.5 * dt, 1.5 * dt);
        u = (u + (v * dt) / way.len) % 1;
        way.c.getPointAt(u, p);
        way.c.getTangentAt(u, d);
        f.x = p.x;
        f.z = p.z;
        f.y = ctx.heightAt(p.x, p.z, 0.3);
        h = atan2(d.x, d.z);
        f.h = h;
        wr += ((hPrev === null ? 0 : wrap(h - hPrev)) / max(dt, 1e-3) - wr) * min(1, dt * 7);
        hPrev = h;
        f.o.speedNow = v;
        return 0;
      },
    });
    const me = ctx.people.at(-1);
    R.push({
      me,
      show(dt, P) {
        const f = me.body,
          on = f?.p && f.p.g.visible !== false;
        if (!on) {
          if (r) r.b.g.visible = false;
          if (f && !f.p) {
            u = (u + (o.v * 0.9 * dt) / way.len) % 1;
            way.c.getPointAt(u, p);
            f.x = p.x;
            f.z = p.z;
          }
          return;
        }
        if (!r) {
          r = rider(o.kind, o.c, q);
          ctx.scene.add(r.b.g);
        }
        r.b.g.visible = true;
        const a = wrap(atan2(P.x - f.x, P.z - f.z) - h),
          close = hypot(P.x - f.x, P.z - f.z) < 6;
        r.s.look += ((close && abs(a) < 1.4 ? a * 0.85 : clamp(wr * 0.6, -0.5, 0.5)) - r.s.look) * min(1, dt * 5);
        r.step(dt, v, wr, f.x, f.y, f.z, h);
        r.sit(f.p, f.x, f.y, f.z, h);
      },
      get bike() {
        return r;
      },
    });
  });
  // ---- Stef: when she walks with you and you ride, she takes a folding bike and follows
  let stef = null,
    sr = null,
    was = null,
    trail = [],
    sv = 0,
    sh = 0,
    sw = 0;
  const S2 = {
    start(P) {
      const o = ctx.people.find((q) => q.name === 'Stef'),
        S = globalThis.__leme?.S;
      if (!o?.body || !S?.stef?.with || hypot(o.body.x - P.x, o.body.z - P.z) > 14) return;
      stef = o;
      was = o.steer;
      sh = P.h;
      sv = 0;
      trail = [[o.body.x, o.body.z]];
      sr ??= rider('fold', '#f0b7a4', q);
      if (!sr.b.g.parent) ctx.scene.add(sr.b.g);
      o.steer = (f, dt, Q) => {
        const l = trail.at(-1);
        if (hypot(Q.x - l[0], Q.z - l[1]) > 0.35) trail.push([Q.x, Q.z]);
        const gap = trail.length * 0.35,
          want = gap < 3.2 ? 0 : min(11, max(Q.v ?? 0, 1.2) + (gap - 4.4) * 0.7);
        sv += clamp(want - sv, -6 * dt, 3 * dt);
        let m = max(0, sv * dt);
        const x0 = f.x,
          z0 = f.z;
        while (m > 0 && trail.length > 1) {
          const [a, b] = trail[0],
            d = hypot(a - f.x, b - f.z);
          if (d <= m) {
            f.x = a;
            f.z = b;
            m -= d;
            trail.shift();
          } else {
            f.x += ((a - f.x) / d) * m;
            f.z += ((b - f.z) / d) * m;
            m = 0;
          }
        }
        f.y = ctx.heightAt(f.x, f.z, Q.y + 0.3);
        if (hypot(f.x - x0, f.z - z0) > 1e-4) {
          const a = trail[min(4, trail.length - 1)],
            t = atan2(a[0] - x0, a[1] - z0),
            dh = wrap(t - sh) * (1 - exp(-5 * dt));
          sh += dh;
          sw += (dh / max(dt, 1e-3) - sw) * min(1, dt * 6);
        } else sw *= 0.9;
        f.h = sh;
        return 0;
      };
    },
    stop() {
      if (!stef) return;
      const o = stef;
      stef = null;
      if (was) o.steer = was;
      else delete o.steer;
      if (sr) sr.b.g.visible = false;
      trail = [];
    },
    show(dt) {
      if (!stef) return;
      if (!globalThis.__leme?.S?.stef?.with) return S2.stop();
      const f = stef.body;
      sr.b.g.visible = !!f.p;
      if (!f.p) return;
      sr.s.look = clamp(sw * 0.5, -0.5, 0.5);
      sr.step(dt, sv, sw, f.x, f.y, f.z, sh);
      sr.sit(f.p, f.x, f.y, f.z, sh);
    },
    get on() {
      return !!stef;
    },
  };
  return { list: R, stef: S2, ways: L };
}
