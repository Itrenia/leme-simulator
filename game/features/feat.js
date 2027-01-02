// Features and balance: one door for main.js. attach(env) gives back the hooks main.js calls. Every part sits in its own feat_*.js file; if one fails, the others still run.
// Saved in S.f (see blank()). Old saves simply get it on the first visit.
import { FEATURE } from '../index.js';
import * as R from './feat_rules.js';
import { FOLK } from './feat_folk.js';
import { STICKERS, GOALS } from './feat_stickers.js';
const { cl, pick } = R;
const blank = () => ({
  v: 1,
  stamp: -1,
  fr: {},
  msg: { th: {}, seen: {}, unread: {}, open: {} },
  notes: [],
  book: { n: {}, sum: 0 },
  umb: { have: false, at: null, lent: null },
  carry: {},
  n: {},
  st: {},
  title: '',
  goals: {},
  goalsOff: false,
  shift: null,
  strikes: 0,
  worked: 0,
  quest: null,
  soaked: 0,
  log: [],
  ends: [],
});
export async function attach(env) {
  const { ctx, ui, P, WEEK, TASK } = env,
    F = () => {
      const S = env.S,
        f = (S.f ??= blank());
      if (f.v !== 1 || !f.msg) S.f = { ...blank(), ...f, v: 1, msg: { ...blank().msg, ...f.msg } };
      return S.f;
    },
    L = () => R.level(env.S),
    stamp = () => env.S.week * 10 + env.S.day,
    hour = () => env.S.min / 60;
  {
    // the roommate moved out (2 Jan 2027): what an older save still knows about him
    const f = F();
    delete f.fr.darren;
    delete f.egg;
    for (const k of ['th', 'unread']) delete f.msg[k]?.room;
    if (f.quest?.id === 'darren') f.quest = null;
  }
  const G = { env, F, L, R, stamp, hour, on: {}, tags: {} },
    parts = [];
  let src = null,
    act = Date.now() % 1e9,
    mat = 1,
    worn = 1,
    lastMin = null,
    slowT = 0;
  /** Runs once the player walks and nobody talks. soon = also before that, at the first chance. */ const queue = [];
  G.later = (f, soon) => queue.push({ f, soon });
  const count = (k, n = 1) => {
    const f = F();
    f.n[k] = (f.n[k] ?? 0) + n;
    return f.n[k];
  };
  G.count = count;
  // Pop-ups. say = the answer to what one just did: at once, or as soon as the dialog is gone. tell = news that nobody asked for: at most one in two minutes of play, never over a dialog.
  const free = () => env.mode === 'walk' && !env.busy,
    GAP = 120,
    said = [],
    news = [];
  let calm = 100,
    since = 99;
  G.pop = {
    get calm() {
      return calm;
    },
    GAP,
    news,
    shown: [],
  };
  const show = (t, o) => {
    since = 0;
    ui.toast(t, o);
    G.pop.shown.push(t);
    if (G.pop.shown.length > 40) G.pop.shown.shift();
  };
  G.say = (t, o) => {
    if (free() || env.mode === 'photo' || env.titleOn) return show(t, o);
    if (!said.some((q) => q[0] === t)) said.push([t, o]);
    if (said.length > 2) said.shift();
  };
  /** o.key: a newer one with the same key takes its place. o.ok: still true when its turn comes? */ G.tell = (t, o = {}) => {
    const i = news.findIndex((q) => q[0] === t || (o.key && q[1].key === o.key));
    if (i >= 0) news.splice(i, 1);
    news.push([t, o, 0]);
    if (news.length > 4) news.shift();
  };
  const pops = (dt) => {
    calm += dt;
    since += dt;
    if (!free()) return;
    if (said.length && since > 1.2) {
      show(...said.shift());
      return;
    }
    for (let i = news.length - 1; i >= 0; i--) if ((news[i][2] += dt) > 240 || (news[i][1].ok && !news[i][1].ok())) news.splice(i, 1);
    if (news.length && calm >= GAP && since > 6) {
      const [t, o] = news.shift();
      calm = 0;
      if (o.sound) env.sfx(o.sound);
      show(typeof t === 'function' ? t() : t, o);
    }
  };
  G.note = (who, text) => {
    const f = F();
    if (!f.notes.some((q) => q.t === text)) {
      f.notes.unshift({ w: who, t: text, d: stamp() });
      f.notes.length = Math.min(f.notes.length, 60);
    }
  };
  const label = (k) =>
      k === 'w'
        ? 'On campus'
        : k.startsWith('t:')
          ? k.slice(2).split(',')[0]
          : k.startsWith('s:')
            ? (ctx.spots.find((q) => (q.id ?? q.text) === k.slice(2))?.text ?? 'On campus')
            : (TASK[k]?.t ?? 'On campus'),
    book$ = (c, t) => {
      const f = F();
      (f.led ??= []).unshift({ c: +c.toFixed(2), t: t ?? 'Transfer' });
      f.led.length = Math.min(f.led.length, 24);
    };
  /** Money, mood and energy that are earned, not found: no limit on them. */
  G.pay = (o) => {
    src = '!';
    env.fx(o);
    src = null;
  };
  /** Things still open that count for the grade today, and what was left behind on the days before. */
  const GRADED = ['lecture', 'site', 'laser', 'build', 'print', 'crit'],
    B = () => env.S.best;
  G.owed = () => {
    const S = env.S,
      open = env.today().filter((k) => GRADED.includes(k) && !env.isDone(k)).length,
      b = B();
    return open + (S.day > 1 && !b.laser ? 0.6 : 0) + (S.day > 1 && !b.model ? 1 : 0) + (S.day > 3 && !b.panels ? 1 : 0);
  };

  const hooks = {
    G,
    get level() {
      return L();
    },
    /** Where the next change of mood or energy comes from: the same comfort counts once a day. null = from the hands or the world. */
    source(q) {
      act++;
      src = q
        ? q.id === 'spot'
          ? 's:' + (q.o.id ?? q.o.text)
          : q.id === 'talk'
            ? 't:' + (q.f.o.name ?? q.f.i)
            : q.id === 'cat'
              ? 'cat'
              : q.id
        : null;
    },
    fx(o) {
      if (src === '!' || !o) {
        if (o?.cash) book$(o.cash, o.why);
        return o;
      }
      const f = F(),
        k = src ?? 'w',
        q = { ...o };
      if (q.sanity > 0)
        q.sanity = R.comfort(
          f.book,
          k === 'w' ? `w:${Math.round(q.sanity * 2)}:${Math.round(P.x / 12)},${Math.round(P.z / 12)},${Math.round(P.y / 4)}` : k,
          q.sanity,
          L(),
          k === 'w' ? null : act,
        );
      if (q.energy > 1) q.energy *= R.again(f.book, `${k}:${Math.round(q.energy)}`);
      if (q.cash > 0) {
        const c = `c:${k}:${Math.round(q.cash)}`,
          n = (f.book.n[c] = (f.book.n[c] ?? 0) + 1);
        if (n > 1) q.cash = 0;
      }
      if (q.cash < -0.9 && ctx.outfit?.canteen?.() < 1 && G.near('kopi', 34)) {
        const off = -q.cash * (1 - ctx.outfit.canteen());
        q.cash = Math.round((q.cash + off) * 20) / 20;
        setTimeout(() => G.say(`School uniform price: $${off.toFixed(2)} less.`, 2.6), 900);
      }
      if (q.cash) book$(q.cash, label(k));
      return q;
    },
    /** Before a task: what is it made of, and does one have the money? false = not now. */
    async before(id) {
      const S = env.S;
      mat = 1;
      worn = R.focus(S.energy, S.sanity);
      if (id === 'kopi' && env.isDone('kopi')) G.say('Uncle Lim pays only for the first round of the day.', 4);
      const M = R.MATERIAL[id];
      if (!M) return true;
      const c = R.cost(S, id),
        poor = S.cash < c;
      const r = await env.pickOne(
        env.TASK[id].t,
        [
          [`Buy ${M.name}`, 'buy', { sub: poor ? `$${c}. You have $${env.money(S.cash)}` : `$${c}`, lead: 'wallet', disabled: poor }],
          [M.free, 'free', { sub: 'Costs nothing and looks like it', lead: 'restart' }],
        ],
        {
          sub:
            worn > 0.93
              ? 'Steady hands today'
              : worn > 0.8
                ? 'A bit tired. It will show a little'
                : 'Your hands shake. Sleep or food would help',
        },
      );
      if (!r) return false;
      if (r === 'buy') {
        G.pay({ cash: -c, why: M.name[0].toUpperCase() + M.name.slice(1) });
        count('spent', c);
      } else {
        mat = M.worth;
        count('scrap');
      }
      return true;
    },
    /** What a mini-game is worth after tired hands, cheap paper and the clock. */
    result(id, r) {
      if (r === null || r === undefined) return r;
      let k = id === 'kopi' ? 1 : worn * (id === 'build' ? 1 : mat);
      if (id === 'lecture') {
        const late = hour() - 10;
        if (late > 0.2) {
          k *= cl(1 - late * 0.22, 0.4, 1);
          G.say('You slip in at the back. The good part was at ten.', 4);
        }
      }
      const v = cl(r * k);
      if (r - v > 0.12)
        setTimeout(
          () =>
            G.say(
              mat < 1 && id !== 'lecture' ? 'Cheap material. It shows.' : worn < 0.85 ? 'Tired work. It shows.' : 'Late. It shows.',
              3.5,
            ),
          300,
        );
      return v;
    },
    model: (stack) => cl(R.modelFrom(stack * worn, B().laser) * (mat < 1 ? 0.8 : 1)),
    /** For games.js: how the jury counts, and who sits behind it. */
    crit() {
      const S = env.S,
        b = { ...B() },
        H = G.friends?.crit() ?? { hints: [], add: {}, bonus: 0, lines: [] };
      for (const k in H.add) b[k] = cl((b[k] ?? 0) + H.add[k]);
      if (F().advice) H.bonus += 0.02;
      const late = cl((hour() - 15) / 1.5, 0, 2);
      if (late > 0)
        G.say(late > 1.2 ? 'The jury has not eaten. You can hear it.' : 'You are late. The jury looks at the clock, then at you.', 4);
      return { ...R.critRules({ B: b, L: L(), face: S.energy, late, bonus: H.bonus }), hints: H.hints, help: H.lines };
    },
    did(id, first) {
      count('did:' + id);
      const f = F();
      if (id === 'lunch') f.ate = stamp();
      if (id === 'laser' || id === 'print' || id === 'build') G.weather?.carry(id);
      if (first && GRADED.includes(id)) f.owedCalm = 1;
    },
    /** weather('monsoon') sets it, weather() says what is chosen: auto, clear, cloudy, hot, light, monsoon. */ weather: (id) =>
      G.weather?.set(id),
    weatherNow: () => G.weather?.now() ?? { i: 'sun', n: 'Auto' },
    weatherSheet: () => G.weather?.sheet(),
    get together() {
      return G.together;
    },
    get live() {
      return !!G.weather?.live;
    },
    night: (fell) => night(fell),
    choose: () => choose(),
    /** While walking, every frame. */
    tick(dt) {
      const S = env.S,
        f = F();
      pops(dt);
      if (f.stamp !== stamp()) newDay(f);
      if (lastMin === null || S.min < lastMin) lastMin = S.min;
      const m = S.min - lastMin;
      lastMin = S.min;
      if (m > 0 && m < 400) {
        const d =
          ((ctx.outfit?.drain?.() ?? 1) * R.drain({ L: L(), day: S.day, h: hour(), owed: G.owed(), energy: S.energy, wet: f.soaked }) * m) /
          60;
        S.sanity = cl(S.sanity - d, 0, 100);
        f.lost = (f.lost ?? 0) + d;
      }
      for (const p of parts) p.tick?.(dt);
      if ((slowT -= dt) < 0) {
        slowT = 0.5;
        while (queue.length && env.mode === 'walk' && !env.busy) {
          const q = queue.shift();
          try {
            const r = q.f();
            if (r?.catch) {
              r.catch((e) => console.error('feat:', e));
              break;
            }
          } catch (e) {
            console.error('feat:', e);
          }
        }
        goals();
        stickers();
        for (const p of parts) p.slow?.(0.5);
      }
    },
    /** Every drawn frame, also in photo mode. */
    frame(dt) {
      for (const p of parts) p.frame?.(dt);
    },
    view: (dt) => parts.some((p) => p.view?.(dt)),
    drawn() {
      for (const p of parts) p.drawn?.();
    },
    get still() {
      return parts.some((p) => p.still?.());
    },
    light(h, d) {
      for (const p of parts) p.light?.(h, d);
    },
    figure(me, dt) {
      for (const p of parts) p.figure?.(me, dt);
    },
    talk: async (f) => !!(await G.friends?.talk(f)),
    phone: (o) => G.phone.open(o),
    marks: (pos) => G.friends?.marks(pos) ?? [],
    mapTab: (close) => G.friends?.mapTab(close) ?? null,
    on(e, a) {
      if (['jump', 'wave', 'dance', 'bump', 'five', 'photo', 'fall', 'phone'].includes(e)) count(e);
      for (const p of parts) p.on?.(e, a);
      if (e === 'dance') {
        const f = F();
        f.danced = [...new Set([...(f.danced ?? []), a])];
        if (G.weather?.raining && G.weather.open(P)) count('dancerain');
        if (PLACE('book', 24)) count('dancebook');
      }
      if (e === 'fall' && a > 7.5) count('dive');
    },
  };
  const PLACE = (id, r) => {
    const q = ctx.places[id];
    return !!q && Math.abs(q.y - P.y) < 1.5 && Math.hypot(q.x - P.x, q.z - P.z) < r;
  };
  G.near = PLACE;
  G.hooks = hooks;

  // ---- how hard it is
  async function choose() {
    const S = env.S;
    const r = await env.pickOne(
      'How hard should the week be?',
      Object.entries(R.LEVELS).map(([k, q]) => [q.name, k, { sub: q.note, pressed: k === (S.level ?? 'studio') }]),
      { sub: 'You can change this later in the menu' },
    );
    if (r) {
      const was = S.level;
      S.level = r;
      if (S.week === 1 && S.day === 0 && S.min < 500 && (was ?? 'studio') !== r) S.cash = R.LEVELS[r].start;
      env.save();
      G.hud?.();
    }
    return r;
  }

  // ---- night, morning, Friday
  function newDay(f) {
    const S = env.S;
    f.stamp = stamp();
    f.book = { n: {}, sum: 0 };
    f.reelsToday = 0;
    f.reels0 = S.reels ?? 0;
    f.falls0 = S.falls ?? 0;
    f.lost = 0;
    lastMin = S.min;
    for (const p of parts) p.day?.();
  }
  async function night(fell) {
    const S = env.S,
      f = F(),
      D = env.today().filter((k) => k !== 'sleep'),
      did = D.filter(env.isDone).length,
      left = D.filter((k) => GRADED.includes(k) && !env.isDone(k));
    if (!fell && S.min < 17 * 60 && did < D.length) {
      const r = await env.board({
        title: 'Sleep already?',
        body: ui.el(
          'p',
          {},
          `It is ${env.clock(S.min)} and ${D.length - did} ${D.length - did === 1 ? 'thing is' : 'things are'} left on the list.`,
        ),
        foot: [ui.button('Sleep anyway', { value: 'yes' }), ui.button('Stay up', { kind: 'main', value: 'no' })],
      });
      if (r !== 'yes') return;
    }
    if (S.day === 4) return finals();
    let extra = 0;
    if (f.carry.model && !fell && env.isDone('build') && S.min < 25.5 * 60) {
      const r = await env.pickOne('The model is on your desk', [
        ['Fix the edges before bed', 'fix', { sub: 'One hour less sleep, a better model', lead: 'hand' }],
        ['Lights off', 'off', { sub: 'It is fine. It is fine', lead: 'bed' }],
      ]);
      if (r === 'fix') {
        extra = 60;
        const b = B();
        b.model = cl(b.model + 0.07);
        if (f.carry.model) f.carry.model.base = b.model;
      }
    }
    S.at = null;
    env.setPin(null);
    const Z = R.sleep(S.min + extra, fell),
      pay = L().pay,
      miss = left.length;
    await env.fade(env.home);
    const b = B();
    if (fell) count('fell');
    if (S.min > 25 * 60) count('late');
    if (!f.log.some((q) => q.w === S.week && q.d === S.day))
      f.log.push({
        w: S.week,
        d: S.day,
        e: Math.round(S.energy),
        s: Math.round(S.sanity),
        c: +S.cash.toFixed(2),
        h: +Z.hrs.toFixed(1),
        done: did,
        of: D.length,
      });
    f.log = f.log.slice(-30);
    await env.board({
      title: fell ? 'You fell asleep on the spot' : `${WEEK[S.day][0]} done`,
      sub: `${did} of ${D.length} tasks`,
      close: false,
      body: [
        ui.el(
          'p',
          {},
          Z.hrs < 5
            ? `${Z.hrs.toFixed(1)} hours of sleep. The body keeps the score.`
            : Z.hrs < 7
              ? `${Z.hrs.toFixed(1)} hours of sleep. It will do.`
              : `${Z.hrs.toFixed(1)} hours of sleep. Suspicious.`,
        ),
        env.bars([
          ['Notes and site', R.homework(b)],
          ['Laser cutting', b.laser],
          ['Model', b.model],
          ['Panels', b.panels],
        ]),
        miss
          ? ui.el(
              'p',
              { class: 'u-note' },
              `Not done today: ${left.map((k) => TASK[k].t.toLowerCase()).join(', ')}. It comes with you to tomorrow, on your mind.`,
            )
          : ui.el('p', { class: 'u-note' }, 'These decide how the jury greets you on Friday. You can redo any of them.'),
      ],
      foot: [ui.button(`Wake up on ${WEEK[S.day + 1][0]}`, { kind: 'main', value: 'ok' })],
    });
    S.day++;
    S.min = Z.wake;
    S.energy = Z.energy;
    S.sanity = cl(S.sanity + Z.sanity - miss * 3 * L().drain, 8, 100);
    G.pay({ cash: pay, why: 'Allowance' });
    S.done = {};
    S.shots = [];
    env.track(null);
    newDay(f);
    env.list();
    env.save();
    G.say(
      `${WEEK[S.day][0]}: ${WEEK[S.day][1]}. $${pay} allowance.${Z.late ? ` You slept through the alarm: ${env.clock(S.min)}.` : ''}`,
      5,
    );
  }
  async function finals() {
    const S = env.S,
      f = F(),
      b = B(),
      came = S.crit !== undefined,
      crit = S.crit ?? 0,
      s = R.total(b, crit),
      g = R.grade(s, L(), came),
      pals = G.friends?.good() ?? [],
      end = R.ending({ good: g.good, pass: g.pass, friends: pals.length + (f.prata ? 1 : 0), sanity: S.sanity }),
      E = R.ENDINGS[end];
    if (!f.log.some((q) => q.w === S.week && q.d === 4)) {
      S.grades.push(g.mark);
      f.ends.push(end);
      count('end:' + end);
      count('grade:' + g.mark);
      f.log.push({
        w: S.week,
        d: 4,
        e: Math.round(S.energy),
        s: Math.round(S.sanity),
        c: +S.cash.toFixed(2),
        crit: +crit.toFixed(2),
        total: +s.toFixed(3),
        mark: g.mark,
        end,
        level: S.level ?? 'studio',
        best: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, +v.toFixed(2)])),
      });
    }
    await env.board({
      title: `Week ${S.week} grade`,
      sub: L().name,
      close: false,
      body: [
        ui.el('div', { class: 'u-grade' }, ui.tile(g.mark, 'grade'), ui.el('p', {}, g.text)),
        env.bars([
          ['Crit', crit],
          ['Model', b.model],
          ['Panels', b.panels],
          ['Notes and site', R.homework(b)],
        ]),
        ui.el('p', { class: 'u-note' }, `Two thirds is the work, one third is how you stood there. Grades so far: ${S.grades.join(', ')}.`),
      ],
      foot: [ui.button('And then', { kind: 'main', value: 'ok' })],
    });
    let shown = false;
    try {
      if (G.endings) {
        await G.endings(end, E, pals);
        shown = true;
      }
    } catch (e) {
      console.error('ending:', e);
    }
    if (!shown)
      await env.board({
        title: E.name,
        close: false,
        body: ui.el('p', {}, pick(E.text)),
        foot: [ui.button(`Start week ${S.week + 1}`, { kind: 'main', value: 'ok' })],
      });
    const keep = {};
    for (const k of ['outfit', 'stef', 'falls', 'dance', 'reels', 'people', 'cats', 'grades', 'level', 'flags', 'taste', 'f'])
      if (S[k] !== undefined) keep[k] = S[k];
    const N = {
      ...env.fresh(),
      ...keep,
      week: S.week + 1,
      cash: +(S.cash * 0.5 + L().start * 0.6).toFixed(2),
      sanity: cl(S.sanity * 0.4 + (end === 'crash' ? 40 : end === 'people' ? 58 : 50), 35, 90),
      energy: 88,
    };
    f.carry = {};
    f.quest = null;
    f.shift = null;
    f.strikes = 0;
    f.advice = 0;
    f.prata = 0;
    f.soaked = 0;
    for (const k in f.msg.seen) if (f.msg.seen[k] !== 'ever') delete f.msg.seen[k];
    env.S = N;
    env.track(null);
    newDay(f);
    env.home();
    env.showModel();
    env.list();
    env.save();
    G.say('Monday again. New brief, new you.', 4);
  }

  // ---- the first ten minutes: one small thing to try at a time, under the day plate
  let row = null,
    ok = null;
  /* what was just done, shown in the same line instead of a pop-up */ const goalNode = () => {
    if (row) return row;
    row = ui.el('button', {
      id: 'goal',
      type: 'button',
      hidden: true,
      onclick: () => (ctx.guide?.line() ? ctx.guide.sheet() : F().goalsOff || G.status?.() ? env.phone() : goalSheet()),
    });
    document.getElementById('card')?.append(row);
    return row;
  };
  function goals() {
    const f = F(),
      n = goalNode(),
      W = ctx.guide?.line() ?? G.status?.();
    if (W) {
      const k = W.t + W.s;
      if (n.dataset.k !== k) {
        n.dataset.k = k;
        n.replaceChildren(ui.icon(W.i), ui.el('span', {}, ui.el('b', {}, W.t)), ui.el('small', {}, W.s));
      }
      n.hidden = false;
    }
    if (f.goalsOff) {
      if (!W) n.hidden = true;
      return;
    }
    const S = env.S;
    for (const g of GOALS)
      if (!f.goals[g.id] && g.test({ f, S, P, hands: ctx.hands })) {
        f.goals[g.id] = 1;
        env.sfx('good');
        ok = { t: g.done, till: performance.now() + 4500 };
        env.save();
      }
    const left = GOALS.filter((g) => !f.goals[g.id]);
    if (!left.length) {
      f.goalsOff = true;
      n.hidden = !W;
      G.pay({ sanity: 5, cash: 5, why: 'Welcome tea fund' });
      G.say('You know how everything works. $5 from the welcome tea fund.', 5);
      env.save();
      return;
    }
    if (W) return;
    if (ok && performance.now() < ok.till) {
      if (n.dataset.k !== ok.t) {
        n.dataset.k = ok.t;
        n.replaceChildren(ui.icon('check'), ui.el('span', {}, ui.el('b', {}, ok.t)));
      }
      n.hidden = false;
      return;
    }
    const g = left[0],
      k = `${g.id}${left.length}`;
    if (n.dataset.k !== k) {
      n.dataset.k = k;
      n.replaceChildren(
        ui.icon(g.icon),
        ui.el('span', {}, ui.el('b', {}, g.t), ui.touch ? null : ui.key(g.key)),
        ui.el('small', {}, `${GOALS.length - left.length} of ${GOALS.length}`),
      );
    }
    n.hidden = false;
  }
  const goalSheet = async () => {
    if (env.busy) return;
    const f = F(),
      r = await env.board({
        title: 'Try these first',
        sub: `${GOALS.filter((g) => f.goals[g.id]).length} of ${GOALS.length} done`,
        body: ui.list(
          GOALS.map((g) =>
            ui.row(g.t, { still: true, sub: ui.touch ? g.touch : g.desk, lead: f.goals[g.id] ? 'check' : g.icon, done: !!f.goals[g.id] }),
          ),
        ),
        foot: [ui.button('Hide this list', { value: 'hide' }), ui.button('Back to campus', { kind: 'main', value: 'ok' })],
      });
    if (r === 'hide') {
      f.goalsOff = true;
      goals();
      env.save();
    }
  };

  // ---- stickers for silly things
  function stickers() {
    const f = F(),
      S = env.S;
    for (const k of STICKERS)
      if (!f.st[k.id] && k.test({ f, n: (q) => f.n[q] ?? 0, S, P, h: hour(), near: PLACE, B: B(), dances: G.dances ?? 8 })) {
        f.st[k.id] = stamp();
        G.tell(`New sticker: ${k.name}`, { s: 4.5, icon: 'star', sound: 'perfect' });
        G.phone?.badge();
        env.save();
        break;
      }
  }
  G.stickers = STICKERS;

  for (const { id: m, file } of FEATURE) {
    try {
      const M = await import('../' + file),
        p = await M.default(G);
      if (p) parts.push(p);
      if (M.stickers) STICKERS.push(...M.stickers);
    } catch (e) {
      console.error(`feat_${m}:`, e.stack ?? e);
    }
  }
  TASK.lecture.h = [8, 12];
  TASK.lecture.shut = 'The doors are closed. Lecture was from 8 to 12.';
  WEEK[0][1] = 'The brief is out';
  return hooks;
}
