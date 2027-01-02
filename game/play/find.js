// What to point the arrow at, which area this is, what E does here, and finishing a task.
import { clamp } from '../engine/kit.js';
import * as PLAN from '../engine/plan.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { save, TASK, SITES, today, isDone } from './week.js';
import { ctx, PLACE } from './stage.js';
import { GUESS } from './loading.js';
import { P } from './leme.js';
import { folk, CATS } from './nearby.js';
import { sfx } from './sound.js';
import { list, fx } from './hud.js';

function target() {
  if (M.pin?.x > 900 && P.x < 900) {
    M.pin = null;
    list();
  }
  if (M.pin && !(ctx.isFar?.(P) && M.pin.x < 900)) return M.pin;
  {
    const a = ctx.away?.(P);
    if (a) return a;
  }
  if (M.track === 'site') {
    const q = SITES.find((_, i) => !M.S.shots.includes(i));
    return q ? { x: q[0], y: 0, z: q[1] } : null;
  }
  if (M.track === 'cat') return [...CATS].sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
  return PLACE[M.track] ?? (GUESS[M.track] ? { x: GUESS[M.track][0], y: GUESS[M.track][1], z: GUESS[M.track][2] } : null);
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
    h = M.S.min / 60,
    D = (x, y, z) => (Math.abs(y - P.y) > 1.4 ? 99 : Math.hypot(P.x - x, P.z - z));
  if (today().includes('site') && !isDone('site'))
    SITES.forEach((q, i) => {
      if (!M.S.shots.includes(i)) see(D(q[0], 0, q[1]) * 0.6, { id: 'shot', i, t: 'Take a site photo' });
    });
  CATS.forEach((c, i) => see(D(c.x, c.y, c.z) + 0.6, { id: 'cat', i, t: TASK.cat.a }));
  for (const k in PLACE) {
    const t = TASK[k];
    if (!t || (k === 'crit' && (M.S.day !== 4 || isDone('crit')))) continue;
    const q = PLACE[k],
      d = D(q.x, q.y, q.z);
    if (d < bd) see(d, h >= t.h[0] && h < t.h[1] ? { id: k, t: t.a } : { id: 'shut', t: t.shut, off: true });
  }
  for (const l of ctx.lifts) for (const s of l.stops) see(D(s.x, s.y, s.z) + 0.05, { id: 'lift', l, s, t: l.name });
  for (const o of ctx.spots) {
    const d = D(...o.at);
    if (d < o.r && d < bd) {
      const w = o.when?.(h, M.S) ?? true;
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
        hub.behind(f, Math.hypot(f.x - P.x, f.z - P.z)) &&
        ((f.x - P.x) * Math.sin(P.h) + (f.z - P.z) * Math.cos(P.h)) / (d || 1) > 0.7
      )
        see(d - 6, { id: 'backpat', f, face: true, t: `Pat ${f.o.name ?? 'them'} on the back` });
    }
  if (!best && hub.STUCK.help > 0) best = { id: 'free', t: 'Stuck? Get me out' };
  return best;
}

async function finish(id, line) {
  const first = !isDone(id) && today().includes(id);
  M.S.done[id] = 1;
  M.feat?.did(id, first);
  if (first) {
    fx({ sanity: 4 });
    sfx('good');
  }
  list();
  save();
  if (line) ui.toast(line, { s: 4.5, icon: first ? 'check' : null });
}
ctx.finish = (id, t) => finish(id, t);

export { target, area, way, findAct, finish };
