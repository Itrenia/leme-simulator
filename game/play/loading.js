// Builds the places: the ones for the first picture at once, the others while one already walks. Shaders go to the graphics card piece by piece.
import { PLACE as PLACE_PARTS } from '../index.js';
import * as T from '../engine/three.module.min.js';
import { Build, detail } from '../engine/kit.js';
import * as PLAN from '../engine/plan.js';
import * as ui from '../engine/ui.js';
import { M } from './state.js';
import { renderer, scene, camera, ctx, pic } from './stage.js';
// crouch and sprint
const QL = new URLSearchParams(location.search);
/* ?only=studio,academic loads just those */ const only = QL.get('need') === 'playground' ? 'playground' : QL.get('only'),
  PART = Object.fromEntries(PLACE_PARTS.map((p) => [p.id, p])),
  MODULES = only ? only.split(',') : PLACE_PARTS.map((p) => p.id),
  broken = [];
ctx.ui = ui;
ctx.startAt = M.S.at;
// Built in two goes: what the title picture and the first morning need, then the other rooms while the title stands or one is already walking. ctx.breath() inside a module lets a frame through.
const GUESS = {
  boba: [6.5, 0, -2.9, 'centre'],
  build: [-45.5, 18.8, -48, 'studio'],
  nap: [-18.4, 18.8, -52.5, 'studio'],
  crit: [-84.6, 18.8, -30.5, 'studio'],
  laser: [-25.3, 5, -95, 'fablab'],
  book: [-37.5, 0.1, 43.3, 'library'],
  lecture: [-121.1, 0.6, 51, 'classrooms'],
  print: [-41.1, 18.8, 34.9, 'classrooms'],
  kopi: [-78.9, 5, -40.4, 'canteen'],
  lunch: [-81.8, 5, -40, 'canteen'],
  sleep: [106.9, 18.6, -101.9, 'hostelroom'],
}; // where things will be, until their room is there
const nearS = M.S.at
    ? Object.values(GUESS).find((g) => Math.abs(g[1] - M.S.at[1]) < 2 && Math.hypot(g[0] - M.S.at[0], g[2] - M.S.at[2]) < 60)?.[3]
    : null,
  FIRST =
    (QL.has('need') && !QL.has('staged')) || only || (M.S.at && M.S.at[1] > 1 && M.S.at[0] < 900 && !nearS)
      ? MODULES
      : MODULES.filter((m) => PART[m]?.first || m === nearS || (m === 'dhs' && M.S.at?.[0] > 900)),
  LATER = MODULES.filter((m) => !FIRST.includes(m));
let sliceT = performance.now();
M.built = !LATER.length;
const nextFrame = () =>
  new Promise((r) => {
    const t = setTimeout(r, 90);
    requestAnimationFrame(() => {
      clearTimeout(t);
      setTimeout(r);
    });
  });
ctx.breath = async () => {
  if (performance.now() - sliceT > 9) {
    await nextFrame();
    sliceT = performance.now();
  }
};
// A room that is built while one walks is not drawn in halves: what its module puts into the scene is kept out of the picture (held) until all of it is there and its shaders are ready on the graphics card.
// Without this the first picture with a new material waits for its shader, and walking stutters. What a frame itself adds (people who come near, rain) and Leme are never held.
M.held = null;
M.inFrame = false;
M.loading = true;
const holds = new Set();
{
  const add = scene.add;
  scene.add = function (...a) {
    if (M.held && !M.inFrame) for (const o of a) if (o?.isObject3D && (M.loading || o !== M.leme?.g)) M.held.add(o);
    return add.apply(this, a);
  };
}
const drawAll = () => {
  if (!holds.size) return pic.draw();
  const H = [];
  for (const q of holds) for (const o of q) if (o.visible) H.push(o);
  for (const o of H) o.visible = false;
  try {
    pic.draw();
  } finally {
    for (const o of H) o.visible = true;
  }
};
/** Sends the shaders of these things to the graphics card, which works on them while the next thing is built here. Gives back the materials.
 * early: before pic.adopt() has seen them. adopt gives plain outdoor materials a wet look, which is another shader: those wait for pic.warm() (the test is the one in gfx.js; if it drifts, a few shaders are made twice, nothing else). */
const shade = (H, early = false) => {
  const M = new Set(),
    off = [],
    lit = (o) => {
      let f = false;
      o.traverse((q) => {
        f ||= !!q.isLight;
      });
      return f;
    },
    wet = (q, m) =>
      m?.isMeshStandardMaterial &&
      !m.userData.painted &&
      !m.userData.rain &&
      !m.transparent &&
      !m.alphaTest &&
      m.roughness > 0.6 &&
      m.metalness < 0.3 &&
      !q.isInstancedMesh;
  if (!H.length) return M;
  if (early)
    for (const o of H)
      o.traverse((q) => {
        if (q.isMesh && q.material && [].concat(q.material).some((m) => wet(q, m))) {
          off.push([q, q.material]);
          q.material = null;
        }
      });
  if (pic.post) renderer.setRenderTarget(pic.post.main);
  try {
    if (H.some(lit)) for (const m of renderer.compile(scene, camera)) M.add(m);
    else for (const o of H) for (const m of renderer.compile(o, camera, scene)) M.add(m);
  } catch (e) {
    console.error('shaders:', e.stack ?? e);
    M.clear();
  } finally {
    renderer.setRenderTarget(null);
    for (const [q, m] of off) q.material = m;
  }
  return M;
};
const heldNow = (H = M.held) => [...H].filter((o) => o.parent === scene);
/** Comes back when the graphics card has done all it was given so far. Asked with a fence, which never makes the page wait (asking a shader whether it is ready does, as long as the card is busy). */
const caught = async (ms = 2500) => {
  const gl = renderer.getContext(),
    f = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
    t = performance.now();
  if (!f) return;
  gl.flush();
  try {
    while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - t < ms) await new Promise((r) => setTimeout(r, 20));
  } finally {
    gl.deleteSync(f);
  }
};
/** The same while one walks, and then a wait until all are ready. A room has dozens of shaders: sent at once they hold up the pictures, so they go one by one, the next when the card is through with the last.
 * For that one thing of each kind (material, instanced or not, which numbers its shape has) is sent alone; then all of them, which finds what the kinds have missed. */
const ready = async (H) => {
  const t = performance.now(),
    P = renderer.info.programs,
    ok = (m) => renderer.properties.get(m).currentProgram?.isReady?.() !== false,
    kinds = new Set(),
    one = [];
  for (const o of heldNow(H))
    o.traverse((q) => {
      if (!(q.isMesh || q.isPoints || q.isLine || q.isSprite) || !q.material) return;
      const g = q.geometry,
        k =
          []
            .concat(q.material)
            .map((m) => m?.uuid)
            .join() +
          (q.isInstancedMesh ? 'i' + !!q.instanceColor : '') +
          (q.isSkinnedMesh ? 's' : '') +
          (q.isBatchedMesh ? 'b' : '') +
          (q.receiveShadow ? 'r' : '') +
          (g?.attributes ? Object.keys(g.attributes).join() + Object.keys(g.morphAttributes ?? {}).length : '');
      if (!kinds.has(k)) {
        kinds.add(k);
        one.push(q);
      }
    });
  for (const q of one) {
    const n = P.length;
    shade([q]);
    if (P.length > n) await caught();
  }
  const M = shade(heldNow(H));
  await caught(8000);
  for (const m of M) while (!ok(m) && performance.now() - t < 12000) await new Promise((r) => setTimeout(r, 40));
};
async function make(m) {
  const file = PART[m]?.file ?? `places/campus/${m}.js`;
  Build.turn++;
  Build.busy = true;
  try {
    const mod = await import('../' + file).catch(() => import(`../${file}?again=1`));
    await nextFrame();
    sliceT = performance.now();
    const t0 = sliceT;
    detail.k = PART[m]?.detail ?? 1;
    await mod.default(ctx, { T, PLAN });
    ctx.took = { ...ctx.took, [m]: Math.round(performance.now() - t0) };
  } catch (e) {
    if (!/fetch|import/i.test(e.message) || m === QL.get('need')) console.error(`module ${m}:`, e.stack ?? e);
    broken.push(m);
  } finally {
    detail.k = 1;
    Build.busy = false;
  }
}

export { PART, broken, GUESS, FIRST, LATER, nextFrame, holds, drawAll, shade, heldNow, ready, make };
