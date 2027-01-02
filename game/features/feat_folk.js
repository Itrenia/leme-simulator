// The students who remember: who they are, what they like, a story of three steps each, how they help at the crit. Only words and numbers. The machinery is in feat_friends.js.
/** Small things one can give. Price in dollars. */
export const GIFTS = {
  kopi: { t: 'A kopi', p: 1.6 },
  tart: { t: 'An egg tart', p: 2 },
  blades: { t: 'A pack of blades', p: 2.5 },
  glue: { t: 'A tube of glue', p: 3 },
  grit: { t: 'Three sheets of 240 grit', p: 2 },
  seeds: { t: 'A packet of chilli seeds', p: 2.5 },
  pen: { t: 'A 0.3 pen', p: 2.5 },
  noodle: { t: 'Cup noodles', p: 1.5 },
};
export const RANK = [
  [0, 'Seen around'],
  [8, 'Says hi'],
  [22, 'Friend'],
  [42, 'Good friend'],
  [66, 'Keeps you a seat'],
];
// name: exactly as in the module that made the person (y = floor height, when several share a name). job: one line for the phone.
// steps: [talk with a choice, a favour (fetch from `to` before `by` o'clock), talk with a choice]. Options: [label, points, answer, fx].
// crit: what a good friend does on Friday: hint (one look for help), or a little for model, panels, notes, mood.
export const FOLK = [
  {
    id: 'farah',
    me: 'I glue with the left hand and argue with the right.',
    name: 'Farah',
    y: 18.8,
    job: 'Studio 3, the site model table',
    like: 'glue',
    fact: 'Farah glues with the left hand and argues with the right.',
    hi: 'You are the one with the tower, right? I am the one with two norths.',
    say: [
      'The river moved again. Nobody touched it.',
      'If you see a contour on the floor, that is ours.',
      'I dream in 1:200 now. My mother is 8 millimetres.',
    ],
    steps: [
      {
        text: 'Be honest. If the base is wrong by two millimetres, do we start again?',
        a: [
          ['At 1:200 that is a whole pavement', 10, 'Thank you. I needed somebody outside the group to say it. Ben, you hear that?'],
          ['Nobody will measure', 4, 'Prof measures. Prof has a scale ruler on his keychain.'],
          ['Move north a little', 6, 'We did. That is why there are two.'],
        ],
      },
      {
        text: 'I cannot leave the table, the glue is at the stage. There are cork offcuts in the Fab Lab bin, next to the sheet rack. Can you?',
        to: 'fab-offcut',
        what: 'Take the cork offcuts',
        by: 21,
        thanks: 'Cork! Real cork. Okay, the hill is saved. The hill owes you.',
      },
      {
        text: 'We finished. I looked at it and felt nothing, then I went to the toilet and cried a bit. Is that normal?',
        a: [
          [
            'Very. It is called Thursday',
            10,
            'Okay. Then I am normal. Come, I put your name under ours, small, at the back.',
            { sanity: 8 },
          ],
          [
            'It is a really good hill',
            9,
            'It IS a really good hill. I will bring it on Friday, and I will sit where you can see me.',
            { sanity: 6 },
          ],
        ],
      },
    ],
    crit: ['model', 'Farah straightened your base and hid the glue with a tree.'],
  },
  {
    id: 'zhihao',
    me: 'I count steps. One step is 71 centimetres. Always.',
    name: 'Zhi Hao',
    y: 18.8,
    job: 'Studio 3, measures with his heart',
    like: 'tart',
    fact: 'Zhi Hao counts steps instead of measuring. 1 step is 71 cm.',
    hi: 'My half fits. Tell them my half fits.',
    say: ['Somebody moved my scale ruler, so I moved the scale.', 'Technically I slept. Technically.', 'North is a mood.'],
    steps: [
      {
        text: 'Bet you do not know how many steps it is from the studio to the canteen.',
        a: [
          ['Two hundred and something', 7, '212. You said "something". Respect.'],
          ['I take the lift', 5, 'The lift is 6 steps and one existential wait.'],
          ['You counted?', 9, 'I count everything. It is cheaper than a tape measure. You are the first person to ask.'],
        ],
      },
      {
        text: 'Eh. My tape measure is at the big timber house by the lawn, on the joinery bench. I was, how to say, measuring with witnesses. Can help me take?',
        to: 'handmeasure',
        what: 'Take the tape measure',
        by: 19,
        thanks: 'My tape! Now I can prove that my steps were right all along.',
      },
      {
        text: 'Prof asked where my numbers come from. I said "from walking". He wrote it down. Is that good writing down or bad writing down?',
        a: [
          [
            'Good. That is a method',
            10,
            'A METHOD. I have a method. I will stand behind you on Friday and look like research.',
            { sanity: 7 },
          ],
          ['Bring the tape next time', 7, 'Fair. I will bring both. The tape for him, the steps for me.', { sanity: 4 }],
        ],
      },
    ],
    crit: ['notes', 'Zhi Hao paced out your site again and gave you the numbers.'],
  },
  {
    id: 'kaiting',
    me: 'I name every massing. Number eight is Gerald.',
    name: 'Kai Ting',
    y: 18.8,
    job: 'Studio 3, foam and nine massings',
    like: 'blades',
    fact: 'Kai Ting names every massing. Number eight is Gerald.',
    hi: 'Careful, that chair has foam on it. That chair is mostly foam.',
    say: [
      'Gerald is fine. Thank you for asking about Gerald.',
      'One long cut. Breathe out while you do it.',
      'I owe you glue. I know. I know.',
    ],
    steps: [
      {
        text: 'I have to throw away eight of the nine by tonight. How do people do this?',
        a: [
          ['Photograph them first', 10, 'A funeral with pictures. Yes. That is respectful.'],
          ['Keep them all', 6, 'My locker is full. My room is full. My roommate sleeps next to number three.'],
          ['Bin them, do not look', 4, 'You are a cold person. I might need that.'],
        ],
      },
      {
        text: 'The hot wire cutter is free until late, but my foam block is still at the counter in the Fab Lab. If I leave, somebody takes my table. You go?',
        to: 'fab-signin',
        what: 'Ask for the foam block',
        by: 20,
        thanks: 'Blue foam! Warm from your hands. That is weird. Thank you.',
      },
      {
        text: 'So. Gerald passed the interim. They want Gerald at 1:50. I do not know how to scale up a feeling.',
        a: [
          ['Make one corner of him, perfectly', 10, 'One perfect corner. Okay. Wait, that also works for yours, you know.', { sanity: 7 }],
          ['Bigger foam', 6, 'Bigger foam. You are joking, but I have a supplier.', { sanity: 5 }],
        ],
      },
    ],
    crit: ['model', 'Kai Ting made one clean cut where yours was fuzzy.'],
  },
  {
    id: 'junwei',
    me: 'My kopi is siew dai. Less sugar. The rest of my life has no sugar at all.',
    name: 'Jun Wei',
    y: 18.8,
    job: 'Studio 3, day three',
    like: 'kopi',
    fact: 'Jun Wei drinks kopi siew dai: less sugar.',
    hi: 'What day is it? No, wait. Do not say it.',
    say: ['I went home once. The bed was very loud.', 'Eighty percent done. Still.', 'If I blink slowly, that is a nap.'],
    steps: [
      {
        text: 'My alarm rang just now. I thought it was the laser cutter, so I waited for it to finish.',
        a: [
          [
            'Lie down, I wake you in 40',
            10,
            '...That was the best forty minutes of the term. You even moved the glue away from my face.',
            { min: 15 },
          ],
          ['Same', 6, 'Same. We should start a club. We would sleep through the meetings.'],
          ['Kopi?', 7, 'You speak my language. Siew dai.'],
        ],
      },
      {
        text: 'My sketchbook is somewhere in the library. By the scanners, I think. I was scanning my own hand. Do not ask.',
        to: 'lib-scan',
        what: 'Pick up the sketchbook',
        by: 21.5,
        thanks: 'My sketchbook! Did you look inside? Good. Do not. The first page is a list of beds.',
      },
      {
        text: 'I finished. A hundred percent. Now I have two days and I do not know what people do.',
        a: [
          [
            'Sleep, then help me',
            10,
            'Deal. In that order. I will sit in the front on Friday and nod at everything you say.',
            { sanity: 7 },
          ],
          ['Go home. See your mum', 9, 'She will not recognise me. ...Okay. I will bring back soup. For you also.', { sanity: 8 }],
        ],
      },
    ],
    crit: ['mood', 'Jun Wei sits in the front row and nods at everything you say.'],
  },
  {
    id: 'wenxin',
    me: 'I have 41 versions of one file. The good one is v23.',
    name: 'Wen Xin',
    y: 18.8,
    job: 'Studio 3, saves every five minutes',
    like: 'noodle',
    fact: 'Wen Xin has 41 versions of one file. The good one is v23.',
    hi: 'Do not lean on that. The cable is holding by hope.',
    say: ['Saved. Sorry. Reflex.', 'v42. We do not speak about v41.', 'My laptop fan is my white noise.'],
    steps: [
      {
        text: 'If I send you a copy of my file, you do not have to open it. Just... have it. In case.',
        a: [
          ['Send it. I guard it', 10, 'It is 2 gigabytes. You are now my cloud. I feel calm for the first time since Monday.'],
          ['Have you got a drive?', 6, 'It is called "other laptop".'],
          ['What if mine crashes?', 4, 'Do not say that word in here!'],
        ],
      },
      {
        text: 'Print room has my test print, I think it is in the claim tray, and if somebody steps on it I will become a ghost. Can?',
        to: 'pr-claim',
        what: 'Look through the claim tray',
        by: 22,
        thanks: 'No footprints! And the greys are really grey. You are a good omen.',
      },
      {
        text: 'They liked it. They liked v23, from last week. I spent four days making it worse. What do I do with that?',
        a: [
          ['Knowing when to stop is a skill', 10, 'I will put that on a sticky note. On the laptop. On the save button.', { sanity: 8 }],
          ['Delete the rest', 7, 'Delete? ...I will archive them very far away.', { sanity: 5 }],
        ],
      },
    ],
    crit: ['panels', 'Wen Xin fixed your line weights at midnight and did not tell you.'],
  },
  {
    id: 'syafiq',
    me: 'I say my first sentence to a chair eleven times. Then I am calm.',
    name: 'Syafiq, rehearsing',
    y: 18.8,
    job: 'The review space, talks to chairs',
    like: 'tart',
    fact: 'Syafiq says his first sentence to a chair eleven times, then he is calm.',
    hi: 'Sorry, do you mind being a chair for one minute? You are very good at it.',
    say: ['Three minutes thirty. Getting there.', 'The second chair smiled today.', 'Never start with "so".'],
    steps: [
      {
        text: 'When they go quiet after you speak, what do you do?',
        a: [
          ['Point at the drawing and wait', 10, 'Wait. Just wait? That is so brave. I will practise waiting.'],
          ['Talk more', 4, 'That is how I ended up telling them about my cat.'],
          ['Die a little', 7, 'Honest. Everybody dies a little. Good to know.'],
        ],
      },
      {
        text: 'I left my cue cards at the student counter in the Campus Centre. Card four is the important one. Card four is the ending.',
        to: 'cc-lost',
        what: 'Ask for the cue cards',
        by: 18.5,
        thanks: 'All seven! Card four says "thank you". I would have forgotten to say thank you.',
      },
      {
        text: 'Come, your turn. I will be the jury. "So. What is the concept?"',
        a: [
          [
            'A threshold between the many and the one',
            10,
            'Clean. Then look left, then stop. On Friday look at me, I will show you with my hand.',
            { min: 10, sanity: 6 },
          ],
          ['Er', 6, '"Er" is a start. Again. Again. Okay. Again. There, you see?', { min: 25, sanity: 7 }],
        ],
      },
    ],
    crit: ['hint', 'Syafiq sits behind the jury with his cue cards.'],
  },
  {
    id: 'hakim',
    me: 'I go 120, then 180, then 240. People who skip 180 are not serious people.',
    name: 'Hakim, second year',
    job: 'Fab Lab level 1, sanding',
    like: 'grit',
    fact: 'Hakim sands with 120, then 180, then 240. Never skip 180.',
    hi: 'Mask on if you stand here. Or hold your breath for four hours.',
    say: [
      'Another half millimetre. Then I stop. Then another.',
      'Uncle Seng touched it and said nothing. NOTHING. That is a good sign.',
      'Smell this. That is meranti.',
    ],
    steps: [
      {
        text: 'Feel this edge. Is it round, or is it "soft"?',
        a: [
          ['Soft. Leave it', 10, 'Thank you. Everybody says round. Round is an accident, soft is a decision.'],
          ['Sharp', 5, 'Ouch. Okay. Back to 180.'],
          ['It is wood', 6, 'It IS wood. People forget.'],
        ],
      },
      {
        text: 'The library has material samples in a cabinet at the back. I need to see the oiled teak. They let you borrow one, I already have one out.',
        to: 'lib-models',
        what: 'Borrow the teak sample',
        by: 20,
        thanks: 'Look at that grain. Okay, I know what to do now. I also know I cannot afford it.',
      },
      {
        text: 'Finished it. It is a stool. Three legs, so it cannot wobble. You sit first.',
        a: [
          ['Sit down slowly', 10, 'Not a sound. Not one creak. I am going to be unbearable for a week.', { energy: 8, sanity: 6 }],
          ['You first. Always the maker', 10, '...I was scared to. Okay. Okay! It holds!', { sanity: 9 }],
        ],
      },
    ],
    crit: ['model', 'Hakim sanded the edges of your base. You could stroke it all day.'],
  },
  {
    id: 'cheryl',
    me: '80 power, 22 speed, for 3 millimetres. Two passes for the old sheets. That is my whole wisdom.',
    name: 'Cheryl, five more minutes',
    y: 5,
    job: 'Fab Lab level 2, laser queue',
    like: 'tart',
    fact: 'Cheryl cuts at 80 power, 22 speed for 3 mm plywood. Two passes for the old sheets.',
    hi: 'I am nearly done. That is not a lie, it is a wish.',
    say: [
      'Five more minutes. I say it so that I believe it.',
      '212 people, all cut. I know some of them by name.',
      'If it smokes, that is character.',
    ],
    steps: [
      {
        text: 'Everybody hates me because of the queue. Do you hate me because of the queue?',
        a: [
          ['A bit. Your trees are nice, though', 10, 'They ARE nice. Fine. Here, my power settings. I never give those to anybody.'],
          ['No', 6, 'You paused. But thank you.'],
          ['Yes', 4, 'Okay. Wow. Refreshing.'],
        ],
      },
      {
        text: 'I need masking tape so the burn marks stay off. The Late Mart downstairs in building 2 has it. If I go I lose the bed.',
        to: 'mart',
        what: 'Buy masking tape for Cheryl',
        by: 23,
        cash: 2,
        thanks: 'Tape! No more brown edges. And here is your two dollars, I am late, not a thief.',
        back: 2,
      },
      {
        text: 'It is finished. All 212. I gave one of them your hair. Third from the left, at the bus stop.',
        a: [
          [
            'He looks tired',
            10,
            'He IS tired. He is an archi student. I will put him in front of your model on Friday, for scale.',
            { sanity: 9 },
          ],
          ['Why is he alone?', 9, '...I will cut him a friend. Five more minutes.', { sanity: 8 }],
        ],
      },
    ],
    crit: ['model', 'Cheryl put 40 tiny people around your model. It has scale now.'],
  },
  {
    id: 'tim',
    me: 'The printer is called Bernard. He hates humidity. So do I, now.',
    name: 'Tim, slicing',
    y: 5,
    job: 'Fab Lab level 2, 3D printers',
    like: 'noodle',
    fact: "Tim's printer is called Bernard. Bernard hates humidity.",
    hi: 'Shh. Layer 212 of 600. He is concentrating.',
    say: [
      'Bernard is in a mood.',
      'Rotate it 45 degrees. Everything gets better at 45 degrees.',
      'It is raining? No wonder he is stringing.',
    ],
    steps: [
      {
        text: 'Hypothetically. If a roof is 0.2 millimetres thick, is it still a roof?',
        a: [
          ['It is a drawing of a roof', 10, 'Oh. OH. That is why it keeps failing. It was never a roof.'],
          ['Double it', 7, 'Four more hours. But then it is a roof.'],
          ['Ask Bernard', 8, 'I did. He made spaghetti.'],
        ],
      },
      {
        text: 'Bernard needs his dry box, the blue silica bags. The lab people in building 1 have some on the shelf in the Pi Lab. Can you ask?',
        to: 'pi-bag',
        what: 'Take the silica bags',
        by: 21,
        thanks: 'He is so happy. Listen. No clicking. You cannot hear it? Exactly.',
      },
      {
        text: 'He printed it. In one go. Nine hours. I sat here the whole time and now I have nobody to tell.',
        a: [
          ['Tell me from layer one', 10, 'Really? Okay. So, layer one is the most important...', { min: 20, sanity: 9 }],
          ['Bernard knows', 9, 'He does. He knows. Hey, he wants to print your entrance. On the house.', { sanity: 7 }],
        ],
      },
    ],
    crit: ['model', 'Tim and Bernard printed you a proper entrance.'],
  },
  {
    id: 'suann',
    me: 'I only draw with a 0.3 pen. Anything thicker is shouting.',
    name: 'Su Ann, year 3',
    job: 'The library, not tracing',
    like: 'pen',
    fact: 'Su Ann draws with a 0.3 pen. Page 41 has the scarf joint.',
    hi: 'If the librarian asks, I have been here for five minutes.',
    say: ['I am drawing very close to it.', 'Did you know this joint is older than paper?', 'Shh. Hear that? Mdm Rohani, thirty metres.'],
    steps: [
      {
        text: 'What is the best drawing you ever made? Not the one with the best mark.',
        a: [
          ['One nobody saw', 10, 'Same. Mine is a door handle. It is behind my bed.'],
          ['I have not made it yet', 9, 'Ooh. Dangerous answer. I like it.'],
          ['The one with the best mark', 4, 'Hm. Okay. Honest, at least.'],
        ],
      },
      {
        text: 'There is a real scarf joint in the timber house on the pond side. I need a rubbing of it, pencil on paper, before the light goes. My foot is asleep. Please?',
        to: 'joinery',
        what: 'Make a pencil rubbing of the joint',
        by: 19,
        thanks: 'You can see the tool marks. Somebody made those with a hand. I am going to frame this.',
      },
      {
        text: 'I am going to tell Mdm Rohani about the folio. Today. Come with me, or I will run.',
        a: [
          [
            'Walk next to her',
            10,
            'She was not even angry. She said, "Finally." She gave me gloves! Actual gloves!',
            { sanity: 10, min: 10 },
          ],
          ['Go alone, you can', 8, 'I went. She has a shelf of these. She said nobody asks. NOBODY ASKS.', { sanity: 7 }],
        ],
      },
    ],
    crit: ['hint', 'Su Ann found the one precedent that answers everything.'],
  },
  {
    id: 'meixuan',
    me: 'I wear black so that glue does not matter. It matters.',
    name: 'Mei Xuan, year 2',
    y: 5,
    job: 'The canteen, a site meeting with noodles',
    like: 'kopi',
    fact: 'Mei Xuan only wears black so that glue does not matter. It matters.',
    hi: 'Sit. Not there, that is the site. There.',
    say: [
      'Everything is context if you put it next to noodles.',
      'We ordered one plate and four opinions.',
      'He still says "interesting".',
    ],
    steps: [
      {
        text: 'My tutor says my building is "shy". Is that good? A shy building?',
        a: [
          ['Shy buildings age well', 10, 'I will say that on Friday, exactly like that, and I will not explain.'],
          ['Give it a bigger door', 7, 'A shy person with a loud door. Hm. Hm!'],
          ['Ask what he means', 6, 'Ask him?! With my mouth?'],
        ],
      },
      {
        text: 'Hafiz has my roll of tracing paper and he is "coming in five minutes" since lunch. He left it at the review space, I bet. Can you look?',
        to: 'studio-jury',
        what: 'Find the roll of trace',
        by: 21,
        thanks: 'My trace! There is a noodle in it. That is how I know it is mine.',
      },
      {
        text: 'We are going to eat after Friday. All of us. Prata, the place that never closes. You are coming, this is not a question.',
        a: [
          [
            'I bring the hunger',
            10,
            'Good. Whatever they say to you in that room, remember there is egg prata at the end of it.',
            { sanity: 10 },
          ],
          ['If I survive', 8, 'You will. And if not, more prata for me. Kidding. Come.', { sanity: 8 }],
        ],
      },
    ],
    crit: ['mood', 'Mei Xuan brought seven people in black. It looks like an opening.'],
  },
  {
    id: 'jiaen',
    me: 'I draw the shadows first. The building is what is left.',
    name: 'Jia En, sketching',
    job: 'By the timber house, drawing',
    like: 'pen',
    fact: 'Jia En draws shadows first. The building is what is left.',
    hi: 'You are standing in my shadow. No, stay. It is better now.',
    say: [
      'Wait for the cloud. ...There.',
      'Everybody draws the roof. Look at the gap under it.',
      'Ten minutes with a pen is longer than an hour with a phone.',
    ],
    steps: [
      {
        text: 'Sit. Draw one line. The most important one.',
        a: [
          ['The edge of the shadow', 10, 'Oh. You see it. Most people go for the roof.', { sanity: 5, min: 10 }],
          ['The roof', 6, 'Everyone starts there. Now draw what it sits on.', { sanity: 4, min: 10 }],
          ['I have no time', 3, 'It is one line. But okay.'],
        ],
      },
      {
        text: 'I want to draw the campus from above, but heights make my hand shake. If you go to the roof of the Campus Centre and take one photo for me, I can do it from here.',
        to: 'cc-lawn',
        what: 'Take the photo for Jia En',
        by: 19,
        thanks: 'So that is what we look like from there. All those shortcuts across the grass. Look, that one is yours.',
      },
      {
        text: 'I made this one for you. It is your studio window. At two in the morning. The only one with light.',
        a: [
          ['Hang it above the desk', 10, 'Good. When it gets bad, look at it. From outside it is quite beautiful.', { sanity: 12 }],
          ['You were awake too', 10, '...Yes. That is why I could see it.', { sanity: 12 }],
        ],
      },
    ],
    crit: ['notes', 'Jia En lent you nine shadow studies of your own site.'],
  },
  {
    id: 'wenjie',
    me: 'I water at seven, before the sun. With aircon water. They love it.',
    name: 'Wen Jie, rooftop growers',
    job: 'Campus Centre, club table',
    like: 'seeds',
    fact: 'Wen Jie waters at seven, before the sun, with aircon water.',
    hi: 'Do you want a seedling? You look like you need to keep something alive.',
    say: ['The chilli has a name. It is Prof.', 'We harvested eleven okra. Eleven!', 'Your thumb is not black. It is just busy.'],
    steps: [
      {
        text: 'Look at this leaf. Too much water, or too little?',
        a: [
          ['Too much. We all love too hard', 10, 'Poetic AND correct. You are hired. There is no pay.'],
          ['Too little', 6, 'That is what I thought. So I watered. So now it is too much.'],
          ['It is a leaf', 4, 'It is a leaf with feelings.'],
        ],
      },
      {
        text: 'The tray on the Campus Centre roof needs water before the evening, and the counter wants my form now. Two minutes, the can is next to it?',
        to: 'cc-water',
        what: 'Water the seedlings',
        by: 19.5,
        thanks: 'You talked to them? No? Next time talk to them. But thank you, they look proud.',
      },
      {
        text: 'First chilli of the season. There is exactly one. Half?',
        a: [
          ['Half. Now. Together', 10, 'HOT. So hot. Why did we. Oh, this is good. Oh no.', { energy: 8, sanity: 8 }],
          [
            'Keep the seeds',
            10,
            'You think like a farmer. I will plant you one, and I will bring it on Friday for your desk.',
            { sanity: 9 },
          ],
        ],
      },
    ],
    crit: ['mood', 'Wen Jie put a real, living tree on your site model.'],
  },
  {
    id: 'darren',
    me: 'I talk in my sleep. Mostly about thermodynamics. You can just say "correct" and I stop.',
    name: 'Darren',
    y: 18.6,
    job: 'Your roommate, block 59',
    like: 'noodle',
    fact: 'Darren talks in his sleep. Mostly about thermodynamics.',
    hi: 'You live here? I thought the other bed was storage.',
    say: ['Your bed misses you.', 'I made the room 24 degrees. Do not touch it.', 'Close the door, the cat will come in again.'],
    steps: [
      {
        text: 'Serious question. When you come back at three, do you walk like that on purpose?',
        a: [
          ['I will take off my shoes', 10, 'That is all I ever wanted. I have a quiz at nine and a heart.'],
          ['Like what?', 5, 'Like a wardrobe that learned to dance.'],
          ['I bring you breakfast', 9, 'Egg prata. Then you may stomp.'],
        ],
      },
      {
        text: 'My laundry is in the dryer at block 57, and somebody will take it out and put it on the floor. I am in a call for the next two hours. Bro.',
        to: 'laundry',
        what: "Rescue Darren's laundry",
        by: 23,
        thanks: 'You folded it? You FOLDED it? Okay. I take back the wardrobe thing.',
      },
      {
        text: 'I told my group about your model. They want to see it. I said you are the reason our room has no floor any more.',
        a: [
          ['Come on Friday', 10, 'All of us will come. We understand nothing, but we clap very loud.', { sanity: 9 }],
          ['I will clean up. After Friday', 9, 'You said that in week two. I do not mind. It is quite a nice landscape.', { sanity: 8 }],
        ],
      },
    ],
    crit: ['mood', 'Darren came with four engineers. They clap at the wrong places. It helps.'],
  },
];
