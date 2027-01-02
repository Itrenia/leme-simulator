// Stef. Leme's girlfriend: her own day, her own opinions, and she remembers.
export const part = { kind: 'place', order: 170, title: 'Stef', weight: 2 };
const pick = (a) => a[Math.floor(Math.random() * a.length)],
  cl = (v, a, b) => Math.max(a, Math.min(b, v)),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Where she is, by hour: [from, to, place id, words, pose]
const DAY = [
  [8, 11.5, 'kopi', 'the canteen', 'phone'],
  [11.5, 14, 'lunch', 'the canteen', 'stand'],
  [14, 18, 'book', 'the library', 'phone'],
  [18, 21, 'boba', 'the bubble tea shop by the Campus Centre', 'stand'],
  [21, 23.5, 'build', 'your studio', 'stand'],
];
// What she tells you, and what she later expects you to know.
const FACTS = [
  {
    id: 'drink',
    tell: 'Yakult green tea, 30 percent sugar, no ice. If you get it wrong I will drink it, but I will be quiet.',
    ask: 'Go order for me. You know what I drink, right?',
    right: 'Yakult green tea, 30%, no ice',
    wrong: ['Brown sugar milk, full sugar', 'Whatever is cheapest'],
  },
  {
    id: 'bird',
    tell: 'You know I am scared of mynahs, right? One of them took my curry puff in Year 1. We made eye contact.',
    ask: 'Pick a table. Think about my enemies.',
    right: 'Inside, far from the mynahs',
    wrong: ['The balcony, nice breeze', 'Under the big tree'],
  },
  {
    id: 'robot',
    tell: 'My project is a robot that folds laundry. It folds one shirt in nine minutes. The shirt is then worse.',
    ask: 'You never asked how my project is going.',
    right: 'Is the laundry robot under nine minutes?',
    wrong: ['The drone, right?', 'What project?'],
  },
  {
    id: 'place',
    tell: 'My favourite spot is the roof of block 59. Planes come over so low you can count the windows.',
    ask: 'If crit goes well, where are you taking me?',
    right: 'Roof of 59, to count windows',
    wrong: ['Back to studio', 'The printing room'],
  },
];
export default function (ctx) {
  const box = [DAY[0], DAY[1], DAY[2], DAY[3], DAY[4]].find((d) => ctx.places[d[2]]);
  if (!box) return;
  let S = null,
    api = null,
    slot = null,
    trail = [],
    idle = 0,
    hello = 0;
  const spots = {};
  const say = (...t) => api.talk('Stef', ...t),
    ask = (t, a) => api.ask('Stef', t, a),
    M = () => (S.stef ??= { love: 45, day: -1, known: [], got: {} });
  const love = (n) => {
    const m = M();
    m.love = cl(m.love + n, 0, 100);
    ctx.ui?.toast?.(n > 0 ? `Stef likes that. ${hearts()}` : `Stef did not like that. ${hearts()}`, { s: 2.6, icon: 'heart' });
  };
  const hearts = () => `${Math.round(M().love / 20)} of 5 hearts`,
    once = (k) => {
      const m = M();
      if (m.got[k] === stamp()) return false;
      m.got[k] = stamp();
      return true;
    },
    stamp = () => S.week * 10 + S.day;
  /** A free bit of floor close to where the player would stand. */
  const free = (id) => {
    if (spots[id]) return spots[id];
    const p = ctx.places[id];
    if (!p) return null;
    let best = null;
    for (let r = 3; r < 7.5 && !best; r += 0.5)
      for (let i = 0; i < 16 && !best; i++) {
        const a = p.h + Math.PI / 2 + (i % 2 ? 1 : -1) * i * 0.2,
          q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r },
          x = q.x,
          z = q.z;
        ctx.pushOut(q, p.y, 0.45);
        if (
          Math.hypot(q.x - x, q.z - z) < 0.01 &&
          Math.abs(ctx.heightAt(x, z, p.y + 0.1) - p.y) < 0.12 &&
          !ctx.spots.some((q) => Math.abs(q.at[1] - p.y) < 1.5 && Math.hypot(q.at[0] - x, q.at[2] - z) < 2.4) &&
          !ctx.people.some((q) => q.at[1] === p.y && Math.hypot(q.at[0] - x, q.at[2] - z) < 1)
        )
          best = { x, y: p.y, z, h: Math.atan2(p.x - x, p.z - z) };
      }
    return (spots[id] = best ?? { ...p });
  };
  ctx.person({
    /* ctx.person keeps a copy: the real one is the last of ctx.people */ at: [0, -50, 0],
    h: 0,
    name: 'Stef',
    pose: 'stand',
    hours: [8, 23.5],
    lines: ['Oh, you are alive.', 'Eat already or not?', 'You have glue in your hair.', 'Wait for me, can?'],
    wave: 'Hi, you.',
    bump: 'Eh! If you want a hug, just ask.',
    look: {
      like: 21,
      sex: 'f',
      hair: 'long',
      hairC: '#1d1713',
      skin: '#e8b996',
      top: 'tee',
      topC: '#dfe7e4',
      print: null,
      bottom: 'wide',
      bottomC: '#4c6078',
      shoe: 'sneaker',
      shoeC: '#f3f0ea',
      glasses: null,
      bag: 'tote',
      bagC: '#e4714e',
      bagLogo: null,
      lanyard: false,
      cap: null,
      prop: null,
      age: 0,
      w: 0.1,
      k: 0.95,
      coat: null,
      watch: true,
    },
    /** Own way of moving: along the player's footsteps when she comes along. Returns her speed. */
    follows: () => !!S?.stef?.with,
    steer(f, dt, P) {
      if (!S?.stef?.with || f.stop > 0) return undefined;
      let a = trail[0];
      if (!a || Math.hypot(P.x - f.x, P.z - f.z) < 1.25) {
        f.h += wrap(Math.atan2(P.x - f.x, P.z - f.z) - f.h) * Math.min(1, dt * 4);
        return 0;
      }
      const dx = a[0] - f.x,
        dz = a[2] - f.z,
        d = Math.hypot(dx, dz),
        v = Math.min(7, 1.6 + trail.length * 0.42),
        s = Math.min(d, v * dt);
      if (d > 0.001) {
        f.x += (dx / d) * s;
        f.z += (dz / d) * s;
        f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 8);
      }
      f.y += (a[1] - f.y) * Math.min(1, dt * 9);
      if (d - s < 0.2) trail.shift();
      return v;
    },
    direct: true,
    async talk(a) {
      api = a;
      S = a.S;
      await chat();
    },
  });
  const me = ctx.people.at(-1);
  const put = (q) => {
    const f = me.body;
    if (!f || !q) return;
    f.x = q.x;
    f.y = q.y;
    f.z = q.z;
    f.h = me.h = q.h ?? f.h;
    trail = [];
    f.home = null;
    f.rt = 0;
    if (f.p) f.p.limp = null;
  };
  ctx.update((dt, t, P, s) => {
    S = s;
    const f = me.body;
    if (!f) return;
    const m = M(),
      h = S.min / 60;
    if (m.day !== stamp()) {
      if (m.day >= 0 && !m.seen) m.love = cl(m.love - 8, 0, 100);
      m.missed = m.day >= 0 && !m.seen;
      if (m.dinner && m.dinner < stamp()) {
        m.stood = true;
        m.dinner = 0;
        m.love = cl(m.love - 18, 0, 100);
      }
      m.day = stamp();
      m.seen = false;
      m.with = false;
      m.reels0 = S.reels ?? 0;
      m.falls0 = S.falls ?? 0;
      slot = null;
      hello = 9;
    }
    if (hello > 0 && P.y > -9 && document.documentElement.dataset.mode === 'walk' && (hello -= dt) <= 0) {
      const d = DAY.find((q) => h >= q[0] && h < q[1]);
      if (d)
        ctx.ui?.toast?.(
          m.stood
            ? 'Stef: I waited for one hour yesterday.'
            : m.missed
              ? `Stef: you did not come by yesterday. I am at ${d[3]}.`
              : pick([
                  `Stef: morning! I am at ${d[3]}.`,
                  `Stef: at ${d[3]}. Eat something before studio please.`,
                  `Stef: come find me, ${d[3]} until ${Math.floor(d[1]) % 12 || 12}.`,
                ]),
          { s: 5.5, icon: 'heart' },
        );
    }
    if (!m.with) m.since = null;
    else if (m.since == null || m.since > S.min) m.since = S.min;
    else if (S.min - m.since > 90) {
      m.with = false;
      m.since = null;
      slot = 0;
      ctx.ui?.toast?.('Stef: okay, I have my own things to do. See you later.', { icon: 'heart' });
    }
    if (m.with) {
      const l = trail.at(-1) ?? [f.x, f.y, f.z];
      if (Math.hypot(P.x - l[0], P.z - l[2]) > 0.45 && !P.air) trail.push([P.x, P.y, P.z]);
      if (trail.length > 40 || Math.hypot(P.x - f.x, P.z - f.z) > 16 || (Math.abs(P.y - f.y) > 2.6 && !P.air)) {
        const q = { x: P.x - Math.sin(P.h) * 1.1, z: P.z - Math.cos(P.h) * 1.1 };
        ctx.pushOut(q, P.y, 0.3);
        put({ ...q, y: ctx.heightAt(q.x, q.z, P.y + 0.1), h: P.h });
      }
      if (h >= 23.5) {
        m.with = false;
        ctx.ui?.toast?.('Stef: I am going to sleep. You should too.', { icon: 'heart' });
        slot = 0;
      }
      return;
    }
    const d = DAY.find((q) => h >= q[0] && h < q[1]) ?? null;
    if (d !== slot && (!f.p || Math.hypot(P.x - f.x, P.z - f.z) > 9 || slot === null)) {
      slot = d;
      if (d) {
        put(free(d[2]));
        me.pose = d[4];
      }
    }
  });
  async function chat() {
    const m = M(),
      first = !m.seen;
    m.seen = true;
    if (m.stood) {
      m.stood = false;
      const r = await ask('We said dinner. I sat there with two sets of cutlery.', [
        ['I am sorry. No excuse.', 1],
        ['Studio ran late', 2],
        ['We said dinner?', 3],
      ]);
      if (r === 1) {
        await say('Okay. Thank you for not blaming the laser cutter.');
        love(12);
      } else if (r === 2) {
        await say('Studio always runs late. That is why I asked you, not studio.');
        love(3);
      } else {
        await say('Wow.');
        love(-6);
      }
    } else if (first && (S.falls ?? 0) > (m.falls0 ?? 0)) {
      m.falls0 = S.falls;
      await say(
        'Somebody said you fell off a building. A BUILDING, Leme.',
        'Sit. Drink this. Next time use the stairs like a normal person.',
      );
      api.fx({ energy: 10, sanity: 6 });
    } else if (first && (S.reels ?? 0) - (m.reels0 ?? 0) > 14)
      await say(`You sent me ${(S.reels ?? 0) - m.reels0} reels today and answered zero messages.`);
    else if (first && S.energy < 25) {
      await say('You look like a drawing of yourself. Here, bandung. Do not argue.');
      api.fx({ energy: 14, sanity: 4 });
    } else if (first && m.love >= 70) {
      await say('I packed you lunch. The egg is ugly, but it is made with love and a lot of soy sauce.');
      api.fx({ energy: 18, sanity: 6 });
    }
    for (let go = true; go;) {
      const h = S.min / 60,
        r = await ask(
          m.love < 15
            ? 'Hm.'
            : pick(['So, what now?', 'I have ten minutes. Maybe twenty.', 'You are smiling. What did you break?', 'Hello, you.']),
          [
            ['How is your day?', 'talk'],
            ['Hug', 'hug'],
            [m.with ? 'Stop following me' : 'Walk with me', 'with'],
            ['Go on a date', 'date'],
            ['I made you something', 'gift'],
            ['See you later', null],
          ],
        );
      if (!r) {
        go = false;
        await say(m.love > 60 ? pick(['Text me when you eat.', 'Bye. Fix your collar.']) : 'Okay. Bye.');
      }
      if (r === 'talk') {
        const n = FACTS.find((q) => !m.known.includes(q.id));
        if (n && once('fact')) {
          m.known.push(n.id);
          await say(n.tell);
          love(3);
        } else if (m.known.length && once('quiz')) await quiz();
        else
          await say(
            pick([
              'My robot folded a sock today. Only the one. I clapped.',
              'My groupmate wrote "please see above" and there was nothing above.',
              'I had a dream you passed crit. Your prof was a mynah.',
              'If you say "parti" one more time I am leaving.',
              'Do you think in section also when you look at me?',
            ]),
          );
      }
      if ((r === 'hug' || r === 'date') && ['dhs', 'scout'].includes(S.outfit)) {
        await say('Leme. You are 23. Why are you in your old school uniform? Go and change first.');
        continue;
      }
      if (r === 'hug') {
        me.body.stop = 99;
        if (once('hug' + Math.floor(h / 3))) {
          await say(pick(['Five seconds. Okay, ten.', 'You smell like spray mount. It is fine.', 'There. Battery charged.']));
          api.sfx('good');
          api.fx({ sanity: 12, energy: 3 });
          love(4);
        } else await say('Another one? Okay, but you are crushing my tote bag.');
      }
      if (r === 'with') {
        m.with = !m.with;
        trail = [];
        await say(
          m.with ? pick(['Okay, lead the way. Slowly.', 'Can. But I am not running.']) : 'Okay, go and be brilliant. I will be around.',
        );
        if (!m.with) slot = 0;
        go = false;
      }
      if (r === 'gift') {
        if (!once('gift')) await say('Two presents in one day? What did you do?');
        else {
          const g = await ask('For me? What is it?', [
            ['A paper crane from trace paper', 1],
            ['A laser cut keychain, $2', 2],
            ['My old section model', 3],
          ]);
          if (g === 2 && S.cash < 2) {
            await say('Your card got declined. For two dollars. Come here, you.');
            love(3);
          } else {
            await say(
              [
                '',
                'It has a north arrow on the wing. I hate that I love this.',
                'It says STEF and the F is a bit burnt. Perfect.',
                'So, you are storing your rubbish with me. ...Okay, it is quite nice.',
              ][g],
            );
            if (g === 2) api.fx({ cash: -2 });
            love([0, 8, 9, 4][g]);
          }
        }
      }
      if (r === 'date') {
        go = !(await date(h));
      }
      api.save();
    }
  }
  async function quiz() {
    const q = pick(FACTS.filter((f) => M().known.includes(f.id))),
      a = [[q.right, 1], ...q.wrong.map((w) => [w, 0])].sort(() => Math.random() - 0.5),
      r = await ask(q.ask, a);
    if (r) {
      await say(pick(['You listened. Wah.', 'Correct. I am a bit impressed.']));
      love(8);
      api.fx({ sanity: 6 });
    } else {
      await say(pick(['We have been together for how long?', 'It is okay. I will tell you again. Slowly.']));
      M().known = M().known.filter((k) => k !== q.id);
      love(-5);
    }
  }
  async function date(h) {
    const m = M();
    if (m.got.date === stamp() && !(m.dinner === stamp() && h >= 17.5)) {
      await say('We already went out today. Your model is crying.');
      return false;
    }
    const o = [
      ['Bubble tea, $10', 'boba'],
      ['Watch planes from the roof of 59', 'roof'],
      ['Study together. Really study.', 'study'],
    ];
    if (!m.dinner && S.day < 4) o.push(['Proper dinner, tomorrow night', 'dinner']);
    if (m.dinner === stamp() && h >= 17.5) o.unshift(['Our dinner, $18', 'eat']);
    o.push(['Never mind', null]);
    const r = await ask('A date? In a studio week? Who are you?', o);
    if (!r) return false;
    if (r === 'dinner') {
      m.dinner = stamp() + 1;
      await say('Tomorrow, after half past five. If you forget, I will marry the robot.');
      love(3);
      return true;
    }
    const cost = { boba: 10, eat: 18 }[r] ?? 0;
    if (S.cash < cost) {
      await say(`You have $${S.cash}. It is okay, we can do a free one.`);
      return false;
    }
    once('date');
    if (r === 'eat') m.dinner = 0;
    api.fx({ cash: -cost });
    const min = { boba: 45, roof: 60, study: 90, eat: 80 }[r],
      T = {
        boba: [
          'You sit by the big white column. She steals your pearls with her own straw.',
          'If you were a building, you would be one that leaks a bit.',
        ],
        roof: [
          'The first plane comes over so low that both of you duck.',
          'Eighty four windows. I counted. You were looking at me, so you lost count.',
        ],
        study: ['She finishes a chapter. You finish one line. It is a good line.', 'See? Quiet can also be a date.'],
        eat: [
          'You are on time. She checks her watch twice, then puts it in her bag.',
          'Tell me about your building. The whole thing. I have time.',
        ],
      }[r];
    await api.fade(() => {
      api.pass(min, false);
      M().since = S.min;
      if (r === 'roof') {
        const v = ctx.spots.find((q) => /planes/.test(q.id) && q.at[1] > 30);
        if (v) {
          ctx.places.roof59 = { x: v.at[0], y: v.at[1], z: v.at[2], h: 0 };
          const q = free('roof59'),
            a = { x: q.x, z: q.z };
          a.x += Math.cos(q.h) * 0.8;
          a.z -= Math.sin(q.h) * 0.8;
          ctx.warp?.({ x: v.at[0], y: v.at[1], z: v.at[2], h: q.h + Math.PI });
          put({ ...q });
          M().with = true;
        }
      }
    });
    ctx.ui?.toast?.(T[0], { s: 4.5, icon: 'heart' });
    await say(T[1]);
    if (m.known.length) await quiz();
    api.fx({ sanity: { boba: 18, roof: 22, study: 10, eat: 28 }[r], energy: r === 'study' ? -4 : 8 });
    if (r === 'study') S.best.notes = Math.min(1, S.best.notes + 0.15);
    love({ boba: 8, roof: 10, study: 5, eat: 20 }[r]);
    return true;
  }
}
