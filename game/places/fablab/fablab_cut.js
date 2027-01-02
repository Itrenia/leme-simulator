// Hot wire cutter: foam blocks are outlines; where the wire goes through, the outline is split and two real pieces lie there. X = tools of fablab_work.js.
import { LOW } from '../../engine/kit.js';
const PI = Math.PI;
/** Is [x, z] inside the outline? */
const inside = (P, x, z) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
/** Where the line a-b crosses the outline: { i: edge, t: along the edge, p }. The crossing nearest to a. */
const cross = (P, a, b) => {
  let best = null,
    bs = 2;
  for (let i = 0; i < P.length; i++) {
    const c = P[i],
      d = P[(i + 1) % P.length],
      rx = b[0] - a[0],
      rz = b[1] - a[1],
      sx = d[0] - c[0],
      sz = d[1] - c[1],
      k = rx * sz - rz * sx;
    if (Math.abs(k) < 1e-12) continue;
    const s = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / k,
      t = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / k;
    if (s >= -1e-6 && s <= 1 + 1e-6 && t >= 0 && t <= 1 && s < bs) {
      bs = s;
      best = { i, t, p: [a[0] + rx * s, a[1] + rz * s] };
    }
  }
  return best;
};
const area = (P) =>
  Math.abs(
    P.reduce((s, p, i) => {
      const q = P[(i + 1) % P.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0) / 2,
  );
/** Fewer points, same line. */
const thin = (L, e) => {
  if (L.length < 3) return L;
  const [ax, az] = L[0],
    [bx, bz] = L[L.length - 1],
    l = Math.hypot(bx - ax, bz - az) || 1e-9;
  let k = 0,
    d = 0;
  for (let i = 1; i < L.length - 1; i++) {
    const q = Math.abs((L[i][0] - ax) * (bz - az) - (L[i][1] - az) * (bx - ax)) / l;
    if (q > d) {
      d = q;
      k = i;
    }
  }
  return d < e ? [L[0], L[L.length - 1]] : [...thin(L.slice(0, k + 1), e).slice(0, -1), ...thin(L.slice(k), e)];
};
/** Splits an outline along a path that starts on edge A and ends on edge B. */
export function split(P, path, A, B) {
  const n = P.length,
    walk = (a, ta, b, tb) => {
      if (a === b && tb >= ta) return [];
      const o = [];
      let k = a;
      do {
        k = (k + 1) % n;
        o.push(P[k]);
      } while (k !== b && o.length <= n);
      return o;
    };
  return [
    [...path, ...walk(B.i, B.t, A.i, A.t)],
    [...[...path].reverse(), ...walk(A.i, A.t, B.i, B.t)],
  ].map((q) =>
    q.filter((p, i) => {
      const r = q[(i + q.length - 1) % q.length];
      return Math.hypot(p[0] - r[0], p[1] - r[1]) > 0.0008;
    }),
  );
}

export function cutter(X, q) {
  const { T, V, MAT, Build, HI, low, pen: p, knob, button, chips, sound, toast, power, once, ticks, ctx, Y2, pick, rnd } = X,
    TOP = 0.902,
    H = 0.1,
    WZ = -0.02;
  X.view(q, 0.05, 1.0, [0.08, 0.98, 0.06], { r: 0.8 });
  const b = p();
  b.rb('#f1f1ec', 0, 0.86, 0.02, 0.72, 0.04, 0.52, 0.008)
    .box('#c9ccc8', 0, 0.9005, 0.02, 0.66, 0.0006, 0.004, 0, 0, 0, 0)
    .rb('#5a4ba6', 0, 0.862, -0.27, 0.12, 0.05, 0.07, 0.01)
    .bar('#8f9699', [0, 0.88, -0.27], [0, 1.44, -0.27], 0.014, 16)
    .tube(
      '#8f9699',
      [
        [0, 1.42, -0.27],
        [0, 1.47, -0.25],
        [0, 1.475, -0.2],
        [0, 1.475, WZ],
      ],
      0.013,
    )
    .rb('#2b2d2f', 0, 1.4, WZ, 0.022, 0.09, 0.022, 0.006)
    .cyl('#d8b25a', 0, 1.385, WZ, 0.006, 0.02)
    .cyl('#2b2d2f', 0, 0.9, WZ, 0.012, 0.003, 0.012, 20)
    .tube(
      '#1b1d1f',
      [
        [0.03, 0.9, -0.29],
        [0.02, 1.2, -0.29],
        [0.012, 1.44, -0.24],
        [0.012, 1.45, WZ - 0.02],
      ],
      0.004,
    )
    .rb('#2b2d2f', 0.29, 0.9, -0.16, 0.13, 0.085, 0.1, 0.012)
    .pic('hot', -0.24, 0.935, 0.284, 0.16, 0.05)
    .box('#f1f1ec', -0.24, 0.905, 0.28, 0.17, 0.056, 0.004);
  for (let i = 0; i < 13; i++) b.box('#6d7376', -0.3 + i * 0.05, 0.9008, 0.2755, 0.0014, 0.0006, i % 2 ? 0.006 : 0.012, 0, 0, 0, 0);
  q.add(b.mesh());
  q.solid(0, 0.02, 0.72, 0.52, 0.86, 0.901);
  q.solid(0, -0.27, 0.05, 0.05, 0.9, 1.4);
  const wm = new T.MeshBasicMaterial({ color: '#8a8f92', toneMapped: false }),
    wire = new T.Mesh(new T.CylinderGeometry(0.0011, 0.0011, 0.485, HI ? 10 : 4), wm);
  q.add(wire, 0, 1.143, WZ);
  let live = false,
    heat = 0,
    set = 0.6;
  const lampM = new T.MeshBasicMaterial({ color: '#4a1510', toneMapped: false }),
    lamp = new T.Mesh(new T.SphereGeometry(0.007, 14, 10), lampM);
  q.add(lamp, 0.325, 0.965, -0.108);
  const sw = button(
    q.add(
      p().rb('#c2352b', 0, 0, 0, 0.03, 0.036, 0.012, 0.004).box('#ffffff', 0, 0.008, 0.0065, 0.003, 0.012, 0.0008).mesh(),
      0.255,
      0.925,
      -0.106,
    ),
    {
      axis: '-z',
      toggle: true,
      name: 'Wire',
      on: {
        change: (v) => {
          if (v && !power[Y2]) {
            toast('No power up here.');
            return sw.set(0);
          }
          live = !!v;
          if (v && once('wirehint')) toast('Take the foam and pull it through the wire. Slowly. Any shape.');
        },
      },
    },
  );
  {
    const m = p();
    m.rod('#e6e8e8', 0, 0, 0.007, 0.018, 0.014, 'z', 26).box('#c2352b', 0, 0.009, 0.0145, 0.003, 0.01, 0.001);
    knob(q.add(m.mesh(), 0.325, 0.93, -0.11), { axis: 'z', value: 0.6, turn: 4.4, name: 'Heat', on: { change: (v) => (set = v) } });
  }

  const pieces = [],
    cols = ['#8fc4e6', '#f0b3c2', '#e9e3b0', '#a9d8b2'];
  let ci = 0,
    made = 0;
  function piece(P, at, yaw, color, first) {
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const [x, z] of P) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    const mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2,
      Q = P.map(([x, z]) => [x - mx, z - mz]),
      m = new Build().surface('fabric').prism(color, Q, 0, 0, 0, H, { bevel: 0.0008 }).mesh(MAT.main),
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      o = { P: Q, color, on: null };
    o.t = ctx.thing({
      mesh: m,
      at: [at[0] + mx * c + mz * s, at[1], at[2] - mx * s + mz * c],
      r: yaw,
      kind: 'foam',
      name: first ? 'Foam block' : 'Foam piece',
      mass: 0.05 + area(P) * 3,
      stuff: 'foam',
      bounce: 0.25,
      grip: 0.8,
    });
    pieces.push(o);
    while (pieces.length > (low ? 9 : 18)) {
      const i = pieces.findIndex((k) => !k.t.held);
      pieces.splice(Math.max(0, i), 1)[0].t.remove();
    }
    return o;
  }
  const block = () => {
    const w = 0.13,
      d = 0.09,
      [x, y, z] = q.w(rnd(-0.03, 0.03), TOP, 0.17);
    piece(
      [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ],
      [x, y, z],
      q.yaw,
      cols[ci++ % 4],
      true,
    );
  };
  block();
  {
    const [x, , z] = q.w(0.85, 0, 0.1);
    for (let i = 0; i < 2; i++)
      piece(
        [
          [-0.13, -0.09],
          [0.13, -0.09],
          [0.13, 0.09],
          [-0.13, 0.09],
        ],
        [x, Y2 + 0.8605 + i * 0.1005, z],
        q.yaw + 0.1 * i,
        cols[1 + i],
        true,
      );
  }
  // the cut one sees while the wire is inside
  const NK = low ? 60 : 200,
    kerf = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#5a4a3a' }), NK);
  kerf.count = 0;
  kerf.frustumCulled = false;
  const m4 = new T.Matrix4(),
    q4 = new T.Quaternion(),
    e4 = new T.Euler();
  const drawKerf = (o) => {
    const L = o.path;
    let n = 0;
    for (let i = Math.max(1, L.length - NK); i < L.length; i++) {
      const [a, c] = [L[i - 1], L[i]],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      m4.compose(
        V((a[0] + c[0]) / 2, H + 0.0005, (a[1] + c[1]) / 2),
        q4.setFromEuler(e4.set(0, Math.atan2(c[0] - a[0], c[1] - a[1]), 0)),
        V(0.0018, 0.0006, l + 0.0008),
      );
      kerf.setMatrixAt(n++, m4);
    }
    kerf.count = n;
    kerf.instanceMatrix.needsUpdate = true;
    if (o.t.node && kerf.parent !== o.t.node) o.t.node.add(kerf);
  };
  kerf.userData.hull = true;
  const w3 = V();
  let snd = 0,
    coldT = 0;
  const cut = (o, P, L, A, B) => {
    const pts = thin(L, 0.0009),
      [a, c] = split(P, pts, A, B);
    const t = o.t,
      yaw = Math.atan2(t.body.ax[2].x, t.body.ax[2].z),
      at = [t.at.x, t.at.y - t.body.up, t.at.z];
    kerf.count = 0;
    kerf.removeFromParent();
    pieces.splice(pieces.indexOf(o), 1);
    const org = t.node.position,
      base = [org.x, at[1], org.z];
    t.remove();
    let n = 0;
    for (const [k, Q] of [
      [-1, a],
      [1, c],
    ]) {
      if (Q.length < 3) continue;
      const s = area(Q);
      if (s < 0.00025) {
        chips([base[0], base[1] + 0.05, base[2]], o.color, 5, { s: 0.012, floor: at[1] });
        continue;
      }
      const g = piece(Q, [base[0] + k * 0.0015, base[1] + 0.001, base[2]], yaw, o.color);
      setTimeout(() => g.t.wake?.(), 30);
      n++;
    }
    made += n;
    sound('foam', base, 0.8);
    X.A?.sfx('snap');
    if (once('wire')) {
      X.A?.fx({ sanity: 6 });
      toast('Cut like butter. The edge is so clean you keep looking at it.', 4);
    } else if (made === 12) toast('Twelve pieces. This is massing study now, not play.');
    if (!pieces.some((k) => area(k.P) > 0.03)) {
      setTimeout(() => {
        block();
        toast('A fresh block, from the pile under the table.');
      }, 1800);
    }
  };
  ticks.push((dt) => {
    if (!power[Y2] && live) {
      live = false;
      sw.set(0);
    }
    heat += ((live ? 0.25 + set * 0.75 : 0) - heat) * Math.min(1, dt * 2.2);
    wm.color.setRGB(0.5 + heat * 1.5, 0.5 - heat * 0.12, 0.52 - heat * 0.42);
    lampM.color.set(live ? '#ff5a30' : '#4a1510');
    if (!q.here || (heat < 0.02 && !live)) {
      if (!q.here) return;
    }
    const [wx, , wz] = q.w(0, 0, WZ),
      y0 = Y2 + 0.9,
      y1 = Y2 + 1.38;
    for (const o of [...pieces]) {
      const t = o.t;
      if (!t.ready || t.gone || !t.node) continue;
      const B = t.body;
      if (Math.hypot(B.p.x - wx, B.p.z - wz) > 0.32 || B.p.y < y0 || B.p.y > y1 || B.ax[1].y < 0.9) {
        o.was = null;
        if (o.path) {
          o.path = null;
          kerf.count = 0;
        }
        continue;
      }
      t.node.updateMatrixWorld(true);
      t.node.worldToLocal(w3.set(wx, B.p.y, wz));
      const pt = [w3.x, w3.z],
        a = o.was;
      o.was = pt;
      if (!a) continue;
      const d = Math.hypot(pt[0] - a[0], pt[1] - a[1]);
      if (d < 1e-5) continue;
      const n = Math.max(1, Math.ceil(d / 0.006));
      let u = a;
      for (let i = 1; i <= n; i++) {
        const v = [a[0] + ((pt[0] - a[0]) * i) / n, a[1] + ((pt[1] - a[1]) * i) / n],
          iu = inside(o.P, ...u),
          iv = inside(o.P, ...v);
        if (heat < 0.3) {
          if (iv && (coldT -= dt) < 0) {
            coldT = 3;
            if (t.held) toast(live ? 'Still warming up. One breath.' : 'Cold wire. It only bends. Red switch on the right.');
            sound('squeak', B.p, 0.3);
          }
          o.path = null;
          u = v;
          continue;
        }
        if (!iu && iv && !o.path) {
          const k = cross(o.P, u, v);
          if (k) {
            o.path = [k.p];
            o.A = k;
          }
        }
        if (o.path) {
          const l = o.path[o.path.length - 1];
          if (iv) {
            if (Math.hypot(v[0] - l[0], v[1] - l[1]) > 0.0022) {
              const j = heat > 0.9 ? 0.0008 : 0;
              o.path.push([v[0] + rnd(-j, j), v[1] + rnd(-j, j)]);
            }
          } else if (iu) {
            const k = cross(o.P, u, v);
            if (k && (o.path.length > 2 || Math.hypot(k.p[0] - o.path[0][0], k.p[1] - o.path[0][1]) > 0.006)) {
              const L = [...o.path, k.p];
              o.path = null;
              cut(o, o.P, L, o.A, k);
              break;
            }
            o.path = null;
            kerf.count = 0;
          }
        }
        u = v;
      }
      if (o.path && !t.gone) {
        drawKerf(o);
        if ((snd -= dt) < 0) {
          snd = 0.11;
          sound('spark', B.p, 0.35, 0.45);
          if (Math.random() < 0.5)
            chips([wx, B.p.y + B.up, wz], '#e9eef0', 1, { g: -0.5, v: [0, 0.2, 0], s: 0.014, life: 1.1, spread: 0.15 });
        }
      }
    }
  });
  void pick;
  void PI;
  void LOW;
}
