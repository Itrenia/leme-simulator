// Inside the sports centre: lobby, red gym, and the big hall with a basketball court, two badminton courts and a climbing wall. x = along the pool, z = away from it.
import { Build, painted, canvas, V, clamp, R } from '../../engine/kit.js';
import { basketball } from './sports_ball.js';
import { badminton } from './sports_rally.js';
import { climbing, rowing } from './sports_climb.js';
export const HALL = {
  x0: -21.5,
  x1: 25.5,
  z0: 38,
  z1: 76,
  h: 7.9,
  bb: [2, 49.5],
  bad: [
    [-14, 67],
    [-5.5, 67],
  ],
  wall: { x: 25.3, z0: 60, z1: 74 },
};
export function hall(ctx, { T, PLAN, pw, pr, base, Fe, em }) {
  const { low } = ctx,
    g = new T.Group(),
    b = new Build(),
    d = new Build(),
    glow = new Build(),
    gl = new Build(),
    o = pw(0, 0),
    H = HALL,
    L = (x, z) => pw(x, -z),
    at = (x, y, z) => {
      const p = L(x, z);
      return [p[0], y, p[1]];
    };
  g.position.set(o[0], 0, o[1]);
  g.rotation.y = pr;
  g.name = 'sports hall';
  {
    const c = L(2, 72);
    ctx.room(g, c[0], 0, c[1], 74);
  }
  const solid = (x, z, w, dd, y0 = 0, y1 = 1, cam = false) => {
      const p = L(x, z);
      return ctx.rbox(p[0], p[1], w, dd, pr, y0, y1, cam);
    },
    wall = (x0, z0, x1, z1, t = 0.3, y1 = 8, cam = true) => {
      const a = L(x0, z0),
        c = L(x1, z1);
      return ctx.wall(a[0], a[1], c[0], c[1], t, 0, y1, cam);
    },
    floor = (x0, x1, z0, z1, y, ceil, name) => ctx.floor([L(x0, z0), L(x1, z0), L(x1, z1), L(x0, z1)], y, { ceil, name });
  // the shell keeps people out all round, except at the doors
  base.forEach((a, i) => {
    const c = base[(i + 1) % base.length];
    if (i !== 4) return void ctx.wall(a[0], a[1], c[0], c[1], 0.5, 0, PLAN.SRC.height, true);
    const p = Fe.at(em - 1.5, 0, 0),
      q = Fe.at(em + 1.5, 0, 0);
    ctx.wall(a[0], a[1], p[0], p[2], 0.5, 0, 21, true);
    ctx.wall(q[0], q[2], c[0], c[1], 0.5, 0, 21, true);
    ctx.wall(a[0], a[1], c[0], c[1], 0.5, 3, 21, true);
  });
  const S = [],
    uv = base.map(([x, z]) => {
      const dx = x - o[0],
        dz = z - o[1],
        c = Math.cos(pr),
        s = Math.sin(pr);
      return [c * dx - s * dz, s * dx + c * dz];
    }),
    inn = PLAN.inset(uv, 0.32),
    GREY = '#5b5f63',
    WHITE = '#eceae4';
  // clips the outline at the line z = c: the part nearer to the pool or further from it
  const cut = (P, c, far) => {
    const r = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        a = (p[1] - c) * far,
        e = (q[1] - c) * far;
      if (a >= 0) r.push(p);
      if (a * e < 0) {
        const t = a / (a - e);
        r.push([p[0] + (q[0] - p[0]) * t, c]);
      }
    });
    return r;
  };
  const flat = (B, col, P, y, up = 1, su) => {
    B.surface(su);
    const sh = new T.ShapeGeometry(new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z))));
    sh.rotateX(-Math.PI / 2);
    if (up < 0) {
      const ix = sh.index.array;
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      const n = sh.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setY(i, -1);
    }
    B.add(sh, col, 0, y, 0);
    B.surface();
  };
  const side = (P, y0, y1, col, skip) =>
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      if (skip?.(p, q)) return;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        r = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      b.box(col, (p[0] + q[0]) / 2, y0, (p[1] + q[1]) / 2, l, y1 - y0, 0.06, r, 0, 0, 0);
    });

  // ================================================================ lobby and gym
  const front = cut(inn, 77, 1),
    GX = -8.5,
    LC = 3.6;
  floor(-30, 34, 76.5, 106, 0.04, LC, 'sports centre');
  flat(b, '#b9b6ae', front, 0.03, 1, 'terrazzo');
  flat(b, '#e6e4de', front, LC, -1);
  const doorGap = (p, q) => Math.abs(p[1] - 77) < 0.01 && Math.abs(q[1] - 77) < 0.01,
    isDoor = (p, q) => {
      const l = Fe.at(em, 0, 0),
        dx = l[0] - o[0],
        dz = l[2] - o[1],
        c = Math.cos(pr),
        s = Math.sin(pr),
        m = [c * dx - s * dz, s * dx + c * dz];
      return Math.hypot((p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1]) < 1.6;
    };
  side(front, 0.03, LC, WHITE, (p, q) => doorGap(p, q) || isDoor(p, q));
  side(front, 0.03, 0.14, GREY, (p, q) => doorGap(p, q) || isDoor(p, q));
  front.forEach((p, i) => {
    const q = front[(i + 1) % front.length];
    if (!isDoor(p, q)) return;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      r = -Math.atan2(q[1] - p[1], q[0] - p[0]),
      k = (l - 3) / 2,
      u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    for (const s of [k / 2, l - k / 2]) b.box(WHITE, p[0] + u[0] * s, 0.03, p[1] + u[1] * s, k, LC, 0.06, r);
    b.box('#3a3e42', (p[0] + q[0]) / 2, 2.9, (p[1] + q[1]) / 2, 3, 0.7, 0.08, r);
  });
  // hall wall with the door, glass wall of the gym
  const DX = -15.5;
  for (const [x0, x1] of [
    [-24, DX - 1.3],
    [DX + 1.3, 30],
  ]) {
    b.box(GREY, (x0 + x1) / 2, 0.03, 76.5, x1 - x0, 8, 0.3);
    wall(x0, 76.5, x1, 76.5, 0.36);
  }
  b.box(GREY, DX, 2.6, 76.5, 2.6, 5.5, 0.3);
  b.box('#c6df3a', DX, 2.6, 76.7, 2.9, 0.12, 0.06);
  for (const s of [-1, 1]) b.box('#c6df3a', DX + s * 1.38, 0.03, 76.7, 0.12, 2.6, 0.06);
  flat(
    b,
    '#a8392c',
    [
      [GX + 0.1, 77],
      [30, 77],
      [30, 98.2],
      [26.3, 102],
      [17.3, 104.2],
      [4.6, 101.8],
      [GX + 0.1, 103.2],
    ].map((p) => p),
    0.045,
    1,
    'plastic',
  );
  flat(
    b,
    '#55585a',
    [
      [8, 77],
      [30, 77],
      [30, 84.5],
      [8, 84.5],
    ],
    0.05,
    1,
    'carpet',
  );
  for (const [z0, z1] of [
    [77, 86],
    [88.4, 103.4],
  ]) {
    gl.box('#a9c9cd', GX, 0.1, (z0 + z1) / 2, 0.03, LC - 0.2, z1 - z0);
    wall(GX, z0, GX, z1, 0.14, 3.6, true);
    for (let z = z0; z <= z1 + 0.1; z += (z1 - z0) / Math.round((z1 - z0) / 2.2)) b.box('#33373b', GX, 0.03, z, 0.09, LC - 0.05, 0.07);
    b.box('#33373b', GX, 1.02, (z0 + z1) / 2, 0.07, 0.05, z1 - z0);
  }
  for (const [x, z] of [
    [-16, 82],
    [-16, 90],
    [-15, 98],
    [0, 82],
    [10, 82],
    [20, 82],
    [0, 92],
    [10, 92],
    [20, 92],
  ]) {
    glow.box('#fff3dc', x, LC - 0.03, z, 1.3, 0.02, 0.3);
    const p = L(x, z);
    if (Math.abs(x) !== 10 || z === 92) ctx.lamp(p[0], 3.2, p[1], 26, 12, '#fff1da', 0.9);
  }
  // counter, screen with the bookings, trophies
  b.surface('plywood').rbox('#c9a577', -12.2, 0.03, 95, 0.9, 1.05, 4.2, 0.05).surface();
  b.rbox('#f1efe9', -12.2, 1.08, 95, 1.05, 0.05, 4.35, 0.02);
  solid(-12.2, 95, 1, 4.3, 0, 1.13);
  b.rbox('#2a2d31', -12.1, 1.13, 94, 0.06, 0.42, 0.62, 0.02);
  b.cyl('#2a2d31', -12.0, 1.1, 94, 0.09, 0.08, 0.03, 16);
  const tex = canvas(512, 256, (q) => {
    q.fillStyle = '#1f2529';
    q.fillRect(0, 0, 512, 256);
    q.fillStyle = '#c6df3a';
    q.font = '800 34px Archivo, Arial';
    q.fillText('Today', 22, 46);
    q.fillStyle = '#fff';
    q.font = '600 24px Archivo, Arial';
    [
      ['Basketball', 'open play'],
      ['Badminton 1', 'open play'],
      ['Badminton 2', 'full until 10 pm'],
      ['Climbing', 'auto belay on'],
      ['Pool', '7 am to 9.30 pm'],
    ].forEach(([a, c], i) => {
      q.fillStyle = '#fff';
      q.fillText(a, 22, 88 + i * 34);
      q.fillStyle = '#9fb0b4';
      q.fillText(c, 250, 88 + i * 34);
    });
  });
  {
    const m = new T.Mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({ map: tex }));
    m.position.set(-14.2, 1.95, 77.02 - 0.3);
    m.position.set(-11.2, 1.95, 76.68);
    g.add(m);
    b.box('#26292d', -11.2, 1.88 - 0.58, 76.64, 2.5, 1.3, 0.05);
  }
  for (let i = 0; i < 3; i++) {
    const z = 80.5 + i * 2.6;
    b.box('#4b4f53', GX - 0.55, 0.03, z, 0.5, 0.42, 2.2);
    b.rbox('#c6df3a', GX - 0.55, 0.45, z, 0.52, 0.06, 2.2, 0.025);
    solid(GX - 0.55, z, 0.5, 2.2, 0, 0.5);
    for (const s of [-0.55, 0.55]) ctx.seat({ at: at(GX - 0.55, 0.04, z + s), h: pr - Math.PI / 2, height: 0.47, kind: 'bench' });
  }
  // sliding doors at the entrance: they open for everybody, at night they stay shut
  const leaf = [],
    shutS = (() => {
      const p = Fe.at(em - 1.5, 0, -0.1),
        q = Fe.at(em + 1.5, 0, -0.1);
      return ctx.wall(p[0], p[2], q[0], q[2], 0.12, 0, 2.9, true);
    })(),
    shutP = shutS.poly;
  for (const s of [-1, 1]) {
    const q = new Build();
    q.box('#a9c9cd', 0, 0.06, 0, 1.44, 2.8, 0.02);
    for (const x of [-0.71, 0.71]) q.box('#2f3438', x, 0.03, 0, 0.06, 2.86, 0.05);
    for (const y of [0.03, 2.83]) q.box('#2f3438', 0, y, 0, 1.46, 0.07, 0.05);
    q.bar('#d9dcdc', V(-s * 0.55, 0.9, 0.06), V(-s * 0.55, 1.4, 0.06), 0.014, 10);
    const m = q.mesh(
        new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 }),
        false,
      ),
      p = Fe.at(em + s * 0.74, 0, -0.1);
    m.position.set(...p);
    m.rotation.y = Fe.r;
    ctx.scene.add(m);
    m.name = 'sports';
    m.userData.live = true;
    leaf.push([m, s, new T.Vector3(...p), new T.Vector3(Fe.T1[0], 0, Fe.T1[2])]);
  }
  let dv = 0,
    was = false;
  const mid = Fe.at(em, 0, 0);
  ctx.update((dt, t, P) => {
    const n = Math.hypot(P.x - mid[0], P.z - mid[2]),
      h = (ctx.hour ?? 10) % 24,
      open = h >= 6.5 && h < 23.5,
      on = open && n < 3.4 && P.y < 2;
    if (n > 40) return;
    if (on !== was) {
      was = on;
      ctx.hands?.sound?.('roll', [mid[0], 1.5, mid[2]], 0.5);
      if (on) ctx.moveSolid(shutS, null);
    }
    if (!on && dv < 0.35 && !shutS.poly2 && shutS.b[0] > 1e8) {
      ctx.moveSolid(shutS, shutP);
    }
    dv += ((on ? 1 : 0) - dv) * Math.min(1, dt * 5);
    for (const [m, s, p, u] of leaf) m.position.copy(p).addScaledVector(u, s * dv * 1.36);
  });

  // ---- gym things
  const M = '#8f969a',
    K = '#1d1f22',
    plate = (B, x, y, z, r = 0.22, t = 0.045) =>
      B.add(new T.CylinderGeometry(r, r, t, 28).rotateZ(Math.PI / 2), K, x, y, z).add(
        new T.CylinderGeometry(r * 0.72, r * 0.72, t + 0.008, 28).rotateZ(Math.PI / 2),
        '#2f3236',
        x,
        y,
        z,
      );
  for (let i = 0; i < 4; i++) {
    const x = 12 + i * 2.1,
      z = 101.2 - Math.abs(i - 1.2) * 0.5;
    d.rbox('#2b2e32', x, 0.05, z - 0.5, 0.86, 0.2, 1.9, 0.05);
    d.box('#141517', x, 0.25, z - 0.6, 0.52, 0.015, 1.6);
    for (const s of [-0.38, 0.38]) {
      d.tube(M, [V(x + s, 0.2, z + 0.3), V(x + s, 0.9, z + 0.36), V(x + s, 1.2, z + 0.3), V(x + s, 1.08, z - 0.25)], 0.028);
    }
    d.rbox('#2b2e32', x, 1.16, z + 0.3, 0.86, 0.42, 0.09, 0.03, 0, -0.35);
    glow.box('#8fd3e8', x, 1.3, z + 0.235, 0.36, 0.2, 0.01, 0, -0.35);
    solid(x, z - 0.4, 0.9, 2, 0, 0.28);
    solid(x, z + 0.32, 0.9, 0.24, 0, 1.4);
  }
  const tower = (x, z) => {
    for (const s of [-0.55, 0.55]) d.box(M, x + s, 0.05, z, 0.09, 2.25, 0.12);
    d.box(M, x, 2.25, z, 1.2, 0.1, 0.12);
    d.box(M, x, 0.05, z, 1.2, 0.1, 0.9);
    for (let i = 0; i < 13; i++) d.box(i % 2 ? '#26282b' : '#33363a', x, 0.2 + i * 0.075, z, 0.42, 0.068, 0.18);
    d.bar('#c9cdd0', V(x, 1.2, z), V(x, 2.25, z), 0.006, 6);
    for (const s of [-1, 1]) {
      d.tube(K, [V(x, 2.25, z + 0.1), V(x + s * 0.3, 2.22, z + 0.42), V(x + s * 0.48, 2.12, z + 0.5)], 0.018);
    }
    d.rbox('#26282b', x, 0.42, z + 0.75, 0.36, 0.09, 0.36, 0.035);
    d.cyl(M, x, 0.05, z + 0.75, 0.04, 0.38, 0.04, 14);
    d.rbox('#26282b', x, 0.62, z + 0.42, 0.42, 0.1, 0.12, 0.045);
    solid(x, z, 1.25, 0.5, 0, 2.3);
    solid(x, z + 0.75, 0.38, 0.38, 0, 0.51);
  };
  tower(3, 100.6);
  tower(6.5, 100.8);
  {
    const x = 12,
      z = 80.4;
    for (const s of [-0.6, 0.6]) d.box(M, x + s, 0.05, z + 0.55, 0.08, 1.35, 0.08);
    d.rbox('#26282b', x, 0.36, z - 0.25, 0.3, 0.09, 1.35, 0.04);
    for (const q of [-0.75, 0.3]) d.box(M, x, 0.05, z + q, 0.4, 0.32, 0.07);
    d.bar('#c9cdd0', V(x - 1.05, 1.32, z + 0.5), V(x + 1.05, 1.32, z + 0.5), 0.015, 14);
    for (const s of [-1, 1]) {
      plate(d, x + s * 0.86, 1.32, z + 0.5);
      plate(d, x + s * 0.92, 1.32, z + 0.5, 0.17);
    }
    solid(x, z - 0.2, 0.34, 1.4, 0, 0.45);
    solid(x, z + 0.55, 1.3, 0.12, 0, 1.4);
    ctx.seat({ at: at(x, 0.05, z - 0.4), h: pr + Math.PI, height: 0.45, kind: 'bench' });
  }
  // dumbbells one can carry, on a rack in front of the mirror
  {
    const x = 19,
      z = 77.55;
    for (const y of [0.42, 0.78]) {
      b.box('#3a3e42', x, y, z, 3.4, 0.05, 0.42, 0, 0.0);
      solid(x, z, 3.4, 0.4, y, y + 0.05);
    }
    for (const s of [-1.65, 0, 1.65]) b.box('#3a3e42', x + s, 0.05, z, 0.07, 0.8, 0.4);
    solid(x, z, 3.4, 0.36, 0, 0.4);
    const mir = new T.Mesh(
      new T.PlaneGeometry(12, 2.1),
      new T.MeshStandardMaterial({ color: '#cfd8da', metalness: 1, roughness: 0.06, envMapIntensity: 1.6 }),
    );
    mir.position.set(19, 1.95, 76.68);
    g.add(mir);
    const col = ['#c6df3a', '#3f7fae', '#d8604c', '#2f3236', '#2f3236'];
    [2, 4, 6, 10, 16].forEach((kg, i) => {
      for (const s of [0, 1]) {
        const q = new Build(),
          r = 0.045 + kg * 0.0028,
          l = 0.05 + kg * 0.003;
        q.add(new T.CylinderGeometry(0.014, 0.014, 0.15, 18).rotateZ(Math.PI / 2), '#c9cdd0', 0, r, 0);
        for (const k of [-1, 1]) q.add(new T.CylinderGeometry(r, r, l, -6).rotateZ(Math.PI / 2), col[i], k * (0.07 + l / 2), r, 0);
        const m = q.mesh(painted({ roughness: 0.5 }, 0.1));
        g.add(m);
        let n = 0;
        ctx.thing({
          mesh: m,
          at: at(x - 1.4 + i * 0.62 + s * 0.3, i > 2 ? 0.47 : 0.83, z),
          r: pr + Math.PI / 2,
          mass: kg,
          kind: 'dumbbell',
          stuff: 'metal',
          name: `${kg} kg`,
          useText: 'Lift',
          hold: { at: [-0.3, 1.0, 0.24], yaw: Math.PI / 2 },
          use: async (api, t) => {
            const h0 = t.o.hold.at;
            ctx.hands.sound('cloth', null, 0.4);
            for (let k = 0; k <= 20; k++) {
              h0[1] = 1.0 + Math.sin((k / 20) * Math.PI) * 0.36;
              await new Promise((r2) => setTimeout(r2, 28 + kg));
            }
            h0[1] = 1;
            n++;
            api.fx({ energy: -0.2 - kg * 0.05 });
            if (n % 5 === 0) api.toast(n === 5 ? `Five with ${kg} kg. The mirror saw it.` : `${n}. Your other arm would like a turn.`, 2.6);
          },
        });
      }
    });
  }
  // big soft balls: nobody has ever used them as intended
  for (const [x, z, c, r] of [
    [2.5, 79, '#c6df3a', 0.33],
    [4.2, 78.6, '#6a7fb0', 0.3],
    [5.7, 79.2, '#d8604c', 0.36],
  ]) {
    const q = new Build().ball(c, 0, 0, 0, r),
      m = q.mesh(painted({ roughness: 0.35 }, 0.05));
    g.add(m);
    ctx.thing({ mesh: m, at: at(x, 0.05 + r, z), shape: 'ball', mass: 0.9, bounce: 0.82, kind: 'ball', stuff: 'rubber', name: 'Gym ball' });
  }
  // punch bag on a chain: it swings
  {
    const q = new Build(),
      X = 23.5,
      Z = 95;
    q.cyl('#7d2f25', 0, -2.35, 0, 0.19, 1.25, 0.19, 32)
      .cyl('#1d1f22', 0, -1.35, 0, 0.196, 0.1, 0.196, 32)
      .cyl('#1d1f22', 0, -2.2, 0, 0.196, 0.1, 0.196, 32);
    for (let i = 0; i < 4; i++) q.bar('#c9cdd0', V(Math.cos(i * 1.57) * 0.16, -1.1, Math.sin(i * 1.57) * 0.16), V(0, -0.35, 0), 0.008, 6);
    q.bar('#c9cdd0', V(0, 0, 0), V(0, -0.36, 0), 0.012, 6);
    const m = q.mesh(painted({ roughness: 0.55 }, 0.2));
    m.position.set(X, LC, Z);
    m.userData.live = true;
    g.add(m);
    const s = { x: 0, z: 0, vx: 0, vz: 0 },
      p = L(X, Z),
      hit = (k, dx, dz) => {
        s.vx += dx * k;
        s.vz += dz * k;
        ctx.hands?.sound?.('thud', [p[0], 1.3, p[1]], 0.5 + k * 0.1, 0.8 + Math.random() * 0.2);
      };
    let n = 0,
      last = -9;
    ctx.button({
      mesh: m,
      travel: 0,
      sound: 'thud',
      verb: 'punch',
      name: 'Punch bag',
      reach: 2,
      on: {
        press: (_h, api) => {
          const P = ctx.hands.ear(),
            dx = Math.sin(P.h - pr),
            dz = Math.cos(P.h - pr);
          hit(1.5 + Math.random() * 0.6, dx, dz);
          n++;
          punch = 0.24;
          side2 ^= 1;
          api.fx({ energy: -0.25 });
          if (n === 12) api.toast('Twelve. Each one has the name of a jury comment.', 3);
        },
      },
    });
    let punch = 0,
      side2 = 0;
    (ctx.figs ??= []).push((me) => {
      if (punch > 0) ctx.kitReach?.(me.g, side2, new T.Vector3(p[0] + s.x, 1.35, p[1] + s.z), Math.sin((punch / 0.24) * Math.PI));
    });
    ctx.update((dt, t, P) => {
      punch = Math.max(0, punch - dt);
      if (Math.hypot(P.x - p[0], P.z - p[1]) > 30) return;
      const dx = P.x - p[0] - (s.x * Math.cos(pr) + s.z * Math.sin(pr)),
        dz = P.z - p[1] - (-s.x * Math.sin(pr) + s.z * Math.cos(pr)),
        D = Math.hypot(dx, dz);
      if (D < 0.45 && D > 0.01 && P.y < 1) {
        const c = Math.cos(pr),
          q2 = Math.sin(pr),
          lx = c * dx - q2 * dz,
          lz = q2 * dx + c * dz;
        s.vx -= (lx / D) * (0.45 - D) * 9;
        s.vz -= (lz / D) * (0.45 - D) * 9;
        if (P.v > 3 && t - last > 0.5) {
          last = t;
          hit(0.6, -lx / D, -lz / D);
        }
      }
      s.vx += (-s.x * 5.2 - s.vx * 0.55) * dt;
      s.vz += (-s.z * 5.2 - s.vz * 0.55) * dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      m.rotation.set(-s.z / 1.9, 0, s.x / 1.9);
    });
  }
  rowing(ctx, { T, g, L, at, pr, solid, x: 1.5, z: 90, d });
  rowing(ctx, { T, g, L, at, pr, solid, x: 4.3, z: 90, d, second: true });

  // ================================================================ the hall
  const { x0, x1, z0, z1 } = H,
    hx = (x0 + x1) / 2,
    hz = (z0 + z1) / 2,
    W = x1 - x0,
    D = z1 - z0,
    FY = 0.04;
  floor(x0, x1, z0, z1, FY, H.h, 'sports hall');
  {
    const map = canvas(1024, 1024, (q, w) => {
      const n = 32,
        h = w / n;
      for (let i = 0; i < n; i++) {
        let x = -R(0, 200);
        while (x < w) {
          const l = R(170, 420),
            k = R(76, 85);
          q.fillStyle = `hsl(${R(33, 38)},${R(48, 60)}%,${k}%)`;
          q.fillRect(x, i * h, l, h);
          q.strokeStyle = `hsla(32,50%,${k - 22}%,.35)`;
          q.lineWidth = 1;
          for (let j = 0; j < 3; j++) {
            const y = i * h + R(4, h - 4);
            q.beginPath();
            q.moveTo(x, y);
            q.bezierCurveTo(x + l * 0.3, y + R(-4, 4), x + l * 0.6, y + R(-4, 4), x + l, y);
            q.stroke();
          }
          q.fillStyle = 'rgba(90,60,30,.5)';
          q.fillRect(x, i * h, 1.6, h);
          x += l;
        }
        q.fillStyle = 'rgba(90,60,30,.35)';
        q.fillRect(0, i * h, w, 1.3);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(W / 3.2, D / 3.2);
    map.anisotropy = 8;
    const m = new T.Mesh(
      new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ map, roughness: 0.34, envMapIntensity: 0.55 }),
    );
    m.position.set(hx, FY, hz);
    m.receiveShadow = true;
    g.add(m);
  }
  // lines
  const lines = new Build(),
    ln = (c, ax, az, bx, bz, w = 0.05, y = 0.004) => {
      const l = Math.hypot(bx - ax, bz - az);
      lines.add(
        new T.PlaneGeometry(l + w, w).rotateX(-Math.PI / 2),
        c,
        (ax + bx) / 2,
        FY + y,
        (az + bz) / 2,
        -Math.atan2(bz - az, bx - ax),
      );
    },
    arc = (c, x, z, r, a0, a1, w = 0.05, y = 0.004) => {
      const n = low ? 24 : 72;
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / n,
          e = a0 + ((a1 - a0) * (i + 1)) / n;
        ln(c, x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(e) * r, z + Math.sin(e) * r, w, y);
      }
    };
  {
    const [cx, cz] = H.bb,
      w = '#fbf8f0',
      X = 14,
      Z = 7.5;
    for (const s of [-1, 1]) {
      ln(w, cx - X, cz + s * Z, cx + X, cz + s * Z);
      ln(w, cx + s * X, cz - Z, cx + s * X, cz + Z);
      const hp = cx + s * (X - 1.575),
        fl = cx + s * (X - 5.8);
      ln(w, fl, cz - 2.45, fl, cz + 2.45);
      for (const q of [-1, 1]) {
        ln(w, cx + s * X, cz + q * 2.45, fl, cz + q * 2.45);
        ln(w, cx + s * X, cz + q * 6.6, cx + s * (X - 2.99), cz + q * 6.6);
      }
      arc(w, fl, cz, 1.8, 0, Math.PI * 2);
      const a = Math.asin(6.6 / 6.75),
        m = s > 0 ? Math.PI : 0;
      arc(w, hp, cz, 6.75, m - a, m + a);
    }
    ln(w, cx, cz - Z, cx, cz + Z);
    arc(w, cx, cz, 1.8, 0, Math.PI * 2);
    for (const [bx, bz] of H.bad) {
      const gC = '#2f9a5a',
        a = 3.05,
        e = 6.7;
      for (const s of [-1, 1]) {
        ln(gC, bx + s * a, bz - e, bx + s * a, bz + e, 0.04, 0.007);
        ln(gC, bx + s * 2.59, bz - e, bx + s * 2.59, bz + e, 0.04, 0.007);
        ln(gC, bx - a, bz + s * e, bx + a, bz + s * e, 0.04, 0.007);
        ln(gC, bx - a, bz + s * 5.94, bx + a, bz + s * 5.94, 0.04, 0.007);
        ln(gC, bx - a, bz + s * 1.98, bx + a, bz + s * 1.98, 0.04, 0.007);
        ln(gC, bx, bz + s * 1.98, bx, bz + s * e, 0.04, 0.007);
      }
    }
  }
  const lm = lines.mesh(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
    false,
  );
  g.add(lm);
  // walls: dark below, white above, a band of little holes, windows into the dark at both ends
  const dado = 2.3,
    ww = (x, z, w, dd) => {
      b.box('#63676b', x, 0.03, z, w, dado, dd);
      b.box(WHITE, x, dado, z, w, H.h - dado + 0.1, dd);
      b.box('#4a4e52', x, 0.03, z, w + 0.02, 0.12, dd + 0.03);
    };
  ww(hx, z0 - 0.12, W + 0.5, 0.24);
  ww(x0 - 0.12, hz, 0.24, D);
  ww(x1 + 0.12, hz, 0.24, D);
  b.box(WHITE, hx, dado, z1 - 0.02, W, H.h - dado, 0.1);
  b.box('#63676b', (DX + 1.3 + x1) / 2, 0.03, z1 - 0.02, x1 - DX - 1.3, dado, 0.1);
  b.box('#63676b', (x0 + DX - 1.3) / 2, 0.03, z1 - 0.02, DX - 1.3 - x0, dado, 0.1);
  wall(x0, z0, x1, z0, 0.3);
  wall(x0, z0, x0, z1, 0.3);
  wall(x1, z0, x1, z1, 0.3);
  for (const [x, z, w, dd] of [
    [x0 + 0.02, 56, 0.06, 16],
    [hx - 6, z0 + 0.02, 14, 0.06],
    [hx + 10, z0 + 0.02, 12, 0.06],
  ]) {
    b.box('#2b2f33', x, 4.3, z, w + (w < 1 ? 0 : 0.2), 2.3, dd + (dd < 1 ? 0 : 0.2));
    const n = Math.round(Math.max(w, dd) / 1.5);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n - 0.5;
      b.surface('glass')
        .box(
          i % 3 ? '#5b7784' : '#6d8a94',
          x + (w < 1 ? 0.03 : k * w),
          4.42,
          z + (dd < 1 ? 0.03 : k * dd),
          w < 1 ? 0.04 : w / n - 0.1,
          2.05,
          dd < 1 ? 0.04 : dd / n - 0.1,
        )
        .surface();
    }
  }
  if (!low) {
    const holes = new T.InstancedMesh(new T.CircleGeometry(0.018, 8), new T.MeshBasicMaterial({ color: '#a9a69e' }), 1400),
      m = new T.Matrix4();
    let i = 0;
    for (let x = 0; x < 100; x++)
      for (let y = 0; y < 14; y++) {
        m.setPosition(hx + 3 + x * 0.13 - 0.0, 2.55 + y * 0.12, z0 + 0.006);
        holes.setMatrixAt(i++, m);
      }
    g.add(holes);
  }
  // ceiling: dark above, white slats below, lights between, slow fans
  {
    flat(
      b,
      '#2c2e31',
      [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      H.h,
      -1,
    );
    const n = low ? 60 : 190,
      sl = new T.InstancedMesh(new T.BoxGeometry(0.035, 0.14, D), new T.MeshStandardMaterial({ color: '#d9d7d1', roughness: 0.8 }), n),
      m = new T.Matrix4();
    for (let i = 0; i < n; i++) {
      m.setPosition(x0 + ((i + 0.5) / n) * W, H.h - 0.45, hz);
      sl.setMatrixAt(i, m);
    }
    g.add(sl);
    for (const z of [z0 + 5, z0 + 14, z0 + 24, z0 + 33])
      for (let i = 0; i < 5; i++) {
        const x = x0 + 5 + i * 9.4;
        glow.box('#fffaf0', x, H.h - 0.56, z, 1.5, 0.05, 0.42);
        d.box('#8a8d8f', x, H.h - 0.52, z, 1.6, 0.1, 0.52);
        if ((i + Math.round(z)) % 2 === 0 || low) {
          const p = L(x, z);
          ctx.lamp(p[0], 6.6, p[1], 95, 21, '#fff8ea', 0.95);
        }
      }
  }
  const fan = new Build();
  fan.cyl('#4b4f53', 0, -0.1, 0, 0.16, 0.2, 0.16, 24);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    fan.box('#c9cdd0', Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35, 2.4, 0.02, 0.2, -a, 0.12);
  }
  const fans = [
    [-8, 57],
    [12, 57],
  ].map(([x, z]) => {
    const m = fan.mesh(painted({}, 0.1));
    m.position.set(x, H.h - 0.95, z);
    m.userData.live = true;
    g.add(m);
    d.cyl('#4b4f53', x, H.h - 0.9, z, 0.03, 0.9, 0.03, 10);
    return m;
  });
  // seats that fold out of the wall
  {
    const z = 46.5,
      len = 12;
    for (let r = 0; r < 4; r++) {
      const x = x0 + 2.9 - r * 0.75,
        y = 0.04 + r * 0.38;
      b.box('#4a4e52', x, 0.04, z, 0.76, y + 0.02, len);
      solid(x, z, 0.76, len, 0, y + 0.06);
      floorBox(x, z, 0.76, len, y + 0.06);
      for (let i = 0; i < 21; i++) {
        const c = (i * 7 + r * 5) % 11 < 4 ? '#c6df3a' : (i + r) % 3 ? '#b9bcbe' : '#787c80',
          q = z - len / 2 + 0.35 + i * 0.56;
        d.rbox(c, x + 0.1, y + 0.36, q, 0.4, 0.05, 0.46, 0.022).rbox(c, x - 0.1, y + 0.42, q, 0.05, 0.36, 0.46, 0.022, 0, 0, 0.12);
        if (r % 2 === 0 && i % 5 === 2) ctx.seat({ at: at(x + 0.12, y + 0.06, q), h: pr + Math.PI / 2, height: 0.36, kind: 'bench' });
      }
    }
  }
  function floorBox(x, z, w, dd, y) {
    floor(x - w / 2, x + w / 2, z - dd / 2, z + dd / 2, y, H.h, 'seats');
  }
  const Q = { T, g, b, d, gl, L, at, pr, solid, floor, FY, H, fans };
  basketball(ctx, Q);
  badminton(ctx, Q);
  climbing(ctx, Q);
  ctx.update((dt) => {
    if (g.visible) for (const f of fans) f.rotation.y += dt * 1.7;
  });
  g.add(b.mesh(painted({ roughness: 0.75 }, 0.35)), d.mesh(painted({ roughness: 0.45, metalness: 0.1 }, 0.1)));
  const gm = glow.mesh(new T.MeshBasicMaterial({ vertexColors: true }), false);
  g.add(gm);
  const glm = gl.mesh(
    new T.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      metalness: 0.2,
      depthWrite: false,
    }),
    false,
  );
  glm.receiveShadow = false;
  g.add(glm);
  return Q;
}
