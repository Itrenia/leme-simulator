// Fab Lab: who is there, what they say, what one can do. Used by fablab.js only.
const PI = Math.PI,
  pick = (a) => a[Math.floor(Math.random() * a.length)];
export function folk(L) {
  const { ctx, W, r0, Y2, G, U, GM, UM, LX } = L,
    day = L.day;
  const at = (x, z, y = 0) => {
      const [X, Z] = W(x, z);
      return [X, y, Z];
    },
    w = (p) => at(...p);
  const F = (api, k, v) => api.flag('fab_' + k, v),
    today = (api, k) => F(api, k) === day(api.S),
    mark = (api, k) => F(api, k, day(api.S)),
    has = (S, k) => S.flags?.['fab_' + k] === day(S);
  const open = (h) => (h >= 8 && h < 22 ? true : 'Machines are locked. Back at 8 am.');
  const spot = (id, x, z, y, text, act, o = {}) => ctx.spot({ id: 'fab-' + id, at: at(x, z, y), text, act, ...o });
  /** Lines in turn, and now and then something to decide first. */
  const person = (x, z, y, h, o, first) => {
    let n = 0,
      lines = o.lines;
    ctx.person({
      at: at(x, z, y),
      h: r0 + h,
      ...o,
      talk: async (api) => {
        if (first && (await first(api))) return;
        const meet = !n;
        await api.ask(o.name, lines[n++ % lines.length]);
        if (meet) api.fx({ sanity: 2 });
      },
    });
  };

  // ================================================================ level 1: things

  // ================================================================ level 2: things
  const P = [38.3, -17.2];
  const free = (d, h) => {
      const o = [];
      for (let k = Math.max(9, Math.floor(h)); k < 22; k++) for (let m = 0; m < 6; m++) if (m !== 3 && !L.taken(d, m, k)) o.push([m, k]);
      return o;
    },
    hh = (k) => `${k > 12 ? k - 12 : k} ${k < 12 ? 'am' : 'pm'}`;
  spot('slots', 23.6, -10.7, Y2, 'Book a laser slot', async (api) => {
    const d = day(api.S),
      h = api.hour,
      me = F(api, 'slot'),
      own = me?.d === d ? me : null,
      fr = free(d, h).slice(0, 3),
      opt = fr.map(([m, k]) => [`${hh(k)}, machine ${m + 1}`, { m, h: k }]);
    if (own) {
      const v = await api.ask(
        'Booking screen',
        `You have ${hh(own.h)} on machine ${own.m + 1}.${Math.floor(h) === own.h ? ' That is now. Run.' : ''}`,
        [
          ['Keep it', 0],
          ['Swap for an evening slot', 1],
          ['Give it back', 2],
        ],
      );
      if (v === 1) {
        const e = free(d, Math.max(18, h)).pop();
        if (e) {
          F(api, 'slot', { d, m: e[0], h: e[1] });
          api.sfx('ok');
          api.toast(`Swapped to ${hh(e[1])}. Somebody else is very happy now.`);
        } else api.toast('Evening is full. Evening is always full.');
      }
      if (v === 2) {
        F(api, 'slot', { d: '' });
        api.fx({ sanity: 3 });
        api.toast('Slot released. It was gone again in four seconds.');
      }
      return;
    }
    const v = await api.ask(
      'Booking screen',
      opt.length
        ? 'Green is free. Machine 4 is "waiting for a lens" since orientation week.'
        : 'Everything is purple. All of it. Till ten tonight.',
      [...opt, ['Swap with somebody for a kopi, $1.60', 'swap'], ['Leave it', null]],
    );
    if (!v) return;
    if (v === 'swap') {
      if (api.S.cash < 1.6) {
        api.toast('You cannot even afford the bribe.');
        api.sfx('bad');
        return;
      }
      const k = Math.min(21, Math.max(9, Math.floor(h) + 1));
      api.fx({ cash: -1.6 });
      F(api, 'slot', { d, m: 2, h: k });
      api.sfx('good');
      api.toast(`${L.names[k % 10]} wanted sleep more than plywood. ${hh(k)}, machine 3 is yours.`, 4.5);
      return;
    }
    F(api, 'slot', { d, ...v });
    api.sfx('good');
    api.fx({ sanity: 4 });
    api.toast(`Booked: ${hh(v.h)}, machine ${v.m + 1}. Set an alarm. Set two.`, 4);
  });
  spot('balcony', 30, -0.9, Y2, 'Look over at the canteen', async (api) => {
    const h = api.hour,
      t =
        h >= 11.5 && h < 13.5
          ? 'The chicken rice queue is out of the door. Twenty minutes, at least.'
          : h >= 7 && h < 20.5
            ? 'No queue at the canteen. This is a sign. You ignore it, for the model.'
            : 'Canteen shutters down. One light still on in studio, level 5. You know who.';
    api.sfx('ok');
    api.pass(4, false);
    api.fx({ sanity: today(api, 'balc') ? 1 : 6 });
    mark(api, 'balc');
    api.toast(t, 4.5);
  });
  // ================================================================ level 1: people
  const scars = [
    ['This one, left thumb?', 'Chisel, 1998. I was looking at the clock. Since then I do not wear a watch, I look at the wood.'],
    ['The long one on the arm?', 'Sheet of acrylic. No goggles, no sleeves, very handsome that day. Eleven stitches, still handsome.'],
    ['The eyebrow?', 'Durian. Not everything is a workshop story.'],
  ];
  person(
    28.6,
    -12.95,
    0,
    PI,
    {
      name: 'Uncle Seng',
      look: 'uncle',
      hours: [8, 19],
      lines: [
        'Measure twice, cut once. You all measure zero times and cut five.',
        'Loose sleeves, long hair, lanyard: tie, tie, take off. Then we talk.',
        'This table saw is older than you. It has never had a deadline and it has never been late.',
        'I am not angry. This is my safety voice.',
        'Last year one boy made a chair with three legs. By accident. It got an A. I still think about it.',
        'You eat already? Nobody operates my machines on bubble tea only.',
      ],
    },
    async (api) => {
      if (today(api, 'uncle')) return false;
      mark(api, 'uncle');
      const v = await api.ask('Uncle Seng', 'You are looking at my hands. Everybody looks. Go on, ask.', [
        ...scars.map((q, i) => [q[0], i]),
        ['Not looking, Uncle', 9],
      ]);
      await api.ask('Uncle Seng', v === 9 ? 'Good answer. Eyes on the blade, not on the uncle.' : scars[v][1]);
      api.fx({ sanity: 5 });
      return true;
    },
  );
  person(2.7, -8.3, 0, 0, {
    name: 'Nora, at the counter',
    look: 'staff',
    pose: 'sit',
    seat: 0.62,
    hours: [8.5, 18],
    lines: [
      'Sign in, sign out. If there is a fire I want to know how many of you to count.',
      'The caliper box has twelve slots and seven calipers. I am not accusing anyone.',
      'Slippers count: nine today. My record is 23, week 13.',
      'If you want laser this afternoon, look at the screen upstairs first. Then come back and be sad here.',
      'Lost and found: three water bottles, one shoe, a full-size plaster hand.',
    ],
  });
  person(24.7, -17.25, 0, PI, {
    name: 'Hakim, second year',
    look: 6,
    pose: 'cut',
    hours: [10, 20],
    lines: [
      'I am only taking off half a millimetre. For the past forty minutes.',
      'My base was square this morning. Now it is more of a feeling.',
      'Uncle Seng said "not bad". I am going to put that in my portfolio.',
      'Do you have 240 grit? This one is basically paper now.',
      'Dust mask off, I taste plywood. Dust mask on, my glasses fog. Pick one.',
    ],
  });
  person(36, -21, 0, 0, {
    name: 'Dinesh, with a sheet of MDF',
    look: 11,
    pose: 'walk',
    path: [
      [22, -20.8],
      [50, -20.8],
      [50, -21.6],
      [22, -21.6],
    ].map(([x, z]) => W(x, z)),
    hours: [9, 21],
    lines: [
      'Mind your head. Mind your knees. Mind my MDF.',
      'This was supposed to fit in the lift. Everything is supposed to fit in the lift.',
      'My group mate said "just carry it over". My group mate is at home.',
      'Do you know if L1 is free? I will take L1. I will take anything.',
    ],
  });
  person(33.5, -4.9, 0, PI, {
    name: 'Wen Li, master of glue',
    look: 8,
    pose: 'talk',
    hours: [11, 23],
    lines: [
      'It is a joint without nails. It is also, right now, a joint without strength.',
      'Hold this. Not like that. Okay, now you live here.',
      'We looked at the old timber house for two hours. Those carpenters had no undo button.',
      'White glue: 30 minutes. Super glue: 3 seconds, plus my finger.',
    ],
  });
  person(
    8.4,
    -6.2,
    0,
    0.4,
    {
      name: 'Marcus, first year',
      look: 13,
      pose: 'phone',
      hours: [9, 19],
      lines: [
        'Is it normal that the machine asked if I am sure?',
        'Everyone says "check your line weights". Nobody says where they are.',
        'My friend cut in 1:200 and got an ant hotel. I will not be that person.',
      ],
    },
    async (api) => {
      if (today(api, 'marcus')) return false;
      mark(api, 'marcus');
      const v = await api.ask(
        'Marcus, first year',
        'Hi, is my file okay? House, 1:50, one A3 sheet. It says the front door is 4.2 centimetres. Wide. That is... good?',
        [
          ['Your file is in centimetres, not millimetres', 1],
          ['It is very welcoming', 2],
          ['How many rooms fit on the sheet?', 3],
        ],
      );
      if (v === 1) {
        api.fx({ sanity: 7 });
        await api.ask('Marcus, first year', 'Oh. OH. So the 40 sheets it asked for... Thank you. I was about to pay for 40 sheets.');
      } else if (v === 2) {
        api.fx({ sanity: 2 });
        await api.ask('Marcus, first year', 'Yes, that is my concept! ...Wait. You are laughing. Why are you laughing?');
      } else {
        api.fx({ sanity: 5 });
        await api.ask('Marcus, first year', 'One. Half of one. The toilet goes off the edge. Okay. I see it. I see it now.');
      }
      api.sfx('ok');
      return true;
    },
  );
  person(10, -13.4, 0, 0, {
    name: 'Auntie Ros, night cleaner',
    look: 'auntie',
    pose: 'walk',
    path: [
      [12.4, -14],
      [6.6, -22.5],
      [7.6, -23],
      [13, -15.4],
    ].map(([x, z]) => W(x, z)),
    hours: [20, 26.5],
    speed: 0.8,
    lines: [
      'I sweep here at nine, at ten, at eleven. The dust also has overtime.',
      'You all sleep where? I see the shoes under the table, I sweep around.',
      'Yesterday I throw away a small house by mistake. The boy said never mind, it was the wrong scale.',
      'Eat something. The robot boys left a biscuit tin upstairs, go.',
    ],
  });

  // ================================================================ level 2: people
  const smell = {
    2: ['MDF', 'Sweet, like burnt cardboard. MDF, 3 mm, and you did not mask it.'],
    4: ['plywood', 'Campfire with a bit of glue. Birch ply. Turn your speed up next time.'],
    8: ['acrylic', 'Pear sweets. Acrylic, clear, and you peeled the film too early.'],
  };
  person(
    28.2,
    -15.2,
    Y2,
    0,
    {
      name: 'Farhan, lab technician',
      look: 'staff',
      pose: 'stand',
      hours: [9.5, 22],
      lines: [
        "I do not need to see the bed. Machine 2 is cutting plywood, machine 1 is cutting somebody's budget.",
        'PVC makes chlorine. Chlorine makes me fill in forms. No PVC.',
        'Flame bigger than a birthday candle: lid closed, stop button, call me. In that order. Do not film it first.',
        'Machine 4 needs a lens. The lens needs a form. The form needs a machine 4 number that does not exist.',
        'If you leave a cut alone to get coffee, I will know. I always smell it before you see it.',
        'Hairlines are 0.01. Not 0.1. Not "thin". 0.01.',
      ],
    },
    async (api) => {
      const m = F(api, 'mat');
      if (today(api, 'smell')) return false;
      mark(api, 'smell');
      const v = await api.ask('Farhan, lab technician', 'Wait. Do not tell me. *sniffs your sleeve*', [
        ['What is it?', 1],
        ['Please do not smell me', 2],
      ]);
      if (v === 2) {
        await api.ask('Farhan, lab technician', 'Fair. Kopi, though. And no lunch.');
        return true;
      }
      await api.ask(
        'Farhan, lab technician',
        smell[m]?.[1] ??
          (today(api, 'sand')
            ? 'Belt sander, 240 grit, today. Good. Patience has a smell.'
            : 'Grey board and white glue. And fear. When is your crit, Friday?'),
      );
      api.fx({ sanity: 6 });
      api.sfx('ok');
      return true;
    },
  );
  person(
    LX(2),
    -16.95,
    Y2,
    PI,
    {
      name: 'Cheryl, five more minutes',
      look: 2,
      pose: 'cut',
      hours: [10, 22],
      lines: [
        'Five more minutes. Really. It is just the site, and the trees, and the people.',
        "Estimated time: 4 minutes. It said that at two o'clock.",
        'I have 212 people at 1:200. Each one has a bag. I regret the bags.',
        'If the cut does not go through I will bite it off.',
        'Do not look at the queue. If we do not look, it is not there.',
      ],
    },
    async (api) => {
      const me = F(api, 'slot'),
        d = day(api.S),
        own = me?.d === d ? me : null,
        now = own && Math.floor(api.hour) === own.h;
      if (today(api, 'cheryl')) return false;
      mark(api, 'cheryl');
      const v = await api.ask(
        'Cheryl, five more minutes',
        now
          ? 'You have the slot now, right? Can I have five more minutes? It is only the balcony railings. There are 96.'
          : 'Eh, can I ask you something. If the next person is you, I can have five more minutes, right?',
        [
          [own ? 'Take my slot, I can wait' : 'Take ten', 1],
          ['Five. I am counting', 2],
          ['It has been forty minutes', 3],
        ],
      );
      if (v === 1) {
        if (own) F(api, 'slot', { d: '' });
        api.fx({ sanity: 8, energy: 3 });
        await api.ask(
          'Cheryl, five more minutes',
          'You are a good person. Here, take my egg tart. I was saving it for a breakdown, but you need it.',
        );
      } else if (v === 2) {
        api.pass(40, false);
        api.fx({ sanity: -2 });
        await api.ask('Cheryl, five more minutes', '*forty minutes later* Okay! Done! See, five minutes. The bed is still warm for you.');
      } else {
        api.fx({ sanity: 2 });
        await api.ask(
          'Cheryl, five more minutes',
          'Forty? No. ...Okay it is forty. The trees took longer than the building. That is a concept, right?',
        );
      }
      api.sfx('ok');
      return true;
    },
  );
  person(45.7, -16.9, Y2, PI, {
    name: 'Xin Yi, printer guardian',
    look: 4,
    pose: 'stand',
    hours: [9, 23],
    lines: [
      'Clean the bed with alcohol. The other kind of alcohol is for after the crit.',
      '97 percent. Nobody touch the table. Nobody open the door.',
      'Supports are like friends. Too few and you collapse, too many and you need pliers.',
      'Somebody printed a 1:1 banana at 100 percent infill. Eleven hours. I respect it.',
      'The one with the noodles is yours? I took a photo. For education.',
    ],
  });
  person(48.1, -14.6, Y2, 0, {
    name: 'Tim, slicing',
    look: 16,
    pose: 'type',
    seat: 0.62,
    hours: [12, 24],
    lines: [
      'It says 9 hours. If I rotate it, 6 hours. If I delete the roof, 2 hours.',
      'My model is not watertight. Neither is my design, my tutor says.',
      'I am not waiting for the printer. The printer is waiting for me. It feels better this way.',
      'Do walls need thickness? Asking for my file.',
    ],
  });
  person(49.6, -7.25 + 0.0, Y2, 0, {
    name: 'Shu Min, electronics',
    look: 10,
    pose: 'type',
    seat: 0.62,
    hours: [10, 25],
    lines: [
      'Every chip has magic smoke inside. I let some out just now.',
      'The sensor works. The motor works. Together they are in a cold war.',
      'You architects always ask "can it glow?" Yes. It can always glow.',
      'If you find a tiny screw on the floor, it is mine. All of them are mine.',
    ],
  });
  // Makerspace 2: the robotics people live here
  person(21.2, -25.75, Y2, PI, {
    name: 'Jun Hao, robotics',
    look: 7,
    pose: 'type',
    seat: 0.62,
    lines: [
      'What day is it? No, do not tell me. Tell me if it is before Thursday.',
      'It turned left! It was supposed to turn right, but it turned!',
      'We do not live here. We have a toothbrush here. It is different.',
      'The robot passed the maze at 4 am. Nobody was awake to see it. It has never done it again.',
      'Open 24 hours means the room. The people are more like 21.',
    ],
  });
  person(
    22.5,
    -27.75,
    Y2,
    0,
    {
      name: 'Priya, robotics',
      look: 14,
      pose: 'type',
      seat: 0.62,
      hours: [9, 26],
      lines: [
        'It is 0.2 millimetres off. That is a lot, if you are a bearing.',
        'Your model has nicer edges than our chassis. Do not tell the others.',
        'Our robot is called Biscuit. It is not a joke, it is on the registration form.',
        'Aluminium is just MDF that went to a better school.',
      ],
    },
    async (api) => {
      const f = F(api, 'cal'),
        d = day(api.S);
      if (f?.r === 'lent' && f.d !== d) {
        F(api, 'cal', { d, r: 'back' });
        api.sfx('good');
        api.fx({ sanity: 9 });
        await api.ask('Priya, robotics', 'Your caliper! Returned, cleaned, new battery. Also a sticker. Biscuit says thank you.');
        return true;
      }
      if (f?.d === d) return false;
      const v = await api.ask(
        'Priya, robotics',
        'You have a caliper, right? A real one? The box downstairs is empty and I only need it for one bearing.',
        [
          ['Take it, bring it back', 1],
          ['Only if I can watch', 2],
          ['It is my only friend', 3],
        ],
      );
      if (v === 1) {
        F(api, 'cal', { d, r: 'lent' });
        api.fx({ sanity: 5 });
        await api.ask('Priya, robotics', 'Tomorrow. I swear on the robot.');
      } else if (v === 2) {
        F(api, 'cal', { d, r: 'seen' });
        api.pass(15, false);
        api.fx({ sanity: 7 });
        await api.ask('Priya, robotics', '21.98. See? See! I told them it was not me. Fifteen minutes with you, worth it.');
      } else {
        F(api, 'cal', { d, r: 'no' });
        api.fx({ sanity: -1 });
        await api.ask('Priya, robotics', 'Respect. I once lent mine to a mechanical guy. I got back a ruler.');
      }
      api.sfx('ok');
      return true;
    },
  );
  person(37.9, -26, Y2, -PI / 2, {
    name: 'Ariff, watching the arena',
    look: 9,
    pose: 'stand',
    hours: [10, 27],
    lines: [
      'Left. Left. LEFT. ...That is also a kind of left.',
      'It avoids walls very well. It also avoids the goal.',
      'Bet you one kopi it hits the cone. ...I was hoping you would say no.',
      'Biscuit, no. Biscuit. Biscuit!',
    ],
  });
  person(28.6, -37.4, Y2, 0, {
    name: 'Bryan, asleep on the sofa',
    look: 12,
    pose: 'sit',
    seat: 0.5,
    hours: [0, 12.5],
    lines: [
      'zzz... clear the build plate... zzz',
      'Mm. Five minutes. Wake me when it is compiled.',
      'I am not sleeping. I am in low-power mode.',
      'If my alarm rings, please tell it I went home.',
    ],
  });
  person(3.2, -3.3, Y2, PI, {
    name: 'Gwen, on the teal sofa',
    look: 18,
    pose: 'sit',
    seat: 0.5,
    hours: [11, 22],
    lines: [
      'I came for the laser. The laser came for my soul. Now I sit.',
      'If you order bubble tea I will pay you back in basswood.',
      'After an all-nighter here you go for fast food breakfast together. It is the whole reason for the all-nighter.',
      'From here you can hear which machine finishes first. It is never mine.',
      'Do not put your model on this table. Trust me. Chilli sauce.',
    ],
  });
}
