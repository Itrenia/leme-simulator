// The four old timber houses, in their own coordinates (x along the ridge, front to +z). Built into a Build, then set down on the campus.
import { Build, V } from '../../engine/kit.js';
export function createHouses(T) {
  const WOOD = '#4c2b1e',
    DARK = '#33241d',
    WALL = '#e9e6dd',
    TILE = '#737877',
    RIB = '#8c9190',
    STONE = '#b3afa4';
  /** A sheet through f(i, j), front side up (or down with flip). */
  const sheet = (L, f, ni, nj, col, flip = false) => {
    const p = [],
      n = [];
    for (let i = 0; i < ni; i++)
      for (let j = 0; j < nj; j++) {
        const a = f(i, j),
          b = f(i + 1, j),
          c = f(i + 1, j + 1),
          d = f(i, j + 1);
        for (let [q, r, s] of [
          [a, b, c],
          [a, c, d],
        ]) {
          let m = r.clone().sub(q).cross(s.clone().sub(q));
          if (m.lengthSq() < 1e-10) continue;
          m.normalize();
          if (m.y > 0 === flip) {
            [r, s] = [s, r];
            m.negate();
          }
          for (const v of [q, r, s]) {
            p.push(v.x, v.y, v.z);
            n.push(m.x, m.y, m.z);
          }
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    L.add(g, col);
  };
  /** A half-round row of tiles along points. */
  const row = (L, pts, r, col, side) => {
    const p = [],
      n = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        up = b.clone().sub(a).normalize().cross(side).normalize();
      if (up.y < 0) up.negate();
      const s = side.clone().multiplyScalar(r),
        h = up.clone().multiplyScalar(r * 1.15);
      for (const k of [-1, 1]) {
        const q = [a.clone().addScaledVector(s, k), b.clone().addScaledVector(s, k), b.clone().add(h), a.clone().add(h)],
          m = side.clone().multiplyScalar(k).add(up).normalize(),
          t = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).dot(m) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const j of t) {
          p.push(q[j].x, q[j].y, q[j].z);
          n.push(m.x, m.y, m.z);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    L.add(g, col);
  };
  const leafDoor = (L, K, glass, x, y, z, w, h, r, lattice, rows = 4) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      at = (o) => [x + c * o, z - s * o],
      bx = (o, yy, ww, hh, dd, col, to = L) => {
        const [X, Z] = at(o);
        to.box(col, X, yy, Z, ww, hh, dd, r);
      };
    for (const o of [-w / 2 + 0.05, w / 2 - 0.05]) bx(o, y, 0.09, h, 0.07, DARK);
    for (const q of [0, 0.62, h * 0.36, h - 0.09]) bx(0, y + q, w, 0.09, 0.065, DARK);
    bx(0, y + 0.06, w - 0.1, 0.58, 0.03, WOOD);
    const y0 = y + h * 0.36 + 0.09,
      hh = h - (y0 - y) - 0.09;
    bx(0, y + 0.7, w - 0.1, h * 0.36 - 0.7, 0.025, lattice ? WOOD : DARK);
    for (let i = 1; i < 4; i++) bx(-w / 2 + (w * i) / 4, y0, 0.025, hh, 0.03, DARK, K);
    for (let i = 1; i < rows; i++) bx(0, y0 + (hh * i) / rows, w - 0.1, 0.025, 0.03, DARK, K);
    const [X, Z] = at(0);
    glass.box(lattice ? '#d9cfae' : '#9fb7b8', X, y0, Z, w - 0.12, hh, 0.012, r);
  };

  /** White gable walls, grey tiled saddle roof, timber and glass front. */
  function hall({ w, d, eave = 4.1, rise = 3, lattice = false, bays = 5 }) {
    const L = new Build(),
      K = new Build(),
      G = new Build(),
      D = d / 2 + 0.85,
      prof = (t) => eave + rise * (1 - t) ** 1.22 - 0.02 * Math.sin(t * 3.14),
      P = (t, s) => V(0, prof(t), s * t * D),
      X0 = w / 2 + 0.3,
      hw = w / 2;
    for (const s of [-1, 1]) {
      sheet(L, (i, j) => V(-X0 + i * 2 * X0, prof(j / 7) + 0.1, s * (j / 7) * D), 1, 7, TILE);
      sheet(L, (i, j) => V(-X0 + i * 2 * X0, prof(j / 7) - 0.03, s * (j / 7) * D), 1, 7, '#6b4a35', true);
      const n = Math.round((2 * X0) / 0.34);
      for (let i = 0; i <= n; i++) {
        const x = -X0 + (i / n) * 2 * X0;
        row(
          K,
          [0.02, 0.2, 0.4, 0.6, 0.8, 1].map((t) => V(x, prof(t) + 0.1, s * t * D)),
          0.085,
          i % 3 ? RIB : '#969b99',
          V(1, 0, 0),
        );
        K.add(new T.CircleGeometry(0.085, 7), '#a2a6a3', x, prof(1) + 0.12, s * (D + 0.012), s > 0 ? 0 : Math.PI);
      }
      L.box('#5b3a29', 0, prof(1) - 0.1, s * (D - 0.03), 2 * X0, 0.16, 0.05);
      for (let x = -hw + 0.4; x < hw; x += 0.62)
        for (const [a, b] of [
          [0.03, 0.5],
          [0.5, 0.98],
        ])
          K.bar('#7a5640', V(x, prof(a) - 0.09, s * a * D), V(x, prof(b) - 0.09, s * b * D), 0.045, 4);
    }
    // ridge: pierced band, cap, curled ends
    L.box('#8b8f8c', 0, prof(0) + 0.08, 0, 2 * X0, 0.14, 0.34);
    L.box('#6a6f6d', 0, prof(0) + 0.2, 0, 2 * X0, 0.3, 0.12);
    for (let x = -X0 + 0.2; x < X0 - 0.1; x += 0.36) K.box('#b9bbb4', x, prof(0) + 0.26, 0, 0.2, 0.16, 0.14, 0, 0, 0.785);
    L.box('#9a9e9b', 0, prof(0) + 0.5, 0, 2 * X0 + 0.3, 0.09, 0.26);
    for (const s of [-1, 1]) {
      let a = V(s * X0, prof(0) + 0.5, 0);
      for (let i = 1; i < 6; i++) {
        const b = V(s * (X0 + 0.12 + i * 0.11), prof(0) + 0.5 + i * i * 0.028, 0);
        L.bar('#8b8f8c', a, b, 0.07, 6, 0.05);
        a = b;
      }
    }
    // gable walls
    for (const s of [-1, 1]) {
      const sh = new T.Shape();
      sh.moveTo(-d / 2, 0);
      sh.lineTo(d / 2, 0);
      for (let i = 8; i >= -8; i--) {
        const t = (Math.abs(i) / 8) * (d / 2 / D);
        sh.lineTo(((i / 8) * d) / 2, prof(t) + 0.02);
      }
      const g = new T.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: false });
      L.add(g, WALL, s * hw - 0.17, 0, 0, Math.PI / 2);
      L.box('#8f8c84', s * hw, 0, 0, 0.42, 0.5, d + 0.06);
      for (const k of [-1, 1]) {
        L.box(WALL, s * hw, 0, k * (d / 2 + 0.2), 0.4, prof(1) + 0.1, 0.44);
        L.box('#a9a59b', s * hw, prof(1) - 0.75, k * (d / 2 + 0.36), 0.44, 0.35, 0.5);
      }
      if (d > 6)
        for (const z of [-d * 0.22, d * 0.22]) {
          L.box(DARK, s * (hw + 0.17), 1.05, z, 0.08, 1.7, 2.2);
          for (let i = 0; i < 9; i++) K.box('#6b4a35', s * (hw + 0.225), 1.12, z - 0.98 + i * 0.245, 0.03, 1.56, 0.05);
          for (let i = 0; i < 4; i++) K.box('#6b4a35', s * (hw + 0.23), 1.25 + i * 0.4, z, 0.03, 0.05, 2.1);
        }
    }
    // fronts: posts, header, transom, doors; the middle bay of the front stands open
    const bw = (w - 0.5) / bays,
      zf = d / 2 - 0.3,
      H = 3;
    for (const s of [-1, 1]) {
      for (let i = 0; i <= bays; i++) {
        const x = -w / 2 + 0.25 + i * bw;
        L.cyl(WOOD, x, 0, s * zf, 0.13, eave, 0.12, 10);
        L.cyl(STONE, x, 0, s * zf, 0.2, 0.14, 0.17, 10);
      }
      L.box(WOOD, 0, H, s * zf, w - 0.4, 0.2, 0.16);
      L.box(WOOD, 0, eave - 0.28, s * zf, w - 0.4, 0.26, 0.2);
      G.box('#a9c2c3', 0, H + 0.2, s * zf, w - 0.5, eave - 0.48 - H, 0.015);
      for (let x = -w / 2 + 0.25 + bw / 2; x < w / 2; x += bw) L.box(DARK, x, H + 0.2, s * zf, 0.05, eave - H - 0.45, 0.06);
      L.box(STONE, 0, 0, s * (zf + 0.1), w - 0.4, 0.05, 0.5);
      for (let i = 0; i < bays; i++) {
        const x = -w / 2 + 0.25 + (i + 0.5) * bw,
          lw = (bw - 0.28) / 2;
        if (s > 0 && i === bays >> 1) {
          for (const k of [-1, 1])
            leafDoor(L, K, G, x + k * (bw / 2 - 0.2), 0.04, zf - lw / 2 - 0.1, lw, H - 0.06, Math.PI / 2 + k * 0.12, lattice);
          continue;
        }
        for (const k of [-1, 1]) leafDoor(L, K, G, x + k * (lw / 2 + 0.01), 0.04, s * zf, lw, H - 0.06, 0, lattice);
      }
    }
    // the frame inside: columns on stone drums, curved beams, king posts, purlins
    const cz = d * 0.2,
      cols = [];
    for (let i = 1; i < bays; i += bays > 3 ? (i === 2 ? 1 : 1) : 1) {
      if (bays > 3 && (i === 2 || i === 3) && false) continue;
      const x = -w / 2 + 0.25 + i * bw;
      for (const k of [-1, 1]) {
        L.cyl(STONE, x, 0, k * cz, 0.27, 0.2, 0.2, 12);
        L.cyl('#5a3020', x, 0.2, k * cz, 0.16, prof(cz / D) - 0.35, 0.145, 12);
        cols.push([x, k * cz]);
        L.box('#5a3020', x, 3.3, (k * (cz + zf)) / 2, 0.14, 0.26, zf - cz);
      }
      let a = V(x, 3.75, -cz);
      for (let j = 1; j <= 6; j++) {
        const t = j / 6,
          b = V(x, 3.75 + Math.sin(t * Math.PI) * 0.22, -cz + t * 2 * cz);
        L.bar('#6b3a26', a, b, 0.17, 8);
        a = b;
      }
      L.box('#6b3a26', x, 4, 0, 0.2, 0.3, 0.3);
      L.cyl('#5a3020', x, 4.1, 0, 0.09, prof(0) - 4.25, 0.09, 8);
      for (const k of [-1, 1]) {
        L.box('#6b3a26', x, 3.45, k * (cz - 0.35), 0.1, 0.22, 0.5);
        L.box('#7a4a32', x, 3.3, k * (cz - 0.2), 0.1, 0.18, 0.26);
      }
    }
    for (const t of [0, cz / D, zf / D])
      for (const k of t ? [-1, 1] : [1]) L.bar('#5a3020', V(-w / 2, prof(t) - 0.2, k * t * D), V(w / 2, prof(t) - 0.2, k * t * D), 0.11, 8);
    L.box('#8d857a', 0, 0, 0, w - 0.3, 0.02, d - 0.5);
    return { L, K, G, cols, bw, zf, w, d, eave };
  }

  /** The stage pavilion: stone plinth, pale columns, roof with swept-up corners, white back wall with dark doors. */
  function pavilion({ w = 9, d = 6.5 }) {
    const L = new Build(),
      K = new Build(),
      G = new Build(),
      h0 = 0.5,
      eave = 3.95,
      rise = 2.5,
      X = w / 2 + 1.0,
      Z = d / 2 + 1.0,
      gx = w / 2 - 1.55,
      blue = '#56626d',
      rib = '#6e7b86',
      prof = (t) => eave + rise * (1 - t) ** 1.45;
    // plan position (u along x, v along z in -1..1 of the eave) -> roof point; corners sweep up and out
    const pt = (x, z) => {
      const u = Math.abs(x) / X,
        v = Math.abs(z) / Z,
        k = ((Math.max(0, u - 0.55) / 0.45) * Math.max(0, v - 0.4)) / 0.6,
        q = k * k,
        tz = v,
        tx = Math.abs(x) <= gx ? 0 : (Math.abs(x) - gx) / (X - gx);
      return V(x * (1 + q * 0.07), prof(Math.max(tz, tx > 0 ? 0.42 + 0.58 * tx : 0)) + q * 1.05, z * (1 + q * 0.09));
    };
    const side = (x, z) => pt(x, z);
    for (const [y, col, fl] of [
      [0.07, blue, false],
      [-0.06, '#5a4031', true],
    ]) {
      sheet(L, (i, j) => pt(-gx + (i / 6) * 2 * gx, -Z + (j / 14) * 2 * Z).add(V(0, y, 0)), 6, 14, col, fl);
      for (const s of [-1, 1])
        sheet(L, (i, j) => side(s * (gx + 0.001 + (i / 8) * (X - gx - 0.001)), -Z + (j / 16) * 2 * Z).add(V(0, y, 0)), 8, 16, col, fl);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 26; i++) {
        const x = -X + (i / 26) * 2 * X,
          tx = Math.abs(x) <= gx ? 0 : 0.42 + (0.58 * (Math.abs(x) - gx)) / (X - gx);
        if (tx > 0.97) continue;
        row(
          K,
          [0, 0.25, 0.5, 0.75, 1].map((k) => pt(x, s * Z * (Math.max(0.02, tx) + (1 - Math.max(0.02, tx)) * k)).add(V(0, 0.07, 0))),
          0.075,
          rib,
          V(1, 0, 0),
        );
        K.add(
          new T.CircleGeometry(0.075, 7),
          '#8d989f',
          ...pt(x, s * Z)
            .add(V(0, 0.09, s * 0.02))
            .toArray(),
          s > 0 ? 0 : Math.PI,
        );
      }
      for (let i = 0; i <= 18; i++) {
        const z = -Z + (i / 18) * 2 * Z,
          v = Math.abs(z) / Z,
          t0 = Math.max(0.02, (v - 0.42) / 0.58);
        if (t0 > 0.97) continue;
        row(
          K,
          [0, 0.33, 0.66, 1].map((k) => pt(s * (gx + (X - gx) * (t0 + (1 - t0) * k)), z).add(V(0, 0.07, 0))),
          0.075,
          rib,
          V(0, 0, 1),
        );
        K.add(
          new T.CircleGeometry(0.075, 7),
          '#8d989f',
          ...pt(s * X, z)
            .add(V(s * 0.02, 0.09, 0))
            .toArray(),
          (s * Math.PI) / 2,
        );
      }
      // small gable, hip ridges with curled ends and little figures
      const yg = prof(0.42),
        g = new T.BufferGeometry(),
        zz = 0.42 * Z;
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          s > 0 ? [gx, yg - 0.1, zz, gx, yg - 0.1, -zz, gx, prof(0), 0] : [-gx, yg - 0.1, -zz, -gx, yg - 0.1, zz, -gx, prof(0), 0],
          3,
        ),
      );
      g.setAttribute('normal', new T.Float32BufferAttribute([s, 0, 0, s, 0, 0, s, 0, 0], 3));
      L.add(g, '#d9d6cc');
      L.add(new T.TorusGeometry(0.2, 0.05, 6, 14), '#7e8a93', s * (gx + 0.03), yg + 0.5, 0, Math.PI / 2);
      for (const k of [-1, 1]) {
        L.bar('#4c5862', V(s * (gx + 0.04), prof(0) + 0.12, 0), pt(s * gx, k * zz).add(V(s * 0.04, 0.14, 0)), 0.1, 6);
        let a = pt(s * gx, k * zz).add(V(0, 0.16, 0));
        for (let i = 1; i <= 7; i++) {
          const t = i / 7,
            b = pt(s * (gx + (X - gx) * t), k * (zz + (Z - zz) * t)).add(V(0, 0.17, 0));
          L.bar('#4c5862', a, b, 0.105, 6);
          if (i > 2 && i < 7) L.add(new T.ConeGeometry(0.06, 0.26, 5), '#7e8a93', b.x, b.y + 0.2, b.z);
          a = b;
        }
        for (let i = 1; i < 5; i++) {
          const b = a.clone().add(V(s * (0.12 - i * 0.02), 0.05 + i * 0.03, k * (0.12 - i * 0.02)));
          L.bar('#4c5862', a, b, 0.085 - i * 0.008, 6);
          a = b;
        }
      }
    }
    L.box('#4c5862', 0, prof(0) + 0.05, 0, 2 * gx + 0.2, 0.36, 0.2);
    L.box('#77838c', 0, prof(0) + 0.4, 0, 2 * gx + 0.4, 0.08, 0.28);
    for (const s of [-1, 1]) {
      let a = V(s * gx, prof(0) + 0.45, 0);
      for (let i = 1; i < 7; i++) {
        const t = i * 0.42,
          b = V(s * (gx + 0.32 * Math.sin(t)), prof(0) + 0.45 + 0.32 * (1 - Math.cos(t)), 0);
        L.bar('#5f6c76', a, b, 0.1 - i * 0.01, 7);
        a = b;
      }
    }
    L.add(new T.SphereGeometry(0.2, 12, 9), '#77838c', 0, prof(0) + 0.68, 0);
    L.add(new T.ConeGeometry(0.09, 0.4, 8), '#77838c', 0, prof(0) + 1.0, 0);
    // plinth and steps
    L.box('#a7a195', 0, 0, 0, w, h0 - 0.12, d);
    L.box('#c2bdb0', 0, h0 - 0.12, 0, w + 0.16, 0.12, d + 0.16);
    for (let i = -4; i < 5; i++) L.box('#8d887d', i * 1, 0.04, d / 2 + 0.004, 0.03, 0.32, 0.02);
    for (const [k, y] of [
      [0, 0.32],
      [1, 0.16],
    ])
      L.box('#b5b0a3', 0, 0, d / 2 + 0.25 + k * 0.32, 2.6, y, 0.36);
    // columns, frieze, brackets
    const cols = [];
    for (const [x, z] of [
      [-w / 2 + 0.6, d / 2 - 0.55],
      [-1.7, d / 2 - 0.55],
      [1.7, d / 2 - 0.55],
      [w / 2 - 0.6, d / 2 - 0.55],
      [-w / 2 + 0.6, 0.1],
      [w / 2 - 0.6, 0.1],
    ]) {
      L.box('#b9b3a4', x, h0, z, 0.5, 0.26, 0.5);
      L.box('#c6b79c', x, h0 + 0.26, z, 0.3, eave - h0 - 0.4, 0.3);
      L.box('#ab9c81', x, h0 + 1.2, z, 0.2, 1.7, 0.312);
      cols.push([x, z]);
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) K.box('#5a3a2a', x + s * (0.2 + i * 0.14), eave - 0.5 + i * 0.1, z, 0.16, 0.14, 0.14);
    }
    for (const z of [d / 2 - 0.55, -d / 2 + 0.5]) {
      L.box('#54362a', 0, eave - 0.22, z, w - 0.7, 0.3, 0.18);
      L.box('#6b4735', 0, eave + 0.1, z, w - 0.7, 0.1, 0.32);
      for (let x = -w / 2 + 0.9; x < w / 2 - 0.5; x += 0.55) {
        K.box('#6b4735', x, eave + 0.2, z, 0.16, 0.12, 0.5);
        K.box('#5a3a2a', x, eave + 0.32, z, 0.4, 0.1, 0.16);
      }
    }
    for (const s of [-1, 1]) L.box('#54362a', s * (w / 2 - 0.6), eave - 0.22, 0, 0.18, 0.3, d - 1.2);
    const zb = -d / 2 + 0.55;
    L.box('#dcd9d0', 0, h0, zb, w - 0.4, eave - h0 + 0.25, 0.26);
    for (const s of [-1, 1]) L.box('#dcd9d0', s * (w / 2 - 0.35), h0, zb + 1.1, 0.24, eave - h0 + 0.1, 2.2);
    L.box('#2f2a29', 0, h0, zb + 0.15, 3.5, 2.75, 0.08);
    for (let i = 0; i < 4; i++) leafDoor(L, K, G, -1.28 + i * 0.855, h0 + 0.03, zb + 0.22, 0.82, 2.65, 0, true, 6);
    L.box('#3a2a22', 0, h0 + 2.85, zb + 0.18, 2.2, 0.55, 0.08);
    L.box('#a98a4f', 0, h0 + 2.93, zb + 0.225, 1.9, 0.38, 0.01);
    return { L, K, G, cols, h0, w, d, zb, eave };
  }
  /** Sets a finished house down in the world: into big Builds. */
  const put = (from, to, x, z, r) => to.copy(from, x, 0, z, r);
  return { hall, pavilion, put, row, sheet };
}
