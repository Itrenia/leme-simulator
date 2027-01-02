// The car, the other learners and the examiner's rules at the Ubi driving centre. No pictures here, only numbers,
// so the whole test can be driven by a robot without a screen (see makeBot, and testkit/ubi).
const hyp = Math.hypot,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Wheelbase, half the track, and how far the middle of the car is in front of the rear axle. A car's place (x, z) is the middle of its rear axle. */
export const WB = 2.54,
  HALF = 0.76,
  MID = 1.26;
/** How far the front wheels turn at full lock, in radians, at speed v. */
export const lock = (v) => 0.7 / (1 + (v / 8.5) ** 2 * 0.9);
const inPad = (p, x, z, grow = 0) => {
  const dx = x - p.x,
    dz = z - p.z;
  return Math.abs(dx * p.ux + dz * p.uz) < p.hl + grow && Math.abs(dx * p.uz - dz * p.ux) < p.hw + grow;
};

export function makeCar(W, x, z, h) {
  const C = { x, z, h, v: 0, steer: 0, gear: 1, y: 0, pitch: 0, out: -1, held: false };
  const fwd = (a = C.h) => [-Math.sin(a), -Math.cos(a)];
  const wheels = (px = C.x, pz = C.z, a = C.h) => {
    const [fx, fz] = fwd(a),
      lx = fz * HALF,
      lz = -fx * HALF;
    return [
      [px + lx, pz + lz],
      [px - lx, pz - lz],
      [px + fx * WB + lx, pz + fz * WB + lz],
      [px + fx * WB - lx, pz + fz * WB - lz],
    ];
  };
  const worst = (px, pz, a) => {
    let m = -9;
    for (const p of wheels(px, pz, a)) m = Math.max(m, W.out(p[0], p[1]));
    return m;
  };
  const gap = (px, pz, a, things) => {
    const [fx, fz] = fwd(a);
    let m = 9,
      w = null;
    for (const k of [0.12, 1.27, 2.42])
      for (const o of things) {
        const d = hyp(px + fx * k - o[0], pz + fz * k - o[1]) - 0.86 - o[2];
        if (d < m) {
          m = d;
          w = o;
        }
      }
    return [m, w];
  };
  C.out = worst(x, z, h);
  /** One step. inp: { gas 0..1, brake 0..1, steer -1..1 (1 = left), quick: a thumb, the wheel follows at once }. things: [[x, z, r, what]].
   *  Gives back what happened: [], [['strike']], [['mount']] or [['hit', what]]. */
  function step(dt, inp, things = []) {
    const ev = [],
      want = cl(inp.steer ?? 0, -1, 1),
      rate = inp.quick ? 6 : want === 0 || want * C.steer < 0 ? 3 : 2.2;
    C.steer += cl(want - C.steer, -rate * dt, rate * dt);
    const [fx, fz] = fwd(),
      d = C.steer * lock(C.v),
      yr = W.height(C.x, C.z),
      yf = W.height(C.x + fx * WB, C.z + fz * WB),
      gas = cl(inp.gas ?? 0),
      brake = cl(inp.brake ?? 0),
      top = C.gear > 0 ? 13.5 : 3.4;
    let a = (-9.81 * (yf - yr)) / WB - C.v * 0.06;
    if (gas > 0) a += C.gear * 3.2 * gas * Math.max(0, 1 - Math.abs(C.v) / top);
    else {
      if (brake < 0.05) a += C.gear * 0.9 * Math.max(0, 1 - (C.v * C.gear) / 1.4);
      if (Math.abs(C.v) > 1.6) a -= Math.sign(C.v) * 0.7;
    }
    C.held = false;
    if (brake > 0.05) {
      const dv = 8.5 * brake * dt;
      if (Math.abs(C.v) <= dv) {
        C.v = 0;
        if (Math.abs(a) < 8.5 * brake) {
          a = 0;
          C.held = true;
        }
      } else C.v -= Math.sign(C.v) * dv;
    }
    C.v += a * dt;
    const nx = C.x + fx * C.v * dt,
      nz = C.z + fz * C.v * dt,
      nh = C.h + (C.v / WB) * Math.tan(d) * dt,
      w1 = worst(nx, nz, nh);
    const g1 = things.length ? gap(nx, nz, nh, things) : [9, null],
      g0 = things.length ? gap(C.x, C.z, C.h, things)[0] : 9;
    if (g1[0] < 0 && g1[0] < g0) {
      ev.push(['hit', g1[1][3]]);
      C.v = 0;
    } else if (w1 > 0.3 && w1 > C.out) {
      if (Math.abs(C.v) > 0.25) ev.push(['mount']);
      C.v = -C.v * 0.15;
    } else {
      if (w1 > 0.04 && C.out <= 0.04) ev.push(['strike']);
      C.x = nx;
      C.z = nz;
      C.h = nh;
      C.out = w1;
    }
    C.y += ((yr + yf) / 2 - C.y) * Math.min(1, dt * 14);
    C.pitch += (Math.atan2(yf - yr, WB) - C.pitch) * Math.min(1, dt * 10);
    return ev;
  }
  return {
    C,
    step,
    fwd,
    wheels,
    body: () => {
      const [fx, fz] = fwd();
      return [0.12, 1.27, 2.42].map((k) => [C.x + fx * k, C.z + fz * k]);
    },
    centre: () => {
      const [fx, fz] = fwd();
      return [C.x + fx * MID, C.z + fz * MID];
    },
  };
}

/** The other learners: n cars that go round the main roads, keep left, wait at the lights and behind each other, and stall now and then. */
export function makeTraffic(W, n, rnd, keep) {
  const pool = W.edges.filter((e) => W.LOOP.has(e.w.id) && e.L > 14),
    cars = [];
  const lane = (w, f) => w.hw * (w.l === 4 ? 0.75 : w.l === 3 ? (f > 0 ? 0.67 : 0.5) : w.o && w.l < 2 ? 0 : 0.5) * f;
  const place = (c) => {
    const e = c.e,
      w = e.w,
      s = c.f > 0 ? w.S[e.i0] + c.s : w.S[e.i1] - c.s,
      q = W.at(w, s, lane(w, c.f));
    return [q[0], q[1], q[2] * c.f, q[3] * c.f];
  };
  for (let i = 0, tries = 0; i < n && tries < 300; tries++) {
    const e = pool[Math.floor(rnd() * pool.length)],
      f = e.w.o || rnd() < 0.5 ? 1 : -1,
      c = { e, f, s: 2 + rnd() * (e.L - 4), v: 0, cruise: 3.4 + rnd() * 1.8, jam: 0, push: 0, stall: 0, id: i },
      p = place(c);
    if (hyp(p[0] - keep[0], p[1] - keep[1]) < 32 || cars.some((o) => hyp(o.x - p[0], o.z - p[1]) < 14)) continue;
    Object.assign(c, { x: p[0], z: p[1], dx: p[2], dz: p[3], h: Math.atan2(-p[2], -p[3]) });
    cars.push(c);
    i++;
  }
  let next = 25;
  function tick(dt, t, me) {
    next -= dt;
    if (next < 0 && cars.length) {
      next = 30 + rnd() * 30;
      cars[Math.floor(rnd() * cars.length)].stall = 5 + rnd() * 3;
    }
    for (const c of cars) {
      const e = c.e;
      let vt = c.cruise,
        ai = false;
      if (e.L - c.s < 7) vt = Math.min(vt, 2.6);
      c.push = Math.max(0, c.push - dt);
      c.stall = Math.max(0, c.stall - dt);
      if (c.stall > 0) vt = 0;
      const ahead = (x, z, far, wide) => {
        const ax = x - c.x,
          az = z - c.z,
          a = ax * c.dx + az * c.dz;
        return a > 0.5 && a < far && Math.abs(ax * c.dz - az * c.dx) < wide;
      };
      c.bold = Math.max(0, (c.bold ?? 0) - dt);
      if (me.some((p) => ahead(p[0], p[1], 9, 2))) vt = 0;
      else if (!c.bold && me.some((p) => ahead(p[0], p[1], 6.5, 3.6))) {
        vt = 0;
        if (c.v < 0.1 && (c.shy = (c.shy ?? 0) + dt) > 3.5) {
          c.shy = 0;
          c.bold = 7;
        }
      } else c.shy = 0;
      /* gives way to a car beside its path, but not for ever */ if (!c.push)
        for (const o of cars)
          if (o !== c && ahead(o.x, o.z, 8, 1.9)) {
            vt = 0;
            ai = true;
          }
      for (const a of W.arms)
        if (a.w === e.w && c.dx * a.ux + c.dz * a.uz > 0.7) {
          const d = (a.x - c.x) * a.ux + (a.z - c.z) * a.uz;
          if (d > 0.3 && d < 10 && W.lamp(a.axis, t) !== 'g') vt = Math.min(vt, d < 2.8 ? 0 : 2);
        }
      c.jam = ai && c.v < 0.2 ? c.jam + dt : 0;
      if (c.jam > 9) {
        c.push = 4;
        c.jam = 0;
      }
      c.v += cl(vt - c.v, -7 * dt, 2 * dt);
      c.s += c.v * dt;
      if (c.s >= e.L) {
        const at = c.f > 0 ? e.b : e.a,
          opts = W.adj.get(at).filter((k) => k.f && k.e !== e && W.LOOP.has(k.e.w.id));
        if (opts.length) {
          const k = opts[Math.floor(rnd() * opts.length)];
          c.s -= e.L;
          c.e = k.e;
          c.f = k.f;
        } else if (!e.w.o) {
          c.f = -c.f;
          c.s = 0;
        } else c.s = e.L;
      }
      const p = place(c),
        k = Math.min(1, dt * 5);
      c.x += (p[0] - c.x) * k;
      c.z += (p[1] - c.z) * k;
      c.dx += (p[2] - c.dx) * k;
      c.dz += (p[3] - c.dz) * k;
      const L = hyp(c.dx, c.dz);
      if (L < 0.05) {
        c.dx = p[2];
        c.dz = p[3];
      } else {
        c.dx /= L;
        c.dz /= L;
      }
      c.h = Math.atan2(-c.dx, -c.dz);
    }
  }
  const things = () => {
    const o = [];
    for (const c of cars) for (const k of [-1.15, 0, 1.15]) o.push([c.x + c.dx * k, c.z + c.dz * k, 0.86, 'car']);
    return o;
  };
  return { cars, tick, things };
}

/** Somebody who crosses at a zebra when asked to: x, z, on (on the road now), moving, dir [x, z]. */
export function makeWalker(zb) {
  const nx = zb.uz,
    nz = -zb.ux,
    half = zb.w.hw + 1.7,
    T = (2 * half) / 1.25,
    K = { t: -1, side: -1, x: 0, z: 0, on: false, moving: false, dir: [nx, nz] };
  K.go = () => {
    if (K.t < 0) K.t = 0;
  };
  K.tick = (dt) => {
    if (K.t >= 0) {
      K.t += dt;
      if (K.t >= T) {
        K.t = -1;
        K.side = -K.side;
      }
    }
    const p = K.t < 0 ? K.side * half : K.side * half * (1 - (2 * K.t) / T);
    K.x = zb.x + nx * p;
    K.z = zb.z + nz * p;
    K.moving = K.t >= 0;
    K.on = K.moving && Math.abs(p) < zb.w.hw + 0.3;
    K.dir = [-nx * K.side, -nz * K.side];
  };
  K.tick(0);
  return K;
}

const SAID = {
  'Struck the kerb': [
    '"That was the kerb." He writes for a long time.',
    '"Kerb." The pen moves.',
    'A bump. He does not look up. He writes.',
  ],
  'No signal': ['"The signal is free. You may use it."', '"Other people cannot read your mind." He writes.'],
  'Too fast': ['"Thirty. This is a circuit, not the expressway."'],
  'Wrong side of the road': ['"In Singapore we keep left." He points, slowly.'],
  'Went the wrong way': ['"I said the other way." He sighs through his nose.'],
  'Needed to reverse': ['"Reversing inside the course." A small note.'],
  'Did not stop on the slope': ['"You were to stop on the slope." The pen again.'],
  'Rolled back on the slope': ['The car rolls back. He holds his clipboard a little tighter.'],
  'Slow to brake': ['"When I say stop, I mean now."'],
  'Too slow for the emergency brake': ['"I asked for thirty. That was a walk."'],
  'Took too long': ['He looks at his watch, then at you, then at his watch.'],
  'Needed extra moves': ['"That took a few tries." A small note.'],
};
const ENDS = {
  'Mounted the kerb': 'Two wheels are on the kerb. The car stops by itself: he has his own brake.',
  'Knocked a pole': 'The pole falls over, slowly. Everybody at the lot watches it.',
  'Touched another car': 'His foot is on his own brake. The other learner waves, pale.',
  'Did not stop for a person': 'He brakes for you. The auntie on the crossing looks into the car for a long time.',
  'Went through a red light': '"That was red." He says it very quietly.',
  'Did not give way at the zebra crossing': '"There was a person on the crossing." He closes the folder.',
  'Rolled back too far': 'The car rolls back a long way. He stops it himself.',
};

/** The examiner. mode 'test' (ends at an immediate failure), 'lesson' (everything is only said) or 'free' (no route, no courses).
 *  Each tick gets what the driver does and what the car reports. Read: pts, marks, fail, over, lines (things said, take them out), prog, cur, ST, sig, stop, hold, zone. */
export function makeExam(W, R, mode, car, walker, zebra) {
  const C = car.C,
    guided = mode !== 'free',
    cd = {},
    L = W.lots,
    armD = new Map(),
    pick = (a, i) => a[i % a.length];
  const X = {
    mode,
    t: 0,
    pts: 0,
    marks: [],
    fail: null,
    over: false,
    finished: false,
    prog: 0,
    cur: 0,
    sig: 0,
    stop: false,
    hold: 0,
    lines: [],
    zone: null,
    did: 0,
    still: 0,
    away: 0,
  };
  const say = (s) => {
    if (s) X.lines.push(s);
  };
  const once = (key, cool) => {
    if ((cd[key] ?? -1e9) > X.t) return false;
    cd[key] = X.t + cool;
    return true;
  };
  const mark = (n, t, key = t, cool = 3) => {
    if (X.over || !once(key, cool)) return false;
    if (t === 'No signal' && X.marks.filter((m) => m.t === t).length >= 3) {
      say('He taps the indicator stalk with his pen.');
      return false;
    }
    X.marks.push({ n, t });
    X.pts += n;
    say(SAID[t] ? pick(SAID[t], X.marks.length) : `${t}.`);
    return true;
  };
  const fail = (t) => {
    if (X.over) return;
    if (mode === 'test') {
      X.fail = t;
      X.over = true;
      X.hold = 99;
      X.marks.push({ n: 'F', t });
      say(ENDS[t] ?? `${t}.`);
    } else if (once('F' + t, 5)) {
      X.marks.push({ n: 'F', t });
      X.hold = Math.max(X.hold, 0.7);
      say(mode === 'free' ? `${t}. Nobody saw. Probably.` : `"${t}. In a test, that is the end of the test." He lets go of his brake.`);
    }
  };
  const on = (x, z, i) => R.find(x, z, R.mark[i], 1, R.mark[i + 1] - R.mark[i] + 1).s;
  const ST = (X.ST = !guided
    ? []
    : [
        {
          id: 'dir',
          s: R.mark[2],
          name: 'Directional change',
          tell: '"The lane on the left. Drive past it, reverse in until the whole car is behind the yellow line, and stop."',
        },
        {
          id: 'vert',
          s: R.mark[3],
          name: 'Vertical parking',
          tell: '"Vertical parking, on the left. Into the lane, then reverse into the lot between the poles."',
        },
        { id: 's', s: R.mark[6], end: R.mark[7], name: 'S course', tell: '"Left, into the S course. Slowly. The kerbs are not shy."' },
        {
          id: 'slope',
          s: R.mark[8] + 14,
          end: R.mark[8] + 21,
          name: 'Slope',
          tell: '"Left, onto the slope. Stop between the two yellow lines. Then move off without rolling back."',
        },
        {
          id: 'para',
          s: on(L.para.x, L.para.z, 9),
          name: 'Parallel parking',
          tell: '"Parallel parking, on the left. Stop past the lot and reverse in. Wheels inside, car straight."',
        },
        { id: 'walker', s: on(zebra.x, zebra.z, 10), name: 'Zebra crossing', tell: null },
        {
          id: 'ebrake',
          s: R.mark[13] + 20,
          end: R.mark[13] + 64,
          name: 'Emergency brake',
          tell: '"A straight road. Bring it up to 30. When I say stop, you stop."',
        },
        {
          id: 'crank',
          s: R.mark[16],
          end: R.mark[17],
          name: 'Crank course',
          tell: '"Right, into the crank course. Two corners with no manners."',
        },
        { id: 'end', s: R.L - 5, name: 'Back at the centre', tell: '"Back to the building. Stop at the end."' },
      ]);
  const done = (st, line) => {
    st.done = true;
    X.did++;
    say(line);
  };
  const park = (st, lot, tol, wh, f) => {
    const nose = f[0] * lot.nose[0] + f[1] * lot.nose[1];
    if (wh.every((p) => inPad(lot, p[0], p[1], 0.03)) && X.still > 0.5) {
      if (nose > tol) {
        const extra = Math.max(0, (st.shifts ?? 0) - 3);
        if (extra) mark(2 * Math.min(3, extra), 'Needed extra moves', 'moves' + st.id, 1);
        done(st, extra ? null : '"Hm." He ticks a box. From him, that is applause.');
      } else if (once('crooked', 7))
        say(nose < 0 ? '"The other way round. One reverses into a lot."' : '"Inside, but crooked. Straighten it."');
    }
  };

  X.tick = (dt, inp, ev) => {
    X.t += dt;
    if (X.hold > 0) X.hold -= dt;
    if (X.over) return;
    const f = car.fwd(),
      mid = car.centre(),
      wh = car.wheels(),
      fr = [C.x + f[0] * 3.2, C.z + f[1] * 3.2];
    X.still = Math.abs(C.v) < 0.06 ? X.still + dt : 0;
    for (const e of ev) {
      if (e[0] === 'strike') mark(10, 'Struck the kerb', 'kerb', 2.5);
      else if (e[0] === 'mount') fail('Mounted the kerb');
      else if (e[0] === 'hit')
        fail(e[1] === 'pole' ? 'Knocked a pole' : e[1] === 'walker' ? 'Did not stop for a person' : 'Touched another car');
    }
    // the lights: the front of the car over the line while it is red
    for (const a of W.arms) {
      const d = (a.x - fr[0]) * a.ux + (a.z - fr[1]) * a.uz,
        side = Math.abs((fr[0] - a.x) * a.uz - (fr[1] - a.z) * a.ux),
        was = armD.get(a);
      armD.set(a, d);
      if (was > 0 && d <= 0 && C.v > 0 && side < a.w.hw + 0.5 && f[0] * a.ux + f[1] * a.uz > 0.5 && W.lamp(a.axis, X.t) === 'r')
        fail('Went through a red light');
    }
    // the person on the zebra
    if (walker) {
      const dz = (zebra.x - fr[0]) * f[0] + (zebra.z - fr[1]) * f[1],
        close = hyp(mid[0] - zebra.x, mid[1] - zebra.z);
      if (!guided && close < 34 && close > 12 && C.v > 1 && once('walk', 28)) walker.go();
      if (walker.on) {
        const ax = walker.x - fr[0],
          az = walker.z - fr[1],
          a = ax * f[0] + az * f[1];
        if (C.v > 0.3 && a > -0.6 && a < 2 + C.v * 0.4 && Math.abs(ax * f[1] - az * f[0]) < 1.35) {
          X.hold = Math.max(X.hold, 1.4);
          fail('Did not stop for a person');
        } else if (close < 9 && X.zd > 0 && dz <= 0 && C.v > 0) fail('Did not give way at the zebra crossing');
      }
      X.zd = dz;
    }
    X.fast = C.v > 9.3 ? (X.fast ?? 0) + dt : 0;
    if (X.fast > 1.5) mark(4, 'Too fast', 'fast', 12);
    const n = W.near(mid[0], mid[1]);
    if (
      n.e < -0.3 &&
      n.w.k === 'road' &&
      !n.w.o &&
      n.w.l !== 3 &&
      n.w !== W.SLOPE &&
      !X.zone &&
      Math.abs(C.v) > 1 &&
      !W.discs.some((q) => hyp(q.x - mid[0], q.z - mid[1]) < q.r + 5)
    ) {
      const dir = Math.sign((f[0] * n.ux + f[1] * n.uz) * C.v) || 1;
      X.wrong = n.side * dir < -0.8 ? (X.wrong ?? 0) + dt : 0;
      if (X.wrong > 2.2) mark(4, 'Wrong side of the road', 'side', 9);
    } else X.wrong = 0;
    if (!guided) return;
    // where on the route
    let pr = R.find(mid[0], mid[1], X.prog);
    if (pr.d > 12) {
      X.lost = (X.lost ?? 0) + dt;
      if (X.lost > 4) {
        const far = R.find(mid[0], mid[1], X.prog, 10, 130);
        if (far.d < 5) pr = far;
      }
    } else X.lost = 0;
    if (pr.d < 12 && pr.s > X.prog) X.prog = pr.s;
    X.away = pr.d;
    if (mode === 'test' && X.t > 720) mark(4, 'Took too long', 'long', 1e9);
    // signals at the turns
    for (const t of R.turns) {
      if (t.off) continue;
      if (!t.done) {
        if (X.prog > t.s - 30 && X.prog < t.s - 2 && X.sig === t.dir) t.ok = true;
        if (X.prog > t.s - 1.5) {
          t.done = true;
          if (!t.ok) mark(2, 'No signal', 'sig', 0.5);
        }
      } else if (X.prog > t.s + 8) {
        t.off = true;
        if (X.sig === t.dir && !R.turns.some((u) => !u.done && u.dir === t.dir && u.s < X.prog + 30)) X.sig = 0;
      }
    }
    // the courses, one after the other
    const st = ST[X.cur];
    X.zone = null;
    if (!st) return;
    if (!st.told && X.prog > st.s - 36) {
      st.told = true;
      st.m0 = X.marks.length;
      say(st.tell);
    }
    const lot = st.id === 'dir' ? L.dir : st.id === 'vert' ? L.vert : st.id === 'para' ? L.para : null;
    if (lot && hyp(mid[0] - lot.x, mid[1] - lot.z) < 18) {
      X.zone = st.id;
      if (st.gear !== undefined && st.gear !== C.gear) st.shifts = (st.shifts ?? 0) + 1;
      st.gear = C.gear;
      if (X.away > 13) X.lost = 0;
    }
    if (st.id === 'dir') {
      const B0 = W.by['2529'].P[0],
        deep = wh.every(
          (p) =>
            (p[0] - B0[0]) * lot.ux + (p[1] - B0[1]) * lot.uz > lot.line &&
            Math.abs((p[0] - B0[0]) * lot.uz - (p[1] - B0[1]) * lot.ux) < lot.hw + 0.05,
        );
      if (deep && X.still > 0.5) {
        if (f[0] * lot.nose[0] + f[1] * lot.nose[1] > 0.85) done(st, '"Hm." He ticks a box. From him, that is applause.');
        else if (once('nose', 8)) say('"In reverse. The nose looks at the road." He waits.');
      }
    } else if (st.id === 'vert') park(st, lot, 0.975, wh, f);
    else if (st.id === 'para') park(st, lot, 0.985, wh, f);
    else if (st.id === 's' || st.id === 'crank') {
      if (X.prog > st.s + 3 && X.prog < st.end - 3 && C.gear < 0 && once('rev' + st.id, 1e9)) mark(2, 'Needed to reverse', 'r' + st.id, 1);
      if (X.prog >= st.end - 1.5)
        done(
          st,
          X.marks.length === st.m0
            ? pick(['"Clean." He almost nods.', 'Not a single kerb. He looks out of the window, a little let down.'], X.cur)
            : null,
        );
    } else if (st.id === 'slope') {
      const q = W.near(C.x + f[0] * WB, C.z + f[1] * WB, (w) => w === W.SLOPE),
        fs = q.e < 0.6 ? q.s : -1;
      if (!st.stopped) {
        if (fs > 14 && fs < 19.3 && X.still > 0.7) {
          st.stopped = true;
          st.s0 = st.low = fs;
          say('"Good. Now move off. No rolling back."');
        } else if (fs > 21.5 || X.prog > st.end + 4) {
          mark(10, 'Did not stop on the slope', 'slope', 1);
          done(st, null);
        }
      } else {
        if (fs >= 0) st.low = Math.min(st.low, fs);
        const back = st.s0 - st.low;
        if (back > 0.3 && !st.rolled) {
          st.rolled = true;
          mark(10, 'Rolled back on the slope', 'roll', 1);
        }
        if (back > 1.6) fail('Rolled back too far');
        else if (fs > 21.5) done(st, st.rolled ? null : '"No rolling. Good." He sounds surprised.');
      }
    } else if (st.id === 'walker') {
      if (!st.went && X.prog > st.s - 30 && X.prog < st.s - 6 && C.v > 0.5) {
        st.went = true;
        walker.go();
      }
      if (walker.on && X.still > 0.3) st.nice = true;
      if (X.prog > st.s + 6) done(st, st.nice ? 'The auntie lifts a hand: thank you. He writes nothing, which is good.' : null);
    } else if (st.id === 'ebrake') {
      if (!st.on) {
        if (X.prog > st.s && X.prog < st.end && C.v > 6.9) st.on = true;
        else if (X.prog >= st.end) {
          if (C.v > 1.5) {
            mark(4, 'Too slow for the emergency brake', 'slow', 1);
            st.on = true;
          } else done(st, null);
        }
        if (st.on) {
          st.t0 = X.t;
          X.stop = true;
          say('"STOP!"');
        }
      } else {
        if (st.re === undefined && (inp.brake ?? 0) > 0.5) st.re = X.t - st.t0;
        if (st.re === undefined && X.t - st.t0 > 1 && !st.late) {
          st.late = true;
          mark(10, 'Slow to brake', 'late', 1);
        }
        if (st.re === undefined && X.t - st.t0 > 2.2) X.hold = Math.max(X.hold, 1.5);
        if (X.still > 0.25) {
          X.stop = false;
          done(st, st.late ? '"Carry on."' : `"${(st.re ?? 0).toFixed(1)} seconds. Fine. Carry on."`);
        }
      }
    } else if (st.id === 'end') {
      if (X.prog > R.L - 10 && X.still > 0.6) {
        done(st, null);
        X.finished = true;
        X.over = true;
      }
    }
    if (!st.done && X.prog > (st.end ?? st.s) + 30) {
      mark(10, `Left out: ${st.name}`, 'skip' + st.id, 1);
      st.done = true;
      st.skipped = true;
      say(`"We have passed the ${st.name.toLowerCase()}." He writes for a while.`);
      X.stop = false;
    }
    if (st.done) X.cur++;
  };
  /** What the desk gets (see UBI_BRIEF.md). */
  X.result = () => ({
    mode,
    pass: mode === 'test' && X.finished && !X.fail && X.pts < 20,
    pts: X.pts,
    marks: X.marks.slice(),
    fail: X.fail,
    finished: X.finished,
    secs: Math.round(X.t),
    did: X.did,
  });
  /** What to do now, for the top of the screen. */
  X.goal = () => {
    const st = ST[X.cur];
    return st ? st.name : '';
  };
  return X;
}

/** A robot driver for the route: it follows the line, waits at red and at the zebra, and does every course by the book. For tests, and to show how it is done. */
export function makeBot(W, R, car, X, walker, seen = () => []) {
  const C = car.C,
    L = W.lots,
    Rr = WB / Math.tan(lock(1));
  let ph = null,
    jam = 0,
    wary = 0,
    block = 0;
  const laneOf = (w) => (w && w.k === 'road' && !w.o && w.l !== 3 ? w.hw * 0.5 : 0);
  const speed = (v, steer) => {
    const o = { steer, gas: 0, brake: 0 };
    if (v <= 0.01) o.brake = C.v > 1.5 ? 1 : 0.6;
    else if (C.v * C.gear > v + 0.5) o.brake = cl((C.v * C.gear - v) / 3, 0.15, 1);
    else if (C.v * C.gear < v - 0.15) o.gas = cl((v - C.v * C.gear) * 0.9, 0.2, 1);
    return o;
  };
  const aim = (tx, tz) => {
    const f = car.fwd(),
      dx = tx - C.x,
      dz = tz - C.z,
      ld = hyp(dx, dz) || 1;
    return cl(Math.atan((2 * WB * ((dx * f[1] - dz * f[0]) / ld)) / ld) / lock(C.v), -1, 1);
  };
  /** Backwards along a line through (px, pz) with the nose pointing along (nx, nz). */
  const back = (px, pz, nx, nz) => {
    const f = car.fwd(),
      psi = Math.asin(cl(nz * f[0] - nx * f[1], -1, 1)),
      eL = (C.x - px) * nz - (C.z - pz) * nx;
    return cl(2.6 * (psi - cl(0.5 * eL, -0.45, 0.45)), -1, 1);
  };
  const corners = [];
  for (let i = 1; i < R.P.length - 1; i++) {
    const a = [R.P[i][0] - R.P[i - 1][0], R.P[i][1] - R.P[i - 1][1]],
      b = [R.P[i + 1][0] - R.P[i][0], R.P[i + 1][1] - R.P[i][1]],
      la = hyp(...a),
      lb = hyp(...b),
      cr = (a[0] * b[1] - a[1] * b[0]) / (la * lb);
    if (R.W[i].k === 'c' && R.W[i + 1].k === 'c' && Math.abs(cr) > 0.8)
      corners.push({ s: R.S[i], dir: cr < 0 ? 1 : -1, out: [b[0] / lb, b[1] / lb] });
  }
  const settle = (steer) => ({ steer, gas: 0, brake: 1 }),
    ready = (steer) => Math.abs(C.steer - steer) < 0.03 && Math.abs(C.v) < 0.03;
  function follow(vmax) {
    const f = car.fwd(),
      base = R.find(C.x, C.z, X.prog, 8, 30).s,
      tight = [R.at(base + 1)[4], R.at(base + 4)[4]].some((k) => k.k === 's' || k.k === 'c'),
      turn = R.turns.some((u) => u.s > base - 2 && u.s < base + 9),
      look = tight ? 2.7 : turn ? 7 : cl(3.8 + Math.abs(C.v) * 0.9, 3.8, 9),
      q = R.at(base + look),
      off = laneOf(q[4]),
      steer = aim(q[0] + q[3] * off, q[1] - q[2] * off);
    let v = vmax;
    if (tight || [R.at(base + 7)[4]].some((k) => k.k === 's' || k.k === 'c')) v = Math.min(v, 1.7);
    for (const t of R.turns) {
      if (t.s > base - 3 && t.s < base + 12) v = Math.min(v, 1.9);
      if (!t.done && t.s - base < 26 && t.s - base > 0) X.sig = t.dir;
    }
    const fr = [C.x + f[0] * 3.2, C.z + f[1] * 3.2];
    for (const a of W.arms) {
      const d = (a.x - fr[0]) * a.ux + (a.z - fr[1]) * a.uz;
      if (
        f[0] * a.ux + f[1] * a.uz > 0.5 &&
        Math.abs((fr[0] - a.x) * a.uz - (fr[1] - a.z) * a.ux) < a.w.hw + 0.5 &&
        d > 0.2 &&
        d < 13 &&
        W.lamp(a.axis, X.t) !== 'g'
      )
        v = Math.min(v, d < 1.3 ? 0 : Math.max(0.8, d * 0.55));
    }
    const zs = X.ST.find((s) => s.id === 'walker');
    if (zs && !zs.done && walker?.moving) {
      const d = zs.s - 2 - (base + 3.2);
      if (d > 0 && d < 18) v = Math.min(v, d < 3 ? 0 : d * 0.5);
    }
    for (const k of corners)
      if (k.s - base > -1.5 && k.s - base < 4.1 && f[0] * k.out[0] + f[1] * k.out[1] < 0.99) return speed(1.2, k.dir);
    let side = false,
      front = false;
    for (const o of seen()) {
      const ax = o[0] - C.x,
        az = o[1] - C.z,
        a = ax * f[0] + az * f[1],
        l = Math.abs(ax * f[1] - az * f[0]);
      if (a > 3 && a < 10.5 && l < 1.75) {
        v = 0;
        front = true;
      } else if (a > 2.6 && a < 7.5 && l < 3.3 && wary <= 0 && W.discs.some((q) => hyp(q.x - C.x, q.z - C.z) < q.r + 6)) side = true;
    }
    if (side) {
      v = 0;
      if (C.v < 0.1 && (jam += 1 / 60) > 3) {
        jam = 0;
        wary = 6;
      }
    } else jam = 0;
    wary -= 1 / 60;
    block = front && C.v < 0.1 ? block + 1 / 60 : 0;
    if (block > 6 && !ph) {
      block = 0;
      const x0 = C.x,
        z0 = C.z,
        t0 = X.t;
      let t1 = 0;
      ph = {
        i: 0,
        steps: [
          () => {
            C.gear = -1;
            return hyp(C.x - x0, C.z - z0) > 2.4 || X.t - t0 > 6 ? null : { steer: 0, gas: 0, brake: 0 };
          },
          () => {
            C.gear = 1;
            t1 ||= X.t;
            return X.t - t1 > 5 ? null : settle(0);
          },
        ],
      }; /* nose to nose with a learner: back off a little and let him through */
    }
    const st = X.ST[X.cur];
    if (st?.id === 'slope') {
      const n = W.near(C.x + f[0] * WB, C.z + f[1] * WB, (w) => w === W.SLOPE),
        fs = n.e < 0.6 ? n.s : -1;
      if (!st.stopped && fs > 9) v = fs > 15.6 ? 0 : Math.min(v, 1.4);
      else if (st.stopped) return { steer, gas: 0.8, brake: 0 };
    }
    if (st?.id === 'ebrake' && !st.on && base > st.s - 22) v = 8.1;
    if (st?.id === 'end') v = Math.min(v, Math.max(0, (R.L - 5.5 - base) * 0.6));
    return speed(v, steer);
  }
  // The three manoeuvres, each a list of steps that give what to do and say when they are over.
  function begin(st) {
    const lot = L[st.id],
      r = R.at(st.s + 0.5).slice(2, 4);
    if (st.id === 'dir') {
      const B0 = W.by['2529'].P[0],
        left = Math.sign(lot.ux * r[1] - lot.uz * r[0]) || 1;
      return {
        st,
        i: 0,
        steps: [
          () => ((C.x - B0[0]) * r[0] + (C.z - B0[1]) * r[1] >= Rr + 0.1 ? null : follow(1.6)),
          () => {
            C.gear = -1;
            return ready(left) ? null : settle(left);
          },
          () => (lot.nose[0] * car.fwd()[0] + lot.nose[1] * car.fwd()[1] > 0.9995 ? null : { steer: left, gas: 0, brake: 0 }),
          () => {
            const fa = car.fwd(),
              depth = (C.x + fa[0] * WB - B0[0]) * lot.ux + (C.z + fa[1] * WB - B0[1]) * lot.uz;
            return st.done
              ? null
              : depth > lot.line + 1.3
                ? settle(0)
                : { steer: back(B0[0], B0[1], lot.nose[0], lot.nose[1]), gas: 0, brake: 0 };
          },
          () => {
            C.gear = 1;
            return null;
          },
        ],
      };
    }
    if (st.id === 'vert') {
      const V = W.by['2530'],
        D0 = V.P[0],
        u = [-lot.nose[1], lot.nose[0]],
        uu = (lot.x - D0[0]) * u[0] + (lot.z - D0[1]) * u[1] > 0 ? u : [-u[0], -u[1]],
        sLot = (lot.x - D0[0]) * uu[0] + (lot.z - D0[1]) * uu[1],
        left = Math.sign(-lot.nose[0] * uu[1] + lot.nose[1] * uu[0]) || 1,
        mouth = [lot.x + lot.nose[0] * lot.hl, lot.z + lot.nose[1] * lot.hl];
      const sv = () => (C.x - D0[0]) * uu[0] + (C.z - D0[1]) * uu[1];
      return {
        st,
        i: 0,
        steps: [
          () => ((C.x - D0[0]) * r[0] + (C.z - D0[1]) * r[1] > -5.4 ? null : follow(1.8)),
          () => {
            const s = sv(),
              t = cl(s + 3.2, 3, V.L + 2),
              tx = D0[0] + uu[0] * t,
              tz = D0[1] + uu[1] * t;
            X.sig = 1;
            return s >= sLot + Rr - 0.05 ? null : speed(s > sLot + Rr - 1.5 ? 0.7 : 1.5, aim(tx, tz));
          },
          () => {
            C.gear = -1;
            X.sig = 0;
            return ready(left) ? null : settle(left);
          },
          () => (lot.nose[0] * car.fwd()[0] + lot.nose[1] * car.fwd()[1] > 0.9995 ? null : { steer: left, gas: 0, brake: 0 }),
          () => {
            const depth = (mouth[0] - C.x) * lot.nose[0] + (mouth[1] - C.z) * lot.nose[1];
            return st.done
              ? null
              : depth > 2 * lot.hl - 1.25
                ? settle(0)
                : { steer: back(lot.x, lot.z, lot.nose[0], lot.nose[1]), gas: 0, brake: 0 };
          },
          () => {
            C.gear = 1;
            const depth = (mouth[0] - C.x) * lot.nose[0] + (mouth[1] - C.z) * lot.nose[1];
            return depth < 0.35 ? null : speed(1.2, 0);
          },
          () => (car.fwd()[0] * -uu[0] + car.fwd()[1] * -uu[1] > 0.96 ? null : speed(1.1, -left)),
        ],
      };
    }
    {
      const leftN = [r[1], -r[0]],
        lat = () => (C.x - lot.x) * leftN[0] + (C.z - lot.z) * leftN[1],
        al = () => (C.x - lot.x) * r[0] + (C.z - lot.z) * r[1],
        side2 = Math.sign(-lat()) || 1;
      let th = 0;
      return {
        st,
        i: 0,
        steps: [
          () => {
            const shift = Math.abs(lat());
            th = Math.acos(cl(1 - shift / (2 * Rr), -1, 1));
            return al() >= -MID + 0.1 + 2 * Rr * Math.sin(th) ? null : follow(1.6);
          },
          () => {
            C.gear = -1;
            return ready(side2) ? null : settle(side2);
          },
          () => (Math.acos(cl(car.fwd()[0] * r[0] + car.fwd()[1] * r[1], -1, 1)) >= th - 0.015 ? null : { steer: side2, gas: 0, brake: 0 }),
          () => (ready(-side2) ? null : settle(-side2)),
          () => (Math.acos(cl(car.fwd()[0] * r[0] + car.fwd()[1] * r[1], -1, 1)) < 0.02 ? null : { steer: -side2, gas: 0, brake: 0 }),
          () => (st.done ? null : settle(0)),
          () => {
            C.gear = -1;
            return al() < -1.95 ? null : { steer: 0, gas: 0, brake: 0 };
          },
          () => {
            C.gear = 1;
            return ready(-side2) ? null : settle(-side2);
          },
          () => (Math.acos(cl(car.fwd()[0] * r[0] + car.fwd()[1] * r[1], -1, 1)) > 0.5 ? null : speed(1, -side2)),
          () => (Math.abs(lat()) > 2.1 ? null : speed(1, 0)),
        ],
      };
    }
  }
  /** What the robot does in this moment: { steer, gas, brake }. */
  function tick() {
    if (X.over || X.hold > 0 || X.stop) return { steer: 0, gas: 0, brake: 1 };
    const st = X.ST[X.cur];
    if (!ph && st && !st.done && L[st.id] && X.prog > st.s - 14) ph = begin(st);
    while (ph) {
      const o = ph.steps[ph.i]();
      if (o) return o;
      if (++ph.i >= ph.steps.length) ph = null;
    }
    return follow(5.4);
  }
  return {
    tick,
    get busy() {
      return !!ph;
    },
  };
}
