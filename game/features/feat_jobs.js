// Part-time work: a lunch shift, shelving books, helping in the Fab Lab, carrying food across the campus. Booked on the phone; being late costs.
import { Build, painted } from '../engine/kit.js';
export const part = { kind: 'feature', order: 40 };
export default function (G) {
  const { env, F, stamp, hour } = G,
    { ctx, ui, P } = env,
    { cl, pick } = G.R,
    { el, row, button } = ui,
    mix = (a) =>
      a
        .map((x) => [Math.random(), x])
        .sort((p, q) => p[0] - q[0])
        .map((q) => q[1]),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const SHIFT = {
    rice: {
      t: 'Chicken rice, lunch shift',
      who: 'Auntie Geok',
      at: 'lunch',
      place: 1,
      start: 11.5,
      min: 120,
      pay: 18,
      icon: 'gift',
      play: rice,
      note: 'Fast hands, good ears. Free lunch',
    },
    shelf: {
      t: 'Library, shelving',
      who: 'Mdm Rohani',
      at: 'lib-return',
      start: 14,
      min: 100,
      pay: 14,
      icon: 'note',
      play: shelf,
      note: 'Quiet. The numbers are the hard part',
    },
    fab: {
      t: 'Fab Lab, helper',
      who: 'Uncle Seng',
      at: 'fab-signin',
      start: 16.5,
      min: 110,
      pay: 17,
      icon: 'work',
      play: fab,
      note: 'Stop people before the smoke does',
    },
  };
  const at = (j) => {
      if (j.place) {
        const q = ctx.places[j.at];
        return q && [q.x, q.y, q.z];
      }
      return ctx.spots.find((s) => s.id === j.at)?.at;
    },
    t = (h) => env.clock(h * 60),
    barred = () => F().strikes >= 2;

  // ---- on the phone
  function page(again, leave) {
    const f = F(),
      S = env.S,
      h = hour(),
      D = f.food,
      body = [];
    if (f.shift) {
      const j = SHIFT[f.shift.k];
      body.push(
        ui.card(
          'Booked today',
          `${j.t}. ${t(j.start)} sharp, ${j.min / 60 >= 2 ? '2 hours' : `${j.min} minutes`}, $${j.pay}.`,
          button('Show me the way', { icon: 'here', on: () => leave(() => lead(j)) }),
        ),
      );
    }
    if (D)
      body.push(
        ui.card(
          'On the road',
          D.got
            ? `${D.name}: ${Math.max(0, Math.round(D.end - S.min))} minutes left.`
            : `Collect the food at the canteen, then bring it to ${D.name}.`,
          button('Drop this order', {
            on: () => {
              f.food = null;
              toFood();
              env.setPin(null);
              again();
            },
          }),
        ),
      );
    body.push(
      ui.list(
        Object.entries(SHIFT)
          .map(([k, j]) => {
            const late = h > j.start,
              off = S.day === 4 && k !== 'rice';
            return row(j.t, {
              sub: barred()
                ? 'They do not answer you this week'
                : off
                  ? 'Not on Fridays'
                  : f.shiftDone === stamp() + k
                    ? 'Done for today'
                    : late
                      ? `Started at ${t(j.start)}. Tomorrow again`
                      : `${t(j.start)}, $${j.pay}. ${j.note}`,
              lead: j.icon,
              end: 'next',
              disabled: barred() || off || late || !!f.shift || !at(j),
              on: () => {
                f.shift = { k, day: stamp() };
                env.sfx('good');
                G.inbox('work', `${j.who}: ${t(j.start)}, do not be late. If you are late, the queue is your fault.`);
                env.save();
                again();
              },
            });
          })
          .concat([
            row('Food runs', {
              sub: D
                ? 'One order at a time'
                : h < 10.5 || h > 21
                  ? 'From half past ten to nine'
                  : f.runs === undefined || f.runsDay !== stamp() || f.runs < 4
                    ? `$5 to $10 a run, more in the rain. ${bikeOn() ? 'With your bike' : 'On foot, or faster with a bike'}`
                    : 'Your legs have had enough today',
              lead: 'here',
              end: 'next',
              disabled: !!D || h < 10.5 || h > 21 || (f.runsDay === stamp() && f.runs >= 4) || !ctx.places.lunch,
              on: () => leave(() => order()),
            }),
          ]),
      ),
    );
    return { title: 'Jobs', sub: f.strikes ? `Late or missing: ${f.strikes} of 2` : 'Part time, paid the same day', body };
  }
  const lead = (j) => {
    const q = at(j);
    if (q) env.setPin({ x: q[0], y: q[1], z: q[2], name: j.t, sub: `Starts at ${t(j.start)}` });
  };

  // ---- the shift itself
  const desk = {
    id: 'p12-shift',
    at: [0, -99, 0],
    r: 3,
    text: 'Start your shift',
    when: (h) => {
      const s = F().shift;
      if (!s) return false;
      const j = SHIFT[s.k];
      return h < j.start - 0.4 ? `Your shift starts at ${t(j.start)}` : true;
    },
    act: async (api) => {
      const f = F(),
        s = f.shift,
        j = SHIFT[s.k],
        L = G.L(),
        over = (hour() - j.start) * 60,
        late = over > L.late;
      if (env.S.energy < 8) {
        G.say('You cannot stand for two hours like this. Eat or sleep first.', 4);
        return;
      }
      if (late) await api.talk(j.who, over > 30 ? 'The queue went home. I nearly also.' : 'You know what time is it? The clock knows.');
      const w = G.R.focus(env.S.energy, env.S.sanity),
        r = await api.play(j.play);
      if (r === null) {
        G.say('You walk out in the middle of it. They saw.', 4);
        f.strikes += 1;
      } else {
        const v = r * (0.8 + 0.2 * w),
          pay = Math.round(j.pay * (0.55 + 0.45 * v) * (late ? 0.75 : 1) * (ctx.outfit?.wage?.() ?? 1) * 2) / 2;
        await env.fade(() => {
          env.pass(j.min);
          G.pay({ cash: pay, energy: -7 + (s.k === 'rice' ? 14 : 0), sanity: v > 0.7 ? 1 : -4, why: j.t });
        });
        f.worked = (f.worked ?? 0) + 1;
        f.shiftDone = stamp() + s.k;
        if (s.k === 'rice') f.ate = stamp();
        if (late) f.strikes += 0.5;
        env.sfx('good');
        await api.talk(
          j.who,
          `${v > 0.85 ? pick(['Not bad. You study what? Aiyah, wasted.', 'Next time also you. Only you.']) : v > 0.5 ? pick(['Can. Tomorrow faster.', 'Okay lah. Nobody complained loudly.']) : pick(['I have seen worse. Once.', 'You are better at drawing, I hope.'])} Here, $${env.money(pay)}.${late ? ' I took off some. You know why.' : ''}`,
        );
      }
      f.shift = null;
      desk.at[1] = -99;
      env.save();
    },
  };
  ctx.spots.unshift(desk);

  // ---- food runs
  const WHERE = [
      ['h57-laundry', 'block 57'],
      ['sp-glass', 'the sports centre'],
      ['lib-return', 'the library'],
      ['lt-notice', 'the lecture theatre'],
      ['planebench', 'the bench at block 55'],
      ['fab-signin', 'the Fab Lab counter'],
      ['puffs', 'the MRT station'],
      ['signpost', 'the Campus Centre'],
      ['raintree', 'the big rain tree'],
    ],
    bikeOn = () => !!(P.riding ?? ctx.bikes?.riding);
  function order() {
    const q = ctx.places.lunch,
      L = WHERE.map(([id, n]) => {
        const s = ctx.spots.find((q) => q.id === id);
        return s && { id, n, at: s.at };
      }).filter(Boolean),
      d = pick(L.filter((x) => x.id !== F().lastFood));
    if (!d) return;
    const m = Math.hypot(d.at[0] - q.x, d.at[2] - q.z) + 25;
    F().food = { id: d.id, name: d.n, m: Math.round(m), got: false, end: 0, spill: 0 };
    F().lastFood = d.id;
    toFood();
    G.say(`Order for ${d.n}, ${Math.round(m)} m. Collect it at the canteen.`, { s: 4.5, icon: 'here' });
    env.save();
  }
  const pay = (D) => 3.5 + D.m / 70 + (G.weather?.raining ? 2 : 0);
  const take = {
    id: 'p12-food',
    at: [0, -99, 0],
    r: 3.4,
    text: 'Collect the order',
    when: () => !!F().food && !F().food.got,
    act: async (api) => {
      const D = F().food;
      D.got = true;
      D.len = (D.m / 4.6) * 1.25 + 16;
      D.end = env.S.min + D.len;
      api.sfx('ok');
      toFood();
      G.say(`Hot and in the bag. ${Math.round(D.len)} minutes. Do not fall, do not bump.`, 4.5);
      env.save();
    },
  };
  const give = {
    id: 'p12-give',
    at: [0, -99, 0],
    r: 3.2,
    text: 'Hand over the food',
    when: () => !!F().food?.got,
    act: async (api) => {
      const f = F(),
        D = f.food,
        left = (D.end - env.S.min) / D.len,
        tip = Math.round(cl(left * 3.2 - D.spill, 0, 3) * 2) / 2,
        base = Math.round(pay(D) * (left < -0.25 ? 0.6 : 1) * (ctx.outfit?.wage?.() ?? 1) * 2) / 2;
      f.food = null;
      f.runs = f.runsDay === stamp() ? (f.runs ?? 0) + 1 : 1;
      f.runsDay = stamp();
      toFood();
      G.pay({ cash: base + tip, why: `Food to ${D.name}` });
      if (left > 0.5) G.count('hot');
      G.count('food');
      api.sfx('good');
      await api.talk(
        'Hungry person',
        D.spill > 1.2
          ? 'It is... mixed. It is all in the lid. Okay.'
          : left > 0.4
            ? 'Still steaming! Did you fly?'
            : left > 0
              ? 'Thank you. I did not even start crying yet.'
              : 'I ate a biscuit from 2023 while waiting. But thank you.',
        tip ? `Here. $${env.money(base)} and $${env.money(tip)} for you.` : `$${env.money(base)}, right?`,
      );
      env.save();
    },
  };
  ctx.spots.unshift(take, give);
  function toFood() {
    const D = F().food;
    take.at = give.at = [0, -99, 0];
    if (!D) return;
    if (!D.got) {
      const q = ctx.places.lunch;
      if (!q) return;
      take.at = [q.x, q.y, q.z];
      env.setPin({ x: q.x, y: q.y, z: q.z, name: 'Collect the food', sub: `For ${D.name}` });
    } else {
      const s = ctx.spots.find((q) => q.id === D.id);
      if (!s) return;
      give.at = [...s.at];
      env.setPin({ x: s.at[0], y: s.at[1], z: s.at[2], name: `Food for ${D.name}`, sub: `By ${env.clock(D.end)}` });
    }
  }
  const bag = (() => {
    const b = new Build();
    b.rbox('#ee7233', 0, 0, 0, 0.4, 0.4, 0.34, 0.03)
      .box('#1f2629', 0, 0.3, 0, 0.404, 0.018, 0.344)
      .box('#f6f3ea', 0, 0.12, -0.172, 0.2, 0.1, 0.006);
    for (const s of [-1, 1]) b.box('#1f2629', s * 0.11, 0.02, 0.172, 0.05, 0.36, 0.012);
    const m = b.mesh(painted({ roughness: 0.75 }, 0));
    m.visible = false;
    m.userData.live = true;
    m.castShadow = true;
    ctx.scene.add(m);
    return m;
  })();
  /** What stands in the small line under the day plate while one is working. */
  G.status = () => {
    const f = F(),
      D = f.food,
      q = f.quest;
    if (D) {
      const m = Math.round(D.end - env.S.min);
      return { i: 'here', t: D.got ? `Food for ${D.name}` : 'Collect the food', s: D.got ? (m > 0 ? `${m} min` : 'late') : '' };
    }
    if (f.shift) {
      const j = SHIFT[f.shift.k],
        m = Math.round((j.start - hour()) * 60);
      if (m < 75) return { i: 'work', t: j.t, s: m > 0 ? `in ${m} min` : 'late' };
    }
    if (q) return { i: 'gift', t: q.got ? `Back to ${G.friends.name(q.id)}` : `Favour for ${G.friends.name(q.id)}`, s: '' };
    return null;
  };
  G.jobs = { page, SHIFT, order, play: { rice, shelf, fab } };

  // ================================================================ the small games. All in the common frame, all with big buttons
  async function rice(c) {
    const f = c.ui.frame({ title: 'Lunch shift', how: 'Hear the order, set the plate, serve. The queue does not wait.' }),
      N = 7,
      LIMIT = 62,
      SET = [
        ['Meat', ['Steamed', 'Roasted']],
        ['With', ['Rice', 'Noodle']],
        ['Chilli', ['Chilli', 'No chilli']],
        ['For', ['Here', 'Packet']],
      ];
    let good = 0,
      time = LIMIT,
      on = true;
    const tick = setInterval(() => {
      time -= 0.25;
      f.progress(cl(1 - time / LIMIT), `${Math.min(N, k + 1)} of ${N}, ${Math.max(0, Math.ceil(time))} s`);
      if (time <= 0) end?.('time');
    }, 250);
    let end = null,
      k = 0;
    for (k = 0; k < N && time > 0; k++) {
      const want = SET.map(() => (Math.random() < 0.5 ? 0 : 1)),
        have = [null, null, null, null],
        W = ['steamed', 'roasted'],
        R2 = ['rice', 'noodle'],
        say = pick([
          `${W[want[0]]} ${R2[want[1]]}, ${want[2] ? 'no chilli' : 'chilli'}, ${want[3] ? 'packet' : 'eat here'}.`,
          `${want[3] ? 'Take away' : 'Having here'}. ${W[want[0]]}, ${R2[want[1]]}. ${want[2] ? "Chilli don't want" : 'Extra chilli'}.`,
          `Boss, ${R2[want[1]]}, ${W[want[0]]} one. ${want[2] ? 'Cannot eat chilli' : 'More chilli'}. ${want[3] ? 'Dabao' : 'Sit down eat'}.`,
        ]),
        text = el('p', { class: 'u-say' }, `\u201c${say[0].toUpperCase() + say.slice(1)}\u201d`),
        go = button('Serve', { kind: 'main', disabled: true, on: () => end('serve') });
      f.bd.replaceChildren(
        text,
        el(
          'div',
          { class: 'u-sets' },
          SET.map(([n, o], i) =>
            ui.segments(
              n,
              o.map((x, j) => [x, j]),
              null,
              (v) => {
                have[i] = v;
                c.sfx('tick');
                go.disabled = have.includes(null);
              },
            ),
          ),
        ),
      );
      f.ft.replaceChildren(go);
      const r = await Promise.race([new Promise((q) => (end = q)), f.left]);
      if (r === null) {
        on = false;
        break;
      }
      if (r === 'time') break;
      const ok = have.every((v, i) => v === want[i]);
      good += ok;
      c.sfx(ok ? 'good' : 'bad');
      text.textContent = ok
        ? pick(['\u201cThank you ah.\u201d', '\u201cFast! New uncle?\u201d', '\u201cShiok.\u201d'])
        : '\u201cEh, this is not mine.\u201d';
      go.disabled = true;
      if ((await Promise.race([wait(ok ? 450 : 1000), f.left])) === null) {
        on = false;
        break;
      }
    }
    clearInterval(tick);
    if (!on) {
      f.close();
      return null;
    }
    return c.ui.result(f, cl(good / N + (time > 12 && good === N ? 0.05 : 0)), [
      'The queue became a discussion',
      'Half of them got lunch',
      'Auntie nods once',
      'Auntie takes a break. A break!',
    ]);
  }

  async function shelf(c) {
    const f = c.ui.frame({
        title: 'Shelving',
        how: 'One book in your hand. Tap the book it has to stand in front of. Decimals first, then letters.',
      }),
      N = 7;
    let good = 0;
    const num = () => {
        const n =
            720 +
            Math.floor(Math.random() * 4) +
            '.' +
            String(Math.floor(Math.random() * 10 ** (1 + Math.floor(Math.random() * 4)))).padStart(1, '0'),
          L = 'ABCDEFGHKLMNOPRSTW';
        return { n: n.replace(/0+$/, '').replace(/\.$/, '.1'), a: Array.from({ length: 3 }, () => pick(L.split(''))).join('') };
      },
      v = (b) => [+b.n, b.a],
      less = (a, b) => v(a)[0] < v(b)[0] || (v(a)[0] === v(b)[0] && v(a)[1] < v(b)[1]),
      NAME = [
        'Timber Joints',
        'Concrete, Slowly',
        'Shade',
        'Stairs of the World',
        'The Small House',
        'Wind and Walls',
        'Void Decks',
        'Roofs',
        'Bamboo',
        'Light in August',
        'Ruins',
        'Doors, Mostly',
      ],
      cool = (b) => `${b.n} ${b.a}`;
    for (let k = 0; k < N; k++) {
      const base = num(),
        S = [];
      while (S.length < 5) {
        const b =
          Math.random() < 0.6
            ? { ...num(), n: base.n.slice(0, 4 + Math.floor(Math.random() * 3)) + Math.floor(1 + Math.random() * 9) }
            : num();
        if (!S.some((q) => cool(q) === cool(b)) && cool(b) !== cool(base)) S.push(b);
      }
      S.sort((a, b) => (less(a, b) ? -1 : 1));
      let i = S.findIndex((b) => less(base, b));
      if (i < 0) i = 5;
      const nm = mix(NAME);
      f.progress(k / N, `Book ${k + 1} of ${N}`);
      let done;
      const p = new Promise((r) => (done = r)),
        rows = [
          ...S.map((b, j) => row(cool(b), { sub: nm[j + 1], lead: ui.tile(String(j + 1)), on: () => done(j) })),
          row('At the end of the shelf', { lead: 'next', on: () => done(5) }),
        ],
        hand = el('p', { class: 'u-say' }, 'In your hand: ', el('b', {}, cool(base)), `, ${nm[0]}`);
      f.bd.replaceChildren(hand, ui.list(rows, { cols: 1 }));
      const r = await Promise.race([p, f.left]);
      if (r === null) {
        f.close();
        return null;
      }
      const ok = r === i;
      good += ok;
      c.sfx(ok ? 'good' : 'bad');
      rows.forEach((x, j) => {
        x.disabled = true;
        x.setAttribute('aria-pressed', j === i);
      });
      if (!ok) hand.textContent = 'A little further up or down. The green one.';
      if ((await Promise.race([wait(ok ? 550 : 1700), f.left])) === null) {
        f.close();
        return null;
      }
    }
    return c.ui.result(f, good / N, [
      'Somebody will look for these for years',
      'Most of them can be found',
      'Mdm Rohani checks two. Fine',
      'She lets you use the good trolley',
    ]);
  }

  const JOBS = [
    ['3 mm plywood. Power 80, speed 22. Exhaust on.', 0, 'Yes. That is how it is done.'],
    ['Shiny black plastic. "I think it is PVC?"', 1, 'PVC makes chlorine gas. The machine rusts and so do you.'],
    ['9 mm MDF, one pass, "it will go through".', 2, 'It will not go through. It will burn, and then not go through.'],
    ['3 mm acrylic, paper film still on, exhaust on.', 0, 'Film on is right. No smoke marks.'],
    ['Cardboard. "I just go down for lunch, back in ten."', 2, 'Never leave a cut alone. Cardboard loves to burn.'],
    ['A clear sheet. The label says polycarbonate.', 1, 'Polycarbonate melts, smokes and turns brown. Acrylic is what they want.'],
    ['1 mm grey card, power 100, speed 5.', 2, 'That is not a cut, that is a campfire.'],
    ['2 mm cork. Power 30, speed 40.', 0, 'Smells like toast. Fine.'],
    ['Plywood. The file is in centimetres. The house is 12 mm wide.', 2, 'Wrong units. The house is for ants.'],
    ['Fake leather. "It is vinyl, very nice."', 1, 'Vinyl is PVC with a nice jacket.'],
    ['200 gsm paper, power 12, speed 60.', 0, 'Low and fast. Good.'],
    ['Plywood, but the lid is taped open "to see better".', 2, 'Lid closed. Eyes are not laser safe.'],
  ];
  async function fab(c) {
    const f = c.ui.frame({ title: 'Fab Lab helper', how: 'They all want to press Start. You decide.' }),
      Q = mix(JOBS).slice(0, 7);
    if (!Q.some((q) => q[1] === 0)) Q[0] = JOBS[0];
    let good = 0;
    for (const [k, [text, right, why]] of Q.entries()) {
      f.progress(k / 7, `Person ${k + 1} of 7`);
      const say = el('p', { class: 'u-say' }, text),
        C = c.ui.choices([
          ['Let it cut', 0, { lead: 'check' }],
          ['Wrong material', 1, { lead: 'close' }],
          ['Not like this', 2, { lead: 'hand' }],
        ]);
      f.bd.replaceChildren(say, C.el);
      f.ft.replaceChildren();
      const r = await Promise.race([C.picked, f.left]);
      if (r === null) {
        f.close();
        return null;
      }
      const ok = r === right;
      good += ok;
      c.sfx(ok ? 'good' : right ? 'burn' : 'bad');
      say.textContent = why;
      [...C.el.children].forEach((b, i) => {
        b.disabled = true;
        b.setAttribute('aria-pressed', i === right);
      });
      const nx = button('Next', { kind: 'main' });
      f.ft.replaceChildren(nx);
      if ((await Promise.race([new Promise((q) => (nx.onclick = () => q(1))), f.left])) === null) {
        f.close();
        return null;
      }
    }
    return c.ui.result(f, good / 7, [
      'The alarm has a name for you now',
      'Only a little smoke',
      'Uncle Seng reads his newspaper. Good sign',
      'Nobody burned. A record',
    ]);
  }

  return {
    on(e) {
      const D = F().food;
      if (D?.got && (e === 'bump' || e === 'fall')) {
        D.spill += e === 'fall' ? 1.4 : 0.6;
        G.say(e === 'fall' ? 'The food fell with you.' : 'Something in the bag tips over.', 3);
      }
    },
    day() {
      const f = F();
      f.food = null;
      toFood();
      if (f.shift && f.shift.day < stamp()) {
        f.shift = null;
        desk.at[1] = -99;
      }
    },
    slow() {
      const f = F(),
        s = f.shift;
      if (s) {
        const j = SHIFT[s.k],
          q = at(j);
        if (q && desk.at[1] < -50) desk.at = [...q];
        if (hour() > j.start + 0.85) {
          f.shift = null;
          desk.at = [0, -99, 0];
          f.strikes += 1;
          G.count('missed');
          G.pay({ sanity: -4 });
          G.inbox(
            'work',
            `${j.who}: ${pick(['We waited. The queue also waited.', 'You did not come. I hope you are at least asleep.'])}${barred() ? ' This week I ask somebody else.' : ''}`,
          );
        } else if (hour() > j.start - 0.5 && !s.told) {
          s.told = 1;
          G.inbox('work', `${j.who}: half an hour more. You coming?`);
        }
      }
      if (f.food && take.at[1] < -50 && give.at[1] < -50) toFood();
      if (f.food?.got && f.food.end < env.S.min && !f.food.told) {
        f.food.told = 1;
        G.say('The food is getting cold. Go anyway.', 3.5);
      }
    },
    figure(me) {
      const on = !!F().food?.got;
      bag.visible = on && me.g.visible;
      if (on) {
        const h = me.g.rotation.y;
        bag.position.set(P.x - Math.sin(h) * 0.31, me.g.position.y + 0.98, P.z - Math.cos(h) * 0.31);
        bag.rotation.y = h;
      }
    },
  };
}
