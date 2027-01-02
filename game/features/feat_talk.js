// What people write to Leme. Only words, conditions and consequences; feat_phone.js shows them.
// { id, from: thread, who?: name inside a group, once: 'day' | 'week' | 'ever', when(C), text, a: [[what Leme answers, what comes back, (E) => {}]] }
// C = { S, F, h, day, owed, rain, soon, lv(friend), did(task), b: S.best, met(friend) }   E = { fx, love, pts(friend, n), set(key, v), save }
export const THREADS = {
  stef: ['Stef', 'heart'],
  group: ['Studio group', 'people'],
  ma: ['Ma', 'home'],
  room: ['Darren, roommate', 'bed'],
  lead: ['Section leader', 'board'],
  work: ['Shifts', 'work'],
  crew: ['Itreniagram', 'people'],
};
const love = (E, n) => E.love(n);
export const MSG = [
  // ---- Itreniagram: the friends. feat_crew.js adds what they saw
  {
    id: 'cw-lunch',
    from: 'crew',
    who: 'Minhan',
    once: 'week',
    when: (C) => C.day === 1 && C.h > 11.2 && C.h < 14,
    text: 'lunch where',
    a: [
      ['Canteen. Now', 'Winson: already in the queue. ran', (E) => E.fx({ sanity: 3 })],
      ['Cannot, laser slot', 'Minhan: ok we eat your share', (E) => E.fx({ sanity: 1 })],
    ],
  },
  {
    id: 'cw-help',
    from: 'crew',
    who: 'Zhang',
    once: 'week',
    when: (C) => C.day === 2 && C.h > 16,
    text: 'who moved my model. WHO',
    a: [
      ['Behind the big plotter', 'Zhang: ...thank you. i am calm now', (E) => E.fx({ sanity: 3 })],
      ['Not me', 'Chiap: that is what the last person said also', null],
      ['Breathe', 'Zhang: I AM BREATHING', (E) => E.fx({ sanity: 1 })],
    ],
  },
  {
    id: 'cw-crit',
    from: 'crew',
    who: 'Chiap',
    once: 'week',
    when: (C) => C.day === 4 && C.h > 9 && !C.did('crit'),
    text: 'crit day. drop your one sentence here',
    a: [
      ['It lets people cut across', 'Yepi: i do not get it. so it must be good', (E) => E.fx({ sanity: 5 })],
      ['Please clap', 'Winson: clapping from the bus stop', (E) => E.fx({ sanity: 4 })],
    ],
  },
  {
    id: 'cw-game',
    from: 'crew',
    who: 'Yepi',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 21,
    text: 'need one more for ranked. 25 minutes. promise',
    a: [
      ['Panels are printing. No', 'Yepi: panels print themselves', (E) => E.fx({ sanity: 2 })],
      [
        'One match',
        'Yepi: it was not one match. sorry',
        (E) => {
          E.min(70);
          E.fx({ sanity: 9, energy: -8 });
        },
      ],
    ],
  },
  // ---- Stef. Answers count: hearts live in stef.js
  {
    id: 'st-eat',
    from: 'stef',
    once: 'day',
    when: (C) => C.h > 13.5 && C.h < 20 && !C.did('lunch') && !C.F.ate,
    text: 'Did you eat. Do not say kopi.',
    a: [
      ['Not yet. Going now', 'Send proof. Rice, not crumbs.', (E) => love(E, 2)],
      ['Yes', 'Your voice message had a stomach in it.', (E) => love(E, -3)],
      ['Eat with me?', 'Finally. The canteen, look for me.', (E) => love(E, 5)],
    ],
  },
  {
    id: 'st-rain',
    from: 'stef',
    once: 'day',
    when: (C) => C.soon && !C.F.umb.have,
    text: 'It is going to pour in an hour. You have no umbrella. I know you have no umbrella.',
    a: [
      ['You know me too well', 'There is a stand of them at the student counter. TAKE ONE.', (E) => love(E, 2)],
      ['I am waterproof', 'Your model is not.', (E) => love(E, 1)],
      ['Can I share yours?', 'You are 1.8 metres of elbows. Yes.', (E) => love(E, 4)],
    ],
  },
  {
    id: 'st-late',
    from: 'stef',
    once: 'week',
    when: (C) => C.h > 24.3,
    text: 'Your studio light is on. I can see it from here.',
    a: [
      [
        'Ten more minutes',
        'I will count. I have a very good watch.',
        (E) => {
          love(E, 1);
        },
      ],
      [
        'Packing up now',
        'Good. I turn off mine when you turn off yours.',
        (E) => {
          love(E, 5);
          E.fx({ sanity: 5 });
        },
      ],
      ['That is not my light', 'It is purple, Leme. Nobody else has a purple light.', (E) => love(E, -1)],
    ],
  },
  {
    id: 'st-crit',
    from: 'stef',
    once: 'week',
    when: (C) => C.day === 4 && C.h < 13 && !C.did('crit'),
    text: 'Crit day. Say one sentence to me about your building. Only one.',
    a: [
      [
        'It lets people cut across',
        'I would walk through that. Go. You are ready.',
        (E) => {
          love(E, 4);
          E.fx({ sanity: 8 });
        },
      ],
      [
        'It is mostly glue',
        'Honest. Say it with your shoulders back.',
        (E) => {
          love(E, 3);
          E.fx({ sanity: 5 });
        },
      ],
      [
        'Cannot talk now',
        'Okay. I am outside the door anyway.',
        (E) => {
          love(E, 1);
          E.fx({ sanity: 3 });
        },
      ],
    ],
  },
  {
    id: 'st-reels',
    from: 'stef',
    once: 'week',
    when: (C) => (C.F.reelsToday ?? 0) > 12,
    text: 'You liked nine videos of a man cutting foam. At 2 pm. On a Tuesday, spiritually.',
    a: [
      ['It was research', 'Cite it, then.', (E) => love(E, 1)],
      ['Phone down. Promise', 'I do not believe you, but it was nice to read.', (E) => love(E, 3)],
    ],
  },
  {
    id: 'st-photo',
    from: 'stef',
    once: 'week',
    when: (C) => (C.F.album ?? 0) > 0 && C.h > 10,
    text: 'Take a photo of something nice today. Not a facade.',
    a: [
      ['A cat?', 'A cat is a very good answer.', (E) => love(E, 3)],
      ['You', 'Smooth. Did you practise that on a chair?', (E) => love(E, 5)],
      ['A facade', 'Leme.', (E) => love(E, 0)],
    ],
  },
  {
    id: 'st-fell',
    from: 'stef',
    once: 'week',
    when: (C) => (C.S.falls ?? 0) > (C.F.falls0 ?? 0) + 1,
    text: 'Somebody sent me a video of you falling. There is music on it.',
    a: [
      ['Is it at least good music?', 'It is, unfortunately, perfect.', (E) => love(E, 3)],
      ['I meant to do that', 'Mean to use the stairs.', (E) => love(E, 1)],
    ],
  },
  // ---- Ma
  {
    id: 'ma-1',
    from: 'ma',
    once: 'week',
    when: (C) => C.day === 0 && C.h > 9.5,
    text: 'Good morning. New week. Eat breakfast. Wear jacket in aircon. [picture of a flower]',
    a: [
      ['Good morning Ma', 'Good boy.', (E) => E.fx({ sanity: 4 })],
      ['I am 23', 'Eat breakfast, 23.', (E) => E.fx({ sanity: 3 })],
    ],
  },
  {
    id: 'ma-eat',
    from: 'ma',
    once: 'week',
    when: (C) => C.day === 1 && C.h > 12.5,
    text: 'Eat already?',
    a: [
      ['Yes Ma, chicken rice', 'With vegetable?', (E) => E.fx({ sanity: 3 })],
      ['Not really', 'I transfer you $8. Eat proper food. Not bubble tea.', (E) => E.fx({ cash: 8, sanity: 3 })],
      ['Too busy', 'Nobody is too busy to chew.', (E) => E.fx({ sanity: -1 })],
    ],
  },
  {
    id: 'ma-poor',
    from: 'ma',
    once: 'week',
    when: (C) => C.S.cash < 6 && C.day > 0,
    text: 'Your father asks if you have enough money. He will not ask you himself.',
    a: [
      ['A bit tight', 'I send $12. He says buy the good glue. He read about it.', (E) => E.fx({ cash: 12, sanity: 2 })],
      ['Got enough', 'Okay. He is proud. He will not say that also.', (E) => E.fx({ sanity: 8 })],
    ],
  },
  {
    id: 'ma-late',
    from: 'ma',
    once: 'week',
    when: (C) => C.h > 23.6 && C.day > 1,
    text: 'Why your last seen is now.',
    a: [
      ['Going to sleep', 'Good. Switch off the wifi, it is hot.', (E) => E.fx({ sanity: 4 })],
      ['Why is yours?', 'I am your mother.', (E) => E.fx({ sanity: 3 })],
    ],
  },
  {
    id: 'ma-sun',
    from: 'ma',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 17,
    text: 'Sunday coming home? I make the soup.',
    a: [
      [
        'Yes. Two bowls',
        'I buy the big pot.',
        (E) => {
          E.set('soup', 1);
          E.fx({ sanity: 7 });
        },
      ],
      [
        'Depends on the crit',
        'The soup does not depend on the crit.',
        (E) => {
          E.set('soup', 1);
          E.fx({ sanity: 9 });
        },
      ],
    ],
  },
  {
    id: 'ma-friday',
    from: 'ma',
    once: 'week',
    when: (C) => C.day === 4 && C.h > 8.4 && !C.did('crit'),
    text: 'Today is the exam with the paper house?',
    a: [
      ['Yes Ma. The paper house', 'Stand straight. Speak slowly. Your house is very nice.', (E) => E.fx({ sanity: 7 })],
      ['It is called a crit', 'Okay. Stand straight at the crit.', (E) => E.fx({ sanity: 5 })],
    ],
  },
  // ---- Section leader: deadlines press, and answers change what happens
  {
    id: 'ld-brief',
    from: 'lead',
    once: 'week',
    when: (C) => C.day === 0 && C.h > 8.6,
    text: 'Section, the brief is up. Lecture doors close at 12, after 10 you miss the good part. Site photos by tonight please.',
    a: [
      ['Noted', 'Thank you. You are the only one who answered.', null],
      ['By tonight tonight?', 'By tonight tonight.', null],
    ],
  },
  {
    id: 'ld-laser',
    from: 'lead',
    once: 'week',
    when: (C) => C.day === 1 && C.h > 16.5 && !C.b.laser,
    text: 'I see 14 sets of plates on the table. I do not see yours.',
    a: [
      ['Cutting this evening', 'Last run is at 10 pm. After that you cut by hand.', (E) => E.fx({ sanity: -2 })],
      ['The queue is long', 'The queue is always long. That is why there are mornings.', (E) => E.fx({ sanity: -3 })],
    ],
  },
  {
    id: 'ld-interim',
    from: 'lead',
    once: 'week',
    when: (C) => C.day === 2 && C.h > 13,
    text: 'Interim talk at my desk, 10 minutes each. Show me the model as it is, or skip and I trust you.',
    a: [
      [
        'Coming now',
        null,
        (E, C) => {
          E.min(10);
          if (C.b.model > 0.55) {
            E.back('Good bones. The ground floor is hiding something. Fix that and I will defend you.');
            E.set('advice', 1);
            E.fx({ sanity: 4 });
          } else if (C.b.model > 0) {
            E.back('It is early. Be braver with the big cut, then clean the edges. Come again on Friday with panels.');
            E.set('advice', 1);
            E.fx({ sanity: -3 });
          } else {
            E.back('There is no model. Okay. That is also information.');
            E.fx({ sanity: -7 });
          }
        },
      ],
      ['I will skip', 'Fine. I trust you. That was a threat.', (E) => E.fx({ sanity: 1 })],
    ],
  },
  {
    id: 'ld-print',
    from: 'lead',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 18.5 && !C.b.panels,
    text: 'Panels up by 9 tomorrow. The plotter jams at midnight. It always jams at midnight.',
    a: [
      ['Printing soon', 'Soon is what they all say in the queue.', (E) => E.fx({ sanity: -2 })],
      ['Can I pin up A3s?', 'You can. The jury can also bring glasses.', (E) => E.fx({ sanity: -2 })],
    ],
  },
  {
    id: 'ld-slot',
    from: 'lead',
    once: 'week',
    when: (C) => C.day === 4 && C.h > 7 && !C.did('crit'),
    text: 'Your crit slot is 2 pm. After 3 the jury gets hungry. After 5 it gets mean.',
    a: [
      ['I will be there', 'Bring blu-tack.', null],
      ['Can I go last?', 'Nobody has ever survived last.', null],
    ],
  },
  {
    id: 'ld-good',
    from: 'lead',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 11 && C.b.model > 0.75,
    text: 'I walked past your table. I stopped walking.',
    a: [['Good stopped?', 'Good stopped. Print big.', (E) => E.fx({ sanity: 8 })]],
  },
  // ---- the studio group: seven people, one ruler
  {
    id: 'gr-ruler',
    from: 'group',
    who: 'Kai Ting',
    once: 'week',
    when: (C) => C.day === 0 && C.h > 14,
    text: 'eh who took the steel ruler',
    a: [
      ['Not me', 'Zhi Hao: that is what the person who took it would say', null],
      [
        'I have it. Bringing it',
        'Kai Ting: legend. LEGEND.',
        (E) => {
          E.pts('kaiting', 4);
          E.fx({ sanity: 2 });
        },
      ],
      ['Which steel ruler?', 'Farah: THE steel ruler', null],
    ],
  },
  {
    id: 'gr-dsbj',
    from: 'group',
    who: 'Ben',
    once: 'week',
    when: (C) => C.day === 2 && C.h > 14.5,
    text: 'dsbj, leftover bee hoon at the seminar room, level 2, go go go',
    a: [
      [
        'Tell everybody',
        'Seven thumbs up. Someone saves you a curry puff.',
        (E) => {
          E.fx({ energy: 8 });
          E.pts('farah', 2);
          E.pts('junwei', 2);
        },
      ],
      [
        'Run there first',
        'You eat alone, standing, very fast. It is delicious and a little sad.',
        (E) => {
          E.fx({ energy: 15, sanity: -1 });
          E.min(15);
        },
      ],
    ],
  },
  {
    id: 'gr-help',
    from: 'group',
    who: 'Farah',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 20,
    text: 'anyone free to hold the base while the glue dries. 20 minutes. i will remember you in my speech',
    a: [
      [
        'On my way',
        'Farah: he is a good person. write that down',
        (E) => {
          E.min(20);
          E.pts('farah', 8);
          E.pts('zhihao', 4);
          E.fx({ sanity: 4, energy: -3 });
        },
      ],
      ['Own model on fire, sorry', 'Farah: understandable. metaphorically?', null],
      ['Use books', 'Zhi Hao: we used Jun Wei', (E) => E.pts('zhihao', 1)],
    ],
  },
  {
    id: 'gr-night',
    from: 'group',
    who: 'Jun Wei',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 23.2,
    text: 'who else is still here',
    a: [
      [
        'Here',
        'Jun Wei: ok. then it is not so bad',
        (E) => {
          E.fx({ sanity: 6 });
          E.pts('junwei', 5);
        },
      ],
      ['In bed, already', 'Wen Xin: liar. wave to the window', (E) => E.fx({ sanity: 2 })],
      ['(leave on read)', 'Jun Wei: seen by 7. so everyone', null],
    ],
  },
  {
    id: 'gr-rain',
    from: 'group',
    who: 'Wen Xin',
    once: 'day',
    when: (C) => C.rain > 0.5,
    text: 'it is raining sideways. whoever is carrying a model, STAY WHERE YOU ARE',
    a: [
      ['Safe under the walk', 'Wen Xin: good. one down, six to go', (E) => E.pts('wenxin', 2)],
      ['It is already soup', 'Kai Ting: put it in the freezer? no idea. good luck', (E) => E.fx({ sanity: 2 })],
    ],
  },
  {
    id: 'gr-fri',
    from: 'group',
    who: 'Farah',
    once: 'week',
    when: (C) => C.day === 4 && C.h > 8.8,
    text: 'whatever happens today, prata after. no exceptions. dead people also must come',
    a: [
      [
        'I am in',
        'Farah: he is in',
        (E) => {
          E.set('prata', 1);
          E.fx({ sanity: 6 });
          E.pts('farah', 3);
        },
      ],
      [
        'See how it goes',
        'Farah: it goes to prata',
        (E) => {
          E.set('prata', 1);
          E.fx({ sanity: 3 });
        },
      ],
    ],
  },
  // ---- Darren
  {
    id: 'rm-door',
    from: 'room',
    once: 'week',
    when: (C) => C.day === 0 && C.h > 21,
    text: 'bro are you coming back tonight or do i lock',
    a: [
      ['Coming, do not lock', 'ok. the floor is wet, i mopped. be amazed', (E) => E.pts('darren', 3)],
      ['Lock. Studio', 'your bed asked about you', (E) => E.pts('darren', 1)],
      ['What do you mean, floor', 'under your models. we have one', (E) => E.pts('darren', 2)],
    ],
  },
  {
    id: 'rm-food',
    from: 'room',
    once: 'week',
    when: (C) => C.day === 2 && C.h > 19,
    text: 'going to supper stretch, want anything',
    a: [
      [
        'Anything hot, please',
        'egg on your desk when you come back',
        (E) => {
          E.set('egg', 1);
          E.pts('darren', 3);
          E.fx({ sanity: 4 });
        },
      ],
      [
        'I pay you back',
        'you said that in june',
        (E) => {
          E.set('egg', 1);
          E.pts('darren', 2);
        },
      ],
    ],
  },
  {
    id: 'rm-print',
    from: 'room',
    once: 'week',
    when: (C) => C.day === 3 && C.h > 16,
    text: 'there is a cardboard city on MY desk',
    a: [
      ['Sorry! Moving it tonight', 'no hurry. i put my cup in the car park', (E) => E.pts('darren', 4)],
      ['It is a district', 'the district is on my thermodynamics notes', (E) => E.pts('darren', 1)],
    ],
  },
  {
    id: 'rm-luck',
    from: 'room',
    once: 'week',
    when: (C) => C.day === 4 && C.h > 7.2 && !C.did('crit'),
    text: 'i ironed your black shirt. do not make it a thing',
    a: [
      [
        'It is a thing',
        'ok go',
        (E) => {
          E.pts('darren', 5);
          E.fx({ sanity: 8 });
        },
      ],
      [
        'Thank you, really',
        'go and win your paper house',
        (E) => {
          E.pts('darren', 6);
          E.fx({ sanity: 9 });
        },
      ],
    ],
  },
  // ---- friends write too, once they have the number (level 2)
  {
    id: 'fr-suann',
    from: 'suann',
    once: 'week',
    when: (C) => C.lv('suann') >= 2 && C.h > 11,
    text: 'Found a book with a photo of the exact corner you were drawing. I put it under the red chair. Tell nobody.',
    a: [
      [
        'You are the best',
        'I know. Page 88.',
        (E) => {
          E.pts('suann', 3);
          E.site(0.12);
          E.fx({ sanity: 5 });
        },
      ],
      [
        'I tell Mdm Rohani',
        'You would not. ...You would not?',
        (E) => {
          E.pts('suann', 1);
          E.site(0.12);
        },
      ],
    ],
  },
  {
    id: 'fr-kaiting',
    from: 'kaiting',
    once: 'week',
    when: (C) => C.lv('kaiting') >= 2 && C.h > 15,
    text: 'Gerald or Beatrice? I need an answer in one minute. No context.',
    a: [
      [
        'Gerald',
        'I KNEW it.',
        (E) => {
          E.pts('kaiting', 4);
          E.fx({ sanity: 4 });
        },
      ],
      [
        'Beatrice',
        'There is no Beatrice. It was a test.',
        (E) => {
          E.pts('kaiting', 2);
          E.fx({ sanity: 4 });
        },
      ],
    ],
  },
  {
    id: 'fr-tim',
    from: 'tim',
    once: 'week',
    when: (C) => C.lv('tim') >= 2 && C.rain > 0.3,
    text: 'Bernard is stringing. It is the rain. Say something nice about him, I am holding the phone to the printer.',
    a: [
      [
        'You are doing great, Bernard',
        'He stopped. I am not joking. He stopped.',
        (E) => {
          E.pts('tim', 5);
          E.fx({ sanity: 5 });
        },
      ],
      ['Tim, sleep', 'After layer 400.', (E) => E.pts('tim', 2)],
    ],
  },
  {
    id: 'fr-jiaen',
    from: 'jiaen',
    once: 'week',
    when: (C) => C.lv('jiaen') >= 2 && C.h > 17.5 && C.rain < 0.1,
    text: 'Look west. Right now. Whatever you are doing.',
    a: [
      [
        'Wow',
        'Forty seconds more. Then it is just evening.',
        (E) => {
          E.pts('jiaen', 4);
          E.fx({ sanity: 8 });
        },
      ],
      [
        'I am in the basement',
        'Then I will draw it for you.',
        (E) => {
          E.pts('jiaen', 3);
          E.fx({ sanity: 4 });
        },
      ],
    ],
  },
  {
    id: 'fr-hakim',
    from: 'hakim',
    once: 'week',
    when: (C) => C.lv('hakim') >= 2 && C.h > 12,
    text: 'Uncle Seng said "can". That is the longest speech he ever gave about my stool.',
    a: [
      [
        'Frame it',
        'I will carve it underneath.',
        (E) => {
          E.pts('hakim', 4);
          E.fx({ sanity: 4 });
        },
      ],
      [
        'Can what?',
        'Nobody asked. We were all too emotional.',
        (E) => {
          E.pts('hakim', 3);
          E.fx({ sanity: 4 });
        },
      ],
    ],
  },
  {
    id: 'fr-junwei',
    from: 'junwei',
    once: 'week',
    when: (C) => C.lv('junwei') >= 3 && C.h > 9,
    text: 'I slept SIX hours. I can see colours.',
    a: [
      [
        'Welcome back',
        'The studio wall is green?? Since when??',
        (E) => {
          E.pts('junwei', 4);
          E.fx({ sanity: 5 });
        },
      ],
    ],
  },
  {
    id: 'fr-meixuan',
    from: 'meixuan',
    once: 'week',
    when: (C) => C.lv('meixuan') >= 2 && C.h > 18,
    text: 'Hafiz built a rice cooling tower. It has a brief now. Come and crit it.',
    a: [
      [
        '"Interesting"',
        'HE CRIED. We are so happy.',
        (E) => {
          E.pts('meixuan', 5);
          E.fx({ sanity: 6 });
        },
      ],
      [
        'Where is the fire escape?',
        'It is the spoon. Obviously.',
        (E) => {
          E.pts('meixuan', 4);
          E.fx({ sanity: 6 });
        },
      ],
    ],
  },
];
