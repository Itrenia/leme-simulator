// Everything about how the picture is made and how fast: shadows, shade in corners, glow, exposure, what is drawn at which distance, quality that follows the machine.
// main.js: const gfx = createGfx({ renderer, scene, camera, ctx }); gfx.adopt() after modules were built; gfx.size(); gfx.frame(...) and gfx.draw(...) every frame.
import * as T from '../engine/three.module.min.js';
import { U, TIER, LOW, SAVE, POTATO, clamp, wettable } from '../engine/kit.js';
import { drawSurfaces } from './gfx_surf.js';
import { SunLight } from './gfx_sun.js';
import { createPost } from './gfx_post.js';

// Lamps: a real bulb has a size, so light does not run off to infinity right beside it (no burnt spots on ceilings and tables)
{
  const C = T.ShaderChunk,
    a = 'max( pow( lightDistance, decayExponent ), 0.01 )';
  if (C.lights_pars_begin.includes(a))
    C.lights_pars_begin = C.lights_pars_begin.replace(a, '( pow( lightDistance, decayExponent ) + 3.0 )');
  // lamps hang from ceilings and shine down: what is above one gets a third of its light
  const p = 'light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );';
  if (C.lights_pars_begin.includes(p))
    C.lights_pars_begin = C.lights_pars_begin.replace(
      p,
      p + '\n\t\tlight.color *= 0.97 * mix( 0.26, 1.0, smoothstep( -0.4, 0.3, dot( light.direction, viewMatrix[ 1 ].xyz ) ) );',
    );
  // ... and its reflection in glass is a wide soft one, not a white dot
  const b = 'PointLight pointLight;',
    e = '#pragma unroll_loop_end',
    L = C.lights_fragment_begin,
    i = L.indexOf(b),
    j = L.indexOf(e, i);
  if (i > 0 && j > 0)
    C.lights_fragment_begin =
      L.slice(0, i) +
      b +
      '\n#ifdef STANDARD\nfloat bulbR = material.roughness; material.roughness = max( bulbR, 0.42 );\n#endif\n' +
      L.slice(i + b.length, j + e.length) +
      '\n#ifdef STANDARD\nmaterial.roughness = bulbR;\n#endif\n' +
      L.slice(j + e.length);
}
// a lamp that does not reach a pixel, or shines on its back, costs that pixel nothing (seven lamps are in every surface's shader, day and night)
{
  const C = T.ShaderChunk,
    L = C.lights_fragment_begin,
    i = L.indexOf('getPointLightInfo( pointLight, geometryPosition, directLight );'),
    call =
      'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    j = L.indexOf(call, i);
  if (i > 0 && j > i)
    C.lights_fragment_begin =
      L.slice(0, j) +
      '#if defined( STANDARD ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )\n\t\tif ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 && dot( geometryNormal, directLight.direction ) > 0.0 ) {\n\t\t#else\n\t\tif ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 ) {\n\t\t#endif\n\t\t' +
      call +
      '\n\t\t}' +
      L.slice(j + call.length);
}
// a lamp inside a room (marked by its decay, see ctx.light) is behind glass and walls for what stands out of doors: only a little of it spills there. Lamps throw no shadows, so nothing else would hold their light back.
{
  const C = T.ShaderChunk,
    a = 'smoothstep( -0.4, 0.3, dot( light.direction, viewMatrix[ 1 ].xyz ) ) );';
  if (C.lights_pars_begin.includes(a))
    C.lights_pars_begin = C.lights_pars_begin.replace(
      a,
      a + '\n\t\t#ifdef LAMPS_IN\n\t\tif ( pointLight.decay > 2.001 && LAMPS_IN < -0.5 ) light.color *= 0.14;\n\t\t#endif',
    );
}
// The plainest tier: every surface is lit the simple way (light times colour), no gloss and no mirror terms. That is more than half of the work on each pixel.
if (POTATO) {
  const C = T.ShaderChunk,
    sig =
      '( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight )',
    flat = 'material.diffuseColor * ( 1.0 - 0.45 * material.metalness )';
  if (
    C.lights_physical_pars_fragment.includes('RE_Direct_Physical') &&
    C.lights_physical_pars_fragment.includes('RE_IndirectSpecular_Physical')
  )
    C.lights_physical_pars_fragment += `
void RE_Direct_Plain${sig} { reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( ${flat} ); }
void RE_IndirectDiffuse_Plain( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) { reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( ${flat} ); }
void RE_IndirectSpecular_Plain( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) { }
#undef RE_Direct
#undef RE_IndirectDiffuse
#undef RE_IndirectSpecular
#define RE_Direct RE_Direct_Plain
#define RE_IndirectDiffuse RE_IndirectDiffuse_Plain
#define RE_IndirectSpecular RE_IndirectSpecular_Plain
`;
}
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function makeSun() {
  if (!LOW) {
    const s = new SunLight('#fff', 3);
    s.target = new T.Object3D();
    s.castShadow = true;
    s.shadow.mapSize.setScalar(2048);
    s.shadow.camera.near = 1;
    s.shadow.camera.far = 110;
    s.shadow.split = 20;
    s.shadow.bias = -0.00012;
    s.shadow.normalBias = 0.022;
    s.shadow.radius = 1.8;
    return s;
  }
  const s = new T.DirectionalLight('#fff', 3),
    H = 26;
  s.castShadow = true;
  s.shadow.mapSize.setScalar(1024);
  Object.assign(s.shadow.camera, { left: -H, right: H, top: H, bottom: -H, near: 1, far: 260 });
  s.shadow.bias = -0.0006;
  s.shadow.normalBias = 0.06;
  s.shadow.radius = 1.4;
  s.shadow.autoUpdate = false;
  return s;
}

// ---- drawing only what counts: triangles sorted by place and size, one draw call per mesh, the list renewed a few times a second
const STEPS = LOW
  ? [
      [0.06, 9],
      [0.16, 22],
      [0.42, 52],
      [1, 115],
      [3, 260],
      [1e9, 1e9],
    ]
  : [
      [0.07, 45],
      [0.18, 110],
      [0.45, 240],
      [1e9, 1e9],
    ];
/** Seen, or throwing a shadow into what is seen? */
const SWEEP = LOW ? [10, 24] : [8, 20, 40, 75];
let down = new T.Vector3(0, 1, 0),
  FAR = 1; /* how far one sees, 1 = as designed */
const _c = new T.Vector3();
const counts = (fr, s, d, casts) => {
  if (fr.intersectsSphere(s)) return true;
  if (!casts || d > (LOW ? 45 : 130)) return false;
  _c.copy(s.center);
  for (const t of SWEEP) {
    s.center.copy(_c).addScaledVector(down, -t);
    if (s.center.y < -s.radius) break;
    if (fr.intersectsSphere(s)) return true;
  }
  return false;
};
const _s = new T.Sphere(),
  _m = new T.Matrix4(),
  _v = new T.Vector3(),
  _f = new T.Frustum();
/** The slow part of Cells: which triangle goes in which cell. Yields now and then, so that it can be spread over many frames. */
function* sorting(mesh, size) {
  {
    const g = mesh.geometry,
      p = g.attributes.position,
      ix = g.index,
      n = Math.floor((ix ? ix.count : p.count) / 3),
      ids = new Map(),
      of = new Uint32Array(n),
      K = STEPS.length,
      I = (i) => (ix ? ix.getX(i) : i);
    g.boundingSphere ?? g.computeBoundingSphere();
    yield;
    for (let i = 0; i < n; i++) {
      if (i % 4096 === 4095) yield;
      const a = I(i * 3),
        b = I(i * 3 + 1),
        c = I(i * 3 + 2),
        ax = p.getX(a),
        ay = p.getY(a),
        az = p.getZ(a),
        ux = p.getX(b) - ax,
        uy = p.getY(b) - ay,
        uz = p.getZ(b) - az,
        vx = p.getX(c) - ax,
        vy = p.getY(c) - ay,
        vz = p.getZ(c) - az,
        area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx),
        s = Math.max(Math.sqrt(area), Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)) * 0.25);
      let k = 0;
      while (s > STEPS[k][0]) k++;
      const key = Math.floor((ax + ux / 3) / size) * 4096 + Math.floor((az + uz / 3) / size);
      let q = ids.get(key);
      if (!q) ids.set(key, (q = { id: ids.size, n: new Uint32Array(K), at: new Uint32Array(K), b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }));
      q.n[k]++;
      of[i] = q.id * K + k;
      const B = q.b;
      for (const j of [a, b, c]) {
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j);
        if (x < B[0]) B[0] = x;
        if (y < B[1]) B[1] = y;
        if (z < B[2]) B[2] = z;
        if (x > B[3]) B[3] = x;
        if (y > B[4]) B[4] = y;
        if (z > B[5]) B[5] = z;
      }
    }
    const cells = [...ids.values()],
      start = new Uint32Array(ids.size * K);
    let o = 0;
    cells.forEach((q) => {
      for (let k = 0; k < K; k++) {
        q.at[k] = o;
        start[q.id * K + k] = o;
        o += q.n[k];
      }
      q.c = new T.Vector3((q.b[0] + q.b[3]) / 2, (q.b[1] + q.b[4]) / 2, (q.b[2] + q.b[5]) / 2);
      q.r = Math.hypot(q.b[3] - q.b[0], q.b[4] - q.b[1], q.b[5] - q.b[2]) / 2;
    });
    const A = p.count < 65536 ? Uint16Array : Uint32Array;
    const all = new A(n * 3);
    for (let i = 0; i < n; i++) {
      if (i % 16384 === 16383) yield;
      const w = start[of[i]]++ * 3;
      all[w] = I(i * 3);
      all[w + 1] = I(i * 3 + 1);
      all[w + 2] = I(i * 3 + 2);
    }
    return { cells, all, n, A, index: ix };
  }
}
class Cells {
  constructor(mesh, size, done) {
    const g = mesh.geometry;
    if (!done || done.index !== g.index) {
      const s = sorting(mesh, size);
      let q;
      do q = s.next();
      while (!q.done);
      done = q.value;
    }
    const { A, n } = done;
    this.cells = done.cells;
    this.all = done.all;
    const at = new T.BufferAttribute(new A(this.all), 1);
    at.setUsage(T.DynamicDrawUsage);
    g.setIndex(at);
    this.mesh = mesh;
    this.g = g;
    this.sum = -1;
    this.n = n;
    this.casts = mesh.castShadow;
    mesh.userData.cells = this;
  }
  update(eye, fr, all) {
    const w = this.mesh.matrixWorld,
      K = STEPS.length,
      out = this.g.index.array;
    let n = 0,
      sum = 7,
      by = 1e9;
    const pick = [],
      reach = this.reach ?? 1e9;
    for (const q of this.cells) {
      _v.copy(q.c).applyMatrix4(w);
      const d = Math.max(0, _v.distanceTo(eye) - q.r);
      if (d > reach) continue;
      if (d < by) by = d;
      _s.center.copy(_v);
      _s.radius = q.r + 1.5;
      if (!all && d > 16 && !counts(fr, _s, d, this.mesh.castShadow)) continue;
      let k = 0;
      while (d > STEPS[k][1] * FAR) k++;
      if (k < K) {
        pick.push(q, k);
        sum = (sum * 31 + q.id * K + k + 1) % 2147483647;
      }
    }
    if (this.casts && (LOW || this.room)) this.mesh.castShadow = by < (LOW ? 24 : 12);
    if (sum === this.sum) return;
    this.sum = sum;
    for (let i = 0; i < pick.length; i += 2) {
      const q = pick[i],
        a = q.at[pick[i + 1]] * 3,
        b = (q.at[K - 1] + q.n[K - 1]) * 3;
      out.set(this.all.subarray(a, b), n);
      n += b - a;
    }
    this.g.setDrawRange(0, n);
    this.g.index.clearUpdateRanges();
    this.g.index.addUpdateRange(0, n);
    this.g.index.needsUpdate = true;
    this.mesh.layers.mask = n ? 1 : 0;
  }
}
/** Many copies of one thing (trees, hedges, bollards): only those in view; far leaves get a simpler crown. */
class Herd {
  constructor(mesh) {
    const im = mesh.instanceMatrix,
      n = mesh.count;
    this.mesh = mesh;
    this.n = n;
    this.m = im.array.slice(0, n * 16);
    this.c = mesh.instanceColor?.array.slice(0, n * 3) ?? null;
    const g = mesh.geometry;
    g.boundingSphere ?? g.computeBoundingSphere();
    this.at = [];
    for (let i = 0; i < n; i++) {
      _m.fromArray(this.m, i * 16);
      const s = g.boundingSphere.clone().applyMatrix4(_m).applyMatrix4(mesh.matrixWorld);
      this.at.push([s.center.x, s.center.y, s.center.z, s.radius]);
    }
    this.v = im.version;
    mesh.frustumCulled = false;
    this.sum = -1;
    mesh.userData.herd = this;
    const mat = mesh.material,
      tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
    this.far = null;
    if (mat.alphaTest > 0 && g.index && g.index.count % 6 === 0 && tri >= 80 && n >= 6 && g.attributes.color && g.attributes.uv) {
      const f = new T.InstancedMesh(thin(g, LOW ? 4 : 3, LOW ? 1.85 : 1.6), mat, n);
      f.castShadow = false;
      f.receiveShadow = mesh.receiveShadow;
      f.frustumCulled = false;
      f.name = mesh.name + ' far';
      if (this.c) f.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      f.matrix.copy(mesh.matrixWorld);
      f.matrixAutoUpdate = false;
      f.userData.herdFar = true;
      mesh.parent.add(f);
      f.updateMatrixWorld(true);
      this.far = f;
    }
    this.near = LOW ? 26 : 85;
  }
  release() {
    const im = this.mesh.instanceMatrix;
    im.array.set(this.m);
    im.needsUpdate = true;
    this.mesh.count = this.n;
    this.mesh.layers.mask = 1;
    this.far?.removeFromParent();
  }
  update(eye, fr, all) {
    const M = this.mesh,
      F = this.far,
      reach = (LOW ? 75 : 260) * FAR,
      near = [],
      far = [];
    let sum = 7;
    for (let i = 0; i < this.n; i++) {
      const a = this.at[i],
        d = Math.hypot(a[0] - eye.x, a[1] - eye.y, a[2] - eye.z) - a[3];
      if (d > reach * Math.max(0.25, a[3])) continue;
      if (!all && d > 14) {
        _s.center.set(a[0], a[1], a[2]);
        _s.radius = a[3] + 1;
        if (!counts(fr, _s, d, M.castShadow)) continue;
      }
      const w = F && d > this.near;
      (w ? far : near).push(i);
      sum = (sum * 31 + i * 2 + (w ? 1 : 0)) % 2147483647;
    }
    if (sum === this.sum) return;
    this.sum = sum;
    const put = (mesh, L) => {
      const im = mesh.instanceMatrix,
        C = mesh.instanceColor;
      L.forEach((i, k) => {
        im.array.set(this.m.subarray(i * 16, i * 16 + 16), k * 16);
        if (C && this.c) C.array.set(this.c.subarray(i * 3, i * 3 + 3), k * 3);
      });
      im.clearUpdateRanges();
      im.addUpdateRange(0, L.length * 16);
      im.needsUpdate = true;
      if (C) {
        C.clearUpdateRanges();
        C.addUpdateRange(0, L.length * 3);
        C.needsUpdate = true;
      }
      mesh.count = L.length;
      mesh.layers.mask = L.length ? 1 : 0;
    };
    put(M, near);
    if (F) put(F, far);
    this.v = M.instanceMatrix.version;
  }
}
/** Everything too small to sort: simply not drawn when it is far away. */
class Lone {
  constructor(o) {
    this.o = o;
    const g = o.geometry;
    g.boundingSphere ?? g.computeBoundingSphere();
    this.many = o.isInstancedMesh;
    this.r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    this.next = 0;
    this.k = LOW ? 42 : 170;
    this.casts = o.castShadow;
  }
  update(eye, fr, tick) {
    if (tick < this.next) return;
    this.next = tick + (this.many ? 4 : 2);
    const o = this.o;
    let show = false,
      by = 1e9;
    if (!this.many) {
      _s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      by = _s.center.distanceTo(eye) - _s.radius;
      show = by < Math.max(12, _s.radius * this.k * FAR);
    } else {
      const a = o.instanceMatrix.array,
        b = o.geometry.boundingSphere,
        n = Math.min(o.count, a.length / 16);
      for (let i = 0; i < n && !show; i++) {
        _m.fromArray(a, i * 16);
        _s.copy(b).applyMatrix4(_m).applyMatrix4(o.matrixWorld);
        const d = _s.center.distanceTo(eye) - _s.radius;
        if (d < by) by = d;
        if (_s.radius > 0 && d < Math.max(12, _s.radius * this.k * FAR)) show = d < 40 || fr.intersectsSphere(_s);
      }
    }
    o.layers.mask = show ? 1 : 0;
    if (this.casts) o.castShadow = show && this.r > 0.05 && by < (this.room ? Math.min(12, this.r * 45) : Math.max(14, this.r * 60));
  }
}
/** Leaf cards: every k-th one, larger. */
function thin(g, k, grow) {
  const out = new T.BufferGeometry(),
    ix = g.index,
    N = ix.count / 6,
    keep = Math.ceil(N / k),
    src = ['position', 'normal', 'uv', 'color'].filter((a) => g.attributes[a]),
    idx = [];
  const arr = Object.fromEntries(src.map((a) => [a, new Float32Array(keep * 4 * g.attributes[a].itemSize)]));
  for (let q = 0; q < keep; q++) {
    const o = q * k * 6,
      v = [...new Set([0, 1, 2, 3, 4, 5].map((i) => ix.getX(o + i)))];
    if (v.length !== 4) return g;
    const P = g.attributes.position,
      c = [0, 1, 2].map((e) => v.reduce((s, i) => s + P.getComponent(i, e), 0) / 4);
    v.forEach((i, j) => {
      for (const a of src) {
        const A = g.attributes[a],
          s = A.itemSize;
        for (let e = 0; e < s; e++)
          arr[a][(q * 4 + j) * s + e] = a === 'position' ? c[e] + (A.getComponent(i, e) - c[e]) * grow : A.getComponent(i, e);
      }
    });
    for (let i = 0; i < 6; i++) idx.push(q * 4 + v.indexOf(ix.getX(o + i)));
  }
  for (const a of src) out.setAttribute(a, new T.BufferAttribute(arr[a], g.attributes[a].itemSize));
  out.setIndex(idx);
  out.computeBoundingSphere();
  return out;
}

// tile, carpet and timber lie a few centimetres over the height one walks at: a patch is drawn where it is, but tested as if it lay 6 cm higher, or the finish would bury it
const LIFT =
  'float ly=cameraPosition.y-w.y,lt=ly>.1?1.-.06/ly:1.;vec4 lq=projectionMatrix*vec4(p.xyz*lt,1.);gl_Position.z=lq.z/lq.w*gl_Position.w;';
const blobMat = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
    uniforms: { uK: { value: 1 }, uG: { value: 1 } },
    vertexShader:
      'attribute float a;varying float vA;varying float vZ;varying float vK;void main(){vA=a;vK=1.;vec4 w=modelMatrix*vec4(position,1.);vec4 p=viewMatrix*w;vZ=-p.z;gl_Position=projectionMatrix*p;' +
      LIFT +
      '}',
    fragmentShader:
      'uniform float uK,uG;varying float vA;varying float vZ;varying float vK;void main(){float a=vA*vA*uK*(1.-smoothstep(30.,55.,vZ));a=1.-pow(1.-min(a,.97),uG);if(a<.004)discard;gl_FragColor=vec4(.035,.035,.045,a);}',
  });

export function createGfx({ renderer, scene, camera, ctx }) {
  const post = TIER === 'high' ? createPost(renderer) : null,
    cells = [],
    herds = [],
    lone = [],
    seen = new WeakSet(),
    roomBox = new Map();
  drawSurfaces(renderer);
  const me = { tier: TIER, low: LOW, post, inside: 0, adapt: 1, cells, herds };
  // ---- depth first: the big still shapes lay down how far away they are before anything is coloured, so a pixel that ends up behind a wall is never lit and shaded. Not on phones: their chips sort this out themselves, and drawing twice costs them more.
  // Only shapes whose own shader neither moves a corner nor cuts holes: that is read from the shader the graphics card really got, since materials wrap each other's changes.
  const pre = LOW
    ? null
    : {
        scene: new T.Scene(),
        list: [],
        wait: [],
        ok: new WeakMap(),
        mat: [T.FrontSide, T.DoubleSide].map(
          (side) =>
            new T.MeshBasicMaterial({ colorWrite: false, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }),
        ),
      };
  me.pre = pre;
  if (pre) {
    pre.scene.matrixWorldAutoUpdate = false;
    pre.scene.matrixAutoUpdate = false;
  }
  const SETS = /\s*(\.\w+)?\s*[-+*\/]?=(?!=)/.source,
    CH = T.ShaderChunk,
    less = (t, keys) => {
      const known = new Set(['#define gl_FragDepthEXT gl_FragDepth']);
      for (const k of keys) for (const l of (CH[k] ?? '').split('\n')) known.add(l.trim());
      return t
        .split('\n')
        .filter((l) => !known.has(l.trim()))
        .join('\n');
    }; // three.js's own lines taken out: what is left is what the game added
  /** true: as plain as the depth pass draws it. false: it is not. undefined: not known yet, it was never drawn. */
  const plain = (m) => {
    if (pre.ok.has(m)) return pre.ok.get(m);
    const p = renderer.properties.get(m).currentProgram;
    if (!p?.vertexShader || !p.fragmentShader) return undefined;
    let ok = false;
    try {
      const gl = renderer.getContext(),
        v = gl.getShaderSource(p.vertexShader) ?? '',
        f = less(gl.getShaderSource(p.fragmentShader) ?? '', [
          'alphatest_fragment',
          'alphahash_fragment',
          'clipping_planes_fragment',
          'logdepthbuf_fragment',
        ]),
        A = 'vec3 transformed = vec3( position );',
        B = 'vec4 mvPosition = vec4( transformed, 1.0 );',
        a = v.indexOf(A),
        b = v.indexOf(B);
      ok =
        a > 0 &&
        b > a &&
        !new RegExp('\\btransformed' + SETS).test(
          less(v.slice(a + A.length, b), ['morphtarget_vertex', 'skinning_vertex', 'displacementmap_vertex']),
        ) &&
        !new RegExp('\\bmvPosition' + SETS).test(less(v.slice(b + B.length), ['project_vertex'])) &&
        (v.match(new RegExp('\\bgl_Position' + SETS, 'g')) ?? []).length === 1 &&
        !/\bdiscard\b|gl_FragDepth/.test(f);
    } catch {
      ok = false;
    }
    pre.ok.set(m, ok);
    return ok;
  };
  const fits = (o) => {
    const m = o.material,
      g = o.geometry;
    return (
      !!m &&
      !Array.isArray(m) &&
      (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial) &&
      !m.transparent &&
      !m.alphaTest &&
      !m.alphaHash &&
      m.opacity === 1 &&
      m.depthWrite &&
      m.depthTest &&
      m.colorWrite &&
      m.visible &&
      !m.polygonOffset &&
      !m.displacementMap &&
      !m.clippingPlanes?.length &&
      (m.side === T.FrontSide || m.side === T.DoubleSide) &&
      !o.isSkinnedMesh &&
      !o.isInstancedMesh &&
      !o.isBatchedMesh &&
      !Object.keys(g.morphAttributes ?? {}).length
    );
  };
  /** A few of the waiting shapes each time: those whose material was drawn by now get their twin in the depth pass, or are let go. */
  const enlist = () => {
    const W = pre.wait;
    for (let n = Math.min(W.length, 40); n > 0; n--) {
      const o = W.shift();
      if (!o.parent || !fits(o)) continue;
      const ok = plain(o.material);
      if (ok === undefined) {
        W.push(o);
        continue;
      }
      if (!ok) continue;
      const q = new T.Mesh(o.geometry, pre.mat[o.material.side === T.DoubleSide ? 1 : 0]);
      q.matrixAutoUpdate = false;
      q.matrixWorldAutoUpdate = false;
      q.matrixWorld.copy(o.matrixWorld);
      q.frustumCulled = o.frustumCulled;
      pre.scene.add(q);
      pre.list.push({ o, q, m: o.material });
    }
  };
  /** Before each picture: the twin is there exactly when its shape is. */
  const twins = () => {
    for (const e of pre.list) {
      const o = e.o,
        m = e.m;
      let v =
        !e.gone && o.visible && o.layers.mask !== 0 && o.material === m && !m.transparent && m.visible && m.depthWrite && m.opacity === 1;
      for (let p = o.parent; v && p !== scene; p = p.parent) if (!p || !p.visible) v = false;
      if (v && !e.q.matrixWorld.equals(o.matrixWorld)) ((v = false), (e.gone = true));
      /* it moves after all: no twin for it */ e.q.visible = v;
      if (v && e.q.geometry !== o.geometry) e.q.geometry = o.geometry; /* a facade that was built again */
    }
    return pre.scene;
  };
  // ---- soft dark patches where furniture meets the floor
  let patches = null,
    patchN = 0;
  const patchM = blobMat();
  function contacts() {
    const S0 = ctx.solids,
      R = ctx.shades ?? [],
      key = S0.length + R.length * 1e6;
    if (patchN === key) return;
    patchN = key;
    const P = [],
      A = [],
      I = [],
      S = R.length
        ? [
            ...S0,
            ...R.map(([x, y, z, r]) => ({
              b: [x - r, x + r, z - r, z + r],
              y0: y,
              y1: y + 1,
              poly: Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.6283) * r * 0.72, z + Math.sin(i * 0.6283) * r * 0.72]),
            })),
          ]
        : S0;
    /* ctx.shades: [x, y, z, radius] of something soft or thin-legged that is no solid */ for (const s of S) {
      const w = s.b[1] - s.b[0],
        d = s.b[3] - s.b[2];
      if (s.cam || s.y1 - s.y0 < 0.12 || w > 6 || d > 6 || w * d < 0.02 || !isFinite(w) || w < 0) continue;
      const Q = s.poly,
        n = Q.length;
      let ar = 0;
      for (let i = 0; i < n; i++) {
        const q = Q[(i + 1) % n];
        ar += Q[i][0] * q[1] - q[0] * Q[i][1];
      }
      if (Math.abs(ar) / 2 < 0.02) continue;
      const c = Q.reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n], [0, 0]),
        y = ctx.heightAt(c[0], c[1], s.y0 + 0.12);
      if (Math.abs(y - s.y0) > 0.14 && s.y0 > y) continue;
      const up = ar > 0 ? 1 : -1,
        k0 = P.length / 3,
        a0 = 0.66;
      for (const [off, a] of [
        [-0.03, a0],
        [0.2, 0],
      ])
        for (let i = 0; i < n; i++) {
          const p = Q[i],
            q = Q[(i + n - 1) % n],
            r = Q[(i + 1) % n];
          let ax = p[1] - q[1],
            az = -(p[0] - q[0]),
            bx = r[1] - p[1],
            bz = -(r[0] - p[0]);
          const la = Math.hypot(ax, az) || 1,
            lb = Math.hypot(bx, bz) || 1;
          let mx = (ax / la + bx / lb) * up,
            mz = (az / la + bz / lb) * up;
          const l = Math.hypot(mx, mz) || 1;
          P.push(p[0] + (mx / l) * off * 1.2, y + 0.014, p[1] + (mz / l) * off * 1.2);
          A.push(a);
        }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const f = (a, b, e) => (up > 0 ? I.push(k0 + a, k0 + e, k0 + b) : I.push(k0 + a, k0 + b, k0 + e));
        f(i, j, n + j);
        f(i, n + j, n + i);
        if (i > 0 && i < n - 1) f(0, i, i + 1);
      }
    }
    if (patches) {
      scene.remove(patches);
      patches.geometry.dispose();
      cells.splice(cells.indexOf(patches.userData.cells), 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('a', new T.Float32BufferAttribute(A, 1));
    g.setIndex(I);
    patches = new T.Mesh(g, patchM);
    patches.name = 'contact';
    patches.renderOrder = 1;
    patches.frustumCulled = false;
    scene.add(patches);
    if (I.length) {
      const c = new Cells(patches, LOW ? 9 : 18);
      c.reach = LOW ? 24 : 55;
      cells.push(c);
    }
    seen.add(patches);
  }
  // ---- round patches under people, instead of real shadows on phones
  const feet = new T.InstancedMesh(new T.CircleGeometry(1, 14), blobMat(), 24);
  {
    const n = feet.geometry.attributes.position.count,
      a = new Float32Array(n);
    a[0] = 1;
    feet.geometry.setAttribute('a', new T.BufferAttribute(a, 1));
    feet.geometry.rotateX(-Math.PI / 2);
    feet.material.vertexShader = feet.material.vertexShader
      .replace('vec4(position,1.)', 'instanceMatrix*vec4(position,1.)')
      .replace('vK=1.;', 'vK=instanceMatrix[1][1];');
    feet.material.fragmentShader = feet.material.fragmentShader.replace('vA*vA*uK', 'smoothstep(0.,.62,vA)*.72*vK*uK');
    /* how dark each one is rides in the matrix, where a flat disc has no use for it */ feet.frustumCulled = false;
    feet.renderOrder = 1;
    feet.count = 0;
    feet.name = 'feet';
    scene.add(feet);
    seen.add(feet);
  }
  /** Where people stand: [[x, y, z, size], ...]. */
  // Dark where no real shadow of the sun grounds somebody: under a roof, on phones, at dusk when the sun only grazes the ground, at night. Roof and slope are asked again for a few of them each frame.
  const feetK = new Float32Array(24 * 4);
  let feetT = 0;
  me.feet = (L) => {
    feet.count = Math.min(24, L.length);
    feetT++;
    const sun = me.sun,
      sy = sun?.userData.dir?.y ?? 1,
      open = LOW || !sun || !sun.castShadow ? 1 : U.day.value > 0.12 ? 1 - clamp((sy - 0.16) / 0.26, 0, 1) : 0.85;
    for (let i = 0; i < feet.count; i++) {
      const [x, y, z, s] = L[i],
        o = i * 4;
      if ((i + feetT) % 6 === 0 || !feetK[o + 3]) {
        const r = 0.3,
          a = ctx.heightAt(x + r, z, y + 0.3) - y,
          b = ctx.heightAt(x - r, z, y + 0.3) - y,
          c = ctx.heightAt(x, z + r, y + 0.3) - y,
          d = ctx.heightAt(x, z - r, y + 0.3) - y,
          edge = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > 0.3;
        feetK[o] = ctx.ceilAt(x, z, y) < y + 7 ? 1 : 0;
        feetK[o + 1] = edge ? 0 : (a - b) / (2 * r);
        feetK[o + 2] = edge ? 0 : (c - d) / (2 * r);
        feetK[o + 3] = edge ? 0.62 : 1; /* on stairs the patch leans with them; at a drop it is small, so it does not hang in the air */
      }
      const w = s * 1.2 * feetK[o + 3];
      _m.makeScale(w, feetK[o] ? 1 : open, w).setPosition(x, y + 0.02, z);
      _m.elements[1] = feetK[o + 1] * w;
      _m.elements[9] = feetK[o + 2] * w;
      feet.setMatrixAt(i, _m);
    }
    feet.instanceMatrix.needsUpdate = true;
    feet.layers.mask = feet.count ? 1 : 0;
  };

  // ---- the same under chairs and stools: whatever stands in a room many times over gets one patch each, all of a kind in one draw call. They follow when a chair is pushed, and go when it is lifted or falls over.
  const under = [],
    _x = new T.Vector3(),
    _z = new T.Vector3();
  function shadeOf(o) {
    const g = o.geometry;
    g.boundingBox ?? g.computeBoundingBox();
    const b = g.boundingBox,
      w = b.max.x - b.min.x,
      h = b.max.y - b.min.y,
      d = b.max.z - b.min.z,
      m = o.material;
    if (h < 0.25 || h > 1.4 || Math.max(w, d) > 2.2 || Math.min(w, d) < 0.25 || Array.isArray(m) || m.transparent || !m.visible) return;
    const s = new T.InstancedMesh(feet.geometry, feet.material, o.instanceMatrix.count);
    s.count = 0;
    s.frustumCulled = false;
    s.renderOrder = 1;
    s.name = 'under';
    s.matrixAutoUpdate = false;
    scene.add(s);
    seen.add(s);
    under.push({ o, s, v: -1, n: -1, b, rx: w * 0.5, rz: d * 0.5, on: null });
  }
  function shades() {
    for (let j = under.length - 1; j >= 0; j--) {
      const e = under[j],
        o = e.o;
      if (!o.parent) {
        scene.remove(e.s);
        e.s.dispose();
        under.splice(j, 1);
        continue;
      }
      let v = o.visible && o.layers.mask !== 0;
      for (let p = o.parent; v && p; p = p.parent) v = p.visible;
      e.s.visible = v && e.s.count > 0;
      if (!v || (o.instanceMatrix.version === e.v && o.count === e.n)) continue;
      const first = e.n !== o.count || !e.on;
      if (first) e.on = new Uint8Array(o.count);
      e.v = o.instanceMatrix.version;
      e.n = o.count;
      const b = e.b,
        S = ctx.solids,
        E = _m.elements;
      let n = 0;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _m);
        _m.premultiply(o.matrixWorld);
        _x.set(E[0], 0, E[2]);
        _z.set(E[8], 0, E[10]);
        const kx = Math.hypot(E[0], E[1], E[2]),
          kz = Math.hypot(E[8], E[9], E[10]),
          up = E[5] / (Math.hypot(E[4], E[5], E[6]) || 1);
        _v.set((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2).applyMatrix4(_m);
        const x = _v.x,
          y = _v.y,
          z = _v.z,
          fy = ctx.heightAt(x, z, y + 0.3);
        if (first) {
          let free = 1;
          for (const q of S)
            if (
              x > q.b[0] &&
              x < q.b[1] &&
              z > q.b[2] &&
              z < q.b[3] &&
              !q.cam &&
              q.y1 - q.y0 >= 0.12 &&
              Math.abs(q.y0 - fy) < 0.2 &&
              q.b[1] - q.b[0] <= 6 &&
              q.b[3] - q.b[2] <= 6
            ) {
              free = 0;
              break;
            }
          e.on[i] = free; /* a solid there has its own patch (contacts) */
        }
        if (!e.on[i] || up < 0.94 || y - fy > 0.14 || y - fy < -0.3 || kx < 0.2 || _x.lengthSq() < 1e-6 || _z.lengthSq() < 1e-6) continue;
        _x.normalize().multiplyScalar(e.rx * kx * 1.1 + 0.1);
        _z.normalize().multiplyScalar(e.rz * kz * 1.1 + 0.1);
        E[0] = _x.x;
        E[1] = 0;
        E[2] = _x.z;
        E[3] = 0;
        E[4] = 0;
        E[5] = 0.9;
        E[6] = 0;
        E[7] = 0;
        E[8] = _z.x;
        E[9] = 0;
        E[10] = _z.z;
        E[11] = 0;
        E[12] = x;
        E[13] = fy + 0.02;
        E[14] = z;
        E[15] = 1;
        e.s.setMatrixAt(n++, _m);
      }
      e.s.count = n;
      e.s.visible = n > 0;
      e.s.instanceMatrix.needsUpdate = true;
    }
  }
  /** The slow part of adopt(), before it and in small pieces. H: what a room has just added. */
  const sorted = new WeakMap(),
    big = (o, tri) => tri > (LOW ? 700 : 3000) && o.geometry.drawRange.count === Infinity && !o.geometry.groups.length && o.parent;
  me.presort = async (H, breath) => {
    const inner = new Set(),
      L = [];
    for (const r of ctx.rooms) if (H.has(r.group)) r.group.traverse((o) => inner.add(o));
    for (const h of H)
      h.traverse(
        (o) => o.isMesh && !seen.has(o) && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position && L.push(o),
      );
    for (const o of L) {
      const g = o.geometry,
        tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (tri < 300 || !still(o) || o.userData.cells) continue;
      if (!big(o, tri)) g.boundingSphere ?? g.computeBoundingSphere();
      else
        for (const s = sorting(o, inner.has(o) ? 7 : 26); ;) {
          const q = s.next();
          await breath();
          if (q.done) {
            sorted.set(o, q.value);
            break;
          }
        }
      g.boundingBox ?? g.computeBoundingBox();
      await breath();
    }
  };
  /** Takes over whatever modules have added since the last call: marks what is indoors, sorts big meshes, keeps still things still. Call it before they are drawn for the first time. */
  me.adopt = (more = false) => {
    scene.updateMatrixWorld(true);
    const inner = new Map();
    for (const r of ctx.rooms) r.group.traverse((o) => inner.set(o, r));
    const used = new Map();
    scene.traverse((o) => {
      if (o.isMesh) used.set(o.geometry, (used.get(o.geometry) ?? 0) + 1);
    });
    scene.traverse((o) => {
      if (!o.isMesh || seen.has(o) || o.isSkinnedMesh || o.userData.herdFar) return;
      const g = o.geometry;
      if (!g?.attributes?.position) return;
      seen.add(o);
      const r = inner.get(o),
        M = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of M) {
        if (!m) continue;
        if (r) {
          if (m.userData.roof) m.userData.roof.value = 1;
        } else if (m.userData.roof) {
          if (m.userData.roof.value === 0 && / skin$/.test(o.name) && still(o))
            m.userData.roof.value = -1; /* the outer shells of the academic buildings: what a room's lamps would light through its glass */
        } else if (
          m.isMeshStandardMaterial &&
          !m.userData.painted &&
          !m.userData.rain &&
          !m.transparent &&
          !m.alphaTest &&
          m.roughness > 0.6 &&
          m.metalness < 0.3 &&
          !o.isInstancedMesh
        ) {
          m.userData.rain = true;
          wettable(m);
        }
      }
      if (LOW && r && o.castShadow) o.castShadow = false; // the walls and slabs outside still shade the room
      if (o.userData.cells || o.userData.live || Object.values(o.geometry.morphAttributes ?? {}).length) return;
      const tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (o.isInstancedMesh) {
        if (r && o.layers.mask === 1) shadeOf(o);
        if (o.count >= 12 && tri * o.count > 1500 && o.instanceMatrix.usage !== T.DynamicDrawUsage && !r)
          herds.push({ o, wait: o.instanceMatrix.version, t: 0 });
        else if (still(o) && o.material.depthTest !== false && o.layers.mask === 1) {
          const l = new Lone(o);
          l.room = r;
          lone.push(l);
        }
        return;
      }
      if (big(o, tri) && used.get(g) === 1 && still(o)) {
        const c = new Cells(o, r ? 7 : 26, sorted.get(o));
        c.room = r;
        cells.push(c);
        if (LOW) slim(o);
        else if (fits(o)) pre.wait.push(o);
      } else if (o.parent && still(o) && o !== me.sky && !o.material.isShaderMaterial && o.layers.mask === 1) {
        g.boundingSphere ?? g.computeBoundingSphere();
        if (g.boundingSphere.radius < 40) {
          const l = new Lone(o);
          l.room = r;
          lone.push(l);
        }
        if (pre && tri >= 300 && g.boundingSphere.radius > 0.7 && fits(o)) pre.wait.push(o);
      }
    });
    for (const r of ctx.rooms)
      if (!roomBox.has(r)) {
        const b = new T.Box3();
        r.group.traverse((o) => {
          if (o.isMesh && !o.isInstancedMesh && o.geometry?.boundingSphere && o.frustumCulled) {
            o.geometry.boundingBox ?? (o.geometry.attributes.position.array.length && o.geometry.computeBoundingBox());
            if (o.geometry.boundingBox) b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
          }
        });
        if (b.isEmpty()) b.setFromCenterAndSize(new T.Vector3(r.x, r.y + 1.5, r.z), new T.Vector3(20, 4, 20));
        roomBox.set(r, b);
      }
    if (!more) contacts();
    dirty = true;
  };
  const still = (o) => {
    for (let p = o; p && p !== scene; p = p.parent) if (p.userData.live || p.userData.moves) return false;
    return true;
  };
  /** Phones: the numbers are on the graphics card now, the copy in memory can go. */
  const slim = (o) => {
    if (!o.userData.build) return;
    const g = o.geometry;
    g.boundingBox ?? g.computeBoundingBox();
    const free = function () {
      if (this.version > 0) return; // something changes this shape while one plays (the koi): it needs its numbers
      this.array = new this.array.constructor(0);
    };
    for (const k in g.attributes) {
      const a = g.attributes[k];
      (a.isInterleavedBufferAttribute ? a.data : a).onUpload(free);
    }
  };
  /** Furniture was moved or swapped: its soft patches on the floor again. */
  me.contacts = () => {
    patchN = -1;
    contacts();
    dirty = true;
  };
  // ---- what to draw from here
  let tick = 0,
    tickT = 0,
    dirty = true,
    eye0 = new T.Vector3(1e9),
    dir0 = new T.Vector3(),
    d1 = new T.Vector3();
  let slowT = 0;
  function choose(dt, force, all) {
    tickT -= dt;
    if ((slowT -= dt) < 0) {
      slowT = 0.7;
      dirty = true;
    }
    camera.getWorldDirection(d1);
    const eye = camera.position,
      turned = d1.dot(dir0) < 0.985,
      went = eye.distanceToSquared(eye0) > 2.2;
    if (!force && !dirty && (tickT > 0 || (!turned && !went))) return;
    tickT = 0.12;
    dirty = false;
    tick++;
    if (all === null) tick += 9;
    eye0.copy(eye);
    dir0.copy(d1);
    const f0 = camera.fov;
    camera.fov = Math.min(150, f0 * 1.22 + 6);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _f.setFromProjectionMatrix(_m);
    camera.fov = f0;
    camera.updateProjectionMatrix();
    for (const c of cells) if (!c.room || c.room.group.visible) c.update(eye, _f, all);
    for (let i = herds.length - 1; i >= 0; i--) {
      const h = herds[i];
      if (!h.herd) {
        if (h.o.instanceMatrix.version !== h.wait) herds.splice(i, 1);
        else if ((h.t += 1) > 2) h.herd = new Herd(h.o);
        else dirty = true;
        if (!h.herd) continue;
      }
      if (h.o.instanceMatrix.version !== h.herd.v) {
        h.herd.release();
        herds.splice(i, 1);
        continue;
      }
      h.herd.update(eye, _f, all);
    }
    for (const l of lone) l.update(eye, _f, tick);
    if (pre?.wait.length) enlist();
  }
  /** Rooms: only the one you are in, and those you can really look into. Phones are stricter. */
  me.cull = (x, y, z, indoors) => {
    ctx.cull(x, y, z);
    if (y > 1000) return;
    for (const r of ctx.rooms) {
      if (!r.group.visible) continue;
      const b = roomBox.get(r);
      if (!b) continue;
      const dx = Math.max(b.min.x - x, 0, x - b.max.x),
        dz = Math.max(b.min.z - z, 0, z - b.max.z),
        dy = Math.max(b.min.y - y - 1.5, 0, y - b.max.y);
      if (dy > (LOW ? 2.5 : 4.5) || Math.hypot(dx, dz) > (LOW ? (indoors ? 7 : 17) : indoors ? 24 : 48)) r.group.visible = false;
    }
  };

  // ---- quality that follows the machine, slowly
  const LADDER = post
    ? [
        [1, 0],
        [1, 1],
        [0.85, 1],
        [0.85, 2],
        [0.7, 2],
        [0.55, 2],
      ]
    : POTATO
      ? [
          [0.85, 0, 0.8],
          [0.72, 0, 0.7],
          [0.6, 0, 0.6],
          [0.5, 0, 0.5],
          [0.42, 0, 0.45],
        ]
      : LOW
        ? [
            [1, 0],
            [0.85, 0],
            [0.72, 0, 0.85],
            [0.6, 0, 0.7],
            [0.6, 0, 0.5],
          ]
        : [
            [1, 0],
            [0.85, 0],
            [0.7, 0],
            [0.55, 0],
          ];
  let step = 0,
    times = [],
    quiet = 5,
    bad = 0,
    good = 0,
    ups = 0,
    still0 = 0;
  const base = () => {
    const w = innerWidth,
      h = innerHeight,
      most = POTATO ? 0.8e6 : LOW ? 1.1e6 : post ? 3.4e6 : 3.6e6;
    return Math.min(devicePixelRatio || 1, SAVE ? 1 : LOW ? 1.5 : 2, Math.sqrt(most / (w * h)));
  };
  const want = { res: 'auto', view: 1, cap: 0 };
  /** The player's settings: res 'auto' or 0.5 to 1, view 0.6 to 1.4, cap in frames a second (0: none), step: where the automatic quality was last time. */
  me.prefs = (o) => {
    if (o.step !== undefined) step = Math.min(LADDER.length - 1, Math.max(0, o.step - 1));
    for (const k in want) if (o[k] !== undefined) want[k] = o[k];
    times = [];
    bad = good = 0;
    me.size();
  };
  me.size = () => {
    FAR = (LADDER[step][2] ?? 1) * want.view;
    const k = base() * (want.res === 'auto' ? LADDER[step][0] : want.res);
    renderer.setPixelRatio(k);
    renderer.setSize(innerWidth, innerHeight, false);
    if (post) {
      post.size(innerWidth * k, innerHeight * k);
      post.lite = LADDER[step][1];
    }
    camera.aspect = innerWidth / innerHeight;
    me.ratio = k;
    quiet = Math.max(quiet, 1.5);
    dirty = true;
  };
  /** Call with the true time between frames. */
  me.tune = (raw) => {
    if (raw > 0.4) {
      quiet = Math.max(quiet, 2);
      return;
    }
    if ((quiet -= raw) > 0) return;
    times.push(raw);
    if (times.length < 90 && times.reduce((a, b) => a + b, 0) < 3) return;
    times.sort((a, b) => a - b);
    const m = times[times.length >> 1],
      half = want.cap === 30,
      slow = half ? 0.045 : LOW ? 0.036 : 0.026,
      fast = half ? 0.0345 : LOW ? 0.0225 : 0.0145,
      awful = m > slow * 1.4;
    times = [];
    if (m > slow) {
      good = 0;
      if (step === LADDER.length - 1 && !POTATO && awful && ++still0 === 3) me.onSlow?.();
      /* nothing left to turn down here: the player is told about the plainest setting, once */ if (
        (++bad >= 2 || awful) &&
        step < LADDER.length - 1
      ) {
        step = Math.min(LADDER.length - 1, step + (awful ? 2 : 1));
        bad = 0;
        me.size();
        me.onStep?.(step);
      }
    } else {
      bad = 0;
      if (m < fast && step > 0 && ups < 2 && ++good >= 8) {
        step--;
        ups++;
        good = 0;
        me.size();
        me.onStep?.(step);
      }
    }
  };
  me.hush = (s = 3) => {
    quiet = Math.max(quiet, s);
    times = [];
  };

  // ---- lamps: only the nearest are real lights; they fade over instead of jumping
  const bulbs = scene.children.filter((o) => o.isPointLight).map((b) => ({ b, l: null, to: 0 }));
  ctx.light = (x, y, z, day, now) => {
    const L = ctx.lamps.map((l) => [Math.hypot(l.x - x, (l.y - y - 2) * 2.5, l.z - z), l]).sort((a, b) => a[0] - b[0]),
      top = L.slice(0, bulbs.length),
      hold = new Set(L.slice(0, bulbs.length + 2).map((q) => q[1])),
      have = new Set();
    for (const q of bulbs)
      if (q.l && (!hold.has(q.l) || now)) q.out = true;
      else if (q.l) {
        have.add(q.l);
        q.out = false;
      }
    for (const [, l] of top) {
      if (have.has(l)) continue;
      const q = bulbs.find((q) => q.out !== false && (now || q.b.intensity < 0.02 || !q.l));
      if (!q) continue;
      q.l = l;
      q.out = false;
      q.b.intensity = 0;
      q.b.position.set(l.x, l.y, l.z);
      q.b.color.set(l.color);
      q.b.distance = l.range;
      q.b.decay = l.day > 0 ? 2.004 : 2;
      /* lit by day: a lamp inside a room */ have.add(l);
    }
    for (const q of bulbs) {
      const l = q.l;
      q.to =
        !l || q.out ? 0 : l.power * (l.day * day + (1 - day)) * clamp((60 - Math.hypot(l.x - x, (l.y - y - 2) * 2.5, l.z - z)) / 15, 0, 1);
      if (now) q.b.intensity = q.to;
    }
  };
  const glide = (dt) => {
    const k = 1 - Math.exp(-dt * 6);
    for (const q of bulbs) q.b.intensity += (q.to - q.b.intensity) * k;
  };

  // ---- light that comes back from lit floors and from the night sky, so that the shaded side of things is never black
  const bounce = new T.HemisphereLight('#8ea3c8', '#ffdcae', 0),
    up1 = new T.Color(),
    up2 = new T.Color();
  scene.add(bounce);
  let glowL = 0;
  function reflect(x, y, z, night, dt, now) {
    let e = 0;
    for (const q of bulbs) {
      const b = q.b;
      if (b.intensity > 0) {
        const d = Math.hypot(b.position.x - x, b.position.y - y - 1, b.position.z - z);
        e += b.intensity / (d * d + 14);
      }
    }
    glowL = now ? e : glowL + (e - glowL) * (1 - Math.exp(-dt * 2.5));
    const k = Math.min(1, glowL * 0.34),
      n = night * (1 - 0.72 * me.inside);
    bounce.color.copy(up1.set('#7f95bd')).lerp(up2.set('#ffe4c0'), k * 0.55);
    bounce.groundColor.copy(up1.set('#59627a')).lerp(up2.set('#ffd9a6'), k);
    bounce.intensity = n * (0.24 + 0.42 * k);
  }

  // ---- one frame. o: { x, y, z of the player, roof: is there a ceiling, day 0..1, dt, wide: seen from far above }
  let sunT = 0,
    sx = 1e9,
    sz = 1e9,
    sy = 0,
    sd = new T.Vector3();
  me.sun = null;
  me.hemi = null;
  me.frame = ({ x = 0, y = 0, z = 0, roof = false, dt = 0.016, wide = false, now = false }) => {
    me.inside = now ? +roof : me.inside + ((roof ? 1 : 0) - me.inside) * (1 - Math.exp(-dt * (roof ? 1.6 : 2.6)));
    U.inside.value = me.inside;
    const d = U.day.value;
    U.folk.value = me.inside * (1 - d) * 0.26;
    me.adapt = 1 + me.inside * (d * 0.05 - (1 - d) * 0.24);
    reflect(x, y, z, 1 - d, dt, now);
    patchM.uniforms.uK.value = post ? 0.8 : 0.6;
    feet.material.uniforms.uK.value = post ? 1 : 0.85;
    patchM.uniforms.uG.value = feet.material.uniforms.uG.value = post
      ? 1 + Math.max(d, me.inside)
      : 1; /* with the effects on, a patch is mixed in before the tone curve, where a lit floor is far brighter than it looks: it has to be that much darker there to show at all */
    const s = me.sun;
    if (s) {
      const dir = s.userData.dir ?? sd;
      if (s.isSunLight) {
        s.position.copy(dir);
        s.shadow.camera.far = wide ? 330 : 110;
        s.shadow.split = wide ? 130 : 20;
        s.shadow.normalBias = wide ? 0.09 : 0.022;
        if (post && post.lite) {
          s.shadow.autoUpdate = false;
          if ((sunT -= dt) < 0) {
            sunT = post.lite > 1 ? 0.05 : 0.028;
            s.shadow.needsUpdate = true;
          }
        } else s.shadow.autoUpdate = true;
      } else {
        const st = 0.4;
        let far = Math.hypot(x - sx, z - sz) > 3 || Math.abs(y - sy) > 1 || dir.distanceToSquared(sd) > 1e-5;
        if ((sunT -= dt) < 0) far = true;
        if (far || now) {
          sunT = 2.5;
          sx = x;
          sz = z;
          sy = y;
          sd.copy(dir);
          const X = Math.round(x / st) * st,
            Z = Math.round(z / st) * st;
          s.target.position.set(X, y, Z);
          s.position.set(X + dir.x * 130, y + dir.y * 130, Z + dir.z * 130);
          s.target.updateMatrixWorld();
          s.updateMatrixWorld();
          s.shadow.needsUpdate = true;
        }
      }
    }
    if (s?.userData.dir) down.copy(s.userData.dir);
    shades();
    glide(dt);
    choose(dt, now || wide !== me.wide, now ? null : false);
    me.wide = wide;
  };
  me.draw = () => {
    const e = renderer.toneMappingExposure,
      i = renderer.info;
    renderer.toneMappingExposure = e * me.adapt;
    if (post) {
      i.autoReset = false;
      i.reset();
      const night = 1 - U.day.value;
      post.render(scene, camera, { glow: night * 0.32 + U.dusk.value * 0.05, shade: 1, first: pre && me.depthFirst ? twins() : null });
      i.autoReset = true;
    } else if (pre && me.depthFirst) {
      const ar = i.autoReset;
      i.autoReset = false;
      i.reset();
      renderer.render(twins(), camera);
      renderer.autoClear = false;
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.autoClear = true;
        i.autoReset = ar;
      }
    } else renderer.render(scene, camera);
    renderer.toneMappingExposure = e;
  };
  me.depthFirst = !!pre && new URLSearchParams(globalThis.location?.search ?? '').get('depth') !== '0'; // ?depth=0: without it, to compare
  me.warm = () => {
    if (post) renderer.setRenderTarget(post.main);
    try {
      renderer.compile(scene, camera);
    } finally {
      renderer.setRenderTarget(null);
    }
  };
  // pictures of rooms not seen yet go to the graphics card one by one, so that a door does not stutter
  const later = [];
  me.fetch = () => {
    for (const r of ctx.rooms)
      r.group.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          for (const k of ['map', 'emissiveMap']) if (m?.[k]?.isTexture && !later.includes(m[k])) later.push(m[k]);
      });
  };
  me.idle = () => {
    const t = later.pop();
    if (t) renderer.initTexture(t);
  };
  return me;
}
