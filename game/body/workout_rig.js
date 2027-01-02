// Puts a pose of anim_workout.js on a body, after person.step(). Own arithmetic, no world matrices.
import * as T from '../engine/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  { min, max, acos, sqrt, abs, sin, cos, hypot } = Math,
  clamp = (v, a, b) => min(b, max(a, v));
const e0 = new T.Euler(),
  m0 = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V(),
  d = V(),
  pole = V(),
  a1 = V(),
  a2 = V(),
  to = V(),
  S = V(),
  E = V(),
  tmp = V(),
  qh = Q(),
  qs = Q(),
  qc = Q(),
  qb = Q(),
  qa = Q(),
  qf = Q(),
  q1 = Q(),
  q2 = Q(),
  ph = V(),
  ps = V(),
  pc = V(),
  pb = V(),
  UX = V(1, 0, 0),
  UY = V(0, 1, 0),
  known = new WeakMap(),
  FLAT = [-0.17, -0.16, -0.12];
const NAMES = /^(hips|spine|chest|neck|head|eye[01]|[cuvewhgtkfo][01]|(ix|mr|pk|th)[AB][01])$/,
  eul = (q, r) => q.setFromEuler(e0.set(r[0], r[1], r[2])),
  put = (v, a) => v.set(a[0], a[1], a[2]);
/** Bones and measures of a person. null while the body is still being made. */
export function measure(me) {
  if (me.ready === false) return null;
  let K = known.get(me);
  if (K) return K;
  const B = {};
  if (me.bones) Object.assign(B, me.bones);
  me.g.traverse((n) => {
    if (n.isBone && NAMES.test(n.name)) B[n.name] ??= n;
  });
  if (!B.t0 || !B.u0 || !B.spine || !B.f0) return null;
  const L = Object.keys(B).filter((n) => NAMES.test(n)),
    v = (n) => B[n]?.position ?? V(),
    arr = (p) => p.toArray(),
    mid = v('t0').clone().add(v('t1')).multiplyScalar(0.5),
    k = (v('k1').length() + v('f1').length()) / 0.815,
    body = me.made?.V,
    soft = me.made?.lift ?? 0.012,
    G = { k };
  G.spine = arr(v('spine').clone().sub(mid));
  G.chest = arr(v('chest'));
  G.c = [0, 1].map((j) => arr(B['c' + j] ? v('c' + j) : v('u' + j)));
  G.u = [0, 1].map((j) => (B['c' + j] ? arr(v('u' + j)) : [0, 0, 0]));
  G.A1 = v('v1').length() + v('e1').length();
  G.A2 = v('w1').length() + v('h1').length();
  G.T1 = v('k1').length();
  G.T2 = v('f1').length();
  G.leg = G.T1 + G.T2;
  G.hipX = abs(v('t1').x - mid.x);
  G.shX = abs(G.c[1][0] + G.u[1][0]);
  const o = B.o1 ? v('o1') : V(0, -0.062 * k, 0.118 * k);
  G.fy = -o.y;
  G.fz = o.z;
  G.sole = (body ? body.joint('o1')[1] : 0.017 * k) + soft;
  G.footX = G.hipX * 0.98;
  G.trunk = hypot(G.spine[1] + G.chest[1] + G.c[1][1] + G.u[1][1], G.spine[2] + G.chest[2] + G.c[1][2] + G.u[1][2]);
  G.elbow = 0.035 * k;
  G.wrist = 0.034 * k;
  K = { B, L, G, mid, q: L.map(Q), p: L.map(() => V()), old: !B.hips, face: null };
  known.set(me, K);
  return K;
}
/** Two bones to `to`, from S (joint) under a parent turned by qp. sign: +1 knee, -1 elbow. Leaves the world turn of the lower bone in qa. */
function two(b1, half, b2, l1, l2, qp, sign) {
  d.subVectors(to, S);
  const D = clamp(d.length(), abs(l1 - l2) + 0.01, (l1 + l2) * 0.99995);
  d.normalize();
  pole.addScaledVector(d, -pole.dot(d));
  if (pole.lengthSq() < 1e-8) pole.set(0.1, 0, 1).addScaledVector(d, -d.z);
  pole.normalize();
  const c = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1);
  a1.copy(d)
    .multiplyScalar(c)
    .addScaledVector(pole, sqrt(1 - c * c));
  a2.copy(d).multiplyScalar(D).addScaledVector(a1, -l1).normalize();
  Y.copy(a1).negate();
  Z.copy(pole).multiplyScalar(sign);
  Z.addScaledVector(Y, -Y.dot(Z)).normalize();
  X.crossVectors(Y, Z);
  m0.makeBasis(X, Y, Z);
  qa.setFromRotationMatrix(m0);
  b1.quaternion.copy(q1.copy(qp).invert()).multiply(qa);
  half?.quaternion.identity();
  b2.quaternion.setFromAxisAngle(UX, sign * acos(clamp(a1.dot(a2), -1, 1)));
  qa.multiply(b2.quaternion);
}
/** w 0..1: share of this pose over what step() did. */
export function apply(me, P, w = 1) {
  const K = measure(me);
  if (!K || w <= 0) return false;
  const { B, G } = K;
  if (w < 1)
    K.L.forEach((n, i) => {
      K.q[i].copy(B[n].quaternion);
      K.p[i].copy(B[n].position);
    });
  put(ph, P.hips);
  eul(qh, P.rot);
  eul(qs, P.spine);
  eul(qc, P.chest);
  if (K.old) {
    B.spine.position.copy(put(tmp, G.spine).applyQuaternion(qh)).add(ph);
    B.spine.quaternion.copy(qh).multiply(qs);
    for (const j of [0, 1])
      B['t' + j].position
        .set((j ? 1 : -1) * G.hipX, 0, 0)
        .applyQuaternion(qh)
        .add(ph);
  } else {
    B.hips.quaternion.copy(qh);
    B.hips.position.copy(ph).sub(tmp.copy(K.mid).applyQuaternion(qh));
    B.spine.quaternion.copy(qs);
  }
  B.chest.quaternion.copy(qc);
  ps.copy(put(tmp, G.spine).applyQuaternion(qh)).add(ph);
  qs.premultiply(qh);
  pc.copy(put(tmp, G.chest).applyQuaternion(qs)).add(ps);
  qc.premultiply(qs);
  if (B.neck) {
    eul(B.neck.quaternion, P.neck);
    eul(B.head.quaternion, P.head);
  } else B.head.quaternion.copy(eul(q1, P.neck)).multiply(eul(q2, P.head));
  for (const j of [0, 1]) B['eye' + j]?.rotation.set(P.eye[0], P.eye[1], 0);
  for (const j of [0, 1]) {
    const s = j ? 1 : -1,
      n = (q) => B[q + j];
    // leg: the toes are where they are; if the leg is too short for the pitch of the foot, the foot rolls until it fits
    S.set(s * G.hipX, 0, 0)
      .applyQuaternion(qh)
      .add(ph);
    let al = P['a' + j][0];
    const far = G.leg * 0.9999,
      foot = (a) => {
        qf.setFromEuler(e0.set(a, P['a' + j][1], 0, 'YXZ'));
        return to
          .set(0, G.fy, -G.fz)
          .applyQuaternion(qf)
          .add(put(tmp, P['b' + j]));
      };
    e0.order = 'XYZ';
    foot(al);
    let f = to.distanceTo(S) - far;
    for (let i = 0; i < 6 && f > 1e-5; i++) {
      const g = foot(al + 0.01).distanceTo(S) - far,
        h = (g - f) / 0.01;
      if (abs(h) < 1e-3) break;
      al += clamp(-f / h, -0.2, 0.2);
      f = foot(al).distanceTo(S) - far;
    }
    foot(al);
    e0.order = 'XYZ';
    put(pole, P['k' + j]);
    two(n('t'), null, n('k'), G.T1, G.T2, K.old ? q2.identity() : qh, 1);
    n('f').quaternion.copy(q1.copy(qa).invert()).multiply(qf);
    n('o')?.quaternion.setFromAxisAngle(UX, -clamp(al, 0, 1.42) * clamp(1.6 - ((P['b' + j][1] - G.sole) / G.k) * 16, 0.12, 1));
    // arm
    const cl = P['c' + j];
    qb.copy(qc);
    if (n('c')) {
      n('c').rotation.set(0, -s * cl[1], s * cl[0]);
      pb.copy(put(tmp, G.c[j]).applyQuaternion(qc)).add(pc);
      qb.multiply(n('c').quaternion);
      S.copy(put(tmp, G.u[j]).applyQuaternion(qb)).add(pb);
    } else S.copy(put(tmp, G.c[j]).applyQuaternion(qc)).add(pc);
    put(to, P['w' + j]);
    put(pole, P['e' + j]).sub(S);
    two(n('u'), n('v'), n('e'), G.A1, G.A2, qb, -1);
    n('w')?.quaternion.identity();
    put(Y, P['f' + j])
      .normalize()
      .negate();
    put(X, P['n' + j]).multiplyScalar(j ? -1 : 1);
    X.addScaledVector(Y, -X.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    m0.makeBasis(X, Y, Z);
    n('h').quaternion.copy(q1.copy(qa).invert()).multiply(q2.setFromRotationMatrix(m0));
    const c = P['curl' + j],
      z = -s;
    if (n('g') && !n('ixA')) n('g').rotation.set(0, 0, z * c[1]);
    const F = c[4] ?? 0,
      m = (a, b) => a + (b - a) * F;
    ['ix', 'mr', 'pk'].forEach((f2, i) => {
      n(f2 + 'A')?.rotation.set((i - 0.8) * 0.05, 0, z * m(c[i] * 0.9, FLAT[i] - c[i] * 0.55));
      n(f2 + 'B')?.rotation.set(0, 0, z * m(c[i] * 1.15, 0.06 + c[i] * 1.25));
    });
    n('thA')?.rotation.set(0, z * c[3] * 0.32, z * m(c[3] * 0.12, -0.52));
    n('thB')?.rotation.set(-c[3] * 0.3, 0, z * c[3] * 0.25);
  }
  if (w < 1)
    K.L.forEach((n, i) => {
      const b = B[n];
      b.quaternion.slerpQuaternions(K.q[i], q1.copy(b.quaternion), w);
      b.position.lerpVectors(K.p[i], tmp.copy(b.position), w);
    });
  const F = me.face;
  if (F)
    ['blink', 'smile', 'laugh', 'open', 'brow', 'frown'].forEach((n, i) => {
      F[n] += (P.face[i] - F[n]) * w;
    });
  return true;
}
void hypot;
void sin;
void cos;
void E;
