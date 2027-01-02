// Hooks up hands and features, the title, and the rooms that are built later.
import * as T from '../engine/three.module.min.js';
import * as PLAN from '../engine/plan.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { person, paperModel, $, pick, touch, low, fresh, save, TASK, WEEK, today, isDone } from './week.js';
import { canvas, renderer, scene, camera, ctx, PLACE, sky, hemi, sun, pic } from './stage.js';
import { LATER, nextFrame, holds, ready, make } from './loading.js';
import { light } from './light.js';
import { wear, wardrobe, P, showModel, home } from './leme.js';
import { folk, gather, beam, ring } from './nearby.js';
import { wake, tone, noise, sfx } from './sound.js';
import { letGo } from './input.js';
import { clock, toast, where, taskRow, list, fx, pass, fade } from './hud.js';
import { react } from './falls.js';
import { flop } from './touch.js';
import { phone, api } from './talk.js';
import { board, pickOne, bars } from './tasks.js';
import { sure, picture } from './menu.js';
import { bigMap } from './map.js';
import { frame } from './frame.js';

M.hands?.start({
  api,
  P,
  canvas,
  camera,
  wake,
  audio: () => ({ ac: M.ac, out: M.out, mute: M.S.mute }),
  yaw: () => M.yaw,
  mode: () => M.mode,
  busy: () => M.busy,
  act: () => M.act,
  hour: () => M.S.min / 60,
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
    M.emote = 'fall';
    M.emoteT = 1.3;
    P.v *= 0.4;
    toast(pick(['Wet floor. Your own wet floor.', 'You slip. Three people saw.', 'Gravity: 1. You: 0.']));
    fx({ sanity: -2 });
  },
});
try {
  M.feat = await (
    await import('../features/feat.js')
  ).attach(
    (ctx.env = {
      get S() {
        return M.S;
      },
      set S(v) {
        M.S = v;
        api.S = v;
      },
      get mode() {
        return M.mode;
      },
      set mode(v) {
        M.mode = v;
        document.documentElement.dataset.mode = v;
        M.dirty = true;
      },
      get busy() {
        return M.busy;
      },
      get yaw() {
        return M.yaw;
      },
      get leme() {
        return M.leme;
      },
      get titleOn() {
        return M.titleOn;
      },
      relight: () => {
        M.lightT = 0;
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
        M.emote = e;
        M.emoteT = s;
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
      sound: () => ({ ac: M.ac, out: M.out, tone, noise }),
      money: (v) => (v % 1 ? v.toFixed(2) : String(v)),
      track: (k) => {
        M.track = k;
      },
      setPin: (q) => {
        M.pin = q;
        list();
      },
      nextTask: () => ({ t: M.pin?.name ?? TASK[M.track ?? 'sleep'].t, s: M.pin?.sub ?? taskRow(M.track ?? 'sleep').sub }),
      five: (f) => {
        M.emote = 'highfive';
        M.emoteT = 1.1;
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
M.envAt = -9;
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
  M.titleOn = false;
  M.mode = 'walk';
  document.documentElement.dataset.mode = M.mode;
  $('#title').hidden = true;
  home();
  if (M.S.at?.[0] > 900 && !PLACE.dhsBack) M.S.at = null;
  if (M.S.at) {
    [P.x, P.y, P.z, P.h] = M.S.at;
    M.yaw = P.h;
  }
  M.at.set(P.x, P.y + 1.6, P.z);
  M.lightT = 0;
  toast(
    M.S.week === 1 && M.S.day === 0 && M.S.min < 500
      ? touch
        ? 'Follow the orange sign. It leads to what is next.'
        : 'WASD to walk, drag to look, E to do things. Follow the orange sign.'
      : `${WEEK[M.S.day][0]}: ${WEEK[M.S.day][1]}.`,
    7,
  );
}
const face = () => {
  $('#start').textContent = M.had ? `Continue ${WEEK[M.S.day][0]}, week ${M.S.week}` : 'Start Monday';
  $('#week').replaceWith(Object.assign(ui.weekBoard(WEEK, M.had ? M.S.day : 0), { id: 'week' }));
  $('#anew').hidden = !M.had;
};
face();
$('#start').onclick = async () => {
  if (M.feat && !M.had && !M.S.level) {
    $('#title').hidden = true;
    await M.feat.choose();
  }
  begin();
};
$('#anew').onclick = async () => {
  if (!(await sure())) return;
  M.S = { ...fresh(), outfit: M.S.outfit, look: M.S.look, room: M.S.room, level: M.S.level, f: { box: M.S.f?.box, mates: M.S.f?.mates } };
  $('#title').hidden = true;
  await M.feat?.choose();
  M.track = null;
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
  M.lampT = M.lightT = 0;
};
const rest = (async () => {
  const shown = [];
  /* each room comes into the picture when its shaders are ready, and the next one is built meanwhile */ for (const m of LATER) {
    await new Promise((r) => setTimeout(r, M.titleOn ? 60 : 450));
    const H = (M.held = new Set());
    holds.add(H);
    M.upTo = ctx.updates.length;
    try {
      await make(m);
    } finally {
      M.held = null;
      M.upTo = undefined;
    }
    await pic.presort(H, ctx.breath);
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
          M.lampT = M.lightT = 0;
        }),
    );
    gather();
    pic.hush(1.5);
  }
  await Promise.all(shown);
  if (LATER.length) {
    M.built = true;
    pic.adopt();
    showModel();
    list();
    pic.fetch();
    M.lampT = M.lightT = 0;
  }
})();
// the graphics card can go away (phone calls, sleep, too many tabs): keep everything, start again where one stood
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  renderer.setAnimationLoop(null);
  letGo();
  M.keep();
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
    sessionStorage.setItem('leme-lost', JSON.stringify({ t: Date.now(), back: !M.titleOn }));
  } catch {
    /* fine */
  }
  const again = () => location.reload();
  canvas.addEventListener('webglcontextrestored', again, { once: true });
  setTimeout(again, 2500);
});

export { begin, rest };
Object.assign(hub, { rest }); // for files that come earlier
