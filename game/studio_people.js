// The people of Studio 3 and 4. All invented. hours run from 5 (morning) to 30 (6 am of the next day).
export function people({ ctx, Y, at, doodle }) {
  const PI = Math.PI,
    day = (S) => `${S.week}.${S.day}`,
    S = at.seat;
  /** True once per game day for this key: rewards are not a tap. */
  const once = (api, k) => {
    const d = day(api.S);
    if (api.flag(k) === d) return false;
    api.flag(k, d);
    return true;
  };
  const bump = (api, k, v) => {
    const b = api.S.best;
    if (b[k] > 0) b[k] = Math.min(1, b[k] + v);
  };
  const seat = (id) => ({ at: [S[id][0], Y, S[id][1]], h: S[id][2], seat: 0.47 }),
    by = (id, dx = 0, dz = 0) => ({ at: [at[id][0] + dx, Y, at[id][2] + dz], h: at[id][3] }),
    P = (o) => ctx.person(o),
    h12 = (h) => h % 24;
  // ---- the one who has not gone home for three days
  {
    let n = 0;
    const L = {
      early: ['Morning? Wait. Which morning?', 'I showered at the sports centre. Counts as home, right?'],
      day: [
        'Day three. My mum thinks I moved out.',
        'I have a bed in Block 57. I have never been so aware of it.',
        "Don't throw the noodle cups, they are my context model.",
      ],
      night: [
        "The aircon goes quiet around two. That's when you hear the glue drying.",
        "If I sleep now I get four hours. If I don't, I get a stair core.",
        'You also staying? Steady. Not good, but steady.',
      ],
    };
    P({
      ...seat('1e1'),
      pose: 'type',
      look: {
        like: 7,
        sex: 'm',
        skin: '#e6b996',
        hair: 'fringe',
        hairC: '#1b1819',
        top: 'hoodie',
        topC: '#5c6470',
        glasses: 'square',
        stub: true,
        bag: null,
      },
      name: 'Jun Wei',
      hours: [8, 30],
      lines: [
        "Day three. I can hear the plotter from here. It's in the other building.",
        'I put blanket on the chair so the chair sleeps for me.',
        'Model is 80 percent done. Has been 80 percent since Monday.',
        'My phone asked if I moved house.',
        'Later la. After this one wall.',
      ],
      talk: async (api) => {
        const h = api.hour,
          l = h < 11 ? L.early : h > 19 ? L.night : L.day;
        await api.ask('Jun Wei', l[n++ % l.length]);
        if (api.flag('jwRest') === day(api.S)) {
          await api.ask('Jun Wei', 'I did go back, ah. For one hour. My roommate asked who I was.');
          return;
        }
        const r = await api.ask('Jun Wei', 'Honest question. Do I look okay?', [
          ['Go home. Three hours. I watch your model.', 'home'],
          ['You look fine lah', 'fine'],
          ['Split a kopi with me ($1.50)', 'kopi'],
        ]);
        if (r === 'home') {
          api.flag('jwRest', day(api.S));
          api.fx({ sanity: 7 });
          api.sfx('good');
          await api.ask('Jun Wei', "Okay. Okay. Don't let anybody borrow my steel ruler. Actually it's not mine also.");
        }
        if (r === 'fine') {
          api.fx({ sanity: -2 });
          await api.ask('Jun Wei', 'Thanks. You are lying, but thanks.');
        }
        if (r === 'kopi') {
          if (api.S.cash < 1.5) {
            api.sfx('bad');
            api.toast('You have no cash. You share the smell of the kopi.');
            return;
          }
          api.fx({ cash: -1.5, energy: 6, sanity: 4 });
          api.pass(10);
          api.sfx('ok');
          await api.ask('Jun Wei', 'Siew dai. You remembered.');
        }
      },
    });
  }
  // ---- finished early
  P({
    ...seat('0e2'),
    pose: 'type',
    look: { like: 12, sex: 'f', skin: '#9a6644', hair: 'long', hairC: '#1b1512', top: 'shirt', topC: '#e8dcc4', glasses: null, bag: null },
    name: 'Priya',
    hours: [9, 19.5],
    lines: [
      "I finished on Tuesday. Please don't tell people.",
      "I'm only here for the aircon and the drama.",
      'My secret is I start on Monday. Nobody likes this secret.',
      "Now I'm choosing between two kinds of white. For fun.",
      'I sleep at eleven. Eleven pm.',
    ],
    talk: async (api) => {
      const r = await api.ask('Priya', "I'm done already, so I'm free. Want me to look at your board?", [
        ['Yes please, be nice', 'nice'],
        ['Yes. Be honest', 'honest'],
        ['How are you done?!', 'how'],
      ]);
      if (r === 'how') return void (await api.ask('Priya', 'I cut the third tower. One night, gone. Best design decision I ever made.'));
      const f = once(api, 'priya');
      api.pass(15);
      if (r === 'nice') {
        if (f) api.fx({ sanity: 6 });
        await api.ask('Priya', 'The colours are very calm. The rest is also there.');
      } else {
        if (f) {
          api.fx({ sanity: -3 });
          bump(api, 'panels', 0.05);
          api.sfx('good');
        }
        await api.ask(
          'Priya',
          "Your section is the project. Why is it the smallest drawing? Swap it with the render. I'll hold the other end.",
        );
      }
    },
  });
  // ---- the tutor at a desk crit, and the student under it
  {
    const s = S['2w0'],
      c = Math.cos(s[2]),
      n = Math.sin(s[2]);
    P({
      at: [s[0] - n * 0.15 + c * 0.75, Y, s[1] - c * 0.15 - n * 0.75],
      h: s[2] + 0.5,
      pose: 'talk',
      look: { like: 'prof', sex: 'f', skin: '#c08a62', hair: 'bob', hairC: '#4a4543', glasses: 'round' },
      name: 'Ms Halim, studio tutor',
      hours: [13.5, 18.5],
      lines: [
        'Where is north? No, on the drawing.',
        'I like it. Now take away half.',
        'Draw the section first, then talk to me.',
        'What happens when it rains?',
        'You have designed a very good corridor. Where is the building?',
        'Print it. A screen hides everything.',
      ],
      talk: async (api) => {
        if (api.flag('tutor') === day(api.S))
          return void (await api.ask(
            'Ms Halim',
            ['Did you change it? Then change it, then come.', 'I have six more tables. Go and draw.'][Math.floor(api.hour) % 2],
          ));
        const r = await api.ask('Ms Halim', "You're next, or are you hiding? Ten minutes. What do you want to talk about?", [
          ['My section', 'sec'],
          ['My concept', 'con'],
          ['Just passing by', 'no'],
        ]);
        if (r === 'no') return void (await api.ask('Ms Halim', 'Everybody is just passing by in week 9.'));
        api.flag('tutor', day(api.S));
        api.pass(20);
        api.sfx('note');
        if (r === 'sec') {
          const q = await api.ask('Ms Halim', 'She turns your drawing upside down, and it is better. "So who stands here?"', [
            ['Aunties, after the market', 'who'],
            ['It is a circulation space', 'circ'],
          ]);
          if (q === 'who') {
            api.fx({ sanity: 8 });
            bump(api, 'model', 0.05);
            api.sfx('good');
            await api.ask('Ms Halim', 'Good. Now draw them. Give them somewhere to sit and a fan.');
          } else {
            api.fx({ sanity: -3 });
            await api.ask('Ms Halim', 'So it is a corridor. Call it a corridor. Then make it a good one.');
          }
        } else {
          const q = await api.ask('Ms Halim', 'One sentence. No "liminal".', [
            ['A void deck you can live in', 'a'],
            ['It is about the in-between', 'b'],
          ]);
          if (q === 'a') {
            api.fx({ sanity: 9 });
            api.sfx('good');
            await api.ask('Ms Halim', 'That I understand. Say it exactly like that on Friday, then stop talking.');
          } else {
            api.fx({ sanity: -4 });
            await api.ask('Ms Halim', 'In between what and what?');
          }
        }
      },
    });
  }
  P({
    ...seat('2w0'),
    pose: 'sit',
    look: { like: 5, sex: 'f', skin: '#efc6a4', hair: 'bangs', hairC: '#231c1a', top: 'tee', topC: '#d9674a', bag: null },
    name: 'Hui Min',
    hours: [12, 30],
    lines: [
      'She said "interesting". Is that good interesting?',
      'I drew the stairs going up into a wall. Nobody noticed yet.',
      'My whole table shakes when they run the train. Free vibration test.',
      "I changed the concept. Again. It's bolder now, like smaller.",
      'You want grapes? They are my dinner.',
    ],
    talk: async (api) => {
      if (api.hour > 13.5 && api.hour < 18.5)
        return void (await api.ask('Hui Min', "Shh. She is looking at my plan. She hasn't said anything for two minutes."));
      const r = await api.ask('Hui Min', 'Tell me the truth. Which one: the tower or the courtyard?', [
        ['Tower', 't'],
        ['Courtyard', 'c'],
        ['The one you like drawing', 'l'],
      ]);
      if (once(api, 'huimin')) api.fx({ sanity: r === 'l' ? 6 : 3 });
      await api.ask(
        'Hui Min',
        {
          t: 'Everyone says tower. Okay, courtyard.',
          c: 'Yes. It gets breeze. And I already glued it.',
          l: "Oh. Oh no. It's the staircase.",
        }[r],
      );
    },
  });
  // ---- exchange student
  P({
    ...seat('3e2'),
    pose: 'type',
    look: { like: 9, sex: 'm', skin: '#edc3a0', hair: 'curly', hairC: '#5b3a26', top: 'linen', topC: '#e9e6dc', stub: true, bag: null },
    name: 'Matteo, on exchange',
    hours: [10, 24],
    lines: [
      "In Milano we also don't sleep, but outside, with wine.",
      'You have a mug? I have a moka pot. Do not tell the fire warden.',
      'Uncle at the canteen taught me "siew dai". I am home now.',
      'Why is it eighteen degrees inside and thirty-three outside?',
      'I drew a piazza. They told me: beautiful, now where is the roof.',
      'What is "bo jio"? Everybody says it to me with sad eyes.',
    ],
    talk: async (api) => {
      const r = await api.ask('Matteo', 'My piazza is empty at noon. In Italy, this is the best hour. Here, nobody. Why?', [
        ["Bro, it's 34 degrees", 'hot'],
        ['Put a roof, sell kopi', 'kopi'],
        ['Bring them prata', 'prata'],
      ]);
      if (once(api, 'matteo')) {
        api.fx({ sanity: 5, energy: r === 'kopi' ? 5 : 0 });
        api.sfx('ok');
      }
      await api.ask(
        'Matteo',
        {
          hot: 'So the shadow is the piazza. Aspetta. I write this down.',
          kopi: 'You are a genius. Here, espresso from the illegal pot.',
          prata: 'Tonight, eleven, yes? See, now I jio.',
        }[r],
      );
    },
  });
  // ---- uncle who knows everybody
  {
    const q = ['door1', 'aisle1', 'aisle2', 'aisle1'].map((k) => at[k]);
    P({
      at: [q[0][0], Y, q[0][2]],
      pose: 'walk',
      path: q.map((p) => [p[0], p[2]]),
      speed: 0.7,
      look: { like: 'cleaner', sex: 'm', skin: '#a66f4a', prop: 'mop' },
      name: 'Uncle Rahmat',
      hours: [5.5, 10.5],
      lines: [
        'Morning, morning. This one you still want or rubbish?',
        "Six o'clock I come, the boy with the blanket already here. Or still here.",
        'I never throw models. Even the ugly one. Twelve years, I never.',
        'Your batch very messy. But last batch, wah, got one pigeon.',
        'You eat breakfast? Canteen kopi open at seven.',
        'The girl by the window finish early every time. I tell her, teach the rest.',
      ],
      talk: async (api) => {
        const r = await api.ask('Uncle Rahmat', 'Ah, Leme! Your table I go around. I scared to move, later the building collapse.', [
          ['Help him with the card bin', 'help'],
          ['Who slept here last night?', 'who'],
          ['Morning, uncle', 'hi'],
        ]);
        const f = once(api, 'uncle');
        if (r === 'help') {
          if (f) api.fx({ sanity: 9, energy: -3 });
          api.pass(10);
          api.sfx('drop');
          await api.ask('Uncle Rahmat', 'Good. Here, somebody throw away this balsa, brand new. You take. I never see anything.');
          api.flag('balsa', (api.flag('balsa') ?? 0) + (f ? 2 : 0));
        }
        if (r === 'who')
          await api.ask(
            'Uncle Rahmat',
            "Jun Wei, three nights. The one with three laptops, two nights. And one more in the sleeping bag, I don't know who. I put the light softer.",
          );
        if (r === 'hi') {
          if (f) api.fx({ sanity: 4 });
          await api.ask('Uncle Rahmat', 'Morning. Go wash face. Then draw.');
        }
      },
    });
  }
  // ---- the group around the shared site model
  {
    const t = async (api, who) => {
      if (api.flag('siteGlue') === day(api.S))
        return void (await api.ask(who, 'We glued it. Nobody is allowed to talk about north any more.'));
      const r = await api.ask(who, "You decide. Zhi Hao built his quarter at 1:200, Ben at 1:250, and it doesn't meet in the middle.", [
        ["Rebuild Ben's quarter together", 're'],
        ['Put a road in the gap', 'road'],
        ['Not my group', 'no'],
      ]);
      if (r === 'no') return void (await api.ask('Farah', 'Smart.'));
      api.flag('siteGlue', day(api.S));
      if (r === 're') {
        api.pass(40);
        api.fx({ sanity: 8, energy: -5 });
        bump(api, 'site', 0.08);
        api.sfx('good');
        await api.ask('Ben', "Forty minutes. We could have done this at two o'clock. Thank you, seriously.");
      } else {
        api.fx({ sanity: 5 });
        api.sfx('ok');
        await api.ask('Zhi Hao', 'A road. Eight millimetres wide. In real life that is a river of taxis. Okay, done.');
      }
    };
    P({
      ...by('siteS'),
      pose: 'talk',
      look: { like: 16, sex: 'f', skin: '#c98f68', hair: 'tudung', tudungC: '#7b8f7a', top: 'long', topC: '#e0d8c6', bag: null },
      name: 'Farah',
      hours: [11, 27],
      lines: [
        'It is ONE site. Why do we have two norths?',
        'I will glue both of you to this table.',
        'Who printed the context at 1:250? Raise hand.',
        'I said contour lines, not lasagne.',
      ],
      talk: (a) => t(a, 'Farah'),
    });
    P({
      ...by('siteE'),
      pose: 'talk',
      look: { like: 3, sex: 'm', skin: '#e6b996', hair: 'swept', top: 'tee', topC: '#33506e', bag: null },
      name: 'Zhi Hao',
      hours: [11, 27],
      lines: [
        'My half is correct. I measured with my heart.',
        'If we shift the river nobody will know.',
        'The laser slot is at four. Can we fight after four?',
        'Technically, north is a feeling.',
      ],
      talk: (a) => t(a, 'Zhi Hao'),
    });
    P({
      ...by('siteN'),
      pose: 'talk',
      look: { like: 8, sex: 'm', skin: '#dba985', hair: 'curtain', top: 'tee', topC: '#e6b04a', w: 0.6, bag: null },
      name: 'Ben',
      hours: [11, 27],
      lines: [
        'The file said 1:250. The file! Not me.',
        "I can rebuild my side by dinner. Which dinner, I won't say.",
        "I'll buy prata for everyone. Case closed?",
        'Why is everybody looking at my quarter.',
      ],
      talk: (a) => t(a, 'Ben'),
    });
  }
  // ---- crashed file
  {
    P({
      ...seat('1w2'),
      pose: 'sit',
      look: { like: 2, sex: 'f', skin: '#f0c8a8', hair: 'bun', top: 'hoodie', topC: '#a9b7c9', glasses: 'round', bag: null },
      name: 'Wen Xin',
      hours: [14.5, 30],
      lines: [
        'It\'s fine. It\'s fine. It says "not responding". Me too.',
        'Autosave was off. Who turns it OFF?',
        'final_FINAL_v7. I should have stopped at final.',
        "If I don't touch it, maybe it feels bad and comes back.",
        'I saved at 11 am. It is not 11 am.',
      ],
      talk: async (api) => {
        if (api.flag('wenxin') === day(api.S))
          return void (await api.ask('Wen Xin', 'I save every five minutes now. My fingers do it in my sleep.'));
        const r = await api.ask('Wen Xin', 'It crashed. Four hours of facade. Can you look?', [
          ['Dig in the backup folder', 'bak'],
          ['Sit with her, say nothing', 'sit'],
          ['Have you tried v6?', 'v6'],
        ]);
        api.flag('wenxin', day(api.S));
        if (r === 'bak') {
          api.pass(15);
          api.sfx('good');
          api.fx({ sanity: 9, energy: -2 });
          await api.ask('Wen Xin', "There's one from 2.10 pm?! I love you. Platonically. I will name a column after you.");
        }
        if (r === 'sit') {
          api.pass(10);
          api.fx({ sanity: 6 });
          await api.ask('Wen Xin', "... Okay. It was an ugly facade. I'll draw a better one.");
        }
        if (r === 'v6') {
          api.fx({ sanity: -2 });
          await api.ask('Wen Xin', 'v6 is a different building.');
        }
      },
    });
  }
  // ---- renders on three laptops, wants your laser slot
  P({
    ...seat('3w1'),
    pose: 'type',
    look: { like: 11, sex: 'm', skin: '#8a5a3c', hair: 'short', hairC: '#171413', top: 'tee', topC: '#23262b', stub: true, bag: null },
    name: 'Dinesh',
    hours: [12, 30],
    lines: [
      'Three laptops, one render. They are keeping each other warm.',
      "Don't touch the table. Don't touch the extension cord. Don't breathe near the blue one.",
      'Eleven hours left. It said that this morning also.',
      'I put people in the render. They look happier than us.',
      "If it finishes before two, I'll cry a bit.",
    ],
    talk: async (api) => {
      if (api.flag('slot'))
        return void (await api.ask(
          'Dinesh',
          api.flag('slot') === 'gave'
            ? 'I used your slot. It cut everything. I owe you one laser, for life.'
            : "No slot, no plates. I'm folding paper now. It's kind of nice?",
        ));
      const r = await api.ask(
        'Dinesh',
        "You have a laser slot tomorrow, right? 9 am. I'll swap you: my Thursday 4 pm, and $6 for dinner.",
        [
          ['Deal. Take the 9 am', 'gave'],
          ['Keep the money, just take it', 'free'],
          ['Sorry, I need it', 'no'],
        ],
      );
      if (r === 'no') {
        api.flag('slot', 'kept');
        api.fx({ sanity: -2 });
        bump(api, 'laser', 0.05);
        await api.ask('Dinesh', "Fair. Everybody needs it. That's why it's called a slot, not a hole.");
      } else {
        api.flag('slot', 'gave');
        api.fx(r === 'free' ? { sanity: 10 } : { cash: 6, sanity: 3 });
        api.sfx('good');
        await api.ask(
          'Dinesh',
          r === 'free'
            ? 'Serious? Okay. When this render finishes, the person in the front is you.'
            : 'Nice. Pleasure doing business in week 9.',
        );
      }
    },
  });
  // ---- foam, glue, and your ruler
  P({
    ...seat('2e2'),
    pose: 'cut',
    look: { like: 14, sex: 'f', skin: '#e6b996', hair: 'pony', top: 'tee', topC: '#4f9c93', bag: null },
    name: 'Kai Ting',
    hours: [9, 27],
    lines: [
      'Iteration nine. Same as iteration two but with feelings.',
      'There is foam in my shoes. There is foam in my rice.',
      'What ruler? Oh. This ruler. It was just here.',
      'The trick is one long cut. Not ten small sad cuts.',
      'I named all of them. This one is Gerald.',
    ],
    talk: async (api) => {
      const r = await api.ask('Kai Ting', 'Eh, you got glue? Mine finished. Middle of a corner some more.', [
        ['Lend the whole bottle', 'all'],
        ['Just one squeeze', 'bit'],
        ['Which massing is best?', 'mass'],
      ]);
      const f = once(api, 'kaiting');
      if (r === 'all') {
        if (f) {
          api.fx({ sanity: 6 });
          api.flag('owed', 1);
        }
        api.sfx('ok');
        await api.ask('Kai Ting', "Legend. I'll return it. I will really return it. Look at my face.");
      }
      if (r === 'bit') {
        if (f) api.fx({ sanity: 3 });
        await api.ask('Kai Ting', "One squeeze. I'm making it last like toothpaste.");
      }
      if (r === 'mass') {
        const q = await api.ask('Kai Ting', 'Nine of them. The orange one is number eight. Honest answer.', [
          ['Number eight, it has a hole for wind', 'hole'],
          ['They all look the same', 'same'],
        ]);
        if (f) {
          api.fx({ sanity: q === 'hole' ? 6 : 2 });
          if (q === 'hole') bump(api, 'model', 0.03);
        }
        await api.ask(
          'Kai Ting',
          q === 'hole'
            ? 'Gerald! I knew it. And you should steal the hole for yours, really.'
            : 'Rude. But also my tutor said that. Okay, number eight, bigger hole.',
        );
      }
    },
  });
  // ---- somebody asleep, all morning
  P({
    ...seat('5w0'),
    pose: 'sleep',
    look: 4,
    name: 'somebody asleep',
    hours: [8, 12.5],
    lines: ['Zzz.', 'Mmh. Is it Friday.', 'Five minutes. I said five minutes.', "Don't cut. Measure ... first."],
    talk: async (api) => {
      const r = await api.ask('Somebody', 'Fast asleep, one hand still holding a scale ruler.', [
        ['Pull the blanket up', 'b'],
        ['Leave them', 'l'],
      ]);
      if (r === 'b') {
        if (once(api, 'blanket')) api.fx({ sanity: 5 });
        api.toast('They mumble "thanks, ma".');
      }
    },
  });
  // ---- quiet workers, mostly at night
  for (const [id, look, name, hours, pose, lines] of [
    [
      '4e2',
      { like: 15, sex: 'f', skin: '#c98f68', hair: 'tudung', tudungC: '#b98a96', bag: null },
      'Aisyah',
      [9, 30],
      'type',
      [
        'I trim one line, five others open. Life.',
        'Year 3 studio is louder. We just suffer quietly.',
        "There's pandan cake by the kettle. Go now, before Section B.",
        'At night everybody is nicer. Must be the lights.',
      ],
    ],
    [
      '5e1',
      { like: 10, sex: 'm', bag: null },
      'Reuben',
      [19, 30],
      'type',
      [
        'I only work after dinner. In the day there are too many opinions.',
        'You hear that? No? Exactly. The aircon died.',
        'Last bus gone already, so. Might as well design.',
        "My plan has eleven toilets. I don't know how it happened.",
      ],
    ],
    [
      '4w0',
      { like: 13, sex: 'f', hair: 'bob', bag: null },
      'Shu Ting',
      [13, 28],
      'cut',
      [
        "I'm cutting forty trees. Forest by midnight.",
        'If you sneeze I will scream.',
        'Balsa only splits when you are proud.',
        'My fingers have a layer of glue. New fingerprints.',
      ],
    ],
    [
      '5w2',
      { like: 6, sex: 'm', top: 'tee', bag: null },
      'Gabriel',
      [10, 26],
      'cut',
      [
        "Is this straight? Don't answer.",
        'Site model weighs six kilos. I used the good card.',
        'I bought the boba for the cup. The cup is a water tower now.',
        'Who took the green stool, it is load bearing.',
      ],
    ],
    [
      '0w1',
      { like: 1, sex: 'f', skin: '#c98f68', hair: 'tudung', tudungC: '#54607a', bag: null },
      'Nurul',
      [9, 29],
      'cut',
      [
        'Context buildings: 62. Finished: 9.',
        'I put my own house inside the site model. Small small.',
        'Roof first or walls first? I ask every year.',
        'The trick is a good playlist and low standards.',
      ],
    ],
    [
      '0e0',
      { like: 17, sex: 'm', hair: 'curtain', bag: null },
      'Kenji',
      [9, 30],
      'type',
      [
        'One more viewport and then I sleep.',
        'I said that at ten.',
        'My lineweights are very emotional tonight.',
        'Your eyes also seeing grid lines when you close them?',
      ],
    ],
  ])
    P({ ...seat(id), pose, look, name, hours, lines });
  // ---- review space, corridor, night
  P({
    ...by('rehearse'),
    pose: 'talk',
    look: { like: 18, sex: 'm', skin: '#c08a62', hair: 'short', top: 'shirt', topC: '#dfe3e6', bag: null },
    name: 'Syafiq, rehearsing',
    hours: [10, 22],
    lines: [
      '"Good morning, panel. My project is about ... wait."',
      '"As you can see." No. They can see. Don\'t say that.',
      'Three minutes and forty seconds. Must cut the childhood story.',
      'I talk to the chairs. The chairs are very critical.',
      'The second chair from the left hates me.',
    ],
    talk: async (api) => {
      const r = await api.ask('Syafiq', 'Can you be the jury for one minute? Ask me something nasty.', [
        ['"Where is the fire escape?"', 'fire'],
        ['"What do you hate about it?"', 'hate'],
        ['"Very nice, thank you."', 'nice'],
      ]);
      api.pass(8);
      if (once(api, 'syafiq')) {
        api.fx({ sanity: r === 'nice' ? 3 : 6 });
        if (r !== 'nice') bump(api, 'notes', 0.05);
      }
      api.sfx('note');
      await api.ask(
        'Syafiq',
        {
          fire: "It's ... oh no. It's ... behind you. Okay, I need to go and draw a staircase.",
          hate: "The lobby. It's ugly. Wait, that felt really good to say.",
          nice: "That is the scariest one. When they say that, it's over.",
        }[r],
      );
    },
  });
  P({
    ...by('jury', 1.3, 0.2),
    pose: 'sit',
    seat: 0.47,
    look: { like: 19, sex: 'm', skin: '#dba985', hair: 'crop', top: 'linen', topC: '#3b3f44', glasses: 'round', age: 0.3, bag: null },
    name: 'Mr Koh, teaching assistant',
    hours: [13, 18],
    lines: [
      'I sat where you sit. The chairs were worse.',
      'Pin the section at eye level. Tall jury, short jury, all have eyes.',
      'Bring blu-tack. Nobody ever brings blu-tack.',
      'If the model falls, keep talking.',
      'They always ask about the toilets.',
    ],
  });
  P({
    ...by('phone'),
    pose: 'phone',
    look: { like: 20, sex: 'f', hair: 'long', bag: 'tote' },
    name: 'Alicia',
    hours: [18, 25],
    lines: [
      '"Yes ma, I ate. Yes, rice."',
      '"No ma, not a contractor. Architect."',
      '"Sunday, ma. I come back Sunday. With laundry."',
      '"It\'s not empty, ma, there are like thirty people here."',
    ],
    talk: async (api) => {
      const r = await api.ask('Alicia', 'She covers the phone. "My mum wants to know if there\'s anybody responsible here."', [
        ['"Hello auntie, she\'s eating well!"', 'y'],
        ['Shake your head slowly', 'n'],
      ]);
      if (once(api, 'alicia')) api.fx({ sanity: 5 });
      await api.ask(
        'Alicia',
        r === 'y'
          ? '"See, ma. Leme says so." Now she wants to feed you also. Sunday, soup, no choice.'
          : 'She laughs so hard that she has to hang up.',
      );
    },
  });
  P({
    ...by('noodle', 0.5, 0.35),
    h: at.noodle[3] + 2.4,
    pose: 'stand',
    look: { like: 21, sex: 'f', skin: '#c98f68', hair: 'perm', top: 'long', topC: '#2d2f33', prop: 'cup', bag: null },
    name: 'Nadia, final year',
    hours: [19.5, 30],
    lines: [
      'I came down for hot water. Level five kettle is the good kettle.',
      'Thesis is the same as this, but lonelier. Enjoy your noise.',
      'In the end they remember one drawing. Make one good drawing.',
      "We used to have a fish in this studio. Don't ask.",
      'Nobody ever said "I wish I slept less in week 9".',
    ],
    talk: async (api) => {
      const r = await api.ask('Nadia', 'You have the week 9 face. Ask me one thing.', [
        ['Does it get better?', 'a'],
        ['What does the jury want?', 'b'],
        ['What about the fish?', 'c'],
      ]);
      const f = once(api, 'nadia');
      if (f) {
        api.fx({ sanity: 7 });
        if (r === 'b') bump(api, 'panels', 0.04);
      }
      await api.ask(
        'Nadia',
        {
          a: "It gets different. You get faster, then the projects get bigger. But you also find your people. They're usually here at 1 am.",
          b: 'They want to understand it in ten seconds and then disagree with you for ten minutes. Give them the ten seconds.',
          c: "His name was Mullion. He lived in a site model of Marina Bay. He retired to somebody's auntie.",
        }[r],
      );
    },
  });
  {
    const q = ['walk0', 'walk1', 'walk2', 'walk1'].map((k) => at[k]);
    P({
      at: [q[0][0], Y, q[0][2]],
      pose: 'walk',
      path: q.map((p) => [p[0], p[2]]),
      speed: 0.9,
      look: { like: 'guard', sex: 'm', skin: '#7a4d33' },
      name: 'Officer Selvam',
      hours: [22, 30],
      lines: [
        "I don't chase you. I only count. Tonight thirty-one.",
        "Somebody's render is beeping. I don't touch.",
        'Last term one fellow slept in the locker. The big one.',
        'You all, ah. My daughter wants to do this course. I show her the photos.',
        'Lights stay on. I know, I know.',
      ],
    });
    P({
      at: [q[2][0], Y, q[2][2]],
      pose: 'walk',
      path: [q[2], q[1], q[0], q[1]].map((p) => [p[0], p[2]]),
      speed: 1.3,
      look: { like: 22, sex: 'm', bag: 'sling', tube: true },
      name: 'Clarence, with a rolled A1',
      hours: [9, 21],
      lines: [
        "The plotter ate it. Second time. I'm going back.",
        'Bridge is faster than the lift. Trust.',
        "Don't bend, don't bend, don't bend.",
        'Print room queue is four people and one of them is crying.',
      ],
    });
  }
}
