// The rules of the week as plain numbers and pure functions: how hard it is, what counts for the grade, sleep, money, comfort. No picture, no page: node can test it.
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const up = (a, b, x) => {
  const t = cl((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** pay: allowance per day. start: money on the first Monday. mat: price of materials. drain: mood lost per hour. room: how much comfort a day has room for. bar: how much higher or lower the grades hang. jury: how much a wrong answer costs. */
export const LEVELS = {
  chill: {
    name: 'Chill',
    note: 'Kind juries, cheap plywood, room for naps.',
    pay: 11,
    start: 55,
    mat: 0.75,
    drain: 0.6,
    room: 95,
    bar: -0.07,
    jury: 0.8,
    late: 20,
  },
  studio: {
    name: 'Studio',
    note: 'A normal week. Tight, but it can be done.',
    pay: 8,
    start: 40,
    mat: 1,
    drain: 1,
    room: 62,
    bar: 0,
    jury: 1,
    late: 10,
  },
  thesis: {
    name: 'Thesis',
    note: 'Little money, short nerves, a jury that slept badly.',
    pay: 6,
    start: 28,
    mat: 1.25,
    drain: 1.32,
    room: 46,
    bar: 0.05,
    jury: 1.25,
    late: 5,
  },
};
export const level = (S) => LEVELS[S.level] ?? LEVELS.studio;

// ---- materials: base price of one go, and what it is worth when it comes out of the scrap bin instead
export const MATERIAL = {
  laser: { price: 8, name: 'a sheet of 3 mm plywood', free: 'Offcuts from the scrap bin', worth: 0.6 },
  build: { price: 6, name: 'card, glue and new blades', free: 'Old boxes and leftover glue', worth: 0.65 },
  print: { price: 9, name: 'three A1 sheets', free: 'A3 in black and white, taped together', worth: 0.5 },
};
export const cost = (S, id) => Math.round(MATERIAL[id].price * level(S).mat * 2) / 2;

// ---- how steady the hands and the head are: 1 rested, down to 0.62
export const focus = (energy, sanity) => +(0.62 + 0.24 * up(4, 42, energy) + 0.14 * up(4, 38, sanity)).toFixed(3);
/** The laser plates carry the model: without good plates it can only be so good. */
export const modelFrom = (stack, laser) => cl(stack * (0.62 + 0.38 * laser));
export const homework = (B) => cl((B.notes ?? 0) * 0.6 + (B.site ?? 0) * 0.4);

// ---- the crit. Work sets where the mood starts and how high it can go; answers move it between the two
export function critRules({ B, L, face = 60, late = 0, bonus = 0 }) {
  const work = cl(B.model * 0.5 + B.panels * 0.28 + homework(B) * 0.22),
    start = cl(0.08 + work * 0.6 + (face > 40 ? 0.03 : face > 20 ? 0 : -0.05) - late * 0.08 + bonus * 0.5, 0.05, 0.8);
  return { work, start, cap: cl(0.26 + work * 0.76 + bonus, 0.2, 1), step: [-0.11 * L.jury, 0.012, 0.068] };
}
/** What the week is worth, 0 to 1. The work is two thirds, how one stood there is one third, and talk cannot lift weak work into another class. */
export function total(B, crit = 0) {
  const w = B.model * 0.31 + B.panels * 0.18 + homework(B) * 0.16;
  return cl(Math.min(w + crit * 0.35, (w / 0.65) * 0.82 + 0.16));
}
const G = [
  [0.92, 'A+', 'The professor asked for a photo of your model.'],
  [0.83, 'A', 'Solid work. You may now sleep for two days.'],
  [0.73, 'B+', 'They said "promising". Twice.'],
  [0.62, 'B', 'It stands up. So do you.'],
  [0.5, 'C+', 'There is an idea in there. They looked for it together.'],
  [0.38, 'C', 'The concept was strong. The glue was not.'],
  [0.26, 'D', 'See you at resubmission.'],
  [0, 'F', 'They were very polite about it. That was the worst part.'],
];
export const grade = (s, L, came = true) => {
  const g = came ? G.find((q) => s >= q[0] + (q[0] ? L.bar : 0)) : s > 0.35 ? G[6] : G[7];
  return {
    mark: g[1],
    text: came ? g[2] : 'You slept through your own crit.',
    good: ['A+', 'A', 'B+'].includes(g[1]),
    pass: !['D', 'F'].includes(g[1]),
  };
};

// ---- sleep. min = minutes since midnight of the day one goes to bed (may run past 1440)
export function sleep(min, fell = false) {
  const bed = min + (fell ? 0 : 20);
  let wake = 1920,
    late = 0;
  if (wake - bed > 570) wake = Math.max(1440 + 390, bed + 570);
  const h0 = (wake - bed) / 60;
  if (h0 < 5.6) {
    late = Math.round(((5.6 - h0) * 14) / 5) * 5;
    wake += late;
  }
  const hrs = cl((wake - bed) / 60, 0, 14);
  return {
    hrs,
    wake: wake - 1440,
    late,
    energy: Math.round(cl(14 + 80 * up(2, 8.6, hrs) - (fell ? 12 : 0), 14, 94)),
    sanity: Math.round(hrs > 7.4 ? 12 : hrs > 6 ? 7 : hrs > 4.5 ? 1 : -7) - (fell ? 5 : 0),
  };
}

// ---- comfort: the same thing counts once a day, and one day has only so much room for it
/** book = { n: { key: act }, sum } of today. act = number of the visit: all that one visit gives counts, the next visit to the same thing gives nothing. Gives back what of `gain` still counts. */
export function comfort(book, key, gain, L, act = null) {
  const was = book.n[key];
  if (was !== undefined && (act === null || was !== act)) return 0;
  const room = cl(1.15 - book.sum / L.room, 0.12, 1),
    v = gain * room;
  book.n[key] = act ?? 1;
  book.sum += v;
  return v;
}
export const again = (book, key) => {
  const k = 'e:' + key,
    n = book.n[k] ?? 0;
  book.n[k] = n + 1;
  return [1, 0.65, 0.35, 0.15][Math.min(3, n)];
};

/** Mood lost per hour of the day. owed = graded things still open, day 0 to 4. */
export const drain = ({ L, day, h, owed, energy, wet = 0 }) =>
  L.drain *
  ([0.75, 0.95, 1, 1.25, 1.35][day] ?? 1) *
  (0.75 + owed * (0.28 + 0.22 * up(12, 22, h)) + (energy < 22 ? 1 : 0) + (h > 23.5 ? 1.1 : 0) + wet * 1.4);

// ---- three ways a week can end
export const ENDINGS = {
  work: {
    name: 'The wall',
    text: [
      'Your panels stay up for the open house. Someone from another university takes a photo of your detail.',
      'Prof keeps your model on the shelf behind his desk. The good shelf.',
      'A first-year asks how you did it. You say "early nights". It is not even fully a lie.',
    ],
  },
  people: {
    name: 'Supper',
    text: [
      'Nobody talks about the crit. Then everybody talks about the crit. The prata is cold and perfect.',
      'Six people, one table, eleven plates. Somebody falls asleep on your shoulder.',
      'You walk back along the covered walk, all in one line, too tired to be sad.',
    ],
  },
  crash: {
    name: 'The long sleep',
    text: [
      'You sleep nineteen hours. Ma leaves soup outside, and then more soup.',
      'Saturday did not happen. On Sunday you find a paper column in your hair.',
      'The model goes under the bed. You will laugh about this. In week five, maybe.',
    ],
  },
};
export const ending = ({ good, pass, friends, sanity }) =>
  good && (friends < 3 || sanity < 45) ? 'work' : friends >= 2 && sanity >= 28 && pass ? 'people' : good ? 'work' : 'crash';
