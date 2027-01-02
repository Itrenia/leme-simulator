// One picture after the other: the bar, getting unstuck, the checks that Leme is visible, speed, the main loop.
import { U, clamp } from '../engine/kit.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { $, V, wrap, touch, OPT, low, SITES } from './week.js';
import { renderer, camera, ctx, sky, pic } from './stage.js';
import { drawAll } from './loading.js';
import { light } from './light.js';
import { wear, P, unlimp, home } from './leme.js';
import { beam, ring } from './nearby.js';
import { music } from './sound.js';
import { keys, stick } from './input.js';
import { el, setT, setE, setS, setC, clock, toast, PLACES, list, fade } from './hud.js';
import { way, findAct } from './find.js';
import { FALL } from './falls.js';
import { drill } from './emotes.js';
import { ahead } from './touch.js';
import { drawMap } from './map.js';
import { walk } from './walk.js';
import { others, chat } from './people.js';
import { view } from './camera.js';

function hud(dt) {
  setT(clock(M.S.min));
  setE(Math.round(M.S.energy));
  setS(Math.round(M.S.sanity));
  setC('$' + (M.S.cash % 1 ? M.S.cash.toFixed(2) : M.S.cash));
  const n = findAct();
  if (n?.t !== M.act?.t || n?.id !== M.act?.id) {
    el.act.classList.toggle('in', !!n);
    el.act.disabled = !!n?.off;
    if (n) el.act.querySelector('span').textContent = ui.nb(n.t);
  }
  M.act = n;
  {
    const no = !!(ctx.game || M.hands?.held || M.hands?.seat || M.leme.limp || M.next?.on || !ahead(1.9));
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
    if (M.pin && !q.lift && d < 3) {
      M.pin = null;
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
                : (M.pin?.name ?? (M.track === 'site' ? SITES.find((_, i) => !M.S.shots.includes(i))?.[2] : PLACES[M.track]) ?? ''),
            ...(seen
              ? { x: (v.x / 2 + 0.5) * innerWidth, y: (0.5 - v.y / 2) * innerHeight }
              : { behind: -wrap(Math.atan2(q.x - P.x, q.z - P.z) - M.yaw) }),
          },
    );
  } else ui.route(null);
  if ((M.mapT -= dt) < 0) {
    M.mapT = 0.06;
    drawMap(q?.goal);
  }
  document.documentElement.style.setProperty('--tired', clamp((22 - M.S.energy) / 22, 0, 1).toFixed(2));
  chat(dt);
}

function size() {
  pic.size();
}
addEventListener('resize', () => {
  size();
  M.dirty = true;
});
size();
M.dirty = true;
M.titleOn = true;
let last = performance.now();
M.lightT = 0;
M.lampT = 0;
M.folkT = 0;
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
  } else if (push && !drill.on && !M.hands?.seat && FALL.stun <= 0) {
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
      P.h = M.yaw = best.h ?? P.h;
    } else home();
    P.v = 0;
    P.air = false;
    M.vy = 0;
    FALL.on = false;
    M.at.set(P.x, P.y + 1.6, P.z);
    M.lampT = M.lightT = 0;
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
  M.leme.g.traverse((o) => {
    if (o.isMesh) mesh ??= o;
    if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.x + o.quaternion.w + o.scale.x))
      why = 'broken numbers in ' + (o.name || o.type);
  });
  if (![P.x, P.y, P.z, P.h].every(Number.isFinite)) {
    why = 'lost position';
    home();
    P.v = 0;
  }
  if (!mesh && M.leme.ready !== false) why ??= 'no body';
  if (mesh && !mesh.userData.counted) {
    mesh.userData.counted = true;
    const f = mesh.onAfterRender;
    mesh.onAfterRender = function (...q) {
      SEEN.n++;
      f?.apply(this, q);
    };
    SEEN.was = -1;
  }
  const should = !window.__skip && M.mode === 'walk' && M.leme.g.visible && mesh && camera.position.distanceTo(M.leme.g.position) < 8;
  if (should && SEEN.was === SEEN.n) {
    if (++SEEN.miss > 1) why ??= `not drawn (mesh ${mesh.visible}, in scene ${!!M.leme.g.parent}, layer ${mesh.layers.mask})`;
  } else SEEN.miss = 0;
  SEEN.was = SEEN.n;
  if (why) {
    SEEN.miss = 0;
    SEEN.why.push(why);
    console.warn('Leme was invisible:', why);
    if (SEEN.why.length < 6)
      try {
        wear(M.S.outfit ?? 'leme');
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
  M.inFrame = true;
  try {
    frame1(now);
  } finally {
    M.inFrame = false;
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
  if (M.stage) {
    M.stage.update(dt);
    const e = renderer.toneMappingExposure;
    renderer.toneMappingExposure = 1;
    renderer.render(M.stage.scene, M.stage.camera);
    renderer.toneMappingExposure = e;
    return;
  }
  if (!M.titleOn && (M.mode === 'game' || M.mode === 'menu') && !M.dirty && !M.decor && !M.feat?.live) return;
  M.dirty = M.mode === 'walk'; // behind a mini-game or a sheet the picture stands still: that saves battery
  if (M.mode === 'walk') {
    {
      const w = Math.min(raw, 0.25),
        n = Math.max(1, Math.ceil(w / 0.05), Math.ceil((P.v * w) / 0.28)); // short steps: nobody runs through a wall
      for (let i = 0; i < n && M.mode === 'walk'; i++) walk(w / n);
    }
    M.feat?.tick(dt);
    seen(dt);
    stuck(dt);
  }
  if (M.mode !== 'game') others(M.feat?.still ? 0 : dt);
  M.feat?.frame(dt);
  if (!M.titleOn) M.hands?.update(dt);
  if ((M.lightT -= dt) < 0) {
    M.lightT = low ? 1 : 0.5;
    light(M.titleOn ? 17.6 : M.S.min / 60);
    M.feat?.light(M.S.min / 60, dt);
  }
  view(dt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (M.mode === 'walk') hud(dt);
  sky.position.x = camera.position.x > 900 ? 2000 : 0;
  const roofed = !M.titleOn && ctx.ceilAt(P.x, P.z, P.y) < P.y + 7;
  pic.cull(camera.position.x, M.titleOn ? 1e4 : P.y, camera.position.z, roofed);
  if ((M.lampT -= dt) < 0) {
    M.lampT = 0.35;
    ctx.light(P.x, P.y, P.z, 1 - ctx.night);
  }
  pic.frame({
    x: M.titleOn ? 2 : P.x + Math.sin(M.yaw) * 9,
    y: M.titleOn ? 0 : P.y,
    z: M.titleOn ? -14 : P.z + Math.cos(M.yaw) * 9,
    roof: roofed,
    dt,
    wide: M.titleOn,
  });
  if (!window.__skip) drawAll();
  M.feat?.drawn();
  if (M.mode === 'walk') pic.tune(raw);
  pic.idle();
}

export { SEEN, frame };
Object.assign(hub, { STUCK, getOut, capOf }); // for files that come earlier
