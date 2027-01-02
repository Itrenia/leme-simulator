// Helpers of the canteen and the food row: frames along slanted walls, sign atlas, glass and contact shadows, surfaces with tiles and slats.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, roundRect, canvas, LOW } from '../../engine/kit.js';
import { indoor } from '../../engine/indoor.js';
/** A straight line in plan. u runs along it, v goes into the room. Objects placed through it line up with it. */
export class Frame {
  constructor(a, b, side) {
    // side: a point inside the room
    let dx = b[0] - a[0],
      dz = b[1] - a[1];
    const l = Math.hypot(dx, dz);
    dx /= l;
    dz /= l;
    let nx = -dz,
      nz = dx; // with rotation.y h: local z = (sin h, cos h), local x = (cos h, -sin h) = (nz, -nx)
    if ((side[0] - a[0]) * nx + (side[1] - a[1]) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    this.flip = Math.abs(nz - dx) + Math.abs(-nx - dz) > 0.01;
    Object.assign(this, { o: a, dx, dz, nx, nz, l, h: Math.atan2(nx, nz) });
  }
  at(u, v) {
    return [this.o[0] + this.dx * u + this.nx * v, this.o[1] + this.dz * u + this.nz * v];
  }
  poly(u0, u1, v0, v1) {
    return [this.at(u0, v0), this.at(u1, v0), this.at(u1, v1), this.at(u0, v1)];
  }
}
export const poly = (b, color, pts, y, down = false) => {
  const s = pts.map(([x, z]) => new T.Vector2(x, z)),
    p = [],
    n = [];
  for (const t of T.ShapeUtils.triangulateShape(s, [])) {
    const [A, B, C] = t.map((i) => pts[i]),
      up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0;
    for (const q of up !== down ? [A, B, C] : [A, C, B]) {
      p.push(q[0], y, q[1]);
      n.push(0, down ? -1 : 1, 0);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  b.add(g, color);
};
/** Pictures and light boxes: one canvas, one mesh. cells: name -> [x, y, w, h, draw(g, w, h)]. */
export class Atlas {
  constructor(cells) {
    this.cells = cells;
    this.p = [];
    this.uv = [];
    this.c = [];
    this.tex = canvas(1024, 1024, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 1024, 1024);
      for (const k in cells) {
        const [x, y, w, h, f] = cells[k];
        if (!f) continue;
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.translate(x, y);
        f(g, w, h);
        g.restore();
      }
    });
  }
  /** Upright picture, middle at x, y, z, looking along heading h. tilt leans it back. */
  quad(name, x, y, z, w, h, ry, k = 1, tilt = 0) {
    const [cx, cy, cw, ch] = this.cells[name],
      m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(tilt, ry, 0, 'YXZ')),
        new T.Vector3(1, 1, 1),
      ),
      v = new T.Vector3(),
      c = new T.Color().setScalar(k);
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      v.set((a - 0.5) * w, (b - 0.5) * h, 0).applyMatrix4(m);
      this.p.push(v.x, v.y, v.z);
      this.uv.push((cx + 1 + a * (cw - 2)) / 1024, 1 - (cy + ch - 1 - b * (ch - 2)) / 1024);
      this.c.push(c.r, c.g, c.b);
    }
  }
  /** Glowing box. */
  glow(color, x, y, z, w, h, d, ry = 0) {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed(),
      [cx, cy] = this.cells.white,
      c = new T.Color(color);
    g.rotateY(ry);
    g.translate(x, y, z);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      this.p.push(q.getX(i), q.getY(i), q.getZ(i));
      this.uv.push((cx + 4) / 1024, 1 - (cy + 4) / 1024);
      this.c.push(c.r, c.g, c.b);
    }
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return new T.Mesh(g, new T.MeshBasicMaterial({ map: this.tex, vertexColors: true, toneMapped: false }));
  }
}
/** Glass panes and soft contact shadows, all in one see-through mesh. */
export class Clear {
  constructor() {
    this.p = [];
    this.c = [];
  }
  tri(a, b, c, A, B, C) {
    for (const [p, q] of [
      [a, A],
      [b, B],
      [c, C],
    ]) {
      this.p.push(...p);
      this.c.push(...q);
    }
  }
  quad(a, b, c, d, A, B = A, C = A, D = A) {
    this.tri(a, b, c, A, B, C);
    this.tri(a, c, d, A, C, D);
  }
  glass(
    ax,
    az,
    bx,
    bz,
    y0,
    y1,
    a = 0.1,
    col = [0.17, 0.24, 0.25] /* unlit, so a pale colour here lays a white veil over all that is behind it */,
  ) {
    this.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [...col, a], [...col, a], [...col, a * 1.7], [...col, a * 1.7]);
  }
  shade(x, y, z, w, d, ry = 0, a = 0.3, s = 0.3) {
    const c = Math.cos(ry),
      n = Math.sin(ry),
      q = (u, v) => [x + c * u + n * v, y, z - n * u + c * v],
      i = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ],
      I = i.map((p) => q(p[0] * 0.75, p[1] * 0.75)),
      O = i.map((p) => q(p[0] + Math.sign(p[0]) * s, p[1] + Math.sign(p[1]) * s)),
      K = [0.1, 0.09, 0.08, a],
      Z = [0.1, 0.09, 0.08, 0];
    this.quad(...I, K);
    for (let k = 0; k < 4; k++) this.quad(I[k], I[(k + 1) % 4], O[(k + 1) % 4], O[k], K, K, Z, Z);
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4));
    g.computeBoundingSphere();
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
    m.renderOrder = 2;
    return m;
  }
}
/** Floor tiles, ceiling slats and wall tiles, drawn by the shader, lined up with heading h. */
export function surfaces(h, slats = 0.18) {
  const m = painted({ roughness: 0.42, metalness: 0 }, 0.45),
    old = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    old(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `#include <alphamap_fragment>
{ vec3 gn=normalize(cross(dFdx(vW),dFdy(vW))); vec2 q=mat2(${Math.cos(h).toFixed(4)},${Math.sin(h).toFixed(4)},${(-Math.sin(h)).toFixed(4)},${Math.cos(h).toFixed(4)})*vW.xz; 
 if(gn.y>.7){ vec2 t=q/.6, e=min(fract(t),1.-fract(t)), f=fwidth(t); float l=1.-smoothstep(.004,.004+max(f.x,.006),e.x)*smoothstep(.004,.004+max(f.y,.006),e.y); float far=clamp(1.-max(f.x,f.y)*1.6,0.,1.); diffuseColor.rgb*=1.-.3*l*far; float id=h3(vec3(floor(t),1.)+.5); diffuseColor.rgb*=.965+.07*id; float sp=h3(floor(vec3(q*70.,3.))+.5); diffuseColor.rgb*=1.-.16*step(.9,sp)*clamp(1.-f.x*9.,0.,1.); }
 else if(gn.y<-.7){ float t=q.y/${slats.toFixed(3)}, f=fwidth(t), e=abs(fract(t)-.5); float l=smoothstep(.36,.36+max(f,.03),e); diffuseColor.rgb*=1.-.62*mix(l,.25,clamp(f*1.4,0.,1.)); }
 else { float a=abs(gn.x*${Math.cos(h).toFixed(4)}-gn.z*${Math.sin(h).toFixed(4)})>.7?q.y:q.x; vec2 t=vec2(a/.15,vW.y/.075), e=min(fract(t),1.-fract(t)), f=fwidth(t); float l=1.-smoothstep(.02,.02+max(f.x,.03),e.x)*smoothstep(.04,.04+max(f.y,.05),e.y); diffuseColor.rgb*=(1.-.28*l*clamp(1.-max(f.x,f.y),0.,1.))*(.94+.1*h3(vec3(floor(t),2.)+.5)); } }`,
    );
  };
  m.customProgramCacheKey = () => 'canteen' + h.toFixed(3) + slats;
  return m;
}
const round4 = (w, d, r, h, n = 2) => {
    const g = new T.ExtrudeGeometry(roundRect(w, d, r), { depth: h, bevelEnabled: false, curveSegments: n });
    g.rotateX(-Math.PI / 2);
    return g;
  },
  cache = {};
export const top = (w, d, r = 0.08, h = 0.04) => (cache[[w, d, r, h]] ??= round4(w, d, r, h));
/** Moulded chair: shell takes the instance colour. */
export function chairs(list, colors, fill = null) {
  const b = new Build(),
    P = [
      [0.2, 0.437],
      [0.16, 0.452],
      [0.02, 0.44],
      [-0.13, 0.432],
      [-0.19, 0.46],
      [-0.222, 0.56],
      [-0.245, 0.7],
      [-0.268, 0.83],
    ].map(([z, y]) => new T.Vector3(0, y, z)),
    C = new T.CatmullRomCurve3(P),
    q = new T.Vector3(),
    d = new T.Vector3();
  b.surface('plastic')
    .sheet(
      '#fff',
      new T.Matrix4(),
      LOW ? 8 : 12,
      LOW ? 9 : 15,
      (u, w0, o) => {
        const v = w0 * 0.45 + (1 - Math.cos(w0 * Math.PI)) * 0.275,
          a = u * Math.PI * 2,
          c = Math.cos(a),
          e = Math.min(1, Math.min(v / 0.09, (1 - v) / 0.1)),
          r = 0.4 + 0.6 * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)),
          x = Math.sign(c) * Math.abs(c) ** 0.7 * (v < 0.5 ? 0.225 : 0.215 - (v - 0.5) * 0.05) * r,
          t = Math.sin(a) * 0.0065;
        C.getPoint(Math.min(0.999, Math.max(0.001, v)), q);
        C.getTangent(Math.min(0.999, Math.max(0.001, v)), d);
        const up = x * x * (v < 0.42 ? 0.45 : 1.15);
        o.set(x, q.y + -d.z * (t + up), q.z + d.y * (t + up));
      },
      { loop: true, ends: true, kind: 9 },
    )
    .surface();
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    b.bar(
      '#4b4038',
      new T.Vector3(x * 0.205, 0, z * 0.2 - 0.01),
      new T.Vector3(x * 0.145, 0.435, z * 0.13 - 0.01),
      0.0095,
      LOW ? 4 : -7,
      0.0145,
    );
  b.bar('#4b4038', new T.Vector3(-0.15, 0.415, -0.12), new T.Vector3(0.15, 0.415, -0.12), 0.01, 4).bar(
    '#4b4038',
    new T.Vector3(-0.15, 0.42, 0.11),
    new T.Vector3(0.15, 0.42, 0.11),
    0.01,
    4,
  );
  const m = new T.InstancedMesh(b.geo(), indoor(painted({ roughness: 0.55 }, 0.3), { fill }), list.length),
    M = new T.Matrix4(),
    c = new T.Color();
  list.forEach(([x, y, z, h, k], i) => {
    M.makeRotationY(h).setPosition(x, y, z);
    m.setMatrixAt(i, M);
    m.setColorAt(i, c.set(colors[k % colors.length]));
  });
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}
/** Boxes that can appear, move and vanish. set(name, [[x, y, z, w, h, d, ry, color], ...]) or set(name, []) */
export function props(n = 60) {
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.6 }), n),
    S = {},
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    c = new T.Color(),
    Y = new T.Vector3(0, 1, 0);
  m.frustumCulled = false;
  m.count = 0;
  m.set = (k, a) => {
    S[k] = a;
    let i = 0;
    for (const g in S)
      for (const [x, y, z, w, h, d, r, col] of S[g]) {
        if (i >= n) break;
        m.setMatrixAt(i, M.compose(new T.Vector3(x, y + h / 2, z), q.setFromAxisAngle(Y, r), new T.Vector3(w, h, d)));
        m.setColorAt(i++, c.set(col));
      }
    m.count = i;
    m.visible = i > 0;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  m.setColorAt(0, c.set('#fff'));
  m.has = (k) => !!S[k]?.length;
  return m;
}
// ---- drawing on the atlas
export const F = 'Archivo, Arial, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
export const text = (g, t, x, y, s, col, w = 700, al = 'left', max = 9999) => {
  g.fillStyle = col;
  g.textAlign = al;
  g.textBaseline = 'middle';
  do {
    g.font = `${w} ${s}px ${F}`;
    s *= 0.95;
  } while (g.measureText(t).width > max && s > 6);
  g.fillText(t, x, y);
};
/** Lit board of a stall: name, dishes with prices, little plates of food. */
export const board = (name, zh, bg, fg, items, food) => (g, w, h) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  text(g, name, 12, 26, 32, fg, 800, 'left', w * 0.66);
  text(g, zh, w - 12, 26, 27, fg, 700, 'right', w * 0.3);
  g.fillStyle = '#fffdf5';
  g.fillRect(0, 50, w, h - 50);
  for (let i = 0; i < 4; i++) {
    const x = 34 + (i % 2) * 58,
      y = 79 + (i >> 1) * 54;
    g.fillStyle = '#d9dcd8';
    g.beginPath();
    g.ellipse(x, y + 3, 27, 22, 0, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(x, y, 26, 21, 0, 0, 7);
    g.fill();
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4,
        r = Math.sqrt(k / 26) * 16;
      g.fillStyle = food[(i + ((k * 7) % 5 > 2 ? 1 : 0)) % food.length];
      g.beginPath();
      g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 5, 3.4, a, 0, 7);
      g.fill();
    }
  }
  const L = Math.ceil(items.length / 2);
  items.forEach(([d, p], i) => {
    const x = 136 + (i >= L ? 190 : 0),
      y = 69 + (i % L) * 25.5;
    text(g, d, x, y, 16.5, '#26282a', 600, 'left', 128);
    text(g, p, x + 176, y, 16.5, '#c23a22', 800, 'right');
  });
};
