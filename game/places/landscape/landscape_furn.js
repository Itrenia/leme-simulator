// Benches, bins, lamps, posts and planter seats that hold up when one stands beside them. Each is built once and copied.
import * as T from '../../engine/three.module.min.js';
import { Build, V } from '../../engine/kit.js';
const made = new Map(),
  once = (k, f) => {
    let b = made.get(k);
    if (!b) {
      b = new Build();
      f(b);
      made.set(k, b);
    }
    return b;
  };
/** Slatted bench 1.9 m, origin on the ground in the middle, one sits looking along +z. */
export const bench = (back) =>
  once('bench' + back, (b) => {
    const wood = ['#9a7450', '#a67f58', '#93694a', '#a97f55', '#9c7550'],
      iron = '#4a5154';
    for (let i = 0; i < 5; i++) {
      b.surface('timber')
        .rbox(
          wood[i],
          0,
          0.425 - Math.abs(i - 1.6) * 0.004 + (i === 4 ? -0.008 : 0),
          -0.2 + i * 0.1,
          1.9,
          0.036,
          0.086,
          0.012,
          0,
          i === 4 ? 0.12 : 0,
        )
        .surface();
      for (const x of [-0.72, 0.72]) b.cyl('#c3c8ca', x, 0.459, -0.2 + i * 0.1, 0.008, 0.004, 0.006, 10);
    }
    for (const x of [-0.72, 0.72]) {
      if (back) {
        b.tube(iron, [V(x, 0.012, 0.21), V(x, 0.2, 0.17), V(x, 0.405, 0.2)], 0.021)
          .tube(iron, [V(x, 0.012, -0.3), V(x, 0.22, -0.22), V(x, 0.42, -0.24), V(x, 0.66, -0.3), V(x, 0.92, -0.375)], 0.021)
          .rbox(iron, x, 0.392, -0.02, 0.045, 0.034, 0.46, 0.01)
          .tube(iron, [V(x, 0.6, -0.285), V(x, 0.655, -0.1), V(x, 0.645, 0.12), V(x, 0.6, 0.19), V(x, 0.42, 0.2)], 0.016)
          .rbox('#93694a', x, 0.655, -0.02, 0.052, 0.022, 0.3, 0.01);
        for (const z of [0.21, -0.3]) b.cyl(iron, x, 0, z, 0.045, 0.014, 0.042, 18);
      } else {
        b.surface('concrete').rbox('#a9a69e', x, 0, 0, 0.13, 0.36, 0.44, 0.022).surface().rbox(iron, x, 0.36, 0, 0.09, 0.05, 0.42, 0.008);
        b.rbox('#8f8c85', x, 0, 0, 0.17, 0.035, 0.48, 0.01);
      }
    }
    if (back)
      for (let i = 0; i < 4; i++) {
        const y = 0.55 + i * 0.105,
          z = -0.262 - i * 0.03;
        b.surface('timber')
          .rbox(wood[(i * 2 + 1) % 5], 0, y, z, 1.9, 0.082, 0.03, 0.011, 0, -0.26)
          .surface();
        for (const x of [-0.72, 0.72])
          b.add(new T.CylinderGeometry(0.008, 0.008, 0.006, 10).rotateX(Math.PI / 2 - 0.26), '#c3c8ca', x, y + 0.043, z + 0.021);
      }
  });
/** Litter bin 0.95 m: dark steel, timber slats, a hood with a mouth at the front (+z), liner inside, small plates. */
export const bin = () =>
  once('bin', (b) => {
    const D = '#3b4144',
      D2 = '#2a2f31';
    b.rbox(D2, 0, 0, 0, 0.4, 0.05, 0.4, 0.03).rbox(D, 0, 0.045, 0, 0.44, 0.62, 0.44, 0.055);
    const n = 4;
    for (const [rx, rz, ry] of [
      [0, 1, 0],
      [0, -1, Math.PI],
      [1, 0, Math.PI / 2],
      [-1, 0, -Math.PI / 2],
    ])
      for (let i = 0; i < n; i++) {
        const o = -0.135 + i * 0.09,
          x = rx * 0.226 + rz * o,
          z = rz * 0.226 - rx * o;
        b.surface('timber')
          .rbox(['#8f6b49', '#9c7550', '#87623f', '#96704c'][(i + Math.round(ry)) & 3], x, 0.09, z, 0.074, 0.53, 0.018, 0.007, ry)
          .surface();
      }
    b.rbox(D2, 0, 0.665, 0, 0.45, 0.02, 0.45, 0.01); // hood on four small posts
    for (const x of [-0.185, 0.185]) for (const z of [-0.185, 0.185]) b.cyl(D, x, 0.68, z, 0.016, 0.17, 0.016, 14);
    b.rbox(D, 0, 0.7, -0.19, 0.38, 0.15, 0.02, 0.008)
      .rbox(D, -0.19, 0.7, 0, 0.02, 0.15, 0.36, 0.008)
      .rbox(D, 0.19, 0.7, 0, 0.02, 0.15, 0.36, 0.008);
    b.surface('metal')
      .lathe(
        D,
        [
          [0, 0.075],
          [0.12, 0.068],
          [0.21, 0.045],
          [0.262, 0.012],
          [0.268, 0],
          [0.255, -0.006],
          [0, -0.004],
        ],
        0,
        0.853,
        0,
        {},
      )
      .surface();
    b.cyl('#141617', 0, 0.672, 0, 0.165, 0.012, 0.165, 28);
    b.pillow('#22282b', 0, 0.66, 0, 0.32, 0.05, 0.32, { wrinkle: 1 });
    b.lathe(
      '#8b9295',
      [
        [0.028, 0],
        [0.034, 0.012],
        [0.03, 0.014],
        [0.024, 0.004],
      ],
      0,
      0.925,
      0,
    );
    b.rbox('#3f7f57', 0, 0.44, 0.238, 0.17, 0.11, 0.006, 0.003)
      .rbox('#f1efe8', 0, 0.487, 0.2415, 0.1, 0.01, 0.002, 0.001)
      .rbox('#f1efe8', 0, 0.465, 0.2415, 0.13, 0.008, 0.002, 0.001);
  });
/** Path lamp of height h: foot plate with bolts, slightly tapering post, bent arm, flat LED head. Arm towards +x. */
export const lampPost = (h) =>
  once('lamp' + h, (b) => {
    const G = '#4d5457',
      a = h > 5 ? 1.5 : 0.8;
    b.rbox('#6a7072', 0, 0, 0, 0.3, 0.02, 0.3, 0.008);
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl('#aeb4b6', x * 0.11, 0.02, z * 0.11, 0.013, 0.02, 0.01, 6);
    b.cyl(G, 0, 0.02, 0, 0.085, 0.5, 0.075, 24).cyl('#6a7072', 0, 0.5, 0, 0.082, 0.03, 0.07, 24);
    b.tube(
      G,
      [V(0, 0.5, 0), V(0, h - 0.4, 0), V(0.04, h - 0.05, 0), V(0.2, h + 0.11, 0), V(a * 0.55, h + 0.13, 0)],
      (t) => 0.062 - t * 0.026,
    );
    b.rbox(G, a * 0.74, h + 0.095, 0, a * 0.62, 0.055, 0.21, 0.022);
    for (let i = 0; i < 5; i++) b.rbox('#5b6265', a * 0.6 + i * 0.05, h + 0.15, 0, 0.012, 0.022, 0.16, 0.004);
    b.rbox('#33383a', 0.081, 0.2, 0, 0.012, 0.22, 0.075, 0.004);
  });
/** Round concrete seat. */
export const stool = () =>
  once('stool', (b) => {
    b.surface('concrete')
      .lathe(
        '#bdb9ae',
        [
          [0, 0],
          [0.33, 0],
          [0.35, 0.02],
          [0.385, 0.2],
          [0.42, 0.37],
          [0.422, 0.42],
          [0.405, 0.446],
          [0.36, 0.452],
          [0, 0.455],
        ],
        0,
        0,
        0,
      )
      .surface()
      .lathe(
        '#8f8b82',
        [
          [0.387, 0.2],
          [0.396, 0.21],
          [0.394, 0.225],
        ],
        0,
        0,
        0,
      );
  });
/** Stainless bollard with a dark band. */
export const bollard = () =>
  once('bollard', (b) => {
    b.surface('brushed')
      .lathe(
        '#b9bcbb',
        [
          [0.1, 0],
          [0.1, 0.012],
          [0.078, 0.02],
          [0.076, 0.83],
          [0.068, 0.862],
          [0.045, 0.876],
          [0, 0.88],
        ],
        0,
        0,
        0,
      )
      .surface()
      .lathe(
        '#3b4144',
        [
          [0.0775, 0.69],
          [0.0795, 0.695],
          [0.0795, 0.745],
          [0.0775, 0.75],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#e8b93a',
        [
          [0.0775, 0.76],
          [0.079, 0.764],
          [0.079, 0.784],
          [0.0775, 0.788],
        ],
        0,
        0,
        0,
      );
  });
/** Far away everything is a few plain boxes in the big mesh. Close by the real piece is put over it: a handful of copies that follow the player. list: [[kind, x, z, r], ...], kind = [name, () => Build, how many, how far] */
export function near(ctx, list, mat) {
  if (ctx.low) return;
  const by = new Map();
  for (const q of list) (by.get(q[0]) ?? by.set(q[0], []).get(q[0])).push(q);
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    up = V(0, 1, 0),
    one = V(1, 1, 1),
    P0 = V(0, 0, 0);
  const pools = [...by].map(([[, f, n, far], L]) => {
    const m = new T.InstancedMesh(f().geo(), mat, Math.min(n, L.length));
    m.count = 0;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.userData.live = true;
    ctx.scene.add(m);
    return { m, L, far };
  });
  let x = 1e9,
    z = 1e9;
  ctx.update((_dt, _t, P) => {
    if (Math.hypot(P.x - x, P.z - z) < 1.5) return;
    x = P.x;
    z = P.z;
    for (const { m, L, far } of pools) {
      const S = L.map((q) => [Math.hypot(q[1] - x, q[2] - z), q])
        .filter((q) => q[0] < far)
        .sort((a, b) => a[0] - b[0])
        .slice(0, m.instanceMatrix.count);
      S.forEach(([, q], i) => m.setMatrixAt(i, M.compose(P0.set(q[1], q[4] ?? 0, q[2]), Q.setFromAxisAngle(up, q[3] ?? 0), one)));
      m.count = S.length;
      m.visible = S.length > 0;
      m.instanceMatrix.needsUpdate = true;
    }
  });
}
export const KIND = {
  lampLow: ['lampLow', () => lampPost(4.2), 5, 30],
  lampMid: ['lampMid', () => lampPost(6), 4, 34],
  lampHigh: ['lampHigh', () => lampPost(8), 4, 34],
  bench: ['bench', () => bench(false), 6, 26],
  back: ['back', () => bench(true), 3, 26],
  bin: ['bin', bin, 3, 24],
  stool: ['stool', stool, 6, 22],
  bollard: ['bollard', bollard, 9, 24],
};
