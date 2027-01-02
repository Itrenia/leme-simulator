// Campus Centre: what one can do there and who is about. Everybody here is invented.
import { gain } from './centre_close.js';
export function CENTRE_FOLK(ctx, k) {
  const { RY, PN, CT, BOARD, ISLE, BEN, sw, se, q2, WORK, PIANO, TEA, CLUB } = k,
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    PI = Math.PI;
  const spot = (id, x, y, z, text, act, o = {}) => ctx.spot({ id: 'cc-' + id, at: [x, y, z], text, act, r: 1.7, ...o });
  // ---------------------------------------------------------------- things to do
  // clubs: talking joins, the hands do the rest
  const JOIN = {
      kite: [
        'Kite Club',
        'Haziq',
        'Eh, you look like you know what a spar is. Build one here, fly it on the roof. Want to join?',
        [
          'Wind is good today. Too good. We lost Gerald the kite.',
          'Your bridle knot survived Tuesday. Everybody was impressed.',
          'Lay both spars on the board, then sail, then tail. Then it is a kite.',
        ],
      ],
      grow: [
        'Rooftop Growers',
        'Wen Jie',
        'We grow chilli and kangkong on the roof right above you. You eat what you water. Join?',
        [
          'The can on the roof fills at the tap. The tap squeaks. Good luck.',
          'A bird ate the first tomato. We have named the bird.',
          'Not the basil. The basil has had enough.',
        ],
      ],
      robot: [
        'Robotics',
        'Priya',
        'Three levers, one gripper, zero software. All four cubes in the blue tray and you are one of us.',
        [
          'Slowly on the green lever. Slowly. SLOWLY.',
          'The arm is called Kevin. Kevin is trying his best.',
          'We won a prize for this. The prize was more levers.',
        ],
      ],
      badge: [
        'Badge Club',
        'Farah',
        'Draw it big, pull the arm hard, wear it small. We have no other rules. Join?',
        [
          'Somebody made forty of the same cat. We respect that.',
          'Pull until it goes crunch. No crunch, no badge.',
          'Give one away. That is how it works.',
        ],
      ],
      ink: [
        'Ink and Water',
        'Old Mr Seah',
        'Magic cloth. You write with water, it dries, it is gone. Very good for students. Join us?',
        [
          'Slow is thick, fast is thin. Same as in life.',
          'You press too hard. The brush is not a cutter.',
          'My best work is always gone in twenty seconds.',
        ],
      ],
      circus: [
        'Circus Club',
        'Danish',
        'Three balls. Everybody can do three balls. You just have to be okay with dropping them. Join?',
        [
          'Look at the top of the throw, not at your hands.',
          'I practise in the lift. The lift does not like it.',
          'Five balls is only three balls with anxiety.',
        ],
      ],
    },
    talk = (id) => async (api) => {
      const [name, who, hook, more] = JOIN[id],
        cur = api.flag('ccClub');
      if (cur === id) {
        const n = (api.flag('ccClubTalk') ?? 0) + 1;
        api.flag('ccClubTalk', n);
        await api.ask(who, more[n % more.length]);
        gain(api, 'club', { sanity: 3 });
        return;
      }
      const r = await api.ask(who, hook, [
        [`Join ${name}`, 1],
        [cur ? `I am with ${JOIN[cur]?.[0] ?? 'somebody'} already` : 'What is the commitment?', 2],
        ['Just trying things', 0],
      ]);
      if (r === 0) {
        await api.ask(who, 'Go, touch everything. That is what the table is for.');
        return;
      }
      if (r === 2) {
        const s = await api.ask(
          who,
          cur ? 'Can join two, what. Your calendar is lying to you anyway.' : 'Once a week. In crit week, zero. We are not monsters.',
          [
            ['Okay, join', 1],
            ['Let me think', 0],
          ],
        );
        if (!s) return;
      }
      api.flag('ccClub', id);
      api.sfx('good');
      gain(api, 'joined', { sanity: 8 });
      api.toast(`You are in ${name} now. The group chat has 214 unread messages.`, 5);
    };
  {
    const [x, z] = q2(...CT, 1.5, 0.95);
    spot(
      'card',
      x,
      0,
      z,
      'Ask for a replacement card',
      async (api) => {
        const n = api.flag('ccCard') ?? 0,
          r = await api.ask(
            'Counter',
            n ? `Back again. That is card number ${n + 1}. What happened this time?` : 'Hello, next. Your card not working, is it?',
            [
              ['I laser cut it by mistake', 'laser'],
              ['It is in my other pants', 'pants'],
              ['Actually I found it', null],
            ],
          );
        if (!r) {
          api.toast('It was behind your phone. It is always behind your phone.');
          return;
        }
        if (api.S.cash < 5) {
          api.sfx('bad');
          await api.ask('Counter', 'It is $5. Never mind, come back when you have it. I will keep your photo.');
          return;
        }
        const q = await api.ask(
          'Counter',
          r === 'laser'
            ? 'It says "test cut" on it. That is $5, and I am keeping the old one for the wall.'
            : 'Then who is wearing the pants? $5 for a new one.',
          [
            ['Pay $5', 1],
            ['Go and look once more', 0],
          ],
        );
        if (!q) return;
        api.fx({ cash: -5, sanity: 3 });
        api.pass(10, false);
        api.flag('ccCard', n + 1);
        k.card();
        api.sfx('plot');
        setTimeout(() => api.sfx('plot'), 350);
        setTimeout(() => api.sfx('good'), 900);
        api.toast('The printer hums and pushes out a warm card. In the photo you are eighteen and well rested.', 5);
      },
      { when: (h) => (h >= 8.5 && h < 18 ? true : 'Counter is closed. Opens 8.30 am.') },
    );
  }
  {
    BOARD.forEach(([x, z, r], i) => {
      const [px, pz] = q2(x, z, r, 0, 1.15),
        A = WORK[i * 2][0],
        B = WORK[i * 2 + 1][0];
      const N = {
        'Void deck, again': 'Six floors, one good idea, and it is the ground floor. The section carries everything.',
        'House for one uncle': 'Eleven drawings about where he puts his slippers. You are a bit moved.',
        'Rain garden school': 'The roof drains into the classroom on purpose. The jury argued for forty minutes.',
        'Market under a road': 'Mostly black ink. The lights are left as bare paper. So simple, so annoying.',
        '120 joints, no glue': 'All 120 are different. The caption says "I would not do this again".',
        'Tower of balconies': 'No lift core anywhere. It got an A minus. The minus is the lift core.',
        'Shade as structure': 'The structure only works at 3 pm. They have a diagram for that.',
        'Leftover rooms': 'A plan made of the bits other plans threw away. You check if yours is in there.',
      };
      spot(
        'board' + i,
        px,
        0,
        pz,
        `Look at "${A}"`,
        async (api) => {
          const c = await api.ask("Last year's studio", 'Two projects on this board. Which one do you look at properly?', [
            [A, A],
            [B, B],
            ['Just nod slowly', null],
          ]);
          if (!c) {
            api.toast('You nod. Somebody beside you also nods. Nobody knows why.');
            return;
          }
          const s = await api.ask(c, N[c], [
            ['I want to leave a note', 'q'],
            ['Take it in and go', null],
          ]);
          api.pass(5, false);
          const seen = { ...(api.flag('ccSeen') ?? {}), [c]: 1 };
          api.flag('ccSeen', seen);
          gain(api, 'seen' + c, { sanity: 4 });
          const n = Object.keys(seen).length;
          api.toast(
            s
              ? 'Sticky notes are on the cork board by the piano. Write one and stick it here.'
              : n > 6
                ? 'You have now read almost every panel. Nobody ever does that.'
                : `${n} of 8 projects read. You steal one idea, respectfully.`,
            4.5,
          );
        },
        { r: 1.3 },
      );
    });
  }
  // roof garden
  spot(
    'lawn',
    -12.4,
    RY + 0.24,
    12.0,
    'Lie on the roof lawn',
    async (api) => {
      await api.fade(() => api.pass(20, false));
      const h = api.hour % 24,
        night = h > 19 || h < 6.5;
      gain(api, 'lawn', { energy: 7, sanity: 10 });
      api.sfx('cloth');
      api.toast(
        night
          ? 'Warm grass, cool air. Three red lamps blink on building 1. A plane goes over with its wheels out.'
          : h > 11 && h < 15
            ? 'Too hot to be wise. You last twenty minutes and wake up with a leaf print on your face.'
            : 'A plane comes over so low you can read the wing. The grass does not care.',
        5.5,
      );
    },
    { r: 1.7 },
  );
  // drop-off
  spot(
    'food',
    -5.8,
    0,
    30.5,
    'Check the food order shelf',
    async (api) => {
      const d = api.flag('ccFood'),
        t = Math.floor(api.S.min / 180) + api.S.day * 10;
      if (d === t) {
        api.toast('Nothing new. One bag of soup is slowly giving up.');
        return;
      }
      const r = await api.ask('Shelf', 'A bag with your studio number on it. The name says "whoever is awake".', [
        ['Bring it up to studio', 'good'],
        ['Eat one spring roll first', 'roll'],
        ['Not mine, leave it', null],
      ]);
      if (!r) return;
      api.flag('ccFood', t);
      api.sfx('note');
      api.fx(r === 'good' ? { sanity: 8, energy: 6 } : { energy: 9, sanity: 3 });
      api.pass(5, false);
      api.toast(
        r === 'good'
          ? 'You carry it up. You are paid in noodles and respect.'
          : 'One became three. You fold the bag so nobody can tell. Everybody can tell.',
        5,
      );
    },
    { r: 1.5, when: (h) => (h > 10.5 && h < 25 ? true : 'No orders yet. Too early even for the riders.') },
  );

  // ---------------------------------------------------------------- people
  const P = (o) => ctx.person(o),
    at = (x, z, y = 0) => [x, y, z];
  const club = (i, id, o) => {
    const f = CLUB.F[i],
      q = f.at(0.12, -0.86);
    P({ at: at(...q), h: f.r, pose: 'talk', hours: [9.6, 18.9], talk: talk(id), ...o });
  };
  club(0, 'kite', {
    look: 11,
    name: 'Haziq, kite club',
    lines: [
      'Free kite! Not free-free. You build it.',
      'The red one flew over the running track. Different postcode, almost.',
      'Bro, carbon spar is cheating. Bamboo only.',
      'If the wind sock is horizontal, I am not in class.',
    ],
  });
  club(1, 'grow', {
    look: 8,
    name: 'Wen Jie, rooftop growers',
    lines: [
      'Want to water one? The can is there. Gently.',
      'Our chillies are right above your head now.',
      'Compost is just slow cooking, honestly.',
      'Aircon water, very pure. The kangkong loves it.',
    ],
  });
  club(2, 'robot', {
    look: 5,
    name: 'Priya, robotics',
    lines: [
      'Red lever turns, yellow reaches, green lifts. Button grips.',
      'Somebody made it wave. We did not program waving.',
      'Do not feed Kevin your ID card.',
      'Four cubes. The record is 41 seconds.',
    ],
  });
  club(3, 'badge', {
    look: 15,
    name: 'Farah, badge club',
    lines: [
      'Draw big! It comes out small!',
      'You must hear the crunch.',
      'I have a badge for every module I survived.',
      'Do you want to see badge number one? It is a potato.',
    ],
  });
  club(4, 'ink', {
    look: 'uncle',
    name: 'Mr Seah, ink and water',
    lines: [
      'Come, write something. It disappears, so nobody can mark it.',
      'Hold the brush like an egg. A tired egg.',
      'Everybody writes their own name first. Me also.',
      'It dries faster in this aircon. Like youth.',
    ],
  });
  club(5, 'circus', {
    look: 20,
    name: 'Danish, circus club',
    lines: [
      'Three balls. X, or tap Juggle. Go.',
      'If you drop it, bow. Then it is a trick.',
      'The guard can do four. Ask him. He will deny it.',
      'My prof says it is about rhythm. My prof cannot juggle.',
    ],
  });
  {
    const [x, z] = q2(...PN, 0, 0.86),
      m = { sit: [11, 16.2], stand: [99, 99] };
    let H = null;
    const lines = [
        'Only learned this one from videos. Left hand is still loading.',
        'The hall has a two second echo. It hides everything.',
        'My lab is upstairs. My code is running. So am I, from it.',
        'Middle D sticks when it rains.',
        'Somebody requested the lift music. As in, from the actual lift.',
      ],
      swap = async (api, play) => {
        await api.fade(() => {
          [H[0].hours, H[1].hours] = play ? [m.stand, m.sit] : [m.sit, m.stand];
          PIANO.M.sits = !play;
        });
      };
    P({
      at: at(x, z, 0.05),
      h: PN[2] + PI,
      look: 3,
      pose: 'type',
      seat: 0.47,
      name: 'Marcus, at the piano',
      hours: m.sit,
      lines,
      talk: async (api) => {
        const r = await api.ask('Marcus', 'Any request? I know four songs and half of a fifth.', [
          ['Can I have a go?', 'me'],
          ['Teach me one', 'teach'],
          ['You carry on', null],
        ]);
        if (!r) return;
        await swap(api, true);
        if (r === 'me') await PIANO.sit(api, null);
        else {
          await api.ask('Marcus', 'Okay. The orange key. Then the next orange key. That is the whole of music, basically.');
          await PIANO.sit(api, pick(['joy', 'star', 'thu']));
        }
      },
    });
    const b = q2(...PN, 1.25, 0.7);
    P({
      at: at(...b),
      h: PN[2] + PI + 0.6,
      look: 3,
      pose: 'stand',
      name: 'Marcus, making space',
      hours: m.stand,
      lines: ['It is yours. I am only resting the fingers.', 'Sit, sit. The bench is still warm, sorry.', 'Not bad, sia. Again.'],
      talk: async (api) => {
        const r = await api.ask('Marcus', 'You done, or one more?', [
          ['One more', 1],
          ['Your turn', 0],
        ]);
        if (r) await PIANO.sit(api, null);
        else await swap(api, false);
      },
    });
    H = ctx.people.slice(-2);
  }
  // campus tour: the guide in front, the family behind, all on one round
  const TOUR = [
      [1.8, -7.2],
      [-2.8, -6.6],
      [-4.3, 0],
      [-4.3, 4.6],
      [-3.0, 9.8],
      [-1.0, 13.4],
      [2.4, 13.0],
      [-1.4, 14.2],
      [-3.0, 10.2],
      [-4.2, 4.8],
      [-4.1, 0.4],
    ],
    off = (d, e) => TOUR.map(([x, z]) => [x + d, z + e]),
    tour = (o, d, e, n) => {
      const p = off(d, e);
      P({ pose: 'walk', path: [...p.slice(n), ...p.slice(0, n)], at: at(...p[n]), speed: 0.85, hours: [9.5, 16.8], ...o });
    };
  tour(
    {
      look: 7,
      name: 'Clarissa, campus guide',
      lines: [
        'On your left, the stair everybody photographs and nobody finishes.',
        'The buildings are joined so we do not need umbrellas. In theory.',
        'Yes auntie, there is aircon in the hostel. No, not for free.',
        'Fab Lab is open to all students. The laser cutter is open to the brave.',
        'Any questions? Not about cut-off points, please.',
        'This student here is from architecture. Notice the eyes.',
      ],
      talk: async (api) => {
        const r = await api.ask('Clarissa', 'Oh perfect, a real student. Can you tell the parents what a normal day is like?', [
          ['Honest answer', 'true'],
          ['Brochure answer', 'nice'],
          ['I am late for something', null],
        ]);
        if (!r) return;
        api.flag('ccTour', r);
        gain(api, 'tour', { sanity: r === 'true' ? 6 : 3 });
        api.sfx('ok');
        await api.ask(
          r === 'true' ? 'Mrs Koh' : 'Mr Koh',
          r === 'true'
            ? 'You slept where? Under the table? With a blanket at least, ah?'
            : 'Wah, very balanced. And the grey bags under your eyes are also a design feature?',
        );
      },
    },
    0,
    0,
    1,
  );
  tour(
    {
      look: 'auntie',
      name: 'Mrs Koh, visiting',
      lines: [
        'So bright here. The floor must be hard to mop.',
        'Is the food cheap? My son eats a lot.',
        'He says architecture. I say, okay, but can sleep or not?',
        'Take photo of me with the stair. No, the whole stair.',
        'You are so thin. Is it the course?',
      ],
    },
    0.4,
    0.7,
    0,
  );
  tour(
    {
      look: 'uncle',
      name: 'Mr Koh, visiting',
      lines: [
        'Who cleans the glass up there? That is the real engineering.',
        'In my time, campus was one block and one drain.',
        'The columns are straight at least. Good.',
        'Parking is how much? Never mind, I saw.',
      ],
    },
    -0.9,
    0.3,
    0,
  );
  tour(
    {
      look: 13,
      name: 'Ethan, 18',
      lines: [
        'Mum, please stop asking about toilets.',
        'Is it true you all sleep in the studio?',
        'I want to do architecture. Is that... is that okay?',
        'They let us touch the 3D printers. I am sold.',
      ],
    },
    -0.2,
    -0.9,
    0,
  );
  {
    const a = [
      [-19.4, 11.6],
      [-13.0, 12.6],
      [-3.2, 13.6],
      [2.4, 11.9],
      [10.4, 11.7],
      [11.2, 10],
      [11.2, 6.6],
      [10.2, 1.6],
      [5.5, 1.2],
      [5.3, -5.8],
      [0, -7.4],
      [-3.4, -6.4],
      [-4.3, 0],
      [-4.3, 4.6],
      [-3.2, 10.6],
      [-9, 12.8],
    ];
    P({
      at: at(...a[2]),
      path: a,
      k: 2,
      pose: 'walk',
      speed: 0.8,
      look: 'guard',
      name: 'Encik Rosli, security',
      hours: [7, 26],
      lines: [
        'Good morning. You sleep already or not yet?',
        'Forty laps of this hall is one half marathon. I counted.',
        'Somebody left a model on the stair. Very nice. Please remove.',
        'At 3 am only me, the cat and the architects.',
        'Umbrella is at the counter. Which black one is yours, I cannot help.',
        'The south door squeaks before rain. More accurate than the app.',
      ],
      talk: async (api) => {
        const h = api.hour % 24,
          late = h > 21 || h < 6,
          r = await api.ask(
            'Encik Rosli',
            late
              ? 'Still here? Your lights at studio, I know which table already.'
              : 'Everything okay? You are walking like somebody with a deadline.',
            [
              ['How many rounds today?', 'r'],
              ['Seen anything interesting?', 's'],
              ['Good night, uncle', 'n'],
            ],
          );
        const n = (api.flag('ccGuard') ?? 0) + 1;
        api.flag('ccGuard', n);
        gain(api, 'guard', { sanity: 4 });
        await api.ask(
          'Encik Rosli',
          r === 'r'
            ? 'Eleven. My step counter thinks I am an athlete.'
            : r === 's'
              ? n > 2
                ? 'The orange cat went into the lift. Came out on level 3. I did not press anything.'
                : 'A boy carried a four metre beam through that door. Sideways. I closed my eyes.'
              : late
                ? 'Good night. Go by the covered walk, it is lit all the way to block 59.'
                : 'It is daytime. But okay, good night.',
        );
      },
    });
  }
  // always waiting for Ben
  P({
    at: at(-1.6, 17.6),
    h: 1.4,
    look: 4,
    pose: 'phone',
    name: 'Nadia, waiting',
    hours: [9, 19],
    lines: [
      'Ben says five minutes. He said that at breakfast.',
      'I can see on the map he is still in block 55.',
      'If we leave now, he will arrive now. That is the law.',
      'He has never seen the start of any movie.',
      'Next time I tell him one hour earlier. He knows. He adds one hour.',
    ],
    talk: async (api) => {
      const n = (api.flag('ccBen') ?? 0) + 1;
      api.flag('ccBen', n);
      const r = await api.ask(
        'Nadia',
        n < 3
          ? 'You did not see a tall guy, green shirt, zero shame?'
          : `You again. So that is ${n} times you walked past and still no Ben.`,
        [
          ['He is behind you', 'joke'],
          ['Wait with them', 'wait'],
          ['Good luck', null],
        ],
      );
      if (r === 'joke') {
        api.sfx('bad');
        gain(api, 'nadia', { sanity: 4 });
        await api.ask('Nadia', 'I turned around. I actually turned around. Wow.');
      }
      if (r === 'wait') {
        await api.fade(() => api.pass(15, false));
        gain(api, 'nadiawait', { sanity: 8, energy: 3 });
        api.toast('Fifteen minutes. You learn a lot about Ben. Ben does not come.', 5);
      }
    },
  });
  P({
    at: at(-0.6, 17.5),
    h: -1.5,
    look: 9,
    pose: 'stand',
    name: 'Shaun, also waiting',
    hours: [9, 19],
    lines: [
      'We ordered his drink. It is warm now. That is his problem.',
      'He typed "otw". He typed it from bed.',
      'I brought a chair last time. An actual chair.',
      'Should we wait upstairs? No, then he will come here.',
    ],
  });
  P({
    at: at(-3.2, 14.6),
    h: 0.9,
    look: 15,
    pose: 'walk',
    path: [
      [-3.2, 25.6],
      [-2.4, 20],
      [-2.2, 18.6],
      [-2.4, 21],
    ],
    speed: 1.9,
    name: 'Ben, finally',
    hours: [19, 20.5],
    lines: [
      'Eh why are you all so early?',
      'I was on the way! The way is long!',
      'Where did they go? I am only ten hours late.',
      'The lift was slow. All four lifts.',
    ],
  });
  {
    const [x, z] = sw(5.2, 2.1);
    P({
      at: at(x, z),
      h: 1.2,
      look: 'prof',
      pose: 'stand',
      name: 'Prof Adeline Teo',
      hours: [8, 11.5],
      lines: [
        'Eleven kilometres, no rain, one otter. Excellent morning.',
        'The helmet stays on until my first meeting. It helps.',
        'A corridor is also a room. Look how people stand in this one.',
        'You are in my 9 am, are you not? It is past 9.',
        'Draw it again, smaller. Everything improves when smaller.',
      ],
      talk: async (api) => {
        const r = await api.ask('Prof Teo', 'Ah, studio 3. Walk with me one minute. What is your project actually about?', [
          ['Light', 'light'],
          ['People crossing', 'cross'],
          ['Honestly, I do not know yet', 'dunno'],
        ]);
        api.flag('ccProf', r);
        gain(api, 'prof', { sanity: r === 'dunno' ? 9 : 5 });
        api.sfx('ok');
        await api.ask(
          'Prof Teo',
          r === 'light'
            ? api.flag('ccLight')
              ? 'You photographed the well at noon, good. Now turn it upside down and draw that.'
              : 'Then lie in a bean bag under that well at noon and look up. Once.'
            : r === 'cross'
              ? api.flag('ccCount')
                ? `You counted ${api.flag('ccCount')} people? Good. Now draw where they slowed down.`
                : 'Somebody left a tally counter on the little table. Click it for ten minutes. Nobody ever counts.'
              : 'Best answer this week. Write that on the wall and work from there.',
        );
      },
    });
  }
  // counter, tea, sofas
  {
    const a = q2(...CT, 1.3, -0.75),
      b = q2(...CT, -1.6, -0.75),
      c = q2(...CT, 0.4, 1.15);
    P({
      at: at(...a),
      h: CT[2],
      look: 'staff',
      name: 'Ms Hoe, student counter',
      hours: [8.5, 18],
      lines: [
        'Next, please. Yes, you. There is nobody else.',
        'The form is online. The link is on the form.',
        'Third card this month? What are you doing to them?',
        'Key deposit, blue form. Room change, green form. Regret, no form.',
        'I also do not know who booked the hall at 7 am.',
      ],
    });
    P({
      at: at(...b),
      h: CT[2] + 0.2,
      look: 22,
      pose: 'type',
      seat: 0.75,
      name: 'Jun Wei, student helper',
      hours: [10, 17],
      lines: [
        'I get nine dollars an hour and all the gossip.',
        'Lost and found has a retainer. Please, somebody.',
        'Printer credit is the other counter. Yes, there is no other counter.',
        'If you ask nicely the lamination is free.',
      ],
    });
    P({
      at: at(...c),
      h: CT[2] + PI,
      look: 16,
      pose: 'phone',
      name: 'Student in the queue',
      hours: [9, 17.5],
      lines: [
        'I am here for a form that lets me ask for a form.',
        'My card opens every door except mine.',
        'Number 48. It has been 47 since lunch.',
        'Do you have a passport photo? Of me?',
      ],
    });
  }
  P({
    at: at(8.75, -2.4),
    h: -PI / 2,
    look: 10,
    pose: 'talk',
    name: 'Auntie Fong, Pearl Deposit',
    hours: [10, 22],
    lines: [
      'Less sugar? You are sweet enough, is it.',
      'Pearls just cooked. Two minutes, very chewy.',
      'Architecture, right? I give you more ice, stay awake.',
      'Last cup at ten. After that, only water and advice.',
      'You look like brown sugar day.',
    ],
  });
  P({
    at: at(8.75, -3.9),
    h: -PI / 2 - 0.3,
    look: 2,
    pose: 'cut',
    name: 'Irfan, shaking tea',
    hours: [11, 21],
    lines: [
      'Thirty shakes. I count in my sleep.',
      'The lid machine and I have an understanding.',
      'Order number 72? Seventy-two? Okay I drink it.',
      'Somebody asked for 5 percent sugar. Who measures that?',
    ],
  });
  for (const [l, n, L, H] of [
    [
      6,
      'Girl in the queue',
      [
        'Fifty percent sugar, but I put in one hundred percent effort.',
        'I only came to say hi. This is my second cup.',
        'Oolong if I pass, brown sugar if I fail.',
        'The queue is my break.',
      ],
      [10.5, 21],
    ],
    [
      17,
      'Boy in the queue',
      [
        'She is ordering for the whole cohort. We all wait.',
        'I calculated it. This is 14 percent of my allowance.',
        'If you want, I add yours. Pay me back this time.',
        'Queue is short because everybody is at the other queue.',
      ],
      [11, 20],
    ],
    [
      12,
      'Lab partner in the queue',
      [
        'Is this the queue or are you all just standing?',
        'My lab partner thinks I am getting printouts.',
        'I will be quick, I said. Forty minutes ago.',
        'Taro is not a flavour, it is a colour.',
      ],
      [12, 18],
    ],
    [
      24,
      'End of the queue',
      [
        'I do not know what this queue is for. I trust it.',
        'Every time somebody is served, I age.',
        'It is moving. It is moving! It stopped.',
      ],
      [12, 15.5],
    ],
    [27, 'Even further back', ['From here I can see the menu if I squint.', 'At this point it is a lifestyle.'], [12.5, 14.5]],
  ]) {
    const i = TEA.Q.list.length;
    P({ at: at(...TEA.LINE[i]), h: PI, look: l, pose: 'phone', name: n, lines: L, hours: H });
    TEA.queue(ctx.people.at(-1));
  }
  const seat = (i, a, o) => {
    const [x, z, r] = ISLE[i];
    P({
      at: at(x + Math.cos(a) * (r - 0.24), z + Math.sin(a) * (r - 0.24)),
      h: Math.atan2(Math.cos(a), Math.sin(a)),
      seat: 0.46,
      pose: 'sit',
      ...o,
    });
  };
  seat(0, 0.2, {
    look: 18,
    pose: 'type',
    name: 'Li Ting, on the sofa',
    hours: [9, 23],
    lines: [
      'This socket is the only one that works. I arrived at 8 for it.',
      'Render says 12 minutes. It has said that since lunch.',
      'If I sit here nobody from studio can find me. Oh. Hi.',
      'Do you think 41 pages is too many for a one-pager?',
    ],
  });
  seat(0, 3.6, {
    look: 21,
    pose: 'sleep',
    name: 'somebody asleep',
    hours: [13, 25],
    lines: ['Mm. Five more. Layer lines.', 'No sir, the door opens inwards...', 'Zzz. Export. Zzz.', 'Is it Friday? Do not tell me.'],
  });
  seat(2, 2.6, {
    look: 24,
    name: 'Rahul, second year',
    hours: [10, 20],
    lines: [
      'Senior tip: the best nap sofa is the lime one. Do not tell.',
      'I count the planes. Thirty-one since lunch.',
      'You did not hear it from me, but level 3 has leftover curry puffs.',
      'My group chat has five people and one worker.',
    ],
  });
  {
    const a = [
      [-4.4, -8.8],
      [0.6, -6.6],
      [5.3, -5.6],
      [5.5, 1.2],
      [10.2, 1.6],
      [11.2, 6.6],
      [11.2, 11.6],
      [2.6, 11.8],
      [-0.8, 14.4],
      [-8.4, 13.2],
      [-7.4, 10.8],
      [-7.6, 7.4],
      [-9.3, 5.6],
      [-9.6, 2],
      [-10.2, -1],
      [-10.3, -5.4],
      [-5.4, -6.4],
    ];
    P({
      at: at(...a[0]),
      path: a,
      pose: 'walk',
      speed: 0.7,
      look: 'auntie',
      name: 'Auntie Siew Lan, cleaning',
      hours: [7, 15],
      lines: [
        'Careful, wet. No, there. Yes, you are standing in it.',
        'Glue on the floor again. Must be your side.',
        'You eat already? You always look like not yet.',
        'Glitter. Who used glitter. Three weeks I am still finding.',
        'The piano boy is good today.',
      ],
    });
  }
  {
    const s = se(14.2, 1.4),
      w = sw(10.4, 1.4);
    P({
      at: at(...s),
      path: [s, [10.6, 11.9], [2.6, 11.9], [-1.4, 13.6], [-9.5, 13.6], w, [-9.5, 14.6], [-0.6, 15.0], [2.5, 12.0], [10.5, 11.5]],
      pose: 'walk',
      speed: 1.55,
      look: 27,
      name: 'Somebody late',
      hours: [8, 22],
      lines: [
        'LT1, which way? No time, no time.',
        'Sorry, sorry, big model, sorry.',
        'It is only late if you walk in after the prof.',
        'I left my T-square at the bus stop.',
      ],
    });
    P({
      at: at(0.4, -9.6),
      path: [
        [0.4, -9.6],
        [-1.6, -4.4],
        [-4.4, 1.5],
        [-4.6, 7.4],
        [-3.0, 12.4],
        [-2.6, 22.4],
        [-1.6, 12.6],
        [-3.8, 6.2],
        [-4.0, 0.4],
        [1.0, -4.2],
      ],
      pose: 'walk',
      speed: 1.35,
      look: 14,
      name: 'Student with a tube',
      hours: [8, 24],
      lines: [
        'A1 rolls do not fit in lifts. They fit in stairs.',
        'Fab Lab, then print, then cry, then lunch.',
        'If I bump you with this, it is still wet. Sorry in advance.',
        'Seventeen thousand steps and I have not left campus.',
      ],
    });
  }
  // roof garden
  P({
    at: at(-7.7, 22.6, RY),
    h: -0.9 + PI,
    look: 'uncle',
    name: 'Uncle Bala, gardens',
    hours: [7, 16],
    lines: [
      "These chillies are the students'. I only correct them.",
      'Bougainvillea likes to suffer a bit. Like you all.',
      'Do not sit on the edge. The edge is for the plants.',
      'Rain at four. My knee and the sky agree.',
      'Morning is best. By eleven even the grass complains.',
    ],
  });
  P({
    at: at(BEN[0][0], BEN[0][1], RY),
    h: BEN[0][2] + PI * 1,
    seat: 0.47,
    pose: 'sit',
    look: 20,
    name: 'Mei Xuan, sketching',
    hours: [9, 18.5],
    lines: [
      'Everybody draws the stair. I am drawing the people avoiding it.',
      'Sit still two minutes? You have a good slouch.',
      'Pink rail, lime edge. On paper it looks like a sweet.',
      'I came up for ten minutes. That was a Tuesday.',
    ],
  });
  P({
    at: at(15.2, 8.7, RY + 0.24),
    h: 2.4,
    seat: 0.12,
    pose: 'sit',
    look: 23,
    name: 'Aisyah, on the grass',
    hours: [16, 23],
    lines: [
      'That one is a cargo plane. Hear the pitch? Lower.',
      'Sunset is at seven, near enough. Every day. So reliable.',
      'My phone has no signal here. Do not tell my group.',
      'Lie down, lah. The studio is not going anywhere.',
    ],
  });
  P({
    at: at(16.3, 9.2, RY + 0.24),
    h: 2.7,
    seat: 0.12,
    pose: 'sit',
    look: 25,
    name: 'Dinesh, on the grass',
    hours: [16, 23],
    lines: [
      'We are revising. She is asleep with eyes open.',
      'Curry puff? It is from today. Today-ish.',
      'From here you can hear Marcus play, one floor and one half late.',
      'I like that the roof is a street.',
    ],
  });
  {
    const a = [
      [-9.6, -3.0],
      [-9.2, 12],
      [-8.6, 18.8],
      [-6.0, 19.6],
      [-2.2, 19.75],
      [3.2, 19.5],
      [6.2, 17.2],
      [7.8, 13.4],
      [8.7, 8],
      [8.7, 0.6],
      [7.6, -6.6],
      [0, -6.3],
    ];
    P({
      at: at(...a[0], RY),
      path: a,
      pose: 'walk',
      speed: 1.3,
      look: 19,
      name: 'Shortcut taker',
      hours: [8, 22],
      lines: [
        'Building 2 to building 3 up here, 40 seconds. Downstairs, 90.',
        'I have not touched the ground since Monday.',
        'Careful, the kerb is lime, not grass. Everybody learns once.',
        'If it rains, run. If it pours, also run.',
      ],
    });
  }
  // drop-off
  P({
    at: at(7.6, 54.2),
    h: -1.4,
    look: 'uncle',
    name: 'Driver uncle',
    hours: [7, 24],
    lines: [
      'Pick-up for Ben. You are Ben? Nobody is Ben.',
      'Which door is south? Everybody says south door. All are glass.',
      'You students, all carrying one big box. What is inside? Another small house.',
      'Changi? Ten minutes. Town? We talk about our lives.',
      'I may not wait here. So I am not waiting. I am resting.',
    ],
  });
  P({
    at: at(-4.5, 32.4),
    h: 2.9,
    look: 26,
    pose: 'phone',
    name: 'Delivery rider',
    hours: [11, 25],
    lines: [
      'Studio 3, level 5, "the messy table". Which one?',
      'Nine packets of noodles, one name. Respect.',
      'The map says I am inside the pond.',
      'Tell your friends: put the building number, please.',
    ],
  });
  P({
    at: at(2.4, 33.2),
    h: -0.3,
    look: 28,
    pose: 'stand',
    name: 'Student with a suitcase',
    hours: [8, 21],
    lines: [
      'Going home for one night. This is all laundry.',
      'My dad is coming. He will say the roundabout is confusing.',
      'I live in Tampines. It is two stops. I packed for a week.',
      'The model gets the front seat. I sit behind.',
    ],
  });
}
