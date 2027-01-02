// Paper planes: they glide, lean into a slow curve, and come down somewhere. land(t, metres, fall) is called once per flight.
import * as T from '../../engine/three.module.min.js';
export function flyer(ctx, { P0, land }) {
  const up = [],
    fw = new T.Vector3(),
    q0 = new T.Quaternion(),
    m0 = new T.Matrix4(),
    O = new T.Vector3(),
    UP = new T.Vector3(0, 1, 0);
  ctx.update((dt) => {
    for (let i = up.length - 1; i >= 0; i--) {
      const t = up[i],
        B = t.body,
        f = t.fly;
      f.t += dt;
      const v = B.v,
        sp = Math.hypot(v.x, v.z);
      f.d = Math.max(f.d, Math.hypot(B.p.x - f.x, B.p.z - f.z));
      if (t.gone || t.held || (f.t > 0.25 && (B.touch > 0 || !B.awake)) || f.t > 16) {
        up.splice(i, 1);
        if (!t.gone && !t.held) {
          land(t, f.d, f.y - B.p.y);
          setTimeout(() => {
            if (!t.gone && !t.held && !t.slot && t.body.p.distanceTo(t.home.p) > 2) t.goHome();
          }, 9000);
        }
        continue;
      }
      if (sp > 0.6) {
        v.y += (9.8 * Math.min(0.9, sp * 0.24) - v.y * 0.6) * dt;
        const k = Math.exp(-dt * 0.12),
          y = Math.sin(f.t * 1.1 + t.id) * 0.35 * dt,
          c = Math.cos(y),
          s = Math.sin(y),
          a = v.x * c + v.z * s,
          b = v.z * c - v.x * s;
        v.x = a * k;
        v.z = b * k;
        fw.copy(v).normalize();
        m0.lookAt(fw, O, UP);
        q0.setFromRotationMatrix(m0);
        B.q.slerp(q0, Math.min(1, dt * 7));
        B.w.set(0, 0, 0);
      }
    }
  });
  return (t) => {
    const p = P0();
    t.fly = { x: p?.x ?? 0, y: p?.y ?? 0, z: p?.z ?? 0, t: 0, d: 0 };
    if (!up.includes(t)) up.push(t);
  };
}
export const planeOpts = {
  mass: 0.02,
  size: [0.16, 0.03, 0.25],
  kind: 'plane',
  stuff: 'paper',
  name: 'paper plane',
  drag: 0.04,
  back: 25,
  hold: { at: [-0.28, 1.38, 0.3], rot: [-0.1, 0, 0] },
};
