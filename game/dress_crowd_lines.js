// What the crowd says when one comes near, and who they are. [when, line]: when = {h: [from, to]} hours (after midnight 24 to 30), wet: only in rain (false: only when dry), at: place, do: what they are doing, with: what they carry.
const A = (q, ...t) => t.map((s) => [q, s]);
export const SAY = [
  // ---- the morning
  ...A(
    { h: [6, 9.3] },
    'If I walk any faster I will arrive awake.',
    'Breakfast is a big word for one biscuit.',
    'Eight thirty class should be illegal.',
    'I took the stairs. I regret the stairs.',
    'Good morning. I say that with no evidence.',
    'My alarm and I are not on speaking terms.',
    'Wait, is today odd week or even week?',
    'I left the room at the same time as my shadow.',
  ),
  ...A(
    { h: [8.3, 9.3] },
    'Cannot talk, attendance.',
    'He locks the door at nine sharp. Sharp, sharp.',
    'You go first, tell him I am in the toilet.',
  ),
  ...A(
    { h: [9.3, 11.6] },
    'I have a one hour break. I will spend it deciding what to do.',
    'The lecture was good. I think. I was there in spirit.',
    'Prof said "obviously" four times. Nothing was obvious.',
    'Group meeting in ten minutes. Nobody did the thing.',
  ),
  // ---- noon
  ...A(
    { h: [11.5, 14] },
    'Go now, before the queue wakes up.',
    'What are you eating? I need somebody else to decide.',
    'Economy rice. Always a gamble, never a mistake.',
    'Eh, chope a table first. I got tissue.',
    'The noodle queue is at the pillar already. We are finished.',
    'I said light lunch. Then I saw the chicken.',
    'Two dollars for kopi, five for the feeling.',
    'Lunch is the only class I never skip.',
  ),
  ...A(
    { h: [14, 17.5] },
    'Food coma. Do not test me now.',
    "Three o'clock is the longest hour. We measured.",
    'I need sugar, or a nap, or a new degree.',
    'Tutorial got moved again. To the same room.',
    'My laptop is at nine percent. So am I.',
    'You free on Thursday? No? Good, nobody is.',
  ),
  // ---- the evening
  ...A(
    { h: [17.3, 20] },
    'The light is nice now. Everybody looks like a poster.',
    'Class is over. The work is not.',
    'Dinner here or outside? If outside, who is driving? Nobody drives.',
    'My mother asked if I am coming home. I said define home.',
    'Look, the sky is trying very hard today.',
    "Seven o'clock, sports hall. Bring the good shuttlecocks.",
  ),
  ...A(
    { h: [20, 24] },
    'One more hour. I said that one hour ago.',
    'Supper later? I am asking for a friend. The friend is me.',
    'My roommate is on call with his girlfriend. I live outside now.',
    'The vending machine ate my two dollars. I forgive it.',
    'Night class people are a different species.',
  ),
  ...A(
    { h: [23.5, 31] },
    'Only us and the moths.',
    'I am not sleeping late. I am sleeping early, for tomorrow.',
    "If the sun comes up, just don't look at it.",
    'Is that a bird? Please say it is not a bird.',
    'My submission is at 2359. It is now 0100. Let us not talk.',
    'Everything is funny at this hour. It will not be at nine.',
  ),
  // ---- weather
  ...A(
    { wet: true },
    'This umbrella is for one person and half a bag.',
    'My socks are a swimming pool.',
    'It said thirty percent chance. This is the thirty percent.',
    'Wait five minutes, it will stop. I said that twenty minutes ago.',
    'Run lah, run! No, not there, puddle!',
    'My notes are now a watercolour.',
    'At least it is cooler. I am finding the positive.',
    'Whose idea was it to dry laundry today?',
  ),
  ...A(
    { wet: false, h: [10, 17] },
    'So hot. I am walking from shade to shade like a cat.',
    'Thirty three degrees and I wore black. Again.',
    'Can we stand under something? Anything?',
    'The aircon inside is winter. Here is soup. There is no spring.',
  ),
  // ---- places
  ...A(
    { at: 'covered' },
    'This walkway is the best thing they built. Fight me.',
    'I know every pillar here by now. That one is my favourite.',
    'From here to the hostel is one and a half songs.',
  ),
  ...A(
    { at: 'spine' },
    'I sit here for the wind. There is no wind.',
    'If you stand here long enough, everybody you owe money walks past.',
    'They call it the learning spine. My spine is the one that hurts.',
  ),
  ...A(
    { at: 'lawn' },
    'There is a path. This is faster.',
    'The grass is wet. I found out by sitting.',
    'I touched grass. Tick. Can go back in now.',
    'Somebody drew a very straight line across this lawn. It was all of us.',
  ),
  ...A(
    { at: 'hostel' },
    'Laundry room has one dryer that works. I will not say which.',
    'My room is on nine. My motivation is on one.',
    'Whose cooking smells like that? I want to be their friend.',
    'Quiet hours start at eleven. Loud hours also, somehow.',
  ),
  ...A(
    { at: 'track' },
    'I came to run. I am studying the track first.',
    'One round is four hundred metres. That is information, not a plan.',
    'My watch says I am in recovery. I have not started.',
  ),
  ...A(
    { at: 'upstairs' },
    'Lift or stairs? Lift. Why did I even ask.',
    'Level three is always colder. It is science.',
    'I press the button twice. It helps.',
    'I am looking for room 2.305. So was I last week.',
  ),
  ...A(
    { at: 'mrt' },
    'Train was packed like a model box.',
    'Six minutes from the platform. Seven with this bag.',
    'Going to town. Need anything? No? Good, no space.',
  ),
  ...A({ at: 'garden' }, "Nobody knows there is a garden up here. Don't tell.", 'I come here to call home. Good signal, nice plants.'),
  // ---- what they do
  ...A(
    { do: 'run' },
    'Cannot. Talk. Running.',
    'Last round! It is always the last round!',
    'You. Join. Next time.',
    'Left side, left side, thank you!',
  ),
  ...A(
    { do: 'phone' },
    'Sorry, I was looking at a picture of lunch.',
    'I am replying "on the way". I am not on the way.',
    'The group chat has 214 messages. All of them "ok".',
  ),
  ...A(
    { do: 'group' },
    'We are having a meeting about when to have the meeting.',
    'So who is doing the slides? Look at my face. Not me.',
    'You heard or not? Actually never mind, you did not hear.',
    'He said that? With his mouth?',
    'Okay, on three, everybody say which part they did.',
  ),
  ...A(
    { do: 'sit' },
    'I am only resting my eyes. With my eyes open.',
    'Sit, sit. The bench is free. Like the advice.',
    'I told them I am in the library. The library has good wind.',
  ),
  ...A(
    { do: 'grass' },
    'We ordered two pizzas for six people. There will be politics.',
    'Got ants. We have an agreement with the ants.',
    'I brought my readings outside. They got some sun.',
  ),
  ...A(
    { with: 'model' },
    'Please, a wide circle. Very wide.',
    'It is one to two hundred. My panic is one to one.',
    'If I sneeze, the east wing goes.',
  ),
  ...A({ with: 'tube' }, 'The tube has my drawings. And one umbrella. And lunch.', 'I hit three people with this today. Sorry in advance.'),
  ...A({ with: 'board' }, 'A1 board plus wind equals sailing.', 'Hold the other side? No? Okay, I will be a kite.'),
  // ---- any time
  ...A(
    {},
    'Hello! ...We have met, right? Let us say yes.',
    'You look like archi. It is the bag. And the eyes.',
    'Walk with me, but I am going to the toilet.',
    'Can.',
    'Aiyah, I forgot what I came out for.',
    'Everything also due on Friday. Friday should apologise.',
    'I am fine. This is what fine looks like.',
    'You know where got free food? Asking for research.',
  ),
];
export const STAFF = [
  ['Good morning. Or whichever one it is now.', [5, 12]],
  ["Your student card, wear it, don't eat it.", [0, 31]],
  ['The form is online. The help for the form is also a form.', [8, 19]],
  ['Walk carefully, they just mopped there.', [0, 31]],
  ['I have been here since the first batch. You all get younger.', [0, 31]],
  ['Going for lunch. If anybody asks, I am in a meeting.', [11, 14.5]],
  ['Late already, go home. ...You live here? Then go there.', [20, 31]],
];
export const NAMES = {
  f: [
    'Hui Ling',
    'Nurul',
    'Shi Min',
    'Kavya',
    'Jia Yi',
    'Aisyah',
    'Pei Shan',
    'Divya',
    'Xin Hui',
    'Siti',
    'Rui En',
    'Meera',
    'Yu Xuan',
    'Farhana',
    'Zi Ning',
    'Ananya',
    'Wan Ting',
    'Izzati',
    'Jing Yi',
    'Lakshmi',
    'Qian Hui',
    'Syahirah',
  ],
  m: [
    'Wei Ming',
    'Hakim',
    'Jun Hao',
    'Arjun',
    'Zhi Wei',
    'Danish',
    'Kai Xiang',
    'Vikram',
    'Yong Sheng',
    'Syafiq',
    'Guan Yu',
    'Rahul',
    'Jing Kai',
    'Amirul',
    'Boon Hwee',
    'Karthik',
    'Zheng Yang',
    'Firdaus',
    'Shao Wei',
    'Naveen',
    'Ethan',
    'Hafiz',
  ],
  of: ['ASD', 'EPD', 'ESD', 'CSD', 'DAI', 'freshmore', 'exchange'],
};
/** Four or five lines that fit. c = { h, wet, at, do, with, staff } */
export function pick(c, n = 5, r = Math.random) {
  if (c.staff)
    return STAFF.filter(([, h]) => c.h >= h[0] && c.h < h[1])
      .map((q) => q[0])
      .sort(() => r() - 0.5)
      .slice(0, n);
  const own = [],
    any = [];
  for (const [q, t] of SAY) {
    if (q.h && !(c.h >= q.h[0] && c.h < q.h[1])) continue;
    if (q.wet !== undefined && q.wet !== c.wet) continue;
    if (q.at && q.at !== c.at) continue;
    if (q.do && q.do !== c.do) continue;
    if (q.with && q.with !== c.with) continue;
    (q.at || q.do || q.with || q.wet ? own : any).push(t);
  }
  const mix = (a) =>
      a
        .map((t) => [r(), t])
        .sort((a, b) => a[0] - b[0])
        .map((q) => q[1]),
    o = mix(own),
    a = mix(any),
    out = [];
  while (out.length < n && (o.length || a.length)) {
    if (o.length) out.push(o.pop());
    if (out.length < n && a.length) out.push(a.pop());
  }
  return out;
}
