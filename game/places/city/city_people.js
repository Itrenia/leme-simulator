// Who hangs round the station and the bus stops, and what one can do there. Everybody is invented.
import { tame, joy } from '../sports/sports_kit.js';
import { puffThing } from './city_street.js';
export function people(ctx, o) {
  const { spot, person } = tame(ctx);
  void joy;
  const {
      W,
      FY,
      rs,
      KX,
      KZ,
      BX,
      BZ,
      TT,
      signals: [X1, X2],
      stops: { SE, SW, SC, SD },
      traffic,
      trains,
      board,
      puff,
    } = o,
    w3 = (x, z, y = 0) => {
      const [a, b] = W(x, z);
      return [a, y, b];
    },
    N = rs + Math.PI,
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  // ---------------------------------------------------------------- the shop
  const buy = async (api, uncle) => {
    const r = await api.ask('Uncle Leng', uncle ? 'Eat what? Puff just come out, very hot ah.' : 'Yes, boss?', [
      ['Curry puff, $1.80', 'curry'],
      ['Sardine puff, $1.80', 'sardine'],
      ['Teh peng, $1.90', 'teh'],
      ['Just looking', 0],
    ]);
    if (!r) {
      api.toast('You stand in the smell for a bit. That part is free.');
      return;
    }
    const c = r === 'teh' ? 1.9 : 1.8;
    if (api.S.cash < c) {
      api.sfx('bad');
      await api.ask('Uncle Leng', 'Not enough? Never mind, you come back tomorrow. Student always come back.');
      return;
    }
    api.fx({ cash: -c });
    api.pass(2, false);
    api.sfx('good');
    const q = W(KX - 1.75, KZ - 1.18);
    puffThing(ctx, [q[0], 1.07, q[1]], r);
    const n = (api.flag('puffs') ?? 0) + 1;
    api.flag('puffs', n);
    api.toast(
      n === 1
        ? 'It is on the counter. Take it before the uncle changes his mind.'
        : n > 4
          ? `Number ${n}. Uncle has stopped asking and just reaches for the tongs.`
          : 'On the counter, very hot.',
      3,
    );
  };
  spot({
    id: 'puffs',
    at: w3(KX - 0.9, KZ - 2.3),
    r: 1.9,
    text: 'Buy a curry puff',
    when: (h) => (h >= 7 && h < 21) || 'Puff shop opens at 7',
    act: (api) => buy(api, true),
  });
  person({
    at: w3(KX - 1.4, KZ - 0.2),
    h: N,
    look: 'uncle',
    name: 'Uncle Leng',
    hours: [7, 21],
    lines: [
      'Your school the light never off one, is it?',
      'Curry or sardine? Yam finish already.',
      'I see you all carry the big paper every week. Paper house, right?',
      'Last time here all kampung. Now all glass.',
    ],
    talk: async (api) => {
      const r = await api.ask('Uncle Leng', 'You all architecture ah? My shop the roof leaking. Can fix?', [
        ['Can, need a gutter', 1],
        ['I only do paper roofs', 2],
        ['Buy something', 3],
      ]);
      if (r === 3) return buy(api, true);
      api.fx({ sanity: 3 });
      await api.ask(
        'Uncle Leng',
        r === 1 ? 'Wah, first time a student give me real answer. Next time extra egg.' : 'Paper roof! In this country! Aiyoh.',
      );
    },
  });
  // ---------------------------------------------------------------- the station
  spot({
    id: 'trains',
    at: w3(-1.4, -4.2, FY),
    r: 1.9,
    text: 'Check train times',
    act: async (api) => {
      trains.a = Math.floor(Math.random() * 6);
      trains.b = 1 + Math.floor(Math.random() * 7);
      const shut = board();
      api.sfx('note');
      if (shut) {
        api.toast('No more trains. The board says so very calmly.');
        return;
      }
      api.toast(
        trains.a === 0
          ? 'Bukit Panjang: arriving. You could make it if you ran. You do not run.'
          : `Bukit Panjang in ${trains.a} min, Expo in ${trains.b} min. ${trains.a > 3 ? 'Enough time for a puff.' : 'Not today, there is a model to finish.'}`,
        5,
      );
    },
  });
  spot({
    id: 'escalator',
    at: w3(0.6, -3.1, FY),
    r: 1.5,
    text: 'Go down to the trains',
    when: (h) => h < 22 || 'Too late to go home now',
    act: async (api) => {
      const r = await api.ask('Escalator', 'It hums. Down there is air-con, and beyond it, home.', [
        ['Home for dinner, back by train ($3.40)', 'home'],
        ['Stand in the air-con for a while', 'air'],
        ['Turn back, crit is coming', 0],
      ]);
      if (!r) {
        api.toast('The up escalator looks proud of you.');
        return;
      }
      if (r === 'air') {
        await api.fade(() => api.pass(10, false));
        api.fx({ energy: 4, sanity: 3 });
        api.toast('Ten minutes of cold air. Nobody asked for your student card.');
        return;
      }
      if (api.S.cash < 3.4) {
        api.sfx('bad');
        api.toast('Card says insufficient value. It says it very loudly.');
        return;
      }
      await api.fade(() => {
        api.pass(200, false);
      });
      api.fx({ cash: -3.4, energy: 20, sanity: 18 });
      api.sfx('good');
      api.flag('home', (api.flag('home') ?? 0) + 1);
      api.toast('Soup, rice, clean laundry. Your mother asks if the model can live. You are back three hours later with fruit.', 6);
    },
  });
  const dream = async (api) => {
    api.sfx('note');
    const r = await api.ask('Network map', 'A plate of coloured noodles. Your finger finds the red dot, then starts moving.', [
      ['Trace the way home', 'home'],
      ['Count the transfers', 'count'],
      ['Judge the graphic design', 'art'],
    ]);
    api.fx({ sanity: r === 'home' ? 8 : 4 });
    api.pass(3, false);
    api.toast(
      {
        home: "One change, eleven stops, then the lift that smells of someone's sambal. You are not going. But it is there.",
        count: 'Two transfers and a long walk underground. A reasonable circulation diagram, really.',
        art: 'All angles 45 degrees, no scale, and everybody understands it. Your last panel had a scale bar and nobody did.',
      }[r],
      6,
    );
  };
  spot({ id: 'network', at: w3(-3.5, -6.7, FY), r: 1.7, text: 'Look at the network map', act: dream });
  spot({
    id: 'totem',
    at: [TT[0], 0, TT[1] + 1.1],
    r: 1.8,
    text: 'Read the station totem',
    say: [
      'Expo one way, the rest of the island the other.',
      'Exit A. You have never found out what is at Exit B.',
      'DT34. Two stops more and you would be at the airport with everybody happier than you.',
    ],
  });
  spot({
    id: 'bikes',
    at: [BX - Math.sin(-0.5) * -2.1, 0, BZ + Math.cos(-0.5) * 2.1],
    r: 2.4,
    text: 'Look for your bicycle',
    act: async (api) => {
      const n = api.flag('bike') ?? 0;
      api.flag('bike', n + 1);
      if (n % 3 === 0) {
        api.sfx('snap');
        api.toast('Found it. The bell works, the rest is a site condition.', 5);
        api.fx({ sanity: 3 });
      } else if (n % 3 === 1) {
        const r = await api.ask('Bicycle rack', 'Someone locked their bike to yours.', [
          ['Leave a polite note', 1],
          ['Leave a sectional drawing of the problem', 2],
        ]);
        api.fx({ sanity: r === 1 ? 2 : 6 });
        api.toast(r === 1 ? 'You sign it with a smiley. A stern one.' : 'Section A-A, lock hatched in red. They will understand.', 5);
      } else {
        api.sfx('plot');
        api.toast('You pump the back tyre with the shared pump. Eleven strokes, then the pump gives up.');
        api.fx({ energy: -2, sanity: 3 });
      }
    },
  });
  void X2;
  spot({
    id: 'cityplanes',
    at: [SW.L(4.2, 0.4)[0], 0, SW.L(4.2, 0.4)[1]],
    r: 1.7,
    text: 'Watch for aeroplanes',
    act: async (api) => {
      traffic.call();
      const n = (api.flag('planes') ?? 0) + 1;
      api.flag('planes', n);
      api.sfx('purr');
      api.pass(3, false);
      api.fx({ sanity: 5 });
      api.toast(
        n % 2
          ? 'Here comes one over the business park, wheels down. Somebody on board is holding duty-free chocolate.'
          : `Number ${n}. So low you can read the wheels.`,
        5,
      );
    },
  });
  // ---------------------------------------------------------------- people
  const lost = w3(-2.2, -11.6);
  person({
    at: lost,
    h: N + 0.5,
    look: 'auntie',
    name: 'Auntie Mei Fong',
    hours: [8.5, 19.5],
    lines: ['Boy ah, the hospital which side?', 'This phone map keep turning, I also turning.'],
    talk: async (api) => {
      if (api.flag('auntie')) {
        await api.ask(
          'Auntie Mei Fong',
          pick([
            'I found it already! Now I waiting for my sister, she also lost.',
            'Eh, helpful one! Eat already or not?',
            'I tell my sister, ask the one with the big bag.',
          ]),
        );
        return;
      }
      const r = await api.ask(
        'Auntie Mei Fong',
        'Excuse me ah, I want to go Simei side, see my grandson. Which way? This map all upside down.',
        [
          ['Cross at the lights, take 318', 'right'],
          ['Draw her a small map', 'map'],
          ['Sorry, I only know the studio', 'no'],
        ],
      );
      if (r === 'no') {
        api.fx({ sanity: -2 });
        await api.ask('Auntie Mei Fong', "Study so hard until don't know the road. Go home and rest lah.");
        return;
      }
      api.flag('auntie', 1);
      api.sfx('good');
      if (r === 'map') {
        api.pass(5, false);
        api.fx({ sanity: 9 });
        await api.ask('Auntie Mei Fong', 'Wah, got north arrow some more. So neat. You must be the top student. Take this, sweet one.');
        api.fx({ energy: 5 });
        api.toast('She gives you a mandarin orange. First client, fully satisfied.', 5);
      } else {
        X1.req = true;
        api.fx({ sanity: 6 });
        await api.ask('Auntie Mei Fong', 'Cross there, 318. Okay okay. Thank you ah, study hard but must sleep.');
      }
    },
  });
  const sit = (S, a, x) => person({ at: S.sit(a), h: S.r, pose: 'sit', seat: 0.5, ...x });
  sit(SE, -4.4, {
    look: 11,
    name: 'Wei Jun',
    hours: [7.5, 10.5],
    pose: 'phone',
    lines: [
      'Book in on Sunday, book out on Friday. The bus is the only constant.',
      'You live at school? Same same, but I get a bed.',
      'My mum packed enough for the whole section.',
    ],
  });
  sit(SE, 0.1, {
    look: 23,
    name: 'Shalini',
    hours: [12, 20],
    lines: [
      'Bus app says 2 min. It has been 2 min for 9 min.',
      'I work across the road. I see your studio lights every night. You all okay?',
      'If the double-decker comes, front seat upstairs is mine.',
    ],
  });
  sit(SW, -2.9, {
    look: 'uncle',
    name: 'Uncle Rahman',
    hours: [6.5, 18],
    lines: [
      "I don't take the bus. I sit here for the wind.",
      'That plane, from Tokyo. The one before, Jakarta. I know by the time.',
      'Forty years I drove lorry on this road. Two lanes only, last time.',
    ],
    talk: async (api) => {
      const r = await api.ask('Uncle Rahman', 'Next plane, you guess. Left window or right window can see your school?', [
        ['Left', 'l'],
        ['Right', 'r'],
      ]);
      traffic.call();
      api.fx({ sanity: 4 });
      await api.ask(
        'Uncle Rahman',
        r === 'l'
          ? 'Correct. Every time I land, I look left. White, green, then the ground.'
          : 'Right side only see the sea. Also not bad.',
      );
    },
  });
  sit(SC, -1.4, {
    look: 32,
    name: 'Kai Xin',
    hours: [16.5, 21],
    pose: 'phone',
    lines: [
      'Internship at the business park. I make the slides wider, then narrower.',
      'They have free fruit on Wednesday. This is my whole salary story.',
      'Do you know a printer that prints A1? Asking for a friend. I am the friend.',
    ],
  });
  person({
    at: w3(6.6, -4.9),
    h: 0.6,
    look: 45,
    name: 'Daryl',
    hours: [11, 23],
    pose: 'phone',
    lines: [
      'Three orders for the same studio. Different floors. All bubble tea.',
      'Which one is building 5? The app pin is in the pond.',
      'Your guard house uncle knows me by my bike now.',
    ],
  });
  person({
    at: w3(3.2, -7.2, FY),
    h: N + 0.3,
    look: 'staff',
    name: 'Mdm Siti',
    hours: [6, 15],
    lines: [
      'Slowly, floor wet.',
      'Morning. You coming or going? With you all I never can tell.',
      'Hold the handrail, dear. And the model.',
    ],
  });
  const pa = [
    [-201, 44],
    [-190, 37],
    [-176, 29.5],
    [-163, 23.5],
    [-176, 29.5],
    [-190, 37],
  ];
  person({
    at: [pa[0][0], 0, pa[0][1]],
    h: 1,
    look: 52,
    name: 'Hui Ling',
    hours: [7.8, 22.5],
    pose: 'walk',
    path: pa,
    lines: [
      'Three minutes to class if you walk like this.',
      "I live in Yishun. Don't ask what time I woke up.",
      'Train was packed, my model had its own seat though.',
    ],
  });
  const jog = [];
  for (const z of [-60, -48, -14, 12, 34]) {
    const p = o.main.at(o.sM(z), 15.4);
    jog.push([p.x, p.z]);
  }
  jog.push(...[...jog].reverse().slice(1, -1));
  person({
    at: [jog[0][0], 0, jog[0][1]],
    h: 0,
    look: 61,
    name: 'Mr Goh',
    hours: [6, 9.5],
    pose: 'walk',
    speed: 2.3,
    path: jog,
    lines: ['Morning! Up early or not slept?', 'Two more rounds then kopi.', 'Knees okay. Everything else, ask me after.'],
  });
}
