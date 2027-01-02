// The friends on campus. One plays as Leme; Winson, Yepi, Chiap, Zhang and Minhan are people one meets. Also: what each outfit is good for.
// The five friends said yes to their first names and to these habits. First names only, no surnames, no photos, nothing else about them. Everybody else in the game is invented.
import { show } from './feat_scene.js';
export const part = { kind: 'feature', order: 10 };
/** speed: how fast he runs. trip: chance to fall over nothing. jump: height. drain: how fast the day wears him down. temper: chance to boil over. dinner: his family cooks. */
export const WHO = [
  { id: 'leme', name: 'Leme', face: {} },
  { id: 'dash', name: 'Winson', speed: 1.1, face: { hair: 'crop', hairC: '#17151a', skin: '#c98f64', tone: 3, glasses: null, w: -0.05 } },
  { id: 'nade', name: 'Yepi', trip: 0.1, face: { hair: 'curtain', hairC: '#1d1917', skin: '#efc6a4', tone: 0, glasses: 'square', w: 0.1 } },
  {
    id: 'bounce',
    name: 'Chiap',
    jump: 1.2,
    drain: 1.2,
    face: { hair: 'curly', hairC: '#251c18', skin: '#e0ad84', tone: 2, glasses: null, k: 1.03 },
  },
  {
    id: 'kettle',
    name: 'Zhang',
    temper: 0.2,
    face: { hair: 'fringe', hairC: '#17151a', skin: '#e8b993', tone: 1, glasses: null, w: 0.15 },
  },
  {
    id: 'boy',
    name: 'Minhan',
    dinner: true,
    face: { hair: 'short', hairC: '#1a1817', skin: '#e3b08a', tone: 1, glasses: 'round', w: 0.3 },
  },
];
/** What clothes are good for. fall: metres one can drop unhurt, night: energy used after 8 pm, canteen: price, wage: pay for shifts, liked: extra friendship points, warn: police warnings more. */
export const PERK = {
  studio: { t: 'Long nights cost half the energy.', night: 0.5 },
  polo: { t: 'People like you faster. The police warn you once more.', liked: 1.5, warn: 1 },
  dhs: { t: 'Runs 6% faster, canteen 20% cheaper.', speed: 1.06, canteen: 0.8 },
  scout: { t: 'Falls of up to five metres do not hurt.', fall: 5 },
  vest: { t: 'Shifts pay 25% more.', wage: 1.25 },
  santa: { t: 'Every wave cheers you up.', wave: 2 },
  own: { t: 'No special power, only style.' },
};
export default function (G) {
  const { env, F } = G,
    { ctx, P } = env,
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    cl = G.R.cl,
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const perk = () => PERK[env.S.outfit === 'leme' || !env.S.outfit ? 'studio' : env.S.outfit] ?? {},
    rec = () => {
      const r = (F().who ??= {});
      r.hair ??= 100;
      r.dinner ??= -99;
      r.mood ??= 100;
      return r;
    };
  let wave0 = -99,
    told = -1;
  const N = {};
  if (env.S.who) delete env.S.who; /* for one evening the friends could be played: everybody is Leme again */
  ctx.outfit = {
    speed: () => perk().speed ?? 1,
    jump: () => 1,
    safe: () => perk().fall ?? 1.9,
    drain: () => 1,
    night: () => (G.hour() > 20 || G.hour() < 6 ? (perk().night ?? 1) : 1),
    warn: () => perk().warn ?? 0,
    liked: () => perk().liked ?? 1,
    wage: () => perk().wage ?? 1,
    canteen: () => perk().canteen ?? 1,
  };
  const face = (id) => WHO.find((w) => w.id === id).face,
    T = (n, ...t) => env.api.talk(n, ...t),
    ask = (n, t, a) => env.api.ask(n, t, a),
    say = (n, t, pose = 'talk', s = 2) => {
      const f = N[n]?.body;
      if (f?.p) env.react(f, pose, t, s);
    },
    near = (o) => {
      const f = o?.body;
      return f?.p ? Math.hypot(f.x - P.x, f.z - P.z) + (Math.abs(f.y - P.y) > 2.5 ? 50 : 0) : 999;
    },
    once = (k) => {
      const r = rec();
      if (r['d:' + k] === G.stamp()) return false;
      r['d:' + k] = G.stamp();
      return true;
    };
  /** The nearest free bit of ground floor to x, z. */
  const free = (cx, cz, room = 0.9) => {
    let best = null,
      bd = 1e9;
    for (let x = cx - 14; x < cx + 14; x += 0.7)
      for (let z = cz - 14; z < cz + 14; z += 0.7) {
        const d = Math.hypot(x - cx, z - cz);
        if (d >= bd) continue;
        let ok = Math.abs(ctx.heightAt(x, z, 0.2)) < 0.12 && !ctx.land?.wet?.(x, z);
        for (let a = 0; a < 8 && ok; a++) {
          const o = { x: x + Math.cos(a * 0.785) * room, z: z + Math.sin(a * 0.785) * room },
            q = { ...o };
          ctx.pushOut(q, 0, 0.2);
          ok = Math.hypot(q.x - o.x, q.z - o.z) < 0.01;
        }
        if (
          ok &&
          !ctx.spots.some((s) => Math.abs(s.at[1]) < 1 && Math.hypot(s.at[0] - x, s.at[2] - z) < 1.8) &&
          !ctx.people.some(
            (q) => Math.abs(q.at[1]) < 1 && [[q.at[0], q.at[2]], ...(q.path ?? [])].some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.6),
          )
        ) {
          bd = d;
          best = [x, z];
        }
      }
    return best ?? [cx, cz];
  };
  const add = (id, name, o) => {
    ctx.person({
      look: { like: 'friend', ...face(id), bag: null, tube: false, hands: 'hang', ...o.look },
      ...o,
      ...(o.look ? { look: { like: 'friend', ...face(id), bag: null, tube: false, hands: 'hang', ...o.look } } : {}),
    });
    const q = ctx.people.at(-1);
    q.direct = true;
    q.follows = () => false;
    N[name] = q;
    return q;
  };
  const redraw = (o) => {
    const f = o.body;
    if (f?.p && !f.p.limp) {
      env.scene.remove(f.p.g);
      f.p.g.traverse((m) => m.geometry?.dispose());
      f.p = null;
    }
  };

  G.friendsNPC = {};
  G.later(async () => {
    await env.rest;
    const walks = ctx.people
        .filter((q) => q.pose === 'walk' && q.path?.length > 1 && !q.kid && Math.abs(q.at[1]) < 0.3 && q.at[0] < 900 && q.at[1] > -5)
        .map((q) => ({
          path: q.path,
          len: q.path.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - q.path[i - 1][0], p[1] - q.path[i - 1][1]) : 0), 0),
          d: Math.hypot(q.path[0][0] + 6, q.path[0][1] - 14),
        })),
      long = [...walks].filter((w) => w.d < 90).sort((a, b) => b.len - a.len)[0] ?? walks[0],
      close = [...walks].filter((w) => w !== long && w.len > 14).sort((a, b) => a.d - b.d)[0] ?? long;
    if (!long) return; // started without the places where people walk
    // Winson runs. Everywhere. He is late
    let w0 = 0;
    const wi = add('dash', 'Winson', {
      at: [long.path[0][0], 0, long.path[0][1]],
      pose: 'walk',
      path: long.path.map((p) => [...p]),
      speed: 6.6 * 1.1,
      hours: [8, 23],
      name: 'Winson',
      bump: 'Sorry! Late! Sorry!',
      wave: 'Cannot stop! Hi!',
      look: { top: 'tee', topC: '#c8322e', print: null, bottom: 'shorts', bottomC: '#1f2a44', shoe: 'sneaker' },
      lines: [
        'Late. Late late late.',
        'It started at nine? NINE?',
        'I am faster than the lift. I measured.',
        'Walking is just slow running.',
      ],
      talk: async () => {
        const v = await ask(
          'Winson',
          pick([
            'Quick quick, I am ten minutes late.',
            'Talk fast. I have a thing. I forgot which thing.',
            'You also running? No? Why not?',
          ]),
          [
            ['Late for what?', 1],
            ['How are you so fast?', 2],
            ['Race me', 3],
            ['Go, go', 0],
          ],
        );
        if (v === 1) await T('Winson', pick(['Studio. No, lunch. No. Studio AND lunch.', 'If I knew, I would be there already.']));
        if (v === 2) await T('Winson', 'Ten percent faster than you. It is the fear.');
        if (v === 3) {
          await T('Winson', 'Not here, people have models. Dunman High, the track. Ask the coach for all of us.');
        }
        if (v && once('wi')) env.fx({ sanity: 4 });
      },
    });
    ctx.update((dt) => {
      const f = wi.body;
      if (!f?.p) return;
      f.p.dash = f.stop > 0 ? 0 : 0.6;
      w0 -= dt;
      if (w0 < 0 && near(wi) < 4.5 && f.stop <= 0) {
        w0 = 24;
        f.stop = 3.4;
        say('Winson', pick(['Eh Leme! Cannot talk! Okay, three seconds.', 'Is it still today?', 'Which way is building 2?']), 'talk', 2.2);
      }
    });
    // Yepi: at the laptop all day (feat_crew.js). At noon and at six he gets food, and the floor gets him
    let yd = 0;
    const ye = add('nade', 'Yepi walking', {
      at: [close.path[0][0], 0, close.path[0][1]],
      pose: 'walk',
      path: close.path.map((p) => [...p]),
      speed: 1.45,
      hours: [99, 99],
      name: 'Yepi, getting food',
      bump: 'Bro. I was already falling.',
      wave: 'Hi. Oh no.',
      look: { top: 'hoodie', topC: '#2b2e35' },
      lines: ['Queue time is six minutes. Enough for rice.', 'The floor here has lag.', 'I won one. Out of nine.'],
      talk: async () => {
        const v = await ask('Yepi', 'I have six minutes until the next match. Walk with me or move.', [
          ['Look at the floor when you walk', 1],
          ['Win anything today?', 2],
          ['Good luck', 0],
        ]);
        if (v === 1) await T('Yepi', 'I did. That is how I know it was coming.');
        if (v === 2) await T('Yepi', 'I won respect. No points.');
        if (v && once('ye')) env.fx({ sanity: 4 });
      },
    });
    ctx.update((dt) => {
      const f = ye.body;
      if (!f?.p || f.p.limp || f.rt > 0 || f.stop > 0 || env.mode !== 'walk') return;
      yd += ye.speed * dt;
      if (yd < 5) return;
      yd = 0;
      if (Math.random() < 0.1 + (near(ye) < 12 ? 0.12 : 0)) {
        const s = Math.sin(f.h),
          c = Math.cos(f.h);
        f.push = [s * 2.6, 1.3, c * 2.6];
        env.react(f, 'fall', pick(['WHO PUT THIS FLOOR HERE', 'Lag.', 'I am okay. I am okay.', 'Nobody saw that. You saw that.']), 1.8);
        f.rp = 'fall';
        f.rt = 1.8;
        if (near(ye) < 14) {
          env.sfx('drop');
          G.count('trip');
        }
      }
    });
    // Chiap jumps, twenty percent higher than anybody, and every day costs him twenty percent more
    {
      const q = free(-16, 26, 1.1);
      let vy = 0,
        y = 0,
        rest = 1,
        said = 0;
      const ch = add('bounce', 'Chiap', {
        at: [q[0], 0, q[1]],
        h: 0.6,
        pose: 'stand',
        hours: [9, 24],
        name: 'Chiap',
        bump: 'In the AIR, bro! I was in the AIR!',
        wave: 'Up here!',
        look: { top: 'tee', topC: '#2b7fb8', print: null, bottom: 'shorts', bottomC: '#2b2d33', shoe: 'sneaker' },
        lines: [
          'One metre thirty. Without a run up.',
          'The ground is so negative.',
          'From up there I can see the deadline.',
          'Every landing takes a bit of my soul.',
        ],
        talk: async () => {
          const r = rec(),
            low = r.mood < 45;
          vy = y = 0;
          const v = await ask(
            'Chiap',
            low
              ? pick([
                  'I jumped forty times today. The crit is still there.',
                  'My sanity is at... do not look at it.',
                  'Leme. Are the buildings also looking at you?',
                ])
              : pick(['Watch this. No, wait, watch THIS.', 'Your best is one metre. I say it with love.']),
            [
              ['Teach me to jump', 1],
              ['Buy him a kopi, $1.60', 2, { disabled: env.S.cash < 1.6 }],
              ['How is your sanity?', 3],
              ['Keep jumping', 0],
            ],
          );
          if (v === 1) await T('Chiap', 'Bend, think of your landlord, go. Twenty percent is all in the anger.');
          if (v === 2) {
            G.pay({ cash: -1.6, why: 'Kopi for Chiap' });
            r.mood = 100;
            G.bless?.(3, 'Bought Chiap a kopi');
            env.sfx('good');
            await T('Chiap', 'Bro. BRO. I can see colours again.');
            if (once('chk')) env.fx({ sanity: 5 });
          }
          if (v === 3)
            await T('Chiap', `${Math.round(r.mood)} percent. It goes down faster than yours. Everything goes up, only this goes down.`);
          if (v && once('ch')) env.fx({ sanity: 4 });
          env.save();
        },
      });
      ch.steer = (f, dt) => {
        const low = rec().mood < 25;
        if (f.stop > 0 || f.rt > 0 || (env.mode === 'talk' && y <= 0)) {
          y = Math.max(0, y - 6 * dt);
          f.y = y;
          ch.pose = 'stand';
          return 0;
        }
        if (y > 0 || vy > 0) {
          vy -= 15 * dt;
          y += vy * dt;
          if (y <= 0) {
            y = vy = 0;
            rest = low ? 5 + Math.random() * 4 : 0.35 + Math.random() * (Math.random() < 0.3 ? 3 : 0.4);
            if (near(ch) < 9) env.sfx('step');
          }
        } else if ((rest -= dt) < 0) vy = 5.7 * Math.sqrt(1.2) * (low ? 0.6 : 1);
        f.y = y;
        ch.pose = y > 0.02 ? 'jump' : 'stand';
        f.h += wrap((near(ch) < 6 ? Math.atan2(P.x - f.x, P.z - f.z) : ch.h) - f.h) * Math.min(1, dt * 3);
        if (low && (said -= dt) < 0 && near(ch) < 7) {
          said = 25;
          say('Chiap', pick(['What is the point of up.', 'Kopi. Somebody. Please.']));
        }
        return 0;
      };
    }
    // Zhang boils over one time in five, and every time costs hair
    {
      const q = free(12, 20, 0.9);
      const hair = () => {
        const h = rec().hair;
        return h > 66 ? 'fringe' : h > 33 ? 'short' : 'thin';
      };
      const zh = add('kettle', 'Zhang', {
        at: [q[0], 0, q[1]],
        h: -1.2,
        pose: 'phone',
        hours: [8.5, 24],
        name: 'Zhang',
        bump: '...',
        wave: 'What. Hi. What.',
        look: { hair: hair(), top: 'polo', topC: '#3d6b62', bottom: 'straight', bottomC: '#2c3340', shoe: 'sneaker' },
        lines: [
          'I am calm. This is my calm face.',
          'Who printed on BOTH sides. WHO.',
          'My barber asked if I am okay.',
          'Do not look at my hair.',
        ],
        talk: async () => {
          const r = rec(),
            v = await ask(
              'Zhang',
              r.hair < 34
                ? 'Say one word about my hair.'
                : pick([
                    'The plotter ate my A1. Ask me how I feel.',
                    'Somebody took my chair. Again. AGAIN.',
                    'I counted to ten today. Four times.',
                  ]),
              [
                ['Breathe in, breathe out', 1],
                ['Is that a new haircut?', 2],
                ['It was me, I took the chair', 3],
                ['Walk away slowly', 0],
              ],
            );
          const risk = [0, 0.05, 0.2, 0.45][v ?? 0];
          if (v && Math.random() < risk + (v > 1 ? 0.2 : 0)) return boil(false);
          if (v === 1) {
            await T('Zhang', '...okay. Okay. That helped. Do not tell anybody.');
            r.hair = cl(r.hair + 2, 0, 100);
            G.bless?.(1, 'Calmed Zhang down');
          }
          if (v === 2) await T('Zhang', `It is not a haircut. It is ${Math.round(r.hair)} percent of a haircut.`);
          if (v === 3) await T('Zhang', 'I respect that you said it. I will take yours.');
          if (v && once('zh')) env.fx({ sanity: 4 });
        },
      });
      const boil = (hit) => {
        const r = rec(),
          was = hair(),
          f = zh.body;
        r.hair = cl(r.hair - 8, 0, 100);
        G.count('boil');
        env.sfx('bad');
        say('Zhang', pick(['ENOUGH!', 'WHY IS IT ALWAYS ME!', 'DO I LOOK LIKE A DOOR?!']), 'angry', 2.6);
        G.say(`Zhang boils over. ${Math.round(r.hair)}% of his hair is left.`, 3.5);
        for (const q of env.folk)
          if (q.p && q !== f && f && Math.hypot(q.x - f.x, q.z - f.z) < 5 && Math.abs(q.y - P.y) < 1.5) env.react(q, 'startled', '', 1.4);
        if (hit)
          setTimeout(() => {
            if (near(zh) > 2.6 || env.mode !== 'walk' || env.leme.limp || ctx.game) return;
            const dx = P.x - f.x,
              dz = P.z - f.z,
              d = Math.hypot(dx, dz) || 1;
            env.react(f, 'push', '', 0.7);
            env.sfx('drop');
            env.flop([(dx / d) * 4.4, 2.2, (dz / d) * 4.4], 1.6);
            G.pay({ energy: -3 });
          }, 700);
        if (hair() !== was)
          setTimeout(() => {
            zh.look = { ...zh.look, hair: hair() };
            redraw(zh);
          }, 3200);
        env.save();
      };
      G.friendsNPC.boil = boil;
      G.friendsNPC.zhang = zh;
      G.friendsNPC.dye = () => {
        if (zh.look.hair !== hair()) {
          zh.look = { ...zh.look, hair: hair() };
          redraw(zh);
        }
      };
    }
    // Minhan: his grandmother cooks for ten, every second evening
    {
      const q = free(2, 27, 0.9);
      add('boy', 'Minhan', {
        at: [q[0], 0, q[1]],
        h: 2.6,
        pose: 'phone',
        hours: [9, 22],
        name: 'Minhan',
        bump: 'Eh, careful, I just ate.',
        wave: 'Eat already?',
        look: { top: 'long', topC: '#e07a2e', bottom: 'straight', bottomC: '#6f7683', shoe: 'sneaker', bag: 'sling' },
        lines: [
          'My grandma asks if you are still so thin.',
          'Dinner at my place is not a meal. It is an exam.',
          'She made soup for ten. We are six.',
          'Uncle has a new question. Be ready.',
        ],
        talk: async () => {
          const d = due(),
            v = await ask(
              'Minhan',
              d
                ? 'Dinner at my place. Tonight, now, everybody is there. My grandma asked for you by name.'
                : G.hour() >= 17.5 && G.stamp() - rec().dinner >= 2
                  ? 'Too late for tonight. She already packed it in boxes.'
                  : pick([
                      'Not tonight, she is resting. Next time bring your big stomach.',
                      'Dinner is every second evening. Come after half past five.',
                    ]),
              d
                ? [
                    ['Coming!', 'go'],
                    ['What will they ask?', 1],
                    ['Not tonight', 0],
                  ]
                : [
                    ['What will they ask?', 1],
                    ['See you', 0],
                  ],
            );
          if (v === 'go') return dinner();
          if (v === 1) await T('Minhan', 'Work, money, girlfriend, weight. In that order. Say "eat fish" when it gets bad.');
          if (v && once('mi')) env.fx({ sanity: 4 });
        },
      });
    }
    env.gather();
  });
  const due = () => G.stamp() - rec().dinner >= 2 && G.hour() >= 17.5 && G.hour() < 21.2;

  // ---- dinner with Minhan's family
  const Q = [
    {
      who: 'Grandma',
      t: 'So thin! They do not feed you there?',
      a: [
        ['Your food is better, Ah Ma', 'She fills your bowl a second time. You did not ask. Nobody asks.', { energy: 12, sanity: 3 }],
        ['I eat, I eat', 'She does not believe you and gives you the drumstick.', { energy: 8, sanity: 1 }],
      ],
    },
    {
      who: 'Uncle',
      t: 'You are the friend. Architecture ah. So when do you earn money?',
      a: [
        ['Soon. After five more years', 'Uncle nods slowly, like a man who sells insurance.', { sanity: -3 }],
        ['I will design your condo', 'He laughs. Then he asks how many car parks.', { sanity: 3 }],
        ['Uncle, eat fish', 'Perfect. He eats fish.', { sanity: 5 }],
      ],
    },
    {
      who: 'Mother',
      t: 'Minhan never brings a girl. You, Leme, got girlfriend or not?',
      a: [
        ['Got. Her name is Stef', 'She turns to Minhan. "See?" Minhan studies his rice.', { sanity: 2 }],
        ['I have a model', 'Everybody at the table looks at you. Even the fish.', { sanity: -2 }],
      ],
    },
    {
      who: 'Cousin',
      t: 'I got a first class. No big deal. You?',
      a: [
        ['I got a big model', 'He wants to see a photo. You show him. He is quiet for a moment.', { sanity: 4 }],
        ['I got no sleep', "Minhan's father puts more soup in front of you without a word.", { energy: 6, sanity: 2 }],
      ],
    },
    {
      who: 'Father',
      t: '(looks at you)',
      a: [
        ['(look back)', 'He moves the best piece of fish to your plate. That was a whole conversation.', { sanity: 7 }],
        ['How is work, uncle?', '"Okay." It is the longest talk this month.', { sanity: 5 }],
      ],
    },
  ];
  async function dinner() {
    const S = env.S,
      r = rec(),
      qs = [...Q].sort(() => Math.random() - 0.5).slice(0, 3);
    r.dinner = G.stamp();
    let sum = { energy: 18, sanity: 0 };
    const MI = N.Minhan?.look ?? 31,
      ring = (i) => [Math.sin(i * 0.8976) * 1.38, Math.cos(i * 0.8976) * 1.38],
      L = [
        ['auntie3', 4],
        ['uncle4', 3],
        ['auntie', 2],
        ['uncle2', 5],
        [31, 6],
        [MI, 1],
      ].map(([w, i]) => [w, ...ring(i), 0]);
    const ok = await show(env, {
      title: "Dinner at Minhan's",
      bg: '#2a211b',
      from: [2.5, 2.35, 3.3],
      to: [1.5, 2.0, 2.7],
      aim: [0, 0.85, -0.1],
      fov: 40,
      build(q) {
        const b = q.b;
        b.surface('tiles')
          .box('#a98f74', 0, -0.1, 0, 16, 0.1, 12)
          .surface('plaster')
          .box('#e8dcc4', 0, 0, -2.6, 16, 3.6, 0.15)
          .box('#e3d5ba', -3, 0, 0, 0.15, 3.6, 12)
          .surface('auto')
          .box('#b5332e', 0.1, 1.45, -2.5, 0.62, 0.95, 0.03)
          .box('#d8a63a', 0.1, 1.62, -2.48, 0.4, 0.6, 0.02)
          .box('#5b4030', 2.2, 0, -2.3, 1.3, 0.8, 0.45)
          .box('#1c1e22', 2.2, 0.85, -2.3, 1.1, 0.66, 0.05)
          .cyl('#7a4a2c', 0, 0.7, 0, 0.98, 0.05, 0.98, 72)
          .cyl('#7a4a2c', 0, 0, 0, 0.09, 0.7, 0.09, 24)
          .cyl('#5b3620', 0, 0, 0, 0.42, 0.05, 0.42, 48)
          .cyl('#e9e2d0', 0, 0.75, 0, 0.5, 0.025, 0.5, 64);
        const dish = (x, z, r, c, f) => {
          b.cyl('#fbfaf5', x, 0.775, z, r, 0.02, r, 40);
          f ? f() : b.ball(c, x, 0.79, z, [r * 0.8, 0.045, r * 0.8], 24);
        };
        dish(0, 0, 0.2, '#c9803d');
        b.ball('#d2954f', 0, 0.8, 0, [0.17, 0.05, 0.06], 24).ball('#6fa04a', 0.05, 0.84, 0.02, [0.06, 0.015, 0.03], 12);
        dish(0.3, 0.12, 0.13, '#4d8a3c');
        dish(-0.28, 0.16, 0.13, '#b8452f');
        dish(0.1, -0.32, 0.12, '#e4c36a');
        dish(-0.2, -0.24, 0.12, '#8a5a34');
        for (let i = 0; i < 7; i++) {
          const a = i * 0.8976,
            x = Math.sin(a) * 0.76,
            z = Math.cos(a) * 0.76;
          b.lathe(
            '#f4f1e8',
            [
              [0, 0.002],
              [0.03, 0.002],
              [0.062, 0.05],
              [0.058, 0.05],
              [0.028, 0.008],
              [0, 0.008],
            ],
            x,
            0.752,
            z,
          ).ball('#fdfcf6', x, 0.785, z, [0.052, 0.022, 0.052], 16);
          b.box('#b98a58', x + 0.09, 0.755, z, 0.006, 0.006, 0.2).box('#b98a58', x + 0.102, 0.755, z, 0.006, 0.006, 0.2);
        }
        q.sky('#ffe9cc', '#6b4c36', 1.1);
        q.key('#ffdcae', 2.6, 1.5, 4, 2.2);
        for (const [w, x, z, h] of [...L, [null, ...ring(0), 0]]) {
          const r2 = Math.atan2(-x, -z);
          void h;
          b.cyl('#a33a30', x, 0.42, z, 0.2, 0.03, 0.2, 36);
          for (let k = 0; k < 4; k++) b.cyl('#6b6f72', x + (k % 2 ? 0.12 : -0.12), 0, z + (k > 1 ? 0.12 : -0.12), 0.012, 0.42, 0.012, 10);
          const p = q.add(w === null ? q.me() : env.person(w), x, -0.33, z, r2, 'sit', true);
          if (w !== null) p.talking = false;
        }
      },
      async play(q) {
        let n = 0;
        for (const c of qs) {
          q.progress(n++ / 3, `Question ${n} of 3`);
          const i = L.findIndex((_, k) => ['Grandma', 'Uncle', 'Mother', 'Father', 'Cousin'][k] === c.who);
          if (q.who[i]) q.who[i].talking = true;
          const v = await q.say(
            `${c.who}: ${c.t}`,
            c.a.map((a, k) => [a[0], k]),
          );
          if (q.who[i]) q.who[i].talking = false;
          if (v === undefined || v === null) return true;
          const a = c.a[v];
          for (const k in a[2]) sum[k] = (sum[k] ?? 0) + a[2][k];
          await q.say(a[1], [['Eat', 1]]);
          if (q.left()) return true;
        }
        q.progress(1, 'Full');
        await q.say('Grandma packs the rest in four boxes. Three are for you. Minhan gets one.', [['Back to campus', 1]]);
        return true;
      },
    });
    if (ok) {
      await env.fade(() => env.pass(110, false));
      G.pay(sum);
      G.count('dinner');
      G.say('Full, and asked about your life. Minhan sleeps the whole way back.', 4);
      env.save();
    }
  }
  G.who = { WHO, perk, dinner, due, npc: N, me: () => WHO[0] };
  return {
    slow() {
      const h = G.hour(),
        eat = (h >= 12 && h < 13) || (h >= 18 && h < 19);
      if (N['Yepi walking']) N['Yepi walking'].hours = eat ? [0, 30] : [99, 99];
      G.yepiOut = eat;
      const w = N.Winson?.body;
      if (w && ctx.places.winson) Object.assign(ctx.places.winson, { x: w.x, z: w.z });
      if (due() && told !== G.stamp() && N.Minhan) {
        told = G.stamp();
        G.inbox?.('crew', 'dinner at my place tonight. my grandma asked for leme. find me at the drop-off', { who: 'Minhan' });
      }
      if (!ctx.places.minhan && N.Minhan)
        for (const [id, n] of [
          ['winson', 'Winson'],
          ['chiap', 'Chiap'],
          ['zhang', 'Zhang'],
          ['minhan', 'Minhan'],
        ]) {
          ctx.placeName?.(id, `${n}, friend`);
          ctx.place(id, N[n].at[0], 0, N[n].at[2], 0);
        }
    },
    tick() {
      const m = env.S.min;
      if (this.m !== undefined && m > this.m && m - this.m < 200) rec().mood = cl(rec().mood - (m - this.m) * 0.09 * 1.2, 0, 100);
      this.m = m;
    },
    on(e, f) {
      if (e === 'bump' && f?.o === N.Zhang && Math.random() < 0.6) setTimeout(() => G.friendsNPC.boil?.(true), 2600);
      if (e === 'wave' && f?.o === N.Winson) f.stop = 3;
      if (e === 'wave' && perk().wave && env.S.min - wave0 > 25) {
        wave0 = env.S.min;
        env.fx({ sanity: perk().wave });
      }
    },
    day() {
      const r = rec();
      r.hair = cl(r.hair + 4, 0, 100);
      r.mood = 100;
      G.friendsNPC.dye?.();
    },
  };
}
