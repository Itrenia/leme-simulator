// The big map and the little one.
import * as PLAN from '../engine/plan.js';
import * as ui from '../engine/ui.js';
import './menu.js';
import { M, hub } from './state.js';
import { TASK, today, isDone } from './week.js';
import { ctx, PLACE } from './stage.js';
import { P } from './leme.js';
import { keys } from './input.js';
import { el, HOUSE, where, PLACES, taskRow, tileOf, list } from './hud.js';
import { target } from './find.js';
import { board } from './tasks.js';

/** The plan of the campus, north up, with today's places. Picking one lets the orange sign lead there. */
async function bigMap() {
  if (M.busy || M.mode !== 'walk') return;
  keys.clear();
  M.feat?.on('map');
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
  marks.push(...(F ? [] : (M.feat?.marks(pos) ?? [])), pos(me, P.x, P.z));
  const more = M.feat?.mapTab(() => s.close('go'));
  const now = today().map((id) =>
      ui.row(TASK[id].t, {
        ...taskRow(id),
        done: isDone(id),
        current: !M.pin && id === M.track,
        on: () => {
          M.track = id;
          M.pin = null;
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
          current: M.pin?.name === q.name,
          on: () => {
            M.pin = q;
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
  mapC.rotate(M.yaw - Math.PI);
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
    mapC.rotate(Math.PI - M.yaw);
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

export { bigMap, drawMap };
Object.assign(hub, { bigMap }); // for files that come earlier
