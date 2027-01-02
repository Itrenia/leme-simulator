// The bar at the top, the task card, toasts, fading.
import { clamp } from '../engine/kit.js';
import * as PLAN from '../engine/plan.js';
import * as ui from '../engine/ui.js';
import './input.js';
import { M } from './state.js';
import { $, touch, TASK, WEEK, today, isDone } from './week.js';
import { ctx, PLACE } from './stage.js';
import { sfx } from './sound.js';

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
M.pin = null;
const taskRow = (k) => {
    const w = where(PLACE[k]);
    return {
      lead: isDone(k) ? tileOf(ui.icon('check')) : w ? ui.tile(w.b) : tileOf(ui.icon(k === 'site' ? 'camera' : 'tree')),
      sub: k === 'site' ? `${M.S.shots.length} of 3 taken` : k === 'cat' ? 'Anywhere on campus' : (w?.t ?? ''),
    };
  },
  tileOf = (n) => {
    const t = ui.tile('');
    t.append(n);
    return t;
  };
function list() {
  el.day.textContent = `${WEEK[M.S.day][0]}, week ${M.S.week}`;
  if (!M.track || isDone(M.track)) M.track = today().find((k) => !isDone(k)) ?? 'sleep';
  el.list.replaceChildren(
    ...today().map((k) =>
      ui.row(TASK[k].t, {
        ...taskRow(k),
        done: isDone(k),
        current: !M.pin && k === M.track,
        on: () => {
          M.track = k;
          M.pin = null;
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
    q = shut ? (M.pin ? { lead: tileOf(ui.icon('here')), sub: M.pin.sub } : taskRow(M.track)) : null;
  $('#next').replaceChildren(
    ...(shut
      ? [q.lead, ui.el('span', { class: 'u-rt' }, ui.el('b', {}, M.pin?.name ?? TASK[M.track].t), ui.el('small', {}, q.sub))]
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
  o = M.feat?.fx(o) ?? o;
  if (o.energy) ui.delta(el.en, o.energy);
  if (o.sanity) ui.delta(el.sa, o.sanity);
  M.S.energy = clamp(M.S.energy + (o.energy ?? 0), 0, 100);
  M.S.sanity = clamp(M.S.sanity + (o.sanity ?? 0), 0, 100);
  M.S.cash = Math.max(0, Math.round((M.S.cash + (o.cash ?? 0)) * 100) / 100);
}
function pass(min, tired = true) {
  M.S.min += min;
  if (tired) M.S.energy = clamp(M.S.energy - min / 11, 0, 100);
}
const fade = async (f) => {
  el.black.classList.add('on');
  await new Promise((r) => setTimeout(r, 330));
  await f?.();
  el.black.classList.remove('on');
};

export { el, setT, setE, setS, setC, clock, toast, HOUSE, where, PLACES, taskRow, tileOf, list, fold, fx, pass, fade };
