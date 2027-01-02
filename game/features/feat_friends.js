// Friendships: people remember what one did. Points in S.f.fr[id].p, five levels (RANK), a story of three steps, small presents, favours to fetch, help on Friday.
import { FOLK, GIFTS, RANK } from './feat_folk.js';
export const part = { kind: 'feature', order: 30 };
export default function (G) {
  const { env, F, stamp, hour } = G,
    { ctx, ui, P } = env,
    { pick, cl } = G.R,
    by = Object.fromEntries(FOLK.map((d) => [d.id, d])),
    known = new Map();
  /** Who of ours is this person? */
  const who = (o) => {
    if (known.has(o)) return known.get(o);
    const d = FOLK.find((d) => d.name === o.name && (d.y === undefined || Math.abs(o.at[1] - d.y) < 1.6)) ?? null;
    known.set(o, d);
    return d;
  };
  const rec = (id) => (F().fr[id] ??= { p: 0, step: 0, met: 0, day: -1, last: -1, n: {} }),
    lv = (id) => {
      const p = F().fr[id]?.p ?? 0;
      return RANK.reduce((k, q, i) => (p >= q[0] ? i + 1 : k), 1);
    };
  /** Points. Says so only when the level changes. */
  const pts = (id, n) => {
    if (!by[id] || !n) return;
    const r = rec(id),
      a = lv(id);
    if (n > 0) n *= ctx.outfit?.liked?.() ?? 1;
    r.p = cl(r.p + n, 0, 100);
    const b = lv(id),
      nm = first(id);
    if (b > a) {
      env.sfx('good');
      G.say(b === 2 ? `${nm} says hi now, and gave you a number.` : `${nm}: ${RANK[b - 1][1].toLowerCase()}`, { s: 4, icon: 'people' });
    } else if (b < a) G.tell(`${nm} is a bit further away now.`, { s: 3.5 });
  };
  const first = (id) => by[id].name.split(',')[0];
  G.friends = {
    who,
    rec,
    lv,
    pts,
    by,
    name: first,
    list: () => FOLK.filter((d) => F().fr[d.id]?.met),
    good: () => FOLK.filter((d) => lv(d.id) >= 4).map((d) => first(d.id)),
    talk,
    crit,
    marks,
    mapTab,
    find,
  };
  const once = (r, k) => {
      const s = stamp();
      if (r.n['d:' + k] === s) return false;
      r.n['d:' + k] = s;
      return true;
    },
    T = (id, ...t) => env.api.talk(first(id), ...t),
    ask = (id, t, a) => env.api.ask(first(id), t, a);
  /** Where somebody is right now, or null. */
  function find(id) {
    const h = hour();
    for (const o of ctx.people)
      if (who(o)?.id === id && h >= o.hours[0] && h < o.hours[1])
        return { x: o.body?.x ?? o.at[0], y: o.at[1], z: o.body?.z ?? o.at[2], o };
    return null;
  }

  async function talk(f) {
    const d = who(f.o);
    if (!d) return false;
    const id = d.id,
      r = rec(id),
      S = env.S,
      Q = F().quest;
    if (!r.met) {
      r.met = stamp();
      G.note('You', `Met ${first(id)}. ${d.job}.`);
      await T(id, d.hi);
      pts(id, 4);
    } else if (once(r, 'hello')) {
      pts(id, 2);
      if (lv(id) >= 3 && Math.random() < 0.5) await T(id, remember(id, r));
    }
    if (f.angry > 0) {
      f.angry = 0;
      const a = await ask(id, r.n.bump > 3 ? 'You again. With the elbows.' : 'You ran into me just now, you know.', [
        ['Sorry, really sorry', 1],
        ['I was late for crit', 2],
      ]);
      if (a === 1) {
        pts(id, 3);
        await T(id, 'Okay lah. Walk next time.');
      } else await T(id, 'Everybody is late for crit.');
    }
    if (Q?.id === id && Q.got) {
      const st = d.steps[1],
        late = Q.day !== stamp() || hour() > st.by + 0.05;
      F().quest = null;
      r.step = 2;
      r.last = stamp();
      env.sfx('good');
      await T(id, late ? 'It is a bit late now. But you came. ' + st.thanks : st.thanks);
      if (st.back) G.pay({ cash: st.back });
      G.count('favour');
      pts(id, late ? 5 : 12);
      G.pay({ sanity: late ? 2 : 5 });
      env.save();
    }
    for (;;) {
      const rain = G.weather?.raining,
        U = F().umb,
        L = lv(id),
        st = d.steps[r.step],
        due = st && r.last !== stamp() && r.p >= [0, 12, 30][r.step],
        opt = [];
      if (due)
        opt.push([
          r.step === 1 ? 'Need anything?' : r.step === 2 ? 'How did it end?' : 'What are you working on?',
          'story',
          { lead: 'chat', sub: r.step === 2 ? 'The last part of the story' : null },
        ]);
      if (Q?.id === id && !Q.got) opt.push([`I am still getting it`, 'quest', { lead: 'here' }]);
      opt.push(
        ['How is it going?', 'talk', { lead: 'talk' }],
        ['High five!', 'five', { lead: 'wave' }],
        ['Give something', 'gift', { lead: 'gift' }],
      );
      if (rain && U.have && L >= 2) opt.push(['Take my umbrella', 'lend', { lead: 'umbrella' }]);
      if (rain && !U.have && L >= 3) opt.push(['Can I borrow your umbrella?', 'borrow', { lead: 'umbrella' }]);
      opt.push(['See you', 0, { lead: 'close' }]);
      const v = await ask(
        id,
        pick(
          L >= 4
            ? ['You are here! Good.', 'Sit. I kept the seat.', 'Finally somebody normal.']
            : L >= 2
              ? ['Eh, you.', 'Hello hello.', 'What is up?']
              : ['Hm?', 'Yes?', 'Oh. Hi.'],
        ),
        opt,
      );
      if (!v) break;
      if (v === 'story') {
        if (r.step === 1) await favour(id, r, st);
        else await story(id, r, st);
      } else if (v === 'quest') await T(id, `No stress. It closes at ${clockOf(d.steps[1].by)}, but no stress.`);
      else if (v === 'talk') {
        if (f.o.talk && once(r, 'own')) {
          await f.o.talk(env.api);
          pts(id, 3);
        } else {
          const l = [...d.say, ...(f.o.lines ?? [])];
          r.n.i = ((r.n.i ?? -1) + 1) % l.length;
          await T(id, l[r.n.i]);
          if (once(r, 'chat')) {
            pts(id, 2);
            G.env.fx({ sanity: 3 });
          }
        }
        if (L >= 2 && !r.told) {
          r.told = 1;
          await T(id, tellOf(d));
          G.note(first(id), d.fact);
        }
      } else if (v === 'five') {
        env.five(f);
        G.hooks.on('five', f);
        if (once(r, 'five')) pts(id, 2);
        break;
      } else if (v === 'gift') await gift(id, r, d);
      else if (v === 'lend') {
        U.have = false;
        U.lent = { id, day: stamp() };
        G.count('lend');
        env.sfx('good');
        await T(id, 'And you? You get wet? ...Okay. I bring it back tomorrow. Dry.');
        pts(id, 9);
        G.pay({ sanity: 4 });
        break;
      } else if (v === 'borrow') {
        U.have = true;
        U.of = id;
        await T(id, 'Take. It has one broken rib and a good heart.');
        pts(id, 1);
      }
    }
    env.save();
    return true;
  }
  const clockOf = (h) => env.clock(h * 60),
    tellOf = (d) => d.me;
  const remember = (id, r) => {
    const g = Object.keys(r.n).find((k) => k.startsWith('g:') && r.n[k] > 0);
    const L = [];
    if (g) L.push(`I still have ${GIFTS[g.slice(2)].t.replace(/^A[n]? /, 'the ').toLowerCase()} you gave me. Had. It is finished.`);
    if ((r.n.bump ?? 0) > 2) L.push('I put the model on the other side, in case you come running.');
    if (r.n.wave > 2) L.push('You are the only one who waves. The whole corridor knows you now.');
    if (r.step > 1)
      L.push(`I told the others you went all the way for me. For ${by[id].steps[1].what.replace(/^\w+ (for |the )?/, '').toLowerCase()}!`);
    if (r.n.dance > 0) L.push('My group watched your dance again. In slow motion.');
    return L.length ? pick(L) : 'I was just thinking about you. In a "where is my ruler" way.';
  };
  async function story(id, r, st) {
    const v = await ask(
        id,
        st.text,
        st.a.map((q, i) => [q[0], i + 1]),
      ),
      q = st.a[v - 1];
    if (!q) return;
    if (q[3]?.min) await env.fade(() => env.pass(q[3].min, false));
    await T(id, q[2]);
    r.step++;
    r.last = stamp();
    env.sfx('ok');
    if (q[3]) G.pay({ energy: q[3].energy ?? 0, sanity: q[3].sanity ?? 0 });
    else G.pay({ sanity: 2 });
    pts(id, q[1]);
    if (r.step === 3) {
      G.note(first(id), `${first(id)}'s story: ${q[0].toLowerCase()}. You were there.`);
      if (lv(id) < 4) G.say(`${first(id)} will be at your crit if you stay close.`, 4.5);
    }
  }
  async function favour(id, r, st) {
    const at = spotAt(st.to);
    if (!at) {
      r.step = 2;
      r.last = stamp();
      await T(id, 'Actually, it is done already. But thank you for asking. Nobody asks.');
      pts(id, 6);
      return;
    }
    if (F().quest) {
      await T(id, `You are already running for ${first(F().quest.id)}. Finish that first, I am not going anywhere.`);
      return;
    }
    if (hour() > st.by - 0.4) {
      await T(id, 'I do, but it is closed by now. Ask me tomorrow, earlier.');
      return;
    }
    const v = await ask(id, st.text, [
      ['On it', 1, { sub: `By ${clockOf(st.by)}, the orange sign shows the way`, lead: 'here' }],
      ['I cannot today', 0, { lead: 'close' }],
    ]);
    if (!v) {
      await T(id, 'It is okay. It is a studio week, I know.');
      return;
    }
    F().quest = { id, day: stamp(), got: false };
    toQuest();
    await T(id, pick(['You are a good person.', 'Really? Okay! I stay here.', 'Go, go. I will guard your bag.']));
  }
  async function gift(id, r, d) {
    const S = env.S;
    if (r.n['d:gift'] === stamp()) {
      await T(id, 'You already gave me something today. Are you dying?');
      return;
    }
    const L = Object.keys(GIFTS)
      .sort((a, b) => (r.told && a === d.like ? -1 : 0) - (r.told && b === d.like ? -1 : 0))
      .slice(0, 6);
    if (!L.includes(d.like)) L[5] = d.like;
    const v = await ask(id, pick(['For me?', 'Eh, what is that behind your back?']), [
      ...L.map((k) => [GIFTS[k].t, k, { sub: `$${GIFTS[k].p.toFixed(2)}`, disabled: S.cash < GIFTS[k].p }]),
      ['Nothing, never mind', 0, { lead: 'close' }],
    ]);
    if (!v) return;
    once(r, 'gift');
    G.pay({ cash: -GIFTS[v].p });
    G.count('gift');
    r.n['g:' + v] = (r.n['g:' + v] ?? 0) + 1;
    const good = v === d.like;
    env.sfx(good ? 'perfect' : 'ok');
    await T(
      id,
      good
        ? pick(['How did you KNOW?', 'This is exactly the thing. Exactly.', 'Okay. You are my favourite today.'])
        : v === 'seeds' && id !== 'wenjie'
          ? 'Seeds. I live in a studio without sun. But it is a hopeful present.'
          : pick(['Oh! Thank you. I will use it.', 'Nice of you. Really.', 'You did not have to. But okay, give.']),
    );
    pts(id, good ? 10 : 5);
  }

  // ---- favours: a thing to fetch somewhere on campus
  const spotAt = (id) => ctx.spots.find((s) => s.id === id)?.at ?? null,
    QS = {
      id: 'p12-quest',
      at: [0, -99, 0],
      r: 2.6,
      text: '',
      when: () => !!F().quest && !F().quest.got,
      act: async () => {
        const q = F().quest,
          st = by[q.id].steps[1];
        if (st.cash) {
          if (env.S.cash < st.cash) {
            G.say(`It costs $${st.cash}. You are short.`, 3.5);
            return;
          }
          G.pay({ cash: -st.cash });
        }
        env.sfx('note');
        q.got = true;
        env.pass(4, false);
        G.say(`Got it. Bring it to ${first(q.id)}.`, { s: 4, icon: 'check' });
        toQuest();
        env.save();
      },
    };
  ctx.spots.unshift(QS);
  function toQuest() {
    const q = F().quest;
    if (!q) {
      QS.at[1] = -99;
      return;
    }
    const st = by[q.id].steps[1],
      at = spotAt(st.to);
    if (!q.got && at) {
      QS.at = [...at];
      QS.text = st.what;
      env.setPin({ x: at[0], y: at[1], z: at[2], name: st.what, sub: `For ${first(q.id)}, by ${clockOf(st.by)}`, keep: 'quest' });
    } else {
      QS.at = [0, -99, 0];
      const p = find(q.id);
      if (p) env.setPin({ x: p.x, y: p.y, z: p.z, name: `Back to ${first(q.id)}`, sub: 'They are waiting' });
    }
  }
  G.toQuest = toQuest;

  // ---- on Friday
  function crit() {
    const out = { hints: [], add: {}, bonus: 0, lines: [] };
    for (const d of FOLK)
      if (lv(d.id) >= 4) {
        const [k, t] = d.crit;
        if (k === 'hint') out.hints.push(first(d.id));
        else if (k === 'mood') out.bonus = Math.min(0.09, out.bonus + 0.03);
        else out.add[k] = Math.min(0.08, (out.add[k] ?? 0) + 0.04);
        out.lines.push(t);
      }
    out.hints = out.hints.slice(0, 2);
    if (out.lines.length) G.count('fans', out.lines.length);
    return out;
  }
  // ---- on the map
  const letters = (id) =>
    first(id)
      .split(' ')
      .map((w) => w[0])
      .join('');
  function marks(pos) {
    return FOLK.filter((d) => F().fr[d.id]?.met)
      .map((d) => {
        const q = find(d.id);
        return q ? pos(ui.el('b', { class: 'u-friend', title: first(d.id) }, letters(d.id)), q.x, q.z) : null;
      })
      .filter(Boolean);
  }
  function mapTab(close) {
    const L = FOLK.filter((d) => F().fr[d.id]?.met);
    return [
      'Friends',
      ui.list(
        L.length
          ? L.map((d) => {
              const q = find(d.id),
                n = first(d.id);
              return ui.row(n, {
                sub: q ? (env.where(q)?.t ?? 'Outside') : 'Not around right now',
                lead: ui.el('b', { class: 'u-friend' }, letters(d.id)),
                end: hearts(lv(d.id)),
                disabled: !q,
                on: () => {
                  env.setPin({ x: q.x, y: q.y, z: q.z, name: n, sub: env.where(q)?.t ?? 'Outside' });
                  close();
                },
              });
            })
          : [ui.row('Nobody yet', { still: true, sub: 'Talk to people in the studio, the Fab Lab or the library', lead: 'people' })],
      ),
    ];
  }
  const hearts = (n) => {
    const e = ui.el('span', { class: 'u-dots', 'aria-label': `Level ${n} of 5` });
    for (let i = 0; i < 5; i++) e.append(ui.el('i', { data: { on: i < n ? 1 : 0 } }));
    return e;
  };
  G.friends.dots = hearts;
  G.friends.letters = letters;

  const part = {
    on(e, f) {
      const d = f?.o && who(f.o);
      if (e === 'dance') {
        for (const q of env.folk) {
          const k = q.p && Math.hypot(q.x - P.x, q.z - P.z) < 7 && Math.abs(q.y - P.y) < 1.5 && who(q.o);
          if (k && F().fr[k.id]?.met) {
            const r = rec(k.id);
            r.n.dance = (r.n.dance ?? 0) + 1;
            if (once(r, 'dance')) pts(k.id, 2);
          }
        }
        return;
      }
      if (!d || !F().fr[d.id]?.met) return;
      const r = rec(d.id);
      r.n[e] = (r.n[e] ?? 0) + 1;
      if (e === 'bump') pts(d.id, r.p > 6 ? -3 : 0);
      if (e === 'wave' && once(r, 'wave')) pts(d.id, 1);
      if (e === 'photo' && once(r, 'photo')) pts(d.id, 3);
    },
    day() {
      const U = F().umb,
        f = F();
      if (U.lent && U.lent.day < stamp()) {
        const id = U.lent.id;
        U.lent = null;
        U.have = true;
        pts(id, 3);
        G.inbox?.(id, 'Your umbrella is at your door. I dried it with a hairdryer. Do not ask why I have one in studio.');
      }
      if (f.quest && f.quest.day < stamp() && !f.quest.got) {
        const id = f.quest.id;
        f.quest = null;
        toQuest();
        pts(id, -5);
        G.inbox?.(id, 'It is okay about yesterday. I went myself. It is okay.');
      }
    },
    slow() {
      const q = F().quest;
      if (q && !q.got && QS.at[1] < -50) {
        const a = spotAt(by[q.id].steps[1].to);
        if (a) {
          QS.at = [...a];
          QS.text = by[q.id].steps[1].what;
        }
      }
    },
  };
  G.friends.on = part.on;
  return part;
}
