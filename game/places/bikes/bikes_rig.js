// Puts the targets of anim_bike.js on a body: any figure whose bones are called spine chest head u e h (arm) t k f (leg), with or without hips, neck, half-way bones and fingers. Zero rotation = arms hanging, palms in, legs straight.
// put(person, pose, matrix, w): call it after person.step(). matrix: the space of the pose in the world. w 0..1 blends with what step() did.
import * as T from '../../engine/three.module.min.js';
const V = () => new T.Vector3(),
  Q = () => new T.Quaternion(),
  { min, max, acos, sqrt } = Math,
  clamp = (v, a, b) => min(b, max(a, v));
const mq = Q(),
  gq = Q(),
  gi = Q(),
  hq = Q(),
  q1 = Q(),
  q2 = Q(),
  q3 = Q(),
  pq = Q(),
  m1 = new T.Matrix4(),
  gm = new T.Matrix4(),
  e1 = new T.Euler(),
  S = V(),
  E = V(),
  H = V(),
  to = V(),
  d = V(),
  pole = V(),
  X = V(),
  Y = V(),
  Z = V(),
  a1 = V(),
  a2 = V(),
  mid = V(),
  v1 = V(),
  sc = V(),
  Yup = new T.Vector3(0, 1, 0),
  known = new WeakMap();
const put3 = (o, p) => o.set(p[0], p[1], p[2]),
  turned = (q, r, order = 'YXZ') => q.setFromEuler(e1.set(r[0], r[1], r[2], order)),
  wpos = (b, o) => o.setFromMatrixPosition(b.matrixWorld);
function bonesOf(me) {
  let k = known.get(me);
  if (k && k.n === me.g.children.length) return k;
  const B = {};
  me.g.traverse((n) => {
    if (n.isBone && !n.name.startsWith('bike_')) B[n.name] ??= n;
  });
  if (!B.t0 || !B.u0 || !B.spine) return null;
  const L = Object.keys(B).filter((n) => /^(hips|spine|chest|neck|head|[cuvewhtkfog][01]|(ix|mr|pk|th)[AB][01]|bag)$/.test(n));
  k = { B, L: L.map((n) => B[n]), n: me.g.children.length, q: L.map(Q), p: L.map(V), rest: null };
  known.set(me, k);
  return k;
}
const upd = (b) => {
  b.updateMatrix();
  b.updateWorldMatrix(false, false);
};
/** Sets a bone's world rotation. */
const face = (b, q) => {
  b.parent.getWorldQuaternion(pq);
  b.quaternion.copy(pq.invert().multiply(q));
  upd(b);
};
const basis = (x, y, z) => {
  m1.makeBasis(x, y, z);
  return q1.setFromRotationMatrix(m1);
};
/** Two bones to a point. hinge: +1 knee (bends back), -1 elbow (bends forward). pole: where the joint points. */
function two(b1, half, b2, b3, sign, w) {
  wpos(b1, S);
  upd(b1);
  if (half) {
    half.quaternion.identity();
    upd(half);
  }
  upd(b2);
  upd(b3);
  const l1 = S.distanceTo(wpos(b2, E)),
    l2 = E.distanceTo(wpos(b3, H));
  d.subVectors(to, S);
  const D = clamp(d.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.9985);
  d.normalize();
  pole.addScaledVector(d, -pole.dot(d));
  if (pole.lengthSq() < 1e-6) pole.set(0.1, 0, 1);
  pole.normalize();
  const c = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1);
  a1.copy(d)
    .multiplyScalar(c)
    .addScaledVector(pole, sqrt(1 - c * c));
  a2.copy(d).multiplyScalar(D).addScaledVector(a1, -l1).normalize();
  Y.copy(a1).negate();
  Z.copy(pole)
    .multiplyScalar(sign)
    .addScaledVector(Y, -Y.dot(pole) * sign)
    .normalize();
  X.crossVectors(Y, Z).normalize();
  Z.crossVectors(X, Y);
  face(b1, basis(X, Y, Z));
  if (half) upd(half);
  b2.quaternion.setFromAxisAngle(v1.set(1, 0, 0), sign * acos(clamp(a1.dot(a2), -1, 1)));
  upd(b2);
  void w;
}

export function put(me, P, M, w = 1) {
  if (w <= 0.001) return false;
  const K = bonesOf(me);
  if (!K) return false;
  const { B } = K,
    g = me.g;
  g.updateWorldMatrix(true, true);
  g.getWorldQuaternion(gq);
  gi.copy(gq).invert();
  g.getWorldScale(sc);
  K.L.forEach((b, i) => {
    K.q[i].copy(b.quaternion);
    K.p[i].copy(b.position);
  });
  M.decompose(mid, mq, v1);
  void mid;
  gm.copy(g.matrixWorld).invert();
  const size = (B.t0.getWorldPosition(E).distanceTo(B.k0.getWorldPosition(H)) + H.distanceTo(B.f0.getWorldPosition(v1))) / 0.815,
    hipBone = B.hips ?? null;
  K.size = size;
  // ---- the pelvis, the back, the head
  if (P.hips) {
    hq.copy(mq).multiply(turned(q1, P.rot, 'ZYX'));
    put3(to, P.hips).applyMatrix4(M);
    if (hipBone) {
      a1.copy(B.t0.position).add(B.t1.position).multiplyScalar(0.5);
      hipBone.quaternion.copy(q2.copy(gi).multiply(hq));
      hipBone.position.copy(to.applyMatrix4(gm)).sub(a1.applyQuaternion(hipBone.quaternion).multiply(hipBone.scale));
    } else {
      a1.copy(B.t0.position).add(B.t1.position).multiplyScalar(0.5);
      K.up ??= B.spine.position.clone().sub(a1);
      K.side ??= [B.t0.position.clone().sub(a1), B.t1.position.clone().sub(a1)];
      q2.copy(gi).multiply(hq);
      to.applyMatrix4(gm);
      B.spine.position.copy(K.up).applyQuaternion(q2).add(to);
      for (const j of [0, 1]) B['t' + j].position.copy(K.side[j]).applyQuaternion(q2).add(to);
    }
    B.spine.quaternion.copy(turned(q1, P.spine));
    if (!hipBone) B.spine.quaternion.premultiply(q2);
    B.chest.quaternion.copy(turned(q1, P.chest));
    for (const j of [0, 1]) if (B['c' + j]) B['c' + j].quaternion.identity();
  } else {
    if (P.spine) B.spine.quaternion.multiply(turned(q1, P.spine));
    if (P.chest) B.chest.quaternion.multiply(turned(q1, P.chest));
  }
  g.updateMatrixWorld(true);
  if (P.hands && P.hips && P.head)
    for (let n = 0; n < 3; n++) {
      let over = 0;
      for (const j of [0, 1]) {
        const h = P.hands[j];
        if (!h || h.w < 0.6) continue;
        put3(to, h.p).applyMatrix4(M);
        wpos(B['u' + j], S);
        wpos(B['e' + j], E);
        wpos(B['h' + j], H);
        over = max(over, S.distanceTo(to) - 0.055 * size - (S.distanceTo(E) + E.distanceTo(H)) * 0.965);
      }
      if (over < 0.002) break;
      const a = min(0.3, over * 1.6);
      B.spine.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), a * 0.6));
      B.chest.quaternion.multiply(q1.setFromAxisAngle(v1, a * 0.4));
      B.spine.updateMatrixWorld(true);
      for (const j of [0, 1])
        if (B['c' + j]) {
          const o = j ? 1 : -1;
          B['c' + j].quaternion.setFromAxisAngle(v1.set(0, 1, 0), -o * min(0.3, over * 2));
          B['c' + j].updateMatrixWorld(true);
        }
    } // the shoulders come forward until both hands are where they belong
  if (P.head) {
    q2.copy(mq).multiply(turned(q1, P.head, 'ZYX'));
    if (B.neck) {
      B.chest.getWorldQuaternion(q3).slerp(q2, 0.5);
      face(B.neck, q3);
    }
    face(B.head, q2);
  } else if (P.headIn) {
    if (B.neck) B.neck.quaternion.setFromAxisAngle(v1.set(1, 0, 0), P.headIn * 0.5);
    B.head.quaternion.setFromAxisAngle(v1.set(1, 0, 0), P.headIn);
  }
  if (B.bag && (P.hips || P.spine)) {
    B.chest.getWorldQuaternion(q3);
    e1.setFromQuaternion(q3, 'YXZ');
    q2.setFromEuler(e1.set(e1.x * 0.3, e1.y, e1.z * 0.3, 'YXZ'));
    face(B.bag, q2);
  } // a bag hangs down
  // ---- legs: the ball of the foot goes where it belongs, the ankle follows
  if (P.feet)
    for (const j of [0, 1]) {
      const f = P.feet[j],
        F = B['f' + j],
        O = B['o' + j];
      hq.copy(mq).multiply(turned(q1, [f.pitch, f.yaw, 0]));
      const low = O ? 0 : 0.075 * size;
      put3(to, f.p).applyMatrix4(M);
      if (O) {
        v1.copy(O.position).multiply(sc);
        v1.y -= K.sole ??= max(0.012, 0.022 * size);
      } else v1.set(0, -low, 0.115 * size);
      to.sub(v1.applyQuaternion(hq));
      put3(pole, f.knee).applyQuaternion(mq);
      two(B['t' + j], null, B['k' + j], F, 1);
      face(F, hq);
      if (O) O.quaternion.setFromAxisAngle(v1.set(1, 0, 0), f.p[1] < 0.02 ? -clamp(f.pitch, 0, 0.7) : -clamp(f.pitch, 0, 1) * 0.12);
    }
  // ---- arms: the palm closes round it
  if (P.hands)
    for (const j of [0, 1]) {
      const h = P.hands[j];
      if (!h || h.w <= 0.001) continue;
      const o = j ? 1 : -1,
        Hn = B['h' + j];
      put3(Z, h.a).normalize();
      put3(Y, h.f);
      Y.addScaledVector(Z, -Y.dot(Z)).normalize().negate();
      X.crossVectors(Y, Z).normalize();
      hq.setFromRotationMatrix(m1.makeBasis(X, Y, Z)).premultiply(mq); // x of the hand: the palm of the right hand looks along +x, of the left along -x
      to.set(-o * -1 * (h.r + 0.021) * size, 0.078 * size, -0.004);
      to.x = (j ? 1 : -1) * (h.r + 0.021) * size;
      to.applyQuaternion(hq);
      a1.copy(put3(v1, h.p).applyMatrix4(M));
      to.add(a1);
      B.chest.getWorldQuaternion(q3);
      if (P.hips) pole.set(o * 0.46, -0.95, -0.38).applyQuaternion(q3);
      else pole.set(o * 0.55, -0.6, -0.8).applyQuaternion(gq);
      two(B['u' + j], B['v' + j], B['e' + j], Hn, -1);
      if (B['w' + j]) {
        B['w' + j].quaternion.identity();
        upd(B['w' + j]);
      }
      face(Hn, hq);
      const curl = P.curl?.[j] ?? 1.2;
      if (B['g' + j]) B['g' + j].rotation.set(0, 0, -o * curl);
      for (const n of ['ix', 'mr', 'pk'])
        for (const s of ['A', 'B']) {
          const b = B[n + s + j];
          if (b) b.rotation.set(0, 0, -o * curl * (s === 'A' ? 0.95 : 1.15));
        }
    }
  // ---- blend with what the body was doing
  if (w < 1)
    K.L.forEach((b, i) => {
      b.quaternion.slerpQuaternions(K.q[i], q1.copy(b.quaternion), w);
      b.position.lerpVectors(K.p[i], v1.copy(b.position), w);
    });
  if (P.hands && !(P.hips && P.head)) void 0;
  g.updateMatrixWorld(true);
  return true;
}
/** Length of the legs against an average body, once put() has seen them. */
export const sizeOf = (me) => known.get(me)?.size ?? 1;
void Yup;
