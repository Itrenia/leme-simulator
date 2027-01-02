// Bodies of the buses and the small things on cars that one sees from two metres away.
import { Build, V } from '../../engine/kit.js';
const M = '#8f969a',
  K = '#15181a';
/** Bus, front +z, kerb side +x. Rounded shell, wheel arches, glazing in its own frames, lamps, route sign, mirrors, seats inside. The doors are separate (city_street.js). */
export function busModel(T, deck, { GL, shade, wheels }) {
  const b = new Build(),
    h = deck ? 4.35 : 3.05,
    L = 11.9,
    F = L / 2,
    low = (n, m) => n || m;
  shade(b, 2.4, 11.8);
  void low;
  const prof = [
    [-1.17, 0.3],
    [1.17, 0.3],
    [1.25, 0.42],
    [1.255, h - 0.42],
    [1.2, h - 0.2],
    [1.08, h - 0.06],
    [0.9, h],
    [-0.9, h],
    [-1.08, h - 0.06],
    [-1.2, h - 0.2],
    [-1.255, h - 0.42],
    [-1.25, 0.42],
  ];
  b.add(
    new T.ExtrudeGeometry(new T.Shape(prof.map(([x, y]) => new T.Vector2(x, y))), {
      depth: L - 0.36,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: 0.16,
      bevelOffset: -0.16,
      bevelSegments: 5,
    }).translate(0, 0, -L / 2 + 0.18),
    '#fff',
  );
  for (const x of [-1, 1]) {
    const X = x * 1.26,
      bays = [-4.95, -3.4, -1.85, -0.3, 1.25, 2.8, 4.35]; // windows: rubber, glass set back a little, a sliding vent
    const row = (y, H) => {
      for (let i = 0; i < 6; i++) {
        const z0 = bays[i],
          z1 = bays[i + 1],
          m = (z0 + z1) / 2,
          w = z1 - z0 - 0.08;
        if (x > 0 && y < 2 && (i === 3 || i === 5)) continue;
        b.rbox(K, X, y, m, 0.03, H, w, 0.012)
          .rbox(GL, X + x * 0.008, y + 0.045, m, 0.024, H - 0.09, w - 0.09, 0.01)
          .box('#6d7a80', X + x * 0.021, y + H * 0.72, m, 0.004, 0.018, w - 0.1);
      }
    };
    row(1.12, 1.2);
    if (deck) row(2.86, 0.98);
    b.rbox('#e8ebe6', X, 0.34, 0, 0.03, 0.2, L - 0.5, 0.01).box('#23272a', X + x * 0.005, 0.9, 0, 0.012, 0.012, L - 0.6);
    for (let z = -5.2; z < 5.4; z += 1.32) b.box('#23272a', X + x * 0.004, 0.42, z, 0.012, 0.48, 0.012); // skirt panels
    for (const z of [-3.3, 3.5]) {
      const c = (r, t, col, o) => b.add(new T.CylinderGeometry(r, r, t, 40).rotateZ(1.5708), col, x * o, 0.48, z);
      b.add(new T.CircleGeometry(0.62, 40).rotateY(x * 1.5708), '#0d0f10', X + x * 0.02, 0.55, z);
      b.add(new T.TorusGeometry(0.62, 0.028, 8, 40).rotateY(1.5708), '#23272a', X + x * 0.012, 0.55, z);
      c(0.48, 0.3, '#1b1d1f', 1.13);
      c(0.29, 0.31, '#aeb3b4', 1.135);
      c(0.14, 0.34, '#7d8386', 1.135);
      for (let k = 0; k < 8; k++)
        b.add(
          new T.CylinderGeometry(0.018, 0.018, 0.03, 8).rotateZ(1.5708),
          '#e3e6e6',
          x * 1.296,
          0.48 + Math.sin(k * 0.785) * 0.21,
          z + Math.cos(k * 0.785) * 0.21,
        );
    }
    b.tube('#1d2124', [V(x * 1.05, h - 0.42, F - 0.12), V(x * 1.34, h - 0.45, F + 0.26), V(x * 1.42, h - 0.62, F + 0.28)], 0.022)
      .rbox('#1d2124', x * 1.43, h - 1.15, F + 0.27, 0.2, 0.5, 0.09, 0.035)
      .rbox('#9fb4bd', x * 1.43, h - 1.11, F + 0.222, 0.16, 0.42, 0.006, 0.003);
    b.rbox('#f8f5e6', x * 0.86, 0.62, F - 0.02, 0.4, 0.17, 0.08, 0.035)
      .rbox('#f0a63a', x * 1.12, 0.64, F - 0.06, 0.1, 0.13, 0.08, 0.025)
      .rbox('#9c1f18', x * 1.02, 0.72, -F + 0.02, 0.2, 0.42, 0.06, 0.025)
      .rbox('#f0a63a', x * 1.02, 1.16, -F + 0.02, 0.2, 0.12, 0.06, 0.02)
      .rbox('#9c1f18', x * 0.98, h - 0.36, -F + 0.02, 0.18, 0.07, 0.05, 0.02);
  }
  b.rbox(K, 0, 0.98, F - 0.04, 2.24, deck ? 1.38 : 1.42, 0.1, 0.06)
    .rbox(GL, 0, 1.02, F - 0.012, 2.14, deck ? 1.3 : 1.33, 0.08, 0.05)
    .box(K, 0, 1.02, F + 0.03, 0.022, 1.3, 0.012);
  for (const s of [-1, 1]) b.bar(K, V(s * 0.08, 1.03, F + 0.05), V(s * 0.78, 1.52, F + 0.045), 0.009, 6);
  b.rbox(K, 0, 2.42, F - 0.03, 2.1, 0.36, 0.1, 0.03).rbox('#ffb43c', 0.1, 2.5, F + 0.02, 1.5, 0.19, 0.012, 0.004);
  if (deck) b.rbox(K, 0, 2.9, F - 0.04, 2.2, 1.02, 0.1, 0.06).rbox(GL, 0, 2.95, F - 0.012, 2.1, 0.92, 0.08, 0.05);
  b.rbox('#20262a', 0, 0.36, F - 0.03, 1.7, 0.12, 0.09, 0.03).rbox('#f4f1e2', 0, 0.58, F + 0.0, 0.5, 0.11, 0.03, 0.006);
  b.rbox(K, 0, 1.42, -F + 0.02, 2.0, 0.92, 0.08, 0.05)
    .rbox(GL, 0, 1.46, -F - 0.004, 1.9, 0.84, 0.06, 0.04)
    .rbox('#23272a', 0, 0.5, -F + 0.01, 1.5, 0.62, 0.06, 0.02);
  for (let i = 0; i < 7; i++) b.box('#3a3f42', 0, 0.56 + i * 0.075, -F - 0.024, 1.36, 0.02, 0.014);
  b.rbox('#e9ebe8', 0, h - 0.02, -1.2, 1.7, 0.2, 3.2, 0.07).rbox('#e9ebe8', 0, h - 0.02, 2.6, 1.5, 0.15, 1.7, 0.06);
  for (let i = 0; i < 6; i++) b.box('#aab0b2', 0, h + 0.17, -2.4 + i * 0.42, 1.4, 0.02, 0.03);
  void wheels;
  void M;
  return b;
}
/** Where the two doors are: middle along the bus, width. */
export const DOORS = [
  [5.05, 1.12],
  [0.48, 1.28],
];
/** Grille bars, plate, door seams, sills, wipers, seats behind the glass, exhaust. */
export function bodyDetail(T, b, { W, H, belt, hood, ax, r, hw, F, inn, GL }) {
  for (let i = 0; i < 4; i++) b.box('#5b6266', 0, belt - 0.39 + i * 0.024, F - 0.013, W * 0.4, 0.007, 0.012);
  for (const x of [-1, 1]) {
    for (const z of [0.98, 0.02, -0.92]) if (z > ax[0] + r) b.box('#17191b', x * (hw + 0.003), 0.36, z, 0.008, belt - 0.4, 0.01);
    b.box('#17191b', x * (hw + 0.002), 0.345, 0.03, 0.01, 0.01, 1.92);
    b.rbox('#14171a', x * (hw + 0.07), belt + 0.025, hood - 0.235, 0.17, 0.115, 0.012, 0.02);
    b.bar(
      '#c9cdd0',
      V(x * (inn(belt + 0.01) + 0.004), belt + 0.005, 1.0),
      V(x * (inn(belt + 0.01) + 0.004), belt + 0.005, -1.62),
      0.008,
      6,
    );
    for (const z of ax) b.add(new T.TorusGeometry(r + 0.045, 0.02, 8, 36, Math.PI).rotateY(1.5708), '#fff', x * (hw + 0.006), r + 0.03, z);
    b.rbox('#fff6d8', x * (hw - 0.3), belt - 0.29, F - 0.042, 0.13, 0.075, 0.03, 0.02).rbox(
      '#f0a63a',
      x * (hw - 0.09),
      belt - 0.27,
      F - 0.2,
      0.06,
      0.06,
      0.12,
      0.02,
    );
    b.bar('#101214', V(x * 0.1 - 0.12, belt + 0.02, 1.13), V(x * 0.1 + 0.3, belt + 0.06, 1.05), 0.007, 6);
  }
  b.rbox('#f4f1e2', 0, 0.47, F + 0.003, 0.44, 0.095, 0.01, 0.004).rbox('#f4f1e2', 0, 0.56, -F + 0.0, 0.44, 0.095, 0.01, 0.004);
  b.add(new T.CylinderGeometry(0.032, 0.032, 0.14, 18).rotateX(1.5708), '#7d8386', W * 0.28, 0.26, -F + 0.02);
  b.tube('#101214', [V(0.35, H - 0.02, -0.72), V(0.35, H + 0.06, -0.9)], 0.008);
  void GL;
}
