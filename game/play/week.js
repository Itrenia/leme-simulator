// The save, the settings, the tasks of each day and what counts towards them.
import * as T from '../engine/three.module.min.js';
import { TIER, LOW } from '../engine/kit.js';
import * as PLAN from '../engine/plan.js';
import * as PEOPLE from '../body/people.js';
import * as ui from '../engine/ui.js';
import { M } from './state.js';

const { person, cat, paperModel } = PEOPLE;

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
M.S = fresh();
M.had = false;
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && o.best) {
    M.S = { ...M.S, ...o };
    for (const [k, v] of Object.entries(fresh())) M.S[k] ??= v;
    if (![0, 1, 2, 3, 4].includes(M.S.day)) M.S.day = 0;
    M.had = true;
  }
} catch {
  /* no storage here: play without */
}
if (M.S.mute) {
  M.S.mute = false;
  OPT.sound = 0;
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(M.S));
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
M.feat = null;
/* feat.js: phone, friends, jobs, weather, photos, balance */ M.track = null;
const today = () => WEEK[M.S.day][2],
  isDone = (id) => !!M.S.done[id];

export { person, cat, paperModel, $, V, damp, wrap, pick, touch, OPT, gfx, low, fresh, save, TASK, WEEK, SITES, today, isDone };
