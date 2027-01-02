// window.__leme: for tests and for the browser console. Never for the game itself.
import * as mg from '../games/games.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { renderer, scene, camera, ctx, sky, pic } from './stage.js';
import { broken } from './loading.js';
import { light } from './light.js';
import { wear, wardrobe, P } from './leme.js';
import { folk } from './nearby.js';
import { stick } from './input.js';
import { toast, list, fold } from './hud.js';
import { area, way } from './find.js';
import { react, jump } from './falls.js';
import { drill, train, dance } from './emotes.js';
import { wave, phone, doAct, c, line, api } from './talk.js';
import { night, finals } from './tasks.js';
import { menu, howTo, options } from './menu.js';
import { bigMap } from './map.js';
import { tick, others } from './people.js';
import { SEEN, frame } from './frame.js';
import { begin, rest } from './start.js';

{
  let q = null;
  try {
    q = JSON.parse(sessionStorage.getItem('leme-lost'));
    if (q?.back) sessionStorage.setItem('leme-lost', JSON.stringify({ t: q.t }));
  } catch {
    /* fine */
  }
  if (q?.back && M.had) setTimeout(begin);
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
    return M.feat;
  },
  get next() {
    return M.next;
  },
  weather: (id) => M.feat?.weather?.(id),
  act2: (id) => {
    M.act = { id };
    return doAct();
  },
  get built() {
    return M.built;
  },
  pic,
  draw: () => pic.draw(),
  hands: M.hands,
  get audio() {
    return { ac: M.ac, out: M.out };
  },
  get yaw() {
    return M.yaw;
  },
  get pitch() {
    return M.pitch;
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
    return M.mode;
  },
  get stick() {
    return stick;
  },
  set track(k) {
    M.track = k;
    list();
  },
  wear,
  wardrobe,
  get S() {
    return M.S;
  },
  P,
  way,
  area,
  dance,
  get leme() {
    return M.leme;
  },
  setTrack: (k) => {
    M.track = k;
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
    M.at.set(x, y + 1.6, z);
    if (h !== undefined) P.h = M.yaw = h;
  },
  look: (y, p) => {
    M.yaw = y;
    M.pitch = p ?? M.pitch;
    M.dragT = -99;
  },
  get act() {
    return M.act;
  },
  get info() {
    return renderer.info.render;
  },
  set hour(h) {
    M.S.min = h * 60;
    M.lightT = 0;
  },
  drill,
  train,
  stop: () => renderer.setAnimationLoop(null),
  run: () => renderer.setAnimationLoop(frame),
  /** One picture from a free camera. */ shot: (p, t, fov = 55, hour) => {
    renderer.setAnimationLoop(null);
    if (hour !== undefined) {
      M.S.min = hour * 60;
    }
    light(M.S.min / 60);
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
    M.folkT = 0;
    const m = M.mode;
    M.mode = 'shot';
    others(0.03);
    others(0.03);
    M.mode = m;
    M.leme.g.visible = false;
    M.hands?.settle();
    M.hands?.cull(p[0], y, p[2]);
    tick(0.6);
    for (let i = 0; i < 4; i++)
      pic.frame({ x: p[0] + (t[0] - p[0]) * 0.3, y, z: p[2] + (t[2] - p[2]) * 0.3, roof: under, dt: 0.1, wide: p[1] > 25, now: true });
    pic.draw();
    return { ...renderer.info.render, took: ctx.took, broken };
  },
};
if (Q.has('play')) begin();

Object.assign(hub, { Q }); // for files that come earlier
