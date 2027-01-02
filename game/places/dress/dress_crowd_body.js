// The bodies of the crowd. Everybody is a person of people_old.js: his walk, his talk and so on are played once and kept as numbers (one row of a texture per moment),
// and the graphics card bends a light copy of the same body by them. All of them together are one draw call (a BatchedMesh), so the one who comes close can be
// swapped for the real person without anybody seeing it: the same clothes, the same place, the same moment of the same step.
import * as T from '../../engine/three.module.min.js';
import { person } from '../../body/people_old.js';
import { painted, LOW } from '../../engine/kit.js';
export const BONES = [
    'spine',
    'chest',
    'head',
    'lids',
    'mouth',
    'bag',
    'hold',
    'u0',
    'e0',
    'h0',
    'u1',
    'e1',
    'h1',
    't0',
    'k0',
    'f0',
    't1',
    'k1',
    'f1',
    'g0',
    'g1',
    'phone',
    'knife',
  ],
  NB = BONES.length;
/** The bones that move, as people_old.js names them, and the ones that come and go. */
export const MOVED = ['spine', 'chest', 'head', 'u0', 'e0', 'h0', 'u1', 'e1', 'h1', 't0', 'k0', 'f0', 't1', 'k1', 'f1'],
  SHOWN = ['bag', 'hold', 'phone'];
/** n moments; loop: round and round, else there and back; secs: how long once through; v: the speed it was made for. */
export const CLIP = {
  walk: { n: 16, loop: 1, v: 1.25 },
  hurry: { n: 16, loop: 1, v: 1.8 },
  run: { n: 16, loop: 1, v: 3.2 },
  text: { n: 16, loop: 1, v: 1.0 },
  brolly: { n: 16, loop: 1, v: 1.3 },
  shade: { n: 3, secs: 4 },
  stand: { n: 6, secs: 7 },
  talk: { n: 16, secs: 3.4 },
  phone: { n: 3, secs: 5 },
  laugh: { n: 7, loop: 1, secs: 0.698 },
  wave: { n: 7, loop: 1, secs: 0.571 },
  sit: { n: 4, secs: 6 },
  sittalk: { n: 14, secs: 3.4 },
  sitphone: { n: 3, secs: 5 },
  grass: { n: 4, secs: 6 },
  grasstalk: { n: 12, secs: 3.4 },
};
let N0 = 0;
for (const k in CLIP) {
  CLIP[k].at = N0;
  N0 += CLIP[k].n;
}
export const FRAMES = N0;
const W = 2046,
  ROW = NB * 3,
  down = new T.Vector3(0, -1, 0),
  q0 = new T.Quaternion(),
  q1 = new T.Quaternion(),
  m0 = new T.Matrix4(),
  v0 = new T.Vector3(),
  v1 = new T.Vector3();

/** A lighter copy: points that are closer together than `cell` become one. Arms, legs and body never melt into each other. */
function light(src, cell) {
  const P = src.attributes.position.array,
    N = src.attributes.normal.array,
    C = src.attributes.color.array,
    B = src.attributes.aB.array,
    I = src.index.array,
    n = P.length / 3,
    map = new Int32Array(n),
    keys = new Map(),
    acc = [],
    skip = (b) => b === 22 || b === 3 || b === 4 || b === 19 || b === 20,
    limb = (b) =>
      b >= 7 && b <= 9
        ? 1
        : b >= 10 && b <= 12
          ? 2
          : b >= 13 && b <= 15
            ? 3
            : b >= 16 && b <= 18
              ? 4
              : b === 5
                ? 5
                : b === 6
                  ? 6
                  : b === 21
                    ? 7
                    : 0;
  for (let i = 0; i < n; i++) {
    const b = B[i * 4 + 2] >= 128 ? B[i * 4] : B[i * 4 + 1];
    if (skip(b)) {
      map[i] = -1;
      continue;
    }
    const l = limb(b),
      c = b === 2 ? cell * 0.8 : l === 1 || l === 2 ? cell * 0.75 : cell,
      k =
        ((Math.floor(P[i * 3] / c + 0.5) + 40) * 90 + Math.floor(P[i * 3 + 2] / c + 0.5) + 40) * 1500 +
        Math.floor(P[i * 3 + 1] / c) +
        4 +
        l * 2e8;
    let j = keys.get(k);
    if (j === undefined) {
      j = acc.length;
      keys.set(k, j);
      acc.push({ p: [0, 0, 0], n: [0, 0, 0], c: null, k: 0, best: -9, i });
    }
    const a = acc[j];
    for (let q = 0; q < 3; q++) {
      a.p[q] += P[i * 3 + q];
      a.n[q] += N[i * 3 + q];
    }
    a.k++;
    map[i] = j;
  }
  for (const a of acc) {
    for (let q = 0; q < 3; q++) a.p[q] /= a.k;
    const l = Math.hypot(...a.n) || 1;
    for (let q = 0; q < 3; q++) a.n[q] /= l;
  }
  for (let i = 0; i < n; i++) {
    const j = map[i];
    if (j < 0) continue;
    const a = acc[j],
      d = (P[i * 3] - a.p[0]) * a.n[0] + (P[i * 3 + 1] - a.p[1]) * a.n[1] + (P[i * 3 + 2] - a.p[2]) * a.n[2];
    if (d > a.best) {
      a.best = d;
      a.i = i;
    }
  }
  const ix = [],
    seen = new Set();
  for (let t = 0; t < I.length; t += 3) {
    const a = map[I[t]],
      b = map[I[t + 1]],
      c = map[I[t + 2]];
    if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c),
      hi = Math.max(a, b, c),
      k = (lo * 4096 + (a + b + c - lo - hi)) * 4096 + hi;
    if (seen.has(k)) continue;
    seen.add(k);
    ix.push(a, b, c);
  }
  const g = new T.BufferGeometry(),
    m = acc.length,
    p = new Float32Array(m * 3),
    nn = new Float32Array(m * 3),
    cc = new Float32Array(m * 3),
    bb = new Uint8Array(m * 4);
  acc.forEach((a, j) => {
    const push = Math.max(0, a.best) * 0.6;
    for (let q = 0; q < 3; q++) {
      p[j * 3 + q] = a.p[q] + a.n[q] * push;
      nn[j * 3 + q] = a.n[q];
      cc[j * 3 + q] = C[a.i * 3 + q];
    }
    for (let q = 0; q < 4; q++) bb[j * 4 + q] = B[a.i * 4 + q];
  });
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('normal', new T.BufferAttribute(nn, 3));
  g.setAttribute('color', new T.BufferAttribute(cc, 3));
  g.setAttribute('aB', new T.BufferAttribute(bb, 4));
  g.setIndex(ix);
  return g;
}
/** The far body of people_old.js with two bones a point instead of four. */
function plain(src) {
  const g = new T.BufferGeometry(),
    S = src.attributes.skinIndex.array,
    K = src.attributes.skinWeight.array,
    n = S.length / 4,
    b = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    let a = 0,
      c = -1;
    for (let j = 1; j < 4; j++) if (K[i * 4 + j] > K[i * 4 + a]) a = j;
    for (let j = 0; j < 4; j++) if (j !== a && K[i * 4 + j] > 0 && (c < 0 || K[i * 4 + j] > K[i * 4 + c])) c = j;
    const wa = K[i * 4 + a],
      wc = c < 0 ? 0 : K[i * 4 + c];
    b[i * 4] = S[i * 4 + a];
    b[i * 4 + 1] = c < 0 ? S[i * 4 + a] : S[i * 4 + c];
    b[i * 4 + 2] = Math.round((255 * wa) / (wa + wc));
  }
  for (const k of ['position', 'normal', 'color']) g.setAttribute(k, src.attributes[k]);
  g.setAttribute('aB', new T.BufferAttribute(b, 4));
  g.setIndex(src.index);
  return g;
}
/** On the grass: three ways, by who it is. */
function floor(me, talk, t) {
  const B = me.bones,
    n = me.look.n % 3,
    y = n === 1 ? 0.125 : 0.135,
    aim = (j, a, b, foot) => {
      const s = j ? 1 : -1;
      q0.setFromUnitVectors(down, v0.set(s * a[0], a[1], a[2]).normalize());
      B['t' + j].quaternion.copy(q0);
      q1.setFromUnitVectors(down, v1.set(s * b[0], b[1], b[2]).normalize());
      B['k' + j].quaternion.copy(q0.invert().multiply(q1));
      if (foot) B['f' + j].quaternion.copy(q1.invert());
      else B['f' + j].quaternion.setFromAxisAngle(v0.set(1, 0, 0), 0.35);
    };
  const dy = y - 0.89,
    arm = (j, x, z, e) => {
      const s = j ? 1 : -1;
      B['u' + j].rotation.set(x, 0, s * z);
      B['e' + j].rotation.set(-e, s * -0.25, 0);
      B['h' + j].rotation.set(-0.1, 0, 0);
    },
    br = Math.sin(t * 1.7) * 0.012;
  B.spine.position.set(0, 0.92 + dy, 0);
  B.t0.position.set(-0.086, y, 0);
  B.t1.position.set(0.086, y, 0);
  if (n === 0) {
    aim(0, [0.72, 0.02, 0.72], [-0.92, -0.1, -0.02]);
    aim(1, [0.74, 0.02, 0.7], [-0.86, -0.1, 0.3]);
    B.spine.rotation.set(0.12, 0, 0);
    arm(0, -0.62, 0.2, 0.62);
    arm(1, -0.62, 0.2, 0.62);
  } else if (n === 1) {
    aim(0, [0.1, -0.05, 1], [0.02, -0.08, 1]);
    aim(1, [0.16, 0.34, 0.94], [0.0, -0.44, 0.9]);
    B.spine.rotation.set(-0.3, 0, 0);
    arm(0, 0.72, 0.22, 0.02);
    arm(1, 0.72, 0.22, 0.02);
  } else {
    aim(0, [0.12, 0.68, 0.74], [0.02, -0.96, 0.24], 1);
    aim(1, [0.12, 0.68, 0.74], [0.02, -0.96, 0.24], 1);
    B.spine.rotation.set(0.2, 0, 0);
    arm(0, -1.05, 0.02, 0.5);
    arm(1, -1.05, 0.02, 0.5);
  }
  B.chest.rotation.set(0.05 + br, 0.08 * Math.sin(t * 0.8), 0);
  B.head.rotation.set(n === 1 ? 0.14 : -0.08, 0.3 * Math.sin(t * 0.55), 0.03);
  if (talk) {
    const e = Math.sin(t * 1.85);
    arm(0, (n === 1 ? -0.5 : -0.7) - 0.25 * e, 0.3, 1.15 + 0.3 * Math.sin(t * 3.7));
    B.head.rotation.y = 0.35 * Math.sin(t * 0.92);
  }
  B.bag.scale.setScalar(1e-4);
  B.hold.scale.setScalar(1e-4);
  B.phone.scale.setScalar(1e-4);
}

export function makeBodies({ max, looks, near }) {
  const cap = looks,
    H = Math.ceil((cap * FRAMES * ROW) / 3 / (W / 3)) + 1,
    data = new Uint16Array(W * H * 4),
    tex = new T.DataTexture(data, W, H, T.RGBAFormat, T.HalfFloatType);
  tex.needsUpdate = true;
  const act = new Float32Array(max * 4),
    actT = new T.DataTexture(act, max, 1, T.RGBAFormat, T.FloatType);
  actT.needsUpdate = true;
  const half = T.DataUtils.toHalfFloat;
  const HEAD = `attribute vec4 aB;uniform highp sampler2D tBone;uniform highp sampler2D tAct;
void crBone(int b,int f,float w,inout vec4 r0,inout vec4 r1,inout vec4 r2){int i=(f*${NB}+b)*3,x=i%${W},y=i/${W};r0+=w*texelFetch(tBone,ivec2(x,y),0);r1+=w*texelFetch(tBone,ivec2(x+1,y),0);r2+=w*texelFetch(tBone,ivec2(x+2,y),0);}
#include <common>`,
    BEND = `#include <batching_vertex>
vec4 crA=texelFetch(tAct,ivec2(int(getIndirectIndex(gl_DrawID)),0),0),cr0=vec4(0.),cr1=vec4(0.),cr2=vec4(0.);{int fa=int(crA.x),fb=int(crA.y),b0=int(aB.x+.5),b1=int(aB.y+.5);float w=aB.z/255.,m=crA.z;
crBone(b0,fa,w*(1.-m),cr0,cr1,cr2);if(m>0.)crBone(b0,fb,w*m,cr0,cr1,cr2);if(w<.99){crBone(b1,fa,(1.-w)*(1.-m),cr0,cr1,cr2);if(m>0.)crBone(b1,fb,(1.-w)*m,cr0,cr1,cr2);}}`;
  const hook = (m, key) => {
    const was = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      was?.call(m, s, r);
      s.uniforms.tBone = { value: tex };
      s.uniforms.tAct = { value: actT };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', HEAD)
        .replace('#include <batching_vertex>', BEND)
        .replace(
          '#include <beginnormal_vertex>',
          'vec3 objectNormal=normalize(vec3(dot(cr0.xyz,normal),dot(cr1.xyz,normal),dot(cr2.xyz,normal))+1e-6);',
        )
        .replace('#include <begin_vertex>', 'vec4 crP=vec4(position,1.);vec3 transformed=vec3(dot(cr0,crP),dot(cr1,crP),dot(cr2,crP));');
    };
    m.customProgramCacheKey = () => key;
    return m;
  };
  const mat = hook(painted({ roughness: 0.75 }, 0), 'crowd'),
    deep = hook(new T.MeshDepthMaterial(), 'crowd-deep');
  // room for the shapes: near is the real far body (computers only), then two lighter ones
  const vmax = Math.ceil(cap * (near ? 3500 : 0) + cap * (LOW ? 1100 : 1700)),
    mesh = new T.BatchedMesh(max, vmax, vmax * 5, mat);
  mesh.frustumCulled = false;
  mesh.castShadow = !LOW;
  mesh.receiveShadow = true;
  mesh.customDepthMaterial = deep;
  mesh.userData.live = true;
  mesh.name = 'crowd';
  mesh.raycast = () => {};
  const L = [],
    fr = new T.Frustum(),
    sp = new T.Sphere(new T.Vector3(), 1.25),
    eye = new T.Vector3(0, 0, 0),
    M = mesh._matricesTexture.image.data;
  let count = 0;
  const me = {
    mesh,
    looks: L,
    act,
    eye,
    shown: new Uint8Array(max),
    scale: new Float32Array(max).fill(1),
    gid: new Int16Array(max),
    drawn: 0,
    tri: 0,
    far: LOW ? 85 : 230,
    step: LOW ? [-1, 11] : [15, 36],
    cast: 27,
    most: near ? 14 : 0,
    cap: LOW ? 34 : 400,
    /** One more kind of person. tags: what he is good for. */
    add(style, tags = {}) {
      const p = person(style),
        i = L.length,
        B = p.bones,
        loc = new Float32Array(FRAMES * (MOVED.length * 7 + SHOWN.length)),
        K = p.look.k;
      let sm = null;
      p.g.traverse((o) => {
        if (o.isSkinnedMesh) sm = o;
      });
      p.g.scale.setScalar(1);
      const inv = sm.skeleton.boneInverses,
        bones = sm.skeleton.bones,
        prop = p.look.prop,
        base = i * FRAMES;
      const keep = (f) => {
        p.g.updateMatrixWorld(true);
        let at = (base + f) * ROW * 4;
        for (let b = 0; b < NB; b++) {
          m0.multiplyMatrices(bones[b].matrixWorld, inv[b]);
          const e = m0.elements;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[at++] = half(Math.abs(e[c * 4 + r]) < 1e-7 ? 0 : e[c * 4 + r]);
        }
        let o = f * (MOVED.length * 7 + SHOWN.length);
        for (const n of MOVED) {
          const b = B[n];
          loc[o++] = b.quaternion.x;
          loc[o++] = b.quaternion.y;
          loc[o++] = b.quaternion.z;
          loc[o++] = b.quaternion.w;
          loc[o++] = b.position.x;
          loc[o++] = b.position.y;
          loc[o++] = b.position.z;
        }
        for (const n of SHOWN) loc[o++] = B[n].scale.x;
      };
      const run = (secs, v = 0) => {
        for (let t = 0; t < secs; t += 0.09) p.step(0.09, v);
      };
      p.lookAt = 0;
      for (const [k, c] of Object.entries(CLIP)) {
        const sits = k.startsWith('sit'),
          wet = k === 'brolly' || k === 'shade';
        p.sit = sits;
        if (wet && !tags.carry) p.look.prop = 'cup';
        p.pose = c.v
          ? k === 'text'
            ? 'phone'
            : 'stand'
          : k === 'sit'
            ? 'sit'
            : k === 'sittalk' || k === 'grasstalk'
              ? 'talk'
              : k === 'sitphone'
                ? 'phone'
                : k === 'shade' || k === 'grass'
                  ? 'stand'
                  : k;
        if (c.v) {
          p.step(0.09, 0);
          run(0.7, c.v);
          for (let f = 0; f < c.n; f++) {
            p.setPhase(f / c.n, c.v);
            keep(c.at + f);
          }
        } else if (k.startsWith('grass'))
          for (let f = 0; f < c.n; f++) {
            p.step(0.01, 0);
            floor(p, k === 'grasstalk', (f / c.n) * c.secs);
            keep(c.at + f);
          }
        else {
          run(0.5);
          const d = c.secs / c.n;
          for (let f = 0; f < c.n; f++) {
            keep(c.at + f);
            for (let t = d; t > 1e-6; t -= 0.09) p.step(Math.min(0.09, t), 0);
          }
        }
        p.look.prop = prop;
      }
      tex.needsUpdate = true;
      sm.onBeforeRender(null, null, { matrixWorld: { elements: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 99, 1] }, fov: 55 });
      const full = plain(sm.geometry),
        a = light(full, LOW ? 0.07 : 0.052),
        b = light(full, LOW ? 0.125 : 0.095),
        id = (g) => {
          const v = mesh._nextVertexStart + g.attributes.position.count,
            x = mesh._nextIndexStart + g.index.count;
          if (v > mesh._maxVertexCount || x > mesh._maxIndexCount)
            mesh.setGeometrySize(Math.ceil(Math.max(v, mesh._maxVertexCount) * 1.25), Math.ceil(Math.max(x, mesh._maxIndexCount) * 1.25));
          return mesh.addGeometry(g);
        };
      const q = { style, tags, k: K, n: p.look.n, sex: p.look.sex, loc, base, geo: [near ? id(full) : -1, id(a), id(b)] };
      q.tris = q.geo.map((g) => (g < 0 ? 0 : mesh._geometryInfo[g].count / 3));
      L.push(q);
      return i;
    },
    /** Everybody who has a place in the list. */ slot(look) {
      const i = mesh.addInstance(L[look].geo[1]);
      me.gid[i] = look;
      count = Math.max(count, i + 1);
      return i;
    },
    put(i, x, y, z, h) {
      const k = L[me.gid[i]].k,
        s = Math.sin(h) * k,
        c = Math.cos(h) * k,
        o = i * 16;
      M[o] = c;
      M[o + 2] = -s;
      M[o + 5] = k;
      M[o + 8] = s;
      M[o + 10] = c;
      M[o + 12] = x;
      M[o + 13] = y + 0.03;
      M[o + 14] = z;
    },
    pose(i, fa, fb, m) {
      const o = i * 4,
        b = L[me.gid[i]].base;
      act[o] = b + fa;
      act[o + 1] = b + fb;
      act[o + 2] = m;
    },
    sent() {
      mesh._matricesTexture.needsUpdate = true;
      actT.needsUpdate = true;
    },
  };
  // who is drawn, and how finely: by the distance from the eye
  const D = new Float32Array(max),
    order = [];
  const draw = (cam, shade) => {
    if (!mesh.geometry.index) {
      mesh._multiDrawCount = 0;
      return;
    }
    m0.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(m0, cam.coordinateSystem, cam.reversedDepth);
    if (!shade) eye.setFromMatrixPosition(cam.matrixWorld);
    const by = mesh.geometry.index.array.BYTES_PER_ELEMENT,
      zoom = shade || !cam.fov ? 1 : Math.min(1.3, cam.fov / 55),
      S = mesh._multiDrawStarts,
      C = mesh._multiDrawCounts,
      X = mesh._indirectTexture.image.data;
    let n = 0,
      tri = 0;
    order.length = 0;
    for (let i = 0; i < count; i++) {
      if (!me.shown[i]) continue;
      const o = i * 16 + 12,
        x = M[o],
        y = M[o + 1] + 0.85,
        z = M[o + 2],
        d = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
      if (d > (shade ? me.cast : me.far)) continue;
      sp.center.set(x, y, z);
      if (!fr.intersectsSphere(sp)) continue;
      D[i] = d * zoom;
      order.push(i);
    }
    if ((me.most && order.length > me.most) || order.length > me.cap) order.sort((a, b) => D[a] - D[b]);
    if (order.length > me.cap) order.length = me.cap;
    /* phones: only the nearest */ let fine = 0;
    for (const i of order) {
      const q = L[me.gid[i]];
      let l = D[i] < me.step[0] && fine < me.most ? 0 : D[i] < me.step[1] ? 1 : 2;
      if (l === 0) fine++;
      if (shade && l === 0) l = D[i] < 9 ? 0 : 1;
      const g = mesh._geometryInfo[q.geo[l]];
      S[n] = g.start * by;
      C[n] = g.count;
      X[n] = i;
      tri += g.count / 3;
      n++;
    }
    mesh._indirectTexture.needsUpdate = true;
    mesh._multiDrawCount = n;
    mesh._multiDrawBytesPerElement = by;
    if (!shade) {
      me.drawn = n;
      me.tri = tri;
    }
  };
  mesh.onBeforeRender = (r, s, cam) => draw(cam, false);
  mesh.onBeforeShadow = (r, o, cam, sc) => draw(sc, true);
  return me;
}
/** The numbers of one moment for the bones of a real person: between frame a and frame b by m, taken over by w (0: his own, 1: all of it), head by wh. from, to: only these of MOVED (3 to 6 is the left arm). */
const qa = new T.Quaternion(),
  qb = new T.Quaternion(),
  pa = new T.Vector3(),
  STEP = MOVED.length * 7 + SHOWN.length;
export function lay(look, bones, fa, fb, m, w, wh, from = 0, to = MOVED.length) {
  const A = look.loc,
    a0 = fa * STEP,
    b0 = fb * STEP;
  for (let i = from; i < to; i++) {
    const B = bones[MOVED[i]],
      a = a0 + i * 7,
      b = b0 + i * 7,
      k = i === 2 ? wh : w;
    if (k <= 0 || !B) continue;
    qa.set(A[a], A[a + 1], A[a + 2], A[a + 3]);
    if (m > 0) qa.slerp(qb.set(A[b], A[b + 1], A[b + 2], A[b + 3]), m);
    pa.set(A[a + 4] + (A[b + 4] - A[a + 4]) * m, A[a + 5] + (A[b + 5] - A[a + 5]) * m, A[a + 6] + (A[b + 6] - A[a + 6]) * m);
    if (k >= 1) {
      B.quaternion.copy(qa);
      B.position.copy(pa);
    } else {
      B.quaternion.slerp(qa, k);
      B.position.lerp(pa, k);
    }
  }
  if (w > 0.5 && to - from === MOVED.length)
    for (let i = 0; i < SHOWN.length; i++) bones[SHOWN[i]]?.scale.setScalar(A[a0 + MOVED.length * 7 + i]);
}
