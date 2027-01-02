// Riding a bicycle, as pure functions of phase and state. No bones here: every function returns targets, so that any body can play them (bikes_rig.js puts them on a skeleton).
// Space: metres, x = left of the bicycle, y = up, z = ahead, origin on the ground halfway between the axles, NOT leaned: a lean is already worked in. Index 0 = right, 1 = left.
// -> { hips: [x, y, z] middle of the hip joints | null (legs keep walking), rot: [pitch, yaw, roll] of the pelvis, spine: [pitch, yaw, roll], chest: [...], head: [pitch, yaw, roll] (where the face points, not relative),
//      hands: [{ p, a, f, r, w }] p what the palm closes on, a thumb side, f fingers, r how thick it is, w 0..1 | null, feet: [{ p, pitch, yaw, knee }] p under the ball of the foot, curl: [r, l],
//      lean, sway, steer, stand, lock: what the bicycle itself does meanwhile, tilt: [r, l] of the pedals }
const { sin, cos, PI, max, min, abs, hypot } = Math;
export const clamp01 = (v) => max(0, min(1, v)),
  ease = (t) => {
    t = clamp01(t);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k)),
  band = (t, a, b) => ease((t - a) / (b - a)),
  add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
/** A smooth way through keys [[t, value | [x, y, z]], ...]: no stop at the keys, rest at both ends. */
export function through(t, K) {
  const n = K.length - 1;
  if (t <= K[0][0]) return K[0][1];
  if (t >= K[n][0]) return K[n][1];
  let i = 0;
  while (t > K[i + 1][0]) i++;
  const f = (g) => {
    const v = (j) => g(K[j][1]),
      m = (j) => (j <= 0 || j >= n ? 0 : (v(j + 1) - v(j - 1)) / (K[j + 1][0] - K[j - 1][0])),
      h = K[i + 1][0] - K[i][0],
      u = (t - K[i][0]) / h,
      u2 = u * u,
      u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * v(i) + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * v(i + 1) + (u3 - u2) * h * m(i + 1);
  };
  return typeof K[0][1] === 'number' ? f((v) => v) : K[0][1].map((_, k) => f((v) => v[k]));
}
/** Leans a point (or a direction) to the left by a. */
export const leant = (p, a) => [p[0] * cos(a) + p[1] * sin(a), p[1] * cos(a) - p[0] * sin(a), p[2]];
const about = (p, A, a) => {
  const c = cos(a),
    s = sin(a),
    d = (p[0] * A[0] + p[1] * A[1] + p[2] * A[2]) * (1 - c);
  return [
    p[0] * c + (A[1] * p[2] - A[2] * p[1]) * s + A[0] * d,
    p[1] * c + (A[2] * p[0] - A[0] * p[2]) * s + A[1] * d,
    p[2] * c + (A[0] * p[1] - A[1] * p[0]) * s + A[2] * d,
  ];
};
/** A point that turns with the handlebar. */
export const onBar = (G, p, steer, lean) => leant(add(G.O, about(add(p, G.O, -1), G.A, steer)), lean);
const hold = (G, j, steer, lean, w = 1) => {
  const g = G.grips[j];
  return { p: onBar(G, g.p, steer, lean), a: leant(about(g.a, G.A, steer), lean), f: leant(about(g.f, G.A, steer), lean), r: 0.016, w };
};
/** Middle of a pedal. crank 0 = right pedal up, a quarter turn = right pedal ahead. */
export const pedal = (G, j, crank) => {
  const a = crank + (j ? PI : 0);
  return [j ? G.q : -G.q, G.bb[1] + G.crank * cos(a), G.bb[2] + G.crank * sin(a)];
};
/** The ankle works: heel a little down when the leg pushes, toes down when it is pulled up and over the back. */
export const ankle = (a, power, city) => 0.24 - 0.27 * sin(a + 0.25) - 0.07 * power * sin(a) + (city ? -0.04 : 0.03) + 0.05 * sin(2 * a);
export const READY = 0.95; // where the cranks wait for the first push
const HIP = 0.098; // hip joints above the saddle

/** On the bicycle. s: { crank, lean, steer, power 0..1, coast 0..1, up 0..1 out of the saddle, brake 0..1, foot 0..1 left foot down, slow 0..1, bell 0..1 | null, look, nod, air -1..1, t, seat } */
export function ride(G, s) {
  const {
      crank,
      lean = 0,
      steer = 0,
      power = 0,
      coast = 0,
      up = 0,
      brake = 0,
      foot = 0,
      slow = 0,
      bell = null,
      look = 0,
      nod = 0,
      air = 0,
      t = 0,
      seat = 0,
    } = s,
    k = G.k,
    sc = sin(crank),
    breath = sin(t * (1.7 + power * 2.2)) * (0.006 + 0.014 * power),
    go = 1 - coast,
    stop = ease(foot),
    fly = clamp01(abs(air)),
    rise = clamp01(up + fly * 0.7) * (1 - stop),
    sway = 0.15 * sc * up * go * (1 - stop),
    L = lean + sway + stop * 0.115,
    wob = slow * (1 - stop);
  // the hips: rock on the saddle; out of it they travel over the pedal that is pushed
  const sit = add(add(G.saddle, G.D, seat), [sc * -0.007 * go, HIP - 0.004 * abs(sc) * go + breath * 0.2, 0.012 * power - 0.03 * brake]);
  const stood = [
    sc * -0.032 * go,
    G.saddle[1] + 0.225 + 0.024 * cos(2 * crank + 0.5) * go - 0.1 * fly - 0.05 * brake - air * 0.03,
    G.bb[2] + (k.pitch > 0.5 ? 0.0 : -0.03) - 0.1 * coast * up - 0.12 * fly - 0.09 * brake,
  ];
  let hips = leant(mix(sit, stood, rise), lean);
  hips = mix(hips, [0.1 + 0.004 * sin(t * 0.9), 0.862 + breath * 0.3, G.saddle[2] + 0.2], stop);
  hips[0] += wob * 0.02 * sin(t * 5.1);
  const bend =
      mix(mix(k.pitch, k.pitch + 0.36 - k.pitch * 0.25, rise), 0.1 + k.pitch * 0.4, stop) +
      0.1 * power * (1 - rise) -
      0.07 * brake +
      breath,
    pr = 0.42;
  const roll = -lean * 0.86 + 0.045 * sc * go * (1 - stop) + rise * 0.05 * sc * go,
    yaw = 0.05 * sc * go + steer * 0.12;
  const pose = {
    lean: L,
    sway,
    steer,
    hips,
    rot: [bend * pr, yaw, roll - stop * 0.05],
    spine: [bend * 0.36, -yaw * 0.7 + look * 0.06, lean * 0.18 - 0.03 * sc * go + wob * 0.07 * sin(t * 5.1 + 1.2)],
    chest: [bend * 0.22, -yaw * 0.3 + look * 0.18 + steer * 0.2, lean * 0.16 - 0.035 * sc * rise + wob * 0.05 * sin(t * 5.1 + 0.6)],
    head: [0.045 + nod + 0.03 * power - 0.05 * brake + 0.16 * wob, look, -lean * 0.4],
    hands: [0, 1].map((j) => hold(G, j, steer, L)),
    feet: [],
    tilt: [0, 0],
    curl: [mix(1.25, 0.75, brake), mix(1.25, 0.75, brake)],
  };
  for (const j of [0, 1]) {
    const a = crank + (j ? PI : 0),
      o = j ? 1 : -1,
      p = pedal(G, j, crank),
      th = mix(ankle(a, power, k.pitch < 0.4), 0.12 - 0.12 * cos(a), coast) + up * 0.2 * (1 - sin(a)) * go - brake * 0.12;
    let q = {
      p: leant(add(p, [0, 0.0115 * cos(th), 0.0115 * sin(th)]), L),
      pitch: th,
      yaw: o * 0.05,
      knee: [o * (0.05 + 0.14 * wob) + lean * 0.35 + sin(lean) * 0.9, 0.25, 1],
    };
    pose.tilt[j] = th;
    if (j && foot > 0) {
      const g = { p: [0.315, 0, G.saddle[2] + 0.235], pitch: 0, yaw: 0.16 },
        e = stop;
      q = {
        p: add(mix(q.p, g.p, e), [0.07, 0.035, -0.1], sin(PI * e)),
        pitch: mix(q.pitch, g.pitch, e) + 0.45 * sin(PI * e),
        yaw: mix(q.yaw, g.yaw, e),
        knee: [0.18, 0.2, 1],
      };
      pose.tilt[1] = mix(pose.tilt[1], 0.1, e);
    }
    pose.feet[j] = q;
  }
  // one hand off to the bell: the thumb flicks twice
  if (bell !== null && bell >= 0 && bell <= 1) {
    const e = ease(bell / 0.28) * ease((1 - bell) / 0.3),
      h = pose.hands[1],
      b = onBar(G, add(G.bell, [0.052, 0.026, -0.03]), steer, L),
      flick = sin(clamp01((bell - 0.3) / 0.42) * 2 * PI * 2) * 0.012 * e;
    h.p = add(mix(h.p, b, e), [0, 0.03, -0.012], sin(PI * e) * 0.7);
    h.p[2] += flick;
    h.p[0] += flick * 0.6;
    h.f = mix(h.f, [-0.62, -0.2, 0.76], e * 0.75);
    h.a = mix(h.a, leant([-0.7, 0.35, -0.5], L), e * 0.6);
    pose.curl[1] = mix(pose.curl[1], 0.55, e);
    pose.chest[1] -= 0.05 * e;
    pose.head[0] += 0.12 * e * (1 - ease(bell * 2 - 0.6));
  }
  return pose;
}
/** Beside the bicycle, on its left: where one stands. */
export const BESIDE = [0.47, 0, -0.1];
const mirrorFree = { spine: [0, 0, 0], chest: [0, 0, 0] };

/** Getting on: kick the stand away, weight on the left foot, right leg back and over the saddle, down. u 0..1 (about 1.6 s). Ends in ride({ foot: 1, crank: READY }). */
export function mount(G, u) {
  const end = ride(G, { crank: READY, foot: 1, seat: 0 }),
    y = G.saddle[1],
    lean = through(u, [
      [0, 0.09],
      [0.16, 0.13],
      [0.34, 0.2],
      [0.62, 0.17],
      [0.82, 0.08],
      [1, end.lean],
    ]),
    steer = through(u, [
      [0, 0.2],
      [0.2, 0.05],
      [0.6, -0.06],
      [1, 0],
    ]);
  const hips = through(u, [
      [0, [0.47, 0.885, -0.12]],
      [0.1, [0.445, 0.875, -0.16]],
      [0.22, [0.43, 0.87, -0.12]],
      [0.34, [0.34, 0.845, -0.05]],
      [0.5, [0.245, 0.93, -0.1]],
      [0.62, [0.17, 0.95, -0.13]],
      [0.76, [0.1, 0.915, -0.13]],
      [1, end.hips],
    ]),
    pitch = through(u, [
      [0, 0.1],
      [0.12, 0.2],
      [0.34, 0.45],
      [0.52, 0.86],
      [0.66, 0.62],
      [0.82, 0.24],
      [1, end.rot[0] / 0.42],
    ]),
    yaw = through(u, [
      [0, -0.18],
      [0.34, -0.1],
      [0.52, -0.42],
      [0.66, -0.16],
      [0.84, 0.05],
      [1, end.rot[1]],
    ]),
    roll = through(u, [
      [0, 0],
      [0.34, 0.06],
      [0.54, -0.34],
      [0.68, -0.22],
      [0.86, 0.04],
      [1, end.rot[2]],
    ]);
  const L = through(u, [
      [0, [0.535, 0, -0.06]],
      [0.05, [0.5, 0.03, -0.1]],
      [0.12, [0.25, 0.13, -0.12]],
      [0.18, [0.19, 0.15, -0.33]],
      [0.25, [0.31, 0.07, -0.18]],
      [0.31, end.feet[1].p],
      [1, end.feet[1].p],
    ]),
    lp = through(u, [
      [0, 0],
      [0.06, 0.35],
      [0.12, 0.1],
      [0.2, 0.5],
      [0.31, 0],
      [0.42, 0.04],
      [0.55, 0.42],
      [0.66, 0.36],
      [0.82, 0],
      [1, 0],
    ]);
  const R = through(u, [
      [0, [0.36, 0, -0.16]],
      [0.3, [0.36, 0, -0.16]],
      [0.36, [0.37, 0.06, -0.24]],
      [0.45, [0.33, 0.46, -0.6]],
      [0.55, [0.14, y + 0.07, -0.84]],
      [0.64, [-0.12, y + 0.12, -0.66]],
      [0.74, [-0.28, y - 0.12, -0.36]],
      [0.87, [-0.22, 0.45, -0.04]],
      [1, end.feet[0].p],
    ]),
    rp = through(u, [
      [0, 0],
      [0.28, 0.02],
      [0.35, 0.75],
      [0.47, 1.25],
      [0.6, 0.95],
      [0.74, 0.55],
      [0.88, 0.15],
      [1, end.feet[0].pitch],
    ]),
    knee = through(u, [
      [0, [0, 0.1, 1]],
      [0.36, [0.02, 0, 1]],
      [0.5, [-0.3, -0.85, 0.45]],
      [0.62, [-0.8, -0.25, 0.6]],
      [0.75, [-0.7, 0.35, 0.75]],
      [0.9, [-0.1, 0.25, 1]],
      [1, end.feet[0].knee],
    ]);
  const w = ease(u / 0.09);
  return {
    lean,
    sway: 0,
    steer,
    stand: 1 - band(u, 0.13, 0.2),
    hips,
    rot: [pitch * 0.55, yaw, roll],
    spine: [pitch * 0.3, -yaw * 0.6, -roll * 0.55 + 0.1 * sin(PI * clamp01(u / 0.45))],
    chest: [pitch * 0.15, -yaw * 0.3, -roll * 0.35],
    head: [
      through(u, [
        [0, 0.3],
        [0.16, 0.5],
        [0.34, 0.2],
        [0.55, 0.12],
        [0.8, 0.16],
        [1, end.head[0]],
      ]),
      through(u, [
        [0, -0.25],
        [0.2, -0.15],
        [0.55, 0.06],
        [1, 0],
      ]),
      -roll * 0.1,
    ],
    hands: [0, 1].map((j) => hold(G, j, steer, lean, j ? 1 : 1)),
    feet: [
      {
        p: R,
        pitch: rp,
        yaw: through(u, [
          [0, -0.12],
          [0.4, -0.2],
          [0.58, -0.7],
          [0.76, -0.35],
          [1, -0.05],
        ]),
        knee,
      },
      {
        p: L,
        pitch: lp,
        yaw: through(u, [
          [0, 0.12],
          [0.18, -0.1],
          [0.31, 0.16],
          [1, 0.16],
        ]),
        knee: [0.1, 0.1, 1],
      },
    ],
    tilt: [
      through(u, [
        [0, 0],
        [0.9, 0],
        [1, end.tilt[0]],
      ]),
      0.1,
    ],
    curl: [1.2, 1.2].map((v) => v * w),
  };
}
/** Getting off: the leg goes back over, both feet down on the left, the stand comes out. u 0..1 (about 1.35 s). Starts in ride({ foot: 1, crank: READY }). */
export function dismount(G, u) {
  const a = ride(G, { crank: READY, foot: 1 }),
    y = G.saddle[1],
    lean = through(u, [
      [0, a.lean],
      [0.24, 0.15],
      [0.55, 0.17],
      [0.78, 0.13],
      [1, 0.09],
    ]),
    steer = through(u, [
      [0, 0],
      [0.6, 0.04],
      [1, 0.2],
    ]),
    pitch = through(u, [
      [0, a.rot[0] / 0.42],
      [0.26, 0.66],
      [0.4, 0.8],
      [0.6, 0.4],
      [0.8, 0.26],
      [1, 0.08],
    ]),
    roll = through(u, [
      [0, a.rot[2]],
      [0.24, -0.16],
      [0.38, -0.34],
      [0.58, -0.08],
      [0.75, 0.05],
      [1, 0],
    ]),
    yaw = through(u, [
      [0, 0],
      [0.3, -0.12],
      [0.42, -0.36],
      [0.65, -0.12],
      [1, -0.12],
    ]);
  const hips = through(u, [
    [0, a.hips],
    [0.22, [0.14, 0.94, -0.12]],
    [0.4, [0.24, 0.95, -0.12]],
    [0.58, [0.36, 0.88, -0.13]],
    [0.72, [0.45, 0.865, -0.17]],
    [0.86, [0.47, 0.875, -0.17]],
    [1, [0.47, 0.89, -0.12]],
  ]);
  const R = through(u, [
      [0, a.feet[0].p],
      [0.1, [-0.21, 0.5, -0.06]],
      [0.22, [-0.27, y - 0.04, -0.42]],
      [0.33, [-0.12, y + 0.12, -0.7]],
      [0.42, [0.13, y + 0.08, -0.84]],
      [0.52, [0.34, 0.52, -0.64]],
      [0.62, [0.4, 0.09, -0.32]],
      [0.67, [0.39, 0, -0.24]],
      [1, [0.37, 0, -0.18]],
    ]),
    L = through(u, [
      [0, a.feet[1].p],
      [0.68, a.feet[1].p],
      [0.76, [0.2, 0.13, -0.3]],
      [0.84, [0.17, 0.05, -0.12]],
      [0.9, [0.26, 0.05, -0.08]],
      [0.97, [0.54, 0, -0.06]],
      [1, [0.54, 0, -0.06]],
    ]);
  return {
    lean,
    sway: 0,
    steer,
    stand: band(u, 0.76, 0.85),
    hips,
    rot: [pitch * 0.55, yaw, roll],
    spine: [pitch * 0.3, -yaw * 0.6, -roll * 0.55],
    chest: [pitch * 0.15, -yaw * 0.3, -roll * 0.35],
    head: [
      through(u, [
        [0, 0.08],
        [0.3, 0.2],
        [0.6, 0.3],
        [0.8, 0.55],
        [1, 0.12],
      ]),
      through(u, [
        [0, 0],
        [0.4, 0.1],
        [0.8, -0.3],
        [1, 0],
      ]),
      0,
    ],
    hands: [0, 1].map((j) => hold(G, j, steer, lean)),
    curl: [1.2, 1.2],
    feet: [
      {
        p: R,
        pitch: through(u, [
          [0, a.feet[0].pitch],
          [0.12, 0.5],
          [0.3, 0.9],
          [0.45, 1.25],
          [0.58, 0.7],
          [0.67, 0],
          [1, 0],
        ]),
        yaw: through(u, [
          [0, -0.05],
          [0.33, -0.55],
          [0.6, -0.15],
          [1, -0.12],
        ]),
        knee: through(u, [
          [0, a.feet[0].knee],
          [0.16, [-0.55, 0.35, 0.8]],
          [0.32, [-0.8, -0.2, 0.55]],
          [0.44, [-0.3, -0.85, 0.4]],
          [0.6, [0, -0.1, 1]],
          [1, [0, 0.1, 1]],
        ]),
      },
      {
        p: L,
        pitch: through(u, [
          [0, 0],
          [0.3, 0.36],
          [0.45, 0.3],
          [0.6, 0],
          [0.7, 0.3],
          [0.77, 0.35],
          [0.85, 0.1],
          [0.97, 0],
          [1, 0],
        ]),
        yaw: 0.12,
        knee: [0.12, 0.1, 1],
      },
    ],
    tilt: [
      through(u, [
        [0, a.tilt[0]],
        [0.2, 0],
        [1, 0],
      ]),
      0.1,
    ],
  };
}
/** Crouching at the back wheel to open the ring lock. u 0..1 (about 1 s). */
export const AT_LOCK = [0.56, 0, -0.4];
export function unlock(G, u) {
  const d = ease(u / 0.32) * ease((1 - u) / 0.26),
    key = band(u, 0.42, 0.56),
    l = leant(G.lock, 0.09),
    wig = 0.008 * sin(u * 60) * band(u, 0.3, 0.4) * (1 - band(u, 0.5, 0.56));
  return {
    lean: 0.09,
    sway: 0,
    steer: 0.2,
    stand: 1,
    lock: band(u, 0.56, 0.68),
    hips: [0.6 + 0.02 * d, mix(0.885, 0.43, d), -0.42],
    rot: [0.12 + 0.34 * d, -1.42, 0],
    spine: [0.22 * d, 0, 0.05 * d],
    chest: [0.2 * d, 0.08 * key, 0],
    head: [0.25 + 0.3 * d, -1.5, 0.08 * d],
    curl: [0.95, 0.85],
    hands: [
      {
        p: add(l, [0.02 + wig, 0.012, -0.012]),
        a: [0.1, cos(key * 1.3), -sin(key * 1.3)],
        f: [-0.95, -0.25, 0.1],
        r: 0.01,
        w: ease((d - 0.35) / 0.5),
      },
      { p: add(l, [0.01, -0.05, 0.05]), a: [0.2, 0.9, -0.3], f: [-0.9, 0, -0.4], r: 0.02, w: ease((d - 0.35) / 0.5) },
    ],
    feet: [
      { p: [mix(0.55, 0.62, d), 0, -0.56], pitch: 0.62 * d, yaw: -1.75, knee: [-0.8, -0.35 * d + 0.1, -0.45] },
      { p: [mix(0.55, 0.43, d), 0, -0.26], pitch: 0.04 * d, yaw: -1.25, knee: [-1, 0.35, 0.35] },
    ],
    tilt: [0, 0],
  };
}
/** Walking beside it: left hand on the grip, right hand on the saddle. The legs keep their own walk (hips: null). s: { lean, steer, t, v, seat } */
export function push(G, s) {
  const { lean = 0.05, steer = 0, t = 0, v = 0, seat = 0 } = s,
    sd = leant(add(add(G.saddle, G.D, seat), [0.012, 0.004, 0.0]), lean),
    b = min(1, v) * 0.012 * sin(t * 6.4);
  return {
    lean: lean + b * 0.6,
    sway: 0,
    steer,
    stand: 0,
    hips: null,
    spine: [0.05, -0.06, 0.04],
    chest: [0.05, -0.1, 0.03],
    head: null,
    hands: [{ p: sd, a: [-0.05, 0.12, 1], f: [-1, -0.12, 0.05], r: 0.012, w: 1 }, hold(G, 1, steer, lean)],
    feet: null,
    tilt: [0, 0],
    curl: [0.42, 1.2],
  };
}
/** Lifting it off the ground (it lies on its left side). u 0..1 (about 1.1 s). Ends beside it. */
export function raise(G, u) {
  const e = ease((u - 0.22) / 0.62),
    lean = mix(1.2, 0.09, e),
    low = 1 - e,
    steer = mix(0.35, 0.15, e),
    x = 0.42 + sin(max(0, lean - 0.09)) * 0.86,
    d = ease(u / 0.2),
    pitch = mix(0.12, 0.24 + low * 0.85, d);
  const q = push(G, { lean, steer });
  return {
    ...q,
    lean,
    stand: 0,
    hips: [x + 0.04, mix(0.885, 0.885 - 0.33 * low, d), -0.1],
    rot: [pitch * 0.6, mix(-1.35, -0.2, e), 0],
    spine: [pitch * 0.35, 0, 0],
    chest: [pitch * 0.2, 0, 0],
    head: [0.2 + 0.5 * low, mix(-1.35, -0.1, e), 0],
    hands: q.hands.map((h, j) => ({
      ...h,
      w: ease((u - 0.02) / 0.18),
      f: mix([-0.8, -0.6, 0.1], h.f, e),
      a: mix(j ? [0, 0.1, -1] : [0, 0.1, 1], h.a, j ? e : 1),
    })),
    feet: [
      {
        p: [x + 0.03 + 0.05 * low, 0, -0.27 + 0.06 * e],
        pitch: 0.12 * low,
        yaw: mix(-1.35, -0.12, e),
        knee: mix([-1, 0.3, -0.35], [0, 0.1, 1], e),
      },
      {
        p: [x + 0.1 * e, 0.05 * sin(PI * e), 0.12 - 0.18 * e],
        pitch: 0,
        yaw: mix(-1.1, 0.12, e),
        knee: mix([-1, 0.3, 0.35], [0.1, 0.1, 1], e),
      },
    ],
  };
}
/** Over the handlebar: up, one roll, sitting on the ground. t in seconds (0.95 long), v = speed at the crash. -> pose, and how far it went. Space: where the bicycle stopped, z = the way it was going. */
export function tumble(t, v = 5) {
  const T0 = 0.95,
    u = clamp01(t / T0),
    far = 0.9 + v * 0.2,
    turn = through(u, [
      [0, 0.35],
      [0.22, 1.5],
      [0.5, 4.1],
      [0.74, 5.95],
      [1, 2 * PI - 0.3],
    ]),
    hips = [
      0.03 * sin(u * 9),
      through(u, [
        [0, 0.98],
        [0.2, 1.24],
        [0.46, 0.5],
        [0.62, 0.27],
        [0.8, 0.15],
        [1, 0.125],
      ]),
      far * (1 - (1 - u) ** 1.8),
    ],
    c = cos(turn),
    s = sin(turn),
    rel = (x, y, z) => {
      const p = add(hips, [x, y * c - z * s, y * s + z * c]);
      p[1] = max(p[1], 0.03);
      return p;
    },
    tuck = through(u, [
      [0, 0.2],
      [0.3, 0.8],
      [0.6, 1],
      [0.8, 0.5],
      [1, 0],
    ]);
  const leg = (o, k) => ({
    p: rel(o * (0.12 + 0.06 * (1 - tuck)), mix(-0.06, -0.32, tuck) + k * 0.05, mix(0.78, 0.24, tuck) + k * 0.06),
    pitch: turn - 2 * PI * (turn > PI ? 1 : 0) - 0.5 * (1 - tuck) + 0.3 * tuck,
    yaw: o * 0.15,
    knee: [o * 0.25, c * 0.9 - s * 0.3, s * 0.9 + c * 0.3],
  });
  return {
    hips,
    far,
    rot: [turn, 0.12 * sin(u * 5), 0.1 * sin(u * 7)],
    spine: [0.55 * tuck, 0, 0],
    chest: [0.35 * tuck, 0, 0],
    head: null,
    headIn: 0.5 * tuck,
    hands: [-1, 1].map((o) => ({
      p: rel(o * mix(0.32, 0.2, tuck), mix(-0.04, 0.12, tuck), mix(-0.3, 0.34, tuck)),
      a: [-o, 0, 0.2],
      f: rel(0, 0, 0).map((_, i) => [0, -c, -s][i]),
      r: 0.01,
      w: 1,
    })),
    feet: [leg(-1, 0), leg(1, 1)],
    curl: [0.4, 0.4],
    tilt: [0, 0],
  };
}
void mirrorFree;
void hypot;
