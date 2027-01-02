// A body without a will: 13 points held together by sticks, dragged down by gravity, stopped by floors and walls. Works on the bodies of people_old.js (they give their bones).
//   p.limp = limp(p, { v: [x, y, z], spin }, ctx)   from the pose of this moment; people_old.js calls p.limp.step(dt) instead of posing
//   p.limp = null; p.rise = 0.7                      gets up from where he lies
// While it runs, p.g stands under the hips and faces the way he will face when he gets up.
import * as T from '../engine/three.module.min.js';
const V = () => new T.Vector3(),
  { hypot, max, min, abs } = Math,
  HZ = 1 / 90,
  G = 15,
  HEAD = 0.13;
//             hips    shoulders head elbows    wrists      knees     ankles
const NAMES = ['t0', 't1', 'u0', 'u1', 'head', 'e0', 'e1', 'h0', 'h1', 'k0', 'k1', 'f0', 'f1'],
  R = [0.11, 0.11, 0.1, 0.1, 0.12, 0.06, 0.06, 0.085, 0.085, 0.065, 0.065, 0.075, 0.075];
const STICKS = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
  [0, 3],
  [1, 2],
  [2, 4],
  [3, 4],
  [2, 5],
  [5, 7],
  [3, 6],
  [6, 8],
  [0, 9],
  [9, 11],
  [1, 10],
  [10, 12],
];
/** Never closer than this: chin and hips, wrists and shoulders, ankles and hips, knees, ankles. */ const APART = [
  [4, 0, 0.5],
  [4, 1, 0.5],
  [11, 4, 0.5],
  [12, 4, 0.5],
  [9, 2, 0.34],
  [10, 3, 0.34],
  [7, 2, 0.2],
  [8, 3, 0.2],
  [11, 0, 0.32],
  [12, 1, 0.32],
  [9, 10, 0.13],
  [11, 12, 0.13],
  [7, 8, 0.12],
  [5, 0, 0.2],
  [6, 1, 0.2],
];
const a = V(),
  b = V(),
  c = V(),
  x = V(),
  y = V(),
  z = V(),
  dir = V(),
  DOWN = new T.Vector3(0, -1, 0),
  UP = new T.Vector3(0, 1, 0),
  m = new T.Matrix4(),
  inv = new T.Matrix4(),
  qs = new T.Quaternion(),
  qc = new T.Quaternion(),
  qa = new T.Quaternion(),
  qb = new T.Quaternion(),
  qi = new T.Quaternion();
export function limp(p, { v = [0, 0, 0], spin = 0 } = {}, ctx) {
  const B = p.bones,
    K = p.g.scale.x;
  p.g.updateMatrixWorld(true);
  const P = NAMES.map((n) => (n === 'head' ? B.head.localToWorld(V().set(0, HEAD, 0.02)) : B[n].getWorldPosition(V()))),
    O = P.map((q) => q.clone()),
    len = STICKS.map(([i, j]) => P[i].distanceTo(P[j])),
    gy = P.map(() => 0);
  const hipY = P[0].y;
  P.forEach((q, i) => {
    const up = max(0, min(1.3, 0.35 + (q.y - hipY + 0.85) * 0.62)); // the push lands high: the feet stay behind, he topples
    O[i].x -= v[0] * up * HZ;
    O[i].y -= v[1] * HZ;
    O[i].z -= v[2] * up * HZ;
    const s = spin * (i % 2 ? 1 : -1) * HZ * (i < 2 ? 0.4 : 1);
    O[i].x -= Math.cos(p.g.rotation.y) * 0 + Math.sin(p.g.rotation.y) * s;
    O[i].z -= Math.cos(p.g.rotation.y) * s;
    O[i].x += (Math.random() - 0.5) * 0.004;
    O[i].z += (Math.random() - 0.5) * 0.004;
  });
  // loose limbs: the arms fly up and trail behind, one knee gives way first
  {
    const w = hypot(v[0], v[2]),
      fx = w > 0.1 ? v[0] / w : 0,
      fz = w > 0.1 ? v[2] / w : 0,
      big = min(1.4, 0.4 + w / 6),
      one = Math.random() < 0.5 ? 0 : 1,
      kick = (i, x, y, z) => {
        O[i].x -= x * HZ;
        O[i].y -= y * HZ;
        O[i].z -= z * HZ;
      },
      sx = P[1].x - P[0].x,
      sz = P[1].z - P[0].z,
      sl = hypot(sx, sz) || 1;
    for (const j of [0, 1]) {
      const s = j ? 1 : -1,
        r = 0.7 + Math.random() * 0.6;
      kick(5 + j, (((s * sx) / sl) * 1.6 - fx * 1.2) * big * r, 1.6 * big * r, (((s * sz) / sl) * 1.6 - fz * 1.2) * big * r);
      kick(7 + j, (((s * sx) / sl) * 2.2 - fx * 3) * big * r, 3.4 * big * r, (((s * sz) / sl) * 2.2 - fz * 3) * big * r);
      const h = p.g.rotation.y,
        k = (j === one ? 2.6 : 0.9) * big;
      kick(9 + j, Math.sin(h) * k, 0.9 * k, Math.cos(h) * k);
    }
  }
  let left = 0,
    rest = 0;
  const me = {
    t: 0,
    calm: false,
    speed: 0,
    hit: 0,
    top: max(P[0].y, P[1].y),
    landed: false,
    points: P,
    /** Another kick while he is down. */ kick(w) {
      P.forEach((q, i) => {
        O[i].x -= w[0] * HZ;
        O[i].y -= w[1] * HZ;
        O[i].z -= w[2] * HZ;
      });
      this.calm = false;
      rest = 0;
    },
    step(dt) {
      dt = min(dt, 0.1);
      me.t += dt;
      left = min(left + dt, 0.1);
      me.hit = 0;
      for (let i = 0; i < P.length; i++) {
        const q = P[i],
          h = ctx.heightAt(q.x, q.z, q.y - 0.5);
        gy[i] = h > q.y + 0.1 ? ctx.heightAt(q.x, q.z, q.y - 0.75) : h;
      } // never up through a floor or a stair he is under
      while (left >= HZ) {
        left -= HZ;
        sub();
      }
      let s = 0;
      for (let i = 0; i < 5; i++) s += P[i].distanceTo(O[i]) / HZ / 5;
      me.speed = s;
      rest = s < 0.35 && me.landed ? rest + dt : 0;
      me.calm = rest > 0.25;
      pose();
    },
  };
  function sub() {
    for (let i = 0; i < P.length; i++) {
      const q = P[i],
        o = O[i],
        k = 0.996;
      a.copy(q);
      q.x += (q.x - o.x) * k;
      q.y += max(-0.28, min(6 * HZ, (q.y - o.y) * k) - G * HZ * HZ);
      q.z += (q.z - o.z) * k;
      o.copy(a);
    }
    for (let n = 0; n < 7; n++) {
      STICKS.forEach(([i, j], s) => {
        a.subVectors(P[j], P[i]);
        const d = a.length() || 1e-5,
          w = i < 4 && j >= 5 ? 0.3 : 0.5;
        a.multiplyScalar((d - len[s]) / d);
        P[i].addScaledVector(a, w);
        P[j].addScaledVector(a, w - 1);
      });
      for (const [i, j, r] of APART) {
        a.subVectors(P[j], P[i]);
        const d = a.length() || 1e-5;
        if (d < r * K) {
          a.multiplyScalar((d - r * K) / d / 2);
          P[i].add(a);
          P[j].sub(a);
        }
      }
      // knees bend forward, elbows back
      frame();
      for (const [i, j, k, s] of [
        [0, 9, 11, 1],
        [1, 10, 12, 1],
        [2, 5, 7, -1],
        [3, 6, 8, -1],
      ]) {
        b.addVectors(P[i], P[k]).multiplyScalar(0.5);
        const d = c.subVectors(P[j], b).dot(z) * s;
        if (d < 0) {
          P[j].addScaledVector(z, -d * s * 0.4);
          P[k].addScaledVector(z, d * s * 0.2);
        }
      }
      for (let i = 0; i < P.length; i++) {
        const f = gy[i] + R[i] * K;
        if (P[i].y < f) {
          O[i].y += f - P[i].y;
          P[i].y = f;
        }
      }
    }
    for (let i = 0; i < P.length; i++) {
      const q = P[i],
        o = O[i];
      if (q.y <= gy[i] + R[i] * K + 0.002) {
        const vy = q.y - o.y;
        if (vy < -0.0005) me.hit = max(me.hit, -vy / HZ);
        if (i < 5) me.landed = true;
        o.y = q.y + (vy < -0.03 ? vy * 0.3 : 0);
        const k = i < 5 ? 0.12 : 0.07;
        o.x += (q.x - o.x) * k;
        o.z += (q.z - o.z) * k;
      }
      a.copy(q);
      ctx.pushOut(q, q.y - 0.3, R[i] * K);
      if (abs(q.x - a.x) + abs(q.z - a.z) > 1e-4) {
        o.x = q.x + (q.x - o.x) * -0.25;
        o.z = q.z + (q.z - o.z) * -0.25;
      }
      if (!Number.isFinite(q.x + q.y + q.z)) {
        q.copy(P[0]);
        o.copy(q);
      }
    }
  }
  /** x, y, z: right to left, hips to shoulders, forward. */
  function frame() {
    y.addVectors(P[2], P[3]).sub(P[0]).sub(P[1]).normalize();
    x.subVectors(P[1], P[0]).add(P[3]).sub(P[2]);
    x.addScaledVector(y, -x.dot(y));
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    z.crossVectors(x, y);
  }
  function basis(q, ux, uy) {
    a.copy(ux).addScaledVector(uy, -ux.dot(uy));
    if (a.lengthSq() < 1e-6) a.copy(x);
    a.normalize();
    b.crossVectors(a, uy);
    m.makeBasis(a, uy, b);
    return q.setFromRotationMatrix(m);
  }
  const turnTo = (bone, parent, base, from, to, out) => {
    dir.subVectors(to, from).normalize();
    qi.copy(base).invert();
    dir.applyQuaternion(qi);
    qa.setFromUnitVectors(DOWN, dir);
    out.copy(base).multiply(qa);
    bone.quaternion.copy(qi.copy(parent).invert().multiply(out));
    return out;
  };
  function pose() {
    frame();
    const g = p.g,
      mx = (P[0].x + P[1].x) / 2,
      mz = (P[0].z + P[1].z) / 2,
      my = (P[0].y + P[1].y) / 2,
      ground = (gy[0] + gy[1]) / 2,
      hx = z.x - y.x * z.y,
      hz = z.z - y.z * z.y;
    if (hypot(hx, hz) > 0.3) g.rotation.y = Math.atan2(hx, hz);
    g.position.set(mx, max(ground, my - 1.0 * K) + 0.03, mz);
    g.updateMatrix();
    g.matrixWorld.copy(g.matrix);
    inv.copy(g.matrixWorld).invert();
    const root = qb.copy(g.quaternion),
      sh = [P[2], P[3]];
    basis(qs, c.subVectors(P[1], P[0]).normalize().clone(), y);
    B.spine.quaternion.copy(root).invert().multiply(qs);
    B.spine.position
      .set(mx, my, mz)
      .addScaledVector(y, 0.03 * K)
      .applyMatrix4(inv);
    basis(qc, c.subVectors(sh[1], sh[0]).normalize().clone(), y);
    B.chest.quaternion.copy(qs).invert().multiply(qc);
    B.chest.rotation.y = max(-0.6, min(0.6, B.chest.rotation.y));
    c.addVectors(sh[0], sh[1])
      .multiplyScalar(0.5)
      .addScaledVector(y, 0.1 * K);
    dir.subVectors(P[4], c).normalize().applyQuaternion(qi.copy(qc).invert());
    qa.setFromUnitVectors(UP, dir);
    const an = 2 * Math.acos(min(1, abs(qa.w)));
    if (an > 0.85) qa.slerp(qi.identity(), 1 - 0.85 / an);
    B.head.quaternion.copy(qa);
    const q1 = new T.Quaternion(),
      q2 = new T.Quaternion();
    for (const j of [0, 1]) {
      turnTo(B['u' + j], qc, qc, P[2 + j], P[5 + j], q1);
      turnTo(B['e' + j], q1, q1, P[5 + j], P[7 + j], q2);
      B['h' + j].rotation.set(0.15, 0, 0);
      B['t' + j].position.copy(P[j]).applyMatrix4(inv);
      turnTo(B['t' + j], root, qs, P[j], P[9 + j], q1);
      turnTo(B['k' + j], q1, q1, P[9 + j], P[11 + j], q2);
      B['f' + j].rotation.set(0.35, 0, 0);
    }
  }
  return me;
}
