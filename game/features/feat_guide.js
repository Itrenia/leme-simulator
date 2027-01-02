// "Everything you can do": all features in chapters, with a tick for what one has tried. One thing at a time can be followed: the line under the day plate says how, the orange sign leads there, and when it is done the next one comes.
// A new game starts with the first chapter. What there is: guide_list.js. Kept in S.f.guide: d = done, c = what one follows.
import { M } from '../play/state.js';
import { wardrobe } from '../play/leme.js';
import { decorate } from '../play/room.js';
import { howTo } from '../play/menu.js';
import { TASK } from '../play/week.js';
import { drill } from '../play/emotes.js';
import { CATS } from '../play/nearby.js';
import { CHAPTERS } from './guide_list.js';
export const part = { kind: 'feature', order: 150 };
const ALL = CHAPTERS.flatMap((c) => c.items.map((k) => Object.assign(k, { in: c })));

export default function (G) {
  const { env, F } = G,
    { ctx, ui, P } = env,
    get = (id) => ALL.find((k) => k.id === id),
    mine = () => (F().guide ??= { d: {} }),
    is = (k) => !!mine().d[k.id],
    how = (k) => (Array.isArray(k.how) ? k.how[ui.touch ? 1 : 0] : k.how),
    hour = () => env.S.min / 60,
    far = () => P.x > 900,
    starts = (a, b) => typeof a === 'string' && a.startsWith(b);
  // ---- what has happened since one came
  const c = {
    n: (q) => F().n[q] ?? 0,
    get S() {
      return env.S;
    },
    get f() {
      return F();
    },
    near: (x, z, r) => Math.hypot(P.x - x, P.z - z) < r,
    get live() {
      return !!G.together?.live;
    },
    went: 0,
    turned: 0,
    v: 0,
    pose: new Set(),
  };
  const acts = new Set(),
    used = (k) =>
      [...acts].some((a) =>
        a.id === 'spot'
          ? k.spot && (a.o.id === k.spot || starts(a.o.text, k.spot))
          : a.id === 'talk'
            ? k.person && starts(a.f.o.name, k.person)
            : k.place === a.id,
      ) ||
      (!!k.thing && things.has(k.thing));
  const things = new Set();
  let px = P.x,
    pz = P.z,
    yaw = 0,
    held = null,
    ok = null,
    pin = null, // the name of the sign that this put up
    offered = false;
  function watch(dt) {
    const d = Math.hypot(P.x - px, P.z - pz),
      L = env.leme,
      H = ctx.hands;
    px = P.x;
    pz = P.z;
    if (d < 1.5) c.went += d;
    c.turned += Math.min(0.5, Math.abs(env.yaw - yaw));
    yaw = env.yaw;
    c.v = d < 3 && dt > 0 && !ctx.game ? Math.max(c.v * (1 - dt * 2), P.v) : 0;
    if (L?.pose) c.pose.add(L.pose);
    if (L?.limp) c.limp = true;
    if (L?.flat) c.flat = true;
    if ((L?.duck ?? 0) > 0.6) c.duck = true;
    if (drill.part === 'loop') c.plank = true;
    if (ctx.bikes?.on) c.bike = true;
    if (H?.seat) c.sits = true;
    const h = H?.held;
    if (h) things.add(h.o.name);
    if (H?.grab) things.add(H.grab.h?.o.name);
    if (H?.last) things.add(H.last.o.name);
    if (H?.seat?.o) things.add(H.seat.o.name);
    c.held = h?.o.name ?? null;
    if (held && !h && held.body && Math.hypot(held.body.v?.x ?? 0, held.body.v?.y ?? 0, held.body.v?.z ?? 0) > 2) c.threw = true;
    held = h ?? null;
    if (!c.card && document.activeElement?.closest?.('#card')) c.card = true;
  }
  document.getElementById('card')?.addEventListener('click', (e) => {
    if (!e.target.closest('#goal')) c.card = true;
  });

  // ---- where something is, now
  const point = (q, name) => q && { x: q[0], y: q[1], z: q[2], h: q[3], name };
  function where(k) {
    const here = (x) => x > 900 === (k.far === 'dhs');
    if (k.place === 'cat') return near(k);
    let q = null;
    if (k.spot) {
      const s = ctx.spots
        .filter((o) => (o.id === k.spot || starts(o.text, k.spot)) && o.at[1] > -5 && here(o.at[0]))
        .sort((a, b) => dist(a.at) - dist(b.at))[0];
      if (s) q = s.at;
    }
    if (k.at) q = k.at;
    if (!q && k.place && ctx.places[k.place]) {
      const p = ctx.places[k.place];
      q = [p.x, p.y, p.z, p.h];
    }
    if (!q && k.person) {
      const L = ctx.people.filter(
        (o) =>
          here(o.at[0]) && o.at[1] > -5 && !o.kid && (k.person === 'Somebody' ? !o.crowd && o.pose === 'stand' : starts(o.name, k.person)),
      );
      const on = L.filter((o) => hour() >= o.hours[0] && hour() < o.hours[1]).sort((a, b) => dist(a.at) - dist(b.at))[0];
      const o = on ?? L[0];
      if (o) {
        const a = o.body ? [o.body.x, o.body.y, o.body.z, o.body.h] : [...o.at, o.h ?? 0],
          s = k.id === 'pat' ? -1 : 1; // in front of them, or behind
        q = [a[0] + Math.sin(a[3]) * s, a[1], a[2] + Math.cos(a[3]) * s, s > 0 ? a[3] + Math.PI : a[3]];
      }
    }
    if (!q && k.thing) {
      for (const h of ctx.hands?.all ?? []) {
        const p = h.o.name === k.thing && (h.body?.p ?? h.c);
        if (p && p.x > -400 && (!q || dist([p.x, p.y, p.z]) < dist(q))) q = [p.x, Math.max(0, p.y - 0.4), p.z];
      }
    }
    return point(q, k.t);
  }
  const dist = (a) => Math.hypot(a[0] - P.x, a[2] - P.z) + Math.abs(a[1] - P.y) * 3,
    near = (k) => {
      const q = [...CATS].sort((a, b) => dist([a.x, a.y, a.z]) - dist([b.x, b.y, b.z]))[0];
      return q ? { x: q.x + 0.8, y: q.y, z: q.z, h: -1.57, name: k.t } : null;
    };
  /** Why it does not work right now, or ''. */
  function shut(k) {
    const h = hour(),
      t = TASK[k.place];
    if (k.place === 'crit' && env.S.day !== 4) return 'The crit is on Friday.';
    if (t?.h && (h < t.h[0] || h >= t.h[1])) return t.shut ?? '';
    const s = k.spot && ctx.spots.find((o) => o.id === k.spot || starts(o.text, k.spot)),
      w = s?.when?.(h, env.S);
    if (typeof w === 'string') return w;
    if (k.person && k.person !== 'Somebody') {
      const L = ctx.people.filter((o) => starts(o.name, k.person) && o.hours[1] < 90);
      if (L.length && !L.some((o) => h >= o.hours[0] && h < o.hours[1]))
        return `Not here right now. Around from ${env.clock(L[0].hours[0] * 60)} to ${env.clock(L[0].hours[1] * 60)}.`;
    }
    return '';
  }

  // ---- following one
  function follow(k, say = true, sign = true) {
    mine().c = k?.id ?? null;
    if (k) {
      const q = far() === (k.far === 'dhs') ? where(k) : null;
      c.went = c.turned = c.v = 0;
      if (M.pin && M.pin.name === pin) env.setPin(null);
      pin = null;
      if (sign && q && k.in.id !== 'first') env.setPin({ x: q.x, y: q.y, z: q.z, name: (pin = k.t), sub: env.where(q)?.t ?? 'Outside' });
      if (say) G.say(how(k), { s: 6, icon: k.i });
    } else if (M.pin && M.pin.name === pin) env.setPin(null);
    env.save();
    G.goal?.();
  }
  const after = (k) => {
    const L = k.in.items,
      i = L.indexOf(k);
    return [...L.slice(i + 1), ...L.slice(0, i)].find((q) => !is(q)) ?? null;
  };
  function done(k) {
    const g = mine();
    if (g.d[k.id]) return;
    g.d[k.id] = 1;
    if (g.c !== k.id) return;
    env.sfx('good');
    const next = after(k);
    ok = { t: k.t, till: performance.now() + 2200 };
    if (next) follow(next, k.in.id !== 'first');
    else {
      follow(null);
      const tried = `${ALL.filter(is).length} of ${ALL.length}`;
      if (k.in.id === 'first' && !F().goalsOff) {
        F().goalsOff = true;
        G.pay({ sanity: 5, cash: 5, why: 'Welcome tea fund' });
        G.say('That is all you need. $5 from the welcome tea fund. The rest is in the menu: Everything you can do.', {
          s: 7,
          icon: 'check',
        });
      } else G.say(`${k.in.name}: all done. ${tried} things tried.`, { s: 5, icon: 'star' });
    }
  }
  function check() {
    for (const k of ALL) {
      if (is(k)) continue;
      c.used = used(k);
      let y = false;
      try {
        y = k.test ? k.test(c) : c.used;
      } catch {
        /* something that is not built yet */
      }
      if (y) done(k);
    }
    acts.clear();
    things.clear();
    c.talked = c.patted = c.threw = false;
  }

  // ---- the pages
  async function take(k) {
    if (ctx.game || ctx.bikes?.on) return G.say('Finish what you are doing first.');
    if (k.far === 'dhs' && !far()) {
      follow(k, false);
      return travel();
    }
    await env.fade(async () => {
      await env.rest;
      const q = where(k);
      if (!q) return;
      if (ctx.hands?.seat) ctx.hands.stand(true);
      ctx.leaveGuest?.();
      ctx.warp(q);
      c.went = 0;
    });
    px = P.x;
    pz = P.z;
    follow(k, true, false);
  }
  async function travel() {
    M.busy = true;
    env.api.S = env.S;
    if (drill.on) drill.leave();
    try {
      await ctx.visit(env.api);
    } catch (e) {
      console.error(e);
    }
    M.busy = false;
    const k = get(mine().c);
    if (k) follow(k);
  }
  const OPEN = {
    wear: wardrobe,
    room: decorate,
    sky: () => M.feat.weatherSheet(),
    level: () => M.feat.choose(),
    mates: () => G.together.sheet(),
    phone: () => env.phone(),
  };
  const count = (L) => `${L.filter(is).length} of ${L.length}`;
  async function one(k) {
    const q = where(k),
      away = far() !== (k.far === 'dhs'),
      no = away && k.far !== 'dhs' ? 'You are at Dunman High. Take the train back first.' : shut(k),
      b = (t, v, kind) => ui.button(t, { value: v, kind }),
      foot = k.open
        ? [b('Back', 'back'), b('Open it', 'open', 'main')]
        : k.far === 'dhs' && away
          ? [b('Back', 'back'), b('Take the train there', 'take', 'main')]
          : away
            ? [b('Back', 'back')]
            : q && k.in.id !== 'first'
              ? [b('Walk there', 'walk'), b('Take me there', 'take', 'main')]
              : [b('Back', 'back'), b('Try it', 'walk', 'main')];
    const r = await env.board({
      title: k.t,
      sub: is(k) ? 'Done' : k.in.name,
      body: [
        ui.el('p', {}, how(k)),
        no ? ui.el('p', { class: 'u-note' }, no) : null,
        q && !away ? ui.el('p', { class: 'u-note' }, env.where(q)?.t ?? 'Outside') : null,
        is(k) ? null : ui.button('Tick it off', { on: (e) => (done(k), (e.currentTarget.disabled = true)) }),
      ].filter(Boolean),
      foot,
    });
    if (r === 'back') return chapter(k.in);
    if (r === 'walk') return follow(k);
    if (r === 'take') return take(k);
    if (r === 'open') {
      if (k.open && !k.test) done(k);
      return OPEN[k.open]();
    }
  }
  async function chapter(h) {
    let s;
    const r = await env.board({
      title: h.name,
      sub: `${count(h.items)} tried`,
      open: (q) => (s = q),
      body: ui.list(
        h.items.map((k) =>
          ui.row(k.t, {
            sub: how(k),
            lead: is(k) ? 'check' : k.i,
            current: mine().c === k.id,
            end: 'next',
            on: () => s.close(k),
          }),
        ),
      ),
      foot: [ui.button('All chapters', { value: 'back' }), ui.button('Show me one by one', { value: 'tour', kind: 'main' })],
    });
    if (r === 'back') return sheet();
    if (r === 'tour') return one(h.items.find((k) => !is(k)) ?? h.items[0]);
    if (r?.id) return one(r);
  }
  async function sheet() {
    let s;
    const now = get(mine().c);
    const r = await env.board({
      title: 'Everything you can do',
      sub: `${count(ALL)} tried`,
      open: (q) => (s = q),
      wide: true,
      body: [
        ui.list(
          [
            now ? ui.row(`Now: ${now.t}`, { sub: how(now), lead: now.i, current: true, end: 'next', on: () => s.close(now) }) : null,
            ui.row(ui.touch ? 'Stick and buttons' : 'Keys', {
              sub: 'All controls on one page',
              lead: 'hand',
              end: 'next',
              on: () => s.close('keys'),
            }),
          ].filter(Boolean),
        ),
        ui.list(
          CHAPTERS.map((h) =>
            ui.row(h.name, {
              sub: count(h.items),
              lead: h.items.every(is) ? 'check' : h.i,
              end: 'next',
              on: () => s.close(h),
            }),
          ),
          { cols: 2 },
        ),
      ],
      foot: [now ? ui.button('Stop the tour', { value: 'stop' }) : null, ui.button('Back to campus', { value: 'ok', kind: 'main' })].filter(
        Boolean,
      ),
    });
    if (r === 'stop') {
      F().goalsOff = true;
      follow(null);
    } else if (r === 'keys') {
      await howTo();
      return sheet();
    } else if (r?.items) return chapter(r);
    else if (r?.id) return one(r);
  }

  G.guide = {
    sheet,
    one,
    take,
    where,
    get,
    all: ALL,
    sub: () => `${count(ALL)} tried`,
    /** The line under the day plate. */ line() {
      if (ok && performance.now() < ok.till) return { i: 'check', t: ok.t, s: 'Done' };
      const k = get(mine().c);
      return k && { i: k.i, t: k.in.id === 'first' ? `${k.t}: ${how(k).split('. ')[0]}` : k.t, s: count(k.in.items) };
    },
    tap() {
      const k = get(mine().c);
      return k ? one(k) : sheet();
    },
  };
  return {
    tick: watch,
    on(e, a) {
      if (e !== 'act') return;
      acts.add(a);
      if (a.id === 'talk') c.talked = true;
      if (a.id === 'backpat') c.patted = true;
    },
    slow() {
      if (env.mode !== 'walk') return;
      if (!offered) {
        offered = true;
        // somebody new begins with the first chapter; who was in the middle of the old list goes on here
        if (!F().goalsOff && mine().c === undefined && env.S.week === 1) follow(ALL[0], false);
      }
      check();
    },
  };
}
