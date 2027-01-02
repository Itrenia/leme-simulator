// The flow of the campus: who walks where at what hour, and five small encounters. Runs last, so every solid of the other modules is known.
export const part = { kind: 'place', order: 160, title: 'everybody else', weight: 2 };
export default function (ctx, { PLAN }) {
  const { W, inside, inset, LEVEL: L } = PLAN,
    hot = [PLAN.B1, PLAN.B2, PLAN.B3, PLAN.B5, PLAN.SRC, ...Object.values(PLAN.HOSTEL)].map((b) => inset(b.outer, -1));
  // ---- ways, in pixels of the site plan
  const WAY = {
    covered: [
      [421, 410],
      [441, 380],
      [464, 350],
      [492, 312],
      [520, 285],
      [540, 268],
      [556, 253],
    ],
    sport: [
      [556, 254],
      [580, 276],
      [600, 296],
      [624, 303],
    ],
    north: [
      [600, 292],
      [640, 252],
      [660, 232],
      [690, 204],
    ],
    west: [
      [95, 453],
      [160, 461],
      [258, 463],
      [355, 464],
    ],
    east: [
      [446, 466],
      [530, 470],
      [655, 478],
    ],
    fab: [
      [405, 412],
      [405, 370],
      [404, 336],
      [412, 316],
      [430, 309],
    ],
    fab2: [
      [404, 350],
      [398, 325],
      [340, 332],
      [300, 340],
    ],
    mrt: [
      [55, 519],
      [90, 500],
      [140, 475],
      [160, 462],
      [250, 462],
    ],
    drop: [
      [387, 512],
      [382.5, 530],
      [379, 560],
      [375.5, 590],
      [380, 606],
    ],
    drop2: [
      [425, 506],
      [430, 530],
      [430, 570],
      [424, 600],
    ],
    hall: [
      [374, 462],
      [386, 474],
      [400, 476],
      [416, 472],
      [428, 462],
    ],
    l5: [
      [266, 435],
      [320, 436],
      [362, 434],
      [372, 424],
      [376, 384],
    ],
    l5b: [
      [262, 441],
      [310, 442],
      [356, 441],
    ],
    l2: [
      [264, 434],
      [300, 435],
      [355, 435],
    ],
  };
  const HOME = [...WAY.covered],
    join = (...k) => k.flatMap((q) => WAY[q]),
    back = (p) => p.slice().reverse();
  Object.assign(WAY, {
    home: HOME,
    homeSport: [...WAY.covered, ...WAY.sport.slice(1)],
    homeNorth: [...WAY.covered, [582, 276], ...WAY.north],
    sportNorth: [...back(WAY.sport.slice(2)), ...WAY.north],
    mrtIn: [...WAY.mrt, ...WAY.west.slice(3)],
  });
  // ---- keep clear of walls, columns, planters and furniture: push the way aside, or cut it where there is no way round
  const free = (x, z, y) => {
    if (y < 1 && hot.some((p) => inside(p, x, z))) return null;
    const o = { x, z };
    for (let k = 0; k < 6; k++) ctx.pushOut(o, y, 0.42);
    const t = { ...o };
    ctx.pushOut(t, y, 0.36);
    return Math.hypot(t.x - o.x, t.z - o.z) > 0.03 || Math.hypot(o.x - x, o.z - z) > 2.6 || (y < 1 && hot.some((p) => inside(p, o.x, o.z)))
      ? null
      : [o.x, o.z];
  };
  const cache = {};
  function way(k, y, side) {
    const id = k + side;
    if (cache[id]) return cache[id];
    const m = W(WAY[k]),
      runs = [[]];
    for (let i = 1; i < m.length; i++) {
      const [a, b] = m[i - 1],
        [c, d] = m[i],
        l = Math.hypot(c - a, d - b),
        n = Math.ceil(l / 1.6),
        nx = (-(d - b) / l) * side,
        nz = ((c - a) / l) * side;
      for (let j = i > 1 ? 1 : 0; j <= n; j++) {
        const t = j / n,
          p = free(a + (c - a) * t + nx, b + (d - b) * t + nz, y),
          last = runs.at(-1).at(-1);
        if (!p || (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 5)) {
          if (runs.at(-1).length) runs.push([]);
          if (!p) continue;
        }
        runs.at(-1).push(p);
      }
    }
    const best = runs.sort((a, b) => b.length - a.length)[0];
    return (cache[id] = best.filter((p, i) => {
      const a = best[i - 1],
        b = best[i + 1];
      return (
        !a ||
        !b ||
        Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) > 0.04 ||
        i % 4 === 0
      );
    }));
  }
  let made = 0,
    lost = [];
  const YS = { l5: L[5], l5b: L[5], l2: L[2] };
  /** Somebody who goes up and down a way. from: where on the way (0 to 1) she is met first, dir: which way she goes. */
  const go = (name, look, k, from, dir, hours, lines, o = {}) => {
    const y = YS[k] ?? 0,
      p = way(k, y, o.side ?? dir * 0.8);
    if (p.length < 4) {
      lost.push(name + ' ' + k);
      return null;
    }
    const loop = [...p, ...p.slice(1, -1).reverse()],
      i = Math.min(p.length - 2, Math.round(from * (p.length - 1))),
      s = dir > 0 ? i : (loop.length - i) % loop.length,
      path = [...loop.slice(s), ...loop.slice(0, s)];
    const a = path[0],
      b = path[1];
    made++;
    ctx.person({
      at: [a[0], y, a[1]],
      h: Math.atan2(b[0] - a[0], b[1] - a[1]),
      look,
      name,
      pose: 'walk',
      path,
      speed: 1.25,
      hours,
      lines,
      ...o,
    });
    return ctx.people.at(-1);
  };
  const F = (like, o) => ({ like, sex: 'f', ...o }),
    M = (like, o) => ({ like, sex: 'm', ...o });

  // ================================================================ before nine: from the hostels to building 1
  go(
    'Jun Kai, CSD',
    M(101, { hair: 'short', bag: 'pack', prop: 'cup', glasses: 'square' }),
    'homeSport',
    0.62,
    -1,
    [6.5, 9.6],
    [
      'Quiz at nine. I start revising now, while walking.',
      'My code works on my laptop. Only on my laptop.',
      'If I walk fast I still can buy kopi. If.',
      'You all in archi got exam or not?',
    ],
    { speed: 1.6 },
  );
  go(
    'Hui Min, freshmore',
    F(102, { hair: 'pony', bag: 'pack', lanyard: true }),
    'covered',
    0.5,
    -1,
    [6.5, 9.4],
    [
      'Which way is building 1? I went to building 2 yesterday. Whole lesson.',
      'Cohort class is fifty people, and I am always the last one in.',
      "Term 1, everything also same for everybody. I still don't know what pillar.",
      'My hostel friend is still asleep. I knocked. I tried.',
    ],
  );
  go(
    'Faiz, freshmore',
    M(103, { skin: '#bd8259', bag: 'pack', top: 'tee', topC: '#c4644a' }),
    'covered',
    0.75,
    -1,
    [6.5, 9.5],
    [
      'Physics at eight thirty, who is the genius who planned this?',
      'I bring jacket. Inside is winter.',
      'Wait, is it Monday? Then I have the other lab.',
      'I am choosing ASD, I think. Any regrets? Be honest.',
    ],
    { speed: 1.45 },
  );
  go(
    'Li Wen, ESD',
    F(104, { hair: 'bob', glasses: 'round', bag: 'tote' }),
    'home',
    0.3,
    -1,
    [6.5, 9.3],
    [
      'Hostel to class takes six minutes forty. I have the data.',
      'The lift is the bottleneck. It is always the lift.',
      'If everybody leaves ten minutes earlier, everybody is late together.',
    ],
  );
  go(
    'Aravind, EPD',
    M(105, { skin: '#7d4e33', hair: 'curly', bag: 'pack', prop: 'box', hands: 'hang' }),
    'homeSport',
    0.85,
    -1,
    [6.5, 10],
    [
      'This box is one robot. Yesterday it was standing.',
      "Don't ask what the smell is. It is the motor driver.",
      'Fab Lab first, then lecture, then Fab Lab.',
      'You got spare M3 screws? Everybody says no.',
    ],
  );
  go(
    'Dr Leong',
    'prof3',
    'west',
    0.2,
    1,
    [7, 9.5],
    [
      'Good morning. You look like you slept. Interesting.',
      'My slides are ready. The projector will not be.',
      'I read your brief again. I do not agree with it any more, and I wrote it.',
    ],
    { speed: 1.15 },
  );
  go(
    'Mdm Rohani, staff',
    { like: 'staff1', sex: 'f', hair: 'tudung', bottom: 'maxi', bag: 'sling' },
    'mrtIn',
    0.35,
    1,
    [6.5, 9.3],
    [
      'One more of you holding a model on the train today. Standing, poor thing.',
      'Forms are online. Yes, all of them. No, not that one.',
      'Good morning. Eat breakfast or not?',
    ],
  );
  go(
    'Kenneth, staff',
    { like: 'staff2', sex: 'm', bag: 'pack' },
    'mrtIn',
    0.6,
    1,
    [7, 9.6],
    [
      'Expo side was packed. Everybody going for some fair.',
      'Your card not working? One stop counter, building 1 side.',
      'I walk from the station. That is my gym.',
    ],
    { speed: 1.5 },
  );
  // ================================================================ in the day
  go(
    'Priya, EPD',
    F(111, { skin: '#9c6642', hair: 'pony', coat: false, prop: 'laptop', bag: 'pack' }),
    'fab',
    0.4,
    1,
    [9, 19],
    [
      'Fab Lab side got new laser slots, go now before the archi people.',
      'You are the archi people. Forget I said that.',
      'Our prototype floats. It is not supposed to float.',
      'Safety goggles are on my head, right? People keep looking.',
    ],
  );
  go(
    'Marcus, EPD',
    M(112, { hair: 'crop', bottom: 'cargo', top: 'tee' }),
    'fab2',
    0.6,
    -1,
    [10, 21],
    [
      'I ask for 3 mm acrylic. They give me 3 mm acrylic. It is 2.7.',
      'The printer says four hours. It said that yesterday also.',
      'Opposite the canteen, that is the best thing about the Fab Lab.',
    ],
    { speed: 1.2 },
  );
  go(
    'Xin Yi, DAI',
    F(113, { hair: 'bangs', top: 'tee', topC: '#8d86a8', bottom: 'wide', prop: 'laptop', bag: 'tote' }),
    'west',
    0.7,
    -1,
    [9.5, 18],
    [
      'DAI is design plus AI. No, it cannot do your panels. I tried on mine.',
      'We interviewed twelve users. Eleven were our friends.',
      'I drew the arrow first, then found out what it points to.',
      'Your studio got better light. Ours got better chairs.',
    ],
  );
  go(
    'Benedict, CSD',
    M(114, { hair: 'fringe', dye: 1, top: 'hoodie', topC: '#2b2e35', bottom: 'shorts', shoe: 'slipper' }),
    'east',
    0.4,
    1,
    [10.5, 23.5],
    [
      'Hoodie outside, yes. I came from the lab. In there is twelve degrees.',
      'It is not a bug, the tutor said "interesting".',
      'I have not seen the sun since Tuesday. It is quite strong.',
      'Archi people never sleep, CSD people never wake up. Balance.',
    ],
    { pose: 'walk', speed: 1.05 },
  );
  go(
    'Shermaine, ESD',
    F(115, { hair: 'long', bag: 'tote', lanyard: true }),
    'hall',
    0.3,
    1,
    [9, 18],
    [
      'I counted. Four hundred people pass here between twelve and one.',
      'The queue in the canteen is a normal distribution of hungry.',
      'Take the stairs. Trust me, I modelled the lift.',
    ],
  );
  go(
    'Nadia, ASD',
    F(116, {
      skin: '#d49d72',
      hair: 'tudung',
      tudungC: '#2b2d33',
      top: 'long',
      topC: '#22252a',
      bottom: 'wide',
      bottomC: '#24262a',
      glasses: 'round',
      prop: 'board',
    }),
    'covered',
    0.15,
    -1,
    [9, 20],
    [
      'Foam board, A1, no plastic, and the sky looks like that. Pray for me.',
      'Your model still alive?',
      'My tutor said "more tectonic". I nodded for a full minute.',
      'Print early. I say this every week. To myself.',
    ],
  );
  go(
    'Zhi Hao, ASD',
    M(117, { hair: 'curtain', top: 'tee', topC: '#22252a', bottom: 'cargo', bag: 'pack', tube: true }),
    'drop',
    0.4,
    1,
    [9, 19],
    [
      'Going to Bras Basah for paper. Need anything? Say now.',
      'The tube is empty. I just feel safer with it.',
      'The driver asked if I am carrying a bazooka. Again.',
    ],
  );
  go(
    'Mr Goh, visitor',
    {
      like: 121,
      sex: 'm',
      age: 0.7,
      w: 0.6,
      hairC: '#6d6a68',
      top: 'shirt',
      topC: '#8fa3b0',
      bottom: 'straight',
      bag: null,
      lanyard: true,
      lanC: '#dd8a2f',
    },
    'drop2',
    0.5,
    -1,
    [9.5, 17],
    [
      'Visitor pass, wear like this, correct?',
      'So many holes in the building. Very airy.',
      'My daughter wants to apply here. She sent me to see the food.',
      'Which one is the main entrance? All looks like the back.',
    ],
    { speed: 0.95 },
  );
  go(
    'Mrs Goh, visitor',
    {
      like: 122,
      sex: 'f',
      age: 0.7,
      hair: 'perm',
      top: 'blouse',
      topC: '#6b8f6a',
      bottom: 'crop',
      bag: 'sling',
      lanyard: true,
      lanC: '#dd8a2f',
    },
    'drop2',
    0.42,
    -1,
    [9.5, 17],
    [
      'You study here? Eat enough or not? Look so thin.',
      'I take photo of the ceiling, the lines very nice.',
      'My daughter also stay up like you. For what, she never say.',
    ],
    { speed: 0.95, side: 0.2 },
  );
  go(
    'Uncle Hock, cleaner',
    { like: 'cleaner1', sex: 'm', prop: 'mop' },
    'hall',
    0.9,
    -1,
    [6.5, 15],
    [
      'Bubble tea on the floor, again. Every day got one.',
      'Careful, wet.',
      'You all throw the cardboard, I see, some of it quite nice you know.',
      'The big one on Friday, which one yours?',
    ],
    { speed: 0.8 },
  );
  go(
    'Auntie Kamala, cleaner',
    { like: 'cleaner4', sex: 'f', skin: '#7d4e33', hair: 'bun' },
    'west',
    0.45,
    1,
    [6.5, 16],
    [
      'Good morning boy. Or good night?',
      'Yesterday I found one small small tree inside the bin. I keep it.',
      'Raining later. My knee say so.',
      "Don't sleep at the bench, got mosquito.",
    ],
    { speed: 0.85 },
  );
  go(
    'Alicia, exchange',
    F(125, { skin: '#f3cfb3', hair: 'long', hairC: '#a98a63', top: 'tee', bottom: 'shorts', shoe: 'sandal', bag: 'tote' }),
    'covered',
    0.4,
    1,
    [10, 21],
    [
      'Is it always this warm, or is this the warm season?',
      'I ordered "kopi siew dai". I have no idea what I said, but it is great.',
      'There are four old wooden houses on campus. Nobody warned me.',
      'Someone said "can" to me four times. I think I won.',
    ],
  );
  // ================================================================ twelve o'clock: to the canteen
  go(
    'Darren, ASD',
    M(131, { hair: 'swept', top: 'tee', topC: '#e9e5db', bottom: 'wide' }),
    'west',
    0.85,
    -1,
    [11.4, 14],
    [
      "Chicken rice. Don't talk to me until chicken rice.",
      'I left the studio. For twenty minutes. I feel guilty.',
      'If the queue passes the pillar, go for economy rice.',
    ],
    { speed: 1.5 },
  );
  go(
    'Yi Ting, ASD',
    F(132, { hair: 'bun', top: 'tee', topC: '#22252a', bottom: 'cargo', glasses: 'round' }),
    'west',
    0.8,
    -1,
    [11.4, 14],
    [
      'He walks so fast when it is food.',
      'My lunch and my dinner are the same meal today. It is called linner.',
      'Bring back one more packet for the people who cannot stand up.',
    ],
    { speed: 1.5, side: 0.3 },
  );
  go(
    'Haziq, ESD',
    M(133, { skin: '#bd8259', hair: 'fringe', bag: 'sling' }),
    'fab',
    0.7,
    -1,
    [11.5, 13.8],
    [
      'Twelve oh five is the worst time. Twelve forty is the best. Now you know.',
      'Cai png, two veg one meat, three eighty. Record.',
      'I go up the wooden stairs, faster than the lift.',
    ],
    { speed: 1.45 },
  );
  go(
    'Rachel, CSD',
    F(134, { hair: 'pony', prop: 'bag', bag: null }),
    'home',
    0.12,
    1,
    [12, 14.5],
    [
      'Takeaway for the whole block 57. They have a deadline, I have legs.',
      'Smell first, then regret you never order.',
      'Six packets, one is no chilli. I forgot which.',
    ],
  );
  go(
    'Ms Tan, staff',
    { like: 'staff6', sex: 'f', hair: 'bob' },
    'hall',
    0.7,
    -1,
    [11.8, 14],
    [
      'Lunch is one hour. The walk is part of it.',
      'You are the one who asked about the exhibition panels, right? Tuesday.',
      'Bubble tea is not lunch. I am telling myself.',
    ],
  );
  go(
    'Wen Jun, freshmore',
    M(136, { hair: 'crop', bag: 'pack', lanyard: true }),
    'l2',
    0.3,
    1,
    [11.3, 14.5],
    [
      'The canteen is level 2. I went to level 1 for a whole month.',
      'Got seat? Just put the tissue paper.',
      'The drinks uncle remembers my order. I feel famous.',
    ],
  );
  // ================================================================ level 5, building 2: the way to the studios
  go(
    'Clarissa, ASD',
    F(141, { hair: 'bangs', top: 'tee', topC: '#22252a', bottom: 'wide', prop: 'model', bag: null }),
    'l5',
    0.4,
    1,
    [9, 26],
    [
      'Mind the corner. Mind the corner!',
      'It leans, but it is the concept now.',
      "Glue is not dry. Don't breathe on it, please.",
      'I moved it three metres and lost one column.',
    ],
    { speed: 0.95 },
  );
  go(
    'Ryan, ASD',
    M(142, { hair: 'curly', top: 'hoodie', topC: '#8b8d90', bottom: 'shorts', shoe: 'slipper', prop: 'cup' }),
    'l5b',
    0.6,
    -1,
    [13, 30],
    [
      'Print room, studio, print room, studio. Ten thousand steps.',
      "Is that yesterday's coffee? Yes. It is still coffee.",
      'They changed the site. Not the brief, the site.',
      'I went home. Home was also studio.',
    ],
  );
  go(
    'Prof Lim',
    'prof5',
    'l5',
    0.7,
    -1,
    [10, 18.5],
    [
      'I am not walking to your desk. I am just walking.',
      'Section first. Always section first.',
      'Who left the cutter on the floor? I am asking nicely.',
    ],
    { speed: 1 },
  );
  // ================================================================ evening: sports
  go(
    'Jia Hui, runner',
    F(151, { hair: 'pony', top: 'tee', topC: '#3d6b62', print: null, bottom: 'shorts', shoe: 'sneaker', bag: null, glasses: null }),
    'homeSport',
    0.7,
    1,
    [17, 21.5],
    [
      "Cannot stop. If I stop I don't start again.",
      'Two more rounds of the campus. I said that two rounds ago.',
      'Come and run lah, no need to be good.',
    ],
    { speed: 3.4 },
  );
  go(
    'Irfan, badminton',
    M(152, { skin: '#bd8259', hair: 'short', top: 'tee', bottom: 'shorts', prop: 'racket', bag: 'pack' }),
    'sport',
    0.3,
    1,
    [16.5, 21.5],
    [
      'Court is ours at seven. If CSD never book again.',
      'You play? We need one more. We always need one more.',
      'I am here to lose politely.',
    ],
  );
  go(
    'Timothy, basketball',
    M(153, { hair: 'crop', k: 1.07, top: 'tee', bottom: 'shorts', prop: 'ball', bag: null }),
    'sportNorth',
    0.5,
    -1,
    [16.5, 22],
    [
      'Three on three, losers buy drinks. I am very hydrated, thank you.',
      'The ceiling in the sports hall is very archi. You all should go and look.',
      'You want to join? Hold this first.',
    ],
  );
  go(
    'Kai Ling, runner',
    F(154, { hair: 'bob', top: 'tee', bottom: 'slim', bag: null, glasses: null }),
    'east',
    0.6,
    -1,
    [17.5, 22.5],
    [
      'The east side is flat. That is the only nice thing about the empty land.',
      'I run past here every night. Your studio light is always on.',
      'Planes are my pacers.',
    ],
    { speed: 3.1 },
  );
  go(
    'Sanjay, swimmer',
    M(155, { skin: '#7d4e33', hair: 'curly', top: 'tee', bottom: 'shorts', shoe: 'slipper', bag: 'sling' }),
    'sportNorth',
    0.2,
    1,
    [16.5, 21],
    ['Fifty metre pool and eight people in it. Why nobody tell anybody?', 'Goggles mark, I know.', 'After swim, prata. This is the law.'],
  );
  go(
    'Amelia, CSD',
    F(156, { hair: 'long', top: 'dress', prop: 'cup' }),
    'homeNorth',
    0.55,
    1,
    [17.5, 23],
    [
      'Going back to 55. If I faint halfway, leave me at 57, there is a lounge.',
      'Bubble tea is a walking drink.',
      'You going the other way? At this time? Oh. Studio.',
    ],
  );
  // ================================================================ after midnight: archi students and guards
  go(
    'Jasper, ASD',
    M(161, { hair: 'fringe', top: 'hoodie', topC: '#2b2e35', bottom: 'cargo', prop: 'model', bag: null }),
    'covered',
    0.35,
    1,
    [22.5, 31],
    [
      'I am taking it to my room. It does not like being alone.',
      'Two in the morning is the best time. No wind, no people.',
      'The wind took my roof. Then I found it. Then the wind took it again.',
      'If the guard asks, it is not flammable. It is very flammable.',
    ],
    { speed: 0.95 },
  );
  go(
    'Mei Qi, ASD',
    F(162, { hair: 'bun', top: 'tee', topC: '#22252a', bottom: 'wide', shoe: 'slipper', glasses: 'round', bag: 'pack', tube: true }),
    'west',
    0.6,
    1,
    [23, 31],
    [
      'Fab Lab until late, print room at one, fast food at five. That is a schedule.',
      'I heard birds. That is not good, right?',
      'My render finished. It is all black.',
      'Eh, go and sleep. I will also go. After you.',
    ],
  );
  go(
    'Bryan, ASD',
    M(163, { hair: 'curtain', top: 'shirt', topC: '#22252a', bottom: 'wide', prop: 'board' }),
    'fab',
    0.3,
    1,
    [23, 30],
    [
      'Makerspace 2 is open the whole night. So am I, apparently.',
      'I cut the plates mirror image. Now my site is in Malaysia.',
      'Anyone at the vending machine? No? Just us?',
    ],
  );
  go(
    'Mr Selvam, security',
    { like: 'guard1', skin: '#7d4e33' },
    'covered',
    0.7,
    -1,
    [21, 31.5],
    [
      'Studio again? You all pay rent for the hostel for what?',
      'Good evening. Or good morning, you tell me.',
      'Tonight quiet. Only two cats and the archi people.',
      'Walk under the shelter, the grass is wet.',
    ],
    { speed: 0.95 },
  );
  go(
    'Mr Ismail, security',
    { like: 'guard2', skin: '#bd8259' },
    'east',
    0.2,
    1,
    [20, 31.5],
    [
      "Please don't leave the model outside, I must report as unattended item.",
      'I check the doors. Building 1, all locked. Your studio, never.',
      'One plane every few minutes. You get used to it.',
    ],
    { speed: 0.95 },
  );
  if (lost.length) console.info('life: no way for', lost.join(', '));

  // ================================================================ small encounters. Which of them happen changes from day to day
  const at = (px, py, side = 0) => {
      const [x, z] = W([[px, py]])[0],
        p = free(x + side, z, 0) ?? [x + side, z];
      return [p[0], 0, p[1]];
    },
    meet = [],
    M2 = (o, hours) => {
      ctx.person(o);
      const p = ctx.people.at(-1);
      meet.push([p, hours]);
      return p;
    },
    N2 = Math.PI;
  M2(
    {
      at: at(330, 466),
      h: -1.2,
      look: F(171, { hair: 'bob', top: 'tee', topC: '#22252a', bottom: 'wide', bag: 'tote' }),
      pose: 'phone',
      name: 'Natalie, ASD',
      lines: ['Hold still. Very still. People in renders do not blink.'],
      talk: async (api) => {
        if (api.flag('renderPerson'))
          return api.talk('Natalie', 'My tutor asked who the person in the render is. I said "scale figure". You are welcome.');
        const a = await api.ask(
          'Natalie',
          "Eh, you! I need one human in my photo, for scale. You don't have to do anything. That is the whole job.",
          [
            ['Walk past, looking at nothing', 'walk'],
            ['Point at the building', 'point'],
            ['No, I have hair problems', 'no'],
          ],
        );
        if (a === 'no') {
          await api.talk('Natalie', 'It will be at 30 percent opacity. Nobody can see your hair. Fine, fine.');
          return;
        }
        api.sfx('snap');
        api.pass(6);
        api.flag('renderPerson', a);
        api.fx({ sanity: 6 });
        await api.talk(
          'Natalie',
          a === 'walk'
            ? 'Perfect. So empty. You have a real gift.'
            : 'Why does everybody point? Nobody points at buildings. But okay, very render.',
          'I will put you beside the tree, at 30 percent opacity. Like a memory.',
        );
      },
    },
    [9.5, 17.5],
  );
  M2(
    {
      at: at(560, 474),
      h: -N2 / 2,
      look: {
        like: 172,
        sex: 'm',
        age: 0.8,
        hairC: '#8b8885',
        hair: 'short',
        top: 'linen',
        topC: '#ddd5c4',
        bottom: 'straight',
        bag: 'sling',
        w: 0.4,
      },
      pose: 'stand',
      name: 'Lost visitor',
      lines: ['Building 1, 2, 3, 5. I counted again. Still 1, 2, 3, 5.'],
      talk: async (api) => {
        if (api.flag('building4'))
          return api.talk('Lost visitor', 'I told my wife I am at building 4. She says very nice, what can you see. I said, grass.');
        const a = await api.ask('Lost visitor', 'Excuse me, building 4? I have a meeting there. This map goes 1, 2, 3, 5.', [
          ['There is no building 4. You are standing on it.', 'true'],
          ['Second star to the right', 'joke'],
          ['Let me see the letter', 'look'],
        ]);
        api.pass(5);
        api.flag('building4', a);
        if (a === 'true') {
          api.fx({ sanity: 4 });
          await api.talk(
            'Lost visitor',
            'This grass is building 4?',
            'It was on the plan. The plan is not finished. That explains the carpet on the invitation: green.',
          );
        } else if (a === 'joke') {
          api.fx({ sanity: 3 });
          await api.talk(
            'Lost visitor',
            'And straight on till morning. Young man, I taught literature for thirty years. Which building really?',
            'Not there? Aiyah. Then I will have coffee.',
          );
        } else {
          api.fx({ sanity: 6 });
          api.sfx('good');
          await api.talk(
            'Lost visitor',
            'Here. "Room 1.415".',
            'Ah. Building one, level four. So the four was the level! Thank you. You are saving a whole committee.',
          );
        }
      },
    },
    [10, 16.5],
  );
  M2(
    {
      at: at(428, 500),
      h: N2,
      look: M(173, { hair: 'fringe', top: 'tee', topC: '#d8c08a', bottom: 'bermuda', shoe: 'slipper', bag: null }),
      pose: 'phone',
      name: 'Kelvin, ESD',
      lines: ["DSBJ ah. Don't say bo jio."],
      talk: async (api) => {
        const day = api.S.week * 10 + api.S.day;
        if (api.flag('catering') === day)
          return api.talk('Kelvin', "Today's leftover is gone. I refresh the chat every four minutes. I will know.");
        const a = await api.ask(
          'Kelvin',
          'DSBJ! Somebody says the seminar on level 2 finished, whole table of bee hoon and curry puff left. Go or not?',
          [
            ['Go now, run', 'run'],
            ['Tell studio first', 'tell'],
            ['It is always a rumour', 'no'],
          ],
        );
        api.flag('catering', day);
        if (a === 'no') return api.talk('Kelvin', 'That is what I said last week. Last week was satay.');
        const luck = Math.random() < (a === 'run' ? 0.7 : 0.4);
        api.pass(a === 'run' ? 15 : 20);
        if (luck) {
          api.sfx('good');
          api.fx({ energy: a === 'run' ? 16 : 12, sanity: a === 'run' ? 3 : 10 });
          await api.talk(
            'Kelvin',
            a === 'run'
              ? 'Curry puff still warm! Take two. Take one for later. Later is now.'
              : 'You brought eleven people. There were nine curry puffs. But now you are a hero in studio.',
          );
        } else {
          api.sfx('bad');
          api.fx({ energy: -3, sanity: 2 });
          await api.talk('Kelvin', 'One tray. Inside, one piece of garnish.', 'We each had half. It was a good garnish.');
        }
      },
    },
    [12.8, 19],
  );
  M2(
    {
      at: at(404, 344),
      h: 0.2,
      look: M(174, { hair: 'curtain', top: 'tee', topC: '#e9e5db', bottom: 'cargo', prop: 'model', bag: null }),
      pose: 'stand',
      name: 'Wei Jie, ASD',
      lines: ['Please walk slowly. Around me. In a big circle.'],
      talk: async (api) => {
        if (api.flag('fragile') === 'dropped')
          return api.talk('Wei Jie', 'It is called "after the event" now. The tutor likes it more. We don\'t talk about it.');
        if (api.flag('fragile')) return api.talk('Wei Jie', 'You are the only person I trust with paper.');
        const a = await api.ask(
          'Wei Jie',
          'My shoelace. Can you hold this? Two minutes. It is 0.3 mm card and it took me nineteen hours.',
          [
            ['Hold it with both hands', 'both'],
            ['One hand, it is light', 'one'],
            ['I am not ready for this', 'no'],
          ],
        );
        if (a === 'no') return api.talk('Wei Jie', 'Honest. I respect that. I will just walk like this forever.');
        api.sfx('note');
        await api.talk('Wei Jie', "Don't move. Don't talk. There is a plane coming.");
        const b = await api.ask(
          'Wei Jie',
          'The plane goes over, very low. The whole thing hums. Something is going to sneeze, and it is you.',
          [
            ['Hold your breath', 'hold'],
            ['Turn away and sneeze', 'turn'],
            ['Put it on the floor', 'floor'],
          ],
        );
        api.pass(4);
        if (a === 'one' && b !== 'floor') {
          api.sfx('drop');
          api.fx({ sanity: -6 });
          api.flag('fragile', 'dropped');
          await api.talk('Wei Jie', '...', 'Okay. One column. Two columns. The core. Okay. It is a ruin now. Ruins are a typology.');
        } else {
          api.sfx('perfect');
          api.fx({ sanity: 9 });
          api.flag('fragile', 'safe');
          await api.talk(
            'Wei Jie',
            b === 'floor'
              ? 'On the floor. Of course. Why did I never think of the floor?'
              : 'Nothing fell. NOTHING FELL. I owe you one bubble tea. Large.',
          );
        }
      },
    },
    [11, 25],
  );
  M2(
    {
      at: at(512, 290, 1.2),
      h: -0.8,
      look: F(175, {
        hair: 'long',
        glasses: 'square',
        top: 'tee',
        topC: '#9fb6c4',
        bottom: 'straight',
        prop: 'laptop',
        lanyard: true,
        bag: 'pack',
      }),
      pose: 'stand',
      name: 'Hui Xian, ESD',
      lines: ['One question only. It is always one question only.'],
      talk: async (api) => {
        if (api.flag('survey'))
          return api.talk(
            'Hui Xian',
            `Update: the average archi student sleeps 4.1 hours. You are ${api.flag('survey') > 5 ? 'my outlier. I removed you.' : 'very normal. I am sorry.'}`,
          );
        const a = await api.ask('Hui Xian', 'Hi, survey for my stats project! How many hours did you sleep last night?', [
          ['Eight', 8],
          ['Four, maybe', 4],
          ['What is the unit?', 1],
        ]);
        api.pass(3);
        api.flag('survey', a);
        api.fx({ sanity: 4, cash: 1 });
        await api.talk(
          'Hui Xian',
          a === 8
            ? 'Which pillar? Architecture? And you say eight. I will write "refused to answer".'
            : a === 4
              ? "Thank you. You are archi, right? I don't need to ask, it is in the eyes."
              : 'Minutes, then. Okay. Please sit down somewhere.',
          'Here, one dollar. The budget was five dollars, for five people.',
        );
      },
    },
    [10, 21],
  );
  let day = -1;
  ctx.update((dt, t, P, S) => {
    if (!S) return;
    const d = S.week * 10 + S.day;
    if (d === day) return;
    day = d;
    const skip = [(d * 7 + 3) % 5, (d * 3 + 1) % 5];
    meet.forEach(([p, h], i) => {
      p.hours = skip.includes(i) && d !== 10 ? [99, 99] : h;
    });
  });
  ctx.lifeCount = { made, lost };
}
