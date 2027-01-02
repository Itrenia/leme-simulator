// The tasks themselves, going to bed, the week and its grade.
import { clamp } from '../engine/kit.js';
import * as mg from '../games/games.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { $, pick, fresh, save, TASK, WEEK, SITES, today, isDone } from './week.js';
import { ctx } from './stage.js';
import { P, showModel, unlimp, home } from './leme.js';
import { CATS } from './nearby.js';
import { wake, sfx } from './sound.js';
import { keys } from './input.js';
import { clock, toast, list, fx, pass, fade } from './hud.js';
import { finish } from './find.js';
import { react } from './falls.js';
import { patBack } from './touch.js';
import { c, line, api } from './talk.js';

async function go({ id, i, l, s, o, f }) {
  keys.clear();
  wake();
  if (id === 'free') return hub.getOut();
  if (id === 'lift') {
    const num = (q) => q.level.replace(/\D+/g, '') || q.level,
      to = await line(
        l.name,
        'Where to?',
        [...l.stops]
          .sort((a, b) => b.y - a.y)
          .map((q) => [
            q === s ? `${q.level}, you are here` : q.level,
            q,
            { sub: q.note, lead: ui.tile(num(q)), key: num(q), disabled: q === s },
          ])
          .concat([['Stay here', null, { lead: 'close' }]]),
      );
    if (!to) return;
    await fade(async () => {
      if (!M.built) await hub.rest;
      unlimp();
      P.x = to.x;
      P.y = to.y;
      P.z = to.z;
      P.h = M.yaw = to.h ?? P.h;
      P.v = 0;
      M.at.set(P.x, P.y + 1.6, P.z);
      pass(1, false);
      M.lampT = 0;
    });
    toast(`${to.level}${to.note ? ', ' + to.note : ''}`, 2);
    return;
  }
  if (id === 'spot') {
    if (o.act) {
      api.S = M.S;
      await o.act(api);
      list();
      return;
    }
    sfx('tick');
    if (o.fx) fx(o.fx);
    if (o.min) await fade(() => pass(o.min, false));
    if (o.say) toast(Array.isArray(o.say) ? pick(o.say) : o.say, 4.5);
    return;
  }
  if (id === 'backpat') return patBack(f);
  if (id === 'talk') {
    f.stop = 99;
    f.h = Math.atan2(P.x - f.x, P.z - f.z);
    api.S = M.S;
    M.talker = f;
    if (M.feat && !f.o.direct) {
      let used = false;
      try {
        used = await M.feat.talk(f);
      } catch (e) {
        console.error(e);
      }
      if (used) {
        M.talker = null;
        f.stop = Math.max(0.6, f.rt ?? 0);
        return;
      }
    }
    if (f.o.direct) {
      try {
        await f.o.talk(api);
      } finally {
        M.talker = null;
        f.stop = Math.max(0.6, f.rt ?? 0);
      }
      return;
    }
    const nm = f.o.name ?? 'Student';
    if (f.angry > 0) {
      f.angry = 0;
      const a = await line(nm, pick(['You ran into me just now, you know.', 'Ah. The runner.']), [
        ['Sorry, really sorry', 1],
        [f.x > 900 ? 'I was in a hurry' : 'I was late for crit', 2],
      ]);
      fx({ sanity: 2 });
      await line(
        nm,
        a === 1
          ? 'Okay lah. Walk next time.'
          : f.x > 900
            ? 'Everybody here was in a hurry once. Forgiven.'
            : 'Everybody is late for crit. Forgiven.',
      );
    }
    const more = await line(nm, f.o.lines[(f.n ?? -1) + 1 < (f.o.lines.length || 1) ? (f.n ?? -1) + 1 : 0] ?? 'Hello.', [
      [f.o.talk ? "What's up?" : 'Tell me more', 't'],
      ['High five!', 'h'],
      ['Can I take your photo?', 'p'],
      ['See you', 0],
    ]);
    f.n = ((f.n ?? -1) + 1) % (f.o.lines.length || 1);
    if (more === 'h') {
      M.feat?.on('five', f);
      M.emote = 'highfive';
      M.emoteT = 1.1;
      react(f, f.p?.sit ? f.o.pose : 'highfive', pick(['Aye!', 'Clean.', 'Missed. Again!']));
      sfx('drop');
      if (!f.five) {
        f.five = 1;
        fx({ sanity: 3 });
      }
    } else if (more === 'p') {
      $('#flash').animate([{ opacity: 1 }, { opacity: 0 }], 420);
      sfx('snap');
      react(
        f,
        f.p?.sit ? 'laugh' : 'wave',
        pick(['Wait, my hair!', 'Peace sign, hor?', 'Tag me.', 'For your render people, right? I know.']),
      );
      if (!f.pic) {
        f.pic = 1;
        M.S.people = (M.S.people ?? 0) + 1;
        fx({ sanity: 2 });
      }
    } else if (more === 't' && f.o.talk) await f.o.talk(api);
    else if (more === 't') {
      f.n = ((f.n ?? -1) + 1) % f.o.lines.length;
      await line(f.o.name ?? 'Student', f.o.lines[f.n]);
      if (!f.o.met) {
        f.o.met = 1;
        fx({ sanity: 2 });
      }
    }
    M.talker = null;
    f.stop = Math.max(0.6, f.rt ?? 0);
    return;
  }
  if (id === 'shot') {
    $('#flash').animate([{ opacity: 1 }, { opacity: 0 }], 420);
    sfx('snap');
    M.S.shots.push(i);
    pass(15);
    toast(`${SITES[i][2]}. ${SITES[i][3]}`, 5);
    if (M.S.shots.length === 3) {
      M.S.best.site = 1;
      await finish('site');
    } else {
      list();
      save();
    }
    return;
  }
  if (id === 'cat' && ctx.petCat) return ctx.petCat(CATS[i], api, (t) => finish('cat', t));
  if (id === 'cat') {
    sfx('purr');
    fx({ sanity: 14 });
    pass(5, false);
    M.S.cats++;
    CATS[i].hop = 1;
    await finish(
      'cat',
      pick([
        'The cat has no deadlines. You envy the cat.',
        'Purring at 25 hertz. Structurally sound.',
        'The cat sits on your sketchbook. Fair.',
      ]),
    );
    return;
  }
  if (ctx.does?.[id]) {
    api.S = M.S;
    const r = await ctx.does[id](api);
    if (r) {
      if (TASK[id].m && id !== 'boba') pass(TASK[id].m);
      await finish(id, r.text ?? '');
    } else list();
    return;
  }
  if (id === 'lunch' || id === 'boba') {
    const price = id === 'lunch' ? 4.5 : 5;
    if (M.S.cash < price) {
      toast('Card declined. Balsa wood took everything.');
      sfx('bad');
      return;
    }
    fx(id === 'lunch' ? { energy: 24, sanity: 8, cash: -price } : { energy: 9, sanity: 16, cash: -price });
    pass(TASK[id].m, false);
    await finish(id, id === 'lunch' ? 'Chicken rice, extra chilli. You are a person again.' : 'Pearls are chewy. Life is briefly good.');
    return;
  }
  if (id === 'nap') {
    await fade(() => {
      pass(45, false);
      fx({ energy: 16, sanity: 3 });
    });
    toast('45 minutes. Somebody drew on your trace paper.');
    return;
  }
  if (id === 'sleep') return night(false);
  if (M.S.energy < 6 && id !== 'kopi') {
    toast('Too tired to hold a penknife. Kopi, food or a nap first.');
    sfx('bad');
    return;
  }
  if (M.feat && !(await M.feat.before(id))) return;
  M.mode = 'game';
  document.documentElement.dataset.mode = M.mode;
  let r = null,
    text = '';
  const B = M.S.best;
  if (id === 'kopi') {
    r = await mg.kopi(c);
    if (r !== null) {
      fx({ energy: 14 + r * 12, sanity: r * 5, cash: Math.round(r * 6) });
      text = r > 0.9 ? 'Uncle Lim pays you $6 and a kopi.' : 'You get a kopi for trying.';
    }
  }
  if (id === 'laser') {
    r = await (ctx.fab?.laser ? ctx.fab.laser(api, () => mg.laser(c)) : mg.laser(c));
    r = M.feat ? M.feat.result(id, r) : r;
    if (r !== null) {
      B.laser = Math.max(B.laser, r);
      fx({ sanity: r > 0.6 ? 4 : -8, cash: M.feat ? 0 : -2 });
      text = r > 0.6 ? 'Clean plates. They will help the model.' : 'You smell like a campfire.';
    }
  }
  if (id === 'lecture') {
    r = await mg.lecture(c);
    r = M.feat ? M.feat.result(id, r) : r;
    if (r !== null) {
      B.notes = Math.max(B.notes, r);
      fx({ energy: r < 0.4 ? 12 : 0 });
      text = r > 0.6 ? 'You can quote these at the crit.' : 'At least the aircon was good.';
    }
  }
  if (id === 'print') {
    r = await mg.plot(c);
    r = M.feat ? M.feat.result(id, r) : r;
    if (r !== null) {
      B.panels = Math.max(B.panels, r);
      fx({ cash: M.feat ? 0 : -6, sanity: r > 0.6 ? 5 : -8 });
      text = r > 0.6 ? 'Panels rolled up. Straight edges.' : 'Panels rolled up. Do not look at the edges.';
    }
  }
  if (id === 'build') {
    const q = await mg.build(c);
    r = q;
    if (q) {
      const s = M.feat ? M.feat.model(q.score) : clamp(q.score * (0.82 + B.laser * 0.2), 0, 1);
      if (s >= B.model) {
        B.model = s;
        M.S.floors = q.floors;
        showModel();
        text = `${q.floors.length} floors. It is on the big table.`;
      } else text = 'The old one was better. You keep that.';
      fx({ sanity: s > 0.6 ? 8 : -3 });
    }
  }
  if (id === 'crit') {
    r = await mg.crit(c, {
      model: B.model,
      panels: B.panels,
      notes: B.notes * 0.7 + B.site * 0.3,
      floors: M.S.floors,
      face: M.S.energy,
      ...(M.feat ? { rules: M.feat.crit() } : {}),
    });
    if (r) {
      M.S.crit = r.score;
      text = 'It is over. Go and sleep.';
    }
  }
  if (id === 'book') {
    r = 1;
    M.S.best.site = Math.min(1, M.S.best.site + 0.35);
    text = 'You find the book. Somebody has traced over page 41.';
  }
  M.mode = 'walk';
  document.documentElement.dataset.mode = M.mode;
  if (r === null) return;
  pass(TASK[id].m);
  await finish(id, text);
}

/** A sheet over the campus, which waits. o as in ui.sheet, cls = one more class. */
const board = async (o) => {
  const m = M.mode;
  M.mode = 'menu';
  document.documentElement.dataset.mode = M.mode;
  const s = ui.sheet(o);
  if (o.cls) s.el.classList.add(o.cls);
  o.open?.(s);
  const r = await s.done;
  wake();
  sfx('tick');
  M.mode = m;
  document.documentElement.dataset.mode = m;
  return r;
};
const pickOne = (title, rows, o = {}) => {
  let s;
  return board({
    title,
    body: ui.list(rows.map(([t, v, q]) => ui.row(t, { ...q, end: 'next', on: () => s.close(v) }))),
    open: (q) => (s = q),
    ...o,
  });
};
const bars = (a) =>
  ui.el(
    'div',
    { class: 'u-meters' },
    a.map(([n, v]) => ui.meter(n, v * 100)),
  );
async function night(fell) {
  if (M.feat) return M.feat.night(fell);
  const dayTasks = today().filter((k) => k !== 'sleep'),
    did = dayTasks.filter(isDone).length,
    hrs = clamp((32 * 60 - M.S.min) / 60, 0, 12),
    B = M.S.best;
  if (!fell && M.S.min < (M.S.day === 4 ? 18 : 17) * 60 && did < dayTasks.length) {
    const r = await board({
      title: 'Sleep already?',
      body: ui.el(
        'p',
        {},
        `It is ${clock(M.S.min)} and ${dayTasks.length - did} ${dayTasks.length - did === 1 ? 'thing is' : 'things are'} left on the list.`,
      ),
      foot: [ui.button('Sleep anyway', { value: 'yes' }), ui.button('Stay up', { kind: 'main', value: 'no' })],
    });
    if (r !== 'yes') return;
  }
  M.S.at = null;
  M.pin = null;
  if (M.S.day === 4) return finals();
  await fade(home);
  const e = Math.round(clamp(hrs * 11.5, 18, 92));
  await board({
    title: fell ? 'You fell asleep on the spot' : `${WEEK[M.S.day][0]} done`,
    sub: `${did} of ${dayTasks.length} tasks`,
    close: false,
    body: [
      ui.el(
        'p',
        {},
        hrs < 5 ? `${hrs.toFixed(1)} hours of sleep. The body keeps the score.` : `${hrs.toFixed(1)} hours of sleep. Suspicious.`,
      ),
      bars([
        ['Notes and site', B.notes * 0.7 + B.site * 0.3],
        ['Laser cutting', B.laser],
        ['Model', B.model],
        ['Panels', B.panels],
      ]),
      ui.el('p', { class: 'u-note' }, 'These decide how the jury greets you on Friday. You can redo any of them.'),
    ],
    foot: [ui.button(`Wake up on ${WEEK[M.S.day + 1][0]}`, { kind: 'main', value: 'ok' })],
  });
  M.S.day++;
  M.S.min = 480;
  M.S.energy = e;
  M.S.sanity = clamp(M.S.sanity + (hrs > 6 ? 12 : -6), 10, 100);
  M.S.cash += 8;
  M.S.done = {};
  M.S.shots = [];
  M.track = null;
  list();
  save();
  toast(`${WEEK[M.S.day][0]}: ${WEEK[M.S.day][1]}. $8 allowance.`, 4.5);
}
async function finals() {
  const B = M.S.best,
    crit = M.S.crit ?? 0,
    s = crit * 0.6 + B.model * 0.16 + B.panels * 0.1 + (B.notes * 0.7 + B.site * 0.3) * 0.14,
    G = [
      [0.86, 'A+', 'The professor asked for a photo of your model.'],
      [0.76, 'A', 'Solid work. You may now sleep for two days.'],
      [0.66, 'B+', 'They said "promising". Twice.'],
      [0.54, 'B', 'It stands up. So do you.'],
      [0.4, 'C', 'The concept was strong. The glue was not.'],
      [0, 'D', M.S.crit === undefined ? 'You slept through your own crit.' : 'See you at resubmission.'],
    ].find((q) => s >= q[0]);
  const grades = [...M.S.grades, G[1]];
  await board({
    title: `Week ${M.S.week} grade`,
    close: false,
    body: [
      ui.el('div', { class: 'u-grade' }, ui.tile(G[1], 'grade'), ui.el('p', {}, G[2])),
      bars([
        ['Crit', crit],
        ['Model', B.model],
        ['Panels', B.panels],
        ['Notes and site', B.notes * 0.7 + B.site * 0.3],
      ]),
      ui.el('p', { class: 'u-note' }, `Cats petted: ${M.S.cats}. Grades so far: ${grades.join(', ')}.`),
    ],
    foot: [ui.button(`Start week ${M.S.week + 1}`, { kind: 'main', value: 'ok' })],
  });
  const k = {
    ...fresh(),
    outfit: M.S.outfit,
    stef: M.S.stef,
    falls: M.S.falls,
    dance: M.S.dance,
    reels: M.S.reels,
    people: M.S.people,
    week: M.S.week + 1,
    cash: M.S.cash + 20,
    cats: M.S.cats,
    grades,
    mute: M.S.mute,
  };
  M.S = k;
  delete M.S.crit;
  M.track = null;
  home();
  showModel();
  list();
  save();
  toast('Monday again. New brief, new you.', 4);
}

export { board, pickOne, bars, night, finals };
Object.assign(hub, { go }); // for files that come earlier
