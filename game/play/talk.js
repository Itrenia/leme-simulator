// Waving, the phone, E, and api: what a talk or a task may do (say, ask, give, pass time).
import { doomscroll } from '../games/reels.js';
import * as ui from '../engine/ui.js';
import './touch.js';
import { M, hub } from './state.js';
import { $, pick, save } from './week.js';
import { ctx } from './stage.js';
import { wardrobe, P } from './leme.js';
import { folk } from './nearby.js';
import { wake, sfx } from './sound.js';
import { keys } from './input.js';
import { clock, toast, fx, pass, fade } from './hud.js';
import { finish } from './find.js';
import { react } from './falls.js';
import { drill } from './emotes.js';
import { decorate } from './room.js';

function wave() {
  if (M.mode !== 'walk' || M.busy) return;
  if (drill.on) return drill.leave();
  wake();
  M.emote = 'wave';
  M.emoteT = 1.5;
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
        if (!i) M.feat?.on('wave', f);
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
  if (M.busy || M.mode !== 'walk' || P.air) return;
  if (drill.on) return drill.leave();
  M.busy = true;
  keys.clear();
  wake();
  M.emote = 'phone';
  M.emoteT = 999;
  M.mode = 'game';
  document.documentElement.dataset.mode = M.mode;
  const h = M.S.min / 60;
  let q;
  const reelz = async () => {
    const r = await doomscroll({ sfx }, M.S, h > 23 || h < 6);
    M.S.reels = (M.S.reels ?? 0) + r.reels;
    return r;
  };
  if (M.feat) {
    try {
      await M.feat.phone({ reelz });
    } finally {
      M.emoteT = 0;
      M.mode = 'walk';
      document.documentElement.dataset.mode = M.mode;
      M.busy = false;
      M.lightT = 0;
      save();
    }
    return;
  }
  try {
    q = await doomscroll({ sfx }, M.S, h > 23 || h < 6);
  } finally {
    M.emoteT = 0;
    M.mode = 'walk';
    document.documentElement.dataset.mode = M.mode;
    M.busy = false;
    M.lightT = 0;
  }
  M.S.reels = (M.S.reels ?? 0) + q.reels;
  save();
  toast(
    q.reels < 4
      ? `${q.reels} ${q.reels === 1 ? 'reel' : 'reels'}. Suspiciously healthy.`
      : q.reels < 14
        ? `${q.reels} reels, ${q.minutes} minutes gone. It is ${clock(M.S.min)}.`
        : `${q.reels} reels. ${Math.floor(q.minutes / 60)} h ${q.minutes % 60} min of your one life. It is ${clock(M.S.min)}.`,
    5,
  );
}
async function doAct() {
  if (drill.on && M.mode === 'walk') return drill.leave();
  if (M.busy || M.mode !== 'walk' || P.air || !M.act || M.act.off) return;
  if (M.act.id === 'game') return ctx.game?.press?.();
  M.busy = true;
  M.feat?.source(M.act);
  try {
    await hub.go(M.act);
  } catch (e) {
    console.error(e);
    toast('That broke. Sorry. Try it again later.');
  } finally {
    M.busy = false;
    M.feat?.source(null);
    if (M.mode === 'game') {
      /* a mini-game crashed: give the campus back */ M.mode = 'walk';
      document.documentElement.dataset.mode = M.mode;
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
    return M.S.outfit ?? 'leme';
  },
  stage: (s) => {
    M.stage = s;
    M.dirty = true;
    document.documentElement.toggleAttribute('data-stage', !!s);
  },
  sfx,
};
const line = async (who, text, answers) => {
  const m = M.mode === 'talk' ? 'walk' : M.mode;
  M.mode = 'talk';
  document.documentElement.dataset.mode = 'talk';
  const r = await ui.speech(who, text, answers);
  sfx('tick');
  M.mode = m;
  document.documentElement.dataset.mode = m;
  return r;
};
const api = {
  S: M.S,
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
    return M.S.min / 60;
  },
  wardrobe: () => wardrobe(),
  room: () => decorate(),
  flag: (k, v) => {
    M.S.flags ??= {};
    if (v !== undefined) {
      M.S.flags[k] = v;
      save();
    }
    return M.S.flags[k];
  },
  /** Runs a mini-game: async (c) => score. c = { stage, sfx }. */ play: async (f) => {
    M.mode = 'game';
    document.documentElement.dataset.mode = M.mode;
    try {
      return await f(c);
    } finally {
      M.mode = 'walk';
      document.documentElement.dataset.mode = M.mode;
    }
  },
};

export { wave, phone, doAct, c, line, api };
Object.assign(hub, { wave, phone, doAct, c }); // for files that come earlier
