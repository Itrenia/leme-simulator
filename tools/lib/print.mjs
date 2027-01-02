// What is in the world, as lines of text that can be compared. A refactor must not change one of them.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { GAME } from './boot.mjs';
import fs from 'node:fs';
const three = () =>
  import(pathToFileURL(['/engine', ''].map((d) => `${GAME}${d}/three.module.min.js`).find(fs.existsSync)).href + '?real-three');
const hash = (v) => createHash('sha1').update(v).digest('hex').slice(0, 10);
const num = (v) => (typeof v === 'number' ? +v.toFixed(3) + 0 : v);
const plain = (v, d = 0) => {
  if (v === null || v === undefined) return v;
  if (typeof v === 'number') return num(v);
  if (typeof v === 'function') return 'f';
  if (typeof v !== 'object') return v;
  if (v.isColor) return '#' + v.getHexString();
  if (v.isObject3D || v.isTexture || v.isBufferGeometry || d > 3) return 'o';
  if (Array.isArray(v)) return v.map((q) => plain(q, d + 1));
  return Object.fromEntries(
    Object.keys(v)
      .sort()
      .map((k) => [k, plain(v[k], d + 1)]),
  );
};
const arrays = new WeakMap();
const data = (a) => {
  if (!a) return '-';
  const q = a.isInterleavedBufferAttribute ? a.data.array : a.array;
  if (!q) return 'gone';
  if (!arrays.has(q)) arrays.set(q, hash(new Uint8Array(q.buffer, q.byteOffset, q.byteLength)));
  return a.count + ':' + arrays.get(q);
};
export async function world(G) {
  const T = await three(),
    c = G.ctx,
    out = {};
  const mats = new Map(),
    sort = (l) => l.sort();
  const shader = (m) => {
    if (m.isShaderMaterial) return hash(m.vertexShader + m.fragmentShader);
    const lib =
      T.ShaderLib[
        {
          MeshStandardMaterial: 'standard',
          MeshPhysicalMaterial: 'physical',
          MeshBasicMaterial: 'basic',
          MeshLambertMaterial: 'lambert',
          MeshPhongMaterial: 'phong',
          PointsMaterial: 'points',
          LineBasicMaterial: 'basic',
          SpriteMaterial: 'sprite',
        }[m.type]
      ] ?? T.ShaderLib.basic;
    const s = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, defines: {} };
    try {
      m.onBeforeCompile(s, {});
    } catch (e) {
      return 'broken ' + e.message;
    }
    return hash(s.vertexShader + s.fragmentShader) + Object.keys(s.uniforms).sort().join();
  };
  const mat = (m) => {
    if (!m) return 'none';
    if (!mats.has(m))
      mats.set(
        m,
        hash(
          JSON.stringify([
            m.type,
            m.color?.getHexString?.(),
            m.emissive?.getHexString?.(),
            num(m.roughness),
            num(m.metalness),
            num(m.opacity),
            m.transparent,
            m.side,
            m.depthWrite,
            m.vertexColors,
            !!m.map,
            m.alphaTest,
            m.polygonOffset,
            shader(m),
          ]),
        ),
      );
    return mats.get(m);
  };
  out.solids = sort(c.solids.map((s) => JSON.stringify(plain([s.poly, s.y0, s.y1, s.cam]))));
  for (const k of ['floors', 'ramps', 'lifts', 'lamps']) out[k] = sort(c[k].map((s) => JSON.stringify(plain(s))));
  for (const k of ['spots', 'people']) out[k] = sort(c[k].map((s) => JSON.stringify(plain({ ...s, body: 0 }))));
  out.rooms = sort(c.rooms.map((r) => JSON.stringify(plain([r.x, r.y, r.z, r.near, r.dy]))));
  out.places = Object.entries(c.places).map(([k, v]) => k + JSON.stringify(plain(v)));
  out.updates = [String(c.updates.length)];
  out.handled = sort(
    (globalThis.__handles ?? [])
      .filter((h) => !h.gone)
      .map((h) =>
        JSON.stringify([
          h.type,
          h.name,
          h.kind,
          plain({ ...h.o, mesh: 0, slot: h.o.slot ? 1 : 0, rides: 0, solid: 0 }),
          [h.c.x, h.c.y, h.c.z].map(num),
        ]),
      ),
  );
  const meshes = [];
  c.scene.updateMatrixWorld(true);
  c.scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
    const g = o.geometry,
      a = g?.attributes ?? {};
    meshes.push(
      [
        o.type,
        o.name,
        hash(
          Object.keys(a)
            .sort()
            .map((k) => k + data(a[k]))
            .join(),
        ),
        g?.index?.count ?? 0,
        o.isInstancedMesh ? o.count + data(o.instanceMatrix) + data(o.instanceColor) : '',
        [].concat(o.material).map(mat).join('+'),
        o.matrixWorld.elements.map((v) => num(v)).join(),
        o.castShadow,
        o.receiveShadow,
        o.renderOrder,
      ].join(' '),
    );
  });
  out.meshes = sort(meshes);
  return out;
}
export const brief = (w) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, `${v.length} ${hash(v.join('\n'))}`]));
/** All words in the source: text must survive a refactor, wherever it moves to. */
export async function words(dir) {
  const { parse } = await import('espree'),
    out = [];
  for (const f of fs.readdirSync(dir, { recursive: true })) {
    if (!f.endsWith('.js') || /three\.|_data\d?\.js$/.test(f)) continue;
    const look = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(look);
      const t = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : null;
      if (t !== null) {
        if (/[A-Za-z]{2}.* /.test(t)) out.push(t);
        return;
      }
      for (const k in n) if (k !== 'type' && k !== 'loc' && k !== 'range') look(n[k]);
    };
    look(parse(fs.readFileSync(dir + '/' + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }).body);
  }
  return { words: out };
}
/** The lines that are only in one of the two. */
export function diff(a, b, max = 6) {
  const out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const n = new Map();
    for (const l of a[k] ?? []) n.set(l, (n.get(l) ?? 0) + 1);
    const plus = [];
    for (const l of b[k] ?? []) n.get(l) ? n.set(l, n.get(l) - 1) : plus.push(l);
    const minus = [...n].flatMap(([l, c]) => Array(c).fill(l));
    if (plus.length || minus.length)
      out.push(
        `${k}: ${minus.length} gone, ${plus.length} new`,
        ...minus.slice(0, max).map((l) => '  - ' + l.slice(0, 260)),
        ...plus.slice(0, max).map((l) => '  + ' + l.slice(0, 260)),
      );
  }
  return out;
}
