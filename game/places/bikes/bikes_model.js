// Bicycles: four kinds, true sizes, one draw call each. Metres. x = left of the rider, y = up, z = ahead; the origin lies on the ground halfway between the axles.
// shape(kind) -> the points a rider needs; parked(kind, q) -> one still geometry for InstancedMesh; makeBike(kind, colour, q) -> one that moves (16 bones, one mesh).
import * as T from '../../engine/three.module.min.js';
import { Build, LOW, U } from '../../engine/kit.js';
const { sin, cos, PI, max, min, hypot, sqrt, atan2, acos, round } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z),
  rad = (d) => (d * PI) / 180,
  lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
  add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

export const KINDS = {
  // R tyre radius, tr its thickness, wb wheelbase, bby height of the bottom bracket, cs chain stay, sa / ha seat and head angle, hb..ht head tube, st stem top, bar = clamp from there, sh bottom bracket to saddle top, stl seat tube
  city: {
    name: 'city bike',
    R: 0.347,
    tr: 0.021,
    wb: 1.11,
    bby: 0.285,
    cs: 0.46,
    sa: 70,
    ha: 69,
    rake: 0.05,
    hb: 0.405,
    ht: 0.6,
    st: 0.74,
    bar: [0.02, 0.03],
    sh: 0.625,
    stl: 0.45,
    top: 8.2,
    pitch: 0.24,
    spokes: 32,
    gear: 1,
  },
  road: {
    name: 'road bike',
    R: 0.337,
    tr: 0.0145,
    wb: 0.99,
    bby: 0.268,
    cs: 0.41,
    sa: 73,
    ha: 73,
    rake: 0.045,
    hb: 0.385,
    ht: 0.54,
    st: 0.6,
    bar: [0.012, 0.075],
    sh: 0.665,
    stl: 0.52,
    top: 10.2,
    pitch: 0.86,
    spokes: 24,
    gear: 1.12,
  },
  mtb: {
    name: 'mountain bike',
    R: 0.368,
    tr: 0.029,
    wb: 1.13,
    bby: 0.315,
    cs: 0.44,
    sa: 74,
    ha: 67.5,
    rake: 0.045,
    hb: 0.5,
    ht: 0.625,
    st: 0.675,
    bar: [0.006, 0.045],
    sh: 0.625,
    stl: 0.42,
    top: 8.8,
    pitch: 0.6,
    spokes: 32,
    gear: 0.92,
  },
  fold: {
    name: 'folding bike',
    R: 0.252,
    tr: 0.022,
    wb: 1.0,
    bby: 0.29,
    cs: 0.4,
    sa: 72,
    ha: 71,
    rake: 0.03,
    hb: 0.3,
    ht: 0.45,
    st: 0.8,
    bar: [0.005, 0.005],
    sh: 0.625,
    stl: 0.36,
    top: 7.4,
    pitch: 0.3,
    spokes: 20,
    gear: 1,
  },
};
const BARS = {
  city: [
    [0, 0, 0],
    [0.05, 0.004, 0.012],
    [0.13, 0.035, 0.03],
    [0.2, 0.052, 0.005],
    [0.245, 0.055, -0.06],
    [0.285, 0.052, -0.175],
  ],
  mtb: [
    [0, 0, 0],
    [0.05, 0, 0],
    [0.12, 0.022, -0.006],
    [0.35, 0.032, -0.048],
  ],
  fold: [
    [0, 0, 0],
    [0.1, 0.004, -0.002],
    [0.29, 0.01, -0.034],
  ],
  road: [
    [0, 0, 0],
    [0.13, 0, 0],
    [0.19, -0.001, 0.008],
    [0.208, -0.004, 0.045],
    [0.213, -0.022, 0.078],
    [0.216, -0.06, 0.09],
    [0.218, -0.1, 0.068],
    [0.22, -0.118, 0.02],
    [0.222, -0.12, -0.03],
  ],
};
const GRIP = {
  city: { p: [0.268, 0.054, -0.125], a: [-0.62, 0.06, 0.78], f: [0.6, -0.45, 0.66] },
  mtb: { p: [0.295, 0.03, -0.038], a: [-0.98, 0, 0.17], f: [0.12, -0.2, 0.97] },
  fold: { p: [0.235, 0.009, -0.026], a: [-0.98, 0, 0.14], f: [0.12, -0.2, 0.97] },
  road: { p: [0.212, 0.016, 0.082], a: [-0.12, 0.42, 0.9], f: [0.16, -0.9, 0.38] },
};
const SHAPES = {};
/** Every point one can hold, sit or stand on. Hands and feet: 0 right, 1 left. */
export function shape(kind) {
  if (SHAPES[kind]) return SHAPES[kind];
  const k = KINDS[kind],
    zr = -k.wb / 2,
    zf = k.wb / 2,
    ha = rad(k.ha),
    sa = rad(k.sa),
    A = [0, sin(ha), -cos(ha)],
    F = [0, cos(ha), sin(ha)],
    O = add([0, k.R, zf], F, -k.rake),
    S = (s) => add(O, A, s),
    D = [0, sin(sa), -cos(sa)],
    bb = [0, k.bby, zr + sqrt(k.cs ** 2 - (k.R - k.bby) ** 2)];
  const clamp0 = add(S(k.st), [0, ...k.bar]),
    g = GRIP[kind],
    side = (p, s) => [p[0] * s, p[1], p[2]],
    grips = [-1, 1].map((s) => ({ p: add(clamp0, side(g.p, s)), a: side(g.a, s), f: side(g.f, s) })),
    saddle = add(bb, D, k.sh);
  return (SHAPES[kind] = {
    kind,
    k,
    zr,
    zf,
    A,
    F,
    O,
    S,
    D,
    bb,
    R: k.R,
    crank: 0.17,
    q: 0.115,
    clamp: clamp0,
    grips,
    saddle,
    bell: add(clamp0, kind === 'road' ? [0.07, 0.02, 0] : kind === 'city' ? [0.175, 0.066, 0.004] : [0.135, 0.034, -0.006]),
    lock: null,
  });
}

// ---------------------------------------------------------------- what it is made of: roughness, metal, takes the paint colour, shines at night
const MAT = {
    paint: [0.27, 0.12, 1, 0],
    rubber: [0.93, 0, 0, 0],
    steel: [0.24, 0.92, 0, 0],
    alu: [0.42, 0.8, 0, 0],
    plastic: [0.5, 0, 0, 0],
    leather: [0.62, 0, 0, 0],
    lamp: [0.12, 0, 0, 1],
    tail: [0.18, 0, 0, 0.8],
    chain: [0.42, 0.75, 0, 0],
    reflex: [0.22, 0.1, 0, 0.12],
    decal: [0.4, 0, 0, 0],
  },
  MK = Object.keys(MAT),
  MI = Object.fromEntries(MK.map((n, i) => [n, i + 1]));
let mat = null;
export const NIGHT = { value: 0 };
/** One material for all of it. aM = [roughness, metal, share of the paint colour, glow]. */
export function bikeMaterial() {
  if (mat) return mat;
  mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.5 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGlow = NIGHT;
    s.uniforms.uWet = U.wet;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aM;varying vec4 vM;')
      .replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvM=aM;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=color.rgb*mix(vec3(1.),instanceColor.rgb,aM.z);\n#endif',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vM;uniform float uGlow,uWet;\n#ifdef USE_INSTANCING_COLOR\n#define GLOW .12\n#else\n#define GLOW uGlow\n#endif',
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(vM.x*(1.-.35*uWet),.05,1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vM.w*GLOW;');
  };
  mat.customProgramCacheKey = () => 'leme-bike';
  return mat;
}

// ---------------------------------------------------------------- bones. All parts are drawn where they are when it stands straight: cranks upright, kickstand folded, lock shut
const BONES = ['frame', 'seat', 'steer', 'levR', 'levL', 'wf', 'wr', 'crank', 'pr', 'pl', 'ct', 'cb', 'cr', 'cs', 'stand', 'shackle'],
  PARENT = { levR: 'steer', levL: 'steer', wf: 'steer', pr: 'crank', pl: 'crank' };
const rests = {};
function rest(kind) {
  // where every bone is, in the bike's own space
  if (rests[kind]) return rests[kind];
  const G = shape(kind),
    c = G.crank,
    q = G.q,
    L = lockAt(G),
    at = {
      frame: [0, 0, 0],
      seat: G.saddle,
      steer: G.O,
      levR: add(G.grips[0].p, [0.06, 0, 0.03]),
      levL: add(G.grips[1].p, [-0.06, 0, 0.03]),
      wf: [0, G.R, G.zf],
      wr: [0, G.R, G.zr],
      crank: G.bb,
      pr: add(G.bb, [-q, c, 0]),
      pl: add(G.bb, [q, -c, 0]),
      ct: [0, 0, 0],
      cb: [0, 0, 0],
      cr: G.bb,
      cs: [0, G.R, G.zr],
      stand: [0.036, G.bb[1] - 0.012, G.bb[2] - 0.07],
      shackle: L.p,
    };
  const m = {},
    one = V(1, 1, 1);
  for (const b of BONES)
    m[b] = new T.Matrix4().compose(
      V(...at[b]),
      b === 'steer' ? new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -(PI / 2 - rad(G.k.ha))) : new T.Quaternion(),
      one,
    );
  return (rests[kind] = { at, m, inv: Object.fromEntries(BONES.map((b) => [b, m[b].clone().invert()])), L });
}
const saddleSag = (z, kind) => 0.012 * (1 - z) ** 3 - (kind === 'city' ? 0.012 : 0.007) * sin(z * PI) - 0.008 * max(0, z - 0.75) * 4;
function lockAt(G) {
  const top = add(G.bb, G.D, G.k.stl),
    ax = [0, G.R, G.zr],
    d = [0, top[1] - ax[1], top[2] - ax[2]],
    l = hypot(...d),
    u = d.map((v) => v / l);
  return { p: add(ax, u, G.R - G.k.tr), u, t: [0, -u[2], u[1]], r: G.k.tr + 0.026 };
}
/** Folded out: down and to the left, to where the ground is when it leans. */
const STAND = { from: new T.Quaternion(), to: new T.Quaternion() };
{
  const a = V(0.06, -0.08, -1).normalize(),
    b = V(0.4, -1, 0.16).normalize();
  STAND.to.setFromUnitVectors(a, b);
}

// ---------------------------------------------------------------- the drawing. q: 2 = near on desktop, 1 = a third of that (phones, and desktop from 9 m), 0 = far away
function draw(kind, q) {
  const G = shape(kind),
    k = G.k,
    P = {},
    on = (part, m) => {
      const b = (P[part] ??= new Build());
      b.kind = MI[m];
      return b;
    },
    N = (a, b, c) => (q === 2 ? a : q === 1 ? b : c),
    { S, bb, D, A, F, zr, zf, R, clamp: C } = G,
    top = add(bb, D, k.stl),
    ax = [0, R, zr],
    ay = [0, R, zf],
    W = '#ffffff',
    K = '#16171a',
    M = '#c9cdd0',
    dark = '#2a2c30';
  const tube = (part, m, c, pts, r, sides = N(16, 7, 4), steps = N(8, 3, 1), caps = q > 0) =>
      on(part, m).tube(c, pts, r, { seg: -sides, steps: pts.length > 2 ? (pts.length - 1) * steps : undefined, caps }),
    rod = (part, m, c, a, b, r, sides = N(10, 5, 3)) => on(part, m).bar(c, a, b, r, -max(3, sides)),
    side = [-1, 1];
  const ring = (part, m, c, axle, outline, segs, x = 0) =>
      on(part, m).lathe(c, outline.map(([r, y]) => [r, -y]).reverse(), axle[0] + x, axle[1], axle[2], { seg: -segs, rz: PI / 2 }),
    disc = (part, m, c, axle, x, w, r, segs = N(32, 12, 6)) =>
      on(part, m).cyl(c, axle[0] + x, axle[1] - w / 2, axle[2], r, w, r, -segs, 0, 0, PI / 2);

  if (q === 0) {
    // far: two rings, seven bars
    for (const [part, axle] of [
      ['wf', ay],
      ['wr', ax],
    ]) {
      const r = R - k.tr;
      on(part, 'rubber').raw(new T.TorusGeometry(r, k.tr, 4, LOW ? 14 : 20), K, Build.at(...axle, PI / 2));
      for (let i = 0; i < 3; i++) {
        const a = i * 1.047;
        rod(part, 'steel', '#8d9195', add(axle, [0, cos(a) * r, sin(a) * r]), add(axle, [0, -cos(a) * r, -sin(a) * r]), 0.004);
      }
    }
    const t = (a, b, r = 0.018) => rod('frame', 'paint', W, a, b, r, 4);
    if (kind === 'fold') t(S(k.hb + 0.05), add(bb, D, 0.1), 0.03);
    else {
      t(S(k.hb + 0.04), bb);
      if (kind !== 'city') t(S(k.ht - 0.03), add(top, D, -0.03));
      else t(S(k.ht - 0.04), add(bb, D, 0.2));
    }
    t(bb, top);
    t(top, ax, 0.012);
    t(bb, ax, 0.012);
    rod('steer', kind === 'fold' ? 'paint' : 'alu', W, ay, S(k.st), 0.02, 4);
    rod('seat', 'alu', M, top, G.saddle, 0.014, 4);
    on('seat', 'leather').box('#1d1c1c', ...add(G.saddle, [0, -0.05, -0.02]), 0.13, 0.05, 0.26, 0, 0, 0, 0);
    on('steer', 'alu').bar(K, G.grips[0].p, G.grips[1].p, 0.013, -4);
    on('crank', 'alu').cyl(dark, -0.05, bb[1] - 0.005, bb[2], 0.09, 0.01, 0.09, -8, 0, 0, PI / 2);
    if (kind === 'city') on('steer', 'steel').box('#5d6063', 0, 0.8, zf - 0.02, 0.32, 0.22, 0.24, 0, 0, 0, 0);
    return P;
  }

  // ---- wheels
  const segs = N(60, 26, 12);
  for (const [part, axle, rear] of [
    ['wf', ay, 0],
    ['wr', ax, 1],
  ]) {
    const tr = k.tr,
      rc = R - tr,
      a1 = 2.45,
      n = N(17, 7, 5),
      knob = kind === 'mtb';
    const O = Array.from({ length: n }, (_, i) => {
      const a = -a1 + (2 * a1 * i) / (n - 1),
        groove = q === 2 && !knob && (i === 7 || i === 9) ? 0.0016 : knob && Math.abs(a) < 1 ? 0.004 : 0;
      return [rc + (tr - groove) * cos(a), (tr - groove * 0.4) * sin(a)];
    });
    ring(part, 'rubber', '#17181a', axle, O, segs);
    if (q === 2) {
      for (const s of side)
        ring(
          part,
          'reflex',
          kind === 'city' || kind === 'fold' ? '#d9d4c4' : kind === 'road' ? '#8a5a34' : '#3a3b3d',
          axle,
          [
            [rc + tr * cos(s * 1.55) + 0.0004, s * (tr * sin(1.55) + 0.0006)],
            [rc + tr * cos(s * 1.2) + 0.0006, s * (tr * sin(1.2) + 0.0006)],
          ].sort((a, b) => a[1] - b[1]),
          segs,
        ); // tread: knobs, or slanted sipes
      const kn = knob ? 64 : kind === 'road' ? 0 : 92;
      for (let i = 0; i < kn; i++) {
        const a = (i / kn) * 2 * PI,
          rows = knob ? (i % 2 ? [-0.012, 0.012] : [0, -0.021, 0.021]) : [i % 2 ? 0.0105 : -0.0105];
        for (const x of rows) {
          const h = knob ? (Math.abs(x) > 0.02 ? R - 0.0085 : R - 0.0015) : R - 0.0042;
          on(part, 'rubber').cube(
            knob ? '#1e1f21' : '#0c0d0e',
            new T.Matrix4()
              .makeTranslation(...axle)
              .multiply(new T.Matrix4().makeRotationX(a))
              .multiply(new T.Matrix4().makeTranslation(x, h, 0))
              .multiply(new T.Matrix4().makeRotationY(knob ? 0 : x * 60)),
            knob ? 0.0095 : 0.011,
            knob ? 0.0065 : 0.0022,
            knob ? 0.016 : 0.0042,
            1,
            0,
          );
        }
      }
    }
    const ri = rc - tr * 0.75,
      deep = kind === 'road' ? 0.032 : 0.02,
      w = min(tr * 0.72, 0.014);
    ring(
      part,
      'alu',
      kind === 'mtb' ? '#303236' : kind === 'road' ? '#26282b' : '#c4c8cb',
      axle,
      [
        [ri + 0.006, w],
        [ri - deep * 0.55, w],
        [ri - deep, w * 0.45],
        [ri - deep, -w * 0.45],
        [ri - deep * 0.55, -w],
        [ri + 0.006, -w],
      ].map(([r, y]) => [r, y]),
      segs,
    );
    if (kind === 'road' && q === 2)
      for (let i = 0; i < 3; i++)
        for (const s of side)
          on(part, 'paint').sheet(
            W,
            new T.Matrix4().makeTranslation(...axle),
            10,
            1,
            (u, v, o) => {
              const a = i * 2.094 + u * 0.7,
                r = ri - 0.004 - v * 0.016;
              o.set(s * (w + 0.0006), r * cos(a), r * sin(a));
            },
            { both: true },
          );
    const ns = N(k.spokes, 14, 4),
      fl = rear ? 0.034 : 0.031,
      fr = kind === 'mtb' ? 0.03 : 0.024;
    for (let i = 0; i < ns; i++) {
      const a = (i / ns) * 2 * PI,
        s = i % 2 ? 1 : -1,
        b = a + (i % 4 < 2 ? 1 : -1) * (q === 2 ? 1.15 : 0.6),
        e = ri - deep + 0.002;
      rod(
        part,
        'steel',
        kind === 'mtb' ? '#4a4d51' : '#d3d6d8',
        add(axle, [s * fl, cos(b) * fr, sin(b) * fr]),
        add(axle, [s * 0.003, cos(a) * e, sin(a) * e]),
        q === 2 ? 0.0011 : 0.0017,
        q === 2 ? 4 : 3,
      );
      if (q === 2)
        rod(
          part,
          'steel',
          '#b8a56a',
          add(axle, [s * 0.003, cos(a) * e, sin(a) * e]),
          add(axle, [s * 0.006, cos(a) * (e - 0.013), sin(a) * (e - 0.013)]),
          0.002,
          5,
        );
    }
    const hub = [
      [0.0085, -0.052],
      [0.0085, -0.04],
      [fr + 0.004, -0.036],
      [fr + 0.004, -0.032],
      [0.016, -0.026],
      [0.015, 0.026],
      [fr + 0.004, 0.032],
      [fr + 0.004, 0.036],
      [0.0085, 0.04],
      [0.0085, 0.052],
    ];
    ring(part, 'alu', '#b9bdc0', axle, q === 2 ? hub : hub.filter((_, i) => ![1, 8].includes(i)), N(28, 9, 4));
    if (q === 2) {
      rod(part, 'steel', '#9da1a4', add(axle, [-0.066, 0, 0]), add(axle, [0.066, 0, 0]), 0.0045, 8);
      rod(part, 'rubber', K, add(axle, [0, ri - deep, 0]), add(axle, [0, ri - deep - 0.032, 0]), 0.0028, 7);
    }
    for (const s of side) disc(part === 'wr' ? 'frame' : 'steer', 'steel', '#a6aaad', axle, s * 0.06, 0.012, 0.0095, N(6, 6, 4)); // axle nuts
    if (kind !== 'road')
      for (const a of q === 2 ? [0.9, 0.9 + PI] : [0.9]) {
        const m = new T.Matrix4()
          .makeTranslation(...axle)
          .multiply(new T.Matrix4().makeRotationX(a))
          .multiply(new T.Matrix4().makeTranslation(0, (ri + fr) * 0.62, 0));
        on(part, 'reflex').cube('#f08a1c', m, 0.009, 0.075, 0.026, 1, q === 2 ? 0.003 : 0);
      }
    if (kind === 'mtb' || kind === 'road') {
      ring(
        part,
        'steel',
        '#9fa3a6',
        axle,
        [
          [0.078, 0.0415],
          [0.062, 0.0415],
          [0.062, 0.0432],
          [0.078, 0.0432],
          [0.078, 0.0415],
        ].map(([r, y]) => [r, y]),
        N(48, 16, 6),
      );
      for (let i = 0; i < 6; i++)
        rod(
          part,
          'steel',
          '#8c9093',
          add(axle, [0.042, cos(i * 1.047) * 0.062, sin(i * 1.047) * 0.062]),
          add(axle, [0.04, cos(i * 1.047 + 0.35) * 0.02, sin(i * 1.047 + 0.35) * 0.02]),
          0.0028,
          N(5, 3, 3),
        );
    }
  }

  // ---- frame
  const paint = (pts, r, sides) => tube('frame', 'paint', W, pts, r, sides),
    rs = kind === 'fold' ? 0.016 : 0.0105;
  const st = add(top, D, 0.012);
  if (kind === 'fold') {
    const a = S(k.hb + 0.075),
      b = add(bb, D, 0.13);
    paint([a, lerp(a, b, 0.5).map((v, i) => v - (i === 1 ? 0.035 : 0)), b], (t) => 0.03 + 0.005 * sin(t * PI));
    const mid = add(lerp(a, b, 0.5), [0, -0.035, 0]),
      h = on('frame', 'alu');
    h.cube('#3a3d41', new T.Matrix4().makeTranslation(...mid).multiply(new T.Matrix4().makeRotationX(-0.1)), 0.082, 0.088, 0.03, 1, 0.005);
    h.cube('#c3c7ca', new T.Matrix4().makeTranslation(mid[0] + 0.045, mid[1] - 0.01, mid[2] - 0.03), 0.01, 0.018, 0.09, 1, 0.003);
    tube('frame', 'paint', W, [add(bb, [0, 0.02, 0.012]), add(b, [0, -0.02, 0.09])], 0.014);
  } else {
    paint([S(k.hb + 0.035), bb], kind === 'city' ? 0.019 : kind === 'road' ? 0.024 : 0.025);
    if (kind === 'city') {
      const a = S(k.ht - 0.05),
        b = add(bb, D, 0.24);
      paint([a, add(lerp(a, b, 0.45), [0, -0.055, 0.02]), b], 0.0155);
    } else paint([S(k.ht - 0.035), add(top, D, kind === 'mtb' ? -0.035 : -0.03)], kind === 'mtb' ? 0.019 : 0.0165);
  }
  paint([add(bb, D, 0.01), st], kind === 'fold' ? 0.0185 : 0.0165);
  paint([S(k.hb), S(k.ht)], kind === 'fold' ? 0.022 : 0.021);
  for (const s of side) {
    const e = [s * 0.057, ax[1], ax[2]],
      a = [s * 0.034, bb[1], bb[2] - 0.02];
    paint([a, lerp(a, e, 0.35).map((v, i) => v + (i === 0 ? s * 0.006 : 0)), e], rs, N(14, 6, 3));
    const u = add(top, [s * 0.014, kind === 'mtb' ? -0.05 : -0.025, 0]);
    paint([u, lerp(u, e, 0.4).map((v, i) => (i === 0 ? s * (0.03 + k.tr * 0.3) : v)), e], rs * 0.82, N(14, 6, 3));
    on('frame', 'paint').cube(W, new T.Matrix4().makeTranslation(...e), 0.006, 0.05, 0.034, 1, q === 2 ? 0.0025 : 0);
  }
  if (q === 2) {
    for (const p of [
      [bb, D, 0.02, 0.0185],
      [bb, D, k.stl - 0.02, 0.0185],
    ]) {
      const a = add(p[0], p[1], p[2]);
      rod('frame', 'paint', W, a, add(a, p[1], 0.012), p[3], 24);
    }
    for (const s of [k.hb - 0.002, k.ht - 0.004]) rod('frame', 'steel', '#8f9396', S(s), S(s + 0.012), 0.0245, 28); // decals: two bands and a plate
    for (const [u, c, r] of [
      [0.3, '#f4f1e8', 0.0005],
      [0.36, '#1c1e21', 0.0005],
    ]) {
      const a = add(bb, D, u * k.sh);
      rod('frame', 'decal', c, a, add(a, D, 0.016), (kind === 'fold' ? 0.0185 : 0.0165) + r, 24);
    }
    on('frame', 'decal').cube(
      '#e9e4d4',
      new T.Matrix4()
        .makeTranslation(...S((k.hb + k.ht) / 2))
        .multiply(new T.Matrix4().makeRotationX(-(PI / 2 - rad(k.ha))))
        .multiply(new T.Matrix4().makeTranslation(0, 0, 0.0215)),
      0.022,
      0.034,
      0.003,
      1,
      0.001,
    );
  }
  disc('frame', 'alu', '#8d9194', bb, 0, 0.078, 0.021, N(28, 9, 6));
  {
    const a = add(top, D, -0.004),
      b = on('frame', 'alu');
    b.bar('#3b3e42', a, add(a, D, 0.018), 0.0195, -N(24, 8, 6));
    if (q === 2) {
      rod('frame', 'steel', '#c5c9cc', add(a, [-0.016, 0.008, -0.022]), add(a, [0.03, 0.012, -0.022]), 0.0035, 8);
      rod('frame', 'steel', '#c5c9cc', add(a, [0.03, 0.012, -0.022]), add(a, [0.03, 0.03, 0.014]), 0.0045, 8);
    }
  }

  // ---- saddle on its post (bone 'seat': up and down with the rider's legs)
  const sd = G.saddle;
  rod(
    'seat',
    kind === 'mtb' ? 'plastic' : 'steel',
    kind === 'mtb' || kind === 'road' ? '#1b1c1e' : '#d5d8da',
    add(top, D, -0.12),
    add(sd, D, -0.062),
    kind === 'fold' ? 0.0165 : 0.0136,
    N(22, 7, 5),
  );
  {
    const wide = { city: 0.108, road: 0.071, mtb: 0.074, fold: 0.088 }[kind],
      len = { city: 0.25, road: 0.275, mtb: 0.272, fold: 0.26 }[kind],
      thick = kind === 'city' ? 0.055 : 0.036,
      col = kind === 'city' ? '#5b3826' : '#18191b',
      nu = N(26, 12, 6),
      nv = N(22, 9, 6);
    const S3 = (t) => {
        t = min(1, max(0, t));
        return t * t * (3 - 2 * t);
      },
      wideAt = (z) =>
        (0.02 + (wide - 0.02) * (1 - S3((z - 0.1) / 0.55))) *
        sqrt(1 - (1 - min(1, z / 0.2)) ** 2 * 0.86) *
        sqrt(1 - (1 - min(1, (1 - z) / 0.07)) ** 2 * 0.9),
      endAt = (z) => sqrt(1 - (1 - min(1, z / 0.1)) ** 2 * 0.9) * sqrt(1 - (1 - min(1, (1 - z) / 0.09)) ** 2 * 0.9);
    on('seat', 'leather').sheet(
      col,
      new T.Matrix4().makeTranslation(...add(sd, [0, 0, -0.012])),
      nv,
      nu,
      (u, v, o) => {
        const z = v,
          w = wideAt(z),
          e = endAt(z),
          a = u * 2 * PI,
          c = cos(a),
          n = sin(a),
          th = thick * (1 - 0.42 * S3(z / 0.7)),
          x = Math.sign(c) * Math.abs(c) ** 0.7 * w * (n < 0 ? 1 - 0.22 * n * n : 1),
          y = n > 0 ? -0.013 + e * (0.013 * n ** 0.7) : -0.013 + e * th * -1 * (-n) ** 0.55;
        o.set(x, y + saddleSag(z, kind), (z - 0.44) * len);
      },
      { loop: true, ends: true, flip: false },
    );
    if (q === 2) {
      tube(
        'seat',
        'decal',
        '#0c0c0d',
        Array.from({ length: 9 }, (_, i) => {
          const z = 0.1 + (i / 8) * 0.62;
          return add(sd, [0, -0.0012 + saddleSag(z, kind), -0.012 + (z - 0.44) * len]);
        }),
        (t) => 0.0022 + 0.004 * sin(t * PI),
        8,
      );
      for (const s of side)
        for (const [z, y] of kind === 'city' ? [[-0.065, -0.022]] : []) {
          on('seat', 'steel').cyl('#c9a86a', s * 0.055, sd[1] + y, sd[2] + z - 0.02, 0.004, 0.003, 0.003, -10);
        }
    }
    for (const s of side)
      tube(
        'seat',
        'steel',
        '#a9adb0',
        [
          [s * 0.018, sd[1] - 0.03, sd[2] + len * 0.44],
          [s * 0.021, sd[1] - 0.05, sd[2] + len * 0.2],
          [s * 0.022, sd[1] - 0.052, sd[2] - 0.045],
          [s * 0.034, sd[1] - 0.034, sd[2] - len * 0.38],
        ],
        0.0035,
        N(8, 4, 3),
        N(5, 2, 1),
      );
    on('seat', 'alu').cube(
      '#7d8184',
      new T.Matrix4().makeTranslation(0, sd[1] - 0.055, sd[2] - 0.004),
      0.056,
      0.02,
      0.04,
      1,
      q === 2 ? 0.004 : 0,
    );
    if (kind === 'city')
      for (const s of side) {
        if (q === 2)
          tube(
            'seat',
            'steel',
            '#c6cacc',
            Array.from({ length: 33 }, (_, i) => {
              const a = i * 0.785;
              return [s * 0.052 + cos(a) * 0.013, sd[1] - 0.085 + i * 0.00175, sd[2] - 0.082 + sin(a) * 0.013];
            }),
            0.0022,
            6,
            2,
          );
        else rod('seat', 'steel', '#c6cacc', [s * 0.052, sd[1] - 0.085, sd[2] - 0.082], [s * 0.052, sd[1] - 0.03, sd[2] - 0.082], 0.013, 6);
        rod('seat', 'steel', '#8f9396', [0, sd[1] - 0.075, sd[2] - 0.01], [s * 0.052, sd[1] - 0.086, sd[2] - 0.082], 0.004, N(8, 4, 3));
      }
  }

  // ---- fork, stem, bars
  if (kind === 'mtb') {
    for (const s of side) {
      rod('steer', 'steel', '#b89a5a', add(S(k.hb - 0.02), [s * 0.066, 0, 0]), add(S(0.2), [s * 0.066, 0, 0]), 0.016, N(22, 8, 5));
      tube(
        'steer',
        'plastic',
        '#1a1c1f',
        [add(S(0.29), [s * 0.066, 0, 0]), add(S(0.12), [s * 0.066, 0, 0]), add(S(0.0), [s * 0.063, 0, 0]), [s * 0.061, ay[1], ay[2]]],
        0.0215,
        N(22, 8, 5),
        N(5, 2, 1),
      );
    }
    tube(
      'steer',
      'plastic',
      '#1a1c1f',
      [
        add(S(0.28), [-0.066, 0, 0]),
        add(S(0.4), [-0.045, 0, 0.034]),
        add(S(0.425), [0, 0, 0.04]),
        add(S(0.4), [0.045, 0, 0.034]),
        add(S(0.28), [0.066, 0, 0]),
      ],
      0.009,
      N(12, 5, 3),
      N(6, 3, 1),
    );
    on('steer', 'alu').cube(
      '#2b2e32',
      new T.Matrix4().makeTranslation(...S(k.hb - 0.024)).multiply(new T.Matrix4().makeRotationX(-(PI / 2 - rad(k.ha)))),
      0.17,
      0.034,
      0.05,
      1,
      q === 2 ? 0.01 : 0,
    );
  } else {
    const m = kind === 'fold' || kind === 'city' ? 'paint' : 'plastic',
      c = m === 'paint' ? W : '#1b1d20';
    for (const s of side)
      tube(
        'steer',
        m,
        c,
        [
          add(S(k.hb - 0.012), [s * 0.014, 0, 0]),
          add(S(k.hb - 0.035), [s * 0.036, 0, 0]),
          add(S(k.hb * 0.45), [s * 0.047, 0, 0]),
          add(S(0.03), [s * 0.054, 0.0, k.rake * 0.35]),
          [s * 0.057, ay[1], ay[2]],
        ],
        (t) => 0.0145 - t * 0.0055,
        N(16, 6, 4),
        N(7, 3, 1),
      );
    rod('steer', m, c, S(k.hb - 0.03), S(k.hb), 0.02, N(22, 8, 5));
  }
  if (kind === 'fold') {
    rod('steer', 'paint', W, S(k.ht), S(k.ht + 0.12), 0.0225, N(24, 8, 5));
    rod('steer', 'alu', '#c9cdd0', S(k.ht + 0.1), S(k.st), 0.0165, N(22, 8, 5));
    on('steer', 'alu').cube(
      '#35383c',
      new T.Matrix4().makeTranslation(...S(k.ht + 0.035)).multiply(new T.Matrix4().makeRotationX(-(PI / 2 - rad(k.ha)))),
      0.066,
      0.03,
      0.062,
      1,
      q === 2 ? 0.006 : 0,
    );
    rod('steer', 'steel', '#c9cdd0', add(S(k.ht + 0.02), [0.036, 0, 0.02]), add(S(k.ht + 0.1), [0.036, 0, 0.012]), 0.005, N(8, 4, 3));
  } else
    rod(
      'steer',
      kind === 'city' ? 'steel' : 'plastic',
      kind === 'city' ? '#d5d8da' : '#1c1e21',
      S(k.ht),
      S(k.st),
      kind === 'city' ? 0.0125 : 0.0165,
      N(22, 8, 5),
    );
  tube(
    'steer',
    kind === 'city' ? 'steel' : 'plastic',
    kind === 'city' ? '#d5d8da' : '#1c1e21',
    [S(k.st - 0.012), C],
    kind === 'city' ? 0.0135 : 0.017,
    N(20, 8, 5),
  );
  rod('steer', 'alu', '#34373b', add(C, [-0.022, 0, 0]), add(C, [0.022, 0, 0]), 0.0205, N(24, 8, 5));
  if (q === 2) {
    rod('steer', 'steel', '#b5b9bc', S(k.st), S(k.st + 0.004), 0.013, 24);
    for (const s of side)
      for (const y of [-0.012, 0.012])
        rod('steer', 'steel', '#a5a9ac', add(C, [s * 0.013, y, 0.012]), add(C, [s * 0.013, y, 0.0235]), 0.003, 6);
  }
  const B0 = BARS[kind],
    barC = kind === 'city' || kind === 'fold' ? '#cfd3d5' : '#1a1b1e',
    barM = kind === 'city' || kind === 'fold' ? 'steel' : 'plastic';
  tube(
    'steer',
    barM,
    barC,
    [
      ...B0.slice(1)
        .reverse()
        .map((p) => add(C, [-p[0], p[1], p[2]])),
      C,
      ...B0.slice(1).map((p) => add(C, p)),
    ],
    kind === 'road' ? 0.0135 : 0.0112,
    N(16, 6, 4),
    N(6, 3, 1),
  );
  for (const s of side) {
    const L = s < 0 ? 'levR' : 'levL',
      at = (p) => add(C, [p[0] * s, p[1], p[2]]),
      E = B0.at(-1),
      I = B0.at(-2);
    if (kind === 'road') {
      tube('steer', 'leather', '#1b1c1f', B0.slice(2).map(at), 0.0158, N(16, 6, 4), N(6, 3, 1));
      tube(
        'steer',
        'rubber',
        '#26272a',
        [at([0.209, -0.012, 0.052]), at([0.211, 0.006, 0.075]), at([0.211, 0.026, 0.108]), at([0.211, 0.05, 0.124])],
        (t) => 0.0165 - 0.0045 * t,
        N(18, 7, 4),
        N(7, 3, 1),
      );
      tube(
        L,
        'alu',
        '#2b2e32',
        [at([0.213, 0.026, 0.128]), at([0.216, -0.01, 0.137]), at([0.219, -0.055, 0.132]), at([0.222, -0.09, 0.112])],
        (t) => 0.007 - t * 0.0025,
        N(10, 5, 3),
        N(6, 3, 1),
      );
    } else {
      const g0 = lerp(I, E, kind === 'city' ? 0.02 : kind === 'mtb' ? 0.44 : 0.36),
        col = kind === 'city' ? '#4a2e20' : '#1c1d20',
        n = 9;
      tube(
        'steer',
        kind === 'city' ? 'leather' : 'rubber',
        col,
        [at(g0), at(lerp(g0, E, 0.5)), at(lerp(g0, E, 1.02))],
        0.0158,
        N(20, 7, 4),
        3,
      );
      if (q === 2) {
        const a = V(...at(g0)),
          z = V(...at(E));
        for (let i = 1; i < n; i++) {
          const p = a.clone().lerp(z, i / n),
            d = z.clone().sub(a).normalize().multiplyScalar(0.0022);
          on('steer', 'rubber').bar(kind === 'city' ? '#3b2418' : '#26282b', p.clone().sub(d), p.clone().add(d), 0.0168, -20);
        }
        const e = z.clone().add(z.clone().sub(a).normalize().multiplyScalar(0.004));
        on('steer', kind === 'mtb' ? 'alu' : 'plastic').bar('#4b4e52', z, e, 0.0165, -20);
      }
      const c = lerp(I, E, kind === 'city' ? -0.12 : kind === 'mtb' ? 0.36 : 0.27),
        d = V(E[0] - I[0], E[1] - I[1], E[2] - I[2]).normalize(),
        fw = V(-d.z, 0, d.x).normalize();
      const at2 = (a, f, y) => at([c[0] + d.x * a + fw.x * f, c[1] + d.y * a + y, c[2] + d.z * a + fw.z * f]);
      rod('steer', 'alu', '#33363a', at2(-0.014, 0, 0), at2(0.012, 0, 0), 0.0158, N(20, 7, 4));
      on('steer', 'alu').cube(
        '#33363a',
        new T.Matrix4().makeTranslation(...at2(0, 0.024, -0.006)),
        0.022,
        0.017,
        0.03,
        1,
        q === 2 ? 0.004 : 0,
      );
      tube(
        L,
        'alu',
        '#b4b8bb',
        [at2(-0.004, 0.034, -0.008), at2(0.02, 0.055, -0.014), at2(0.06, 0.056, -0.02), at2(kind === 'mtb' ? 0.092 : 0.115, 0.05, -0.024)],
        (t) => 0.0052 + 0.0012 * sin(t * 5),
        N(10, 5, 3),
        N(6, 3, 1),
      );
    }
  }
  // cables: from the levers in one easy bend to the frame
  if (q > 0) {
    const h = S((k.hb + k.ht) / 2),
      lv = kind === 'road' ? 0.2 : kind === 'city' ? 0.2 : 0.13;
    for (const s of side) {
      const a = add(C, [s * lv, kind === 'road' ? -0.005 : 0.02, kind === 'road' ? 0.05 : 0.036]);
      tube(
        'steer',
        'rubber',
        '#121315',
        [a, add(C, [s * lv * 0.75, 0.0, 0.085]), add(C, [s * 0.03, -0.1, 0.09]), add(h, [s * -0.02, -0.02, 0.028])],
        0.0024,
        N(7, 3, 3),
        N(8, 4, 1),
        false,
      );
    }
    const a = add(S(k.hb + 0.03), [0.018, -0.01, -0.01]),
      b = add(bb, [0.022, 0.03, 0.02]);
    if (kind !== 'fold') tube('frame', 'rubber', '#121315', [a, lerp(a, b, 0.5), b], 0.0023, N(6, 3, 3), 2, false);
    if (q === 2) {
      tube('frame', 'rubber', '#121315', [b, add(bb, [0.036, 0.004, -0.08]), add(ax, [0.062, 0.012, 0.08])], 0.0023, 6, 6, false);
      if (kind === 'fold')
        tube('frame', 'rubber', '#121315', [S(k.hb + 0.05), add(lerp(S(k.hb), bb, 0.5), [0.036, 0.03, 0]), b], 0.0023, 6, 8, false);
    }
  }
  // brakes: calipers for rims, small pots for discs
  if (kind === 'city' || kind === 'fold')
    for (const [part, p, m] of [
      ['steer', add(S(k.hb - 0.03), [0, 0, 0.026]), 1],
      ['frame', add(lockAt(G).p, lockAt(G).u, 0.052), 0],
    ]) {
      for (const s of side)
        tube(
          part,
          'alu',
          '#a9adb0',
          [add(p, [s * 0.004, 0.012, 0.004]), add(p, [s * 0.034, -0.004, 0.002]), add(p, [s * 0.031, -0.045, m ? 0.004 : -0.01])],
          0.0058,
          N(8, 4, 3),
          N(5, 2, 1),
        );
      if (q === 2)
        for (const s of side)
          on(part, 'rubber').cube(
            '#1a1a1b',
            new T.Matrix4().makeTranslation(...add(p, [s * 0.022, -0.05, m ? 0.004 : -0.012])),
            0.01,
            0.012,
            0.045,
            1,
            0.003,
          );
    }
  else
    for (const [part, p] of [
      ['steer', add(ay, [0.05, 0.05, -0.05])],
      ['frame', add(ax, [0.05, 0.062, 0.028])],
    ])
      on(part, 'alu').cube(
        '#26292c',
        new T.Matrix4().makeTranslation(...p).multiply(new T.Matrix4().makeRotationX(0.6)),
        0.03,
        0.05,
        0.03,
        1,
        q === 2 ? 0.006 : 0,
      );

  // ---- bell, lamps, mudguards, basket, rack
  {
    const p = G.bell,
      c = kind === 'mtb' ? '#24262a' : '#c9a24a';
    if (q === 2) {
      on('steer', 'steel').lathe(
        c,
        [
          [0.0225, 0],
          [0.0228, 0.004],
          [0.021, 0.0105],
          [0.015, 0.0165],
          [0.007, 0.0192],
          [0.0001, 0.0198],
        ],
        ...add(p, [0, 0.006, 0]),
        { seg: -30 },
      );
      rod('steer', 'plastic', K, add(p, [0, -0.012, 0]), add(p, [0, 0.006, 0]), 0.012, 14);
      rod('steer', 'steel', '#b9bdc0', add(p, [0.012, 0.004, -0.014]), add(p, [0.031, 0.006, -0.024]), 0.003, 7);
    } else on('steer', 'steel').cyl(c, ...p, 0.021, 0.02, 0.012, -8);
  }
  {
    const p =
        kind === 'city'
          ? add(S(k.hb - 0.03), [0, 0.03, 0.075])
          : add(C, [kind === 'road' ? -0.05 : -0.06, kind === 'fold' ? -0.05 : -0.04, 0.035]),
      b = on('steer', 'plastic');
    b.lathe(
      '#1c1e21',
      [
        [0.0001, -0.03],
        [0.012, -0.027],
        [0.021, -0.012],
        [0.025, 0.012],
        [0.0255, 0.02],
      ],
      ...p,
      { seg: -N(28, 10, 6), rx: PI / 2 },
    );
    on('steer', 'lamp').lathe(
      '#f6efdc',
      [
        [0.0252, 0.018],
        [0.018, 0.0225],
        [0.0001, 0.0245],
      ],
      ...p,
      { seg: -N(28, 10, 6), rx: PI / 2 },
    );
    if (kind === 'city') rod('steer', 'steel', '#8d9194', add(p, [0, -0.01, -0.01]), S(k.hb - 0.03), 0.005, N(8, 4, 3));
    G.lamp = p;
  }
  const guard = (part, axle, a0, a1, stays) => {
    const r = R + 0.014,
      w = k.tr + 0.007,
      nu = N(34, 12, 6),
      nv = N(8, 3, 2);
    for (const [dr, f] of [
      [0, false],
      [-0.0016, true],
    ])
      on(part, 'paint').sheet(
        kind === 'city' ? W : '#2b2d31',
        new T.Matrix4().makeTranslation(...axle),
        nu,
        nv,
        (u, v, o) => {
          const a = a0 + (a1 - a0) * u,
            c = (v - 0.5) * 2,
            rr = r + dr + 0.007 * (1 - c * c) - 0.007 * c ** 4;
          o.set(c * w, rr * cos(a), rr * sin(a));
        },
        { flip: f },
      );
    for (const a of stays)
      for (const s of side)
        rod(
          part,
          'steel',
          '#b7bbbe',
          add(axle, [s * 0.06, 0, 0]),
          add(axle, [s * w * 0.98, cos(a) * (r + 0.001), sin(a) * (r + 0.001)]),
          0.0022,
          N(6, 3, 3),
        );
    if (q === 2)
      for (const e of [a0, a1])
        rod(
          part,
          'paint',
          kind === 'city' ? W : '#2b2d31',
          add(axle, [-w, cos(e) * r, sin(e) * r]),
          add(axle, [w, cos(e) * r, sin(e) * r]),
          0.0024,
          8,
        );
  };
  if (kind === 'city' || kind === 'fold') {
    guard('wr', ax, 0, 0.001, []);
    P.wr.in -= 0;
    guard('frame', ax, -2.05, kind === 'city' ? 0.66 : 0.8, [-1.05, -1.75]);
    guard('steer', ay, -1.75, 0.62, [-1.3]);
    if (q === 2)
      on('frame', 'rubber').cube(
        '#17181a',
        new T.Matrix4()
          .makeTranslation(...ax)
          .multiply(new T.Matrix4().makeRotationX(-2.12))
          .multiply(new T.Matrix4().makeTranslation(0, R + 0.014, 0)),
        k.tr * 2.2,
        0.003,
        0.06,
        1,
        0.001,
      );
  }
  const tail =
    kind === 'city'
      ? [0, 2 * R + 0.075, zr - 0.225]
      : kind === 'fold'
        ? [0, R + cos(0.75) * (R + 0.03), zr - sin(0.75) * (R + 0.035)]
        : add(sd, [0, -0.115, 0]).map((v, i) => (i === 2 ? add(sd, D, -0.115)[2] - 0.026 : v));
  on('frame', 'plastic').cube(
    '#1b1c1f',
    new T.Matrix4().makeTranslation(...tail),
    kind === 'city' ? 0.07 : 0.036,
    kind === 'city' ? 0.03 : 0.05,
    0.02,
    1,
    q === 2 ? 0.006 : 0,
  );
  on(kind === 'city' || kind === 'fold' ? 'frame' : 'frame', 'tail').cube(
    '#ff2414',
    new T.Matrix4().makeTranslation(tail[0], tail[1], tail[2] - 0.011),
    kind === 'city' ? 0.06 : 0.029,
    kind === 'city' ? 0.022 : 0.04,
    0.007,
    1,
    q === 2 ? 0.003 : 0,
  );
  if (kind === 'city') {
    // a wire basket, and a carrier with a spring clip
    const y0 = 2 * R + 0.075,
      y1 = y0 + 0.225,
      zc = zf - 0.045,
      W0 = [0.135, 0.095],
      W1 = [0.175, 0.128],
      at = (u, y) => {
        const t = (y - y0) / (y1 - y0),
          a = W0[0] + (W1[0] - W0[0]) * t,
          b = W0[1] + (W1[1] - W0[1]) * t,
          p = u * 4,
          s = Math.floor(p) % 4,
          f = p - Math.floor(p);
        return [
          [a - 2 * a * f, y, zc + b],
          [-a, y, zc + b - 2 * b * f],
          [-a + 2 * a * f, y, zc - b],
          [a, y, zc - b + 2 * b * f],
        ][s];
      },
      n = N(40, 20, 8),
      wire = q === 2 ? 0.0014 : 0.0022,
      sd4 = q === 2 ? 5 : 3;
    for (let i = 0; i < n; i++) rod('steer', 'steel', '#3b3e42', at(i / n, y0), at(i / n, y1), wire, sd4);
    for (const t of q === 2 ? [0.2, 0.4, 0.6, 0.8] : [0.5])
      for (let i = 0; i < 4; i++)
        rod('steer', 'steel', '#3b3e42', at(i / 4, y0 + (y1 - y0) * t), at((i + 0.9999) / 4, y0 + (y1 - y0) * t), wire, sd4);
    for (const [y, r] of [
      [y0, 0.003],
      [y1, 0.0042],
    ])
      for (let i = 0; i < 4; i++) rod('steer', 'steel', '#2c2e32', at(i / 4, y), at((i + 0.9999) / 4, y), r, N(8, 4, 3));
    for (let i = 0; i < N(11, 5, 3); i++) {
      const x = W0[0] * (-0.86 + (1.72 * i) / (N(11, 5, 3) - 1));
      rod('steer', 'steel', '#3b3e42', [x, y0, zc - W0[1]], [x, y0, zc + W0[1]], wire, sd4);
    }
    for (const s of side) rod('steer', 'steel', '#5c6063', [s * 0.09, y0, zc + 0.01], add(ay, [s * 0.062, 0.01, 0]), 0.0034, N(7, 4, 3));
    tube(
      'steer',
      'steel',
      '#5c6063',
      [[-0.05, y1 - 0.05, zc - 0.115], add(C, [-0.03, -0.03, 0.02]), add(C, [0.03, -0.03, 0.02]), [0.05, y1 - 0.05, zc - 0.115]],
      0.004,
      N(8, 4, 3),
      N(5, 2, 1),
    );
    const yr = 2 * R + 0.06;
    tube(
      'frame',
      'steel',
      '#2c2e32',
      [
        [-0.045, yr, zr + 0.2],
        [-0.06, yr, zr + 0.08],
        [-0.06, yr, zr - 0.19],
        [-0.03, yr, zr - 0.215],
        [0.03, yr, zr - 0.215],
        [0.06, yr, zr - 0.19],
        [0.06, yr, zr + 0.08],
        [0.045, yr, zr + 0.2],
      ],
      0.005,
      N(10, 4, 3),
      N(5, 2, 1),
    );
    for (const s of side) {
      rod('frame', 'steel', '#2c2e32', [s * 0.06, yr, zr - 0.07], add(ax, [s * 0.064, 0, 0]), 0.0045, N(8, 4, 3));
      rod('frame', 'steel', '#2c2e32', [s * 0.045, yr, zr + 0.2], add(top, [s * 0.016, -0.04, 0]), 0.0042, N(8, 4, 3));
    }
    for (let i = 0; i < N(4, 2, 1); i++)
      rod('frame', 'steel', '#2c2e32', [-0.06, yr, zr + 0.06 - i * 0.075], [0.06, yr, zr + 0.06 - i * 0.075], 0.004, N(8, 4, 3));
    if (q === 2)
      tube(
        'frame',
        'steel',
        '#c1c5c8',
        [
          [-0.032, yr + 0.006, zr + 0.11],
          [-0.034, yr + 0.014, zr - 0.1],
          [0, yr + 0.012, zr - 0.13],
          [0.034, yr + 0.014, zr - 0.1],
          [0.032, yr + 0.006, zr + 0.11],
        ],
        0.0032,
        8,
        8,
      );
  }
  if (kind === 'road' && q > 0) {
    const d = V(...S(k.hb + 0.035))
        .sub(V(...bb))
        .normalize(),
      p = V(...bb)
        .addScaledVector(d, 0.24)
        .add(V(0, d.z, -d.y).multiplyScalar(0.062)),
      m = new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1)),
      b = on('frame', 'plastic'),
      pr = [
        [0.0001, -0.09],
        [0.034, -0.088],
        [0.0365, -0.08],
        [0.0365, 0.02],
        [0.033, 0.03],
        [0.0365, 0.042],
        [0.0365, 0.075],
        [0.03, 0.086],
      ];
    const o = new Build();
    o.kind = MI.plastic;
    o.lathe('#dfe3e0', pr, 0, 0, 0, { seg: -N(28, 10, 6) });
    o.kind = MI.rubber;
    o.lathe(
      '#c8472f',
      [
        [0.031, 0.084],
        [0.031, 0.094],
        [0.016, 0.1],
        [0.01, 0.118],
        [0.0001, 0.12],
      ],
      0,
      0,
      0,
      { seg: -N(24, 8, 6) },
    );
    const g = o.geo();
    b.raw(g, '#ffffff', m, MI.plastic);
    const c = b.vb,
      n = o.vn;
    for (let i = 0; i < n; i++) {
      const a = (b.vn - n + i) * 12,
        z = i * 12;
      for (let j = 6; j < 9; j++) c[a + j] = o.vb[z + j];
    }
    for (const s of side)
      rod(
        'frame',
        'alu',
        '#33363a',
        p
          .clone()
          .addScaledVector(d, -0.09)
          .add(V(s * 0.036, 0, 0)),
        p
          .clone()
          .addScaledVector(d, 0.03)
          .add(V(s * 0.038, 0, 0)),
        0.003,
        N(6, 3, 3),
      );
  }

  // ---- drive: chainring with teeth, cranks, pedals, chain on the right
  const x = -0.047,
    rc = kind === 'mtb' ? 0.068 : kind === 'road' ? 0.098 : 0.088,
    rk = kind === 'mtb' || kind === 'road' ? 0.042 : 0.036,
    axB = [0, R, zr],
    dy = R - bb[1],
    dz = zr - bb[2],
    dist = hypot(dy, dz),
    th = atan2(dz, dy),
    be = acos((rc - rk) / dist); // angles from "up", ahead is plus
  const pt = (o, r, a) => [x, o[1] + r * cos(a), o[2] + r * sin(a)],
    aT = th + be,
    aB = th - be; // top and bottom touching points (th points backwards: about -90 degrees)
  const T0 = pt(axB, rk, aT),
    T1 = pt(bb, rc, aT),
    B0c = pt(bb, rc, aB),
    B1c = pt(axB, rk, aB),
    run = hypot(T1[1] - T0[1], T1[2] - T0[2]),
    arcC = rc * (2 * PI - 2 * be),
    arcK = rk * 2 * be,
    total = 2 * run + arcC + arcK,
    nl = round(total / (q === 2 ? 0.0254 : 0.05)),
    p = total / nl;
  G.chain = {
    p: q === 2 ? p : (G.chain?.p ?? p),
    rc,
    rk,
    dir: [0, (T1[1] - T0[1]) / run, (T1[2] - T0[2]) / run],
    back: [0, (B1c[1] - B0c[1]) / run, (B1c[2] - B0c[2]) / run],
  };
  const where = (s) => {
    s = ((s % total) + total) % total;
    if (s < run) return ['ct', lerp(T0, T1, s / run), atan2(T1[2] - T0[2], T1[1] - T0[1])];
    s -= run;
    if (s < arcC) {
      const a = aT + s / rc;
      return ['cr', pt(bb, rc, a), a + PI / 2];
    }
    s -= arcC;
    if (s < run) return ['cb', lerp(B0c, B1c, s / run), atan2(B1c[2] - B0c[2], B1c[1] - B0c[1])];
    s -= run;
    const a = aB + s / rk;
    return ['cs', pt(axB, rk, a), a + PI / 2];
  };
  const n1 = q === 2 ? nl * 2 : nl,
    step = total / n1;
  for (let i = 0; i < n1; i++) {
    const [part, c, a] = where((i + 0.5) * step),
      m = new T.Matrix4().makeTranslation(...c).multiply(new T.Matrix4().makeRotationX(a));
    if (q === 2) {
      const wide = i % 2 ? 0.0044 : 0.0028;
      for (const s of side)
        on(part, 'chain').cube(
          i % 2 ? '#a7a08c' : '#7f7a6c',
          m.clone().multiply(new T.Matrix4().makeTranslation(s * wide, 0, 0)),
          0.0011,
          step * 1.12,
          0.0078,
          1,
          0,
        );
      on(part, 'chain').cube('#5b574d', m, 0.005, 0.004, 0.004, 1, 0);
    } else on(part, 'chain').cube(i % 2 ? '#8f8976' : '#6d685b', m, 0.007, step * 1.05, 0.008, 1, 0);
  }
  {
    const o = [x, bb[1], bb[2]];
    ring(
      'crank',
      'alu',
      '#5d6164',
      o,
      [
        [rc - 0.006, 0.0014],
        [rc - 0.016, 0.0014],
        [rc - 0.016, -0.0014],
        [rc - 0.006, -0.0014],
      ],
      N(48, 18, 8),
    );
    const nt = round((2 * PI * rc) / 0.0127);
    if (q === 2) {
      for (let i = 0; i < nt; i++)
        on('crank', 'alu').cube(
          '#6b6f72',
          new T.Matrix4()
            .makeTranslation(...o)
            .multiply(new T.Matrix4().makeRotationX(((i + 0.5) / nt) * 2 * PI))
            .multiply(new T.Matrix4().makeTranslation(0, rc - 0.003, 0)),
          0.0022,
          0.0085,
          0.0052,
          1,
          0,
        );
      const nk = round((2 * PI * rk) / 0.0127);
      for (let i = 0; i < nk; i++)
        on('cs', 'steel').cube(
          '#9b9fa2',
          new T.Matrix4()
            .makeTranslation(x, axB[1], axB[2])
            .multiply(new T.Matrix4().makeRotationX(((i + 0.5) / nk) * 2 * PI))
            .multiply(new T.Matrix4().makeTranslation(0, rk - 0.003, 0)),
          0.002,
          0.0085,
          0.005,
          1,
          0,
        );
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3;
      rod('crank', 'alu', '#a4a8ab', add(o, [-0.004, 0, 0]), add(o, [0, cos(a) * (rc - 0.012), sin(a) * (rc - 0.012)]), 0.0062, N(8, 4, 3));
    }
    disc('cs', 'steel', '#8d9194', [x, axB[1], axB[2]], 0, 0.003, rk - 0.005, N(28, 10, 6));
    if (kind === 'mtb' || kind === 'road')
      for (let i = 1; i < N(6, 3, 2); i++)
        disc(
          'cs',
          'steel',
          i % 2 ? '#a9adb0' : '#8d9194',
          [x, axB[1], axB[2]],
          0.0044 * i,
          0.0024,
          rk + 0.0045 * i * (kind === 'mtb' ? 1.7 : 0.8),
          N(30, 10, 6),
        );
    if (kind === 'city') {
      for (const [w2, f] of [
        [-0.012, false],
        [-0.0135, true],
      ])
        on('frame', 'paint').sheet(
          W,
          new T.Matrix4().identity(),
          N(36, 14, 6),
          2,
          (u, v, oo) => {
            const s = u * (run + arcC * 0.45),
              [, c, a] = where(s),
              nx = [0, cos(a - PI / 2), sin(a - PI / 2)],
              h = v < 0.4 ? 0.014 : v > 0.6 ? -0.026 : 0.012;
            oo.set(x + w2 + (v < 0.4 ? 0.02 : 0), c[1] + nx[1] * h, c[2] + nx[2] * h);
          },
          { flip: f },
        );
    } // chain guard
    if (kind === 'mtb' || kind === 'road') {
      const a = add(axB, [x + 0.004, -0.02, 0.012]),
        b = add(axB, [x, -0.075, 0.034]),
        c = add(axB, [x, -0.135, 0.052]);
      tube('frame', 'alu', '#2a2d30', [a, add(a, [-0.014, -0.03, -0.012]), b], 0.0095, N(12, 5, 3), N(4, 2, 1));
      for (const s of side) rod('frame', 'alu', '#53575a', add(b, [s * 0.007, 0, 0]), add(c, [s * 0.007, 0, 0]), 0.0055, N(8, 4, 3));
      for (const e of [b, c]) disc('frame', 'plastic', '#1a1b1d', e, 0, 0.006, 0.017, N(20, 8, 5));
    }
  }
  for (const [part, s, d] of [
    ['pr', -1, 1],
    ['pl', 1, -1],
  ]) {
    const o = add(bb, [s * 0.056, 0, 0]),
      e = add(bb, [s * 0.066, d * G.crank, 0]);
    tube(
      'crank',
      'alu',
      kind === 'city' ? '#c3c7ca' : '#2f3236',
      [o, add(lerp(o, e, 0.5), [s * 0.003, 0, 0]), e],
      (t) => 0.0125 - t * 0.0035,
      N(14, 6, 4),
      N(5, 2, 1),
    );
    disc('crank', 'alu', '#8d9194', o, 0, 0.022, 0.0165, N(22, 8, 5));
    const c = add(bb, [s * G.q, d * G.crank, 0]),
      b = on(part, 'plastic');
    rod(part, 'steel', '#a3a7aa', e, add(c, [s * 0.044, 0, 0]), 0.0055, N(10, 4, 3));
    if (q === 2) {
      for (const z of side) b.cube('#1f2124', new T.Matrix4().makeTranslation(c[0], c[1], c[2] + z * 0.036), 0.094, 0.02, 0.0125, 1, 0.004);
      for (const w of [-0.041, -0.014, 0.014, 0.041])
        b.cube('#1f2124', new T.Matrix4().makeTranslation(c[0] + w, c[1], c[2]), 0.0105, 0.0185, 0.07, 1, 0.003);
      for (const w of side)
        for (const z of [-0.03, -0.01, 0.01, 0.03])
          rod(
            part,
            'steel',
            '#c7cbce',
            [c[0] + w * 0.028, c[1] - 0.0115, c[2] + z],
            [c[0] + w * 0.028, c[1] + 0.0115, c[2] + z],
            0.0017,
            5,
          );
    } else b.cube('#1f2124', new T.Matrix4().makeTranslation(...c), 0.094, 0.018, 0.082, 1, 0);
    for (const z of side)
      on(part, 'reflex').cube('#f29a1e', new T.Matrix4().makeTranslation(c[0], c[1], c[2] + z * 0.0435), 0.058, 0.0125, 0.0025, 1, 0);
  }
  // ---- kickstand (folded) and the ring lock on the seat stays, shackle shut
  {
    const o = rest(kind).at.stand,
      L = bb[1] * 1.03,
      d = V(0.06, -0.08, -1).normalize(),
      e = V(...o).addScaledVector(d, L);
    tube('stand', 'alu', '#4a4d51', [o, V(...o).addScaledVector(d, L * 0.5), e], 0.0075, N(12, 5, 4), 2);
    rod('stand', 'rubber', K, e.clone().addScaledVector(d, -0.025), e.clone().addScaledVector(d, 0.004), 0.011, N(12, 5, 4));
    on('frame', 'alu').cube(
      '#4a4d51',
      new T.Matrix4().makeTranslation(o[0] - 0.012, o[1] + 0.004, o[2]),
      0.045,
      0.026,
      0.04,
      1,
      q === 2 ? 0.005 : 0,
    );
  }
  {
    const L = rest(kind).L,
      o = V(...L.p),
      u = V(...L.u),
      arc = (a0, a1, r) =>
        Array.from({ length: q === 2 ? 13 : 6 }, (_, i, n = q === 2 ? 12 : 5) => {
          const a = a0 + ((a1 - a0) * i) / n;
          return o
            .clone()
            .addScaledVector(u, cos(a) * r)
            .add(V(sin(a) * r, 0, 0));
        });
    tube('frame', 'plastic', '#1d1f22', arc(-2.05, 2.05, L.r + 0.004), 0.0125, N(14, 6, 4), 1);
    tube('shackle', 'steel', '#c4c8cb', arc(2.05, 2 * PI - 2.05, L.r + 0.004), 0.0048, N(10, 5, 3), 1);
    const s = o
      .clone()
      .addScaledVector(u, 0.012)
      .add(V(L.r + 0.012, 0, 0));
    on('frame', 'plastic').cube('#1d1f22', new T.Matrix4().makeTranslation(...s), 0.03, 0.05, 0.034, 1, q === 2 ? 0.006 : 0);
    on('shackle', 'reflex').cube(
      '#e2622a',
      new T.Matrix4().makeTranslation(s.x + 0.018, s.y + 0.004, s.z),
      0.01,
      0.022,
      0.012,
      1,
      q === 2 ? 0.003 : 0,
    );
    G.lock = [s.x + 0.02, s.y, s.z];
  }
  return P;
}

// ---------------------------------------------------------------- puts the parts together
const C0 = new T.Color();
function collect(P, how, colour) {
  // how: name -> { m: Matrix4 | null, b: bone index | -1 }
  let n = 0,
    t = 0;
  for (const b of Object.values(P)) {
    n += b.vn;
    t += b.in;
  }
  const skin = Object.values(how)[0].b >= 0,
    pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    col = new Float32Array(n * 3),
    am = new Uint8Array(n * 4),
    si = skin ? new Uint8Array(n * 4) : null,
    sw = skin ? new Uint8Array(n * 4) : null,
    idx = n < 65536 ? new Uint16Array(t) : new Uint32Array(t),
    p = V(),
    q = V(),
    nm = new T.Matrix3();
  let o = 0,
    i0 = 0;
  if (colour) C0.set(colour);
  for (const [name, b] of Object.entries(P)) {
    const { m, b: bone } = how[name];
    if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < b.vn; i++) {
      const a = i * 12,
        v = b.vb,
        k = (o + i) * 3,
        w = (o + i) * 4;
      p.set(v[a], v[a + 1], v[a + 2]);
      q.set(v[a + 3], v[a + 4], v[a + 5]);
      if (m) {
        p.applyMatrix4(m);
        q.applyMatrix3(nm).normalize();
      }
      p.toArray(pos, k);
      q.toArray(nor, k);
      const mt = MAT[MK[v[a + 11] - 1]] ?? MAT.plastic,
        tint = colour && mt[2];
      col[k] = v[a + 6] * (tint ? C0.r : 1);
      col[k + 1] = v[a + 7] * (tint ? C0.g : 1);
      col[k + 2] = v[a + 8] * (tint ? C0.b : 1);
      for (let j = 0; j < 4; j++) am[w + j] = mt[j] * 255;
      if (skin) {
        si[w] = bone;
        sw[w] = 255;
      }
    }
    for (let i = 0; i < b.in; i++) idx[i0 + i] = b.ib[i] + o;
    o += b.vn;
    i0 += b.in;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.setAttribute('aM', new T.BufferAttribute(am, 4, true));
  if (skin) {
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true));
  }
  g.setIndex(new T.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
const DRAWN = {},
  drawn = (kind, q) => (DRAWN[kind + q] ??= draw(kind, q));
const _q = new T.Quaternion(),
  _p = V(),
  _m = new T.Matrix4(),
  _X = V(1, 0, 0);
/** Bones of one bike. set({ steer, front, rear, crank, chain (metres it has moved), stand 0..1, lock 0 shut .. 1 open, brake: [right, left], seat }) turns them. */
function rig(kind) {
  const G = shape(kind),
    R0 = rest(kind),
    B = {},
    root = new T.Group();
  for (const n of BONES) {
    const b = new T.Bone(),
      p = PARENT[n],
      m = p ? R0.inv[p].clone().multiply(R0.m[n]) : R0.m[n];
    b.name = 'bike_' + n;
    m.decompose(b.position, b.quaternion, b.scale);
    b.userData.p = b.position.clone();
    b.userData.q = b.quaternion.clone();
    (p ? B[p] : root).add(b);
    B[n] = b;
  }
  const lockAxis = V(...R0.L.t).normalize(),
    up = V(0, 1, 0),
    D = V(...G.D);
  const set = (s) => {
    const turn = (n, a, ax = _X) => B[n].quaternion.copy(B[n].userData.q).multiply(_q.setFromAxisAngle(ax, a));
    if (s.steer !== undefined) turn('steer', s.steer, up);
    if (s.front !== undefined) turn('wf', s.front);
    if (s.rear !== undefined) turn('wr', s.rear);
    if (s.crank !== undefined) {
      turn('crank', s.crank);
      for (const n of ['pr', 'pl']) turn(n, -s.crank + (s.feet?.[n === 'pr' ? 0 : 1] ?? 0));
    }
    if (s.chain !== undefined) {
      const c = G.chain,
        d = ((s.chain % c.p) + c.p) % c.p;
      for (const [n, v] of [
        ['ct', c.dir],
        ['cb', c.back],
      ])
        B[n].position.copy(B[n].userData.p).addScaledVector(_p.set(...v), d);
      turn('cr', d / c.rc);
      turn('cs', d / c.rk);
    }
    if (s.stand !== undefined) B.stand.quaternion.slerpQuaternions(STAND.from, STAND.to, s.stand);
    if (s.lock !== undefined) turn('shackle', s.lock * 2.1, lockAxis);
    if (s.brake) {
      turn('levR', s.brake[0] * (kind === 'road' ? 0.28 : 0), _X);
      turn('levL', s.brake[1] * (kind === 'road' ? 0.28 : 0), _X);
      if (kind !== 'road') {
        turn('levR', -s.brake[0] * 0.2, up);
        turn('levL', s.brake[1] * 0.2, up);
      }
    }
    if (s.seat !== undefined) B.seat.position.copy(B.seat.userData.p).addScaledVector(D, s.seat);
  };
  return { root, B, set };
}
const STILL = {};
/** One still geometry with the paint left white (the instance colour fills it). q as in draw(). */
export function parked(kind, q, seed = 0) {
  const key = kind + q;
  if (STILL[key]) return STILL[key];
  const P = drawn(kind, q),
    r = rig(kind),
    R0 = rest(kind),
    how = {};
  r.set({ steer: kind === 'fold' ? 0.12 : 0.2, crank: 1.15 + seed, stand: 1, lock: 0 });
  r.root.updateMatrixWorld(true);
  for (const n of Object.keys(P)) how[n] = { m: r.B[n].matrixWorld.clone().multiply(R0.inv[n]), b: -1 };
  return (STILL[key] = collect(P, how));
}
/** One that moves: { g (a Group: put it where the bike is, turned and leaned), mesh, set(state), G, free() }. */
export function makeBike(kind, colour = '#c8472f', q = LOW ? 1 : 2) {
  const P = drawn(kind, q),
    how = Object.fromEntries(Object.keys(P).map((n) => [n, { m: null, b: BONES.indexOf(n) }])),
    r = rig(kind),
    R0 = rest(kind),
    geo = collect(P, how, colour),
    mesh = new T.SkinnedMesh(geo, bikeMaterial()),
    g = new T.Group();
  mesh.add(r.root);
  r.root.updateMatrixWorld(true);
  const sk = new T.Skeleton(
    BONES.map((n) => r.B[n]),
    BONES.map((n) => R0.inv[n].clone()),
  );
  mesh.bind(sk, new T.Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new T.Sphere(V(0, 0.55, 0), 1.25);
  g.add(mesh);
  g.userData.live = mesh.userData.live = true;
  g.rotation.order = 'YXZ';
  r.set({ steer: 0, front: 0, rear: 0, crank: 1.15, chain: 0, stand: 1, lock: 0, brake: [0, 0], seat: 0 });
  return {
    g,
    mesh,
    kind,
    colour,
    G: shape(kind),
    set: r.set,
    bones: r.B,
    free() {
      g.removeFromParent();
      geo.dispose();
      sk.dispose();
    },
  };
}
/** Drawings are only needed while geometries are made: forget them to save memory. */
export const forget = () => {
  for (const k in DRAWN) delete DRAWN[k];
};
export const triangles = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
void _m;
void F0;
function F0() {}
