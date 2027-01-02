// The grand piano under the glass: 88 keys that go down under a finger, a pointer or the letters of the keyboard, a lid with a prop, a bench,
// a hall that answers half a second later, and people who stop to listen. All sound is made here, all music is old enough or our own.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, prism } from '../../engine/kit.js';
import { closeup, gain, around, say, clamp, pick } from './centre_close.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  game = () => globalThis.__leme;
const BLACK = [1, 3, 6, 8, 10],
  isB = (m) => BLACK.includes(m % 12),
  LO = 21,
  HI = 108;
// ---- sound: one string per four semitones is worked out once and then played faster or slower
let ear = null;
function hall() {
  const G = game(),
    A = G?.audio;
  if (ear && ear.ac === A?.ac) return ear.ac.state === 'running' ? ear : null;
  if (!A?.ac || A.ac.state !== 'running') return null;
  const ac = A.ac,
    dry = ac.createGain(),
    wet = ac.createDelay(1),
    back = ac.createGain(),
    lp = ac.createBiquadFilter(),
    w = ac.createGain();
  dry.gain.value = 0.9;
  wet.delayTime.value = 0.31;
  back.gain.value = 0.34;
  lp.type = 'lowpass';
  lp.frequency.value = 2300;
  w.gain.value = 0.26;
  dry.connect(A.out);
  dry.connect(wet);
  wet.connect(lp);
  lp.connect(back);
  back.connect(wet);
  lp.connect(w);
  w.connect(A.out);
  return (ear = { ac, dry, bufs: {} });
}
function string(E, base) {
  if (E.bufs[base]) return E.bufs[base];
  const ac = E.ac,
    sr = 22050,
    f = 440 * 2 ** ((base - 69) / 12),
    len = clamp(3.4 - (base - 40) * 0.03, 0.9, 3.4),
    n = Math.floor(sr * len),
    b = ac.createBuffer(1, n, sr),
    d = b.getChannelData(0),
    P = Math.min(9, Math.floor(9000 / f));
  for (let k = 1; k <= P; k++) {
    const fk = f * k * Math.sqrt(1 + 0.0004 * k * k),
      a = (k === 1 ? 1 : 0.62 / k ** 1.05) * (k % 7 === 0 ? 0.3 : 1),
      dec = ((1.1 + k * 0.55 + (base - 40) * 0.028) / len) * 2.2,
      w = (2 * PI * fk) / sr;
    let c = 1,
      s = 0,
      e = a;
    const cw = Math.cos(w),
      sw = Math.sin(w),
      q = Math.exp(-dec / sr);
    for (let i = 0; i < n; i++) {
      d[i] += s * e;
      const c2 = c * cw - s * sw;
      s = s * cw + c * sw;
      c = c2;
      e *= q;
    }
  }
  for (let i = 0; i < 500; i++) d[i] += (Math.random() * 2 - 1) * 0.16 * (1 - i / 500) ** 3;
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
  for (let i = 0; i < n; i++) d[i] *= (0.5 / top) * Math.min(1, i / 60) * Math.min(1, (n - i) / 900);
  return (E.bufs[base] = b);
}
let voices = 0;
export function strike(m, vel = 0.8, dist = 0) {
  const E = hall();
  if (!E || voices > 22 || game()?.S?.mute) return null;
  const base = clamp(Math.round(m / 4) * 4, 24, 104),
    s = E.ac.createBufferSource(),
    g = E.ac.createGain(),
    t = E.ac.currentTime;
  s.buffer = string(E, base);
  s.playbackRate.value = 2 ** ((m - base) / 12);
  g.gain.value = (0.42 * vel) / (1 + (dist / 7) ** 1.6);
  s.connect(g).connect(E.dry);
  s.start(t);
  voices++;
  s.onended = () => {
    voices--;
    g.disconnect();
  };
  return {
    stop(r = 0.16) {
      try {
        g.gain.setTargetAtTime(0, E.ac.currentTime, r);
        s.stop(E.ac.currentTime + r * 7);
      } catch {
        /* gone */
      }
    },
  };
}

const N = (s) =>
  s.split(' ').map((q) => {
    const [n, d] = q.split(':'),
      o = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[n[0]],
      sh = n[1] === '#' ? 1 : 0;
    return [12 * (+n[1 + sh] + 1) + o + sh, +(d ?? 1)];
  });
export const SONGS = {
  joy: ['Ode to Joy', N('e4 e4 f4 g4 g4 f4 e4 d4 c4 c4 d4 e4 e4:1.5 d4:.5 d4:2 e4 e4 f4 g4 g4 f4 e4 d4 c4 c4 d4 e4 d4:1.5 c4:.5 c4:2')],
  star: [
    'Twinkle, twinkle',
    N(
      'c4 c4 g4 g4 a4 a4 g4:2 f4 f4 e4 e4 d4 d4 c4:2 g4 g4 f4 f4 e4 e4 d4:2 g4 g4 f4 f4 e4 e4 d4:2 c4 c4 g4 g4 a4 a4 g4:2 f4 f4 e4 e4 d4 d4 c4:2',
    ),
  ],
  thu: ['Thursday, 3 am', N('a4 c5 e5:2 d5 c5 a4:2 g4 a4 c5:2 b4 g4 e4:2 a4 c5 e5:2 g5 e5 d5:2 c5 b4 a4 g4 a4:3')],
};
// what Marcus plays: broken chords and a tune that never quite ends
const CHORDS = [
    [45, 52, 57, 60, 64],
    [41, 48, 53, 57, 60],
    [48, 55, 60, 64, 67],
    [43, 50, 55, 59, 62],
  ],
  TOPS = [
    [76, 72, 74],
    [72, 69, 77],
    [79, 76, 72],
    [74, 71, 67],
  ];

export function piano(ctx, { G, PN, snd }) {
  const [X, Z, ry] = PN,
    low = ctx.low,
    c = Math.cos(ry),
    s = Math.sin(ry),
    W = (a, y, d) => [X + c * a + s * d, y, Z - s * a + c * d],
    gloss = painted({ roughness: 0.16, envMapIntensity: 1.25 }, 0),
    KW = 0.02355,
    W52 = KW * 52,
    KY = 0.735,
    KZ = 0.27,
    KD = 0.15; // whites: middle of the row at z = KZ, KD deep
  const root = new T.Group();
  root.position.set(X, 0.05, Z);
  root.rotation.y = ry;
  G.add(root);
  root.updateMatrixWorld(true);
  // ---- body: the outline a grand has, bent once at the tail and once at the waist
  const sh = new T.Shape();
  sh.moveTo(-0.74, 0.02);
  sh.lineTo(0.74, 0.02);
  sh.lineTo(0.74, 0.5);
  sh.bezierCurveTo(0.74, 0.86, 0.46, 0.92, 0.3, 1.16);
  sh.bezierCurveTo(0.16, 1.38, 0.12, 1.78, -0.28, 1.8);
  sh.bezierCurveTo(-0.6, 1.81, -0.74, 1.62, -0.74, 1.36);
  sh.closePath();
  const O = sh
      .getPoints(low ? 8 : 26)
      .map((p) => [p.x, -p.y])
      .slice(0, -1),
    inner = (d) => O.map(([x, z]) => [x * (1 - d * 1.35), (z + 0.75) * (1 - d) - 0.75]);
  const b = new Build();
  b.surface('plastic');
  b.add(prism(O, 0.32, 0.012), '#101214', 0, 0.62, 0);
  b.surface('metal').add(prism(inner(0.05), 0.004, 0), '#b98d3c', 0, 0.941, 0);
  b.surface('plastic');
  for (let i = 0; i < 9; i++) {
    const a = -0.55 + i * 0.13;
    b.bar('#8a6a2c', [a, 0.947, -0.16], [a * 0.55 - 0.12, 0.947, -1.35 + Math.abs(i - 2) * 0.1], 0.006, 6);
  }
  for (let i = 0; i < (low ? 14 : 44); i++) {
    const u = i / (low ? 13 : 43),
      a = -0.6 + u * 1.2;
    b.bar('#cfd3d1', [a, 0.956, -0.2], [a * 0.5 - 0.16 + u * 0.1, 0.956, -1.6 + u * 1.12], 0.0011, 3);
  }
  b.box('#6d1f1b', 0, 0.952, -0.24, 1.2, 0.012, 0.03).box('#15171a', 0, 0.95, -0.13, 1.3, 0.03, 0.06);
  for (let i = 0; i < (low ? 0 : 40); i++) b.cyl('#c9ccc9', -0.6 + i * 0.0308, 0.975, -0.12 - (i % 3) * 0.012, 0.003, 0.016, 0.003, 6);
  b.rbox('#101214', 0, 0.62, 0.17, 1.49, 0.1, 0.42, 0.012)
    .rbox('#101214', -0.7, 0.62, 0.2, 0.09, 0.19, 0.36, 0.014)
    .rbox('#101214', 0.7, 0.62, 0.2, 0.09, 0.19, 0.36, 0.014)
    .box('#6b1712', 0, 0.742, 0.187, 1.25, 0.008, 0.008)
    .rbox('#101214', 0, 0.735, 0.13, 1.33, 0.2, 0.05, 0.012)
    .rbox('#101214', 0, 0.72, 0.375, 1.32, 0.028, 0.03, 0.008); // key bed, cheeks, fall board, slip
  b.rbox('#101214', 0, 0.955, 0.02, 0.86, 0.25, 0.018, 0.008, 0, -0.28).rbox('#101214', 0, 0.95, 0.075, 0.86, 0.014, 0.05, 0.005); // music desk
  for (const [x, z] of [
    [-0.6, 0.16],
    [0.6, 0.16],
    [-0.32, -1.38],
  ]) {
    b.lathe(
      '#101214',
      [
        [0.045, 0.09],
        [0.036, 0.14],
        [0.044, 0.2],
        [0.062, 0.42],
        [0.066, 0.56],
        [0.055, 0.62],
        [0.07, 0.63],
      ],
      x,
      0,
      z,
    );
    b.surface('metal')
      .cyl('#c9a24a', x, 0.05, z, 0.026, 0.045, 0.022, 16)
      .add(new T.TorusGeometry(0.024, 0.009, 10, 22), '#c9a24a', x, 0.032, z, 0.6)
      .surface('plastic');
  }
  b.bar('#101214', [-0.12, 0.62, -0.05], [-0.1, 0.12, 0.05], 0.018, 10)
    .bar('#101214', [0.12, 0.62, -0.05], [0.1, 0.12, 0.05], 0.018, 10)
    .rbox('#101214', 0, 0.09, 0.06, 0.34, 0.07, 0.12, 0.012);
  b.surface('metal');
  for (const x of [-0.075, 0, 0.075]) b.rbox('#c9a24a', x, 0.09, 0.15, 0.03, 0.012, 0.13, 0.006, 0, 0.09);
  b.surface();
  const body = b.mesh(gloss);
  root.add(body);
  {
    const m = W(0, 0, -0.72);
    ctx.rbox(m[0], m[2], 1.46, 1.75, ry, 0, 0.98, false);
    const f = W(0, 0, 0.17);
    ctx.rbox(f[0], f[2], 1.48, 0.42, ry, 0, 0.76, false);
  }
  // ---- lid on its hinges, with a prop. value 0 = shut
  const L2 = O.map(([x, z]) => [x + 0.755, Math.min(z, -0.1)]),
    lb = new Build().surface('plastic').add(prism(L2, 0.022, 0.008), '#121417', 0, 0, 0),
    lid = lb.mesh(gloss);
  lid.position.set(-0.755, 0.944, 0);
  root.add(lid);
  const prop = new Build().surface('plastic').bar('#121417', [0, 0, 0], [0, 0.74, 0], 0.009, 10).mesh(gloss);
  prop.position.set(0.66, 0.945, -0.5);
  root.add(prop);
  const setProp = (v) => {
    prop.visible = v > 0.42;
    if (!prop.visible) return;
    const r = 1.3,
      x = -0.755 + Math.cos(v) * r,
      y = 0.944 + Math.sin(v) * r,
      dx = x - 0.66,
      dy = y - 0.945,
      l = Math.hypot(dx, dy);
    prop.rotation.set(0, 0, -Math.atan2(dx, dy));
    prop.scale.y = l / 0.74;
  };
  let sayLid = 0;
  ctx.hinge({
    mesh: lid,
    axis: 'z',
    min: 0,
    max: 0.78,
    value: 0.62,
    mass: 14,
    name: 'piano lid',
    stuff: 'wood',
    sound: 'thud',
    on: {
      change: setProp,
      close: (h) => {
        const p = [0, 0, 0];
        void p;
        for (const m of [33, 40, 46]) strike(m, 0.25);
        const f = around(X, 0, Z, 6)[0];
        if (Math.abs(h.vel) > 0.8 && !sayLid++) say(f, 'Gently! It is older than us.', 'startled', 2);
      },
    },
  });
  setProp(0.62);
  // ---- keys: two meshes, 52 and 36, each key turns about its back edge
  const mk = (n, g, m) => {
      const q = new T.InstancedMesh(g, m, n);
      q.instanceMatrix.setUsage(T.DynamicDrawUsage);
      q.frustumCulled = false;
      q.receiveShadow = true;
      q.userData.live = true;
      root.add(q);
      return q;
    },
    ivory = new T.MeshStandardMaterial({ roughness: 0.26, color: '#fff' }),
    ebony = new T.MeshStandardMaterial({ roughness: 0.32, color: '#fff' });
  const wg = new Build().rbox('#fff', 0, -0.012, KD / 2, KW - 0.0009, 0.014, KD, low ? 0.001 : 0.0018).geo(),
    bg = (() => {
      const g = new T.BoxGeometry(0.0112, 0.013, 0.095, 1, 1, 1).translate(0, 0.0065, 0.0475),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) > 0.01) {
          p.setX(i, p.getX(i) * 0.78);
          if (p.getZ(i) > 0.05) p.setZ(i, 0.087);
        }
      g.computeVertexNormals();
      return g;
    })(),
    white = mk(52, wg, ivory),
    black = mk(36, bg, ebony),
    col = new T.Color(),
    m4 = new T.Matrix4(),
    q4 = new T.Quaternion(),
    E = new T.Euler(),
    one = V(1, 1, 1);
  const keys = [];
  {
    let w = 0,
      k = 0;
    for (let m = LO; m <= HI; m++)
      keys.push(
        isB(m)
          ? { m, b: true, i: k++, x: -W52 / 2 + w * KW, d: 0, t: 0 }
          : { m, b: false, i: w++, x: -W52 / 2 + (w - 0.5) * KW, d: 0, t: 0 },
      );
  }
  const key = (m) => keys[m - LO];
  const place = (k) => {
      const z0 = KZ - KD / 2;
      m4.compose(V(k.x, KY + 0.012 + (k.b ? 0.0005 : 0), z0), q4.setFromEuler(E.set(k.d * (k.b ? 0.075 : 0.058), 0, 0)), one);
      const M = k.b ? black : white;
      M.setMatrixAt(k.i, m4);
      M.instanceMatrix.needsUpdate = true;
    },
    tint = (k, c2) => {
      const M = k.b ? black : white;
      M.setColorAt(k.i, col.set(c2 ?? (k.b ? '#17181b' : '#f6f1e4')));
      M.instanceColor.needsUpdate = true;
    };
  for (const k of keys) {
    place(k);
    tint(k);
  }
  const live = new Set(),
    hold = new Map(); /** A key goes down. who = finger, or a time in seconds. */
  function down(m, vel = 0.8, dist = 0) {
    const k = key(m);
    if (!k) return;
    k.t = 1;
    k.n = (k.n ?? 0) + 1;
    live.add(k);
    k.v?.stop(0.05);
    k.v = strike(m, vel, dist);
    lastNote = clock;
    air(k);
    notes++;
  }
  const up = (m) => {
    const k = key(m);
    if (!k) return;
    k.n = Math.max(0, (k.n ?? 1) - 1);
    if (k.n) return;
    k.t = 0;
    live.add(k);
    k.v?.stop(pedal ? 0.9 : 0.13);
  };
  let pedal = false,
    clock = 0,
    lastNote = -9,
    notes = 0;
  const keyTick = (dt) => {
    for (const k of live) {
      k.d += (k.t - k.d) * Math.min(1, dt * (k.t ? 42 : 20));
      if (Math.abs(k.t - k.d) < 0.01) {
        k.d = k.t;
        if (!k.t) live.delete(k);
      }
      place(k);
    }
  };
  /** Local place on the keys -> midi, or 0. */
  const under = (a, d) => {
    const z0 = KZ - KD / 2;
    if (d < z0 - 0.02 || d > KZ + KD / 2 + 0.03) return 0;
    const w = clamp(Math.floor((a + W52 / 2) / KW), 0, 51),
      k = keys.find((q) => !q.b && q.i === w);
    if (d < z0 + 0.092) for (const n of [k.m - 1, k.m + 1]) if (n >= LO && n <= HI && isB(n) && Math.abs(key(n).x - a) < 0.0075) return n;
    return k.m;
  };
  // ---- little notes in the air
  const ng = new Build();
  ng.ball('#fff', 0, 0, 0, [0.055, 0.038, 0.02], 12, 0, 0, 0.4)
    .box('#fff', 0.05, 0, 0, 0.011, 0.26, 0.011)
    .box('#fff', 0.085, 0.21, 0, 0.08, 0.042, 0.011, 0, 0, -0.5);
  const AN = low ? 8 : 16,
    notesM = new T.InstancedMesh(ng.geo(), new T.MeshBasicMaterial({ color: '#c8e04e' }), AN),
    airs = [];
  notesM.count = 0;
  notesM.frustumCulled = false;
  G.add(notesM);
  const air = (k) => {
    if (airs.length >= AN) airs.shift();
    const p = W(k.x, 1.25, -0.1);
    airs.push([...p, 0, Math.random() - 0.5]);
  };
  function airTick(dt, P) {
    for (let i = airs.length - 1; i >= 0; i--) {
      const a = airs[i];
      a[3] += dt;
      a[1] += dt * 0.5;
      a[0] += Math.sin(a[3] * 3 + a[4] * 9) * dt * 0.22;
      if (a[3] > 2.2) airs.splice(i, 1);
    }
    notesM.count = airs.length;
    airs.forEach((a, i) => {
      const q = Math.min(1, a[3] * 5, (2.2 - a[3]) * 2);
      m4.compose(V(a[0], a[1], a[2]), q4.setFromEuler(E.set(0, Math.atan2(P.x - X, P.z - Z), a[4])), V(q, q, q));
      notesM.setMatrixAt(i, m4);
    });
    notesM.instanceMatrix.needsUpdate = true;
  }

  // ---- with the hand, standing: one finger, sliding makes a run
  const bed = new T.Mesh(
    new T.PlaneGeometry(W52, KD + 0.03).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
  );
  bed.position.set(0, KY + 0.017, KZ);
  root.add(bed);
  let cur = 0;
  const slide = (p) => {
    if (!p) return;
    const m = under(p[0], KZ - p[1]);
    if (m === cur) return;
    if (cur) up(cur);
    cur = m;
    if (m) {
      down(m, 0.75);
      hear(1);
    }
  };
  ctx.surface({
    mesh: bed,
    w: W52,
    h: KD + 0.03,
    face: 'y',
    tools: ['finger'],
    color: 'rgba(0,0,0,0)',
    width: 0.001,
    verb: 'play',
    name: 'piano',
    on: {
      grab: () => slide(ctx.hands?.grab?.last),
      stroke: (p) => slide(p),
      release: () => {
        if (cur) up(cur);
        cur = 0;
      },
    },
  });
  // people nearby stop and turn to whoever plays
  let heard = 0,
    clapT = 0;
  function hear(k) {
    heard += k;
    for (const f of around(X, 0, Z, 8.5, (q) => q.o.pose === 'walk')) f.stop = Math.max(f.stop, 2.2);
    if (heard > 28) {
      heard = 0;
      const f = around(X, 0, Z, 9)[0];
      if (clock - clapT > 25) {
        clapT = clock;
        say(f, pick(['Wah, who is that?', 'Shh, listen.', 'Play the one from the lift!', 'Not bad, sia.']), 'talk', 2.2);
      }
    }
  }

  // ---- sitting down: both hands, close
  async function sit(api, song0 = null) {
    let base = 60,
      song = song0 ? SONGS[song0][1] : null,
      at = 0,
      good = 0,
      bad = 0,
      lit = 0,
      crowd = [],
      keyMap = {},
      span = 15,
      cx = 0;
    const byFinger = new Map(),
      rowW = 'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote'.split(' '),
      rowB = { KeyW: 1, KeyE: 2, KeyT: 4, KeyY: 5, KeyU: 6, KeyO: 8, KeyP: 9 },
      wIdx = (m) => key(isB(m) ? m - 1 : m).i;
    const range = () => {
      const px = innerWidth / 52;
      span = clamp(Math.round(px), 8, 24);
      const m0 = song ? song.reduce((a, n) => a + n[0], 0) / song.length : base + 5;
      cx = clamp((wIdx(Math.round(m0)) + 0.5) * KW - W52 / 2, -W52 / 2 + (span * KW) / 2, W52 / 2 - (span * KW) / 2);
      const first = clamp(Math.round((cx + W52 / 2) / KW - span / 2), 0, 51);
      let c4 = first;
      while (keys.find((q) => !q.b && q.i === c4)?.m % 12 && c4 < first + 7) c4++;
      keyMap = {};
      const w0 = keys.find((q) => !q.b && q.i === c4);
      rowW.forEach((k, i) => {
        const q = keys.find((n) => !n.b && n.i === w0.i + i);
        if (q) keyMap[k] = q.m;
      });
      for (const k in rowB) {
        const q = keyMap[rowW[rowB[k] - 1]];
        if (q && isB(q + 1)) keyMap[k] = q + 1;
      }
    };
    const eye = (k) => {
      const vf = ((k.tall ? 58 : 40) * PI) / 180,
        hf = 2 * Math.atan((Math.tan(vf / 2) * innerWidth) / innerHeight),
        d = Math.max(0.24, (span * KW * 1.04) / (2 * Math.tan(hf / 2))),
        aim = W(cx, KY + 0.02 + 0.05, KZ - (k.tall ? 0.07 : 0.015));
      k.atNow = [aim[0], aim[1] - 0.05, aim[2]];
      k.eyeNow = [aim[0] + s * d * 0.6, aim[1] + d * 0.8, aim[2] + c * d * 0.6];
    };
    const point = (p, k) => {
      const q = k.plane(p.x, p.y, V(0, KY + 0.065, 0), V(0, 1, 0));
      if (!q) return 0;
      const dx = q.x - X,
        dz = q.z - Z;
      return under(c * dx - s * dz, s * dx + c * dz);
    };
    const light = () => {
      if (lit) tint(key(lit));
      lit = 0;
      if (song && at < song.length) {
        lit = song[at][0];
        tint(key(lit), isB(lit) ? '#c2571c' : '#f0953f');
      }
    };
    const press = (m, k) => {
      if (!m) return;
      down(m, 0.85);
      hear(0);
      if (!song) return;
      if (m === lit) {
        good++;
        at++;
        light();
        k.f.progress(at / song.length, `${at} of ${song.length}`);
        if (at >= song.length) end(k);
      } else bad++;
    };
    const end = (k) => {
      setTimeout(() => {
        for (const f of crowd) {
          f.rt = 0;
          say(f, '', 'highfive', 1.5);
        }
        for (let i = 0; i < 14; i++)
          setTimeout(() => snd('clack', null, 0.25 + Math.random() * 0.3, 1.1 + Math.random() * 0.8), 60 + i * 85 + Math.random() * 60);
        k.result(clamp(good / (good + bad * 0.6), 0, 1), [
          'A brave performance',
          'They recognised it by the end',
          'Clean. Somebody filmed it',
          'Not one wrong note',
        ]);
      }, 700);
    };
    range();
    const v = await closeup(ctx, api, {
      title: song ? SONGS[song0][0] : 'The piano',
      how: song
        ? 'Press the orange key. Take your time, the hall waits.'
        : ctx.ui?.touch
          ? 'Use all your fingers. Slide for a run.'
          : 'Pointer, or the keys A to L. W E T Y U are the black ones.',
      eye: W(0, 1.4, 0.8),
      at: W(0, KY, KZ),
      fov: 40,
      tall: { fov: 58 },
      foot: (k) =>
        song
          ? []
          : [
              k.ui.button('Lower', {
                on: () => {
                  base = Math.max(29, base - 12);
                  range();
                },
              }),
              k.ui.button('Higher', {
                on: () => {
                  base = Math.min(91, base + 12);
                  range();
                },
              }),
            ],
      begin(k) {
        eye(k);
        light();
        if (song) k.f.progress(0, `0 of ${song.length}`);
        crowd = around(X, 0, Z, 9, (f) => f.o.pose === 'walk' || f.o.pose === 'stand' || f.o.pose === 'phone').slice(0, 5);
      },
      tick(dt, k) {
        clock += dt;
        range();
        eye(k);
        keyTick(dt);
        airTick(dt, k.cam.position);
        for (const f of crowd) {
          f.h +=
            Math.atan2(Math.sin(Math.atan2(X - f.x, Z - f.z) - f.h), Math.cos(Math.atan2(X - f.x, Z - f.z) - f.h)) * Math.min(1, dt * 2);
          f.p.g.rotation.y = f.h;
        }
      },
      down(p, k) {
        const m = point(p, k);
        byFinger.set(p.id, m);
        press(m, k);
      },
      move(p, k) {
        const m = point(p, k),
          o = byFinger.get(p.id);
        if (m !== o) {
          if (o) up(o);
          byFinger.set(p.id, m);
          press(m, k);
        }
      },
      up(p) {
        const o = byFinger.get(p.id);
        if (o) up(o);
        byFinger.delete(p.id);
      },
      key(code, dn, k) {
        const m = keyMap[code];
        if (code === 'Space') {
          pedal = dn;
          return true;
        }
        if (!m) return false;
        if (dn) press(m, k);
        else up(m);
        return true;
      },
      end() {
        if (lit) tint(key(lit));
        for (const m of byFinger.values()) if (m) up(m);
        pedal = false;
        for (const k of keys)
          if (k.t) {
            k.n = 0;
            k.t = 0;
            live.add(k);
            k.v?.stop(0.4);
          }
      },
    });
    if (!song && notes > 12 && gain(api, 'piano', { sanity: 8 }))
      api.toast('The glass gives every note back half a second later. A few people stop scrolling.', 4.5);
    if (song && v !== null && gain(api, 'piano' + song0, { sanity: 5 })) api.flag('ccPiano', (api.flag('ccPiano') ?? 0) + 1);
    api.pass(4, false);
    return v;
  }
  async function choose(api) {
    const v = await api.ask('Piano', 'A card says: anybody may play. Please be kind to it, it has heard a lot.', [
      ['Just play', 'free'],
      ...Object.entries(SONGS).map(([k, q]) => [q[0], k, { sub: k === 'thu' ? 'nobody knows this one yet' : 'follow the orange key' }]),
      ['Only sit', null],
    ]);
    if (v) await sit(api, v === 'free' ? null : v);
  }
  // bench: one sits, then plays
  const bb = new Build();
  bb.surface('fabric')
    .rbox('#1b1d20', 0, 0.44, 0, 0.78, 0.075, 0.34, 0.03)
    .surface('plastic')
    .rbox('#101214', 0, 0.39, 0, 0.74, 0.05, 0.3, 0.008);
  for (let i = 0; i < 6; i++) bb.ball('#0d0e10', -0.3 + i * 0.12, 0.513, ((i % 2) - 0.5) * 0.12, [0.009, 0.004, 0.009], 8);
  for (const x of [-0.33, 0.33])
    for (const z of [-0.12, 0.12])
      bb.lathe(
        '#101214',
        [
          [0.018, 0],
          [0.024, 0.2],
          [0.03, 0.39],
        ],
        x,
        0,
        z,
      );
  const bench = bb.mesh(gloss),
    bp = W(0, 0.05, 0.86);
  bench.position.set(0, 0, 0.86);
  root.add(bench);
  ctx.rbox(bp[0], bp[2], 0.76, 0.32, ry, 0, 0.5, false);
  const M = { sits: true },
    busy = (h) => h % 24 >= 11 && h % 24 < 16.2 && M.sits;
  ctx.seat({
    at: bp,
    h: ry + PI,
    height: 0.47,
    kind: 'bench',
    name: 'piano bench',
    verb: 'sit and play',
    when: (h) => !busy(h),
    on: {
      sit: (h, api) =>
        setTimeout(() => {
          if (ctx.hands?.seat === h && game()?.mode === 'walk') choose(api).catch((e) => console.warn(e));
        }, 650),
    },
  });
  // ---- what is played by itself
  let beat = 0,
    wait = 3;
  const later = [];
  ctx.update((dt, t, P, S) => {
    clock += dt;
    const d = Math.hypot(P.x - X, P.z - Z);
    if (d < 40) {
      keyTick(dt);
      airTick(dt, P);
    }
    for (let i = later.length - 1; i >= 0; i--)
      if ((later[i][0] -= dt) <= 0) {
        const [, f] = later.splice(i, 1)[0];
        f();
      }
    if (!busy(S.min / 60) || d > 34 || clock - lastNote > 1e9) return;
    if ((wait -= dt) > 0) return;
    const bar = Math.floor(beat / 8) % 4,
      st = beat % 8,
      ch = CHORDS[bar];
    const n = ch[[0, 2, 3, 4, 3, 2, 3, 1][st]];
    down(n, 0.38, d);
    later.push([0.3, () => up(n)]);
    if (st % 3 === 0 && Math.random() < 0.8) {
      const q = TOPS[bar][((beat / 3) | 0) % 3];
      down(q, 0.5, d);
      later.push([0.55, () => up(q)]);
    }
    beat++;
    wait = 0.29 + (st === 7 ? 0.05 : 0);
    if (beat % 64 === 0) wait = 5 + Math.random() * 6;
  });
  return { sit, choose, M, W, down, up, SONGS };
}
