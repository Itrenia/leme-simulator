// Menu, saves, help and settings.
import { POTATO } from '../engine/kit.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { touch, OPT, gfx, fresh, save, WEEK } from './week.js';
import { canvas, ctx, sun, pic } from './stage.js';
import { wardrobe, P, showModel, home } from './leme.js';
import { keys, letGo } from './input.js';
import { toast, list } from './hud.js';
import { drill } from './emotes.js';
import { decorate } from './room.js';
import { api } from './talk.js';
import { board, pickOne } from './tasks.js';

async function menu() {
  if (M.busy || M.mode !== 'walk') return;
  keys.clear();
  M.keep();
  const r = await pickOne(
    'Paused',
    [
      ['Campus map', 'map', { lead: 'map' }],
      ['I am stuck', 'free', { lead: 'here', sub: 'Takes you to the nearest lift' }],
      ...(M.feat?.together ? [['Play together', 'mates', { lead: 'people', sub: M.feat.together.sub() }]] : []),
      ['Change your Leme', 'wear', { lead: 'shirt', sub: 'Outfit, face, hair, your own clothes' }],
      ['Change your room', 'room', { lead: 'bed', sub: 'Furniture, colours, lights' }],
      ...(ctx.visit
        ? [
            [
              P.x > 900 ? 'Back to SUTD' : 'Visit Dunman High School',
              'visit',
              { lead: 'map', sub: P.x > 900 ? '35 minutes by train, $1.90' : 'Old school. 35 minutes by train, $1.90' },
            ],
          ]
        : []),
      ['Settings', 'set', { lead: 'settings', sub: 'Sound, text size, stick, graphics' }],
      ...(M.feat?.weather ? [['Weather', 'sky', { lead: M.feat.weatherNow().i, sub: M.feat.weatherNow().n }]] : []),
      ...(M.feat ? [['Difficulty', 'level', { lead: 'board', sub: M.feat.level.name }]] : []),
      ['How to play', 'how', { lead: 'hand' }],
      ['Move your week', 'code', { lead: 'note', sub: 'As a code, to another device or address' }],
      ['New game', 'new', { lead: 'restart', sub: 'Back to Monday, week 1' }],
    ],
    { sub: `${WEEK[M.S.day][0]}, week ${M.S.week}`, foot: [ui.button('Back to campus', { kind: 'main', value: 'ok' })] },
  );
  if (r === 'map') return hub.bigMap();
  if (r === 'visit') {
    M.busy = true;
    if (drill.on) drill.leave();
    api.S = M.S;
    try {
      await ctx.visit(api);
    } catch (e) {
      console.error(e);
    }
    M.busy = false;
    return;
  }
  if (r === 'mates') return M.feat.together.sheet();
  if (r === 'free') return hub.getOut();
  if (r === 'wear') return wardrobe();
  if (r === 'room') return decorate();
  if (r === 'sky') return M.feat.weatherSheet();
  if (r === 'level') {
    await M.feat.choose();
    return menu();
  }
  if (r === 'set') {
    await options();
    return menu();
  }
  if (r === 'how') {
    await howTo();
    return menu();
  }
  if (r === 'code') {
    await moveWeek();
    return;
  }
  if (r === 'new' && (await sure())) {
    M.S = { ...fresh(), outfit: M.S.outfit, look: M.S.look, room: M.S.room, level: M.S.level, f: { box: M.S.f?.box, mates: M.S.f?.mates } };
    await M.feat?.choose();
    M.track = M.pin = null;
    home();
    showModel();
    list();
    save();
  }
}
const moveWeek = async () => {
  const m = await import('../features/feat_save.js');
  await m.sheet({
    ui,
    board,
    toast,
    S: M.S,
    take: async (o) => {
      M.S = { ...fresh(), ...o };
      save();
      toast('Loaded. The campus comes back in a moment.', 6);
      setTimeout(() => location.reload(), 900);
      M.keep = () => 0;
    },
  });
};
const sure = async () =>
  (await board({
    title: 'Start again?',
    body: ui.el('p', {}, 'This clears your week, your grades and your cats.'),
    foot: [ui.button('Start again', { value: 'yes' }), ui.button('Keep going', { kind: 'main', value: 'no' })],
  })) === 'yes';
const howTo = () =>
  board({
    title: 'How to play',
    body: ui.list(
      (touch
        ? [
            [
              'stick',
              `${OPT.hand === 'left' ? 'Right' : 'Left'} thumb walks`,
              'Push past the ring to run, all the way out to sprint, out and out again for ultra speed',
            ],
            ['look', 'Other thumb looks around', 'Put it on a thing and move to take hold of it'],
            ['jump', 'Jump', 'Onto benches, tables, planters'],
            ['crouch', 'Crouch', 'Press again to lie down and crawl'],
            ['push', 'Push, punch', 'The buttons come up when somebody is in front of you'],
            ['wave', 'Wave', 'People wave back'],
            ['here', 'Orange', 'The big button does what is near. The sign shows the way'],
          ]
        : [
            ['W A S D', 'Walk', 'Shift to run, tap it twice to sprint, three times for ultra speed'],
            ['Drag', 'Look around', 'Drag on a thing to take hold of it'],
            ['E', 'Do what is near'],
            ['Space', 'Jump'],
            ['C', 'Crouch', 'Again to crawl. Z goes straight down'],
            ['V', 'Push', 'G punches'],
            ['X', 'Go limp', 'Also in the air'],
            ['Q', 'Throw what you hold', 'Hold it for more'],
            ['F', 'Wave', 'People wave back'],
            ['M', 'Campus map'],
            ['R', 'Your phone'],
          ]
      ).map(([k, t, sub]) => ui.row(t, { still: true, sub, lead: touch ? k : ui.key(k) })),
    ),
    foot: [ui.button('Got it', { kind: 'main', value: 'ok' })],
  });
/** What the settings mean for the picture. */
function picture(first) {
  pic.prefs({ res: OPT.res, view: OPT.view, cap: hub.capOf(), ...(first ? { step: OPT.step ?? 0 } : {}) });
  sun.castShadow = !!OPT.shadow && !POTATO;
  M.dirty = true;
}
pic.onStep = (n) => {
  OPT.step = n;
  ui.applySettings();
};
pic.onSlow = () => {
  if (OPT.slowTold) return;
  OPT.slowTold = 1;
  ui.applySettings();
  toast('Still slow? Menu, Settings, Graphics: Lowest. Plain light, but it runs.', 8);
};
/** Settings are kept apart from the week. Graphics need a fresh start of the page; the place where one stands is kept. */
async function options() {
  const was = OPT.gfx,
    ap = () => ui.applySettings();
  await board({
    title: 'Settings',
    cls: 'u-settings',
    body: [
      ui.slider('Sound', {
        icon: 'sound',
        value: OPT.sound,
        format: (v) => (v ? `${v}%` : 'Off'),
        on: (v) => {
          OPT.sound = v;
          if (M.out) M.out.gain.value = v / 120;
          ap();
        },
      }),
      ui.slider('Look speed', {
        icon: 'look',
        min: 40,
        max: 200,
        step: 10,
        value: OPT.look * 100,
        format: (v) => `${v}%`,
        on: (v) => {
          OPT.look = v / 100;
          ap();
        },
      }),
      touch
        ? ui.segments(
            'Walk with',
            [
              ['Left thumb', 'right'],
              ['Right thumb', 'left'],
            ],
            OPT.hand,
            (v) => {
              OPT.hand = v;
              ap();
            },
            { icon: 'stick' },
          )
        : null,
      ui.segments(
        'Text',
        [
          ['Normal', 1],
          ['Large', 1.3],
        ],
        OPT.text,
        (v) => {
          OPT.text = v;
          ap();
        },
        { icon: 'text' },
      ),
      ui.segments(
        'Frame rate',
        [['30', 30], ['60', 60], ...(touch ? [] : [['Max', 0]])],
        hub.capOf(),
        (v) => {
          OPT.fps = v;
          ap();
          picture();
        },
        { note: '30 keeps the phone cooler and the battery fuller.' },
      ),
      ui.segments(
        'Sharpness',
        [
          ['Auto', 'auto'],
          ['Soft', 0.6],
          ['Sharp', 1],
        ],
        OPT.res,
        (v) => {
          OPT.res = v;
          ap();
          picture();
        },
        { note: 'Auto follows what this device can do. Soft is the fastest.' },
      ),
      ui.segments(
        'View distance',
        [
          ['Near', 0.6],
          ['Normal', 1],
          ['Far', 1.4],
        ],
        OPT.view,
        (v) => {
          OPT.view = v;
          ap();
          picture();
        },
      ),
      ui.segments(
        'Shadows',
        [
          ['On', 1],
          ['Off', 0],
        ],
        OPT.shadow,
        (v) => {
          OPT.shadow = v;
          ap();
          picture();
        },
      ),
      touch
        ? ui.segments(
            'Buttons',
            [
              ['Small', 0.85],
              ['Normal', 1],
              ['Large', 1.2],
            ],
            OPT.big,
            (v) => {
              OPT.big = v;
              ap();
            },
          )
        : null,
      touch && 'vibrate' in navigator
        ? ui.segments(
            'Vibration',
            [
              ['On', 1],
              ['Off', 0],
            ],
            OPT.buzz,
            (v) => {
              OPT.buzz = v;
              ap();
            },
          )
        : null,
      ui.segments(
        'Frame counter',
        [
          ['Off', 0],
          ['On', 1],
        ],
        OPT.meter,
        (v) => {
          OPT.meter = v;
          ap();
        },
      ),
      touch && document.fullscreenEnabled
        ? ui.button('Full screen on or off', {
            on: () =>
              (document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
              ).catch(() => 0),
          })
        : null,
      ui.segments(
        'Graphics',
        [
          ['Lowest', 'potato'],
          ['Low', 'low'],
          ['Medium', 'medium'],
          ['High', 'high'],
        ],
        POTATO ? 'potato' : gfx,
        (v) => {
          OPT.gfx = v;
          ap();
        },
        {
          icon: 'camera',
          note: 'Low runs smoother and saves battery. Lowest is for computers that struggle: plain light, no shadows. A change loads the campus again, nothing is lost.',
        },
      ),
    ].filter(Boolean),
    foot: [ui.button('Done', { kind: 'main', value: 'ok' })],
  });
  if (OPT.gfx !== was && OPT.gfx !== (POTATO ? 'potato' : gfx) && !hub.Q.has('need')) {
    M.keep();
    location.reload();
  }
}
/** Where one stands is kept too, so that a closed tab costs nothing. */
M.keep = () => {
  if (!M.titleOn && (M.mode === 'walk' || M.mode === 'talk' || M.mode === 'menu')) M.S.at = [P.x, P.y, P.z, P.h].map((v) => +v.toFixed(2));
  save();
};
setInterval(() => {
  if (M.mode === 'walk') M.keep();
}, 8000);
let lostT = 0;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  M.keep();
  letGo();
  lostT = setTimeout(
    () =>
      ui.sheet({
        title: 'The picture is gone',
        close: false,
        text: 'The phone needed the memory. Your week is saved.',
        foot: [ui.button('Load the campus again', { kind: 'main', on: () => location.reload() })],
      }),
    2500,
  );
});
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(lostT);
  M.dirty = true;
  M.lightT = 0;
  M.envAt = -9;
});

export { menu, sure, howTo, picture, options };
Object.assign(hub, { menu }); // for files that come earlier
