// Who and what is around: people, cats, the light beam and the ring that show the way; ctx.eye and ctx.warp for places.
import * as T from '../engine/three.module.min.js';
import { U } from '../engine/kit.js';
import { M } from './state.js';
import { cat } from './week.js';
import { scene, ctx } from './stage.js';
import { P, unlimp } from './leme.js';

// somebody who stays around: only those close by get a body
const folk = [],
  gather = () => {
    for (let i = folk.length; i < ctx.people.length; i++) {
      const o = ctx.people[i],
        f = { o, x: o.at[0], y: o.at[1], z: o.at[2], h: o.h ?? 0, p: null, i, t: Math.random() * 9, k: 0, dir: 1, stop: 0 };
      o.body = f;
      folk.push(f);
    }
  };
gather();
ctx.eye = {
  get yaw() {
    return M.yaw;
  },
  set yaw(v) {
    M.yaw = v;
    M.dragT = 0;
  },
  get pitch() {
    return M.pitch;
  },
  set pitch(v) {
    M.pitch = v;
  },
};
ctx.warp = (q) => {
  unlimp();
  P.x = q.x;
  P.y = q.y;
  P.z = q.z;
  P.h = M.yaw = q.h ?? P.h;
  P.v = 0;
  M.at.set(P.x, P.y + 1.6, P.z);
  M.lightT = 0;
};
const CATS = (
  ctx.cats ?? [
    [4, 0, 22],
    [-66, 0, 22],
    [92, 0, -96],
  ]
).map(([x, y, z], i) => {
  const m = ctx.makeCat?.(i) ?? cat(['#d99a55', '#33363a', '#e9e3d6'][i % 3], ['#b9713a', '#24272a', '#8b7d6d'][i % 3]);
  m.position.set(x, y + 0.05, z);
  m.scale.setScalar(1.15);
  m.userData.live = true;
  scene.add(m);
  return { m, x, y, z };
});
// what stands where the tracked task is
const beam = new T.Mesh(
  new T.CylinderGeometry(0.75, 0.75, 7, 28, 1, true),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uTime: U.time },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 u;uniform float uTime;void main(){float a=pow(1.-u.y,2.2)*(.6+.18*sin(uTime*3.-u.y*9.));gl_FragColor=vec4(vec3(1.,.5,.28)*a,a);}',
  }),
);
beam.position.y = 3.5;
scene.add(beam);
const ring = new T.Mesh(
  new T.RingGeometry(0.85, 1.05, 40),
  new T.MeshBasicMaterial({ color: '#ff8a5c', transparent: true, opacity: 0.9, depthWrite: false }),
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.13;
scene.add(ring);

export { folk, gather, CATS, beam, ring };
