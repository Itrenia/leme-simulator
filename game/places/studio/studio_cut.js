// A real cutting mat: whatever lies under the ruler is cut where the ruler lies. Pieces are flat outlines with a thickness, so every angle works. Then glue them on a base.
// Also used by the guillotine of the print room.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW, clamp } from '../../engine/kit.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  tmp = V(),
  area = (p) =>
    Math.abs(
      p.reduce((s, a, i) => {
        const b = p[(i + 1) % p.length];
        return s + a[0] * b[1] - b[0] * a[1];
      }, 0),
    ) / 2;
/** Convex hull, anticlockwise in x, z. */
function hull(P) {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    half = (l) => {
      const h = [];
      for (const q of l) {
        while (h.length > 1 && cr(h.at(-2), h.at(-1), q) <= 1e-9) h.pop();
        h.push(q);
      }
      h.pop();
      return h;
    };
  return [...half(p), ...half([...p].reverse())];
}
/** The part of an outline on one side of the line through c with normal n. */
function side(P, c, n) {
  const d = (p) => (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1],
    out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      u = d(a),
      v = d(b);
    if (u >= 0) out.push(a);
    if ((u > 0 && v < 0) || (u < 0 && v > 0)) {
      const t = u / (u - v);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
const LOOK = {
  foam: ['#9cc7de', 'fabric', 'foam', 40, 1],
  card: ['#8f8d87', 'paper', 'paper', 700, 2],
  white: ['#f3f1ea', 'paper', 'paper', 300, 1.4],
  balsa: ['#e2c998', 'timber', 'wood', 160, 2],
  paper: ['#fbfaf4', 'paper', 'paper', 900, 0.8],
};

export class Pieces {
  constructor(ctx, mat, max = LOW ? 16 : 34) {
    Object.assign(this, { ctx, mat, max, all: new Set(), n: 0 });
  }
  /** outline [[x, z], ...] in metres, h thick, lying at world x, y, z turned by yaw. */
  add(kind, outline, h, x, y, z, yaw = 0, o = {}) {
    const [color, surf, stuff, dens] = LOOK[kind],
      P = hull(outline),
      X = P.map((p) => p[0]),
      Z = P.map((p) => p[1]),
      cx = (Math.min(...X) + Math.max(...X)) / 2,
      cz = (Math.min(...Z) + Math.max(...Z)) / 2,
      Q = P.map((p) => [p[0] - cx, p[1] - cz]),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const b = new Build();
    b.surface(surf).prism(o.color ?? color, Q, 0, 0, 0, h, { bevel: Math.min(0.0012, h * 0.2) });
    const m = b.mesh(o.mat ?? this.mat),
      t = this.ctx.thing({
        mesh: m,
        at: [x + cx * c + cz * s, y, z - cx * s + cz * c],
        r: yaw,
        mass: Math.max(0.03, area(Q) * h * dens),
        kind: 'piece',
        stuff,
        name: o.name ?? { foam: 'blue foam', card: 'grey card', white: 'white card', balsa: 'balsa', paper: 'print' }[kind],
        drag: h < 0.004 ? 0.6 : 0.05,
        back: 9999,
        stays: true,
        on: {
          rest: (q) => this.rested?.(q),
          drop: (q) => this.moved?.(q),
          grab: (q) => this.grabbed?.(q),
          hit: (v, q) => this.hit?.(v, q),
          put: (sl, api) => this.put?.(sl, t, api),
        },
      });
    t.piece = {
      kind,
      P: Q,
      h,
      rect: Q.length === 4 && Math.abs(area(Q) - (Math.max(...X) - Math.min(...X)) * (Math.max(...Z) - Math.min(...Z))) < 2e-5,
      opts: o,
      born: this.n++,
    };
    this.all.add(t);
    this.trim(t);
    return t;
  }
  drop(t) {
    this.all.delete(t);
    t.remove();
  }
  trim(keep) {
    if (this.all.size <= this.max) return;
    const l = [...this.all].filter((t) => t !== keep && t.ready && !t.held && !t.slot).sort((a, b) => area(a.piece.P) - area(b.piece.P));
    if (l[0]) this.drop(l[0]);
  }
  /** Outline of a piece in a frame { x, z, r } (what lies flat, whichever way up), with its under and upper side. */
  seen(t, f) {
    const B = t.body,
      a = B?.ax;
    if (!a) return null;
    if (Math.abs(a[1].y) < 0.96 && !(t.piece.rect && (Math.abs(a[0].y) > 0.96 || Math.abs(a[2].y) > 0.96))) return null;
    const c = Math.cos(f.r),
      s = Math.sin(f.r),
      pts = [],
      H2 = t.piece.h / 2;
    let lo = 1e9,
      hi = -1e9;
    for (const p of t.piece.P)
      for (const k of [-H2, H2]) {
        tmp.copy(B.p).addScaledVector(a[0], p[0]).addScaledVector(a[1], k).addScaledVector(a[2], p[1]);
        lo = Math.min(lo, tmp.y);
        hi = Math.max(hi, tmp.y);
        const dx = tmp.x - f.x,
          dz = tmp.z - f.z;
        pts.push([dx * c - dz * s, dx * s + dz * c]);
      }
    return { P: hull(pts), lo, hi };
  }
  /** Cuts one piece along the line through [x, z] with direction angle a (0 = along z) in the frame f. Returns the new pieces. */
  cut(t, f, x, z, a = 0, gap = 0.003) {
    const q = this.seen(t, f);
    if (!q) return null;
    const n = [Math.cos(a), -Math.sin(a)],
      A = side(q.P, [x, z], n),
      B = side(q.P, [x, z], [-n[0], -n[1]]);
    if (A.length < 3 || B.length < 3 || area(A) < 1e-5 || area(B) < 1e-5) return null;
    const { kind, opts } = t.piece,
      h = q.hi - q.lo,
      out = [];
    this.drop(t);
    for (const [P, s] of [
      [A, 1],
      [B, -1],
    ]) {
      if (area(P) < 6e-5) continue;
      const c = Math.cos(f.r),
        e = Math.sin(f.r),
        dx = n[0] * s * gap,
        dz = n[1] * s * gap;
      out.push(this.add(kind, P, h, f.x + dx * c + dz * e, q.lo + 0.0015, f.z - dx * e + dz * c, f.r, opts));
    }
    return out;
  }
}

/** Mat, ruler that slides across it, penknife that runs along the ruler. f = frame { x, z, r } of the middle of the mat, y = its top in the world, w wide, d deep. */
export function cutter(ctx, { group, mat, metal, P: props, pieces, f, y, w = 0.6, d = 0.42, say = {}, steel = () => true }) {
  const c = Math.cos(f.r),
    s = Math.sin(f.r),
    gy = group.position.y,
    at = (x, h, z) => [f.x + x * c + z * s, h - gy, f.z - x * s + z * c],
    N = 30,
    L = d - 0.03,
    mesh = (b, x, h, z, r, m = mat) => {
      const q = b.mesh(m);
      q.position.set(...at(x, h, z));
      q.rotation.y = r;
      return q;
    };
  // the ruler lies on whatever is highest under it: what one sees is a child that rises
  const x0 = -w / 2 + 0.03,
    xr = w - 0.05,
    rn = new T.Group(),
    rs = props.gripruler(Math.round(d * 100 + 4) / 100).mesh(metal ?? mat),
    rp = props.gripruler(Math.round(d * 100 + 4) / 100, '#a9c23a').mesh(mat);
  rn.position.set(...at(x0, y, 0));
  rn.rotation.y = f.r;
  rn.add(rs, rp);
  group.add(rn);
  const rig = new T.Group();
  rig.position.set(...at(x0 + 0.021, y, -L / 2));
  rig.rotation.y = f.r;
  group.add(rig);
  const kn = new T.Group(),
    km = props.knife('#e9b32e').mesh(mat);
  km.position.set(0.004, 0.041, 0.079);
  km.rotation.set(-0.5, Math.PI, Math.PI / 2);
  kn.add(km);
  rig.add(kn);
  // the line that is being cut: short dark strokes that get deeper
  const kerf = new T.InstancedMesh(
      new T.PlaneGeometry(0.0016, (L / N) * 1.04).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: '#20262a', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      N,
    ),
    M = new T.Matrix4(),
    depth = new Float32Array(N);
  kerf.frustumCulled = false;
  group.add(kerf);
  let top = y,
    lift = 0,
    sharp = 1,
    cuts = 0,
    last = 0,
    lastT = 0,
    slip = 0,
    fast = 0,
    on = false,
    stroke = false,
    crumbN = 0,
    t = 0,
    clk = 0;
  const crumbs = new T.InstancedMesh(
    new T.BoxGeometry(0.004, 0.003, 0.004),
    new T.MeshStandardMaterial({ roughness: 0.9 }),
    LOW ? 40 : 160,
  );
  crumbs.count = 0;
  crumbs.frustumCulled = false;
  group.add(crumbs);
  const under = () => {
    const x = x0 + ruler.value + 0.021,
      out = [];
    for (const q of pieces.all) {
      if (
        !q.ready ||
        q.held ||
        !q.body ||
        Math.hypot(q.body.p.x - f.x, q.body.p.z - f.z) > w ||
        q.body.p.y < y - 0.02 ||
        q.body.p.y > y + 0.2
      )
        continue;
      const e = pieces.seen(q, f);
      if (!e || e.lo > y + 0.012) continue;
      const X = e.P.map((p) => p[0]);
      if (Math.min(...X) < x - 0.002 && Math.max(...X) > x + 0.002) out.push([q, e]);
    }
    return out;
  };
  const span = (e, x) => {
    const P2 = side(e.P, [x, 0], [1, 0]),
      z = P2.filter((p) => Math.abs(p[0] - x) < 1e-4).map((p) => p[1]);
    return z.length ? [Math.min(...z), Math.max(...z)] : null;
  };
  const draw = () => {
      const x = x0 + ruler.value + 0.021,
        U = under();
      for (let i = 0; i < N; i++) {
        const z = -L / 2 + 0.021 + (i * (L - 0.03)) / N,
          k = Math.min(1, depth[i]);
        let h = y;
        for (const [, e] of U) {
          const q = span(e, x);
          if (q && z > q[0] && z < q[1]) h = Math.max(h, e.hi);
        }
        const [a, b, g] = at(x, h + 0.0006, z);
        M.makeRotationY(f.r)
          .scale(tmp.set(k * 1.2, 1, k > 0.05 ? 1 : 0))
          .setPosition(a, b, g);
        kerf.setMatrixAt(i, M);
      }
      kerf.instanceMatrix.needsUpdate = true;
    },
    clear = () => {
      depth.fill(0);
      slip = 0;
      draw();
    };
  const crumb = (x, z, col) => {
    const i = crumbN++ % crumbs.instanceMatrix.count,
      [a, b, g] = at(x + (Math.random() - 0.4) * 0.05, y + 0.0015, z + (Math.random() - 0.5) * 0.02);
    crumbs.setMatrixAt(i, M.makeRotationY(Math.random() * 3).setPosition(a, b, g));
    crumbs.setColorAt(i, new T.Color(col));
    crumbs.count = Math.min(crumbN, crumbs.instanceMatrix.count);
    crumbs.instanceMatrix.needsUpdate = true;
    if (crumbs.instanceColor) crumbs.instanceColor.needsUpdate = true;
  };
  const ruler = ctx.slider({
    mesh: rn,
    axis: 'x',
    max: xr,
    value: xr * 0.62,
    mass: 0.6,
    catch: 0,
    friction: 9,
    rides: false,
    stuff: 'metal',
    name: 'ruler',
    verb: 'slide',
    on: {
      change: (v) => {
        const q = at(x0 + v + 0.021, 0, -L / 2);
        rig.position.x = q[0];
        rig.position.z = q[2];
        rig.updateMatrixWorld(true);
        knife.ready && knife.set(knife.value, true);
        clear();
      },
    },
  });
  const knife = ctx.slider({
    mesh: kn,
    axis: 'z',
    max: L,
    value: 0.02,
    mass: 0.25,
    catch: 0,
    friction: 14,
    rides: false,
    stuff: 'plastic',
    name: 'penknife',
    verb: 'pull to cut',
    on: {
      grab: (h) => {
        last = h.value;
        lastT = clk;
        on = stroke = true;
        fast = 0;
      },
      change: (v, h, api) => {
        const now = clk,
          dt = Math.max(0.008, now - lastT),
          dv = v - last;
        if (!h.grip || !on) {
          last = v;
          lastT = now;
          return;
        }
        if (dv > 0) {
          const x = x0 + ruler.value + 0.021,
            U = under();
          if (U.length) {
            const sp = dv / dt;
            fast = fast * 0.8 + sp * 0.2;
            const k = clamp(1.5 - fast * 0.9, 0.22, 1.15) * sharp;
            let any = false;
            for (let i = 0; i < N; i++) {
              const z = 0.021 + (i * (L - 0.03)) / N;
              if (z <= last || z > v) continue;
              for (const [q] of U) {
                const e = pieces.seen(q, f),
                  r = span(e, x),
                  zz = -L / 2 + z;
                if (r && zz > r[0] - 0.004 && zz < r[1] + 0.004) {
                  any = true;
                  depth[i] += k / LOOK[q.piece.kind][4];
                  if (q.piece.kind === 'foam' && Math.random() < 0.5) crumb(x, zz, '#bfe0ee');
                }
              }
            }
            if (any && Math.random() < 0.5) api.sfx('scrape');
            if (fast > 1.7 && !slip && any) {
              slip = (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.09);
              api.sfx('zap');
              say.slip?.(api, fast);
            }
          }
        }
        last = v;
        lastT = now;
        draw();
      },
      rest: (v, h, api) => {
        on = false;
        if (stroke) {
          stroke = false;
          finish(api);
        }
        if (v > L * 0.35) h.move(0.02);
      },
    },
  });
  function finish(api) {
    const x = x0 + ruler.value + 0.021,
      U = under();
    let done = 0,
      tried = false;
    for (const [q, e] of U) {
      const r = span(e, x);
      if (!r) continue;
      let min = 9,
        n = 0;
      for (let i = 0; i < N; i++) {
        const z = -L / 2 + 0.021 + (i * (L - 0.03)) / N;
        if (z > r[0] + 0.006 && z < r[1] - 0.006) {
          min = Math.min(min, depth[i]);
          n++;
          if (depth[i] > 0.05) tried = true;
        }
      }
      if (n && min >= 0.92) {
        const out = pieces.cut(q, f, x, 0, slip || (steel() ? 0 : (Math.random() - 0.5) * 0.12));
        if (out) done++;
      }
    }
    if (done) {
      cuts++;
      sharp = Math.max(0.42, sharp - 0.045);
      clear();
      api.sfx('snap');
      say.cut?.(api, cuts, sharp, !!slip);
    } else if (tried) say.shallow?.(api, sharp);
  }
  ctx.update((dt) => {
    clk += dt;
    if (!group.visible || (t += dt) < 0.12) return;
    t = 0;
    if (!ruler.ready) return;
    let h = y;
    if (!ruler.grip || lift > 0) for (const [, e] of under()) h = Math.max(h, e.hi);
    if (Math.abs(h - top) > 0.0005) {
      top = h;
      const d = top - y;
      for (const m of [rs, rp]) m.position.y = d;
      rig.position.y = top - gy;
      ruler.box.min.y = d - 0.004;
      ruler.box.max.y = d + 0.03;
      rig.updateMatrixWorld(true);
      rn.updateMatrixWorld(true);
      knife.set(knife.value, true);
      draw();
    }
    const st = steel();
    rs.visible = st;
    rp.visible = !st;
  });
  return {
    ruler,
    knife,
    under,
    clear,
    sweep() {
      const n = crumbs.count;
      crumbs.count = 0;
      crumbN = 0;
      return n;
    },
    get crumbs() {
      return crumbs.count;
    },
    get sharp() {
      return sharp;
    },
    set sharp(v) {
      sharp = v;
    },
    get cuts() {
      return cuts;
    },
  };
}

/** A base board that pieces are glued to: hold the glue bottle over it, put the piece on the drop. What sticks travels with the board. */
export function gluing(ctx, { mat, mesh, at, r = 0, size, pieces, bottle, on = {} }) {
  const blobs = [],
    parts = [],
    blobM = new T.MeshStandardMaterial({ color: '#fbfaf4', roughness: 0.25 }),
    bg = new T.SphereGeometry(0.006, LOW ? 8 : 18, LOW ? 5 : 10).scale(1, 0.38, 1),
    L = V(),
    Q = new T.Quaternion();
  let hover = 0,
    busy = false;
  const base = ctx.thing({
      mesh,
      at,
      r,
      size,
      mass: 0.6,
      kind: 'base',
      name: 'your model',
      stuff: 'wood',
      stays: true,
      on: {
        grab: () => solids(false),
        rest: () => solids(true),
        put: (s, api) => {
          solids(true);
          on.put?.(s, api);
        },
        drop: () => solids(true),
      },
    }),
    node = () => base.node ?? mesh;
  const solids = (up) => {
    for (const p of parts) {
      if (!up) {
        ctx.moveSolid(p.s, null);
        continue;
      }
      const n = node();
      n.updateWorldMatrix(true, false);
      const w = p.P.map((q) => {
        L.set(q[0], p.y0, q[1]).applyMatrix4(n.matrixWorld);
        return [L.x, L.z];
      });
      p.s.y0 = L.y;
      p.s.y1 = L.y + p.h;
      ctx.moveSolid(p.s, w);
    }
  };
  const topAt = (x, z) => {
    let y = size[1];
    for (const p of parts) {
      let i = false;
      for (let k = 0, j = p.P.length - 1; k < p.P.length; j = k++) {
        const [a, b] = p.P[k],
          [c, d] = p.P[j];
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) i = !i;
      }
      if (i) y = Math.max(y, p.y0 + p.h);
    }
    return (Math.abs(x) < size[0] / 2 && Math.abs(z) < size[2] / 2) || y > size[1] ? y : null;
  };
  const blob = (x, z, api) => {
    const y = topAt(x, z);
    if (y === null || blobs.some((b) => Math.hypot(b.x - x, b.z - z) < 0.014 && Math.abs(b.y - y) < 0.004)) return false;
    const m = new T.Mesh(bg, blobM);
    m.position.set(x, y, z);
    m.scale.setScalar(0.8 + Math.random() * 0.5);
    m.userData.hull = true;
    node().add(m);
    blobs.push({ x, y, z, m });
    if (blobs.length > 24) {
      const o = blobs.shift();
      o.m.removeFromParent();
    }
    api?.sfx('pour');
    return true;
  };
  function stick(t, api) {
    if (busy || !t.ready || t.held || t.gone || !t.piece || base.held) return false;
    const n = node();
    n.updateWorldMatrix(true, false);
    const inv = n.matrixWorld.clone().invert(),
      e = new T.Euler().setFromQuaternion(n.getWorldQuaternion(Q), 'YXZ'),
      P0 = V().setFromMatrixPosition(n.matrixWorld),
      q = pieces.seen(t, { x: P0.x, z: P0.z, r: e.y });
    if (!q) return false;
    const y = q.lo - P0.y,
      X = q.P.map((p) => p[0]),
      Z = q.P.map((p) => p[1]),
      hit = blobs.filter(
        (b) => Math.abs(b.y - y) < 0.012 && b.x > Math.min(...X) && b.x < Math.max(...X) && b.z > Math.min(...Z) && b.z < Math.max(...Z),
      );
    if (!hit.length) return false;
    const m = t.node;
    m.updateWorldMatrix(true, false);
    const w = new T.Mesh(m.geometry, m.material);
    w.applyMatrix4(inv.multiply(m.matrixWorld));
    w.castShadow = w.receiveShadow = true;
    pieces.all.delete(t);
    t.remove();
    n.add(w);
    for (const b of hit) {
      b.m.removeFromParent();
      blobs.splice(blobs.indexOf(b), 1);
    }
    const p = {
      P: q.P,
      y0: y,
      h: q.hi - q.lo,
      mesh: w,
      s: ctx.solid(
        [
          [0, 0],
          [0.01, 0],
          [0, 0.01],
        ],
        0,
        0.01,
        false,
      ),
      kind: t.piece.kind,
    };
    parts.push(p);
    solids(true);
    on.stuck?.(p, parts, api);
    return true;
  }
  pieces.rested = (t) => setTimeout(() => stick(t, ctx.hands?.api ?? on.api?.()), 260);
  ctx.update((dt) => {
    const g = bottle();
    if (!g?.ready || !g.held || !base.ready || base.held) {
      hover = 0;
      return;
    }
    const n = node(),
      B = g.body;
    L.set(B.p.x, B.p.y - B.up, B.p.z).applyMatrix4(n.matrixWorld.clone().invert());
    const y = topAt(L.x, L.z);
    if (y === null || L.y < y - 0.03 || L.y > y + 0.26 || B.v.lengthSq() > 0.12) {
      hover = 0;
      return;
    }
    if ((hover += dt) > 0.32) {
      hover = 0.12;
      blob(L.x, L.z, on.api?.());
    }
  });
  return {
    base,
    parts,
    blobs,
    blob,
    get height() {
      return parts.reduce((a, p) => Math.max(a, p.y0 + p.h), 0);
    },
    clear() {
      for (const p of parts) {
        p.mesh.removeFromParent();
        ctx.moveSolid(p.s, []);
      }
      parts.length = 0;
      for (const b of blobs) b.m.removeFromParent();
      blobs.length = 0;
    },
    stick,
  };
}
