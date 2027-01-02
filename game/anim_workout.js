// The 5x30: forearm plank body saw, as pure functions of phase and time. No bones here: workout_rig.js puts a pose on a skeleton.
//   down(G, u, t) u = 0..DOWN seconds: squat, hands down, one foot back after the other, onto the forearms      rep(G, phase, { t, amp }) the endless repetition      up(G, u, t) u = 0..UP: back to standing
// Space: metres of THIS body (G = its measures, from workout_rig.js), feet at the origin while standing, +y up, +z where he looks, floor at y = 0. Index 0 = his right (x < 0), 1 = left.
// A pose = flat channels, so that any two can be mixed and nothing that both plant ever moves:
//   hips [x,y,z] middle of the hip joints   rot spine chest neck head [pitch, yaw, roll] each against the part below   c0 c1 [lift, forward] of the shoulder blade
//   w0 w1 wrist   e0 e1 where the elbow is (or points)   f0 f1 direction of the fingers   n0 n1 which way the palm looks   b0 b1 root of the toes   a0 a1 [pitch, yaw] of the foot (heel up = plus)   k0 k1 direction the knee points
//   curl0 curl1 [index, middle, little, thumb, flat] of the fingers (flat 1 = they lie on the floor and curl means the tips dig in)   eye [down, side]   face [blink, smile, laugh, open, brow, frown]
const { sin, cos, PI, max, min, hypot, sqrt, atan2, floor } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  ease = (v) => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  },
  band = (t, a, b) => ease((t - a) / (b - a)),
  mix = (a, b, k) => a + (b - a) * k,
  bump = (t, a, b, c, d) => band(t, a, b) * (1 - band(t, c, d));
export const blend = (A, B, k) => {
  if (k <= 0) return A;
  if (k >= 1) return B;
  const o = {};
  for (const n in A) o[n] = A[n].map((v, i) => v + ((B[n] ?? A[n])[i] - v) * k);
  return o;
};
const on = (P, o) => ({ ...P, ...o }),
  lift = (p, dy, dz = 0, dx = 0) => [p[0] + dx, p[1] + dy, p[2] + dz];
/** Slow wandering, -1 to 1: no two repetitions are the same. */
const drift = (t, n = 0) => (sin(t * 0.61 + n * 1.9) + sin(t * 1.03 + n * 3.3) * 0.6 + sin(t * 1.73 + n) * 0.3) / 1.9;
const blinkAt = (t) => {
  const q = t * 0.29 + sin(t * 0.17) * 0.6,
    f = q - floor(q);
  return f < 0.045 ? sin((f / 0.045) * PI) : 0;
};

// ---- a little geometry: enough to know where the shoulders are
const rot = ([x, y, z]) => {
  const a = cos(x),
    b = sin(x),
    c = cos(y),
    d = sin(y),
    e = cos(z),
    f = sin(z);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
};
const mul = (A, B) => {
  const o = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]);
  return o;
};
const app = (A, v, p = [0, 0, 0]) => [
  p[0] + A[0] * v[0] + A[1] * v[1] + A[2] * v[2],
  p[1] + A[3] * v[0] + A[4] * v[1] + A[5] * v[2],
  p[2] + A[6] * v[0] + A[7] * v[1] + A[8] * v[2],
];
/** Shoulder joints [right, left] of a pose. */
export function shoulders(G, P) {
  let R = rot(P.rot),
    p = app(R, G.spine, P.hips);
  R = mul(R, rot(P.spine));
  p = app(R, G.chest, p);
  R = mul(R, rot(P.chest));
  return [0, 1].map((j) => {
    const s = j ? 1 : -1,
      c = P['c' + j];
    return app(mul(R, rot([0, -s * c[1], s * c[0]])), G.u[j], app(R, G.c[j], p));
  });
}
const midS = (G, P) => {
  const [a, b] = shoulders(G, P);
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
};
/** Ankle over the root of the toes for a foot pitched by a, as [y, z]. */
const ank = (G, a) => [G.fy * cos(a) + G.fz * sin(a), G.fy * sin(a) - G.fz * cos(a)];
/** A straight body between planted toes (z = zb) and the shoulders at S: the only free number, the roll of the feet, follows. arch: metres the hips stand above the line. tilt: the pelvis turned on its own, over the hip joints (minus = tucked). */
function line(G, P, S, zb, arch = 0, tilt = 0) {
  const legs = G.leg * (P.soft?.[0] ?? 0.9992),
    a = -arch / G.trunk - arch / G.leg,
    Q = on(P, {
      hips: [0, 0, 0],
      rot: [tilt, P.rot[1], P.rot[2]],
      spine: [P.spine[0] - a * 0.38, P.spine[1], P.spine[2]],
      chest: [P.chest[0] - a * 0.17, P.chest[1], P.chest[2]],
    }),
    m = midS(G, Q),
    th = atan2(m[2], m[1]) - (G.beta ??= (([, y, z]) => atan2(z, y))(midS(G, plankShape()))) + a,
    v = [-legs * cos(th) - m[1], -legs * sin(th) - m[2]],
    D = hypot(...v),
    r = hypot(G.fy, G.fz),
    by = G.sole;
  const dy = by - S[1],
    dz = zb - S[2],
    d = hypot(dy, dz),
    k = clamp((D * D - r * r + d * d) / (2 * D * d), -1, 1),
    h = sqrt(1 - k * k) * D,
    uy = dy / d,
    uz = dz / d,
    A1 = [S[1] + uy * k * D - uz * h, S[2] + uz * k * D + uy * h],
    A2 = [S[1] + uy * k * D + uz * h, S[2] + uz * k * D - uy * h],
    A = A1[0] > A2[0] ? A1 : A2;
  const phi = atan2(A[1] - S[2], A[0] - S[1]) - atan2(v[1], v[0]),
    ph = atan2(sin(phi), cos(phi));
  Q.rot = [ph + tilt, P.rot[1], P.rot[2]];
  const m2 = midS(G, Q);
  Q.hips = [S[0] - m2[0], S[1] - m2[1], S[2] - m2[2]];
  const al = atan2(A[1] - zb, A[0] - by) - atan2(-G.fz, G.fy);
  for (const j of [0, 1]) {
    Q['a' + j] = [al, P['a' + j][1]];
    Q['b' + j] = [(j ? 1 : -1) * G.footX, by, zb];
    Q['k' + j] = [0, -0.3, 1];
  }
  delete Q.soft;
  return Q;
}

// ---------------------------------------------------------------- where things are planted
const MID = 1.33; // the foot in the middle of the travel, radians: a little short of upright
export function plan(G) {
  if (G.plan) return G.plan;
  const k = G.k,
    ze = 0.36 * k,
    ey = G.elbow,
    wy = G.wrist,
    ex = G.shX * 0.97,
    S = [0, ey + G.A1 * 0.9995, ze],
    A = ank(G, MID),
    m = midS(G, plankShape()),
    D = hypot(-G.leg * 0.9992 - m[1], -m[2]),
    dy = S[1] - (G.sole + A[0]),
    zb = S[2] - sqrt(D * D - dy * dy) - A[1];
  return (G.plan = { ze, ey, wy, ex, zb, S, zw: ze + sqrt(G.A2 * G.A2 - (ey - wy) ** 2), zh: ze });
}
/** Where the shoulders are, at height y, when the straight body stands on its toes with the feet pitched by al. */
const over = (G, y, al) => {
  const L = plan(G),
    A = ank(G, al),
    m = midS(G, plankShape()),
    D = hypot(-G.leg * 0.9992 - m[1], -m[2]),
    dy = y - (G.sole + A[0]);
  return L.zb + A[1] + sqrt(D * D - dy * dy);
};
/** The braced trunk of the plank, without a place: ribs down, pelvis tucked a little, long neck. */
const plankShape = () => ({
  hips: [0, 0, 0],
  rot: [0, 0, 0],
  spine: [0.05, 0, 0],
  chest: [0.05, 0, 0],
  neck: [-0.13, 0, 0],
  head: [-0.06, 0, 0],
  c0: [0.05, 0.21],
  c1: [0.05, 0.21],
  w0: [0, 0, 0],
  w1: [0, 0, 0],
  e0: [0, 0, 0],
  e1: [0, 0, 0],
  f0: [0.1, 0, 1],
  f1: [-0.1, 0, 1],
  n0: [0, -1, 0],
  n1: [0, -1, 0],
  b0: [0, 0, 0],
  b1: [0, 0, 0],
  a0: [0, 0],
  a1: [0, 0],
  k0: [0, 0, 0],
  k1: [0, 0, 0],
  curl0: [0.03, 0.04, 0.05, 0.05, 1],
  curl1: [0.03, 0.05, 0.06, 0.05, 1],
  eye: [0.24, 0],
  face: [0, 0.05, 0, 0, 0, 0.12],
});
const forearms = (G, L) => ({
  w0: [-L.ex + 0.02 * G.k, L.wy, L.zw],
  w1: [L.ex - 0.024 * G.k, L.wy, L.zw],
  e0: [-L.ex, L.ey, L.ze],
  e1: [L.ex, L.ey, L.ze],
  f0: [0.1, 0, 1],
  f1: [-0.13, 0, 1],
  n0: [0, -1, 0],
  n1: [0, -1, 0],
});

// ---------------------------------------------------------------- one repetition
export const BEATS = 1; // one beat at 120 a minute: one repetition every 0.5 s
/** The pelvis drives. 0 = let down, a little forward tilt; 1 = glutes squeezed, tucked under, back in line. Quick and firm up, a hold, twice as long on the way back. */
export const squeeze = (p) => {
  const s = sin(PI * p),
    e = 0.012;
  return (Math.sqrt(s * s + e) - Math.sqrt(e)) / (Math.sqrt(1 + e) - Math.sqrt(e));
}; // a bounce: springs off the bottom, floats at the top, up as fast as down
const LOW = 0.16,
  TUCK = -0.28; // forward tilt and tuck of the pelvis in radians: 25 degrees between them
/** Where in its travel the body is: -1 far back, +1 far forward. Slower into both ends, a short hold at the back where the trunk works hardest. phase 0 = the middle, on the way back. */
export const travel = (p) => {
  const a = 2 * PI * p;
  return -sin(a + 0.16 * sin(a) * sin(a)) - 0.055 * sin(3 * a);
};
/** phase: repetitions done, runs on for ever (3.25 = the far end of the fourth). t: seconds, for what wanders. amp 0..1: how much of the travel (soft start and end). */
export function rep(G, phase, { t = 0, amp = 1 } = {}) {
  const L = plan(G),
    k = G.k,
    p = phase - floor(phase),
    vary = 1 + 0.04 * drift(t * 0.7, 20),
    A = amp * vary * 0.85,
    m = travel(p) * A,
    first = travel(p + 0.035) * A,
    last = travel(p - 0.05) * A,
    back = max(0, -m),
    fwd = max(0, m),
    P = plankShape();
  // the pelvis goes first, then the small of the back, the ribs, the shoulder blades and last the neck: one wave, each a moment later and smaller
  const q = (d) => mix(LOW, TUCK, squeeze(p - d)) * 1.55 * amp * vary,
    tilt = q(0),
    lumbar = q(0.03),
    ribs = q(0.065),
    blades = q(0.1),
    sq = squeeze(p) * amp,
    rise = squeeze(p - 0.018),
    firm = squeeze(p + 0.02) * amp,
    arch = k * amp * mix(-0.172, 0.226, rise) + 0.002 * k * drift(t, 5);
  // the shoulders travel on an arc over the planted elbows
  const th = m * 0.235 - 0.045,
    S = [0.003 * k * drift(t, 1), L.ey + G.A1 * 0.9995 * cos(th), L.ze + G.A1 * 0.9995 * sin(th)],
    late = first - m;
  // out through the mouth with the squeeze, in through the nose on the way back: the ribs close and open, the belly stays tight
  const out = bump(p, 0.06, 0.26, 0.42, 0.72) * amp,
    puff = bump(p, 0.1, 0.2, 0.3, 0.43) * amp;
  for (const j of [0, 1])
    P['c' + j] = [
      0.05 - 0.08 * m - 0.09 * late + 0.12 * (blades - tilt) * 0.5 + (j ? 0.012 : -0.006),
      0.2 + 0.05 * fwd - 0.03 * back - 0.16 * blades + (j ? 0.01 : 0),
    ];
  // what the pelvis turns, the back gives back on the way up, so the chest stays quiet; what comes late shows as the wave
  P.spine = [0.05 - lumbar * 0.68 - 0.008 * back, 0.008 * drift(t, 3) + 0.006, 0.007 * drift(t, 4)];
  P.chest = [0.04 + 0.022 * out - ribs * 0.3 - 0.01 * fwd, -P.spine[1] * 0.7, -P.spine[2] * 0.8];
  P.rot = [0, 0.007 * drift(t, 6), 0.004 * drift(t, 8)];
  // thighs tight, knees straight with the squeeze; they give a few degrees when the hips are let down
  P.soft = [mix(0.9992, mix(0.9968, 0.9996, firm), amp)];
  P.a0 = [0, 0.03];
  P.a1 = [0, -0.02];
  const Q = line(G, P, S, L.zb, arch, tilt);
  Object.assign(Q, forearms(G, L));
  Q.hips[0] += 0.003 * k * drift(t * 0.8, 7);
  // the eyes stay on the hands: the head turns a little against the travel, last of all, and the eyes do the rest
  Q.neck = [-0.13 + 0.06 * last + 0.1 * blades, 0.015 * drift(t, 9), 0.012 * drift(t, 10)];
  Q.head = [-0.06 + 0.05 * last + 0.06 * blades - 0.015 * out, 0.025 * drift(t, 11), 0.015 * drift(t, 12)];
  Q.eye = [clamp(0.24 - 0.13 * last - 0.1 * blades, -0.3, 0.5), 0.05 * drift(t * 1.7, 13)];
  // the hands press the floor with the squeeze: fingertips dig in, then lie flat again; the little fingers follow last
  const g = 0.03 + 0.2 * sq,
    g2 = 0.03 + 0.2 * squeeze(p - 0.05) * amp;
  Q.curl0 = [g * 0.8, g, g2 * 1.15, 0.04 + g * 0.5, 1];
  Q.curl1 = [g2 * 0.75, g * 1.05, g2 * 1.25, 0.06 + g2 * 0.5, 1];
  Q.face = [blinkAt(t), 0.04, 0, 0.17 * puff, 0, 0.1 + 0.16 * sq];
  return Q;
}

// ---------------------------------------------------------------- a smooth way through poses: every channel rests where two keys agree and never swings past one
export function seq(t, K) {
  const n = K.length - 1;
  if (t <= K[0][0]) return K[0][1];
  if (t >= K[n][0]) return K[n][1];
  let i = 0;
  while (t > K[i + 1][0]) i++;
  const h = K[i + 1][0] - K[i][0],
    u = (t - K[i][0]) / h,
    u2 = u * u,
    u3 = u2 * u,
    h00 = 2 * u3 - 3 * u2 + 1,
    h10 = (u3 - 2 * u2 + u) * h,
    h01 = 3 * u2 - 2 * u3,
    h11 = (u3 - u2) * h,
    A = K[i][1],
    B = K[i + 1][1],
    o = {};
  for (const c in A) {
    const a = A[c],
      b = B[c];
    o[c] = a.map((v, q) => {
      const d = (b[q] - v) / h;
      if (d === 0) return v;
      const m = (g) => {
        if (g <= 0 || g >= n) return 0;
        const l = (K[g][1][c][q] - K[g - 1][1][c][q]) / (K[g][0] - K[g - 1][0]),
          r = (K[g + 1][1][c][q] - K[g][1][c][q]) / (K[g + 1][0] - K[g][0]);
        return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
      };
      return h00 * v + h10 * m(i) + h01 * b[q] + h11 * m(i + 1);
    });
  }
  return o;
}

// ---------------------------------------------------------------- standing
export function stand(G, t = 0) {
  const k = G.k,
    br = sin(t * 1.7),
    P = {
      hips: [0.006 * drift(t, 1) * k, G.sole + G.fy + G.leg * 0.9985, 0.004 * k],
      rot: [0, 0, 0],
      spine: [0.01, 0, 0],
      chest: [0.01 + 0.008 * br, 0, 0],
      neck: [0.01, 0, 0],
      head: [0.02, 0.05 * drift(t, 2), 0],
      c0: [0.012 * br, 0],
      c1: [0.012 * br, 0],
      curl0: [0.35, 0.42, 0.5, 0.35, 0],
      curl1: [0.4, 0.46, 0.55, 0.4, 0],
      eye: [0, 0],
      face: [blinkAt(t), 0.15, 0, 0, 0, 0],
    },
    S = shoulders(G, P);
  for (const j of [0, 1]) {
    const x = j ? 1 : -1;
    P['w' + j] = [S[j][0] + x * 0.075 * k, S[j][1] - (G.A1 + G.A2) * 0.985, S[j][2] + 0.06 * k];
    P['e' + j] = [S[j][0] + x * 0.1 * k, S[j][1] - G.A1, S[j][2] - 0.12 * k];
    P['f' + j] = [x * 0.05, -1, 0.12];
    P['n' + j] = [-x, -0.05, -0.25];
    P['b' + j] = [x * G.footX * 1.05, G.sole, G.fz];
    P['a' + j] = [0, x * 0.09];
    P['k' + j] = [x * 0.1, 0, 1];
  }
  return P;
}

// ---------------------------------------------------------------- down to the floor and up again: the same places, another rhythm
function keys(G) {
  if (G.keys) return G.keys;
  const L = plan(G),
    k = G.k,
    A = stand(G),
    hx = L.ex,
    H = (j, dy = 0, dz = 0) => [(j ? 1 : -1) * hx, L.wy + dy, L.zh + dz],
    flat = [0.03, 0.04, 0.05, 0.05, 1],
    loose = [0.2, 0.28, 0.36, 0.2, 0.3],
    top = L.wy + (G.A1 + G.A2) * 0.99,
    low = L.S[1];
  L.zh = over(G, top, 1.42) - 0.015 * k;
  const palm = { f0: [0.08, 0, 1], f1: [-0.08, 0, 1], n0: [0, -1, 0], n1: [0, -1, 0], curl0: flat, curl1: flat },
    elb = (y, z, o = 0.03) => ({ e0: [-hx - o * k, y * k, z * k], e1: [hx + o * k, y * k, z * k] });
  const by = G.sole,
    bx = G.footX * 1.05,
    b0 = [-bx, by, G.fz],
    b1 = [bx, by, G.fz];
  // eyes find the place first, the knees give way
  const a = on(A, {
    hips: lift(A.hips, -0.02 * k, -0.02 * k),
    rot: [0.06, 0, 0],
    spine: [0.06, 0, 0],
    neck: [0.12, 0, 0],
    head: [0.2, 0, 0],
    eye: [0.35, 0],
    w0: lift(A.w0, 0, -0.05 * k),
    w1: lift(A.w1, 0, -0.04 * k),
  });
  const b = on(A, {
    hips: [0.004, 0.63 * k, -0.2 * k],
    rot: [0.62, 0, 0],
    spine: [0.26, 0, 0],
    chest: [0.12, 0, 0],
    neck: [-0.1, 0, 0],
    head: [0.02, 0, 0],
    eye: [0.25, 0],
    w0: [-0.19 * k, 0.46 * k, 0.33 * k],
    w1: [0.2 * k, 0.51 * k, 0.3 * k],
    ...elb(0.66, 0.1, 0.12),
    f0: [0.1, -0.7, 0.8],
    f1: [-0.1, -0.75, 0.75],
    n0: [0.5, -0.7, -0.3],
    n1: [-0.5, -0.7, -0.3],
    curl0: loose,
    curl1: loose,
    a0: [0.05, -0.12],
    a1: [0.05, 0.12],
    k0: [-0.4, 0, 1],
    k1: [0.36, 0, 1],
  });
  const c = on(b, {
    hips: [0, 0.35 * k, -0.13 * k],
    rot: [0.92, 0, 0],
    spine: [0.34, 0, 0],
    chest: [0.16, 0, 0],
    neck: [-0.25, 0, 0],
    head: [-0.12, 0, 0],
    a0: [0.42, -0.12],
    a1: [0.36, 0.12],
    w0: H(0),
    w1: H(1),
    ...elb(0.28, 0.24, 0.05),
    ...palm,
    c0: [0.1, 0.1],
    c1: [0.1, 0.1],
  });
  // the weight is over the hands before a foot leaves the floor: hips up, heels up
  const d = on(c, {
    hips: [0.03 * k, 0.56 * k, -0.1 * k],
    rot: [1.34, 0, 0],
    spine: [0.3, 0, 0],
    chest: [0.12, 0, 0],
    neck: [-0.2, 0, 0],
    head: [-0.1, 0, 0],
    a0: [0.95, -0.05],
    a1: [0.72, 0.1],
    c0: [0.05, 0.22],
    c1: [0.05, 0.22],
    k0: [-0.15, -0.1, 1],
    k1: [0.2, -0.05, 1],
  });
  const e = on(d, {
    hips: [0.035 * k, 0.575 * k, -0.15 * k],
    rot: [1.42, 0, 0.02],
    b0: [-G.footX, by + 0.09 * k, -0.4 * k],
    a0: [1.5, 0],
    k0: [0, -0.3, 1],
  });
  const f = on(e, { hips: [0.02 * k, 0.55 * k, -0.2 * k], rot: [1.42, 0, 0], b0: [-G.footX, by, L.zb], a0: [1.15, 0], a1: [0.8, 0.08] });
  const g = on(f, { hips: [-0.028 * k, 0.56 * k, -0.17 * k], a0: [1.2, 0], a1: [1.05, 0.04], rot: [1.44, 0, -0.02] });
  const h = on(g, {
    hips: [-0.03 * k, 0.56 * k, -0.19 * k],
    b1: [G.footX, by + 0.09 * k, -0.42 * k],
    a1: [1.5, 0],
    k1: [0, -0.3, 1],
    rot: [1.42, 0, -0.02],
    spine: [0.22, 0, 0],
  });
  const shape = plankShape(),
    high = (y, al, x = 0, o = {}) =>
      on(line(G, on(shape, o), [x * k, y, over(G, y, al)], L.zb), { w0: H(0), w1: H(1), ...elb(0.3, 0.2, 0.06), ...palm });
  const i = high(top, 1.3),
    i2 = high(top - 0.01, 1.42, 0.03);
  // one elbow after the other: first the weight goes to the other hand, the chest turns with it
  const FA = forearms(G, L),
    side = (j, y) => [(j ? 1 : -1) * (hx + 0.07 * k), y * k, L.ze - 0.05 * k],
    half = (y, al, x, yaw, o) => on(high(y, al, x, { rot: [0, yaw, 0] }), o),
    R = { w0: FA.w0, e0: FA.e0, f0: FA.f0, n0: FA.n0 };
  const j1 = half(low + 0.11 * k, 1.4, 0.05, 0.07, {
    w0: lift(H(0), 0.05 * k, (L.zw - L.zh) * 0.5),
    f0: [0.2, 0.1, 1],
    e0: side(0, 0.17),
    e1: side(1, 0.25),
    curl0: loose,
  });
  const j2 = half(low + 0.045 * k, 1.36, 0.012, 0.1, { ...R, e1: side(1, 0.19) }),
    j3 = half(low + 0.028 * k, 1.33, -0.035, 0.03, {
      ...R,
      w1: lift(H(1), 0.045 * k, (L.zw - L.zh) * 0.5),
      f1: [-0.2, 0.1, 1],
      e1: side(1, 0.13),
      curl1: loose,
    });
  const r = rep(G, 0, { amp: 0 }),
    z = on(r, { hips: lift(r.hips, 0.006 * k) });
  return (G.keys = { A, a, b, c, d, e, f, g, h, i, i2, j1, j2, j3, z, r });
}
export const DOWN = 5.6,
  UP = 3.3;
const track = (G, T) => {
  const K = keys(G);
  return T.map(([t, n]) => [t, K[n]]);
};
export function down(G, u, t = 0) {
  const P = seq(
      u,
      (G.kd ??= track(G, [
        [0, 'A'],
        [0.35, 'a'],
        [0.95, 'b'],
        [1.45, 'c'],
        [1.8, 'd'],
        [2.13, 'e'],
        [2.42, 'f'],
        [2.58, 'g'],
        [2.9, 'h'],
        [3.24, 'i'],
        [3.55, 'i2'],
        [3.9, 'j1'],
        [4.24, 'j2'],
        [4.6, 'j3'],
        [5, 'z'],
        [DOWN, 'r'],
      ])),
    ),
    q = band(u, 0, 3);
  return on(P, {
    face: [
      blinkAt(t + 3),
      mix(0.15, 0.04, q),
      0,
      0.13 * bump(u, 1.2, 1.5, 1.8, 2.2) + 0.1 * bump(u, 4.5, 4.8, 5.1, 5.35),
      0,
      mix(0, 0.1, q) + 0.12 * bump(u, 3.2, 3.6, 4.6, 5),
    ],
  });
}
/** Hands press him up, the left one first, the feet come in, he stands. */
export function up(G, u, t = 0) {
  const P = seq(
      u,
      (G.ku ??= track(G, [
        [0, 'r'],
        [0.3, 'j3'],
        [0.54, 'j2'],
        [0.76, 'j1'],
        [0.98, 'i2'],
        [1.26, 'h'],
        [1.52, 'g'],
        [1.62, 'f'],
        [1.88, 'e'],
        [2.13, 'd'],
        [2.34, 'c'],
        [2.7, 'b'],
        [3.06, 'a'],
        [UP, 'A'],
      ])),
    ),
    q = band(u, 1.6, 3);
  return on(P, { face: [blinkAt(t), mix(0.04, 0.4, q), 0, 0.14 * bump(u, 2.2, 2.5, 2.8, 3.1), 0, 0.22 * (1 - q)] });
}
/** Where up() has to begin when somebody changes his mind u seconds into down(). */
export const turnBack = (u) => {
  const D = [0, 0.35, 0.95, 1.45, 1.8, 2.13, 2.42, 2.58, 2.9, 3.55, 3.9, 4.24, 4.6, DOWN],
    X = [UP, 3.06, 2.7, 2.34, 2.13, 1.88, 1.62, 1.52, 1.26, 0.98, 0.76, 0.54, 0.3, 0];
  let i = 0;
  while (i < 12 && u > D[i + 1]) i++;
  return mix(X[i], X[i + 1], clamp((u - D[i]) / (D[i + 1] - D[i])));
};
