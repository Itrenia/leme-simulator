// Fab Lab: machines one works with by hand. Common parts (stations, motors, chips, dust, safety, emergency stop) and the toys of level 1.
// The toys of level 2 are in fablab_work2.js. Frames: a station has its own metres, x right, z towards the person in front, y from the floor.
import { Build, LOW, canvas, clamp } from '../../engine/kit.js';
import { MAT, COL, pen } from './fablab_kit.js';
import { wheel } from './fablab_mach.js';
import { level2 } from './fablab_work2.js';
const PI = Math.PI,
  HI = !LOW,
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  rnd = (a, b) => a + Math.random() * (b - a);

export async function work(L) {
  const { ctx, T, G, U, W, r0, Y2, g1, g2, cells } = L,
    low = ctx.low,
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const ticks = [],
    stations = [];
  let A = null,
    P0 = { x: 0, y: 0, z: 0 },
    clock = 0;
  const sound = (n, at, loud = 0.6, pitch = 1) => ctx.hands?.sound?.(n, at, loud, pitch);
  /** Callbacks of handled things: remembers the api for later. */
  const on = (o) =>
    Object.fromEntries(
      Object.entries(o).map(([k, f]) => [
        k,
        (...a) => {
          const q = a[a.length - 1];
          if (q?.toast) A = q;
          return f(...a);
        },
      ]),
    );
  const toast = (t, s = 3.6) => A?.toast(t, s),
    S = () => A?.S,
    day = () => L.day(A.S),
    F = (k, v) => A?.flag('fab_' + k, v),
    once = (k) => {
      if (F(k) === day()) return false;
      F(k, day());
      return true;
    };
  /** Somebody of the lab says it, over the head if near, else as a message. */
  const say = (who, text, pose = 'talk', t = 2.4) => {
    if (!A) return;
    pose = { thumbs: 'laugh', clap: 'laugh', facepalm: 'startled' }[pose] ?? 'talk';
    if (!A.say?.(who, text, pose, t)) A.toast(`${who}: ${text}`, 4);
  };

  // ---------------------------------------------------------------- station: a group in a room, gone from the picture when far away
  function station(K, x, z, r = 0, near = low ? 8.5 : 15) {
    const g = new T.Group(),
      c = Math.cos(r),
      s = Math.sin(r),
      loc = (a, b) => [x + c * a + s * b, z - s * a + c * b];
    g.position.set(x, 0, z);
    g.rotation.y = r;
    (K === G ? g1 : g2).add(g);
    const [X, Z] = W(x, z);
    const q = {
      g,
      x,
      z,
      r,
      K,
      X,
      Z,
      near,
      yaw: r0 + r,
      loc,
      w: (a, y, b) => {
        const [m, n] = W(...loc(a, b));
        return [m, K.y + y, n];
      },
      add(m, a = 0, y = 0, b = 0, ry = 0, rx = 0, rz = 0) {
        m.position.set(a, y, b);
        m.rotation.set(rx, ry, rz, 'YXZ');
        g.add(m);
        return m;
      },
      solid: (a, b, w, d, y0, y1, cam = false) => {
        const [m, n] = W(...loc(a, b));
        return ctx.rbox(m, n, w, d, r0 + r, K.y + y0, K.y + y1, cam);
      },
      thing: (mesh, a, y, b, ry, o) =>
        ctx.thing({
          mesh,
          at: q.w(a, y, b),
          r: q.yaw + ry,
          ...o,
          on: o.on && on(o.on),
          use:
            o.use &&
            ((api, t) => {
              A = api;
              return o.use(api, t);
            }),
        }),
      slot: (a, y, b, o) => ctx.slot({ at: q.w(a, y, b), ...o, on: o.on && on(o.on) }),
      get here() {
        return Math.hypot(P0.x - X, P0.z - Z) < 5 && Math.abs(P0.y - K.y) < 2;
      },
    };
    stations.push(q);
    return q;
  }
  const hinge = (m, o) => ctx.hinge({ mesh: m, ...o, on: o.on && on(o.on) }),
    slider = (m, o) => ctx.slider({ mesh: m, ...o, on: o.on && on(o.on) }),
    knob = (m, o) => ctx.knob({ mesh: m, ...o, on: o.on && on(o.on) }),
    button = (m, o) => ctx.button({ mesh: m, ...o, on: o.on && on(o.on) });
  const p = () => pen(cells);

  // ---------------------------------------------------------------- chips, sparks, water, crumbs: one draw call
  const NC = low ? 40 : 130,
    chipM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.7 }), NC),
    chipL = [];
  chipM.frustumCulled = false;
  chipM.visible = false;
  chipM.userData.live = true;
  ctx.scene.add(chipM);
  const m4 = new T.Matrix4(),
    q4 = new T.Quaternion(),
    e4 = new T.Euler(),
    c4 = new T.Color();
  /** at = world. o: { v: [x, y, z], s: size, spread, g: gravity, life } */
  function chips(at, color, n = 1, o = {}) {
    for (let i = 0; i < (low ? Math.ceil(n / 2) : n); i++) {
      if (chipL.length >= NC) chipL.shift();
      const k = o.spread ?? 1,
        v = o.v ?? [0, 0.8, 0];
      chipL.push({
        x: at[0],
        y: at[1],
        z: at[2],
        vx: v[0] + rnd(-0.6, 0.6) * k,
        vy: v[1] + rnd(0, 0.9) * k,
        vz: v[2] + rnd(-0.6, 0.6) * k,
        s: (o.s ?? 0.006) * rnd(0.6, 1.5),
        c: Array.isArray(color) ? pick(color) : color,
        g: o.g ?? 9,
        t: o.life ?? rnd(0.7, 1.4),
        f: o.floor ?? at[1] - 1,
        r: rnd(0, 6),
        l: o.l ?? 1,
      });
    }
  }
  ticks.push((dt) => {
    if (!chipL.length) {
      chipM.visible = false;
      return;
    }
    let n = 0;
    for (let i = chipL.length - 1; i >= 0; i--) {
      const c = chipL[i];
      c.t -= dt;
      if (c.t <= 0) {
        chipL.splice(i, 1);
        continue;
      }
      c.vy -= c.g * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y < c.f + 0.004) {
        c.y = c.f + 0.004;
        c.vx = c.vz = c.vy = 0;
      }
    }
    for (const c of chipL) {
      const s = c.s * Math.min(1, c.t * 4);
      m4.compose(V(c.x, c.y, c.z), q4.setFromEuler(e4.set(c.r + c.t * 7, c.r * 2, 0)), V(s, s * 0.4, s * c.l));
      chipM.setMatrixAt(n, m4);
      chipM.setColorAt(n++, c4.set(c.c));
    }
    chipM.count = n;
    chipM.visible = n > 0;
    chipM.instanceMatrix.needsUpdate = true;
    chipM.instanceColor.needsUpdate = true;
  });

  // ---------------------------------------------------------------- power: emergency stops and motors
  const power = { [0]: true, [Y2]: true },
    trips = [],
    stops = [];
  /** A motor with weight: v runs up and down. load = how hard it works just now (0..1). */
  function motor(K, at, o = {}) {
    const m = {
      on: false,
      v: 0,
      load: 0,
      a: 0,
      n: 0,
      o,
      at,
      K,
      stop() {
        if (m.on) {
          m.on = false;
          o.off?.();
        }
      },
    };
    trips.push(m);
    ticks.push((dt) => {
      const t = m.on && power[K.y] ? 1 : 0;
      m.v += clamp(t - m.v, -dt * (o.down ?? 0.9), dt * (o.up ?? 1.6));
      if (m.v < 0.002) {
        m.v = 0;
        m.load = 0;
        return;
      }
      m.a += dt * m.v * (o.speed ?? 30);
      if ((m.n -= dt) < 0) {
        m.n = 0.075;
        sound('roll', at, (o.loud ?? 0.45) * m.v, (o.pitch ?? 2.2) * (0.35 + 0.65 * m.v) * (1 - m.load * 0.16));
        if (m.load > 0.05) sound(o.work ?? 'scrape', at, 0.25 + m.load * 0.6, (o.workPitch ?? 1.6) * (1 - m.load * 0.25));
      }
      m.load = Math.max(0, m.load - dt * 5);
    });
    return m;
  }
  const sighs = {
    0: [
      'Uncle Seng',
      [
        'Who pressed? ...Okay. Everything stops. That is what it is for. *sigh*',
        'Again. My band saw was in the middle of a sentence.',
        'This button is for fire and fingers. Which one is it?',
        'I am adding you to the training slides.',
      ],
    ],
    [Y2]: [
      'Farhan',
      [
        'Who pressed? Six machines. Six! *sigh* Twist it back.',
        'Cheryl had two minutes left. Two. You tell her.',
        'It is a good button. It is not a hobby.',
        'I will fill in the form. I have them pre-filled now.',
      ],
    ],
  };
  function estop(K) {
    if (!power[K.y]) return;
    power[K.y] = false;
    for (const m of trips) if (m.K === K) m.stop();
    L.halt = { ...(L.halt ?? {}), [K.y]: true };
    const at = [P0.x, P0.y + 1.2, P0.z];
    sound('clack', at, 1, 0.5);
    sound('thud', at, 0.8, 0.8);
    for (let i = 0; i < 5; i++) setTimeout(() => sound('roll', at, 0.6 - i * 0.1, 2 - i * 0.35), i * 160);
    if (!A) return;
    A.sfx('bad');
    const danger = level.danger?.(K),
      n = (F('stops') ?? 0) + 1;
    F('stops', n);
    setTimeout(() => {
      const [who, l] = sighs[K.y];
      if (danger) {
        say(who, 'Good. That is exactly when one presses it.', 'thumbs');
        A.fx({ sanity: 3 });
      } else {
        say(who, l[Math.min(l.length - 1, n - 1)], 'facepalm', 3);
        if (n < 6) A.fx({ sanity: -2 });
      }
    }, 900);
  }
  function restore(K) {
    if (power[K.y]) return;
    power[K.y] = true;
    L.halt[K.y] = false;
    for (const s of stops) if (s.K === K) s.h.set(0);
    sound('latch', [P0.x, P0.y + 1.2, P0.z], 0.8);
    toast('Twisted back. The machines wake up one by one.');
  }
  const level = { danger: null };
  /** Red mushroom in a yellow box. at the wall, looks along +z of the station. */
  function stopButton(q, a, y, b, o = {}) {
    if (!o.bare)
      q.add(
        p()
          .rb(COL.yellow, 0, -0.07, 0.03, 0.14, 0.14, 0.06, 0.01)
          .rod('#2b2d2f', 0, 0, 0.066, 0.042, 0.012, 'z', 24)
          .pic('estop', 0, 0.12, 0.012, 0.22, 0.08)
          .box('#f4f4f0', 0, 0.08, 0.005, 0.24, 0.085, 0.008)
          .pic('reset', 0, -0.105, 0.012, 0.13, 0.05)
          .mesh(),
        a,
        y,
        b,
      );
    const m = p()
      .rod('#8a1d15', 0, 0, 0.01, 0.018, 0.03, 'z', 16)
      .lathe(
        COL.red,
        [
          [0.02, 0],
          [0.036, 0.004],
          [0.039, 0.016],
          [0.03, 0.026],
          [0, 0.03],
        ],
        0,
        0.005,
        0.022,
        { rx: PI / 2 },
      )
      .mesh();
    q.add(m, a, y, b + (o.bare ? 0 : 0.066));
    const h = button(m, {
      axis: '-z',
      travel: 0.014,
      toggle: true,
      name: 'Emergency stop',
      verb: () => (power[q.K.y] ? 'hit' : 'twist back'),
      sound: 'clack',
      pitch: 0.6,
      on: {
        change: (v) => {
          v ? estop(q.K) : restore(q.K);
        },
      },
    });
    stops.push({ K: q.K, h });
    return h;
  }

  // ---------------------------------------------------------------- safety: training once, goggles every day
  const has = () => F('gog') === day(),
    trained = () => !!F('trained');
  /** Asks the interlock. need: 'card' | 'goggles'. Says what is missing. */
  function ready(who, card = true) {
    if (!A) return false;
    if (card && !trained()) {
      A.sfx('bad');
      say(
        who,
        pick([
          'No green card, no machine. Four small things at the entrance table, then come.',
          'The machine asks me who you are. I also do not know. Training, by the entrance.',
        ]),
        'shake',
        3,
      );
      return false;
    }
    if (!has()) {
      A.sfx('bad');
      say(who, pick(['Goggles. The hook is right there.', 'You have two eyes, I count. You want to keep two? Goggles.']), 'point', 3);
      return false;
    }
    return true;
  }
  const gogGeo = () => {
    const b = new Build();
    b.surface('plastic');
    const n = HI ? 26 : 8;
    for (const s of [-1, 1])
      b.lathe(
        '#2b3236',
        [
          [0.026, -0.012],
          [0.036, -0.012],
          [0.038, 0.0],
          [0.034, 0.014],
          [0.028, 0.014],
        ],
        s * 0.038,
        0.045,
        0,
        { rx: PI / 2, ry: s * 0.18, seg: n },
      );
    b.surface('glass');
    for (const s of [-1, 1])
      b.lathe(
        '#a9d9ea',
        [
          [0, 0.016],
          [0.02, 0.014],
          [0.03, 0.008],
        ],
        s * 0.038,
        0.045,
        0.001,
        { rx: PI / 2, ry: s * 0.18, seg: n },
      );
    b.surface('fabric');
    b.box('#2b3236', 0, 0.041, 0.006, 0.016, 0.01, 0.014);
    b.tube(
      '#c2352b',
      [
        [-0.075, 0.045, -0.004],
        [-0.088, 0.044, -0.05],
        [-0.05, 0.03, -0.11],
        [0, 0.022, -0.125],
        [0.05, 0.03, -0.11],
        [0.088, 0.044, -0.05],
        [0.075, 0.045, -0.004],
      ],
      0.006,
      { steps: HI ? 28 : 10 },
    );
    return b;
  };
  const wear = (t) => {
    sound('rubber', t.at, 0.5, 1.4);
    const first = F('gog') !== day();
    F('gog', day());
    A.sfx('ok');
    if (first) {
      A.fx({ sanity: 1 });
      toast(
        pick([
          'Goggles on. Instant engineer.',
          'Goggles on. You see most of the room.',
          'Goggles on. They leave a mark that says "maker".',
        ]),
      );
    } else toast('A second pair. For the back of your head.');
    setTimeout(() => {
      t.goHome();
      step('gog');
    }, 430);
  };
  const gogOpt = { kind: 'goggles', name: 'Goggles', mass: 0.12, stuff: 'plastic', verb: 'put on', on: { grab: wear } };
  /** A hook with a pair of goggles, looks along +z. */
  function hook(q, a, y, b) {
    q.add(
      p()
        .rb('#f0f0ec', 0, 0.02, 0.006, 0.26, 0.17, 0.01, 0.006)
        .pic('goga', 0, 0.155, 0.0125, 0.22, 0.05)
        .bar('#c9ced0', [0, 0.1, 0.01], [0, 0.1, 0.05], 0.006)
        .ball('#c9ced0', 0, 0.105, 0.052, 0.009)
        .mesh(),
      a,
      y,
      b,
    );
    q.thing(gogGeo().mesh(MAT.main), a, y + 0.035, b + 0.05, 0, { ...gogOpt, stays: true });
  }

  // ---------------------------------------------------------------- orange marker that shows what comes next
  const mark = new T.Mesh(new T.ConeGeometry(0.028, 0.07, HI ? 24 : 8), new T.MeshBasicMaterial({ color: '#f0722c', toneMapped: false }));
  mark.rotation.x = PI;
  mark.visible = false;
  mark.userData.live = true;
  ctx.scene.add(mark);
  let markAt = null,
    markT = 0;
  const guide = (at, t = 14) => {
    markAt = at;
    markT = t;
  };
  ticks.push((dt) => {
    markT -= dt;
    mark.visible = !!markAt && markT > 0 && Math.hypot(markAt[0] - P0.x, markAt[2] - P0.z) < 6;
    if (mark.visible) mark.position.set(markAt[0], markAt[1] + 0.12 + Math.sin(clock * 5) * 0.018, markAt[2]);
  });

  const view = (q, a, b, to, o = {}) => views.push({ q, at: q.w(a, 0, b), to: q.w(...to), r: o.r ?? 0.72, eye: o.eye ?? 1.62 });
  const X = {
    L,
    ctx,
    T,
    G,
    U,
    W,
    r0,
    Y2,
    low,
    V,
    MAT,
    COL,
    pen: p,
    station,
    view,
    hinge,
    slider,
    knob,
    button,
    on,
    ticks,
    chips,
    motor,
    power,
    stopButton,
    estop,
    ready,
    trained,
    has,
    hook,
    guide,
    sound,
    toast,
    say,
    F,
    once,
    day,
    S,
    level,
    wheel,
    pick,
    rnd,
    clamp,
    canvas,
    Build,
    HI,
    get A() {
      return A;
    },
    set A(v) {
      A = v;
    },
    get P() {
      return P0;
    },
    get clock() {
      return clock;
    },
    near: (at, r) => Math.hypot(P0.x - at[0], P0.z - at[2]) < r && Math.abs(P0.y + 1 - at[1]) < 2.5,
  };

  // ---------------------------------------------------------------- standing still at a machine: the camera goes where the eyes are, so that nobody's back is in the way
  const views = [],
    LK = { k: 0, v: null, t: 0, to: V(), p: V(), yaw: 0 },
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /** Somebody who stands near (a, b) of the station looks at to = [x, y, z]. */
  ctx.look = (cam, dt, me) => {
    const P = P0;
    let v = null;
    if (g1.visible || g2.visible) {
      let bd = 9;
      const yaw = ctx.eye?.yaw ?? P.h ?? 0;
      for (const c of views) {
        const d = Math.hypot(P.x - c.at[0], P.z - c.at[2]);
        if (d > c.r || d > bd || Math.abs(P.y - c.at[1]) > 0.6) continue;
        if (Math.abs(wrap(Math.atan2(c.to[0] - P.x, c.to[2] - P.z) - yaw)) > 0.85) continue;
        bd = d;
        v = c;
      }
    }
    const still = v && (P.v ?? 0) < 0.12 && !ctx.hands?.seat && !P.air;
    LK.t = still ? LK.t + dt : 0;
    if (v && v !== LK.v && LK.k < 0.05) {
      LK.v = v;
      LK.to.set(...v.to);
    }
    if (still && v) LK.v = v;
    const on2 = LK.t > 0.35;
    LK.k = clamp(LK.k + (on2 ? dt * 2.6 : -dt * 4), 0, 1);
    if (LK.k <= 0 || !LK.v) return;
    const c = LK.v,
      k = LK.k * LK.k * (3 - 2 * LK.k),
      ax = c.to[0] - P.x,
      az = c.to[2] - P.z,
      l = Math.hypot(ax, az) || 1;
    LK.p.set(P.x + (ax / l) * 0.16, P.y + c.eye, P.z + (az / l) * 0.16);
    LK.to.x += (c.to[0] - LK.to.x) * Math.min(1, dt * 7);
    LK.to.y += (c.to[1] - LK.to.y) * Math.min(1, dt * 7);
    LK.to.z += (c.to[2] - LK.to.z) * Math.min(1, dt * 7);
    const d = V().copy(LK.to).sub(LK.p),
      turn = wrap((ctx.eye?.yaw ?? 0) - Math.atan2(ax, az)) * 0.75,
      up = ((ctx.eye?.pitch ?? 0.25) - 0.25) * 0.9,
      r = Math.hypot(d.x, d.z),
      h = Math.atan2(d.x, d.z) + turn,
      e = clamp(Math.atan2(d.y, r) - up, -1.35, 0.6),
      L3 = d.length(),
      look = V(LK.p.x + Math.sin(h) * Math.cos(e) * L3, LK.p.y + Math.sin(e) * L3, LK.p.z + Math.cos(h) * Math.cos(e) * L3),
      dir = V();
    cam.getWorldDirection(dir).multiplyScalar(2).add(cam.position);
    cam.position.lerp(LK.p, k);
    cam.lookAt(dir.lerp(look, k));
    if (k > 0.55) me.visible = false;
  };

  // ================================================================ the training table: four small things, once
  const tq = station(G, 11.72, -6.3, -PI / 2),
    did = {};
  let step = () => {};
  {
    const b = p();
    b.rb('#d9cdb4', 0, 0.8, 0, 1.7, 0.035, 0.62, 0.01).box('#9ea5a8', 0, 0.76, 0, 1.58, 0.04, 0.5);
    for (const a of [-1, 1]) for (const c of [-1, 1]) b.cyl('#9ea5a8', a * 0.76, 0, c * 0.23, 0.02, 0.76);
    b.rb('#5a4ba6', 0, 1.18, -0.29, 1.7, 0.32, 0.02, 0.008)
      .box('#9ea5a8', -0.7, 0.83, -0.29, 0.03, 0.36, 0.02)
      .box('#9ea5a8', 0.7, 0.83, -0.29, 0.03, 0.36, 0.02);
    // the stop drill: a painted wheel on a motor
    b.rb('#3a4042', 0.5, 0.835, -0.1, 0.34, 0.09, 0.22, 0.015)
      .rb('#3a4042', 0.5, 0.92, -0.16, 0.09, 0.2, 0.09, 0.02)
      .rb(COL.yellow, 0.5, 0.835, 0.16, 0.13, 0.05, 0.11, 0.01);
    b.rb('#cfd3d3', -0.55, 0.835, 0.0, 0.3, 0.012, 0.42, 0.006);
    tq.add(b.mesh());
    tq.solid(0, 0, 1.7, 0.62, 0, 0.836);
    const bin = p();
    bin.lathe(
      '#c2352b',
      [
        [0.075, 0],
        [0.09, 0.15],
        [0.096, 0.15],
        [0.096, 0.158],
        [0.086, 0.158],
        [0.07, 0.006],
        [0, 0.006],
      ],
      0,
      0,
      0,
    );
    tq.add(bin.mesh(), 0.12, 0.836, 0.08);
    const plate = canvas(512, 96, (g) => {
        g.fillStyle = '#5a4ba6';
        g.fillRect(0, 0, 512, 96);
        g.fillStyle = '#fff';
        g.font = '800 34px Archivo, Arial';
        g.textBaseline = 'middle';
        g.fillText('Safety training: 4 small things', 16, 27);
        g.font = '600 20px Archivo, Arial';
        g.fillStyle = '#d6f0dc';
        g.fillText('1 Shoes: lockers   2 Goggles   3 Bin the PVC   4 Stop the wheel', 16, 68, 480);
      }),
      board = new T.Mesh(new T.PlaneGeometry(1.62, 0.3), new T.MeshBasicMaterial({ map: plate, color: '#e4e4e4' }));
    tq.add(board, 0, 1.34, -0.278);
    const lamps = new T.InstancedMesh(
      new T.SphereGeometry(0.022, HI ? 20 : 8, HI ? 12 : 6),
      new T.MeshBasicMaterial({ toneMapped: false }),
      4,
    );
    [0, 1, 2, 3].forEach((i) => {
      lamps.setMatrixAt(i, m4.makeTranslation(-0.6 + i * 0.4, 1.505, -0.285));
      lamps.setColorAt(i, c4.set('#5b2620'));
    });
    tq.g.add(lamps);
    const light = () => {
      ['shoes', 'gog', 'tile', 'stop'].forEach((k, i) => lamps.setColorAt(i, c4.set(did[k] || L.isTrained ? '#46e07a' : '#5b2620')));
      lamps.instanceColor.needsUpdate = true;
    };
    step = (k) => {
      if (!A || L.isTrained || trained()) {
        L.isTrained = trained();
        light();
        return;
      }
      if (did[k]) return;
      did[k] = true;
      light();
      const n = Object.keys(did).length;
      if (n < 4) {
        A.sfx('ok');
        toast(
          `${n} of 4. ${{ shoes: 'Covered shoes. They have been to more crits than you.', gog: 'Eyes covered.', tile: 'Right, PVC. It makes chlorine, and paperwork.', stop: 'Stopped in time. That is the whole skill.' }[k]}`,
          3.4,
        );
      } else {
        F('trained', 1);
        L.isTrained = true;
        light();
        A.sfx('perfect');
        A.fx({ sanity: 6 });
        A.pass(10, false);
        toast('Training done, once and for all. The green card is yours.', 4.5);
        card.goHome?.();
        setTimeout(() => say('Uncle Seng', 'I saw. Not bad. Now touch nothing for one minute.', 'thumbs', 3), 1500);
      }
    };
    const card = tq.thing(
      p()
        .rb('#2f9e58', 0, 0, 0, 0.09, 0.004, 0.06, 0.002)
        .box('#f4f4ef', -0.022, 0.004, 0, 0.03, 0.001, 0.035)
        .box('#d6f0dc', 0.018, 0.004, -0.008, 0.04, 0.001, 0.006)
        .box('#d6f0dc', 0.018, 0.004, 0.006, 0.03, 0.001, 0.006)
        .mesh(),
      -0.18,
      0.836,
      0.2,
      0.3,
      {
        kind: 'card',
        name: 'Green card',
        mass: 0.02,
        stuff: 'plastic',
        on: {
          grab: () =>
            toast(
              trained()
                ? 'Your card. The photo is from orientation week. Terrible.'
                : 'Somebody else is on it. You need your own: do the four things.',
            ),
        },
      },
    );
    // four sample tiles: one of them is PVC
    [
      ['Plywood', '#c9a26b', 'plywood'],
      ['Acrylic', '#8fd0e0', 'glass'],
      ['PVC', '#e9e9e4', 'plastic'],
      ['MDF', '#a9835a', 'paper'],
    ].forEach(([n, c, s], i) => {
      const m = new Build()
        .surface(s)
        .rbox(c, 0, 0, 0, 0.085, 0.012, 0.085, 0.003)
        .surface('paper')
        .box('#fbfaf5', 0, 0.012, 0.018, 0.06, 0.0008, 0.022)
        .mesh(MAT.main);
      const cv = canvas(128, 48, (g) => {
          g.fillStyle = '#fbfaf5';
          g.fillRect(0, 0, 128, 48);
          g.fillStyle = '#22282b';
          g.font = `800 ${n.length > 5 ? 26 : 32}px Archivo, Arial`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(n, 64, 26);
        }),
        lab = new T.Mesh(new T.PlaneGeometry(0.066, 0.025), new T.MeshStandardMaterial({ map: cv, roughness: 0.9 }));
      lab.rotation.x = -PI / 2;
      lab.position.set(0, 0.0132, 0.018);
      m.add(lab);
      tq.thing(m, -0.62 + (i % 2) * 0.14, 0.848, -0.1 + (i >> 1) * 0.17, 0, {
        kind: 'tile',
        name: n,
        mass: 0.08,
        stuff: i === 1 || i === 2 ? 'plastic' : 'wood',
      });
    });
    tq.slot(0.12, 0.85, 0.08, {
      r: 0.16,
      accepts: 'tile',
      name: 'Never in the laser',
      on: {
        put: (t) => {
          if (t.name === 'PVC') {
            step('tile');
          } else {
            A.sfx('bad');
            toast(`${t.name} is fine in the laser. Which one makes poison gas?`);
            setTimeout(() => t.throw([rnd(-0.5, 0.5), 2, 0.9]), 350);
          }
        },
      },
    });
    {
      const s = p();
      s.box('#f4f4f0', 0, -0.03, 0, 0.17, 0.06, 0.004).pic('never', 0, 0, 0.003, 0.165, 0.056);
      tq.add(s.mesh(), 0.12, 0.95, 0.182);
    }
    // the wheel: starts by itself with a green button, one has three seconds
    const disc = p();
    disc.rod('#f0f0ec', 0, 0, 0, 0.13, 0.02, 'z', 48);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.0472;
      disc.box(i % 2 ? '#c2352b' : '#f2cf1d', Math.cos(a) * 0.075, Math.sin(a) * 0.075 - 0.02, 0.011, 0.05, 0.04, 0.003, 0, 0, a);
    }
    disc.rod('#2b2d2f', 0, 0, 0.014, 0.025, 0.02, 'z', 20);
    const dm = tq.add(disc.mesh(), 0.5, 1.07, -0.09),
      mo = motor(G, tq.w(0.5, 1, 0), { speed: 24, pitch: 2.6, down: 2.4 });
    let left = 0;
    ticks.push((dt) => {
      dm.rotation.z = -mo.a;
      if (left > 0 && (left -= dt) <= 0) {
        mo.on = false;
        A?.sfx('bad');
        toast("Too slow. Somebody's sleeve would be gone. Only the sleeve. Again.");
      }
    });
    button(tq.add(p().rod('#2f9e58', 0, 0, 0.008, 0.017, 0.016, 'z', 20).mesh(), 0.41, 0.885, 0.011), {
      axis: '-z',
      name: 'Start the wheel',
      on: {
        press: () => {
          mo.on = true;
          left = 3.4;
          toast('It spins. The big red one, now!', 2);
        },
      },
    });
    button(
      tq.add(
        p()
          .lathe(
            COL.red,
            [
              [0.016, 0],
              [0.018, 0.02],
              [0.038, 0.022],
              [0.042, 0.034],
              [0.03, 0.046],
              [0, 0.05],
            ],
            0,
            0,
            0,
          )
          .mesh(),
        0.5,
        0.885,
        0.16,
      ),
      {
        axis: '-y',
        travel: 0.012,
        name: 'Stop',
        verb: 'hit',
        sound: 'clack',
        pitch: 0.6,
        on: {
          press: () => {
            if (mo.on) {
              mo.on = false;
              left = 0;
              step('stop');
            } else toast('Good reflex. Nothing was spinning.');
          },
        },
      },
    );
    light();
    X.light = light;
  }
  X.step = (k) => step(k);
  view(tq, 0, 1.05, [0, 1.0, 0.0], { r: 0.8 });

  // ---------------------------------------------------------------- goggles on their board, all real
  {
    const n = L.gogAt.length,
      im = new T.InstancedMesh(gogGeo().geo(true), MAT.main, n),
      o = new T.Object3D();
    L.gogAt.forEach(([x, y, z], i) => {
      o.position.set(x, y, z);
      o.rotation.y = -PI / 2 + (((i * 7) % 5) - 2) * 0.05;
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.computeBoundingSphere();
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);
    g1.add(im);
    for (let i = 0; i < n; i++) ctx.thing({ mesh: im, index: i, ...gogOpt, stays: true, on: on(gogOpt.on) });
  }

  // ---------------------------------------------------------------- locker: a door that swings, slippers out, loan shoes in
  {
    const k = L.G.locker,
      q = station(G, k.p.x, k.p.z, k.r),
      d = p();
    d.rb('#d9dcdb', 0.2, -0.43, 0.0, 0.4, 0.86, 0.018, 0.005)
      .rb('#4a5053', 0.34, -0.06, 0.012, 0.03, 0.09, 0.012, 0.005)
      .bar('#c9ced0', [0.34, 0.03, 0.012], [0.34, -0.05, 0.026], 0.005);
    for (let i = 0; i < 4; i++) d.box('#8b9092', 0.2, 0.24 + i * 0.026, 0.0095, 0.18, 0.009, 0.003);
    d.rod('#f4f4ef', 0.2, 0.14, 0.01, 0.02, 0.004, 'z', 20);
    const inn = p();
    inn
      .box('#565c5f', 0, 0.975, -0.22, 0.41, 0.87, 0.01, 0, 0, 0, 0)
      .box('#b9bfc0', 0, 1.0, 0, 0.41, 0.012, 0.44)
      .box('#b9bfc0', 0, 1.48, 0, 0.41, 0.012, 0.44)
      .box('#a7adae', -0.2, 0.975, 0, 0.012, 0.87, 0.47)
      .box('#a7adae', 0.2, 0.975, 0, 0.012, 0.87, 0.47)
      .box('#a7adae', 0, 1.84, 0, 0.41, 0.012, 0.47)
      .box('#a7adae', 0, 0.972, 0, 0.41, 0.012, 0.47)
      .pillow('#6b8f5a', -0.08, 1.492, -0.02, 0.2, 0.1, 0.24);
    q.add(inn.mesh());
    const h = hinge(q.add(d.mesh(), -0.2, 1.41, 0.252), {
      axis: '-y',
      max: 1.9,
      mass: 3,
      stuff: 'metal',
      name: 'Locker',
      on: {
        open: () => {
          if (!trained() && !did.shoes) toast('Loan shoes, size 42 or size 42.');
        },
      },
    });
    const shoe = (b, s) => {
      b.surface('fabric');
      b.rbox('#3b4a5a', s * 0.055, 0.02, 0, 0.082, 0.05, 0.25, 0.024)
        .rbox('#3b4a5a', s * 0.055, 0.045, -0.06, 0.074, 0.055, 0.12, 0.026)
        .surface('plastic')
        .rbox('#efefea', s * 0.055, 0, 0, 0.09, 0.024, 0.262, 0.011)
        .box('#efefea', s * 0.055, 0.069, 0.02, 0.03, 0.004, 0.06, 0, 0.12);
      return b;
    };
    q.thing(shoe(shoe(new Build(), 1), -1).mesh(MAT.main), 0, 1.013, 0.03, 0, {
      kind: 'shoe',
      name: 'Loan shoes',
      mass: 0.6,
      verb: 'put on',
      when: () => h.value > 0.6,
      on: {
        grab: (t) => {
          sound('rubber', t.at, 0.7, 0.8);
          const a = once('shoes');
          if (trained() || did.shoes || !a)
            toast(pick(['Still size 42. Still not yours.', 'Your slippers are still there. Nobody wants them.']));
          setTimeout(() => {
            t.goHome();
            step('shoes');
            h.move(0);
          }, 450);
        },
      },
    });
  }

  // ---------------------------------------------------------------- counter: tablet, tape drawer
  {
    const q = station(G, 3.2, -7.2);
    q.add(
      p().rb('#38a169', 0, 0, 0, 0.16, 0.05, 0.012, 0.005).pic('press', 0, 0.025, 0.0075, 0.14, 0.042).mesh(),
      1.3,
      1.165,
      0.185,
      0,
      -0.35,
    );
    const m = q.g.children.at(-1);
    button(m, {
      axis: '-z',
      travel: 0.005,
      name: 'Sign in',
      sound: 'glass',
      pitch: 1.4,
      on: {
        press: () => {
          if (!once('in')) {
            A.sfx('tick');
            toast('Already signed in. The tablet still wants you to rate your visit.');
            return;
          }
          A.sfx('note');
          A.fx({ sanity: 2 });
          if (trained()) toast('Welcome back. 31 people picked "aircon" as their purpose today.');
          else {
            say('Nora', 'Signed in, good. Those are slippers. Lockers on your left, then the purple table.', 'point', 4);
            guide(L.lockerAt, 25);
          }
        },
      },
    });
    const dr = p();
    dr.rb('#3d6cb5', 0, 0, 0.0, 0.62, 0.11, 0.022, 0.004)
      .box('#dfe5ea', 0, 0.082, 0.018, 0.5, 0.008, 0.024, 0, 0.3)
      .box('#2a4f8f', 0, 0.004, -0.22, 0.58, 0.006, 0.42)
      .box('#2a4f8f', -0.29, 0.004, -0.22, 0.008, 0.08, 0.42)
      .box('#2a4f8f', 0.29, 0.004, -0.22, 0.008, 0.08, 0.42)
      .box('#2a4f8f', 0, 0.004, -0.425, 0.58, 0.08, 0.008);
    const s = station(G, 2, -9.62);
    s.add(dr.mesh(), 0, 0.72, 0);
    slider(s.g.children[0], {
      axis: 'z',
      max: 0.36,
      mass: 4,
      name: 'Tape drawer',
      stuff: 'metal',
      on: {
        open: () => {
          if (once('drawer')) say('Nora', 'Eh. One arm length per person per day.', 'point', 3);
        },
      },
    });
    const roll = (c, w) => {
      const b = new Build().surface('plastic');
      b.lathe(
        c,
        [
          [0.03, 0],
          [0.05, 0],
          [0.05, w],
          [0.03, w],
        ],
        0,
        0,
        0,
        { seg: 20 },
      ).lathe(
        '#c9a26b',
        [
          [0.03, w],
          [0.027, w],
          [0.027, 0],
          [0.03, 0],
        ],
        0,
        0,
        0,
        { seg: 20, inside: false },
      );
      return b.mesh(MAT.main);
    };
    [
      ['#e8e4d0', 'Good double-sided tape', -0.16],
      ['#e2c84a', 'Yellow tape', 0],
      ['#2f6db4', 'Masking tape', 0.15],
    ].forEach(([c, n, a], i) =>
      s.thing(roll(c, 0.024 + i * 0.006), a, 0.73, -0.2, 0, {
        shape: 'cyl',
        kind: 'tape',
        name: n,
        mass: 0.12,
        stuff: 'plastic',
        on: {
          grab: (t) => {
            if (i) {
              if (i === 1) toast('The yellow one. It lets go at 3 am, always.');
              return;
            }
            sound('rip', t.at, 0.9);
            if (once('tape')) {
              A.fx({ sanity: 5 });
              toast('One arm length of the good tape. Your facade will outlive you.', 4);
            } else {
              say('Nora', 'Again? What are you building, a ship?', 'shake', 3);
              setTimeout(() => t.goHome(), 700);
            }
          },
        },
      }),
    );
  }

  // ---------------------------------------------------------------- first aid box and emergency stops on the walls
  {
    const q = station(G, 29.6, -11.9);
    q.add(
      p()
        .rb('#0f6a47', 0, 0, 0.02, 0.4, 0.3, 0.04, 0.012)
        .box('#e9ece9', 0, 0.02, 0.045, 0.36, 0.26, 0.004)
        .box('#c9ced0', 0, 0.14, 0.08, 0.36, 0.006, 0.09)
        .pic('aid', 0, 0.56, 0.0, 0.3, 0.39)
        .mesh(),
      0,
      1.2,
      0,
    );
    const lid = p();
    lid
      .rb('#17845a', 0.2, 0, 0.07, 0.4, 0.3, 0.03, 0.012)
      .rb('#17845a', 0.2, 0.285, 0.02, 0.4, 0.015, 0.1, 0.006)
      .rb('#17845a', 0.2, 0, 0.02, 0.4, 0.015, 0.1, 0.006)
      .box('#f0f0ec', 0.2, 0.06, 0.087, 0.05, 0.18, 0.003)
      .box('#f0f0ec', 0.2, 0.125, 0.087, 0.18, 0.05, 0.003)
      .rb('#c9ced0', 0.37, 0.12, 0.09, 0.03, 0.05, 0.014, 0.004);
    hinge(q.add(lid.mesh(), -0.2, 1.2, 0.045), {
      axis: '-y',
      max: 2,
      mass: 1,
      name: 'First aid box',
      stuff: 'plastic',
      on: {
        open: () => {
          if (once('aidlook')) toast('The incident book: "model making", 41 times. One "durian".');
        },
      },
    });
    ['#f0b7c4', '#8fc99a', '#f2d27a'].forEach((c, i) =>
      q.thing(
        new Build()
          .surface('fabric')
          .rbox(c, 0, 0, 0, 0.07, 0.006, 0.022, 0.0028)
          .box('#fbfaf5', 0, 0.006, 0, 0.02, 0.0012, 0.018)
          .mesh(MAT.main),
        -0.1 + i * 0.09,
        1.347,
        0.075,
        0.2 * i,
        {
          kind: 'plaster',
          name: 'Dinosaur plaster',
          mass: 0.01,
          stuff: 'paper',
          useText: 'Stick on',
          use: (api, t) => {
            if (once('aid')) {
              api.fx({ sanity: 3 });
              toast('A dinosaur on your thumb. You feel braver than the cut deserves.');
            } else toast('One per person per day. It says so on the box.');
            t.goHome();
          },
        },
      ),
    );
    stopButton(station(G, 33.3, -11.9), 0, 1.35, 0);
    const w = station(G, 29.6, -12.1, PI);
    hook(w, -0.25, 1.5, 0);
    hook(w, 0.05, 1.5, 0);
    stopButton(w, 0.36, 1.45, 0);
  }

  // ================================================================ sawdust that one can really sweep
  const ND = low ? 46 : 110,
    spotsD = [
      [23.6, -14.0, 1.1, 0.8],
      [20.1, -16.6, 0.8, 0.5],
      [27.4, -14.0, 0.5, 0.7],
      [22.2, -17.0, 0.9, 0.35],
      [24, -10.7, 1.2, 0.5],
      [39.6, -14.2, 1.7, 0.35],
    ],
    dustG = new T.IcosahedronGeometry(1, HI ? 2 : 0);
  {
    const a = dustG.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i),
        k = 0.75 + 0.25 * Math.sin(x * 7 + z * 5) * Math.cos(z * 9 - y * 3);
      a.setXYZ(i, x * k, Math.max(0, y) * k, z * k);
    }
    dustG.computeVertexNormals();
  }
  const dustM = new T.InstancedMesh(dustG, new T.MeshStandardMaterial({ color: '#cbb084', roughness: 1 }), ND);
  dustM.receiveShadow = true;
  g1.add(dustM);
  const dust = Array.from({ length: ND }, (_, i) => {
    const q = spotsD[i % 6],
      a = i * 2.4,
      r = Math.sqrt((((i / 6) | 0) + 0.5) / (ND / 6));
    return { x: q[0] + Math.cos(a) * r * q[2], z: q[1] + Math.sin(a) * r * q[3], a: 1, s: 0.05 + ((i * 7) % 5) * 0.018, r: i };
  });
  const drawDust = () => {
    dust.forEach((d, i) => {
      const s = d.s * Math.sqrt(d.a);
      m4.compose(V(d.x, 0.036, d.z), q4.setFromEuler(e4.set(0, d.r, 0)), V(s * 1.5 || 1e-4, s * 0.16 || 1e-4, s || 1e-4));
      dustM.setMatrixAt(i, m4);
    });
    dustM.instanceMatrix.needsUpdate = true;
  };
  drawDust();
  dustM.computeBoundingSphere();
  dustM.frustumCulled = false;
  X.makeDust = (x, z) => {
    const d = dust.find((q) => q.a < 0.1);
    if (d) {
      d.x = x + rnd(-0.4, 0.4);
      d.z = z + rnd(-0.3, 0.3);
      d.a = 0.9;
      drawDust();
    }
  };
  let swept = 0;
  {
    const q = station(G, 24, -11.55),
      b = new Build();
    b.surface('timber')
      .cyl('#b98f56', 0, 0.12, 0, 0.0125, 1.3, 0.0125, 12)
      .surface('plastic')
      .cyl('#2f6db4', 0, 1.38, 0, 0.015, 0.06, 0.013, 12)
      .rbox('#2f6db4', 0, 0.085, 0, 0.42, 0.045, 0.065, 0.016)
      .cyl('#2f6db4', 0, 0.12, 0, 0.022, 0.07, 0.016, 14)
      .surface('fabric');
    for (let i = 0; i < (HI ? 64 : 12); i++) {
      const x = -0.2 + (i % (HI ? 16 : 6)) * (HI ? 0.0265 : 0.08),
        z = (Math.floor(i / (HI ? 16 : 6)) - (HI ? 1.5 : 0.5)) * 0.014;
      b.bar('#e6d9a8', [x, 0.09, z], [x * 1.12, 0, z * 1.9], HI ? 0.0055 : 0.02, HI ? 5 : 3);
    }
    b.surface();
    const bm = b.mesh(MAT.main),
      br = q.thing(bm, 0, 0.04, -0.12, 0, {
        kind: 'broom',
        name: 'Broom',
        mass: 0.9,
        stuff: 'wood',
        size: [0.42, 1.44, 0.08],
        hold: { at: [0.12, -0.02, 0.42], rot: [-0.35, 0, 0] },
        on: { take: () => toast(low ? 'Walk over the dust, or drag it across.' : 'Walk over the dust with it.'), grab: () => {} },
      }),
      tip = V();
    let t = 0,
      was = V(),
      done = false;
    ticks.push((dt) => {
      if (!br.held) return;
      tip.set(0, 0.05, 0).applyMatrix4(bm.matrixWorld);
      const sp = Math.hypot(tip.x - was.x, tip.z - was.z) / Math.max(dt, 0.01);
      was.copy(tip);
      if (tip.y > 1.1 || P0.y > 1) return;
      let n = 0,
        all = 0;
      const inv = g1.worldToLocal(V(tip.x, 0, tip.z));
      for (const d of dust) {
        if (d.a <= 0) continue;
        all++;
        const r = Math.hypot(d.x - inv.x, d.z - inv.z);
        if (r < (low ? 0.62 : 0.5) && sp > 0.15) {
          d.a -= dt * 2.6;
          if (d.a < 0.05) {
            d.a = 0;
            swept++;
          }
          n++;
        }
      }
      if (n) {
        drawDust();
        if ((t -= dt) < 0) {
          t = 0.13;
          sound('rub', [tip.x, 0.1, tip.z], 0.9, 0.7);
          chips([tip.x, 0.06, tip.z], '#d9c39a', 4, { s: 0.008, g: 3, v: [0, 0.35, 0], floor: 0.03 });
        }
      }
      if (!done && swept > ND * 0.6 && A) {
        done = true;
        A.pass(5, false);
        if (once('sweep')) {
          A.fx({ sanity: 6, energy: -2 });
          A.sfx('good');
          say('Uncle Seng', '*nods*', 'nod', 2);
          toast('Uncle Seng says nothing. He nods. People graduate without that nod.', 4.5);
        } else toast('Cleaner than your room.');
      }
    });
    X.resetDust = () => {
      dust.forEach((d) => (d.a = 1));
      swept = 0;
      done = false;
      drawDust();
    };
  }

  await ctx.breath?.();
  // ================================================================ band saw: fence, guard, board, push stick
  {
    const q = station(G, 19.4, -17.7, 0.2),
      T0 = 0.998,
      bx = 0.14,
      at = q.w(bx, 1.05, 0.02),
      mo = motor(G, at, { pitch: 2.4, speed: 30, work: 'scrape', workPitch: 1.9, off: () => sw.set(0) }),
      LEN = 0.44,
      WID = 0.32;
    let width = 0.12,
      cut = 0,
      stick = false,
      fight = 0,
      over2 = 0,
      waiting = 0;
    view(q, 0.05, 1.2, [0.02, 1.12, 0.1]);
    const blade = new T.Mesh(
      new T.BoxGeometry(0.0016, 0.47, 0.013, 1, 24),
      new T.MeshStandardMaterial({ color: '#d7dcde', metalness: 0.8, roughness: 0.25 }),
    );
    q.add(blade, bx, 1.233, 0.02);
    ticks.push(() => {
      blade.position.x = bx + (mo.v > 0 ? Math.sin(clock * 90) * 0.0006 * mo.v : 0);
      blade.material.roughness = 0.25 + 0.2 * mo.v;
    });
    const sw = button(
      q.add(
        p().rb('#2f9e58', 0, 0, 0, 0.034, 0.036, 0.014, 0.004).box('#eafff0', 0, 0.01, 0.0075, 0.003, 0.016, 0.001).mesh(),
        -0.28,
        1.272,
        0.116,
      ),
      {
        axis: '-z',
        toggle: true,
        name: 'Power',
        on: {
          change: (v) => {
            if (!v) {
              mo.on = false;
              return;
            }
            if (!power[0]) {
              toast('No power. Somebody has hit the emergency stop.');
              return sw.set(0);
            }
            if (!ready('Uncle Seng')) return sw.set(0);
            if (guard.value < 0.08) {
              sw.set(0);
              say('Uncle Seng', 'Guard down first. The less blade I see, the better I sleep.', 'point', 3);
              guide(q.w(bx, 1.4, 0.08));
              return;
            }
            mo.on = true;
          },
        },
      },
    );
    button(q.add(p().rb(COL.red, 0, 0, 0, 0.042, 0.042, 0.02, 0.006).mesh(), -0.28, 1.218, 0.12), {
      axis: '-z',
      name: 'Off',
      on: { press: () => sw.set(0) },
    });
    q.K;
    mo.o.off = () => sw.set(0);
    const gd = p();
    gd.rb('#2c2f31', 0, 0, 0, 0.05, 0.22, 0.05, 0.01)
      .box('#e8b22a', 0, 0.01, 0.0265, 0.03, 0.18, 0.003)
      .box('#c9ced0', 0, 0.2, -0.012, 0.016, 0.22, 0.01)
      .rod('#2b2d2f', 0.036, 0.13, 0, 0.018, 0.022, 'x', 14);
    const guard = slider(q.add(gd.mesh(), bx, 1.22, 0.02), {
      axis: '-y',
      max: 0.16,
      value: 0.02,
      mass: 1.5,
      name: 'Guard',
      stuff: 'metal',
      on: {},
    });
    // fence on its rail: where the cut goes
    const fe = p();
    fe.rb('#b9bfc2', 0, 0, 0, 0.022, 0.06, 0.56, 0.004)
      .rb('#3a4042', 0.02, -0.02, 0.29, 0.07, 0.05, 0.05, 0.01)
      .bar('#2b2d2f', [0.02, 0.0, 0.315], [0.02, -0.06, 0.35], 0.007)
      .ball(COL.red, 0.02, -0.066, 0.354, 0.013);
    const fence = slider(q.add(fe.mesh(), bx + 0.012 + 0.05, T0, 0.03), {
      axis: 'x',
      max: 0.16,
      value: 0.09,
      mass: 2,
      name: 'Fence',
      stuff: 'metal',
      on: {
        change: (v) => {
          if (cut > 0.001) return;
          width = 0.05 + v;
          build();
        },
        release: () => {
          if (cut > 0.001) toast('Not in the middle of a cut.');
        },
      },
    });
    // the board: its own mesh is drawn again while the kerf grows
    const board = new T.Group();
    q.g.add(board);
    let mesh = null;
    const ply = (b, x0, x1, z0, z1, c = '#cfa56c') => {
      b.surface('plywood')
        .box(c, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 0.018, z1 - z0, 0, 0, 0, 0.0008)
        .surface();
      if (HI)
        for (const y of [0.0045, 0.0105])
          b.box('#9a6f3d', (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 + 0.0006, 0.0025, z1 - z0 + 0.0006, 0, 0, 0, 0);
      return b;
    };
    const build = () => {
      const b = new Build(),
        x1 = width + 0.002,
        x0 = x1 - WID,
        k = clamp(cut, 0, LEN);
      ply(b, x0, x1, k, LEN);
      if (k > 0.001) {
        ply(b, x0, -0.0014, 0, k);
        ply(b, 0.0014, x1, 0, k);
      }
      b.surface('paper').box('#33475a', 0, 0.0181, (k + LEN) / 2, 0.0012, 0.0003, LEN - k, 0, 0, 0, 0);
      if (mesh) {
        mesh.geometry.dispose();
        mesh.geometry = b.geo(true);
      } else board.add((mesh = b.mesh(MAT.main)));
    };
    board.position.set(bx, T0, 0.03);
    build();
    board.updateMatrixWorld(true);
    const hold = new T.Mesh(new T.BoxGeometry(WID, 0.03, LEN), new T.MeshBasicMaterial({ visible: false }));
    hold.position.set(-0.04, 0.012, LEN / 2);
    board.add(hold);
    const FULL = LEN + 0.05,
      HANDS = LEN - 0.09,
      feed = slider(board, {
        axis: '-z',
        max: FULL,
        mass: 5,
        name: 'Board',
        verb: () => (stick ? 'push with the stick' : 'feed'),
        friction: 9,
        rides: false,
        on: {
          grab: () => {
            if (!has() || !mo.on) {
              if (!mo.on) toast('Goggles, guard down, green button. Then slowly.');
            }
          },
          change: (v) => {
            if (waiting) return;
            const d = v - 0.012;
            if (d <= cut) return;
            if (mo.v < 0.6) {
              if (d > 0.004) {
                feed.set(cut + 0.012, true);
                if (fight++ === 20) toast('The blade stands still. It is only a very thin wall now.');
              }
              return;
            }
            if (d > HANDS && !stick) {
              feed.set(Math.max(cut + 0.012, HANDS), true);
              fight++;
              if (fight === 6) {
                A.sfx('ok');
                say('Uncle Seng', 'Last bit: the stick. Orange one, on the side of the saw.', 'point', 3);
                guide(q.w(0.4, 1.0, 0.1));
              }
              if (fight > 95) {
                fight = 0;
                mo.stop();
                sound('clack', at, 1, 0.5);
                A.sfx('bad');
                A.fx({ sanity: -4 });
                say('Uncle Seng', '*brake* Count your fingers aloud. Ten? Good. *sigh* Now use the stick.', 'facepalm', 3.5);
              }
              return;
            }
            const step2 = Math.min(d, cut + X.dt * 0.24),
              over = (feed.tv ?? v) - 0.012 - step2;
            if (over > 0.16 && ++over2 > 70) {
              over2 = 0;
              mo.stop();
              A.sfx('bad');
              say('Uncle Seng', 'The blade is not a bus. It does not go faster when you push.', 'shake', 3);
              feed.set(cut + 0.012, true);
              return;
            }
            mo.load = clamp(0.4 + over * 4, 0, 1);
            cut = Math.min(LEN, step2);
            if (step2 < d) feed.set(cut + 0.012, true);
            build();
            chips(q.w(bx, T0 + 0.02, 0.03), ['#e0c391', '#cda669'], 3, { s: 0.005, v: [0, 0.3, 0.2], floor: 0.02, g: 7 });
            if (Math.random() < 0.05) X.makeDust(q.x + 0.3, q.z + 0.6);
            if (cut >= LEN) finish();
          },
        },
      });
    const stk = p();
    stk
      .prism(
        '#e07a2c',
        [
          [-0.02, -0.15],
          [0.02, -0.15],
          [0.026, 0.0],
          [0.03, 0.1],
          [0.012, 0.16],
          [-0.02, 0.15],
          [-0.03, 0.1],
          [-0.018, 0],
        ],
        0,
        0,
        0,
        0.014,
        { bevel: 0.003 },
      )
      .rod('#3a4042', 0, 0.0145, 0.12, 0.009, 0.003, 'z', 12);
    const home = q.slot(0.37, 0.75, 0.05, { r: 0.12, accepts: 'pushstick', rot: [0, 0, PI / 2], yaw: q.yaw, name: 'Hook', ring: false });
    q.add(p().rb('#3a4042', 0, 0, 0, 0.03, 0.03, 0.22, 0.005).mesh(), 0.36, 0.735, 0.05);
    const ps = q.thing(stk.mesh(), 0.38, 0.76, 0.05, 0, {
      kind: 'pushstick',
      name: 'Push stick',
      mass: 0.15,
      stuff: 'plastic',
      slot: home,
      stays: true,
      on: {
        take: () => {
          stick = true;
          toast('Push stick in one hand. Now pull the board through.');
          guide(q.w(0, 1.05, 0.2));
        },
        drop: () => {
          stick = false;
        },
      },
    });
    ticks.push(() => {
      stick = !!ps.held;
      if (waiting > 0) waiting = Math.max(0, waiting - X.dt);
    });
    // two real pieces fall out of it, and go to the sander, the drill or the bin
    const piece = (w, x, name) => {
      const b = new Build();
      ply(b, -w / 2, w / 2, -LEN / 2, LEN / 2);
      return q.thing(b.mesh(MAT.main), bx + x, T0 + 0.004, 0.03 - LEN / 2 - 0.02 + 0.2, 0, {
        kind: 'wood',
        name,
        mass: 0.35,
        stuff: 'wood',
        awake: true,
      });
    };
    X.woods = [];
    function finish() {
      feed.o.off = true;
      board.visible = false;
      const wR = width,
        wL = WID - width;
      X.woods.push(piece(wL - 0.003, -wL / 2 - 0.006, 'Plywood, good half'), piece(wR - 0.003, wR / 2 + 0.006, 'Plywood strip'));
      for (const w of X.woods.splice(0, Math.max(0, X.woods.length - (low ? 4 : 8)))) w.remove();
      A.sfx('good');
      fight = 0;
      A.pass(4, false);
      if (once('saw')) {
        A.fx({ sanity: 5 });
        toast('Straight. The strip and the good half are yours: the sander is next door.', 4.5);
      } else toast(`${Math.round(wR * 1000)} mm, as set on the fence.`);
      waiting = 0.1;
      setTimeout(() => {
        cut = 0;
        feed.o.off = false;
        board.visible = true;
        build();
        feed.set(0, true);
      }, 2600);
    }
  }

  // ================================================================ belt sander: the piece really gets thinner
  {
    const q = station(G, 22.6 - 0.65, -18.4),
      at = q.w(-0.02, 1.21, -0.03),
      cv = canvas(256, 64, (g) => {
        g.fillStyle = '#8c5a3c';
        g.fillRect(0, 0, 256, 64);
        for (let i = 0; i < 1500; i++) {
          g.fillStyle = pick(['#7a4b30', '#a06a48', '#6d4128', '#b98058']);
          g.fillRect(Math.random() * 256, Math.random() * 64, 1.4, 1.4);
        }
        g.strokeStyle = '#4d2c1a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(40, 0);
        g.lineTo(70, 64);
        g.stroke();
        g.fillStyle = 'rgba(224,195,145,.35)';
        for (let i = 0; i < 9; i++) g.fillRect(i * 31, 10 + ((i * 17) % 40), 24, 4);
      });
    cv.wrapS = cv.wrapT = T.RepeatWrapping;
    const loop = [],
      R = 0.05,
      x0 = -0.29,
      x1 = 0.25,
      cy = 1.16,
      n = HI ? 18 : 6;
    for (let i = 0; i <= n; i++) {
      const a = PI / 2 + (i / n) * PI;
      loop.push([x0 + Math.cos(a) * R, cy + Math.sin(a) * R]);
    }
    for (let i = 0; i <= n; i++) {
      const a = -PI / 2 + (i / n) * PI;
      loop.push([x1 + Math.cos(a) * R, cy + Math.sin(a) * R]);
    }
    loop.push(loop[0]);
    const pos = [],
      uv = [],
      ix = [];
    let l = 0;
    loop.forEach(([x, y], i) => {
      if (i) l += Math.hypot(x - loop[i - 1][0], y - loop[i - 1][1]);
      for (const s of [-1, 1]) {
        pos.push(x, y, -0.03 + s * 0.065);
        uv.push(l / 0.35, s / 2 + 0.5);
      }
      if (i) {
        const k = i * 2;
        ix.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    });
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    bg.setIndex(ix);
    bg.computeVertexNormals();
    const belt = new T.Mesh(bg, new T.MeshStandardMaterial({ map: cv, roughness: 1, side: T.DoubleSide }));
    q.g.add(belt);
    view(q, 0.05, 1.3, [0.12, 1.05, 0.1]);
    q.solid(-0.02, -0.03, 0.62, 0.15, 0.89, 1.212);
    const mo = motor(G, at, { pitch: 3, speed: 5, work: 'scrape', workPitch: 2.2, off: () => sw.set(0) });
    const sw = button(q.add(p().rb('#2f9e58', 0, 0, 0, 0.034, 0.036, 0.014, 0.004).mesh(), -0.18, 0.997, 0.141), {
      axis: '-z',
      toggle: true,
      name: 'Power',
      on: {
        change: (v) => {
          if (!v) {
            mo.on = false;
            return;
          }
          if (!power[0]) {
            toast('No power down here.');
            return sw.set(0);
          }
          if (!ready('Uncle Seng', false)) return sw.set(0);
          mo.on = true;
          if (once('sandhint')) toast('Hold a piece of wood on the belt. A piece lies ready.');
        },
      },
    });
    button(q.add(p().rb(COL.red, 0, 0, 0, 0.04, 0.042, 0.02, 0.006).mesh(), -0.18, 0.943, 0.145), {
      axis: '-z',
      name: 'Off',
      on: { press: () => sw.set(0) },
    });
    const block = (c, x, w, h) =>
      q.thing(new Build().surface('timber').rbox(c, 0, 0, 0, w, h, 0.07, 0.003).mesh(MAT.main), x, 0.89, 0.32, 0.15, {
        kind: 'wood',
        name: 'Model base',
        mass: 0.25,
        stuff: 'wood',
      });
    block('#c99f63', 0.42, 0.18, 0.045);
    block('#b98550', 0.66, 0.13, 0.06);
    // Boundary: anything of wood or foam that rests on the belt or is held against it
    let said = 0;
    ticks.push((dt) => {
      cv.offset.x = -mo.a * 0.6;
      if (mo.v < 0.3 || !q.here) return;
      const L2 = [];
      ctx.hands?.near?.(at[0], at[2], 0.9, (t) => t.type === 'thing' && L2.push(t));
      for (const t of L2) {
        if (!t.body || t.gone || !/wood|foam|offcut|print/.test(t.kind)) continue;
        const dx = t.at.x - at[0],
          dz = t.at.z - at[2];
        if (Math.abs(dx) > 0.5 || Math.abs(dz) > 0.5) continue;
        const loc = q.g.worldToLocal(V().copy(t.at)),
          bot = t.at.y - t.body.up;
        if (Math.abs(loc.x + 0.02) > 0.32 || Math.abs(loc.z + 0.03) > 0.12 || bot > 1.335 || bot < 1.1) continue;
        if (t.held && bot > 1.222) {
          const k = 1.213 + t.body.up;
          t.body.p.y += (k - t.body.p.y) * Math.min(1, dt * 14);
        }
        const h = t.body.h,
          h0 = (t.h0 ??= h.y),
          k = Math.max(0.02, 1 - (dt * (t.held ? 0.34 : 0.12) * mo.v * 0.03) / Math.max(0.01, h.y * 2));
        if (!t.o.mesh?.scale) continue;
        const n = t.node;
        n.scale.y *= k;
        t.off.y *= k;
        h.y *= k;
        mo.load = 1;
        chips([t.at.x + 0.05, 1.23, t.at.z], ['#e2c896', '#c99f63'], 2, {
          v: [-Math.cos(q.yaw) * 1.6, 0.4, Math.sin(q.yaw) * 1.6],
          s: 0.004,
          floor: 0.02,
        });
        if (!t.held) {
          t.wake();
          t.body.v.x += -Math.cos(q.yaw) * dt * 5;
          t.body.v.z += Math.sin(q.yaw) * dt * 5;
        }
        const left = h.y / h0;
        if (!t.nice && left < 0.93) {
          t.nice = true;
          if (once('sand')) {
            A?.fx({ sanity: 5 });
            const B = A.S.best;
            if (B.model > 0) {
              B.model = Math.min(1, B.model + 0.02);
              A.save();
            }
            A?.pass(10, false);
            toast('Edges like butter. You touch them again. And again.');
          }
        }
        if (left < 0.35 && !t.thin) {
          t.thin = true;
          toast('That was a model base. It is veneer now.');
        }
        if (h.y * 2 < 0.0035) {
          t.remove();
          A?.sfx('ok');
          toast('Sanded out of existence. Only the smell remains.');
          X.makeDust(22, -17);
        }
        if (Math.random() < dt * 0.6) X.makeDust(22, -17);
      }
      void said;
    });
  }

  await ctx.breath?.();
  // ================================================================ offcut bin: dig
  {
    const q = station(G, 32.4, -23.7),
      n = low ? 14 : 30,
      cols = ['#a9835a', '#c9a26b', '#d8b98a', '#e9e5da', '#bfe0e6', '#e0584a', '#3f7fd0', '#f0b840', '#cfe6d2'],
      im = new T.InstancedMesh(new Build().box('#ffffff', 0, -0.5, 0, 1, 1, 1, 0, 0, 0, 0).geo(true), MAT.main, n),
      o = new T.Object3D();
    for (const [a, b, w, d] of [
      [0, 0, 1.6, 0.05],
      [0, -0.95, 1.6, 0.05],
      [-0.8, -0.48, 0.05, 1],
      [0.8, -0.48, 0.05, 1],
    ])
      q.solid(a, b, w, d, 0, 0.8);
    q.solid(0, -0.48, 1.55, 0.9, 0, 0.45);
    view(q, 0, 0.95, [0, 0.5, -0.42], { r: 0.8 });
    const cell = low ? [4, 2] : [5, 2];
    for (let i = 0; i < n; i++) {
      const k = i % (cell[0] * cell[1]),
        y = Math.floor(i / (cell[0] * cell[1])),
        w = 0.12 + ((i * 7) % 5) * 0.03,
        d = 0.14 + ((i * 3) % 4) * 0.05,
        h = [0.018, 0.012, 0.006][i % 3];
      o.position.set(
        -0.6 + (k % cell[0]) * (1.2 / (cell[0] - 1)) + Math.sin(i * 5) * 0.02,
        0.452 + y * 0.022 + h / 2,
        -0.7 + Math.floor(k / cell[0]) * 0.42 + Math.cos(i * 3) * 0.03,
      );
      o.rotation.y = Math.sin(i * 9) * 0.4;
      o.scale.set(w, h, d);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c4.set(cols[(i * 5) % 9]));
    }
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);
    q.g.add(im);
    let dug = 0;
    for (let i = 0; i < n; i++) {
      const c = (i * 5) % 9;
      ctx.thing({
        mesh: im,
        index: i,
        kind: 'offcut',
        name: c < 4 ? 'Offcut' : 'Acrylic offcut',
        mass: 0.12,
        stuff: c < 4 ? 'wood' : 'plastic',
        on: on({
          grab: () => {
            if (++dug === 4) toast('Deeper. The good ones are never on top.');
          },
        }),
      });
    }
    const find = (m, a, b, name, text, s, o2 = {}) =>
      q.thing(m, a, 0.4525, b, 0.5, {
        kind: 'treasure',
        name,
        mass: 0.08,
        stuff: 'plastic',
        ...o2,
        on: {
          grab: () => {
            const f = F('finds') ?? [];
            if (f.includes(name)) return;
            F('finds', [...f, name]);
            A.sfx('good');
            A.fx({ sanity: s });
            toast(text, 4.5);
          },
        },
      });
    const tree = (b, x, z, r) => {
      b.cyl('#c9a26b', x, 0, z, 0.004, 0.003, 0.004, 6);
      for (let i = 0; i < 7; i++)
        b.box('#c9a26b', x + Math.cos(i * 0.9) * r * 0.5, 0, z + Math.sin(i * 0.9) * r * 0.5, r, 0.003, 0.003, -i * 0.9, 0, 0, 0);
      return b;
    };
    find(
      new Build().surface('glass').rbox('#f0a820', 0, 0, 0, 0.3, 0.008, 0.045, 0.002).mesh(MAT.main),
      -0.35,
      -0.28,
      'Amber acrylic',
      'Amber acrylic with one clean edge. That is a skylight now.',
      6,
    );
    {
      const b = new Build();
      for (let i = 0; i < 9; i++) tree(b, (i % 3) * 0.05 - 0.05, Math.floor(i / 3) * 0.05 - 0.05, 0.02);
      find(
        b.box('#c9a26b', 0, 0, 0.09, 0.16, 0.003, 0.02).mesh(MAT.main),
        0.3,
        -0.7,
        'Laser-cut trees',
        'Tiny laser-cut trees somebody hated. You love them.',
        8,
        { stuff: 'wood' },
      );
    }
    {
      const b = new Build().surface('plastic');
      b.bar('#e0584a', [-0.045, 0.006, 0.06], [0, 0.006, -0.06], 0.008, 10)
        .bar('#e0584a', [0.045, 0.006, 0.06], [0, 0.006, -0.06], 0.008, 10)
        .bar('#e0584a', [-0.026, 0.006, 0.02], [0.026, 0.006, 0.02], 0.007, 10);
      find(b.mesh(MAT.main), 0.02, -0.5, 'The letter A', 'One lonely letter "A". A sign, perhaps. You keep it for Friday.', 5);
    }
    find(
      new Build().surface('glass').cyl('#cfeaf0', 0, 0, 0, 0.09, 0.004, 0.09, 40).mesh(MAT.main),
      0.52,
      -0.3,
      'A clear circle',
      'A clear circle. No use at all. You take it.',
      5,
      { shape: 'cyl' },
    );
  }

  // ================================================================ sheets one can carry to the laser
  {
    const q = station(G, 23.4, -24.36),
      M = [
        ['mdf', 'MDF, 3 mm', '#a9835a', 'paper', 2],
        ['ply', 'Plywood, 3 mm', '#d8b98a', 'plywood', 4],
        ['acrylic', 'Clear acrylic, 3 mm', '#bfe6ee', 'glass', 8],
      ];
    X.materials = M;
    X.sheetMesh = (i) => new Build().surface(M[i][3]).rbox(M[i][2], 0, 0, 0, 0.6, 0.0032, 0.4, 0.001).mesh(MAT.main);
    q.add(
      p()
        .rb('#5a4ba6', 0, 0.62, 0.12, 0.6, 0.03, 0.5, 0.008)
        .rb('#5a4ba6', 0, 0.65, 0.36, 0.6, 0.05, 0.016, 0.005)
        .bar('#5a4ba6', [-0.27, 0, 0.3], [-0.27, 0.62, 0.3], 0.014)
        .bar('#5a4ba6', [0.27, 0, 0.3], [0.27, 0.62, 0.3], 0.014)
        .pic('mat', 0, 0.675, 0.369, 0.3, 0.05)
        .mesh(),
    );
    q.solid(0, 0.12, 0.6, 0.5, 0, 0.65);
    M.forEach(([k, n, , , cost], i) => {
      for (let j = 0; j < 2; j++) {
        let paid = false;
        q.thing(X.sheetMesh(i), (1 - i) * 0.05, 0.65 + ((2 - i) * 2 + j) * 0.0045, 0.12 + (j - 0.5) * 0.02 + (i - 1) * 0.035, 0, {
          kind: 'sheet',
          name: n,
          mass: 0.7,
          stuff: 'wood',
          mat: k,
          size: [0.6, 0.004, 0.4],
          lay: undefined,
          on: {
            take: (t) => {
              if (paid) return;
              if (A.S.cash < cost) {
                A.sfx('bad');
                toast('Not enough on the card. The offcut bin is right there, no shame.');
                setTimeout(() => t.goHome(), 500);
                return;
              }
              paid = true;
              A.fx({ cash: -cost, sanity: 2 });
              F('mat', cost);
              A.sfx('ok');
              toast(
                {
                  mdf: '$2. It smells of every deadline you ever had.',
                  ply: '$4. Grain the right way, for once.',
                  acrylic: '$8. Do not peel the film. Do not peel the film.',
                }[k],
                4,
              );
            },
          },
        });
      }
    });
  }

  // ================================================================ compressed air: blows away what is light
  {
    const q = station(G, 27.2, -6),
      b = p();
    b.rb('#2f6db4', 0, 0.86, 0, 0.12, 0.02, 0.1, 0.006)
      .bar('#c9ced0', [0, 0.88, -0.02], [0, 1.06, -0.02], 0.007)
      .bar('#c9ced0', [0, 1.05, -0.02], [0, 1.07, 0.03], 0.007)
      .pic('air', 0, 1.12, -0.02, 0.2, 0.08)
      .box('#2f6db4', 0, 1.075, -0.026, 0.21, 0.09, 0.006);
    q.add(b.mesh(), 1.16, 0, 0.35);
    const gn = p();
    gn.rb('#e8762c', 0, 0.075, -0.02, 0.026, 0.035, 0.11, 0.01)
      .rb('#e8762c', 0, 0, -0.055, 0.024, 0.09, 0.032, 0.01, 0, -0.25)
      .bar('#c9ced0', [0, 0.094, 0.03], [0, 0.09, 0.14], 0.0045, 10)
      .rb('#2b2d2f', 0, 0.052, -0.022, 0.012, 0.03, 0.012, 0.003, 0, 0.4)
      .cyl('#c9ced0', 0, -0.016, -0.065, 0.008, 0.02);
    const G0 = q.w(1.16, 0.97, 0.38),
      top = V(...q.w(1.16, 2.9, 0.1)),
      hose = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#2f6db4', roughness: 0.5 }));
    hose.frustumCulled = false;
    hose.userData.live = true;
    q.g.add(hose);
    q.add(p().rb('#2b2d2f', 0, 2.86, 0, 0.16, 0.2, 0.12, 0.03).rod('#e8b22a', 0, 2.95, 0, 0.14, 0.09, 'x', 28).mesh(), 1.16, 0, 0.1);
    let hx = 1e9;
    const redo = (e) => {
      const a = q.g.worldToLocal(top.clone()),
        z = q.g.worldToLocal(e),
        pts = [
          a,
          a
            .clone()
            .lerp(z, 0.35)
            .add(V(0, -0.25, 0)),
          a
            .clone()
            .lerp(z, 0.75)
            .add(V(0, -0.3, 0)),
          z,
        ];
      hose.geometry.dispose();
      hose.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), HI ? 26 : 9, 0.007, HI ? 10 : 4);
    };
    const blow = (t) => {
      const at = t.at,
        h = X.host?.(),
        P = P0,
        dir = [Math.sin(P.h ?? 0), Math.cos(P.h ?? 0)];
      void h;
      sound('whoosh', at, 1, 1.9);
      sound('spark', at, 0.5, 0.7);
      for (let i = 0; i < 6; i++)
        chips([at.x + dir[0] * 0.15, at.y, at.z + dir[1] * 0.15], '#ffffff', 1, {
          v: [dir[0] * 5, 0.2, dir[1] * 5],
          s: 0.004,
          g: 1,
          life: 0.3,
          spread: 0.9,
        });
      let n = 0;
      for (const o of ctx.hands.things()) {
        if (o === t || o.held || o.slot || !o.body || o.mass > 1.2) continue;
        const dx = o.at.x - P.x,
          dz = o.at.z - P.z,
          r = Math.hypot(dx, dz);
        if (r > 2.7 || Math.abs(o.at.y - at.y) > 0.9) continue;
        if (r > 0.3 && (dx * dir[0] + dz * dir[1]) / r < 0.8) continue;
        const k = clamp(0.35 / (o.mass + 0.05), 0.3, 4.2) * (1.2 - r / 3);
        o.throw([dir[0] * k + rnd(-0.4, 0.4), 0.6 + k * 0.3, dir[1] * k + rnd(-0.4, 0.4)]);
        n++;
      }
      const inv = g1.worldToLocal(V(P.x + dir[0], 0, P.z + dir[1]));
      for (const d of dust)
        if (Math.hypot(d.x - inv.x, d.z - inv.z) < 0.9) {
          d.x += rnd(-0.2, 0.2) + (d.x - inv.x) * 0.5;
          d.z += rnd(-0.2, 0.2) + (d.z - inv.z) * 0.5;
        }
      if (P.y < 1) drawDust();
      if (n > 4 && once('air')) {
        A.fx({ sanity: 5 });
        toast('Two minutes later: you have been doing this for ten minutes.');
      }
    };
    const gun = q.thing(gn.mesh(), 1.16, 0.965, 0.38, 0.3, {
      kind: 'airgun',
      name: 'Air gun',
      mass: 0.3,
      stuff: 'plastic',
      useText: 'Blow',
      stays: true,
      hold: { at: [-0.12, 0, 0.45] },
      use: (api, t) => blow(t),
      on: {
        take: () => {
          if (once('airhint')) toast('Aim with your body. Paper cups on the table, hint.');
        },
      },
    });
    void G0;
    ticks.push(() => {
      const e = gun.at;
      if (!e || !q.here) return;
      const k = e.x + e.y * 3 + e.z * 7;
      if (Math.abs(k - hx) > 0.004) {
        hx = k;
        redo(V(e.x, e.y - 0.05, e.z));
      }
      if (gun.held && Math.hypot(e.x - top.x, e.z - top.z) > 4.6) {
        gun.goHome();
        sound('whoosh', e, 0.7);
        toast('The hose is five metres long. You are not.');
      }
    });
    // a pyramid of paper cups
    const cup = new Build()
        .surface('paper')
        .lathe(
          '#f4f1e6',
          [
            [0, 0.004],
            [0.026, 0.004],
            [0.026, 0],
            [0.028, 0],
            [0.037, 0.088],
            [0.039, 0.09],
            [0.037, 0.092],
            [0.035, 0.088],
            [0.0255, 0.006],
            [0, 0.006],
          ],
          0,
          0,
          0,
          { seg: 14 },
        )
        .lathe(
          '#c2352b',
          [
            [0.0312, 0.03],
            [0.0342, 0.06],
          ],
          0,
          0,
          0,
          { seg: 14 },
        )
        .geo(true),
      ci = new T.InstancedMesh(cup, MAT.main, 10),
      m = new T.Matrix4();
    let i = 0;
    for (let y = 0; y < 4; y++)
      for (let k = 0; k < 4 - y; k++) ci.setMatrixAt(i++, m.makeTranslation(-0.5 + (k + y / 2) * 0.082, 0.862 + y * 0.093, -0.2));
    q.g.add(ci);
    ci.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (i = 0; i < 10; i++)
      ctx.thing({ mesh: ci, index: i, shape: 'cyl', kind: 'papercup', name: 'Paper cup', mass: 0.03, stuff: 'paper' });
  }

  await ctx.breath?.();
  // ================================================================ tool wall: outlines where each tool belongs
  {
    const q = station(G, 41.85, -11.86),
      w = p();
    w.rb('#2f6db4', 0, 1.02, 0.012, 1.42, 1.08, 0.02, 0.006);
    if (HI) {
      for (let i = 0; i < 34; i++)
        for (let k = 0; k < 26; k++) w.box('#1f4f8a', -0.68 + i * 0.0412, 1.04 + k * 0.0412, 0.0222, 0.007, 0.007, 0.0008, 0, 0, 0, 0);
    }
    w.pic('tools', 0, 2.17, 0.02, 0.62, 0.13).box('#c9a26b', 0, 0.9, 0.12, 1.42, 0.022, 0.24);
    for (const a of [-0.6, 0.6]) w.bar('#6d7376', [a, 0.9, 0.2], [a, 0.72, 0.01], 0.009);
    q.solid(0, 0.12, 1.42, 0.24, 0.7, 0.922);
    const st = '#b9bfc2',
      k = '#2b2d2f',
      gr = '#c9582a',
      tl = {
        // each lies flat, handle towards +z, middle at 0
        Hammer: [
          0.34,
          (b) =>
            b
              .surface('timber')
              .bar('#c99f63', [0, 0.015, 0.16], [0, 0.015, -0.12], 0.012, 14, 0.01)
              .surface('metal')
              .rbox(st, 0, 0.002, -0.135, 0.09, 0.026, 0.026, 0.006)
              .cyl(st, 0.052, 0.002, -0.135, 0.014, 0.026, 0.014, 16, 0, 0, PI / 2),
        ],
        Mallet: [
          0.32,
          (b) =>
            b
              .surface('timber')
              .bar('#d8b98a', [0, 0.024, 0.15], [0, 0.024, -0.08], 0.013, 14)
              .rbox('#b98550', 0, 0, -0.11, 0.12, 0.05, 0.07, 0.008),
        ],
        Screwdriver: [
          0.26,
          (b) =>
            b
              .surface('plastic')
              .cyl(gr, 0, -0.03, 0.08, 0.014, 0.09, 0.016, 14, 0, PI / 2)
              .surface('metal')
              .bar(st, [0, 0.015, 0.04], [0, 0.015, -0.12], 0.0035, 10),
        ],
        Spanner: [
          0.24,
          (b) => {
            b.surface('metal').prism(
              st,
              [
                [-0.009, -0.07],
                [0.009, -0.07],
                [0.008, 0.08],
                [-0.008, 0.08],
              ],
              0,
              0,
              0,
              0.007,
            );
            for (const s of [-1, 1])
              b.add(new T.TorusGeometry(0.017, 0.0055, 10, 24, s < 0 ? 4.6 : 6.28), st, 0, 0.0045, s * 0.095, 0, PI / 2, s < 0 ? -0.75 : 0);
          },
        ],
        Pliers: [
          0.2,
          (b) => {
            b.surface('plastic');
            for (const s of [-1, 1])
              b.tube(
                gr,
                [
                  [0, 0.008, 0],
                  [s * 0.022, 0.008, 0.04],
                  [s * 0.026, 0.008, 0.1],
                ],
                0.007,
              );
            b.surface('metal').cyl(st, 0, 0, -0.005, 0.012, 0.016, 0.012, 18).rbox(st, 0, 0.001, -0.045, 0.022, 0.014, 0.07, 0.005);
          },
        ],
        'Try square': [
          0.24,
          (b) =>
            b
              .surface('timber')
              .rbox('#7a4a2f', 0, 0, 0.09, 0.15, 0.016, 0.03, 0.003)
              .surface('brushed')
              .box('#d3d8da', -0.055, 0.007, -0.02, 0.032, 0.002, 0.2, 0, 0, 0, 0),
        ],
        Handsaw: [
          0.52,
          (b) =>
            b
              .surface('brushed')
              .prism(
                '#cfd4d6',
                [
                  [-0.06, 0.14],
                  [0.05, 0.14],
                  [0.05, -0.22],
                  [0.0, -0.22],
                ],
                0,
                0.006,
                0,
                0.0016,
              )
              .surface('timber')
              .rbox('#a5683a', -0.005, 0, 0.185, 0.115, 0.016, 0.1, 0.007)
              .surface(),
        ],
        Chisel: [
          0.24,
          (b) =>
            b
              .surface('timber')
              .cyl('#d8a24a', 0, -0.036, 0.07, 0.013, 0.1, 0.011, 14, 0, PI / 2)
              .surface('metal')
              .box(st, 0, 0.0105, -0.045, 0.02, 0.004, 0.13),
        ],
        'Tape measure': [
          0.09,
          (b) =>
            b
              .surface('plastic')
              .rbox('#e8b22a', 0, 0, 0, 0.07, 0.034, 0.07, 0.012)
              .rbox(k, 0, 0.0335, 0, 0.045, 0.002, 0.045, 0.0008)
              .box('#e9d36a', 0.03, 0.002, 0.045, 0.004, 0.018, 0.022),
        ],
      };
    view(q, 0, 1.25, [0, 1.42, 0], { r: 0.8 });
    const names = Object.keys(tl),
      away = ['Hammer', 'Pliers', 'Try square', 'Tape measure'],
      places = {};
    let ok = 0;
    const slots = {};
    names.forEach((n, i) => {
      const [len, f] = tl[n],
        a = n === 'Handsaw' ? 0.5 : -0.58 + (i % 5) * 0.225 + (i > 4 ? 0.02 : 0),
        y = n === 'Handsaw' ? 1.52 : i < 5 ? 1.82 : 1.28;
      const b = new Build();
      f(b);
      b.surface();
      const m = b.mesh(MAT.main),
        g = m.geometry;
      g.computeBoundingBox();
      const bb = g.boundingBox,
        c = bb.getCenter(V()),
        o = new T.Mesh(g, (X.white ??= new T.MeshStandardMaterial({ color: '#f4f8fb', roughness: 0.9 })));
      o.scale.set(1.16 + 0.006 / Math.max(0.03, bb.max.x - bb.min.x), 0.05, 1.03 + 0.008 / len);
      o.rotation.x = PI / 2;
      o.position.set(a - c.x * (o.scale.x - 1), y + c.z * (o.scale.z - 1) * 1, 0.0235);
      q.g.add(o); // the outline is the tool itself, pressed flat and painted white
      const s = q.slot(a + c.x, y - bb.max.z, 0.026 + (bb.max.y - bb.min.y) / 2, {
        r: 0.13,
        accepts: (t) => t.name === n,
        yaw: q.yaw,
        rot: [PI / 2, 0, 0],
        name: n + ' goes here',
        on: {
          put: () => {
            ok++;
            sound('metal', q.w(a, y, 0), 0.5);
            if (names.every((k2) => slots[k2].thing)) {
              A.sfx('perfect');
              if (once('wall')) {
                A.fx({ sanity: 7 });
                toast('Every tool on its outline. The wall looks like a section drawing.', 4.5);
                say('Uncle Seng', 'Eleven years. First time complete.', 'clap', 3);
              }
            }
          },
          take: () => ok--,
        },
      });
      slots[n] = s;
      const gone = away.includes(n);
      const j = away.indexOf(n),
        t = gone
          ? q.thing(m, [-0.45, -0.1, 0.3, 0.55][j], 0.924, 0.13, 0.9 + j, { kind: 'tool', name: n, mass: 0.4, stuff: 'metal' })
          : q.thing(m, a, y, 0.03, 0, { kind: 'tool', name: n, mass: 0.4, stuff: 'metal', slot: s });
      places[n] = t;
    });
    q.add(w.mesh());
  }

  await ctx.breath?.();
  // ================================================================ water jet, router and mill
  {
    const q = station(G, 48.6 + 2.35, -4.7);
    let run = 0;
    const J = L.G.jet;
    q.add(p().pic('hand', 0.16, 0.86, 0.205, 0.1, 0.13).mesh());
    button(q.add(p().rod('#2f9e58', 0, 0, 0.01, 0.03, 0.02, 'z', 24).mesh(), -0.1, 0.86, 0.2), {
      axis: '-z',
      name: 'Start the jet',
      on: {
        press: () => {
          if (!power[0]) return toast('No power down here.');
          if (run <= 0) run = 7;
        },
      },
    });
    const at = q.w(-2.35, 0.9, -0.9);
    ticks.push((dt) => {
      if (run <= 0) return;
      if (!power[0]) run = 0;
      run -= dt;
      const t = 1 - run / 7,
        a = t * 2 * PI,
        x = 48.3 + Math.cos(a) * 0.5,
        z = -5.5 + Math.sin(a) * 0.4;
      L.GM.set(J[0], x, 1.35, -5.6, 0.16, 0.16, 2.5);
      L.GM.set(J[1], x, 1.08, z, 0.12, 0.36, 0.16);
      L.GM.set(J[2], x, 0.89, z, 0.012 + Math.random() * 0.01, run > 0 ? 0.08 : 0, 0.012);
      if (Math.random() < dt * 14) {
        sound('spark', at, 0.8, 0.6);
        sound('whoosh', at, 0.4, 2.4);
      }
      const [X2, Z2] = W(x, z);
      chips([X2, 0.9, Z2], ['#dff2fa', '#bcdfec'], 2, { v: [0, 1.4, 0], s: 0.008, floor: 0.82 });
      if (run <= 0 && A) {
        if (once('jet')) A.fx({ sanity: 5 });
        A.pass(5, false);
        toast(
          pick([
            'It cuts a perfect circle. The circle sinks. Nobody can reach it.',
            'Water and sand go through 10 mm steel. You think about your 3 mm MDF problems.',
          ]),
          4.5,
        );
      }
    });
  }
  {
    // router: carves a real landscape out of a block, row by row
    const q = station(G, 39.6, -15.7),
      NX = low ? 34 : 88,
      NZ = low ? 20 : 48,
      w = 1.2,
      d = 0.72,
      h = 0.11,
      x0 = -0.3,
      geo = new T.PlaneGeometry(w, d, NX - 1, NZ - 1);
    geo.rotateX(-PI / 2);
    const pa = geo.attributes.position,
      col = new T.Float32BufferAttribute(new Float32Array(NX * NZ * 3), 3);
    geo.setAttribute('color', col);
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: false }),
      block = new T.Mesh(geo, mat);
    block.castShadow = HI;
    block.receiveShadow = true;
    q.add(block, x0, 0.78, 0);
    q.add(
      p()
        .box('#c9a87a', 0, 0, 0, w - 0.002, 0.03, d - 0.002)
        .mesh(),
      x0,
      0.778,
      0,
    );
    const sides = new T.Mesh(new T.BufferGeometry(), mat);
    block.add(sides);
    q.solid(x0, 0, w, d, 0.7, 0.88);
    const jobs = [
      ['Hills', (u, v) => 0.45 + 0.3 * Math.sin(u * 7 + v * 2) * Math.cos(v * 5 - u) + 0.2 * Math.sin(u * 13 + v * 9) * 0.6],
      ['Waves', (u, v) => 0.5 + 0.42 * Math.sin(Math.hypot(u - 0.3, v - 0.4) * 34) * (1 - 0.4 * u)],
      [
        'Terraces',
        (u, v) => {
          const k = 0.9 - 0.75 * Math.hypot((u - 0.55) * 1.3, v - 0.5) - 0.06 * Math.sin(u * 20) * Math.sin(v * 9);
          return Math.round(k * 8) / 8;
        },
      ],
      [
        'A face',
        (u, v) => {
          const x = (u - 0.5) * w,
            z = (v - 0.5) * d,
            r = Math.hypot(x, z * 1.05);
          let k = r < 0.3 ? 0.5 + 0.4 * Math.sqrt(1 - (r / 0.3) ** 2) : 0.12;
          for (const s of [-1, 1]) {
            const e = Math.hypot(x - s * 0.1, z + 0.07);
            if (e < 0.04) k -= 0.35 * (1 - (e / 0.04) ** 2) + 0.06;
          }
          const m = Math.hypot(x, z - 0.02);
          if (m > 0.13 && m < 0.165 && z > 0.07) k -= 0.2;
          return k;
        },
      ],
    ];
    let job = 0,
      H = new Float32Array(NX * NZ).fill(h),
      row = -1,
      colI = 0,
      busy = false,
      taken = 0;
    const c1 = new T.Color('#e6cf9f'),
      c2 = new T.Color('#b98a55');
    const paint = (j) => {
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          pa.setY(k, H[k]);
          const s = c1.clone().lerp(c2, clamp(1 - H[k] / h, 0, 1) * 0.9);
          if (HI && j % 3 === 0) s.multiplyScalar(0.95);
          col.setXYZ(k, s.r, s.g, s.b);
        }
      },
      skirt = () => {
        const P = [],
          N = [],
          C = [],
          quad = (a, b, n) => {
            for (const [i, y] of [
              [a, 0],
              [b, 0],
              [b, 1],
              [a, 0],
              [b, 1],
              [a, 1],
            ]) {
              P.push(pa.getX(i), y ? pa.getY(i) : 0, pa.getZ(i));
              N.push(...n);
              C.push(c2.r, c2.g, c2.b);
            }
          };
        for (let i = 0; i + 1 < NX; i++) {
          quad((NZ - 1) * NX + i, (NZ - 1) * NX + i + 1, [0, 0, 1]);
          quad(i + 1, i, [0, 0, -1]);
        }
        for (let j = 0; j + 1 < NZ; j++) {
          quad(j * NX, (j + 1) * NX, [-1, 0, 0]);
          quad((j + 1) * NX + NX - 1, j * NX + NX - 1, [1, 0, 0]);
        }
        const g = sides.geometry;
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      },
      all = () => {
        for (let j = 0; j < NZ; j++) paint(j);
        pa.needsUpdate = col.needsUpdate = true;
        geo.computeVertexNormals();
        skirt();
      };
    all();
    const c = station(G, 42, -17.0),
      scr = canvas(256, 170, () => 0),
      sg = scr.image.getContext('2d'),
      show = () => {
        sg.setTransform(scr.image.width / 256, 0, 0, scr.image.height / 170, 0, 0);
        sg.fillStyle = '#101820';
        sg.fillRect(0, 0, 256, 170);
        sg.fillStyle = '#7fe0a8';
        sg.font = '800 30px Archivo, Arial';
        sg.fillText(jobs[job][0], 14, 38);
        sg.font = '600 21px Archivo, Arial';
        sg.fillStyle = '#cfe0e8';
        sg.fillText(
          power[0] === false ? 'EMERGENCY STOP' : busy ? `Row ${row + 1} of ${NZ}` : row >= NZ ? 'Done. New block?' : 'Ready. Press green',
          14,
          70,
        );
        sg.strokeStyle = '#2f4a58';
        sg.strokeRect(14, 86, 228, 70);
        sg.fillStyle = '#3fae74';
        for (let i = 0; i < 38; i++) {
          const k = jobs[job][1](i / 38, 0.5) * 60;
          sg.fillRect(16 + i * 6, 154 - k, 5, k);
        }
        scr.needsUpdate = true;
      };
    const sm = new T.Mesh(new T.PlaneGeometry(0.4, 0.27), new T.MeshBasicMaterial({ map: scr, toneMapped: false }));
    c.add(sm, -0.06, 1.52, 0.034);
    c.add(p().rb('#23272a', 0, -0.15, 0, 0.44, 0.31, 0.02, 0.008).mesh(), -0.06, 1.52, 0.02);
    show();
    const kn = p();
    kn.rod('#c9ced0', 0, 0, 0.004, 0.036, 0.008, 'z', 30)
      .rod('#2b2d2f', 0, 0, 0.018, 0.027, 0.024, 'z', 26)
      .box('#f4f4ef', 0, 0.012, 0.031, 0.004, 0.014, 0.001);
    knob(c.add(kn.mesh(), -0.2, 1.27, 0.022), {
      axis: 'z',
      min: 0,
      max: 3,
      steps: 3,
      turn: 2.6,
      name: 'Drawing',
      on: {
        change: (v) => {
          if (busy) return toast('It is carving. It cannot change its mind. You can, later.');
          job = v;
          show();
        },
      },
    });
    button(c.add(p().rod('#2f9e58', 0, 0, 0.01, 0.028, 0.02, 'z', 24).mesh(), -0.07, 1.27, 0.022), {
      axis: '-z',
      name: 'Start',
      on: {
        press: () => {
          if (!power[0]) return toast('No power. The red button on the wall.');
          if (busy) return;
          if (row >= 0) {
            H.fill(h);
            all();
          }
          busy = true;
          row = 0;
          colI = 0;
          mo.on = true;
          show();
          toast('Step back and watch. It likes an audience.');
        },
      },
    });
    button(c.add(p().rod('#c9ced0', 0, 0, 0.01, 0.022, 0.02, 'z', 24).mesh(), 0.05, 1.27, 0.022), {
      axis: '-z',
      name: 'New block',
      on: {
        press: () => {
          if (busy) return;
          row = -1;
          H.fill(h);
          all();
          show();
          sound('wood', c.w(0, 1, 0), 0.9);
        },
      },
    });
    stopButton(c, 0.2, 1.27, 0.022, { bare: true });
    const mo = motor(G, q.w(0, 1, 0), {
        pitch: 4,
        speed: 60,
        loud: 0.55,
        work: 'scrape',
        workPitch: 2.6,
        off: () => {
          busy = false;
          show();
        },
      }),
      gan = p(),
      hd = p();
    for (const a of [-1, 1])
      gan
        .rb('#d5d9d9', 0, 0.86, a * 0.93, 0.26, 0.62, 0.07, 0.02)
        .rb('#5a4ba6', 0, 0.85, a * 0.905, 0.3, 0.05, 0.06, 0.01)
        .rod('#6d7376', 0.05, 1.2, a * 0.97, 0.012, 0.01, 'z', 12);
    gan
      .rb('#d5d9d9', 0, 1.3, 0, 0.2, 0.2, 1.9, 0.02)
      .box('#c9ced0', 0.108, 1.34, 0, 0.014, 0.02, 1.76)
      .box('#c9ced0', 0.108, 1.44, 0, 0.014, 0.02, 1.76)
      .rod('#8f9699', 0.112, 1.4, 0, 0.011, 1.76, 'z', 14)
      .box('#e8b22a', -0.102, 1.36, 0, 0.003, 0.05, 1.3);
    for (let i = 0; i < (HI ? 26 : 8); i++)
      gan.rb('#1f2123', 0, 1.5, -0.86 + i * (HI ? 0.034 : 0.1), 0.05, 0.035, HI ? 0.028 : 0.08, 0.006);
    hd.rb('#5a4ba6', 0.15, 1.14, 0, 0.06, 0.4, 0.2, 0.012)
      .cyl('#c9ced0', 0.24, 1.02, 0, 0.05, 0.3, 0.05, 28)
      .cyl('#2b2d2f', 0.24, 1.32, 0, 0.052, 0.07, 0.045, 28)
      .cyl('#8f9699', 0.24, 0.965, 0, 0.022, 0.06, 0.034, 20)
      .cyl('#e8b22a', 0.24, 0.875, 0, 0.006, 0.1, 0.006, 10)
      .lathe(
        '#2b2d2f',
        [
          [0.09, 0],
          [0.09, 0.03],
          [0.055, 0.045],
          [0.05, 0.045],
        ],
        0.24,
        0.985,
        0,
      )
      .tube(
        '#8f9699',
        [
          [0.3, 1.02, 0.05],
          [0.4, 1.2, 0.05],
          [0.3, 1.7, 0],
          [0, 1.9, -0.1],
        ],
        0.03,
      )
      .tube(
        '#1b1d1f',
        [
          [0.24, 1.39, 0],
          [0.2, 1.6, 0],
          [0.02, 1.54, -0.1],
        ],
        0.008,
      );
    if (HI)
      for (let i = 0; i < 36; i++) {
        const a = i * 0.1745;
        hd.bar(
          '#d9d2bd',
          [0.24 + Math.cos(a) * 0.084, 0.99, Math.sin(a) * 0.084],
          [0.24 + Math.cos(a) * 0.088, 0.93, Math.sin(a) * 0.088],
          0.004,
          4,
        );
      }
    const gm = q.add(gan.mesh()),
      hm = new T.Group();
    q.add(hm);
    hm.add(hd.mesh());
    const place = (x, y, z) => {
      gm.position.x = x - 0.24;
      hm.position.set(x - 0.24, y, z);
    };
    place(1.2, 0.1, -0.5);
    ticks.push((dt) => {
      const live = busy && mo.v > 0.5,
        x = q.x + x0 - w / 2 + ((row % 2 ? NX - 1 - colI : colI) / (NX - 1)) * w,
        z = q.z - d / 2 + (clamp(row, 0, NZ - 1) / (NZ - 1)) * d;
      {
        const k = Math.min(1, dt * (live ? 30 : 2.5)),
          tx = busy ? x - q.x : 1.2,
          tz = busy ? z - q.z : -0.5,
          ty = live ? -0.045 : 0.1;
        place(
          gm.position.x + 0.24 + (tx - gm.position.x - 0.24) * k,
          hm.position.y + (ty - hm.position.y) * Math.min(1, dt * 6),
          hm.position.z + (tz - hm.position.z) * k,
        );
      }
      if (!live) return;
      colI += dt * NX * (low ? 1.5 : 1.9);
      const c0 = Math.floor(colI);
      mo.load = 0.7;
      const j = row;
      for (let i = 0; i <= Math.min(NX - 1, c0); i++) {
        const k = row % 2 ? NX - 1 - i : i,
          id = j * NX + k;
        H[id] = Math.min(H[id], clamp(jobs[job][1](k / (NX - 1), j / (NZ - 1)), 0.04, 1) * h);
      }
      if (q.here && Math.random() < 0.8) {
        const [X2, Z2] = W(x, z);
        chips([X2, 0.88, Z2], ['#e6cf9f', '#d3b27c'], 3, { v: [0, 1, 0], s: 0.006, floor: 0.78 });
      }
      if (c0 >= NX - 1) {
        paint(j);
        row++;
        colI = 0;
        pa.needsUpdate = col.needsUpdate = true;
        if (row % 3 === 0 || row >= NZ) {
          geo.computeVertexNormals();
          show();
        }
        if (row >= NZ) {
          busy = false;
          mo.on = false;
          skirt();
          show();
          if (A) {
            A.sfx('good');
            if (once('cnc')) {
              A.fx({ sanity: 7 });
              A.pass(20, false);
              toast(`${jobs[job][0]}, out of a solid block. You run a hand over it. Everybody does.`, 4.5);
            }
            taken++;
          }
        }
      }
    });
  }
  {
    // mill: slide the door shut, press, watch through the window
    const q = station(G, 44.6, -18.3);
    view(q, 0, 1.6, [-0.1, 1.15, 0.6]);
    const dr = p();
    dr.rb('#c3c9c8', 0, 0, 0, 0.62, 1.0, 0.024, 0.006)
      .glass(0, 0.33, 0.004, 0.46, 0.52, 0.03)
      .box('#6d7376', 0, 0.3, 0.013, 0.5, 0.03, 0.004)
      .box('#6d7376', 0, 0.84, 0.013, 0.5, 0.03, 0.004)
      .rb('#2b2d2f', -0.24, 0.36, 0.034, 0.026, 0.34, 0.03, 0.01);
    const door = slider(q.add(dr.mesh(), 0.18, 0.64, 0.655), {
      axis: 'x',
      max: 0.5,
      value: 0.5,
      mass: 14,
      name: 'Safety door',
      stuff: 'metal',
      on: {
        open: () => {
          if (run > 0) {
            run = 0;
            mo.stop();
            say('Uncle Seng', 'You open the door, it stops. It is smarter than all of us.', 'point', 3);
          }
        },
      },
    });
    const part = new T.Group(),
      pm = p();
    pm.rb('#c9ced0', 0, 0, 0, 0.12, 0.06, 0.09, 0.004);
    q.add(part, 0.14, 1.0, 0.45);
    part.add(pm.mesh());
    const cut = p();
    cut.rod('#8f979b', 0, 0.061, 0, 0.035, 0.002, 'z', 30);
    const spin = q.add(
      p().cyl('#8f9699', 0, 0.09, 0, 0.022, 0.09, 0.03, 18).cyl('#e8b22a', 0, 0, 0, 0.007, 0.09, 0.007, -4).mesh(),
      0.14,
      1.07,
      0.45,
    );
    q.add(p().box('#2b2f31', 0, 0, 0, 0.62, 0.62, 0.01).box('#5b6265', 0, 0.0, 0.1, 0.5, 0.04, 0.2).mesh(), 0.18, 0.96, 0.3);
    let run = 0;
    const at = q.w(0.14, 1.1, 0.5),
      mo = motor(G, at, { pitch: 3.4, speed: 50, off: () => (run = 0) });
    void cut;
    button(q.add(p().rod('#2f9e58', 0, 0, 0.008, 0.028, 0.016, 'z', 24).mesh(), -0.9, 1.0, 0.725), {
      axis: '-z',
      name: 'Cycle start',
      on: {
        press: () => {
          if (!power[0]) return toast('No power down here.');
          if (door.value > 0.02) {
            A.sfx('bad');
            toast('Door open. The mill waits. It has all day.');
            return guide(q.w(0.4, 1.2, 0.7));
          }
          run = 9;
          mo.on = true;
        },
      },
    });
    ticks.push((dt) => {
      spin.rotation.y = mo.a;
      if (run <= 0) return;
      run -= dt;
      const t = 9 - run;
      spin.position.set(0.14 + Math.sin(t * 2.2) * 0.05, 1.062 - t * 0.003, 0.45 + Math.cos(t * 1.7) * 0.035);
      mo.load = 0.8;
      chips(q.w(spin.position.x, 1.07, spin.position.z), ['#e9eef0', '#bfe3f2', '#c9ced0'], 3, { v: [0, 0.9, 0], s: 0.006, floor: 0.98 });
      if (run <= 0) {
        mo.on = false;
        A?.sfx('good');
        if (A && once('mill')) A.fx({ sanity: 4 });
        toast('One aluminium bracket, 0.01 mm off. In your model that would be a hair.');
      }
    });
  }

  // ================================================================ lathe: two hand wheels, a brass bar, any shape one likes
  {
    const [lx, lz] = L.west(3.6, 0.95),
      q = station(G, lx, lz, L.wr),
      N = low ? 40 : 90,
      SEG = low ? 14 : 40,
      x0 = -0.2,
      x1 = 0.24,
      cy = 1.12,
      R = 0.034,
      prof = new Float32Array(N).fill(R),
      geo = new T.BufferGeometry(),
      P = new Float32Array(N * (SEG + 1) * 3),
      NN = new Float32Array(N * (SEG + 1) * 3),
      ix = [];
    for (let i = 0; i + 1 < N; i++)
      for (let k = 0; k < SEG; k++) {
        const a = i * (SEG + 1) + k,
          b = a + SEG + 1;
        ix.push(a, a + 1, b, a + 1, b + 1, b);
      }
    geo.setIndex(ix);
    geo.setAttribute('position', new T.BufferAttribute(P, 3));
    geo.setAttribute('normal', new T.BufferAttribute(NN, 3));
    const shape = () => {
      for (let i = 0; i < N; i++) {
        const s = (prof[Math.min(N - 1, i + 1)] - prof[Math.max(0, i - 1)]) / ((2 * (x1 - x0)) / N),
          l = Math.hypot(1, s);
        for (let k = 0; k <= SEG; k++) {
          const a = (k / SEG) * 2 * PI,
            o = (i * (SEG + 1) + k) * 3;
          P[o] = x0 + ((x1 - x0) * i) / (N - 1);
          P[o + 1] = Math.cos(a) * prof[i];
          P[o + 2] = Math.sin(a) * prof[i];
          NN[o] = -s / l;
          NN[o + 1] = Math.cos(a) / l;
          NN[o + 2] = Math.sin(a) / l;
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      geo.computeBoundingSphere();
    };
    shape();
    view(q, 0, 1.15, [0, 1.05, 0.05], { r: 0.8 });
    const brass = new T.MeshStandardMaterial({ color: '#d9ae52', metalness: 0.85, roughness: 0.28 }),
      bar = new T.Mesh(geo, brass);
    bar.castShadow = HI;
    const sp = new T.Group();
    sp.add(bar);
    const ck = p();
    ck.rod('#c1c6c8', -0.29, 0, 0, 0.12, 0.09, 'x', 40);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      ck.rb('#8d9497', -0.23, Math.cos(a) * 0.055 - 0.016, Math.sin(a) * 0.055, 0.04, 0.032, 0.032, 0.005, 0, a).rod(
        '#22282b',
        -0.29,
        Math.cos(a + 1) * 0.121,
        Math.sin(a + 1) * 0.121,
        0.009,
        0.09,
        'x',
        6,
      );
    }
    sp.add(ck.mesh());
    q.add(sp, 0, cy, 0);
    const mo = motor(G, q.w(0, cy, 0), { pitch: 1.7, speed: 26, work: 'scrape', workPitch: 3, off: () => sw.set(0) });
    const cr = p();
    cr.rb('#6b7275', 0, 0.87, 0.04, 0.24, 0.09, 0.52, 0.012);
    const car = q.add(cr.mesh(), 0, 0, 0),
      tp = p();
    tp.rb('#7b8285', 0, 0.96, 0.17, 0.12, 0.05, 0.2, 0.01)
      .rb('#4b5154', 0, 1.01, 0.14, 0.09, 0.07, 0.09, 0.008)
      .box('#c9ced0', 0, 1.105, 0.085, 0.014, 0.016, 0.12)
      .box('#e8b22a', 0, 1.112, 0.028, 0.012, 0.009, 0.012);
    for (const a of [-1, 1]) tp.cyl('#2b2d2f', a * 0.028, 1.08, 0.14, 0.008, 0.016, 0.008, -6);
    const tool = q.add(tp.mesh());
    const wh = (r) => {
      const b = p();
      wheel(b, 0, 0, 0, r);
      return b.mesh();
    };
    let tx = 0.5,
      tr = 0.05,
      last = 0,
      warn = 0;
    const put = () => {
      const x = x0 + (x1 - x0) * tx;
      car.position.x = x;
      tool.position.set(x, 0, tr - 0.02);
      wx.mesh.position.x = x - 0.14;
      wr2.mesh.position.x = x;
    };
    const wx = knob(q.add(wh(0.075), 0, 0.93, 0.33), {
        axis: 'z',
        turn: 25,
        value: 0.5,
        friction: 6,
        name: 'Along',
        on: {
          change: (v) => {
            tx = v;
            put();
          },
        },
      }),
      wr2 = knob(q.add(wh(0.055), 0, 1.0, 0.36), {
        axis: 'z',
        turn: 13,
        value: 0,
        friction: 8,
        name: 'Depth',
        on: {
          change: (v) => {
            tr = 0.05 - v * 0.046;
            put();
          },
        },
      });
    put();
    const sw = button(q.add(p().rb('#2f9e58', 0, 0, 0, 0.05, 0.036, 0.014, 0.004).mesh(), -0.62, 0.992, 0.24), {
      axis: '-z',
      toggle: true,
      name: 'Power',
      on: {
        change: (v) => {
          if (!v) {
            mo.on = false;
            return;
          }
          if (!power[0]) {
            toast('No power down here.');
            return sw.set(0);
          }
          if (!ready('Uncle Seng')) return sw.set(0);
          mo.on = true;
          if (once('lathehint')) toast('Big wheel: along the bar. Small wheel: deeper. Little by little.');
        },
      },
    });
    button(q.add(p().rb(COL.red, 0, 0, 0, 0.05, 0.036, 0.018, 0.005).mesh(), -0.55, 0.992, 0.242), {
      axis: '-z',
      name: 'Off',
      on: { press: () => sw.set(0) },
    });
    ticks.push((dt) => {
      sp.rotation.x = -mo.a;
      if (mo.v < 0.4 || !q.here) return;
      const i0 = Math.round(tx * (N - 1)),
        r = Math.max(0.004, tr - 0.02 + 0.022 - 0.0),
        nose = low ? 1 : 2;
      let deep = 0;
      for (let i = i0 - nose; i <= i0 + nose; i++) {
        if (i < 0 || i >= N) continue;
        const t = r + Math.abs(i - i0) * 0.0006,
          c = prof[i] - t;
        if (c > 0) {
          deep = Math.max(deep, c);
          prof[i] = Math.max(t, prof[i] - dt * 0.05);
        }
      }
      if (deep > 0) {
        shape();
        mo.load = clamp(deep * 220, 0.3, 1);
        chips(q.w(x0 + (x1 - x0) * tx, cy, 0.03), ['#e7c069', '#cfa143'], 2, { s: 0.006, l: 3, v: [0, 0.6, 0.2], floor: 0.55 });
        last += dt;
        if (deep > 0.011) {
          warn += dt;
          if (Math.random() < 0.3) sound('squeak', q.w(0, cy, 0), 0.8, 1.6);
          if (warn > 0.7) {
            warn = 0;
            mo.stop();
            sound('clack', q.w(0, cy, 0), 1, 0.6);
            A?.sfx('bad');
            say('Uncle Seng', 'Too deep. It bit, it stopped, it is offended. *sigh* Back off half a turn.', 'facepalm', 3);
          }
        } else warn = Math.max(0, warn - dt);
        if (last > 9 && A && once('lathe')) {
          A.fx({ sanity: 8 });
          A.pass(10, false);
          toast('Curls of brass everywhere. You made a shape that has no name.');
        }
      }
    });
    // take it off the machine: a real copy of what one has turned
    button(q.add(p().rb('#e8b22a', 0, 0, 0, 0.05, 0.036, 0.016, 0.005).mesh(), -0.48, 0.992, 0.241), {
      axis: '-z',
      name: 'Part off',
      verb: 'cut it off',
      on: {
        press: () => {
          if (mo.v > 0.1) {
            toast('Stop the chuck first. Hands are for later.');
            return;
          }
          if (Math.min(...prof) > R - 0.001) {
            toast('It is still just a bar.');
            return;
          }
          const b = new Build();
          b.surface('brushed').lathe(
            '#d9ae52',
            [
              [0, 0],
              ...Array.from({ length: 30 }, (_, i) => [prof[Math.round((i / 29) * (N - 1))], (i / 29) * (x1 - x0) * 0.6]),
              [0, (x1 - x0) * 0.6],
            ],
            0,
            0,
            0,
            { seg: 20 },
          );
          q.thing(b.mesh(brass), 0.75, 0.88, 0.42, 0, {
            shape: 'cyl',
            kind: 'brass',
            name: 'Brass thing',
            mass: 0.6,
            stuff: 'metal',
            awake: true,
          });
          sound('metal', q.w(0, 1, 0), 0.9);
          prof.fill(R);
          shape();
          wr2.set(0);
          toast('A paperweight. Or a chess piece. Or a column, 1:20.');
        },
      },
    });
    hook(station(G, ...L.west(5.15, 0.12), L.wr), 0, 1.5, 0);
  }

  // ================================================================
  await level2(X);
  let slow = 0,
    lastX = 1e9,
    dayWas = null;
  ctx.update((dt, t, P, S2) => {
    P0 = P;
    X.dt = dt;
    const a = g1.visible || g2.visible;
    if (!a) {
      if (mark.visible) mark.visible = false;
      chipM.visible = false;
      return;
    }
    clock += dt;
    if ((slow -= dt) < 0 || Math.abs(P.x - lastX) > 2) {
      slow = 0.3;
      lastX = P.x;
      for (const s of stations) s.g.visible = Math.hypot(s.X - P.x, s.Z - P.z) < s.near && Math.abs(P.y - s.K.y) < 3.2;
      const d = L.day(S2);
      if (d !== dayWas) {
        if (dayWas) X.resetDust();
        dayWas = d;
        L.isTrained = !!S2.flags?.fab_trained;
        X.light?.();
        X.newDay?.(S2);
      }
    }
    for (const f of ticks) f(dt);
  });
  return X;
}
