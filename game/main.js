// Leme Simulator: a week in the life of an architecture student. The day, the tasks, walking, camera, screen.
import { BACKPAT } from './anim_backpat.js';
import { PUSH, PUNCH } from './anim_brawl.js';
import { limp } from './ragdoll.js';
import * as T from './three.module.min.js';
import { U, Build, painted, clamp, canvas as tex, TIER, LOW, POTATO, detail } from './kit.js';
import { createGfx, makeSun } from './gfx.js';
import * as PLAN from './plan.js';
import { createCtx } from './core.js';
import { createSky } from './sky.js';
import { doomscroll } from './reels.js';
import * as PEOPLE from './people.js';
const { person, cat, paperModel } = PEOPLE;
import * as mg from './games.js';
import * as ui from './ui.js';
import { DANCES, danceOf } from './dances.js';
import { DRILL, create as makeDrill } from './workout_play.js';
const $ = (s) => document.querySelector(s),
  V = (x, y, z) => new T.Vector3(x, y, z),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const touch = ui.touch,
  OPT = ui.settings,
  gfx = TIER,
  low = LOW; // decided in kit.js: high, medium (the same shapes, no effects), low (phones: light models, fewer pixels)

// ---- what is remembered
const KEY = 'leme-sutd-1',
  fresh = () => ({
    week: 1,
    day: 0,
    min: 480,
    energy: 80,
    sanity: 75,
    cash: 40,
    done: {},
    best: { model: 0, laser: 0, panels: 0, notes: 0, site: 0 },
    floors: [{ x: 0, z: 0, w: 4, d: 4 }],
    shots: [],
    cats: 0,
    grades: [],
    mute: false,
  });
let S = fresh(),
  had = false;
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && o.best) {
    S = { ...S, ...o };
    for (const [k, v] of Object.entries(fresh())) S[k] ??= v;
    if (![0, 1, 2, 3, 4].includes(S.day)) S.day = 0;
    had = true;
  }
} catch {
  /* no storage here: play without */
}
if (S.mute) {
  S.mute = false;
  OPT.sound = 0;
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {
    /* fine */
  }
};

// ---- the week. A task sits at a place; doing it takes time and energy
const TASK = {
  kopi: { t: 'Kopi at the canteen', a: 'Take the kopi order', m: 20, h: [7, 21], shut: 'The drinks stall is closed. Opens 7 am.' },
  lecture: { t: 'Survive the 2 hour lecture', a: 'Sit down for lecture', m: 120, h: [8, 18], shut: 'No more lectures today. Opens 8 am.' },
  site: { t: 'Site photos around campus', a: '', m: 0 },
  laser: { t: 'Laser cut the floor plates', a: 'Use the laser cutter', m: 60, h: [8, 22], shut: 'Fab Lab machines are off. Back at 8 am.' },
  build: { t: 'Build the model', a: 'Build the model', m: 150, h: [0, 30] },
  print: { t: 'Print the A1 panels', a: 'Use the plotter', m: 45, h: [0, 30] },
  lunch: { t: 'Eat an actual meal', a: 'Chicken rice, $4.50', m: 30, h: [8, 20.5], shut: 'Stall is closed. Everyone is sad.' },
  boba: { t: 'Bubble tea', a: 'Bubble tea, $5', m: 10, h: [10, 22], shut: 'Opens at 10 am.' },
  cat: { t: 'Say hello to a cat', a: 'Pet the cat', m: 5 },
  crit: { t: 'Final crit, by 6 pm', a: 'Start the crit', m: 90, h: [8, 18], shut: 'The jury has gone home.' },
  nap: { t: '', a: 'Nap here', m: 45, h: [0, 30] },
  book: { t: 'Find a precedent', a: 'Look for the precedent book', m: 40, h: [8, 22], shut: 'Library is closed.' },
  sleep: { t: 'Go home and sleep', a: 'Sleep', m: 0, h: [0, 30] },
};
const WEEK = [
  ['Monday', 'The brief is out', ['kopi', 'lecture', 'site', 'sleep']],
  ['Tuesday', 'Make something, anything', ['kopi', 'laser', 'build', 'lunch', 'sleep']],
  ['Wednesday', 'Free afternoon, in theory', ['book', 'boba', 'cat', 'laser', 'sleep']],
  ['Thursday', 'The night before', ['lunch', 'build', 'print', 'sleep']],
  ['Friday', 'Crit day', ['kopi', 'crit', 'sleep']],
];
const SITES = [
  [-6, 14, 'The Campus Centre', 'Everybody crosses here. You count forty people in five minutes.'],
  [84, -68, 'The old timber house', 'No nails. The joints do all the work.'],
  [70, -165, 'The pond', 'Two degrees cooler here. You write that down.'],
].map((q, i) => {
  const c = [null, PLAN.HOUSES[3].c, PLAN.HOUSES[1].c][i];
  return c ? [c[0] + (i === 1 ? -7 : 10), c[1] + (i === 1 ? 0 : 6), q[2], q[3]] : q;
});
let feat = null;
/* feat.js: phone, friends, jobs, weather, photos, balance */ let track = null;
const today = () => WEEK[S.day][2],
  isDone = (id) => !!S.done[id];

// ---- picture
const canvas = $('#view'),
  renderer = new T.WebGLRenderer({ canvas, antialias: !POTATO, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has('shaders');
renderer.extensions.has('WEBGL_multi_draw'); // asking every shader for its error text makes the page wait for the graphics card: only with ?shaders
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.1, 900);
scene.fog = new T.Fog('#c5d5dc', low ? 85 : 130, low ? 420 : 620);
await document.fonts?.load?.('800 40px Archivo').catch(() => 0);
await new Promise((r) => setTimeout(r, 30));
const ctx = createCtx(scene, low),
  PLACE = ctx.places,
  sky = createSky(scene),
  hemi = new T.HemisphereLight('#cfe4f2', '#8a8264', 1),
  sun = makeSun();
scene.add(hemi, sun, sun.target);
const pic = createGfx({ renderer, scene, camera, ctx });
pic.sun = sun;
pic.hemi = hemi;
ctx.night = 0;
ctx.U = U;
let hands = null;
try {
  hands = (await import('./hands.js')).attach(ctx);
} catch (e) {
  console.error('hands:', e.stack ?? e);
} // things one can take hold of: docs/HANDS.md
let next = null;
try {
  next = (await import('./next_move.js')).attach(ctx);
} catch (e) {
  console.error('next_move:', e.stack ?? e);
} // crouch and sprint
const MODULES = [
    'ground',
    'academic',
    'centre',
    'hostel',
    'sports',
    'landscape',
    'city',
    'bikes',
    'studio',
    'fablab',
    'library',
    'classrooms',
    'canteen',
    'hostelroom',
    'dress',
    'life',
    'stef',
    'dhs',
  ],
  broken = [];
{
  const only =
    new URLSearchParams(location.search).get('need') === 'playground' ? 'playground' : new URLSearchParams(location.search).get('only');
  if (only) MODULES.splice(0, 99, ...only.split(','));
}
/* ?only=studio,academic loads just those */ ctx.ui = ui;
const WHERE = {
  ground: 'the ground and the paths',
  academic: 'buildings 1, 2, 3 and 5',
  centre: 'the Campus Centre',
  hostel: 'the hostels',
  sports: 'the sports centre',
  landscape: 'the rain trees',
  bikes: 'the bicycle racks',
  city: 'Changi, all around',
  studio: 'Studio 3',
  fablab: 'the Fab Lab',
  library: 'the library',
  classrooms: 'the lecture theatre',
  canteen: 'the canteen',
  hostelroom: 'your room',
  dress: 'the small things outside',
  life: 'everybody else',
  stef: 'Stef',
  dhs: 'the way to Dunman High',
};
ctx.startAt = S.at;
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
const WEIGHT = { ground: 3, academic: 5, centre: 6, landscape: 9, fablab: 6, hostelroom: 4, canteen: 3 },
  OUT = ['ground', 'academic', 'hostel', 'hostelroom', 'landscape', 'centre', 'sports', 'city', 'bikes'],
  QL = new URLSearchParams(location.search),
  nearS = S.at
    ? Object.values(GUESS).find((g) => Math.abs(g[1] - S.at[1]) < 2 && Math.hypot(g[0] - S.at[0], g[2] - S.at[2]) < 60)?.[3]
    : null,
  FIRST =
    (QL.has('need') && !QL.has('staged')) || QL.has('only') || (S.at && S.at[1] > 1 && S.at[0] < 900 && !nearS)
      ? MODULES
      : MODULES.filter((m) => OUT.includes(m) || m === nearS || (m === 'dhs' && S.at?.[0] > 900)),
  LATER = MODULES.filter((m) => !FIRST.includes(m));
let sliceT = performance.now(),
  built = !LATER.length;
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
let held = null,
  inFrame = false,
  loading = true;
const holds = new Set();
{
  const add = scene.add;
  scene.add = function (...a) {
    if (held && !inFrame) for (const o of a) if (o?.isObject3D && (loading || o !== leme?.g)) held.add(o);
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
const heldNow = (H = held) => [...H].filter((o) => o.parent === scene);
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
  Build.turn++;
  Build.busy = true;
  try {
    const mod = await import(`./${m}.js`).catch(() => import(`./${m}.js?again=1`));
    await nextFrame();
    sliceT = performance.now();
    const t0 = sliceT;
    detail.k = { city: 0.45, landscape: 0.8, academic: 0.8, hostel: 0.6, sports: 0.8 }[m] ?? 1;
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
const pm = new T.PMREMGenerator(renderer),
  skyScene = new T.Scene(),
  skyCopy = new T.Mesh(sky.geometry, sky.material);
skyCopy.frustumCulled = false;
skyScene.add(skyCopy);
let env = null,
  envAt = -9;
// Behind the loading screen the graphics card has nothing to do, so each part's shaders go to it as soon as the part stands, and it works on them while the next part is built. For that the light must be as on the title picture already.
light(17.6);
{
  const all = FIRST.reduce((q, m) => q + (WEIGHT[m] ?? 2), 2);
  let done = 0;
  for (const m of FIRST) {
    ui.loading(done / all, `Drawing ${WHERE[m] ?? m}`);
    const H = (held = new Set());
    try {
      await make(m);
    } finally {
      held = null;
    }
    shade(heldNow(H), true);
    done += WEIGHT[m] ?? 2;
    ui.loading(done / all);
  }
}
loading = false;
pic.adopt();
function light(h) {
  // h: hour of the day, may run past 24
  const k = h % 24,
    e = Math.sin(((k - 7) / 12) * Math.PI),
    up = k > 6 && k < 20,
    az = ((k - 13) / 12) * Math.PI;
  U.day.value = clamp((up ? e : -1) * 4 + 0.35, 0, 1);
  U.dusk.value = up ? clamp(1 - Math.abs(e - 0.04) / 0.34, 0, 1) * 0.92 : 0;
  const d = U.day.value,
    night = 1 - d;
  const el = Math.max(e, 0.1);
  U.sun.value.set(-Math.sin(az) * 0.8, up ? e * 1.15 : -0.3, 0.42).normalize();
  const dir = d > 0.12 ? V(-Math.sin(az) * 0.8, el * 1.15, 0.42).normalize() : V(-0.4, 0.8, 0.3).normalize();
  sun.userData.dir = dir;
  sun.color.set(d > 0.12 ? '#fff1da' : '#8fb0e0').lerp(new T.Color('#ff9a5a'), U.dusk.value * 0.75);
  sun.intensity = d > 0.12 ? 3.3 * clamp(d, 0.25, 1) * (1 - U.dusk.value * 0.35) : 1.15;
  hemi.intensity = 1.25 - d * 0.31;
  /* bright enough to find one's way at night */ hemi.color.set('#6f86ad').lerp(new T.Color('#e4ebee'), d);
  hemi.groundColor.set('#2c2f35').lerp(new T.Color('#978c6b'), d);
  scene.fog.color
    .set('#0d1220')
    .lerp(new T.Color('#c3d5df'), d)
    .lerp(new T.Color('#d99a78'), U.dusk.value * 0.6);
  renderer.toneMappingExposure = 0.92 + night * 0.35;
  ctx.night = night;
  ctx.hour = h;
  for (const f of ctx.onNight ?? []) f(night, h);
  scene.environmentIntensity = 0.5 + d * 0.05;
  if (Math.abs(h - envAt) > (low ? 1.2 : 0.45)) {
    envAt = h;
    const n = pm.fromScene(skyScene, 0, 0.1, 1000);
    scene.environment = n.texture;
    env?.dispose();
    env = n;
  }
}

// ---- people, cats, bus, plane
let leme = person(S.outfit && S.outfit !== 'leme' ? 'leme:' + S.outfit : 'leme');
leme.g.userData.live = true;
scene.add(leme.g);
const OUTFITS = PEOPLE.OUTFITS ?? [{ id: 'leme', name: 'Studio black' }];
function wear(id) {
  const old = leme;
  try {
    leme = person(id === 'leme' ? id : 'leme:' + id);
  } catch {
    return;
  }
  scene.remove(old.g);
  old.g.traverse((m) => m.geometry?.dispose());
  leme.g.userData.live = true;
  /* he moves: never bake him into the scenery */ scene.add(leme.g);
  S.outfit = id;
  save();
}
/** The wardrobe: turn round in front of the mirror, pick, go. */
async function wardrobe() {
  const m0 = mode;
  mode = 'game';
  document.documentElement.dataset.mode = 'game';
  const sc = new T.Scene();
  sc.background = new T.Color('#d8d3c6');
  const b = new Build();
  b.box('#b98a58', 0, -0.1, 0, 14, 0.1, 9)
    .box('#efeae0', 0, 0, -2.4, 14, 5, 0.2)
    .box('#2f7a5b', 0, 0, 0, 1.6, 0.06, 1.6)
    .box('#c9a877', -2.4, 0, -1.8, 1.5, 2.3, 0.7)
    .box('#8a6b4e', -2.4, 1.95, -1.4, 1.3, 0.04, 0.04);
  ['#1f2125', '#24496b', '#f4f4f0', '#cfe0db', '#1f2125'].forEach((c, i) => b.box(c, -2.9 + i * 0.24, 1.15, -1.42, 0.06, 0.75, 0.42));
  const room = b.mesh(painted({}, 0.4));
  sc.add(room, new T.HemisphereLight('#fff', '#a08c70', 1.5));
  const k = new T.DirectionalLight('#fff3de', 2.6);
  k.position.set(2.5, 4.5, 4);
  k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024);
  Object.assign(k.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -1 });
  k.shadow.bias = -0.0006;
  sc.add(k);
  let id = S.outfit ?? 'leme',
    me = null,
    spin = 0.35,
    drag = null,
    t = 0;
  const set = (n) => {
    id = n;
    if (me) {
      sc.remove(me.g);
      me.g.traverse((m) => m.geometry?.dispose());
    }
    me = person(id === 'leme' ? id : 'leme:' + id);
    me.pose = 'stand';
    me.g.position.y = 0.06;
    sc.add(me.g);
    t = 0;
  };
  set(id);
  const cam = new T.PerspectiveCamera(32, 1, 0.1, 40);
  let S0 = null;
  c.stage({
    scene: sc,
    camera: cam,
    update(dt) {
      t += dt;
      if (!drag) spin += dt * 0.35;
      me.pose = t < 1.3 ? 'wave' : 'stand';
      me.g.rotation.y = spin;
      me.step(dt, 0);
      const W = innerWidth,
        H = innerHeight,
        dock = H - (S0?.el.getBoundingClientRect().top ?? H * 0.7),
        free = Math.max(H - dock, 120);
      /* the figure stands in what the sheet leaves free */ cam.aspect = W / H;
      cam.fov = (2 * Math.atan((1.08 * H) / free / 4.6) * 180) / Math.PI;
      cam.setViewOffset(W, H, 0, dock / 2, W, H);
      cam.position.set(0, 1.2, 4.6);
      cam.lookAt(0, 0.95, 0);
    },
  });
  const L = ui.list([]),
    draw = () =>
      L.replaceChildren(
        ...OUTFITS.map((o) =>
          ui.row(o.name, {
            sub: o.note,
            pressed: o.id === (id === 'leme' ? 'studio' : id),
            on: () => {
              sfx('tick');
              set(o.id);
              draw();
            },
          }),
        ),
      );
  draw();
  const H = $('#mg');
  S0 = ui.sheet({
    title: 'Wardrobe',
    sub: 'Drag to turn around',
    body: L,
    foot: [ui.button('Wear this', { kind: 'main', value: 'wear' })],
    place: 'dock',
    close: false,
    layer: 'game',
  });
  S0.el.classList.add('u-ward');
  const dn = (e) => {
      if (!e.target.closest('.u-sheet')) drag = { x: e.clientX };
    },
    mv = (e) => {
      if (drag) {
        spin += (e.clientX - drag.x) * 0.011;
        drag.x = e.clientX;
      }
    },
    upp = () => (drag = null);
  H.addEventListener('pointerdown', dn);
  addEventListener('pointermove', mv);
  addEventListener('pointerup', upp);
  addEventListener('pointercancel', upp);
  await S0.done;
  H.removeEventListener('pointerdown', dn);
  removeEventListener('pointermove', mv);
  removeEventListener('pointerup', upp);
  removeEventListener('pointercancel', upp);
  c.stage(null);
  me.g.traverse((m) => m.geometry?.dispose());
  sfx('good');
  wear(id);
  mode = m0;
  document.documentElement.dataset.mode = m0;
}
const P = { x: 0, y: 0, z: 12, h: 0, v: 0 };
let myModel = null;
const showModel = () => {
  const q = PLACE.model;
  if (myModel) scene.remove(myModel);
  if (!q) return;
  myModel = paperModel(S.floors, 0.12);
  myModel.position.set(q.x, q.y, q.z);
  scene.add(myModel);
};
const unlimp = () => {
    if (leme?.limp) {
      leme.limp = null;
      emoteT = FALL.stun = 0;
    }
  },
  home = () => {
    unlimp();
    if (hands?.seat) hands.stand(true);
    const q = PLACE.wake ?? PLACE.sleep ?? { x: 0, y: 0, z: 14, h: 0 };
    P.x = q.x;
    P.y = q.y;
    P.z = q.z;
    P.h = yaw = q.h ?? 0;
    P.v = 0;
  };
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
    return yaw;
  },
  set yaw(v) {
    yaw = v;
    dragT = 0;
  },
  get pitch() {
    return pitch;
  },
  set pitch(v) {
    pitch = v;
  },
};
ctx.warp = (q) => {
  unlimp();
  P.x = q.x;
  P.y = q.y;
  P.z = q.z;
  P.h = yaw = q.h ?? P.h;
  P.v = 0;
  at.set(P.x, P.y + 1.6, P.z);
  lightT = 0;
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

// ---- sound, all synthesised
let ac = null,
  out,
  musicT = 0,
  bar = 0;
function wake() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return;
  }
  try {
    ac = new AudioContext();
    out = ac.createGain();
    out.gain.value = OPT.sound / 120;
    out.connect(ac.destination);
  } catch {
    ac = null;
  }
}
function tone(f, at, len, g, type = 'sine', to = f) {
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  a.gain.setValueAtTime(0, at);
  a.gain.linearRampToValueAtTime(g, at + 0.012);
  a.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(a).connect(out);
  o.start(at);
  o.stop(at + len + 0.05);
}
let nb;
function noise(at, len, g, f, q = 1) {
  if (!nb) {
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(),
    a = ac.createGain(),
    b = ac.createBiquadFilter();
  s.buffer = nb;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  a.gain.setValueAtTime(g, at);
  a.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(b).connect(a).connect(out);
  s.start(at, Math.random() * 0.5, len + 0.05);
}
function sfx(n) {
  if (hands?.sound(n)) return;
  if (!ac || S.mute) return;
  const t = ac.currentTime;
  ({
    tick: () => tone(900, t, 0.05, 0.12, 'triangle'),
    good: () => [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.08, 0.35, 0.16, 'triangle')),
    ok: () => tone(523, t, 0.25, 0.14, 'triangle'),
    bad: () => tone(210, t, 0.3, 0.2, 'triangle', 130),
    note: () => {
      tone(880, t, 0.12, 0.1);
      noise(t, 0.12, 0.12, 3500);
    },
    drop: () => {
      noise(t, 0.1, 0.5, 420);
      tone(170, t, 0.12, 0.25, 'sine', 90);
    },
    perfect: () => {
      tone(784, t, 0.3, 0.14, 'triangle');
      tone(1175, t + 0.06, 0.4, 0.12, 'triangle');
      noise(t, 0.06, 0.3, 600);
    },
    zap: () => noise(t, 0.09, 0.1, 5200, 3),
    hum: () => noise(t, 0.09, 0.03, 900),
    burn: () => noise(t, 0.2, 0.25, 900),
    plot: () => noise(t, 0.07, 0.12, 1900, 4),
    hop: () => tone(240, t, 0.16, 0.1, 'sine', 420),
    step: () => noise(t, 0.05, 0.1, 500 + Math.random() * 300),
    snap: () => {
      noise(t, 0.03, 0.4, 3000);
      noise(t + 0.09, 0.05, 0.3, 2000);
    },
    purr: () => {
      for (let i = 0; i < 16; i++) noise(t + i * 0.05, 0.035, 0.2, 160);
      tone(640, t + 0.1, 0.35, 0.08, 'triangle', 880);
    },
  })[n]?.();
}
const CH = [
  [220, 261.6, 329.6, 392],
  [174.6, 220, 261.6, 329.6],
  [130.8, 196, 246.9, 329.6],
  [196, 246.9, 293.7, 349.2],
];
function music() {
  if (!ac || S.mute || ac.state !== 'running') return;
  const t = ac.currentTime;
  if (t < musicT) return;
  musicT = Math.max(t, musicT) + 3.2;
  const c = CH[bar++ % 4];
  c.forEach((f, i) => tone(f, t + i * 0.03, 3, 0.028, 'triangle'));
  tone(c[0] / 2, t, 1.6, 0.08);
  for (let i = 0; i < 4; i++) if (Math.random() < 0.6) tone(pick(c) * 2, t + i * 0.8 + 0.4 * (Math.random() < 0.4), 0.7, 0.03, 'sine');
  const n = S.min / 60 > 19;
  if (n) for (let i = 0; i < 9; i++) noise(t + i * 0.33, 0.12, 0.012, 5200, 14);
  else if (Math.random() < 0.4) for (let i = 0; i < 3; i++) tone(980 + i * 60, t + 0.5 + i * 0.5, 0.35, 0.02, 'sine', 1350 + i * 80);
}

// ---- controls
const keys = new Set(),
  stick = { id: -1, x: 0, y: 0, ox: 0, oy: 0, run: false },
  look = { id: -1, x: 0, y: 0 };
let yaw = 0,
  pitch = 0.2,
  dragT = 9,
  mode = 'title',
  stage = null,
  act = null;
const nub = $('#stick'),
  restStick = () => {
    nub.removeAttribute('data-on');
    nub.removeAttribute('data-run');
    nub.style.translate = nub.firstElementChild.style.translate = '';
  },
  letGo = () => {
    keys.clear();
    Object.assign(stick, { id: -1, x: 0, y: 0, run: false });
    look.id = -1;
    restStick();
  }; // a call, another app, a turned phone: nothing stays pressed
addEventListener('pagehide', () => keep());
addEventListener('orientationchange', () => letGo());
canvas.addEventListener('pointerdown', (e) => {
  wake();
  if (mode !== 'walk') return;
  canvas.setPointerCapture(e.pointerId);
  if (hands?.down(e)) return;
  if (e.pointerType !== 'mouse' && stick.id < 0 && e.clientX < innerWidth * 0.5 === (OPT.hand !== 'left')) {
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    nub.style.translate = `${e.clientX}px ${e.clientY}px`;
    nub.dataset.on = 1;
    nub.firstElementChild.style.translate = '0 0';
  } else if (look.id < 0) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', (e) => {
  if (hands?.move(e)) return;
  if (e.pointerId === stick.id) {
    let x = (e.clientX - stick.ox) / 52,
      y = (e.clientY - stick.oy) / 52;
    const d = Math.hypot(x, y);
    stick.run = d > 1.15;
    stick.d = d;
    if (d > 1) {
      x /= d;
      y /= d;
    }
    stick.x = x;
    stick.y = y;
    nub.toggleAttribute('data-run', stick.run);
    nub.firstElementChild.style.translate = `${x * 52}px ${y * 52}px`;
  } else if (e.pointerId === look.id) {
    yaw -= (e.clientX - look.x) * 0.0058 * OPT.look;
    pitch = clamp(pitch + (e.clientY - look.y) * 0.0042 * OPT.look, -0.25, 1.1);
    look.x = e.clientX;
    look.y = e.clientY;
    dragT = 0;
  }
});
const up = (e) => {
  hands?.up(e);
  if (e.pointerId === stick.id) {
    stick.id = -1;
    stick.x = stick.y = 0;
    stick.run = false;
    restStick();
  }
  if (e.pointerId === look.id) look.id = -1;
};
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  wake();
  if (mode === 'walk') {
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (
      !(e.code === 'KeyE' && (act?.id === 'talk' || act?.id === 'backpat') && act.face && !hands?.held && !hands?.grab && !hands?.seat) &&
      hands?.key(e)
    ) {
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE' || e.code === 'Enter') {
      e.preventDefault();
      doAct();
    }
    if (e.code === 'Escape') menu();
    if (e.code === 'Space') jump();
    if (e.code === 'KeyF') wave();
    if (e.code === 'KeyC') next?.toggle();
    if (e.code === 'KeyZ') next?.prone();
    if (e.code === 'KeyX') goLimp();
    if (e.code === 'KeyV') strike('push');
    if (e.code === 'KeyG') strike('punch');
    if (e.code === 'KeyB') {
      e.preventDefault();
      emotes();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      bigMap();
      return;
    }
    if (e.code === 'KeyR') {
      e.preventDefault();
      phone();
      return;
    }
    keys.add(e.code);
  }
});
addEventListener('keyup', (e) => {
  hands?.keyup(e);
  keys.delete(e.code);
});
addEventListener('blur', () => letGo());
for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  letGo();
  pic.hush();
  if (document.hidden) keep();
});
$('#act').addEventListener('click', () => doAct());
$('#jumpB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  jump();
});
$('#waveB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  wave();
});
$('#menuB').addEventListener('click', () => menu());
$('#pushB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  strike('push');
});
$('#punchB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  strike('punch');
});
$('#emoteB').addEventListener('click', () => emotes());
$('#mapB').addEventListener('click', () => bigMap());
if (!touch)
  for (const [n, k] of [
    ['#waveB', 'F'],
    ['#jumpB', 'Space'],
    ['#crouchB', 'C'],
    ['#pushB', 'V'],
    ['#punchB', 'G'],
    ['#phoneB', 'R'],
    ['#menuB', 'Esc'],
    ['#mapB', 'M'],
  ])
    $(n).append(ui.key(k));
if (!touch) $('#act').prepend(ui.key('E'));
$('#phoneB').addEventListener('click', () => phone());

// ---- screen
const el = {
    time: $('#time'),
    day: $('#day'),
    en: ui.meter('Energy', 0, { icon: 'bolt' }),
    sa: ui.meter('Sanity', 0, { icon: 'mind' }),
    cash: $('#cash'),
    list: $('#list'),
    act: $('#act'),
    black: $('#black'),
    map: $('#map'),
  },
  mini = $('#mini').children;
$('#stats').append(el.en, el.sa);
const cell = (n, f) => {
    let w;
    return (v) => {
      if (v !== w) {
        w = v;
        f(n, v);
      }
    };
  },
  setT = cell(el.time, (n, v) => (n.textContent = v)),
  small = (n, v) => {
    n.firstChild.style.width = v + '%';
    n.dataset.low = v < 25 ? 1 : 0;
  },
  setE = cell(el.en, (n, v) => {
    n.set(v);
    small(mini[0], v);
  }),
  setS = cell(el.sa, (n, v) => {
    n.set(v);
    small(mini[1], v);
  }),
  setC = cell(el.cash, (n, v) => (n.textContent = v)),
  clock = (m) => {
    const h = Math.floor(m / 60) % 24,
      q = Math.floor((m % 60) / 5) * 5;
    return `${h % 12 || 12}:${String(q).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  };
const toast = (t, s = 3.4) => ui.toast(t, s);
/** Which building and level a place is in: { b: '2', t: 'Building 2, level 2' }. */
const HOUSE = [
  ['1', PLAN.B1],
  ['2', PLAN.B2],
  ['3', PLAN.B3],
  ['5', PLAN.B5],
  ['CC', PLAN.CC],
  ...Object.entries(PLAN.HOSTEL).map(([k, v]) => [k.slice(1), v]),
  ['SC', PLAN.SRC],
];
ctx.placeName = (id, n) => {
  PLACES[id] = n;
};
const where = (q) => {
  if (!q) return null;
  if (q.x > 900) return ctx.farWhere?.(q) ?? null;
  let f;
  for (const [dx, dz] of [
    [0, 0],
    [5, 0],
    [-5, 0],
    [0, 5],
    [0, -5],
  ])
    f ??= HOUSE.find(([, v]) => PLAN.inside(v.outer, q.x + dx, q.z + dz));
  if (!f) return null;
  const b = f[0],
    n =
      b.length === 2 && b > '50' && b < '60'
        ? Math.round(q.y / 3.1) + 1
        : 1 + PLAN.LEVEL.slice(1).reduce((k, y, i, L) => (Math.abs(y - q.y) < Math.abs(L[k] - q.y) ? i : k), 0);
  return {
    b,
    t: `${b === 'CC' ? 'Campus Centre' : b === 'SC' ? 'Sports centre' : (n > 0 && b > '50' ? 'Block ' : 'Building ') + b}, level ${n}`,
  };
};
const PLACES = {
  kopi: 'Canteen',
  lunch: 'Canteen',
  lecture: 'Lecture theatre',
  laser: 'Fab Lab lasers',
  build: 'Studio 3',
  crit: 'Review space',
  print: 'Printing room',
  book: 'Library',
  boba: 'Bubble tea',
  sleep: 'Your room',
  cat: 'A campus cat',
  mrt: 'MRT, train to Dunman High',
};
let pin = null;
const taskRow = (k) => {
    const w = where(PLACE[k]);
    return {
      lead: isDone(k) ? tileOf(ui.icon('check')) : w ? ui.tile(w.b) : tileOf(ui.icon(k === 'site' ? 'camera' : 'tree')),
      sub: k === 'site' ? `${S.shots.length} of 3 taken` : k === 'cat' ? 'Anywhere on campus' : (w?.t ?? ''),
    };
  },
  tileOf = (n) => {
    const t = ui.tile('');
    t.append(n);
    return t;
  };
function list() {
  el.day.textContent = `${WEEK[S.day][0]}, week ${S.week}`;
  if (!track || isDone(track)) track = today().find((k) => !isDone(k)) ?? 'sleep';
  el.list.replaceChildren(
    ...today().map((k) =>
      ui.row(TASK[k].t, {
        ...taskRow(k),
        done: isDone(k),
        current: !pin && k === track,
        on: () => {
          track = k;
          pin = null;
          sfx('tick');
          fold(touch || innerWidth < 700);
        },
      }),
    ),
  );
  foldLine();
}
function foldLine() {
  const shut = $('#card').hasAttribute('data-shut'),
    q = shut ? (pin ? { lead: tileOf(ui.icon('here')), sub: pin.sub } : taskRow(track)) : null;
  $('#next').replaceChildren(
    ...(shut
      ? [q.lead, ui.el('span', { class: 'u-rt' }, ui.el('b', {}, pin?.name ?? TASK[track].t), ui.el('small', {}, q.sub))]
      : [
          ui.el(
            'span',
            { class: 'u-rt' },
            ui.el('b', {}, 'To do today'),
            ui.el('small', {}, `${today().filter(isDone).length} of ${today().length} done`),
          ),
        ]),
  );
}
function fold(shut) {
  $('#card').toggleAttribute('data-shut', shut);
  $('#fold').setAttribute('aria-expanded', !shut);
  $('#sum').setAttribute('aria-expanded', !shut);
  list();
}
for (const n of ['#fold', '#sum'])
  $(n).addEventListener('click', () => {
    sfx('tick');
    fold(!$('#card').hasAttribute('data-shut'));
  });
$('#card').toggleAttribute('data-shut', innerHeight < 640 || innerWidth < 800);
function fx(o) {
  o = feat?.fx(o) ?? o;
  if (o.energy) ui.delta(el.en, o.energy);
  if (o.sanity) ui.delta(el.sa, o.sanity);
  S.energy = clamp(S.energy + (o.energy ?? 0), 0, 100);
  S.sanity = clamp(S.sanity + (o.sanity ?? 0), 0, 100);
  S.cash = Math.max(0, Math.round((S.cash + (o.cash ?? 0)) * 100) / 100);
}
function pass(min, tired = true) {
  S.min += min;
  if (tired) S.energy = clamp(S.energy - min / 11, 0, 100);
}
const fade = async (f) => {
  el.black.classList.add('on');
  await new Promise((r) => setTimeout(r, 330));
  await f?.();
  el.black.classList.remove('on');
};
function target() {
  if (pin?.x > 900 && P.x < 900) {
    pin = null;
    list();
  }
  if (pin && !(ctx.isFar?.(P) && pin.x < 900)) return pin;
  {
    const a = ctx.away?.(P);
    if (a) return a;
  }
  if (track === 'site') {
    const q = SITES.find((_, i) => !S.shots.includes(i));
    return q ? { x: q[0], y: 0, z: q[1] } : null;
  }
  if (track === 'cat') return [...CATS].sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
  return PLACE[track] ?? (GUESS[track] ? { x: GUESS[track][0], y: GUESS[track][1], z: GUESS[track][2] } : null);
}
/** The way there: straight on the same level, else to the best lift. */
const zone = (x, z) => (x > 66 && z < -60 ? 'hostel' : x > 100 ? 'sports' : 'campus');
/** Which connected walk area a point is in: same height is not enough, buildings only join at the ground, on level 3 (Campus Centre roof) and on level 5 (bridge 1 to 2). */
const AREA = [['b1', PLAN.B1], ['b2', PLAN.B2], ['b3', PLAN.B3], ['b5', PLAN.B5], ...Object.entries(PLAN.HOSTEL)]
  .filter((q) => q[1]?.outer)
  .map(([k, b]) => [k, b.outer]);
function area(x, y, z) {
  if (y < 1.5) return 'ground';
  if (x > 900) return 'far' + Math.round(y / 2);
  let best = '?',
    bd = 25;
  for (const [k, p] of AREA) {
    if (PLAN.inside(p, x, z)) {
      best = k;
      break;
    }
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[j],
        dx = p[i][0] - ax,
        dz = p[i][1] - az,
        t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
  }
  const l = Math.round(y);
  if (l === 10 && /^b[123]$/.test(best)) best = 'roof';
  if (l === 19 && /^b[12]$/.test(best)) best = 'bridge';
  return best + l;
}
function way() {
  const q = target();
  if (!q) return null;
  const from = area(P.x, P.y, P.z),
    to = area(q.x, q.y, q.z);
  if (from === to) return { ...q, goal: q };
  const D = new Map([[from, { d: 0, x: P.x, z: P.z, first: null }]]),
    open = [from]; /* shortest chain of lifts */
  while (open.length) {
    open.sort((a, b) => D.get(a).d - D.get(b).d);
    const k = open.shift(),
      n = D.get(k);
    if (k === to) break;
    for (const l of ctx.lifts)
      for (const a of l.stops) {
        if ((a.area ??= area(a.x, a.y, a.z)) !== k) continue;
        const d = n.d + Math.hypot(a.x - n.x, a.z - n.z) + 12;
        for (const b of l.stops) {
          if (b === a) continue;
          b.area ??= area(b.x, b.y, b.z);
          const e = d + (b.area === to ? Math.hypot(b.x - q.x, b.z - q.z) : 0);
          if (e < (D.get(b.area)?.d ?? 1e9)) {
            D.set(b.area, { d: e, x: b.x, z: b.z, first: n.first ?? { x: a.x, y: a.y, z: a.z, lift: b.level, by: l.name } });
            open.push(b.area);
          }
        }
      }
  }
  const f = D.get(to)?.first;
  return f ? { ...f, goal: q } : { ...q, goal: q };
}

function findAct() {
  // the nearest thing one can do from here
  if (ctx.game) return ctx.game.act ? { id: 'game', t: ctx.game.act } : null; // a sport or a toy has the word: { act, press, jump, still, float, pose, figure, view }, see sports_kit.js
  let best = null,
    bd = 3;
  const see = (d, o) => {
      if (d < bd) {
        bd = d;
        best = o;
      }
    },
    h = S.min / 60,
    D = (x, y, z) => (Math.abs(y - P.y) > 1.4 ? 99 : Math.hypot(P.x - x, P.z - z));
  if (today().includes('site') && !isDone('site'))
    SITES.forEach((q, i) => {
      if (!S.shots.includes(i)) see(D(q[0], 0, q[1]) * 0.6, { id: 'shot', i, t: 'Take a site photo' });
    });
  CATS.forEach((c, i) => see(D(c.x, c.y, c.z) + 0.6, { id: 'cat', i, t: TASK.cat.a }));
  for (const k in PLACE) {
    const t = TASK[k];
    if (!t || (k === 'crit' && (S.day !== 4 || isDone('crit')))) continue;
    const q = PLACE[k],
      d = D(q.x, q.y, q.z);
    if (d < bd) see(d, h >= t.h[0] && h < t.h[1] ? { id: k, t: t.a } : { id: 'shut', t: t.shut, off: true });
  }
  for (const l of ctx.lifts) for (const s of l.stops) see(D(s.x, s.y, s.z) + 0.05, { id: 'lift', l, s, t: l.name });
  for (const o of ctx.spots) {
    const d = D(...o.at);
    if (d < o.r && d < bd) {
      const w = o.when?.(h, S) ?? true;
      if (w === false) continue;
      see(d + 0.2, w === true ? { id: 'spot', o, t: o.text } : { id: 'shut', t: w, off: true });
    }
  }
  const duty = !!best && best.id !== 'spot' && best.id !== 'shut' && best.id !== 'lift' && today().includes(best.id) && !isDone(best.id);
  /* asked once: it used to favour whoever came later in the list */ for (const f of folk)
    if (f.p && !f.p.limp && f.o.lines.length + (f.o.talk ? 1 : 0)) {
      const d = D(f.x, f.y, f.z),
        dot = ((f.x - P.x) * Math.sin(P.h) + (f.z - P.z) * Math.cos(P.h)) / (d || 1),
        face = d < 1.7 && dot > 0.8;
      see(
        d +
          (f.o.direct && !face
            ? 0
            : face
              ? duty
                ? -0.3 - (dot - 0.8) * 1.5
                : -1.5 - (dot - 0.8) * 4 /* of two in a queue: the one he looks at */
              : 0.7),
        { id: 'talk', f, face, t: `Talk to ${f.o.name ?? 'them'}` },
      );
    }
  /* close behind somebody and looking at their back: the back pat. Never a child. */ for (const f of folk)
    if (f.p && !f.p.limp && !f.o.kid && !f.o.solid) {
      const d = D(f.x, f.y, f.z);
      if (
        d < 1.1 &&
        Math.abs(f.y - P.y) < 0.5 &&
        behind(f, Math.hypot(f.x - P.x, f.z - P.z)) &&
        ((f.x - P.x) * Math.sin(P.h) + (f.z - P.z) * Math.cos(P.h)) / (d || 1) > 0.7
      )
        see(d - 6, { id: 'backpat', f, face: true, t: `Pat ${f.o.name ?? 'them'} on the back` });
    }
  if (!best && STUCK.help > 0) best = { id: 'free', t: 'Stuck? Get me out' };
  return best;
}

async function finish(id, line) {
  const first = !isDone(id) && today().includes(id);
  S.done[id] = 1;
  feat?.did(id, first);
  if (first) {
    fx({ sanity: 4 });
    sfx('good');
  }
  list();
  save();
  if (line) ui.toast(line, { s: 4.5, icon: first ? 'check' : null });
}
ctx.finish = (id, t) => finish(id, t);
let busy = false; /** Somebody reacts: a pose for a moment and a few words over the head. */
let talker = null;
function react(f, pose, text, t = 1.6) {
  if (f.rt > 0 && pose !== 'highfive') return;
  f.rt = t;
  f.rp = pose;
  f.stop = Math.max(f.stop, t + 0.4);
  if (text) {
    sayer = f;
    saidT = Math.max(2.2, t + 0.6);
    chatT = 9;
    ui.bubble(text);
  }
}
/** Falling. drop = metres from the highest point. A normal jump (1.1 m) is free, two metres sting, a storey hurts, two storeys end the morning. */
const FALL = { top: 0, on: false, stun: 0, limp: 0 };
function falling(dt) {
  FALL.stun = Math.max(0, FALL.stun - dt);
  FALL.limp = Math.max(0, FALL.limp - dt);
  if (P.air) {
    FALL.top = FALL.on ? Math.max(FALL.top, P.y) : P.y;
    FALL.on = true;
  } else if (FALL.on) {
    FALL.on = false;
    hurt(FALL.top - P.y);
  }
}
function hurt(drop) {
  if (drop < 1.9 || busy) return;
  if (drop < (ctx.outfit?.safe?.() ?? 0)) {
    FALL.stun = 0.25;
    sfx('drop');
    toast(pick(['Rolled it off. They teach you that.', 'Knees bent, eyes up. Nothing happened.']), 2.4);
    return;
  }
  feat?.on('fall', drop);
  const hit = Math.round(6 + (drop - 1.9) * 9),
    out = drop > 7.5 || S.energy - hit <= 2;
  S.falls = (S.falls ?? 0) + 1;
  P.v = 0;
  keys.clear();
  sfx('drop');
  setTimeout(() => sfx('bad'), 90);
  navigator.vibrate?.(out ? [60, 40, 120] : 60);
  emote = 'fall';
  FALL.stun = emoteT = out ? 9 : drop > 3.4 ? 2 : 1.3;
  flop([Math.sin(P.h) * 2.4, Math.min(3.4, 1 + drop * 0.35), Math.cos(P.h) * 2.4], emoteT);
  const F = $('#flash');
  F.animate(
    [
      { background: '#c8402c', opacity: 0.6 },
      { background: '#c8402c', opacity: 0 },
    ],
    650,
  );
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    canvas.animate(
      [0, 9, -7, 5, -3, 0].map((y) => ({ transform: `translateY(${y}px)` })),
      380,
    );
  for (const f of folk)
    if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 9 && Math.abs(f.y - P.y) < 2) {
      react(f, 'startled', pick(['WAH. You okay?!', 'Eh! Somebody fell down!', 'Use the stairs lah!']), 2);
      break;
    }
  if (!out) {
    fx({ energy: -hit, sanity: -Math.round(hit / 3) });
    if (drop > 3.4) FALL.limp = 14 + drop * 2;
    toast(
      `${drop.toFixed(1)} m. ${pick(drop > 3.4 ? ['Your ankle files a complaint. Walk it off.', 'You land like a dropped model. Limping now.'] : ['Ow. Knees.', 'That was higher than it looked.'])}`,
      3.5,
    );
    save();
    return;
  }
  busy = true;
  setTimeout(async () => {
    try {
      await fade(() => {
        S.min += 150;
        S.energy = 30;
        fx({ sanity: -12, cash: -Math.min(5, S.cash) });
        FALL.stun = emoteT = 0;
        FALL.limp = 40;
        home();
        at.set(P.x, P.y + 1.6, P.z);
        lightT = 0;
      });
      toast(
        `${drop.toFixed(1)} m. You wake up in your bed with a plaster on your nose. Two and a half hours and the clinic fee are gone.`,
        7,
      );
      save();
    } finally {
      busy = false;
    }
  }, 1300);
}
function jump() {
  if (mode !== 'walk' || busy) return;
  if (drill.on) return drill.leave();
  if (next?.stand()) return;
  if (ctx.game?.jump) return ctx.game.jump();
  if (ctx.game?.still || P.air || FALL.stun > 0) return;
  if (hands?.seat) return hands.stand();
  if (hands?.held?.mass > 9) return;
  wake();
  vy = (S.energy < 10 || FALL.limp > 0 ? 3.6 : 5.7) * (ctx.outfit?.jump?.() ?? 1);
  P.air = true;
  feat?.on('jump');
  S.energy = clamp(S.energy - 0.15, 0, 100);
  sfx('hop');
}
/** Emotes. Leme turns to the camera and dances until he walks, jumps or does something; people nearby join in. */
const DANCE = { id: null, beat: 0, n: 0, t: 0, joy: -99 },
  drill = makeDrill({ ctx, P, audio: () => ({ ac, out, mute: S.mute }), person, outfit: () => S.outfit }); // the 5x30: anim_workout.js, workout_play.js, music_phonk.js
function train() {
  if (mode !== 'walk' || P.air || ctx.game || hands?.seat) return;
  if (hands?.held) return toast('Hands full. Put that down first.');
  DANCE.id = null;
  emoteT = 0;
  if (drill.go(yaw)) {
    S.dance = DRILL.id;
    save();
  } else toast('Not enough flat floor. The 5x30 needs two metres.');
}
async function emotes() {
  if (busy || mode !== 'walk' || P.air || hands?.seat) return;
  if (drill.on) return drill.leave();
  busy = true;
  keys.clear();
  wake();
  drill.prepare();
  mode = 'game';
  document.documentElement.dataset.mode = mode;
  let id = null;
  try {
    const s = ui.sheet({
      title: 'Dance',
      place: 'dock',
      body: ui.list(
        [...DANCES, DRILL, { id: 'limp', name: 'Go limp', note: ui.touch ? 'No bones' : 'No bones. X does it too, also in the air' }].map(
          (d) => ui.row(d.name, { sub: d.note, pressed: d.id === S.dance, on: () => s.close(d.id) }),
        ),
        { cols: 2 },
      ),
    });
    id = await s.done;
  } finally {
    mode = 'walk';
    document.documentElement.dataset.mode = mode;
    busy = false;
  }
  if (id) id === 'limp' ? goLimp() : id === DRILL.id ? train() : dance(id);
}
function dance(id) {
  if (!danceOf(id) || mode !== 'walk' || P.air) return;
  S.dance = id;
  Object.assign(DANCE, { id, beat: 0, n: 0, t: 0 });
  leme.dance = id;
  emote = 'dance';
  emoteT = 1e9;
  P.v = 0;
  P.h = yaw + Math.PI + 0.25;
  feat?.on('dance', id);
  save();
}
function dancing(dt, moved) {
  if (!DANCE.id) return;
  if (moved || P.air || emote !== 'dance' || busy || hands?.seat) {
    DANCE.id = null;
    if (emote === 'dance') emoteT = 0;
    return;
  }
  const d = danceOf(DANCE.id);
  DANCE.t += dt;
  DANCE.beat -= (dt * d.bpm) / 60;
  if (DANCE.beat <= 0) {
    DANCE.beat += 1;
    const n = DANCE.n++;
    if (ac && !S.mute && ac.state === 'running') {
      const t = ac.currentTime + 0.02,
        b = 60 / d.bpm,
        k = DANCES.indexOf(d),
        root = [110, 98, 123.5, 87.3, 103.8, 116.5, 92.5, 130.8][k],
        st = [0, 0, 3, 5, 7, 5, 3, 10][(n + k) % 8];
      tone(120, t, 0.16, 0.22, 'sine', 42);
      if (n % 2) noise(t, 0.09, 0.09, 1900, 0.8);
      noise(t + b / 2, 0.03, 0.05, 7600, 3);
      tone(root * 2 ** (st / 12), t, b * 0.45, 0.07, 'square');
      tone(root * 4 * 2 ** ([0, 7, 10, 12, 7, 3, 10, 5][(n * 3 + k) % 8] / 12), t + (n % 3 ? 0 : b / 2), b * 0.4, 0.035, 'triangle');
    }
    if (n % 4 === 3) {
      const L = folk.filter(
        (f) => f.p && !f.o.kid && !f.p.sit && !(f.rt > 0) && Math.abs(f.y - P.y) < 1.5 && Math.hypot(f.x - P.x, f.z - P.z) < 6,
      );
      if (L.length) {
        const f = pick(L);
        f.p.dance = Math.random() < 0.7 ? d.id : pick(DANCES).id;
        f.h = Math.atan2(P.x - f.x, P.z - f.z);
        react(
          f,
          Math.random() < 0.65 ? 'dance' : 'laugh',
          pick([
            'Okay, one round only.',
            'Is this for a jury?',
            'Go, Leme!',
            'I am recording this.',
            f.x > 900 ? 'Is this allowed here?' : 'You have a crit tomorrow, right?',
          ]),
          5,
        );
      }
    }
    if (n === 15 && S.min - DANCE.joy > 60) {
      DANCE.joy = S.min;
      fx({ sanity: 6, energy: -2 });
    }
  }
}
/** Close behind somebody who stands: the back pat with both hands, which looks like tying a ribbon on their back (anim_backpat.js). */
const PAT = { f: null, t: 0 },
  behind = (f, d) =>
    !PAT.f &&
    d > 0.05 &&
    d < 1.05 &&
    !P.air &&
    !hands?.held &&
    !hands?.seat &&
    !f.p.sit &&
    !(f.rt > 0) &&
    f.o.pose !== 'sleep' &&
    ((P.x - f.x) * Math.sin(f.h) + (P.z - f.z) * Math.cos(f.h)) / d < -0.7;
function patBack(f) {
  if (!f.p || PAT.f) return;
  DANCE.id = null;
  Object.assign(PAT, { f, t: 0 });
  f.back = 0.3;
  P.v = 0;
  emote = 'backpat';
  emoteT = BACKPAT.secs;
}
function patting(dt, moved) {
  const f = PAT.f;
  if (!f) return;
  if (moved || P.air || !f.p || emote !== 'backpat' || hands?.seat) {
    PAT.f = null;
    f.back = 0;
    if (emote === 'backpat') emoteT = 0;
    return;
  }
  const t0 = PAT.t,
    k = 1 - Math.exp(-12 * dt),
    at = (s) => t0 < s && PAT.t >= s;
  PAT.t += dt;
  f.back = 0.3;
  f.stop = Math.max(f.stop, 0.5);
  P.x += (f.x - Math.sin(f.h) * BACKPAT.gap - P.x) * k;
  P.z += (f.z - Math.cos(f.h) * BACKPAT.gap - P.z) * k;
  P.h += wrap(f.h - P.h) * k;
  if (BACKPAT.thumps.some(at)) {
    sfx('drop');
    navigator.vibrate?.(20);
    if (at(BACKPAT.thumps[0])) react(f, 'startled', '', 0.35);
  }
  if (PAT.t >= BACKPAT.secs) {
    PAT.f = null;
    f.back = 0;
    emoteT = 0;
    f.h = Math.atan2(P.x - f.x, P.z - f.z);
    react(
      f,
      'laugh',
      pick([
        'Eh, what are you doing back there?',
        'Is there a bow on my back now?',
        'Thanks? I think?',
        'Very funny lah.',
        'Did you just gift wrap me?',
        'Okay, okay, I am awake!',
      ]),
      2,
    );
    if (!f.patted) {
      f.patted = 1;
      fx({ sanity: 3 });
    }
  }
}
/** Ragdolls (ragdoll.js). Leme lets go of his body: after a fall, or because he feels like it. */
function flop(v, secs = 1.6) {
  if (!leme.bones) return;
  if (leme.limp) {
    FALL.stun = emoteT = Math.max(emoteT, secs);
    return;
  }
  hands?.fling?.();
  if (next?.on) next.stand();
  DANCE.id = null;
  PAT.f = null;
  HIT.kind = null;
  leme.limp = limp(leme, { v }, ctx);
  if (FALL.on) leme.limp.top = Math.max(leme.limp.top, FALL.top + 0.9);
  emote = 'fall';
  FALL.stun = emoteT = secs;
  P.v = 0;
}
function goLimp() {
  if (mode !== 'walk' || busy || drill.on || ctx.game || hands?.seat || leme.limp || !leme.bones) return;
  wake();
  const air = P.air,
    up = air ? vy : 1.2;
  flop([Math.sin(P.h) * (P.v + 1), up, Math.cos(P.h) * (P.v + 1)], 1.4);
  sfx('hop');
}
function limping(dt) {
  // before the figure is posed
  const L = leme.limp;
  if (!L) return;
  if (emote !== 'fall') {
    leme.limp = null;
    return;
  }
  if (emoteT <= dt * 2) {
    if (L.calm || L.t > 5) {
      leme.limp = null;
      leme.rise = 0.85;
      leme.getup = 1.4;
      FALL.stun = 1.05;
      emoteT = 0;
      return;
    }
    emoteT = FALL.stun = dt * 3;
  }
  P.v = 0;
}
function limped() {
  const L = leme.limp;
  if (!L) return;
  const g = leme.g.position;
  P.x = g.x;
  P.z = g.z;
  P.y = Math.max(0, g.y - 0.03);
  P.h = leme.g.rotation.y;
  if (L.landed && !L.told) {
    L.told = 1;
    sfx('drop');
    const drop = L.top - 0.9 - P.y;
    if (drop > 1.9 && !L.hurt) {
      L.hurt = 1;
      hurt(drop);
    }
  }
  knock(L, null);
}
/** A flying body takes others with it. */
function knock(L, self) {
  if (L.speed < 2.4 || L.t < 0.08) return;
  const q = L.points[2],
    w = L.points[0];
  for (const f of folk)
    if (
      f !== self &&
      f.p &&
      !f.o.kid &&
      !f.p.limp &&
      !(f.rt > 0 && f.rp === 'fall') &&
      Math.abs(f.y - q.y) < 1.9 &&
      Math.min(Math.hypot(f.x - q.x, f.z - q.z), Math.hypot(f.x - w.x, f.z - w.z)) < 0.5
    ) {
      const d = Math.hypot(f.x - w.x, f.z - w.z) || 1,
        k = Math.min(5, L.speed * 0.9);
      topple(
        f,
        [((f.x - w.x) / d) * k, 1.2, ((f.z - w.z) / d) * k],
        pick(['Why me?!', 'Domino!', 'Eh eh eh!', 'I was just standing here!']),
      );
    }
}
function topple(f, v, text) {
  if (f.o.kid) return;
  f.push = v;
  react(f, 'fall', text, 1.8);
  f.rp = 'fall';
  f.rt = 1.8;
}
/** The people, each frame, while their bodies do what they like. true = nothing else to do for this one. */
function folkLimp(f, dt) {
  if (f.rt > 0 && f.rp === 'fall' && !f.p.limp && f.p.bones && !f.o.solid && folk.filter((q) => q.p?.limp).length < (low ? 3 : 7)) {
    f.from = f.home ?? { x: f.x, y: f.y, z: f.z, h: f.h };
    if (f.o.pose !== 'walk' && (!f.o.steer || f.o.follows?.() === false)) f.home = f.from;
    const d = Math.hypot(f.x - P.x, f.z - P.z) || 1;
    f.p.limp = limp(f.p, { v: f.push ?? [((f.x - P.x) / d) * 3.6, 1.4, ((f.z - P.z) / d) * 3.6] }, ctx);
    f.push = null;
    f.p.sit = false;
    f.back = 0;
  }
  const L = f.p.limp;
  if (!L) return false;
  f.rt -= dt;
  f.stop = 1;
  f.p.talking = false;
  if (
    f.rt <= 0 &&
    (L.t > 5 ||
      (L.calm && !folk.some((q) => q !== f && q.p?.getup > 0.8 && Math.abs(q.y - f.y) < 1 && Math.hypot(q.x - f.x, q.z - f.z) < 0.9)))
  ) {
    f.p.limp = null;
    f.p.rise = 0.85;
    f.p.getup = 1.5;
    f.rt = 0;
    f.stop = 1.7;
    f.lost = 0;
    if (Math.abs(f.y - f.from.y) > 1) f.home = f.from;
    return false;
  }
  f.rt = Math.max(f.rt, 0.01);
  f.p.step(dt, 0);
  const g = f.p.g;
  f.x = g.position.x;
  f.z = g.position.z;
  f.y = Math.max(0, g.position.y - 0.03);
  f.h = g.rotation.y;
  if (L.landed && !L.told) {
    L.told = 1;
    if (Math.hypot(f.x - P.x, f.z - P.z) < 14) sfx('drop');
  }
  knock(L, f);
  return true;
}
/** Back to where he stood or sat. */
function folkHome(f, dt) {
  const H = f.home,
    dx = H.x - f.x,
    dz = H.z - f.z,
    d = Math.hypot(dx, dz);
  f.lost = (f.lost ?? 0) + dt;
  if (f.stop > 0 || f.rt > 0 || f === talker) return 0;
  if (d < 0.12 || (f.lost > 14 && Math.hypot(f.x - P.x, f.z - P.z) > 9) || f.lost > 40) {
    f.x = H.x;
    f.y = H.y;
    f.z = H.z;
    f.home = null;
    f.p.sit = ['sit', 'type', 'sleep'].includes(f.o.pose);
    return 0;
  }
  const v = Math.min(1.5, d * 3 + 0.3);
  f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 6);
  f.x += (dx / d) * v * dt;
  f.z += (dz / d) * v * dt;
  if (f.lost < 6 && d > 0.8) ctx.pushOut(f, f.y, 0.25);
  f.y = damp(f.y, Math.abs(H.y - f.y) > 0.8 ? f.y : Math.max(ctx.heightAt(f.x, f.z, f.y + 0.1), 0), 12, dt);
  return v;
}
/** Push and punch (anim_brawl.js): the arm goes now, whoever stands there flies when it lands. */
const HIT = { kind: null, t: 0 },
  ahead = (r) =>
    folk
      .filter((f) => f.p && !f.o.kid && !f.p.limp && Math.abs(f.y - P.y) < 1)
      .map((f) => [Math.hypot(f.x - P.x, f.z - P.z), f])
      .filter(([d, f]) => d < r && ((f.x - P.x) * Math.sin(P.h) + (f.z - P.z) * Math.cos(P.h)) / (d || 1) > 0.55)
      .sort((a, b) => a[0] - b[0])[0]?.[1];
function strike(kind) {
  if (mode !== 'walk' || busy || HIT.kind || P.air || leme.limp || FALL.stun > 0 || ctx.game || hands?.seat || hands?.held) return;
  if (drill.on) return drill.leave();
  if (next?.on) {
    next.stand();
    return;
  }
  wake();
  DANCE.id = null;
  const f = ahead(1.9);
  if (f) P.h = Math.atan2(f.x - P.x, f.z - P.z);
  Object.assign(HIT, { kind, t: 0, f });
  emote = kind;
  emoteT = (kind === 'push' ? PUSH : PUNCH).secs;
  sfx('hop');
}
function striking(dt) {
  const k = HIT.kind;
  if (!k) return;
  const D = k === 'push' ? PUSH : PUNCH,
    t0 = HIT.t;
  HIT.t += dt;
  if (emote !== k) {
    HIT.kind = null;
    return;
  }
  P.v *= Math.exp(-8 * dt);
  if (HIT.f && t0 < D.hit) {
    const f = HIT.f,
      d = Math.hypot(f.x - P.x, f.z - P.z),
      go = clamp(d - 0.97, -2 * dt, 5 * dt);
    if (d > 0.1) {
      P.x += ((f.x - P.x) / d) * go;
      P.z += ((f.z - P.z) / d) * go;
      ctx.pushOut(P, P.y, 0.25);
    }
  }
  if (t0 < D.hit && HIT.t >= D.hit) {
    const f = ahead(D.reach);
    if (f) {
      const s = Math.sin(P.h),
        c = Math.cos(P.h);
      topple(
        f,
        [s * D.v[0], D.v[1], c * D.v[0]],
        f.o.bump ??
          pick(
            k === 'push'
              ? ['WOI!', 'Eh! No pushing!', 'My balance!', 'Aiyoyo!']
              : f.x > 900
                ? ['OW! My glasses!', 'What did I DO?!', 'Is this how you say hello?!']
                : ['OW! My glasses!', 'What did I DO?!', 'Is this about the crit?!', 'I am telling the prof!'],
          ),
      );
      f.angry = (f.angry ?? 0) + 1;
      feat?.on('bump', f);
      sfx(k === 'push' ? 'drop' : 'bad');
      if (k === 'punch') sfx('drop');
      navigator.vibrate?.(k === 'push' ? 25 : 50);
    }
  }
  if (HIT.t >= D.secs) {
    HIT.kind = null;
    emoteT = 0;
  }
}
function wave() {
  if (mode !== 'walk' || busy) return;
  if (drill.on) return drill.leave();
  wake();
  emote = 'wave';
  emoteT = 1.5;
  sfx('tick');
  const L = folk
    .filter((f) => f.p && Math.abs(f.y - P.y) < 1.5)
    .map((f) => [Math.hypot(f.x - P.x, f.z - P.z), f])
    .filter((q) => q[0] < 9)
    .sort((a, b) => a[0] - b[0])
    .slice(0, 4);
  L.forEach(([, f], i) =>
    setTimeout(
      () => {
        if (!f.p) return;
        if (f.o.pose === 'sleep') return i || react(f, 'sleep', 'Zzz', 1);
        if (!f.waved) {
          f.waved = 1;
          fx({ sanity: 1.5 });
        }
        if (!i) feat?.on('wave', f);
        react(
          f,
          f.p.sit ? f.o.pose : 'wave',
          i
            ? ''
            : (f.o.wave ??
                pick(['Hello!', 'Eh, hi!', 'Yo. Studio later?', 'Hi hi.', '(waves with a glue bottle)', 'Do I know you? Hello anyway.'])),
        );
      },
      260 + i * 240,
    ),
  );
}
/** The phone comes out wherever you are. */
async function phone() {
  if (busy || mode !== 'walk' || P.air) return;
  if (drill.on) return drill.leave();
  busy = true;
  keys.clear();
  wake();
  emote = 'phone';
  emoteT = 999;
  mode = 'game';
  document.documentElement.dataset.mode = mode;
  const h = S.min / 60;
  let q;
  const reelz = async () => {
    const r = await doomscroll({ sfx }, S, h > 23 || h < 6);
    S.reels = (S.reels ?? 0) + r.reels;
    return r;
  };
  if (feat) {
    try {
      await feat.phone({ reelz });
    } finally {
      emoteT = 0;
      mode = 'walk';
      document.documentElement.dataset.mode = mode;
      busy = false;
      lightT = 0;
      save();
    }
    return;
  }
  try {
    q = await doomscroll({ sfx }, S, h > 23 || h < 6);
  } finally {
    emoteT = 0;
    mode = 'walk';
    document.documentElement.dataset.mode = mode;
    busy = false;
    lightT = 0;
  }
  S.reels = (S.reels ?? 0) + q.reels;
  save();
  toast(
    q.reels < 4
      ? `${q.reels} ${q.reels === 1 ? 'reel' : 'reels'}. Suspiciously healthy.`
      : q.reels < 14
        ? `${q.reels} reels, ${q.minutes} minutes gone. It is ${clock(S.min)}.`
        : `${q.reels} reels. ${Math.floor(q.minutes / 60)} h ${q.minutes % 60} min of your one life. It is ${clock(S.min)}.`,
    5,
  );
}
async function doAct() {
  if (drill.on && mode === 'walk') return drill.leave();
  if (busy || mode !== 'walk' || P.air || !act || act.off) return;
  if (act.id === 'game') return ctx.game?.press?.();
  busy = true;
  feat?.source(act);
  try {
    await go(act);
  } catch (e) {
    console.error(e);
    toast('That broke. Sorry. Try it again later.');
  } finally {
    busy = false;
    feat?.source(null);
    if (mode === 'game') {
      /* a mini-game crashed: give the campus back */ mode = 'walk';
      document.documentElement.dataset.mode = mode;
      c.stage?.(null);
      const H = $('#mg');
      H.replaceChildren();
      H.hidden = true;
    }
  }
}
const c = {
  ui,
  get look() {
    return S.outfit ?? 'leme';
  },
  stage: (s) => {
    stage = s;
    dirty = true;
    document.documentElement.toggleAttribute('data-stage', !!s);
  },
  sfx,
};
const line = async (who, text, answers) => {
  const m = mode === 'talk' ? 'walk' : mode;
  mode = 'talk';
  document.documentElement.dataset.mode = 'talk';
  const r = await ui.speech(who, text, answers);
  sfx('tick');
  mode = m;
  document.documentElement.dataset.mode = m;
  return r;
};
const api = {
  S,
  P,
  ctx,
  ui,
  ask: line,
  talk: (who, ...t) => t.reduce((p, x) => p.then(() => line(who, x)), Promise.resolve()),
  toast,
  sfx,
  fx: (o) => fx(o),
  pass: (m, tired) => pass(m, tired),
  fade: (f) => fade(f),
  save: () => save(),
  /** A task is done (first time today counts). */ task: (id, text) => finish(id, text),
  /** Somebody close by says it over the head: true if they are there. */ say: (name, text, pose = 'talk', t = 2) => {
    const f = folk.find((q) => q.p && q.o.name?.startsWith(name) && Math.hypot(q.x - P.x, q.z - P.z) < 14 && Math.abs(q.y - P.y) < 2);
    if (!f) return false;
    react(f, pose, text, t);
    return true;
  },
  get hour() {
    return S.min / 60;
  },
  wardrobe: () => wardrobe(),
  flag: (k, v) => {
    S.flags ??= {};
    if (v !== undefined) {
      S.flags[k] = v;
      save();
    }
    return S.flags[k];
  },
  /** Runs a mini-game: async (c) => score. c = { stage, sfx }. */ play: async (f) => {
    mode = 'game';
    document.documentElement.dataset.mode = mode;
    try {
      return await f(c);
    } finally {
      mode = 'walk';
      document.documentElement.dataset.mode = mode;
    }
  },
};
async function go({ id, i, l, s, o, f }) {
  keys.clear();
  wake();
  if (id === 'free') return getOut();
  if (id === 'lift') {
    const num = (q) => q.level.replace(/\D+/g, '') || q.level,
      to = await line(
        l.name,
        'Where to?',
        [...l.stops]
          .sort((a, b) => b.y - a.y)
          .map((q) => [
            q === s ? `${q.level}, you are here` : q.level,
            q,
            { sub: q.note, lead: ui.tile(num(q)), key: num(q), disabled: q === s },
          ])
          .concat([['Stay here', null, { lead: 'close' }]]),
      );
    if (!to) return;
    await fade(async () => {
      if (!built) await rest;
      unlimp();
      P.x = to.x;
      P.y = to.y;
      P.z = to.z;
      P.h = yaw = to.h ?? P.h;
      P.v = 0;
      at.set(P.x, P.y + 1.6, P.z);
      pass(1, false);
      lampT = 0;
    });
    toast(`${to.level}${to.note ? ', ' + to.note : ''}`, 2);
    return;
  }
  if (id === 'spot') {
    if (o.act) {
      api.S = S;
      await o.act(api);
      list();
      return;
    }
    sfx('tick');
    if (o.fx) fx(o.fx);
    if (o.min) await fade(() => pass(o.min, false));
    if (o.say) toast(Array.isArray(o.say) ? pick(o.say) : o.say, 4.5);
    return;
  }
  if (id === 'backpat') return patBack(f);
  if (id === 'talk') {
    f.stop = 99;
    f.h = Math.atan2(P.x - f.x, P.z - f.z);
    api.S = S;
    talker = f;
    if (feat && !f.o.direct) {
      let used = false;
      try {
        used = await feat.talk(f);
      } catch (e) {
        console.error(e);
      }
      if (used) {
        talker = null;
        f.stop = Math.max(0.6, f.rt ?? 0);
        return;
      }
    }
    if (f.o.direct) {
      try {
        await f.o.talk(api);
      } finally {
        talker = null;
        f.stop = Math.max(0.6, f.rt ?? 0);
      }
      return;
    }
    const nm = f.o.name ?? 'Student';
    if (f.angry > 0) {
      f.angry = 0;
      const a = await line(nm, pick(['You ran into me just now, you know.', 'Ah. The runner.']), [
        ['Sorry, really sorry', 1],
        [f.x > 900 ? 'I was in a hurry' : 'I was late for crit', 2],
      ]);
      fx({ sanity: 2 });
      await line(
        nm,
        a === 1
          ? 'Okay lah. Walk next time.'
          : f.x > 900
            ? 'Everybody here was in a hurry once. Forgiven.'
            : 'Everybody is late for crit. Forgiven.',
      );
    }
    const more = await line(nm, f.o.lines[(f.n ?? -1) + 1 < (f.o.lines.length || 1) ? (f.n ?? -1) + 1 : 0] ?? 'Hello.', [
      [f.o.talk ? "What's up?" : 'Tell me more', 't'],
      ['High five!', 'h'],
      ['Can I take your photo?', 'p'],
      ['See you', 0],
    ]);
    f.n = ((f.n ?? -1) + 1) % (f.o.lines.length || 1);
    if (more === 'h') {
      feat?.on('five', f);
      emote = 'highfive';
      emoteT = 1.1;
      react(f, f.p?.sit ? f.o.pose : 'highfive', pick(['Aye!', 'Clean.', 'Missed. Again!']));
      sfx('drop');
      if (!f.five) {
        f.five = 1;
        fx({ sanity: 3 });
      }
    } else if (more === 'p') {
      $('#flash').animate([{ opacity: 1 }, { opacity: 0 }], 420);
      sfx('snap');
      react(
        f,
        f.p?.sit ? 'laugh' : 'wave',
        pick(['Wait, my hair!', 'Peace sign, hor?', 'Tag me.', 'For your render people, right? I know.']),
      );
      if (!f.pic) {
        f.pic = 1;
        S.people = (S.people ?? 0) + 1;
        fx({ sanity: 2 });
      }
    } else if (more === 't' && f.o.talk) await f.o.talk(api);
    else if (more === 't') {
      f.n = ((f.n ?? -1) + 1) % f.o.lines.length;
      await line(f.o.name ?? 'Student', f.o.lines[f.n]);
      if (!f.o.met) {
        f.o.met = 1;
        fx({ sanity: 2 });
      }
    }
    talker = null;
    f.stop = Math.max(0.6, f.rt ?? 0);
    return;
  }
  if (id === 'shot') {
    $('#flash').animate([{ opacity: 1 }, { opacity: 0 }], 420);
    sfx('snap');
    S.shots.push(i);
    pass(15);
    toast(`${SITES[i][2]}. ${SITES[i][3]}`, 5);
    if (S.shots.length === 3) {
      S.best.site = 1;
      await finish('site');
    } else {
      list();
      save();
    }
    return;
  }
  if (id === 'cat' && ctx.petCat) return ctx.petCat(CATS[i], api, (t) => finish('cat', t));
  if (id === 'cat') {
    sfx('purr');
    fx({ sanity: 14 });
    pass(5, false);
    S.cats++;
    CATS[i].hop = 1;
    await finish(
      'cat',
      pick([
        'The cat has no deadlines. You envy the cat.',
        'Purring at 25 hertz. Structurally sound.',
        'The cat sits on your sketchbook. Fair.',
      ]),
    );
    return;
  }
  if (ctx.does?.[id]) {
    api.S = S;
    const r = await ctx.does[id](api);
    if (r) {
      if (TASK[id].m && id !== 'boba') pass(TASK[id].m);
      await finish(id, r.text ?? '');
    } else list();
    return;
  }
  if (id === 'lunch' || id === 'boba') {
    const price = id === 'lunch' ? 4.5 : 5;
    if (S.cash < price) {
      toast('Card declined. Balsa wood took everything.');
      sfx('bad');
      return;
    }
    fx(id === 'lunch' ? { energy: 24, sanity: 8, cash: -price } : { energy: 9, sanity: 16, cash: -price });
    pass(TASK[id].m, false);
    await finish(id, id === 'lunch' ? 'Chicken rice, extra chilli. You are a person again.' : 'Pearls are chewy. Life is briefly good.');
    return;
  }
  if (id === 'nap') {
    await fade(() => {
      pass(45, false);
      fx({ energy: 16, sanity: 3 });
    });
    toast('45 minutes. Somebody drew on your trace paper.');
    return;
  }
  if (id === 'sleep') return night(false);
  if (S.energy < 6 && id !== 'kopi') {
    toast('Too tired to hold a penknife. Kopi, food or a nap first.');
    sfx('bad');
    return;
  }
  if (feat && !(await feat.before(id))) return;
  mode = 'game';
  document.documentElement.dataset.mode = mode;
  let r = null,
    text = '';
  const B = S.best;
  if (id === 'kopi') {
    r = await mg.kopi(c);
    if (r !== null) {
      fx({ energy: 14 + r * 12, sanity: r * 5, cash: Math.round(r * 6) });
      text = r > 0.9 ? 'Uncle Lim pays you $6 and a kopi.' : 'You get a kopi for trying.';
    }
  }
  if (id === 'laser') {
    r = await (ctx.fab?.laser ? ctx.fab.laser(api, () => mg.laser(c)) : mg.laser(c));
    r = feat ? feat.result(id, r) : r;
    if (r !== null) {
      B.laser = Math.max(B.laser, r);
      fx({ sanity: r > 0.6 ? 4 : -8, cash: feat ? 0 : -2 });
      text = r > 0.6 ? 'Clean plates. They will help the model.' : 'You smell like a campfire.';
    }
  }
  if (id === 'lecture') {
    r = await mg.lecture(c);
    r = feat ? feat.result(id, r) : r;
    if (r !== null) {
      B.notes = Math.max(B.notes, r);
      fx({ energy: r < 0.4 ? 12 : 0 });
      text = r > 0.6 ? 'You can quote these at the crit.' : 'At least the aircon was good.';
    }
  }
  if (id === 'print') {
    r = await mg.plot(c);
    r = feat ? feat.result(id, r) : r;
    if (r !== null) {
      B.panels = Math.max(B.panels, r);
      fx({ cash: feat ? 0 : -6, sanity: r > 0.6 ? 5 : -8 });
      text = r > 0.6 ? 'Panels rolled up. Straight edges.' : 'Panels rolled up. Do not look at the edges.';
    }
  }
  if (id === 'build') {
    const q = await mg.build(c);
    r = q;
    if (q) {
      const s = feat ? feat.model(q.score) : clamp(q.score * (0.82 + B.laser * 0.2), 0, 1);
      if (s >= B.model) {
        B.model = s;
        S.floors = q.floors;
        showModel();
        text = `${q.floors.length} floors. It is on the big table.`;
      } else text = 'The old one was better. You keep that.';
      fx({ sanity: s > 0.6 ? 8 : -3 });
    }
  }
  if (id === 'crit') {
    r = await mg.crit(c, {
      model: B.model,
      panels: B.panels,
      notes: B.notes * 0.7 + B.site * 0.3,
      floors: S.floors,
      face: S.energy,
      ...(feat ? { rules: feat.crit() } : {}),
    });
    if (r) {
      S.crit = r.score;
      text = 'It is over. Go and sleep.';
    }
  }
  if (id === 'book') {
    r = 1;
    S.best.site = Math.min(1, S.best.site + 0.35);
    text = 'You find the book. Somebody has traced over page 41.';
  }
  mode = 'walk';
  document.documentElement.dataset.mode = mode;
  if (r === null) return;
  pass(TASK[id].m);
  await finish(id, text);
}

/** A sheet over the campus, which waits. o as in ui.sheet, cls = one more class. */
const board = async (o) => {
  const m = mode;
  mode = 'menu';
  document.documentElement.dataset.mode = mode;
  const s = ui.sheet(o);
  if (o.cls) s.el.classList.add(o.cls);
  o.open?.(s);
  const r = await s.done;
  wake();
  sfx('tick');
  mode = m;
  document.documentElement.dataset.mode = m;
  return r;
};
const pickOne = (title, rows, o = {}) => {
  let s;
  return board({
    title,
    body: ui.list(rows.map(([t, v, q]) => ui.row(t, { ...q, end: 'next', on: () => s.close(v) }))),
    open: (q) => (s = q),
    ...o,
  });
};
const bars = (a) =>
  ui.el(
    'div',
    { class: 'u-meters' },
    a.map(([n, v]) => ui.meter(n, v * 100)),
  );
async function night(fell) {
  if (feat) return feat.night(fell);
  const dayTasks = today().filter((k) => k !== 'sleep'),
    did = dayTasks.filter(isDone).length,
    hrs = clamp((32 * 60 - S.min) / 60, 0, 12),
    B = S.best;
  if (!fell && S.min < (S.day === 4 ? 18 : 17) * 60 && did < dayTasks.length) {
    const r = await board({
      title: 'Sleep already?',
      body: ui.el(
        'p',
        {},
        `It is ${clock(S.min)} and ${dayTasks.length - did} ${dayTasks.length - did === 1 ? 'thing is' : 'things are'} left on the list.`,
      ),
      foot: [ui.button('Sleep anyway', { value: 'yes' }), ui.button('Stay up', { kind: 'main', value: 'no' })],
    });
    if (r !== 'yes') return;
  }
  S.at = null;
  pin = null;
  if (S.day === 4) return finals();
  await fade(home);
  const e = Math.round(clamp(hrs * 11.5, 18, 92));
  await board({
    title: fell ? 'You fell asleep on the spot' : `${WEEK[S.day][0]} done`,
    sub: `${did} of ${dayTasks.length} tasks`,
    close: false,
    body: [
      ui.el(
        'p',
        {},
        hrs < 5 ? `${hrs.toFixed(1)} hours of sleep. The body keeps the score.` : `${hrs.toFixed(1)} hours of sleep. Suspicious.`,
      ),
      bars([
        ['Notes and site', B.notes * 0.7 + B.site * 0.3],
        ['Laser cutting', B.laser],
        ['Model', B.model],
        ['Panels', B.panels],
      ]),
      ui.el('p', { class: 'u-note' }, 'These decide how the jury greets you on Friday. You can redo any of them.'),
    ],
    foot: [ui.button(`Wake up on ${WEEK[S.day + 1][0]}`, { kind: 'main', value: 'ok' })],
  });
  S.day++;
  S.min = 480;
  S.energy = e;
  S.sanity = clamp(S.sanity + (hrs > 6 ? 12 : -6), 10, 100);
  S.cash += 8;
  S.done = {};
  S.shots = [];
  track = null;
  list();
  save();
  toast(`${WEEK[S.day][0]}: ${WEEK[S.day][1]}. $8 allowance.`, 4.5);
}
async function finals() {
  const B = S.best,
    crit = S.crit ?? 0,
    s = crit * 0.6 + B.model * 0.16 + B.panels * 0.1 + (B.notes * 0.7 + B.site * 0.3) * 0.14,
    G = [
      [0.86, 'A+', 'The professor asked for a photo of your model.'],
      [0.76, 'A', 'Solid work. You may now sleep for two days.'],
      [0.66, 'B+', 'They said "promising". Twice.'],
      [0.54, 'B', 'It stands up. So do you.'],
      [0.4, 'C', 'The concept was strong. The glue was not.'],
      [0, 'D', S.crit === undefined ? 'You slept through your own crit.' : 'See you at resubmission.'],
    ].find((q) => s >= q[0]);
  const grades = [...S.grades, G[1]];
  await board({
    title: `Week ${S.week} grade`,
    close: false,
    body: [
      ui.el('div', { class: 'u-grade' }, ui.tile(G[1], 'grade'), ui.el('p', {}, G[2])),
      bars([
        ['Crit', crit],
        ['Model', B.model],
        ['Panels', B.panels],
        ['Notes and site', B.notes * 0.7 + B.site * 0.3],
      ]),
      ui.el('p', { class: 'u-note' }, `Cats petted: ${S.cats}. Grades so far: ${grades.join(', ')}.`),
    ],
    foot: [ui.button(`Start week ${S.week + 1}`, { kind: 'main', value: 'ok' })],
  });
  const k = {
    ...fresh(),
    outfit: S.outfit,
    stef: S.stef,
    falls: S.falls,
    dance: S.dance,
    reels: S.reels,
    people: S.people,
    week: S.week + 1,
    cash: S.cash + 20,
    cats: S.cats,
    grades,
    mute: S.mute,
  };
  S = k;
  delete S.crit;
  track = null;
  home();
  showModel();
  list();
  save();
  toast('Monday again. New brief, new you.', 4);
}
async function menu() {
  if (busy || mode !== 'walk') return;
  keys.clear();
  keep();
  const r = await pickOne(
    'Paused',
    [
      ['Campus map', 'map', { lead: 'map' }],
      ['I am stuck', 'free', { lead: 'here', sub: 'Takes you to the nearest lift' }],
      ['Change outfit', 'wear', { lead: 'shirt' }],
      ...(ctx.visit
        ? [
            [
              P.x > 900 ? 'Back to SUTD' : 'Visit Dunman High School',
              'visit',
              { lead: 'map', sub: P.x > 900 ? '35 minutes by train, $1.90' : 'Old school. 35 minutes by train, $1.90' },
            ],
          ]
        : []),
      ['Settings', 'set', { lead: 'settings', sub: 'Sound, text size, stick, graphics' }],
      ...(feat?.weather ? [['Weather', 'sky', { lead: feat.weatherNow().i, sub: feat.weatherNow().n }]] : []),
      ...(feat ? [['Difficulty', 'level', { lead: 'board', sub: feat.level.name }]] : []),
      ['How to play', 'how', { lead: 'hand' }],
      ['Move your week', 'code', { lead: 'note', sub: 'As a code, to another device or address' }],
      ['New game', 'new', { lead: 'restart', sub: 'Back to Monday, week 1' }],
    ],
    { sub: `${WEEK[S.day][0]}, week ${S.week}`, foot: [ui.button('Back to campus', { kind: 'main', value: 'ok' })] },
  );
  if (r === 'map') return bigMap();
  if (r === 'visit') {
    busy = true;
    if (drill.on) drill.leave();
    api.S = S;
    try {
      await ctx.visit(api);
    } catch (e) {
      console.error(e);
    }
    busy = false;
    return;
  }
  if (r === 'free') return getOut();
  if (r === 'wear') return wardrobe();
  if (r === 'sky') return feat.weatherSheet();
  if (r === 'level') {
    await feat.choose();
    return menu();
  }
  if (r === 'set') {
    await options();
    return menu();
  }
  if (r === 'how') {
    await howTo();
    return menu();
  }
  if (r === 'code') {
    await moveWeek();
    return;
  }
  if (r === 'new' && (await sure())) {
    S = { ...fresh(), outfit: S.outfit, level: S.level };
    await feat?.choose();
    track = pin = null;
    home();
    showModel();
    list();
    save();
  }
}
const moveWeek = async () => {
  const m = await import('./feat_save.js');
  await m.sheet({
    ui,
    board,
    toast,
    S,
    take: async (o) => {
      S = { ...fresh(), ...o };
      save();
      toast('Loaded. The campus comes back in a moment.', 6);
      setTimeout(() => location.reload(), 900);
      keep = () => 0;
    },
  });
};
const sure = async () =>
  (await board({
    title: 'Start again?',
    body: ui.el('p', {}, 'This clears your week, your grades and your cats.'),
    foot: [ui.button('Start again', { value: 'yes' }), ui.button('Keep going', { kind: 'main', value: 'no' })],
  })) === 'yes';
const howTo = () =>
  board({
    title: 'How to play',
    body: ui.list(
      (touch
        ? [
            ['stick', `${OPT.hand === 'left' ? 'Right' : 'Left'} thumb walks`, 'Push past the ring to run, all the way out to sprint'],
            ['look', 'Other thumb looks around', 'Put it on a thing and move to take hold of it'],
            ['jump', 'Jump', 'Onto benches, tables, planters'],
            ['crouch', 'Crouch', 'Press again to lie down and crawl'],
            ['push', 'Push, punch', 'The buttons come up when somebody is in front of you'],
            ['wave', 'Wave', 'People wave back'],
            ['here', 'Orange', 'The big button does what is near. The sign shows the way'],
          ]
        : [
            ['W A S D', 'Walk', 'Shift to run, tap Shift twice to sprint'],
            ['Drag', 'Look around', 'Drag on a thing to take hold of it'],
            ['E', 'Do what is near'],
            ['Space', 'Jump'],
            ['C', 'Crouch', 'Again to crawl. Z goes straight down'],
            ['V', 'Push', 'G punches'],
            ['X', 'Go limp', 'Also in the air'],
            ['Q', 'Throw what you hold', 'Hold it for more'],
            ['F', 'Wave', 'People wave back'],
            ['M', 'Campus map'],
            ['R', 'Your phone'],
          ]
      ).map(([k, t, sub]) => ui.row(t, { still: true, sub, lead: touch ? k : ui.key(k) })),
    ),
    foot: [ui.button('Got it', { kind: 'main', value: 'ok' })],
  });
/** What the settings mean for the picture. */
function picture(first) {
  pic.prefs({ res: OPT.res, view: OPT.view, cap: capOf(), ...(first ? { step: OPT.step ?? 0 } : {}) });
  sun.castShadow = !!OPT.shadow && !POTATO;
  dirty = true;
}
pic.onStep = (n) => {
  OPT.step = n;
  ui.applySettings();
};
pic.onSlow = () => {
  if (OPT.slowTold) return;
  OPT.slowTold = 1;
  ui.applySettings();
  toast('Still slow? Menu, Settings, Graphics: Lowest. Plain light, but it runs.', 8);
};
/** Settings are kept apart from the week. Graphics need a fresh start of the page; the place where one stands is kept. */
async function options() {
  const was = OPT.gfx,
    ap = () => ui.applySettings();
  await board({
    title: 'Settings',
    cls: 'u-settings',
    body: [
      ui.slider('Sound', {
        icon: 'sound',
        value: OPT.sound,
        format: (v) => (v ? `${v}%` : 'Off'),
        on: (v) => {
          OPT.sound = v;
          if (out) out.gain.value = v / 120;
          ap();
        },
      }),
      ui.slider('Look speed', {
        icon: 'look',
        min: 40,
        max: 200,
        step: 10,
        value: OPT.look * 100,
        format: (v) => `${v}%`,
        on: (v) => {
          OPT.look = v / 100;
          ap();
        },
      }),
      touch
        ? ui.segments(
            'Walk with',
            [
              ['Left thumb', 'right'],
              ['Right thumb', 'left'],
            ],
            OPT.hand,
            (v) => {
              OPT.hand = v;
              ap();
            },
            { icon: 'stick' },
          )
        : null,
      ui.segments(
        'Text',
        [
          ['Normal', 1],
          ['Large', 1.3],
        ],
        OPT.text,
        (v) => {
          OPT.text = v;
          ap();
        },
        { icon: 'text' },
      ),
      ui.segments(
        'Frame rate',
        [['30', 30], ['60', 60], ...(touch ? [] : [['Max', 0]])],
        capOf(),
        (v) => {
          OPT.fps = v;
          ap();
          picture();
        },
        { note: '30 keeps the phone cooler and the battery fuller.' },
      ),
      ui.segments(
        'Sharpness',
        [
          ['Auto', 'auto'],
          ['Soft', 0.6],
          ['Sharp', 1],
        ],
        OPT.res,
        (v) => {
          OPT.res = v;
          ap();
          picture();
        },
        { note: 'Auto follows what this device can do. Soft is the fastest.' },
      ),
      ui.segments(
        'View distance',
        [
          ['Near', 0.6],
          ['Normal', 1],
          ['Far', 1.4],
        ],
        OPT.view,
        (v) => {
          OPT.view = v;
          ap();
          picture();
        },
      ),
      ui.segments(
        'Shadows',
        [
          ['On', 1],
          ['Off', 0],
        ],
        OPT.shadow,
        (v) => {
          OPT.shadow = v;
          ap();
          picture();
        },
      ),
      touch
        ? ui.segments(
            'Buttons',
            [
              ['Small', 0.85],
              ['Normal', 1],
              ['Large', 1.2],
            ],
            OPT.big,
            (v) => {
              OPT.big = v;
              ap();
            },
          )
        : null,
      touch && 'vibrate' in navigator
        ? ui.segments(
            'Vibration',
            [
              ['On', 1],
              ['Off', 0],
            ],
            OPT.buzz,
            (v) => {
              OPT.buzz = v;
              ap();
            },
          )
        : null,
      ui.segments(
        'Frame counter',
        [
          ['Off', 0],
          ['On', 1],
        ],
        OPT.meter,
        (v) => {
          OPT.meter = v;
          ap();
        },
      ),
      touch && document.fullscreenEnabled
        ? ui.button('Full screen on or off', {
            on: () =>
              (document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
              ).catch(() => 0),
          })
        : null,
      ui.segments(
        'Graphics',
        [
          ['Lowest', 'potato'],
          ['Low', 'low'],
          ['Medium', 'medium'],
          ['High', 'high'],
        ],
        POTATO ? 'potato' : gfx,
        (v) => {
          OPT.gfx = v;
          ap();
        },
        {
          icon: 'camera',
          note: 'Low runs smoother and saves battery. Lowest is for computers that struggle: plain light, no shadows. A change loads the campus again, nothing is lost.',
        },
      ),
    ].filter(Boolean),
    foot: [ui.button('Done', { kind: 'main', value: 'ok' })],
  });
  if (OPT.gfx !== was && OPT.gfx !== (POTATO ? 'potato' : gfx) && !Q.has('need')) {
    keep();
    location.reload();
  }
}
/** Where one stands is kept too, so that a closed tab costs nothing. */
let keep = () => {
  if (!titleOn && (mode === 'walk' || mode === 'talk' || mode === 'menu')) S.at = [P.x, P.y, P.z, P.h].map((v) => +v.toFixed(2));
  save();
};
setInterval(() => {
  if (mode === 'walk') keep();
}, 8000);
let lostT = 0;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  keep();
  letGo();
  lostT = setTimeout(
    () =>
      ui.sheet({
        title: 'The picture is gone',
        close: false,
        text: 'The phone needed the memory. Your week is saved.',
        foot: [ui.button('Load the campus again', { kind: 'main', on: () => location.reload() })],
      }),
    2500,
  );
});
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(lostT);
  dirty = true;
  lightT = 0;
  envAt = -9;
});
/** The plan of the campus, north up, with today's places. Picking one lets the orange sign lead there. */
async function bigMap() {
  if (busy || mode !== 'walk') return;
  keys.clear();
  const F = P.x > 900 ? ctx.farMap : null,
    X = F?.X ?? [-240, 345],
    Z = F?.Z ?? [-268, 122],
    pos = (n, x, z) => {
      n.style.left = ((x - X[0]) / (X[1] - X[0])) * 100 + '%';
      n.style.top = ((z - Z[0]) / (Z[1] - Z[0])) * 100 + '%';
      return n;
    },
    plan = ui.el('canvas', { width: 1170, height: 780, 'aria-label': 'Plan of the campus' }),
    g = plan.getContext('2d'),
    k = 1170 / (X[1] - X[0]);
  g.scale(k, k);
  {
    const m = F?.M0 ?? M0;
    g.drawImage(F?.base ?? mapBase, m[0] - X[0], m[1] - Z[0], m[2], m[3]);
  }
  let s;
  const spot = (id) => {
      const q = PLACE[id];
      return q && (F ? q.x > 900 : Math.abs(q.x) < 400) ? { ...q, name: PLACES[id], sub: where(q)?.t ?? 'Outside' } : null;
    },
    goal = target(),
    marks = (F?.labels ?? LABELS).map(([t, p]) => pos(ui.tile(t), ...p)),
    me = ui.el('i', { class: 'me' }, ui.icon('arrow'));
  me.firstChild.style.rotate = Math.PI - P.h + 'rad';
  if (goal) marks.push(pos(ui.el('i', { class: 'pin' }, ui.icon('here')), goal.x, goal.z));
  marks.push(...(F ? [] : (feat?.marks(pos) ?? [])), pos(me, P.x, P.z));
  const more = feat?.mapTab(() => s.close('go'));
  const now = today().map((id) =>
      ui.row(TASK[id].t, {
        ...taskRow(id),
        done: isDone(id),
        current: !pin && id === track,
        on: () => {
          track = id;
          pin = null;
          list();
          s.close('go');
        },
      }),
    ),
    all = [...new Set(Object.keys(PLACES))]
      .filter((id) => id !== 'lunch' && spot(id))
      .map((id) => {
        const q = spot(id),
          w = where(PLACE[id]);
        return ui.row(q.name, {
          sub: q.sub,
          lead: w ? ui.tile(w.b) : tileOf(ui.icon('tree')),
          current: pin?.name === q.name,
          on: () => {
            pin = q;
            list();
            s.close('go');
          },
        });
      });
  await board({
    title: 'Campus map',
    sub: where(P)?.t ?? 'Outside',
    cls: 'u-map',
    body: [
      ui.el(
        'div',
        { class: 'u-plan' },
        plan,
        marks,
        ui.el('span', { class: 'north' }, ui.icon('arrow'), 'N'),
        (() => {
          const b = ui.el('span', { class: 'scale' }, '100 m');
          b.style.width = (100 / (X[1] - X[0])) * 100 + '%';
          return b;
        })(),
      ),
      ui.tabs([['Today', ui.list(now)], ['All places', ui.list(all)], ...(more ? [more] : [])]),
    ],
    open: (q) => (s = q),
  });
}

// ---- little map
const MS = 3,
  M0 = [-250, -290, 640, 520],
  mapBase = document.createElement('canvas'),
  mapC = el.map.getContext('2d');
{
  mapBase.width = M0[2] * MS;
  mapBase.height = M0[3] * MS;
  const g = mapBase.getContext('2d');
  g.scale(MS, MS);
  g.translate(-M0[0], -M0[1]);
  g.fillStyle = '#b5c98f';
  g.fillRect(...M0);
  const poly = (p, fill, st, close = true) => {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    if (close) g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill('evenodd');
    }
    if (st) {
      g.strokeStyle = st;
      g.stroke();
    }
  };
  g.lineJoin = g.lineCap = 'round';
  for (const r of PLAN.ROADS) {
    g.lineWidth = r.w;
    poly(r.p, null, '#8d9496', false);
  }
  for (const r of PLAN.WALKS) {
    g.lineWidth = r.w;
    poly(r.p, null, '#efe9da', false);
  }
  poly(PLAN.POND, '#6fa9b5');
  poly(PLAN.POOL, '#e8e2d2');
  g.save();
  g.translate(...PLAN.TRACK.c);
  g.rotate(-Math.PI / 4);
  g.lineCap = 'round';
  g.lineWidth = 92;
  g.strokeStyle = '#c4603f';
  g.beginPath();
  g.moveTo(-42, 0);
  g.lineTo(42, 0);
  g.stroke();
  g.lineWidth = 73;
  g.strokeStyle = '#8fb565';
  g.stroke();
  g.restore();
  g.lineWidth = 1.2;
  for (const b of [PLAN.B1, PLAN.B2, PLAN.B3, PLAN.B5, PLAN.CC, PLAN.SRC, ...Object.values(PLAN.HOSTEL)]) {
    poly(b.outer, b === PLAN.CC ? '#dfe9c0' : '#f7f4ec', '#22282b');
    for (const c of b.courts ?? []) poly(c, '#b5c98f', '#22282b');
  }
  for (const h of PLAN.HOUSES) {
    g.save();
    g.translate(...h.c);
    g.rotate(-h.r);
    g.fillStyle = '#8a4a2f';
    g.fillRect(-h.s[0] / 2, -h.s[1] / 2, ...h.s);
    g.restore();
  }
}
const LABELS = [
  ['1', [-120, 86]],
  ['2', [-150, -20]],
  ['3', [30, -5]],
  ['5', [-60, -98]],
  ['59', [54, -136]],
  ['57', [100, -162]],
  ['55', [150, -176]],
  ['CC', PLAN.centre(PLAN.CC.outer)],
  ['SC', PLAN.centre(PLAN.SRC.outer)],
].map(([t, p]) => {
  const b = HOUSE.find((q) => q[0] === t)?.[1];
  return [t, b && t.length === 1 ? PLAN.centre(b.outer) : p];
});
function drawMap(q) {
  const F = P.x > 900 ? ctx.farMap : null,
    B0 = F?.M0 ?? M0,
    W = el.map.width,
    V0 = 130;
  mapC.save();
  mapC.clearRect(0, 0, W, W);
  mapC.fillStyle = '#b5c98f';
  mapC.fillRect(0, 0, W, W);
  mapC.translate(W / 2, W / 2);
  const k = W / V0;
  mapC.scale(k, k);
  mapC.rotate(yaw - Math.PI);
  mapC.drawImage(F?.base ?? mapBase, B0[0] - P.x, B0[1] - P.z, B0[2], B0[3]);
  mapC.textAlign = 'center';
  mapC.textBaseline = 'middle';
  mapC.font = '800 9px Archivo, Inter, Arial';
  for (const [t, p] of F?.labels ?? LABELS) {
    const lx = p[0] - P.x,
      lz = p[1] - P.z;
    if (Math.hypot(lx, lz) > V0 * 0.75) continue;
    mapC.save();
    mapC.translate(lx, lz);
    mapC.rotate(Math.PI - yaw);
    mapC.fillStyle = '#00603f';
    const w = t.length > 1 ? 16 : 12;
    mapC.beginPath();
    mapC.roundRect(-w / 2, -6.5, w, 13, 2);
    mapC.fill();
    mapC.fillStyle = '#fff';
    mapC.fillText(t, 0, 0.5);
    mapC.restore();
  }
  if (q) {
    let dx = q.x - P.x,
      dz = q.z - P.z;
    const d = Math.hypot(dx, dz),
      R = V0 * 0.44;
    if (d > R) {
      dx *= R / d;
      dz *= R / d;
    }
    mapC.fillStyle = '#ee7233';
    mapC.strokeStyle = '#fff';
    mapC.lineWidth = 1.8;
    mapC.beginPath();
    mapC.arc(dx, dz, 5, 0, 7);
    mapC.fill();
    mapC.stroke();
  }
  mapC.rotate(-P.h);
  mapC.fillStyle = '#1f2629';
  mapC.strokeStyle = '#fff';
  mapC.lineWidth = 1.5;
  mapC.beginPath();
  mapC.moveTo(0, 8);
  mapC.lineTo(5.6, -5.6);
  mapC.lineTo(0, -2.8);
  mapC.lineTo(-5.6, -5.6);
  mapC.closePath();
  mapC.fill();
  mapC.stroke();
  mapC.restore();
}

// ---- walking
let land = 0,
  emote = 'wave',
  emoteT = 0,
  dist = 6,
  vy = 0,
  foot = 0,
  at = V(P.x, 1.5, P.z),
  chatT = 4,
  saidT = 0,
  sayer = null,
  frames = 0,
  slow = 0,
  mapT = 0;
function walk(dt) {
  let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x,
    y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y;
  const m =
      drill.hold(Math.hypot(x, y) > 0.2) || ctx.game?.still
        ? 0
        : hands && !hands.legs(dt, x, y, Math.min(1, Math.hypot(x, y)))
          ? 0
          : Math.min(1, Math.hypot(x, y)),
    runs = keys.has('ShiftLeft') || keys.has('ShiftRight') || stick.run,
    top =
      (next?.speed(runs, m, dt, S, P, stick) ?? (runs ? 6.6 : 3.4)) *
      (FALL.stun > 0 ? 0 : FALL.limp > 0 ? 0.55 : 1) *
      (S.energy < 15 ? 0.6 : 1) *
      (hands?.slow ?? 1);
  let want = 0;
  if (m > 0.12) {
    const a = Math.atan2(-x, -y) + yaw;
    P.h += wrap(a - P.h) * (1 - Math.exp(-(P.v > 4.6 ? 8 : 12) * dt));
    want = top * m * (Math.abs(wrap(a - P.h)) > 1.6 ? 0.35 : 1);
    if (dragT > 0.8 && look.id < 0) yaw += clamp(wrap(P.h - yaw), -0.7, 0.7) * dt * (y > 0.3 ? 0 : Math.abs(x) > 0.92 ? 0.45 : 0.9);
  }
  dragT += dt;
  P.v = damp(P.v, want, want > P.v ? 5 : 9, dt);
  const ox = P.x,
    oz = P.z;
  P.x += Math.sin(P.h) * P.v * dt;
  P.z += Math.cos(P.h) * P.v * dt;
  for (const f of folk)
    if (f.p && Math.abs(f.y - P.y) < 1) {
      const dx = P.x - f.x,
        dz = P.z - f.z,
        d = Math.hypot(dx, dz);
      if (d < 0.6 && P.v > 4.6 && !f.o.kid && !(f.rt > 0) && f.o.pose !== 'sleep') {
        const hard = P.v > 6 && !f.p.sit,
          fast = P.v;
        if (hard) f.push = [Math.sin(P.h) * fast * 0.7, 1.8, Math.cos(P.h) * fast * 0.7];
        react(
          f,
          f.p.sit ? 'angry' : hard ? 'fall' : 'startled',
          f.o.bump ??
            pick(
              hard
                ? f.x > 900
                  ? ["Aiyo! Walk, don't run!", 'Oi! No running here!']
                  : ['Oi! My model!', "Aiyo! Walk, don't run!", 'Ow. Crit is not today, right?']
                : f.x > 900
                  ? ['Eh, careful!', 'Sorry sorry.']
                  : ['Eh, careful!', 'Sorry sorry.', 'Watch the tube lah.'],
            ),
          hard ? 2.6 : 1.4,
        );
        f.angry = (f.angry ?? 0) + 1;
        feat?.on('bump', f);
        if (hard) {
          fx({ sanity: -3 });
          P.v *= 0.2;
          if (fast > 8.4) flop([Math.sin(P.h) * fast * 0.55, 2.2, Math.cos(P.h) * fast * 0.55], 1.3);
        }
        sfx('bad');
      }
      if (d < 0.55 && d > 0.01) {
        P.x += (dx / d) * (0.55 - d);
        P.z += (dz / d) * (0.55 - d);
      }
    }
  if (!ctx.game?.float && (hands?.free ?? true)) {
    hands?.body(dt);
    ctx.pushOut(P, P.y, 0.3);
    ctx.pushOut(P, P.y, 0.3);
  }
  if (P.x > 900) {
    P.x = clamp(P.x, 1690, 2150);
    P.z = clamp(P.z, -250, 135);
  } else {
    P.x = clamp(P.x, -262, 380);
    P.z = clamp(P.z, -285, 205);
    ctx.edge?.(P); /* and not up to the painted skyline: city.js */
  }
  {
    const h = ctx.heightAt(P.x, P.z, P.y);
    if (ctx.game?.float || leme.limp) {
      vy = 0;
      P.air = FALL.on = false;
    } else if (vy > 0 || P.air) /* in the air until one lands, also on something higher than the take-off */ {
      vy -= 15 * dt;
      P.y += vy * dt;
      if (vy <= 0 && P.y <= h) {
        P.y = h;
        vy = 0;
        P.air = false;
        land = 0.18;
        sfx('step');
        navigator.vibrate?.(12);
        for (const f of folk)
          if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 1.3 && Math.abs(f.y - P.y) < 1)
            react(f, 'startled', pick(['Wah!', 'Eh, steady!', 'You scared me sia.', 'Is this for a jury?']));
      }
    } else if (h > P.y - 0.7) {
      P.y = damp(P.y, h, 18, dt);
      if (Math.abs(P.y - h) < 0.01) P.y = h;
      vy = 0;
      P.air = false;
    } else {
      P.air = true;
      vy = Math.min(vy, 0) - 14 * dt;
      P.y = Math.max(h, P.y + vy * dt);
    }
  }
  falling(dt);
  dancing(dt, m > 0.12);
  patting(dt, m > 0.12);
  striking(dt);
  limping(dt);
  land -= dt;
  leme.pose = ctx.game?.pose ? ctx.game.pose : P.air ? 'jump' : emoteT > 0 ? emote : (hands?.pose() ?? 'stand');
  if (hands) leme.sit = hands.sitting;
  next?.figure(leme, dt, P);
  emoteT -= dt;
  const real = Math.hypot(P.x - ox, P.z - oz) / dt;
  leme.g.position.set(P.x, P.y + 0.03, P.z);
  leme.g.rotation.y = P.h + (leme.spin ?? 0);
  leme.step(dt, Math.min(P.v, real + 0.3));
  limped();
  if (!leme.limp) hands?.figure(leme, dt);
  feat?.figure(leme, dt);
  ctx.game?.figure?.(leme, dt);
  ctx.figure?.(leme, dt);
  drill.figure(leme, dt);
  foot += Math.min(real, 8) * dt;
  if (foot > (next?.stride || (runs ? 1.5 : 0.95))) {
    foot = 0;
    if (!next?.quiet) sfx('step');
  }
  S.min += dt * 1.25;
  S.energy = clamp(S.energy - dt * (ctx.outfit?.night?.() ?? 1) * (0.055 + (runs && m > 0.1 ? 0.1 : 0)), 0, 100);
  if (S.sanity <= 3) {
    S.sanity = 25;
    fade(() => pass(60, false));
    toast('You lay face down on the grass for an hour. Better now.', 4);
  }
  if (S.min >= 26 * 60 && !busy && !ctx.game) {
    busy = true;
    night(true).finally(() => (busy = false));
  }
}
function tick(dt) {
  for (const f of [...ctx.updates])
    try {
      f(dt, U.time.value, P, S);
    } catch (e) {
      console.error('update:', e.stack ?? e);
      ctx.updates.splice(ctx.updates.indexOf(f), 1);
    }
} // one broken thing must not stop the game
function others(dt) {
  const h = S.min / 60,
    cx = camera.position.x,
    cz = camera.position.z,
    lim = low ? 8 : 16;
  if ((folkT -= dt) < 0) {
    folkT = 0.5;
    const want = folk
      .filter((f) => h >= f.o.hours[0] && h < f.o.hours[1] && Math.abs(f.y - P.y) < 6)
      .map((f) => [Math.hypot(f.x - P.x, f.z - P.z), f])
      .filter((q) => q[0] < 46)
      .sort((a, b) => a[0] - b[0])
      .filter(
        (
          (n) => (q) =>
            q[1].o.crowd || n++ < lim
        )(0),
      )
      .map((q) => q[1]);
    /* the crowd's own few (dress_crowd.js) do not take a place from the cast */ for (const f of folk) {
      const on = want.includes(f);
      if (on && !f.p) {
        f.p = person(f.o.look);
        f.p.g.position.set(f.x, f.y + 0.03, f.z);
        f.p.g.rotation.y = f.h;
        f.p.g.userData.live = true;
        if (low) f.p.g.traverse((m) => (m.castShadow = false));
        f.p.pose = f.o.pose;
        f.p.sit = ['sit', 'type', 'sleep'].includes(f.o.pose);
        scene.add(f.p.g);
      } else if (!on && f.p) {
        const q = f.home ?? (f.p.limp ? f.from : null);
        if (q) {
          f.x = q.x;
          f.y = q.y;
          f.z = q.z;
          f.h = q.h;
        }
        f.home = f.push = null;
        f.rt = 0;
        scene.remove(f.p.g);
        f.p.g.traverse((m) => m.geometry?.dispose());
        f.p = null;
      }
    }
  }
  for (const f of folk) {
    if (!f.p || folkLimp(f, dt)) continue;
    let v = 0;
    f.back = Math.max(0, (f.back ?? 0) - dt);
    const own = f.home ? folkHome(f, dt) : f.back > 0 ? 0 : f.o.steer?.(f, dt, P);
    if (own !== undefined) v = own;
    else if (f.o.pose === 'walk' && f.o.path?.length > 1) {
      const A = f.o.path,
        b = A[(f.k + 1) % A.length],
        dx = b[0] - f.x,
        dz = b[1] - f.z,
        d = Math.hypot(dx, dz),
        close = Math.hypot(P.x - f.x, P.z - f.z) < 1.1;
      if (d < 0.4) f.k = (f.k + 1) % A.length;
      else if (!close && f.stop <= 0) {
        v = f.o.speed ?? 1.25;
        f.x += (dx / d) * v * dt;
        f.z += (dz / d) * v * dt;
      }
      f.h += wrap((v ? Math.atan2(dx, dz) : Math.atan2(P.x - f.x, P.z - f.z)) - f.h) * Math.min(1, dt * 5);
    } else if (f.stop <= 0 && f !== sayer) f.h += wrap((f.o.h ?? 0) - f.h) * Math.min(1, dt * 3);
    f.stop -= dt;
    const seat = f.p.sit ? (f.o.seat ?? 0.45) - 0.78 : 0;
    f.p.g.position.set(f.x, f.y + 0.03 + seat, f.z);
    f.p.g.rotation.y = f.h + (f.p.spin ?? 0);
    f.rt = Math.max(0, (f.rt ?? 0) - dt);
    f.p.pose = f.rt > 0 ? f.rp : f.home ? 'stand' : f.o.pose;
    f.p.talking = f === sayer || f === talker;
    const pd = Math.hypot(P.x - f.x, P.z - f.z);
    f.p.lookAt = pd < 5 && !(f.back > 0) && f.o.pose !== 'sleep' ? clamp(wrap(Math.atan2(P.x - f.x, P.z - f.z) - f.h), -1.1, 1.1) : 0;
    f.p.step(dt, v);
  }
  const t = U.time.value;
  CATS.forEach((c, i) => {
    if (ctx.stepCat?.(c, i, dt, t, P)) return;
    c.hop = Math.max(0, (c.hop ?? 0) - dt * 1.6);
    c.m.position.y = c.y + 0.05 + Math.abs(Math.sin(c.hop * 6)) * 0.12 * c.hop;
    const d = Math.hypot(P.x - c.x, P.z - c.z),
      h = d < 7 ? Math.atan2(P.x - c.x, P.z - c.z) : Math.sin(t * 0.2 + i * 2) * 1.5;
    c.m.rotation.y += wrap(h - c.m.rotation.y) * dt * 2;
  });
  tick(dt);
  {
    const L = [];
    if (leme.g.visible && !P.air) L.push([P.x, P.y, P.z, 0.36]);
    for (const f of folk) if (f.p && L.length < 24) L.push([f.x, f.y, f.z, f.p.sit ? 0.42 : 0.36]);
    for (const q of CATS) if (L.length < 24 && Math.abs(q.x - P.x) + Math.abs(q.z - P.z) < 30) L.push([q.x, q.y, q.z, 0.26]);
    pic.feet(L);
  }
}
function chat(dt) {
  chatT -= dt;
  saidT -= dt;
  if (saidT <= 0 && sayer) {
    sayer = null;
    ui.bubble(null);
  }
  if (chatT <= 0 && !sayer) {
    chatT = 5;
    const all = folk
      .filter((f) => f.p && f.o.lines.length && f.o.pose !== 'sleep' && Math.abs(f.y - P.y) < 1.5)
      .map((f) => [Math.hypot(P.x - f.x, P.z - f.z), f])
      .filter((q) => q[0] < 7.5)
      .sort((a, b) => a[0] - b[0]);
    if (all.length) {
      sayer = all[0][1];
      if (sayer.o.pose === 'walk') sayer.stop = 2.6;
      saidT = 3.6;
      chatT = 11;
      ui.bubble(pick(sayer.o.lines));
    }
  }
  if (sayer) {
    const v = V(sayer.x, sayer.y + (sayer.p?.sit ? 1.5 : 2.0), sayer.z).project(camera);
    const on = v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.9;
    ui.bubble.at(on ? (v.x / 2 + 0.5) * innerWidth : null, (0.5 - v.y / 2) * innerHeight);
  }
}
const LEAN = { x: 0, y: 0, z: 0 };
let dine = 0,
  denOn = null;
function view(dt) {
  const port = innerHeight > innerWidth;
  if (mode === 'title' || (mode === 'menu' && titleOn)) {
    const t = U.time.value * 0.045 + 0.55;
    camera.fov = port ? 66 : 50;
    camera.position.set(-10 + Math.sin(t) * 120, 42 + Math.sin(t * 0.7) * 12, 30 + Math.cos(t) * 125);
    camera.lookAt(port ? -20 : -32, port ? 22 : 14, -5);
    return;
  }
  if (feat?.view(dt)) return;
  camera.fov = damp(camera.fov, (port ? 78 : 56) + (P.v > 4.5 ? 5 : 0) + (next?.fast ?? 0) * 10, 4, dt);
  const ceil = ctx.ceilAt(P.x, P.z, P.y),
    roof = ceil < P.y + 6,
    full = roof ? (port ? 3.9 : 3.4) : port ? 6.6 : 5.6,
    tip = pitch + (port ? 0.07 : 0),
    meal =
      touch &&
      hands?.seat &&
      [...(ctx.meals?.foods ?? [])].some(
        (f) => !f.gone && Math.hypot(f.at.x - P.x, f.at.z - P.z) < 1.1 && Math.abs(f.at.y - P.y - 0.8) < 0.4,
      );
  dine = damp(dine, meal ? 1 : 0, 4, dt);
  const pi = Math.min(tip, roof ? 0.42 : 9, next?.tilt ?? 9) + dine * clamp(1.1 - Math.min(tip, roof ? 0.42 : 9), 0, 0.8);
  /* upright phone: wider, higher, further back */ hands?.lean(yaw, LEAN);
  if (dine > 0.01) {
    LEAN.x += Math.sin(P.h) * 0.5 * dine;
    LEAN.z += Math.cos(P.h) * 0.5 * dine;
  }
  /* on a phone one looks over his shoulder at the plate */ at.x = damp(at.x, P.x + LEAN.x, 14, dt);
  at.z = damp(at.z, P.z + LEAN.z, 14, dt);
  at.y = damp(at.y, P.y + LEAN.y + (roof ? 1.45 : 1.65) - drill.low * 1.05 - (next?.low ?? 0), 16, dt);
  const cp = Math.cos(pi),
    dx = -Math.sin(yaw) * cp,
    dy = Math.sin(pi),
    dz = -Math.cos(yaw) * cp;
  const far = (hands?.dist(full) ?? full) * (1 - 0.3 * drill.low);
  let d = 0.4,
    soft = false;
  const den = ctx.dens?.find(
      (q) =>
        Math.abs(q.y - P.y) < 1.2 &&
        PLAN.inside(q.keep, at.x, at.z) &&
        (q === denOn || PLAN.inside(q.from, at.x, at.z) || PLAN.inside(q.keep, camera.position.x, camera.position.z)),
    ) /* a small room with an open door (hostelroom.js): from well inside it the camera does not back out into the corridor, and once it is in the room it stays in as long as the player does */,
    door = ceil < P.y + 3.2 ? P.y + 2.05 : 1e9;
  denOn = den ?? null;
  /* small rooms: below the door frames, or one looks at the wall above the door */ for (; d < far; d += 0.22) {
    const sy = Math.min(door, at.y + dy * d);
    if (den && !PLAN.inside(den.keep, at.x + dx * d, at.z + dz * d)) {
      soft = true;
      break;
    }
    if (sy > Math.min(ceil, ctx.ceilAt(at.x + dx * d, at.z + dz * d, P.y)) - 0.25 || ctx.blocked(at.x + dx * d, sy, at.z + dz * d)) break;
  }
  dist =
    d < dist
      ? soft
        ? damp(dist, Math.max(0.3, d - 0.25), 18, dt) /* an open door is no wall: glide in */
        : Math.min(damp(dist, Math.max(0.3, d - 0.25), 26, dt), Math.max(0.3, d - 0.22)) /* never a frame behind the wall */
      : damp(dist, Math.max(0.3, d < far ? d - 0.25 : far - 0.1), 3, dt);
  camera.position.set(at.x + dx * dist, Math.max(P.y + 0.35, Math.min(door, at.y + dy * dist)), at.z + dz * dist);
  camera.lookAt(at.x, at.y + 0.05, at.z);
  hands?.dolly(camera);
  ctx.game?.view?.(camera, dt, yaw);
  leme.g.visible =
    dist > 1.0 &&
    Math.hypot(camera.position.x - P.x, camera.position.y - P.y - 1.55, camera.position.z - P.z) >
      (leme.g.visible ? 0.8 : 0.95) /* a head that fills the screen is cut open by the camera */ &&
    !hands?.hides &&
    !drill.on;
  ctx.look?.(camera, dt, leme.g); /* a machine one stands at may borrow the camera: fablab_work.js */
}
function hud(dt) {
  setT(clock(S.min));
  setE(Math.round(S.energy));
  setS(Math.round(S.sanity));
  setC('$' + (S.cash % 1 ? S.cash.toFixed(2) : S.cash));
  const n = findAct();
  if (n?.t !== act?.t || n?.id !== act?.id) {
    el.act.classList.toggle('in', !!n);
    el.act.disabled = !!n?.off;
    if (n) el.act.querySelector('span').textContent = ui.nb(n.t);
  }
  act = n;
  {
    const no = !!(ctx.game || hands?.held || hands?.seat || leme.limp || next?.on || !ahead(1.9));
    if (el.push !== no) {
      el.push = no;
      $('#pushB').hidden = $('#punchB').hidden = no;
    }
  }
  const q = way();
  beam.visible = ring.visible = !!q;
  if (q) {
    beam.position.set(q.x, q.y + 3.5, q.z);
    ring.position.set(q.x, q.y + 0.13, q.z);
    const d = Math.hypot(q.x - P.x, q.z - P.z),
      v = V(q.x, q.y + 2.6, q.z).project(camera),
      seen = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    if (pin && !q.lift && d < 3) {
      pin = null;
      toast('You are here.', 2);
      list();
    }
    ui.route(
      d < 4
        ? null
        : {
            far: `${Math.round(d)} m`,
            text: q.lift
              ? `${/stair/i.test(q.by) ? 'Stairs' : 'Lift'} to ${q.lift.toLowerCase()}`
              : q.goal?.far
                ? q.goal.name
                : (pin?.name ?? (track === 'site' ? SITES.find((_, i) => !S.shots.includes(i))?.[2] : PLACES[track]) ?? ''),
            ...(seen
              ? { x: (v.x / 2 + 0.5) * innerWidth, y: (0.5 - v.y / 2) * innerHeight }
              : { behind: -wrap(Math.atan2(q.x - P.x, q.z - P.z) - yaw) }),
          },
    );
  } else ui.route(null);
  if ((mapT -= dt) < 0) {
    mapT = 0.06;
    drawMap(q?.goal);
  }
  document.documentElement.style.setProperty('--tired', clamp((22 - S.energy) / 22, 0, 1).toFixed(2));
  chat(dt);
}

function size() {
  pic.size();
}
addEventListener('resize', () => {
  size();
  dirty = true;
});
size();
let dirty = true,
  titleOn = true,
  last = performance.now(),
  lightT = 0,
  lampT = 0,
  folkT = 0;
/** Stuck: he pushes in several directions and gets nowhere. Then a button offers the way out; the pause menu has it all the time. */
const STUCK = { t: 0, x: 0, z: 0, n: 0, dirs: [], help: 0 };
function stuck(dt) {
  STUCK.help = Math.max(0, STUCK.help - dt);
  if ((STUCK.t += dt) < 0.6) return;
  STUCK.t = 0;
  const push =
      Math.hypot(stick.x, stick.y) > 0.4 ||
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((k) => keys.has(k)),
    went = Math.hypot(P.x - STUCK.x, P.z - STUCK.z);
  STUCK.x = P.x;
  STUCK.z = P.z;
  if (went > 0.45) {
    STUCK.n = 0;
    STUCK.dirs = [];
    if (Math.hypot(P.x - STUCK.hx, P.z - STUCK.hz) > 3) STUCK.help = 0;
  } else if (push && !drill.on && !hands?.seat && FALL.stun <= 0) {
    STUCK.n++;
    if (!STUCK.dirs.some((a) => Math.abs(wrap(a - P.h)) < 0.7)) STUCK.dirs.push(P.h);
    if (STUCK.n > 4 && STUCK.dirs.length > 1) {
      STUCK.help = 14;
      STUCK.hx = P.x;
      STUCK.hz = P.z;
    }
  }
}
/** To the nearest lift door on this level, else on the ground, else home: from there one can get everywhere. */
async function getOut() {
  let best = null,
    bd = 1e9;
  for (const l of ctx.lifts)
    for (const q of l.stops) {
      const d = Math.hypot(q.x - P.x, q.z - P.z) + (Math.abs(q.y - P.y) < 1.5 ? 0 : 400 + Math.abs(q.y - P.y));
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
  await fade(() => {
    unlimp();
    if (best) {
      P.x = best.x;
      P.y = best.y;
      P.z = best.z;
      P.h = yaw = best.h ?? P.h;
    } else home();
    P.v = 0;
    P.air = false;
    vy = 0;
    FALL.on = false;
    at.set(P.x, P.y + 1.6, P.z);
    lampT = lightT = 0;
    Object.assign(STUCK, { n: 0, help: 0, dirs: [], x: P.x, z: P.z });
  });
  toast('Out you come. You are at the nearest lift.', 3.5);
}
/** Safety net: somebody could not see himself. Once a second: are his bones real numbers, is he in the scene, was he drawn although the camera sees him? If not, he is built again. __leme.why keeps the reason. */
const SEEN = { t: 0, n: 0, was: -1, miss: 0, why: [] };
function seen(dt) {
  if ((SEEN.t += dt) < 0.7) return;
  SEEN.t = 0;
  let why = null,
    mesh = null;
  leme.g.traverse((o) => {
    if (o.isMesh) mesh ??= o;
    if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.x + o.quaternion.w + o.scale.x))
      why = 'broken numbers in ' + (o.name || o.type);
  });
  if (![P.x, P.y, P.z, P.h].every(Number.isFinite)) {
    why = 'lost position';
    home();
    P.v = 0;
  }
  if (!mesh && leme.ready !== false) why ??= 'no body';
  if (mesh && !mesh.userData.counted) {
    mesh.userData.counted = true;
    const f = mesh.onAfterRender;
    mesh.onAfterRender = function (...q) {
      SEEN.n++;
      f?.apply(this, q);
    };
    SEEN.was = -1;
  }
  const should = !window.__skip && mode === 'walk' && leme.g.visible && mesh && camera.position.distanceTo(leme.g.position) < 8;
  if (should && SEEN.was === SEEN.n) {
    if (++SEEN.miss > 1) why ??= `not drawn (mesh ${mesh.visible}, in scene ${!!leme.g.parent}, layer ${mesh.layers.mask})`;
  } else SEEN.miss = 0;
  SEEN.was = SEEN.n;
  if (why) {
    SEEN.miss = 0;
    SEEN.why.push(why);
    console.warn('Leme was invisible:', why);
    if (SEEN.why.length < 6)
      try {
        wear(S.outfit ?? 'leme');
      } catch (e) {
        console.error(e);
      }
  }
}
let fpsN = 0,
  fpsT = 0,
  fpsE = null;
const capOf = () => OPT.fps || (touch ? 60 : 0) /* no phone needs 120: that is heat */,
  meter = (now) => {
    if (!OPT.meter) {
      fpsE?.remove();
      fpsE = null;
      return;
    }
    if (!fpsE) {
      fpsE = ui.el('div', { id: 'fps' });
      document.body.append(fpsE);
      fpsT = now;
      fpsN = 0;
    }
    fpsN++;
    if (now - fpsT > 500) {
      fpsE.textContent = `${Math.round((fpsN * 1000) / (now - fpsT))} fps`;
      fpsT = now;
      fpsN = 0;
    }
  };
function frame(now) {
  inFrame = true;
  try {
    frame1(now);
  } finally {
    inFrame = false;
  }
}
function frame1(now) {
  {
    const cap = capOf();
    if (cap && now >= last && now - last < 1000 / cap - 4) return;
  }
  meter(now);
  const raw = (now - last) / 1000;
  if (raw < 0) last = now;
  if (!(raw > 0)) return;
  /* some browsers give two frames the same time: 0 / 0 would break the body for good */ const dt = Math.min(0.05, raw);
  last = now;
  U.time.value += dt;
  if (!drill.on) music();
  if (stage) {
    stage.update(dt);
    const e = renderer.toneMappingExposure;
    renderer.toneMappingExposure = 1;
    renderer.render(stage.scene, stage.camera);
    renderer.toneMappingExposure = e;
    return;
  }
  if (!titleOn && (mode === 'game' || mode === 'menu') && !dirty && !feat?.live) return;
  dirty = mode === 'walk'; // behind a mini-game or a sheet the picture stands still: that saves battery
  if (mode === 'walk') {
    {
      const w = Math.min(raw, 0.25),
        n = Math.max(1, Math.ceil(w / 0.05));
      for (let i = 0; i < n && mode === 'walk'; i++) walk(w / n);
    }
    feat?.tick(dt);
    seen(dt);
    stuck(dt);
  }
  if (mode !== 'game') others(feat?.still ? 0 : dt);
  feat?.frame(dt);
  if (!titleOn) hands?.update(dt);
  if ((lightT -= dt) < 0) {
    lightT = low ? 1 : 0.5;
    light(titleOn ? 17.6 : S.min / 60);
    feat?.light(S.min / 60, dt);
  }
  view(dt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (mode === 'walk') hud(dt);
  sky.position.x = camera.position.x > 900 ? 2000 : 0;
  const roofed = !titleOn && ctx.ceilAt(P.x, P.z, P.y) < P.y + 7;
  pic.cull(camera.position.x, titleOn ? 1e4 : P.y, camera.position.z, roofed);
  if ((lampT -= dt) < 0) {
    lampT = 0.35;
    ctx.light(P.x, P.y, P.z, 1 - ctx.night);
  }
  pic.frame({
    x: titleOn ? 2 : P.x + Math.sin(yaw) * 9,
    y: titleOn ? 0 : P.y,
    z: titleOn ? -14 : P.z + Math.cos(yaw) * 9,
    roof: roofed,
    dt,
    wide: titleOn,
  });
  if (!window.__skip) drawAll();
  feat?.drawn();
  if (mode === 'walk') pic.tune(raw);
  pic.idle();
}
hands?.start({
  api,
  P,
  canvas,
  camera,
  wake,
  audio: () => ({ ac, out, mute: S.mute }),
  yaw: () => yaw,
  mode: () => mode,
  busy: () => busy,
  act: () => act,
  hour: () => S.min / 60,
  folk: () => folk,
  vibrate: (n) => touch && navigator.vibrate?.(n),
  hitPerson: (f, v) => {
    if (f.o.kid) return;
    if (v > 4.2) {
      const d = Math.hypot(f.x - P.x, f.z - P.z) || 1;
      f.push = [((f.x - P.x) / d) * v * 0.6, 1.6, ((f.z - P.z) / d) * v * 0.6];
    }
    react(
      f,
      v > 4.2 ? 'fall' : f.p.sit ? 'angry' : 'startled',
      pick(v > 6 ? ['OI!', 'My face!', 'Aiyo, who threw that?'] : ['Eh!', 'Who threw that?', 'Careful leh.', 'Is this for crit?']),
      v > 6 ? 2.4 : 1.3,
    );
    f.angry = (f.angry ?? 0) + 1;
    sfx('bad');
  },
  slip: () => {
    emote = 'fall';
    emoteT = 1.3;
    P.v *= 0.4;
    toast(pick(['Wet floor. Your own wet floor.', 'You slip. Three people saw.', 'Gravity: 1. You: 0.']));
    fx({ sanity: -2 });
  },
});
try {
  feat = await (
    await import('./feat.js')
  ).attach(
    (ctx.env = {
      get S() {
        return S;
      },
      set S(v) {
        S = v;
        api.S = v;
      },
      get mode() {
        return mode;
      },
      set mode(v) {
        mode = v;
        document.documentElement.dataset.mode = v;
        dirty = true;
      },
      get busy() {
        return busy;
      },
      get yaw() {
        return yaw;
      },
      get leme() {
        return leme;
      },
      get titleOn() {
        return titleOn;
      },
      relight: () => {
        lightT = 0;
      },
      sky,
      P,
      T,
      PLAN,
      ctx,
      ui,
      api,
      folk,
      scene,
      camera,
      canvas,
      renderer,
      pic,
      sun,
      hemi,
      low,
      gather: () => gather(),
      get rest() {
        return rest;
      },
      wear: (id) => wear(id),
      flop: (v, s) => flop(v, s),
      emote: (e, s) => {
        emote = e;
        emoteT = s;
      },
      WEEK,
      TASK,
      person,
      paperModel,
      marks: [beam, ring],
      photo: false,
      fx: (o) => fx(o),
      pass,
      react,
      sfx,
      toast,
      clock,
      board,
      pickOne,
      bars,
      fade,
      home,
      showModel,
      fresh,
      save,
      list,
      today,
      isDone,
      where,
      bigMap,
      letGo,
      phone,
      tone,
      noise,
      sound: () => ({ ac, out, tone, noise }),
      money: (v) => (v % 1 ? v.toFixed(2) : String(v)),
      track: (k) => {
        track = k;
      },
      setPin: (q) => {
        pin = q;
        list();
      },
      nextTask: () => ({ t: pin?.name ?? TASK[track ?? 'sleep'].t, s: pin?.sub ?? taskRow(track ?? 'sleep').sub }),
      five: (f) => {
        emote = 'highfive';
        emoteT = 1.1;
        react(f, f.p?.sit ? f.o.pose : 'highfive', pick(['Aye!', 'Clean.', 'Missed. Again!']));
        sfx('drop');
      },
    }),
  );
} catch (e) {
  console.error('feat:', e.stack ?? e);
}
showModel();
list();
envAt = -9;
light(17.6);
pic.fetch();
pic.warm();
ui.loading(null);
picture(true);
renderer.setAnimationLoop(frame);
{
  let wl = null;
  const stay = async () => {
    if (touch && !document.hidden && (!wl || wl.released))
      try {
        wl = await navigator.wakeLock?.request('screen');
      } catch {
        /* battery saver says no */
      }
  };
  addEventListener('pointerup', stay);
  document.addEventListener('visibilitychange', stay);
}
document.documentElement.dataset.mode = 'title';
function begin() {
  wake();
  sfx('good');
  titleOn = false;
  mode = 'walk';
  document.documentElement.dataset.mode = mode;
  $('#title').hidden = true;
  home();
  if (S.at?.[0] > 900 && !PLACE.dhsBack) S.at = null;
  if (S.at) {
    [P.x, P.y, P.z, P.h] = S.at;
    yaw = P.h;
  }
  at.set(P.x, P.y + 1.6, P.z);
  lightT = 0;
  toast(
    S.week === 1 && S.day === 0 && S.min < 500
      ? touch
        ? 'Follow the orange sign. It leads to what is next.'
        : 'WASD to walk, drag to look, E to do things. Follow the orange sign.'
      : `${WEEK[S.day][0]}: ${WEEK[S.day][1]}.`,
    7,
  );
}
const face = () => {
  $('#start').textContent = had ? `Continue ${WEEK[S.day][0]}, week ${S.week}` : 'Start Monday';
  $('#week').replaceWith(Object.assign(ui.weekBoard(WEEK, had ? S.day : 0), { id: 'week' }));
  $('#anew').hidden = !had;
};
face();
$('#start').onclick = async () => {
  if (feat && !had && !S.level) {
    $('#title').hidden = true;
    await feat.choose();
  }
  begin();
};
$('#anew').onclick = async () => {
  if (!(await sure())) return;
  S = { ...fresh(), outfit: S.outfit, level: S.level };
  $('#title').hidden = true;
  await feat?.choose();
  track = null;
  showModel();
  list();
  save();
  begin();
};
$('#title').dataset.ready = 1;
$('#wearB').onclick = async () => {
  $('#title').hidden = true;
  await wardrobe();
  $('#title').hidden = false;
};
// the other rooms, one after the other, with a pause between them so that walking stays smooth
ctx.late = async (f) => {
  await rest;
  await f();
  pic.adopt();
  gather();
  pic.fetch();
  pic.hush(2);
  lampT = lightT = 0;
};
const rest = (async () => {
  const shown = [];
  /* each room comes into the picture when its shaders are ready, and the next one is built meanwhile */ for (const m of LATER) {
    await new Promise((r) => setTimeout(r, titleOn ? 60 : 450));
    const H = (held = new Set());
    holds.add(H);
    try {
      await make(m);
    } finally {
      held = null;
    }
    pic.adopt(m !== LATER.at(-1));
    /* into the picture bit by bit: each thing's numbers go to the graphics card when it is first drawn, and that takes time too */ shown.push(
      ready(H)
        .catch(() => 0)
        .then(async () => {
          let n = 0;
          for (const o of [...H]) {
            H.delete(o);
            o.traverse((q) => {
              n += q.geometry?.attributes?.position?.count ?? 0;
            });
            if (n > (low ? 30000 : 120000)) {
              n = 0;
              await nextFrame();
            }
          }
          holds.delete(H);
          lampT = lightT = 0;
        }),
    );
    gather();
    pic.hush(1.5);
  }
  await Promise.all(shown);
  if (LATER.length) {
    built = true;
    pic.adopt();
    showModel();
    list();
    pic.fetch();
    lampT = lightT = 0;
  }
})();
// the graphics card can go away (phone calls, sleep, too many tabs): keep everything, start again where one stood
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  renderer.setAnimationLoop(null);
  letGo();
  keep();
  let q = {};
  try {
    q = JSON.parse(sessionStorage.getItem('leme-lost')) ?? {};
  } catch {
    /* fine */
  }
  const often = Date.now() - (q.t ?? 0) < 20000;
  toast(
    often
      ? 'The graphics card gave up twice. Your week is saved: close some other tabs and reload.'
      : 'The picture went away for a moment. Coming right back.',
    60,
  );
  if (often) return;
  try {
    sessionStorage.setItem('leme-lost', JSON.stringify({ t: Date.now(), back: !titleOn }));
  } catch {
    /* fine */
  }
  const again = () => location.reload();
  canvas.addEventListener('webglcontextrestored', again, { once: true });
  setTimeout(again, 2500);
});
{
  let q = null;
  try {
    q = JSON.parse(sessionStorage.getItem('leme-lost'));
    if (q?.back) sessionStorage.setItem('leme-lost', JSON.stringify({ t: q.t }));
  } catch {
    /* fine */
  }
  if (q?.back && had) setTimeout(begin);
}
const Q = new URLSearchParams(location.search);
window.__leme = {
  tick: (t) => frame(t),
  begin,
  get why() {
    return SEEN.why;
  },
  rest,
  get feat() {
    return feat;
  },
  get next() {
    return next;
  },
  weather: (id) => feat?.weather?.(id),
  act2: (id) => {
    act = { id };
    return doAct();
  },
  get built() {
    return built;
  },
  pic,
  draw: () => pic.draw(),
  hands,
  get audio() {
    return { ac, out };
  },
  get yaw() {
    return yaw;
  },
  get pitch() {
    return pitch;
  },
  get leme() {
    return leme;
  },
  ui,
  menu,
  options,
  howTo,
  bigMap,
  night,
  finals,
  phone,
  line,
  toast,
  fold,
  jump,
  wave,
  react,
  folk,
  get mode() {
    return mode;
  },
  get stick() {
    return stick;
  },
  set track(k) {
    track = k;
    list();
  },
  wear,
  wardrobe,
  get S() {
    return S;
  },
  P,
  way,
  area,
  dance,
  get leme() {
    return leme;
  },
  setTrack: (k) => {
    track = k;
  },
  mg,
  c,
  light,
  list,
  ctx,
  scene,
  camera,
  renderer,
  broken,
  api,
  go: (x, y, z, h) => {
    P.x = x;
    P.y = y;
    P.z = z;
    at.set(x, y + 1.6, z);
    if (h !== undefined) P.h = yaw = h;
  },
  look: (y, p) => {
    yaw = y;
    pitch = p ?? pitch;
    dragT = -99;
  },
  get act() {
    return act;
  },
  get info() {
    return renderer.info.render;
  },
  set hour(h) {
    S.min = h * 60;
    lightT = 0;
  },
  drill,
  train,
  stop: () => renderer.setAnimationLoop(null),
  run: () => renderer.setAnimationLoop(frame),
  /** One picture from a free camera. */ shot: (p, t, fov = 55, hour) => {
    renderer.setAnimationLoop(null);
    if (hour !== undefined) {
      S.min = hour * 60;
    }
    light(S.min / 60);
    camera.fov = fov;
    camera.aspect = innerWidth / innerHeight;
    camera.position.set(...p);
    sky.position.x = p[0] > 900 ? 2000 : 0;
    camera.lookAt(...t);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const y = Q.has('all') ? 0 : p[1] - 1.6;
    const under = ctx.ceilAt(p[0], p[2], y) < y + 7;
    pic.cull(p[0], y, p[2], under);
    ctx.light(p[0], y, p[2], 1 - ctx.night, true);
    P.x = p[0];
    P.y = p[1] - 1.6;
    P.z = p[2];
    folkT = 0;
    const m = mode;
    mode = 'shot';
    others(0.03);
    others(0.03);
    mode = m;
    leme.g.visible = false;
    hands?.settle();
    hands?.cull(p[0], y, p[2]);
    tick(0.6);
    for (let i = 0; i < 4; i++)
      pic.frame({ x: p[0] + (t[0] - p[0]) * 0.3, y, z: p[2] + (t[2] - p[2]) * 0.3, roof: under, dt: 0.1, wide: p[1] > 25, now: true });
    pic.draw();
    return { ...renderer.info.render, took: ctx.took, broken };
  },
};
if (Q.has('play')) begin();
