// People and things to do at Dunman High. It is the school holidays: old boys and girls, coaches and staff. Everybody here is invented and grown up.
import { Build, canvas } from '../../engine/kit.js';
import { TRACK, W, ring, FH, A, X0 } from './dhs_plan.js';
import { WHO } from '../../features/feat_who.js';
export default function play(ctx, T, K) {
  const { PI, low, put, person, spot } = K,
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    snd = (n, at, l = 1, p = 1) => ctx.hands?.sound?.(n, at, l, p),
    G = () => globalThis.__leme,
    me = () => G()?.P ?? { x: 0, y: 0, z: 0 },
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const who = (seed, o) => ({ like: seed, ...o }),
    last = () => ctx.people.at(-1);
  // Leme's body for a moment: duck 0..1 bends the knees, bow bends the back. still(f) keeps his feet where they are while f runs
  const POSE = { duck: 0, bow: 0, d: 0, b: 0, mine: false, hold: null };
  ctx.update((dt) => {
    const g = G(),
      k = Math.min(1, dt * 9);
    POSE.d += (POSE.duck - POSE.d) * k;
    POSE.b += (POSE.bow - POSE.b) * k;
    const n = g?.next,
      low2 = POSE.duck > 0.4;
    if (n && low2 !== POSE.mine) {
      POSE.mine = low2;
      n.on = low2;
      if (!low2) n.flat = false;
    }
    if (POSE.hold) {
      const p = me();
      p.x = POSE.hold[0];
      p.z = POSE.hold[1];
      p.v = 0;
    }
    const B = g?.leme?.bones;
    if (POSE.b > 0.01 && B?.spine && !g.leme.limp) {
      B.spine.rotation.x += POSE.b * 0.62;
      B.chest.rotation.x += POSE.b * 0.3;
      if (B.head) B.head.rotation.x += POSE.b * 0.22;
    }
  });
  const still = async (f, to) => {
    const p = me();
    if (ctx.game) return;
    if (G()?.leme?.limp) ctx.warp({ x: p.x, y: p.y, z: p.z });
    const g = (ctx.game = { still: true });
    p.v = 0;
    if (to) p.h = Math.atan2(to[0] - p.x, to[2] - p.z);
    try {
      await f();
    } finally {
      POSE.duck = POSE.bow = 0;
      if (ctx.game === g) ctx.game = null;
    }
  };

  // ---- 1. raise the flag: pull the rope, hand over hand
  {
    const { u, v, top } = K.poles,
      base = 1.1,
      p0 = K.at(u, 0, v),
      tex = canvas(768, 512, (c, w, h) => {
        c.fillStyle = '#fff';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#ed2939';
        c.fillRect(0, 0, w, h / 2);
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(150, h * 0.25, 92, 0, 7);
        c.fill();
        c.fillStyle = '#ed2939';
        c.beginPath();
        c.arc(186, h * 0.25, 92, 0, 7);
        c.fill();
        c.fillStyle = '#fff';
        for (let i = 0; i < 5; i++) {
          const a = -PI / 2 + i * 1.2566,
            x = 226 + Math.cos(a) * 50,
            y = h * 0.25 + Math.sin(a) * 50;
          c.beginPath();
          for (let k = 0; k < 10; k++) {
            const b = -PI / 2 + (k * PI) / 5,
              r = k % 2 ? 7.5 : 19;
            c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r);
          }
          c.fill();
        }
      }),
      geo = new T.PlaneGeometry(1.8, 1.2, low ? 10 : 28, low ? 6 : 16).translate(0.92, 0, 0),
      flag = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: 0.8 })),
      Q = geo.attributes.position,
      z0 = Float32Array.from(Q.array);
    flag.castShadow = true;
    flag.userData.live = true;
    flag.position.set(p0[0], base, p0[2]);
    flag.rotation.y = K.H(0.5);
    ctx.scene.add(flag);
    const rope = new Build()
      .surface('fabric')
      .bar('#e9e2cd', [0.075, 0.25, 0], [0.075, top, 0], 0.007, 6)
      .bar('#e9e2cd', [0.075, 0.25, 0.05], [0.075, top, 0.05], 0.007, 6)
      .mesh(K.mats.wall, false);
    K.set(rope, u, 0, v, 0.5 + PI / 2);
    const grip = new Build()
        .surface('fabric')
        .tube(
          '#d8cba6',
          [
            [0, -0.09, 0],
            [0, 0.09, 0],
          ],
          0.022,
          { seg: 14 },
        )
        .ball('#c9372f', 0, 0.09, 0, 0.026, 14)
        .ball('#c9372f', 0, -0.09, 0, 0.026, 14)
        .mesh(K.mats.wall),
      hold = new T.Group();
    K.set(hold, u, 1.85, v, 0.5 + PI / 2);
    grip.position.set(0.09, 0, 0.05);
    hold.add(grip);
    hold.userData.live = true;
    let h = base,
      was = 0,
      full = 0,
      down = false,
      api0 = null;
    const sl = ctx.slider({
      mesh: grip,
      axis: '-y',
      min: 0,
      max: 0.85,
      value: 0,
      mass: 1,
      name: 'Flag rope',
      on: {
        change: (q, hh, api) => {
          api0 = api ?? api0;
          const n = typeof q === 'number' ? q : sl.value;
          if (n > was) {
            h = Math.min(top, h + (n - was) * 1.35);
            if (Math.floor(h * 2) !== Math.floor((h - (n - was)) * 2)) snd('cloth', p0, 0.5, 1.2);
          }
          was = n;
        },
      },
    });
    let near = 0;
    ctx.update((dt, t, p) => {
      if (Math.hypot(p.x - p0[0], p.z - p0[2]) > 120) return;
      if (!sl.held && !sl.grip && was > 0) {
        was = Math.max(0, was - dt * 3);
        sl.set?.(was);
      }
      if (down) {
        h = Math.max(base, h - dt * 0.9);
        if (h <= base || sl.grip) {
          down = false;
          full = 0;
        }
      } else if (h < top - 0.03 && h > base + 0.05 && !sl.grip) h = Math.max(base, h - dt * 0.12);
      flag.position.y += (h - flag.position.y) * Math.min(1, dt * 7);
      const wind = 0.35 + 0.65 * (flag.position.y / top);
      for (let i = 0; i < Q.count; i++) {
        const x = z0[i * 3],
          y = z0[i * 3 + 1];
        Q.setZ(i, Math.sin(x * 3.4 - t * 5.2 + y * 1.1) * 0.13 * wind * Math.min(1, x));
        Q.setY(i, y - (1 - wind) * x * 0.42 - Math.sin(x * 2 - t * 3) * 0.02 * x);
      }
      Q.needsUpdate = true;
      geo.computeVertexNormals();
      if (h >= top - 0.03 && !full) {
        full = 1;
        near = 0;
        const g = G();
        g?.api.say?.('Scouter Wei', 'Tie it off. Good.', 'talk', 2.4);
        snd('metal', p0, 0.7, 1.3);
        g?.api.toast('Flag at the top. The whole square stands straight, even the pigeons.', 3.2);
        const d = (g?.S.week ?? 0) * 10 + (g?.S.day ?? 0);
        if (g && g.api.flag('dhsFlag') !== d) {
          g.api.flag('dhsFlag', d);
          g.api.fx({ sanity: 7 });
        }
      }
      if (full && !down && (near += dt) > 90) down = true;
    });
    person({
      at: [u - 1.9, 0.02, v + 2.2],
      h: 0.9,
      hours: [6.5, 19.5],
      bump: 'Sir! I was standing straight!',
      look: who('uncle2', {
        hair: 'crop',
        top: 'scout',
        topC: '#cfe0db',
        bottom: 'slacks',
        bottomC: '#123b33',
        belt: '#131416',
        shoe: 'laced',
        shoeC: '#121214',
      }),
      pose: 'stand',
      name: 'Scouter Wei',
      wave: 'Sir! Good morning, sir!',
      lines: [
        'Rope is there, sir. Pull down, flag goes up. Life is not always this clear.',
        'I told the boys you might come. Suddenly all the scarves are straight.',
        'Knots first, badges later. You said that. I just repeat it louder.',
      ],
      talk: async (api) => {
        const sc = api.S.outfit === 'scout',
          r = await api.ask(
            'Scouter Wei',
            sc
              ? 'Full uniform, sir. Now I must check my own scarf.'
              : 'Sir. Troop is here since seven. You said eight, so they came at seven.',
            [
              ['How is the flag rope?', 'how'],
              ['Ask me a knot', 'knot'],
              ['Carry on', null],
            ],
          );
        if (r === 'how')
          await api.talk(
            'Scouter Wei',
            'New rope, sir, red ends. Pull down, let go, pull again. Seven or eight times.',
            'Slowly at the top. The whole field is watching you, not the flag.',
          );
        if (r === 'knot') {
          const k = await api.ask('Scouter Wei', 'The new ones keep asking, sir. Two ropes, same thickness. Which knot?', [
            ['Reef knot', 1],
            ['Clove hitch', 0],
            ['A lot of tape', 2],
          ]);
          if (k === 1) {
            api.sfx('good');
            api.fx({ sanity: sc ? 5 : 3 });
            await api.talk('Scouter Wei', 'Right over left, left over right. I told them the same. They want to hear it from you.');
          } else
            await api.talk(
              'Scouter Wei',
              k === 2
                ? 'Tape. I will tell them you were testing me, sir.'
                : 'That one goes round a pole, sir. Reef knot. I did not hear anything.',
            );
        }
      },
    });
  }

  // ---- 2. a hundred metres against Haikal
  {
    const tw = K.tw,
      r = (i) => TRACK.r + (i + 0.5) * TRACK.lw,
      Z0 = 58,
      Z1 = -42,
      chute = new Build().surface('carpet');
    {
      const R1 = TRACK.r + TRACK.lanes * TRACK.lw;
      K.flat(chute, '#a5492f', [tw(TRACK.r - 0.4, 40), tw(R1 + 0.5, 40), tw(R1 + 0.5, 63), tw(TRACK.r - 0.4, 63)], 0.034);
      chute.surface();
      for (let i = 0; i <= 6; i++) K.band(chute, '#f3f1ea', [tw(TRACK.r + i * TRACK.lw, 42), tw(TRACK.r + i * TRACK.lw, 62)], 0.055, 0.053);
      K.band(chute, '#f3f1ea', [tw(TRACK.r, Z0), tw(R1, Z0)], 0.09, 0.06);
      K.band(chute, '#f3f1ea', [tw(TRACK.r, Z1), tw(R1, Z1)], 0.09, 0.061);
      for (const i of [2, 3])
        for (const e of [-0.14, 0.14]) {
          const q = tw(r(i) + e, Z0 + 0.45 + (e > 0 ? 0.25 : 0));
          chute.box('#c8ccd0', q[0], 0.05, q[1], 0.12, 0.14, 0.26, -A, -0.5);
        }
    }
    put(chute);
    const at = tw(r(3), Z0 + 0.9),
      HD = H0(tw(r(3), Z0), tw(r(3), Z1));
    function H0(a, b) {
      return Math.atan2(b[0] - a[0], b[1] - a[1]);
    }
    const R = { on: false, t: 0, mine: 0, his: 0 };
    const home = tw(r(3) - 0, Z0 + 1.5);
    person({
      at: [home[0], 0.005, home[1]],
      h: HD,
      hours: [6.5, 21],
      bump: 'Oi! False start!',
      look: who('student4', {
        sex: 'm',
        skin: '#9c6642',
        tone: 5,
        hair: 'short',
        hairC: '#17151a',
        top: 'tee',
        topC: '#c8322e',
        print: null,
        bottom: 'shorts',
        bottomC: '#1f2a44',
        shoe: 'sneaker',
        bag: null,
        glasses: null,
        cap: null,
        stub: true,
        age: 0.3,
        hands: 'hang',
      }),
      pose: 'stand',
      name: 'Haikal, track coach',
      wave: 'Warm up first!',
      lines: [
        "Your scouts reach at six. My runners reach at seven. Please don't tell them.",
        '11.9 on this track, long ago. The track was newer. So was I.',
        'Hold Shift, then double it. On a phone push the stick all the way.',
        'Run through the line, not to it.',
      ],
      talk: async (api) => {
        const b = api.flag('dhs100'),
          k = await api.ask('Haikal', b ? `Your best is ${b.toFixed(2)}. Again?` : 'They say you never lose. 100 metres, you and me.', [
            ['You and me', 'go'],
            ['With all your friends', 'all'],
            ['Show me the table', 'tab'],
            ['Another day', null],
          ]);
        if (k === 'go') return race(api);
        if (k === 'all') return race(api, true);
        if (k === 'tab') return table(api);
      },
    });
    const him = last(),
      LINES = him.lines,
      TALK = him.talk;
    spot({
      id: 'dhs-race',
      at: [...((q) => [q[0], 0.05, q[1]])(tw(r(2), Z0 + 0.9))],
      r: 1.5,
      text: 'Race 100 metres',
      when: (h) => !R.on && ((h >= 6.5 && h < 21) || 'Too dark to race'),
      act: async (api) => {
        const k = await api.ask('Haikal', 'Lane two is yours. Who runs?', [
          ['You and me', 'go'],
          ['With all your friends', 'all'],
          ['Nobody', null],
        ]);
        if (k) return race(api, k === 'all');
      },
    });
    // the friends run too: everybody has a lane, a day and a best time on the board
    const FT = { leme: [12.7, 0.5], dash: [11.7, 0.45], nade: [13.1, 0.7], bounce: [12.6, 0.5], kettle: [12.5, 0.6], boy: [14.1, 0.6] },
      LANES = [1, 4, 5, 0],
      crew = WHO.filter((w) => w.id !== 'leme').map((w, i) => {
        i++;
        const q = tw(TRACK.r + (i < 3 ? -2.1 : TRACK.lanes * TRACK.lw + 1.7), Z0 + 1.2 + (i % 3) * 1.5);
        person({
          at: [q[0], 0.005, q[1]],
          h: HD + (i < 3 ? -1.1 : 1.1),
          hours: [6.5, 20],
          pose: 'stand',
          name: `${w.name}, at the track`,
          bump: 'Eh! My warm up!',
          look: {
            like: 'friend',
            ...w.face,
            top: 'tee',
            topC: ['#e9e5db', '#c8322e', '#2b2e35', '#3d6b62', '#e07a2e', '#33506e'][i],
            print: null,
            bottom: 'shorts',
            bottomC: '#1f2a44',
            shoe: 'sneaker',
            bag: null,
            tube: false,
            hands: 'hang',
          },
          lines: [
            ['I only came to watch. I am stretching to watch.', 'Lane four is slightly downhill. I measured.'],
            ['11.7 on a good day. Today is a good day.', 'I will wait for you at the line.'],
            ['Track is lagging.', 'If I fall it does not count.'],
            ['I hop the last ten metres. Tactics.', 'My knees are springs. Expensive ones.'],
            ['I am calm. I am CALM.', 'If he false starts again I will say something.'],
            ['I ate already. That was a mistake.', 'My mother is asking who is winning.'],
          ][i],
        });
        const o = last(),
          Q = { w, o, home: [...W(...q)], h0: 0, on: false, done: 0 };
        Q.h0 = o.h;
        Q.lines = o.lines;
        o.steer = (f, dt) => {
          if (Q.on) return Q.v ?? 0;
          if (f.p) f.p.dash = f.p.duck = 0;
          if (f.rt > 0) return 0;
          const dx = Q.home[0] - f.x,
            dz = Q.home[1] - f.z,
            d = Math.hypot(dx, dz);
          if (d < 0.35) {
            o.pose = 'stand';
            f.h += wrap(Q.h0 - f.h) * Math.min(1, dt * 4);
            return 0;
          }
          o.pose = 'walk';
          const v = Math.min(3, d * 2);
          f.x += (dx / d) * v * dt;
          f.z += (dz / d) * v * dt;
          f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 7);
          return v;
        };
        return Q;
      });
    const line = (h) => {
        const mine = me2(),
          L0 = crew
            .filter((q) => q.w.id !== mine)
            .sort(() => Math.random() - 0.5)
            .slice(0, 4);
        R.field = L0;
        L0.forEach((q, i) => {
          const f = q.o.body;
          if (!f) return;
          if (f.p?.limp) f.p.limp = null;
          f.rt = 0;
          f.home = null;
          q.lane = LANES[i];
          q.on = true;
          q.v = q.done = q.fell = 0;
          q.o.pose = 'stand';
          const p = W(...tw(r(q.lane), Z0 + 0.5));
          f.x = p[0];
          f.y = 0.005;
          f.z = p[1];
          f.h = h;
          f.stop = 0;
        });
      },
      me2 = () => G()?.S.who ?? 'leme';
    const shoot = () => {
      for (const q of R.field) {
        const [a, b] = FT[q.w.id];
        q.T = a + (Math.random() * 2 - 1) * b;
        q.trip = q.w.trip && Math.random() < 0.3 ? 25 + Math.random() * 50 : 0;
        if (q.w.temper && Math.random() < 0.3) {
          q.T -= 0.9;
          q.mad = 1;
        } else q.mad = 0;
        q.top = 9;
        for (let i = 0; i < 6; i++) q.top = 100.5 / (q.T - 0.15 - q.top / 14);
        q.go = W(...tw(r(q.lane), Z1 - 9));
      }
    };
    const field = (dt) => {
      for (const q of R.field) {
        const f = q.o.body;
        if (!f) continue;
        if (f.p) {
          f.p.duck = R.api ? 0 : POSE.d;
          f.p.dash = q.v > 6 ? 1 : 0;
        }
        if (!R.api) continue;
        if (q.down > 0) {
          q.down -= dt;
          q.v = 0;
          continue;
        }
        const dx = q.go[0] - f.x,
          dz = q.go[1] - f.z,
          d = Math.hypot(dx, dz),
          s = L(f.x, f.z);
        if (q.trip && s > q.trip) {
          q.trip = 0;
          q.down = 2.6;
          q.v = 0;
          f.push = [Math.sin(f.h) * 3, 1.6, Math.cos(f.h) * 3];
          f.rt = 2;
          f.rp = 'fall';
          continue;
        }
        q.o.pose = 'walk';
        q.v = q.done ? Math.min(q.v, d * 1.4) : Math.min(R.t < 0.15 ? 0 : q.top, q.v + 7 * dt);
        if (d > 0.3) {
          f.x += (dx / d) * q.v * dt;
          f.z += (dz / d) * q.v * dt;
          f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 9);
        } else q.v = 0;
        if (!q.done && s >= 100) q.done = R.t;
      }
    };
    const best = (api, id, t) => {
        const B = api.flag('raceBest') ?? {};
        if (!B[id] || t < B[id]) {
          B[id] = +t.toFixed(2);
          api.flag('raceBest', B);
          return true;
        }
        return false;
      },
      nameOf = (id) => (id === 'haikal' ? 'Haikal' : (WHO.find((w) => w.id === id)?.name ?? id));
    const table = async (api) => {
      const B = { haikal: 11.9, ...Object.fromEntries(WHO.map((w) => [w.id, FT[w.id][0]])), ...api.flag('raceBest') },
        mine = me2(),
        own = (api.flag('raceBest') ?? {})[mine];
      if (!own) delete B[mine];
      await G().ctx.env.board({
        title: 'The 100 metres',
        sub: 'Best times on this track',
        body: api.ui.list(
          Object.entries(B)
            .sort((a, b) => a[1] - b[1])
            .map(([id, t], i) =>
              api.ui.row(nameOf(id), {
                still: true,
                current: id === mine,
                lead: api.ui.tile(String(i + 1)),
                end: api.ui.el('b', {}, t.toFixed(2)),
              }),
            ),
        ),
        foot: [api.ui.button('Back to the track', { kind: 'main', value: 'ok' })],
      });
    };
    async function finish() {
      const api = R.api,
        F0 = R.field,
        mine = me2(),
        all = [[mine, R.mine], ['haikal', R.his || 99], ...F0.map((q) => [q.w.id, q.done || 99])].sort((a, b) => a[1] - b[1]),
        pos = all.findIndex((q) => q[0] === mine) + 1;
      R.field = null;
      for (const q of F0) q.on = false;
      over();
      for (const [id, t] of all) if (t < 90) best(api, id, t);
      const b = api.flag('dhs100');
      if (!b || R.mine < b) api.flag('dhs100', +R.mine.toFixed(2));
      api.sfx(pos === 1 ? 'perfect' : pos < 4 ? 'ok' : 'bad');
      api.fx({ sanity: [0, 9, 6, 4, 2, 1, 1][pos], energy: -4 });
      G()?.feat?.G?.crew?.event('race', { t: R.mine.toFixed(2) }, 5);
      if (pos === 1) G()?.feat?.G?.count('racewin');
      await wait(900);
      await G().ctx.env.board({
        title: pos === 1 ? 'You win' : `Place ${pos} of 6`,
        sub: `${R.mine.toFixed(2)} seconds`,
        body: api.ui.list(
          all.map(([id, t], i) =>
            api.ui.row(nameOf(id), {
              still: true,
              current: id === mine,
              lead: api.ui.tile(String(i + 1)),
              end: api.ui.el('b', {}, t < 90 ? t.toFixed(2) : 'fell over'),
            }),
          ),
        ),
        foot: [api.ui.button('Shake hands', { kind: 'main', value: 'ok' })],
      });
    }
    ctx.update((dt) => {
      ctx.racing = R.on;
      for (const q of crew) {
        q.o.hours = q.w.id === me2() ? [99, 99] : [6.5, 20];
        q.o.lines = R.on ? [] : q.lines;
      }
      if (R.field && ctx.env?.mode === 'walk') field(dt);
    });

    const quiet = (on) => {
        him.lines = on ? [] : LINES;
        him.talk = on ? null : TALK;
      },
      over = () => {
        if (R.field) {
          for (const q of R.field) q.on = false;
          R.field = null;
        }
        R.api = null;
        R.on = false;
        R.v = 0;
        POSE.duck = 0;
        quiet(false);
      };
    async function race(api, all) {
      if (R.on) return;
      R.field = null;
      if (api.S.energy < 15) {
        api.toast('Haikal looks at you. "Eat first. Then we run."', 2.8);
        return;
      }
      R.on = true;
      R.v = 0;
      R.api = null;
      quiet(true);
      const f = him.body,
        s = W(...tw(r(2), Z0 + 0.5)),
        h = K.H(HD),
        p = me();
      try {
        await api.fade(() => {
          ctx.warp({ x: s[0], y: 0, z: s[1], h });
          G()?.next?.stand?.();
          if (f) {
            if (f.p?.limp) f.p.limp = null;
            f.rt = 0;
            f.home = null;
            const q = W(...tw(r(3), Z0 + 0.5));
            f.x = q[0];
            f.y = 0.005;
            f.z = q[1];
            f.h = h;
            f.stop = 0;
          }
          if (all) line(h);
        });
        const early = async (ms) => {
          for (let t = 0; t < ms; t += 50) {
            await wait(50);
            if (Math.hypot(p.x - s[0], p.z - s[1]) > 0.35) return true;
          }
          return false;
        };
        await wait(500);
        api.toast('On your marks', 1.2);
        POSE.duck = 1;
        let no = await early(1500);
        if (!no) {
          api.toast('Set', 1);
          POSE.duck = 0.8;
          no = await early(900 + Math.random() * 900);
        }
        POSE.duck = 0;
        if (no) {
          api.sfx('bad');
          api.toast('False start. Haikal walks back slowly, on purpose.', 2.6);
          over();
          return;
        }
        snd('clack', [p.x, 1.5, p.z], 1, 0.5);
        snd('kick', [p.x, 1.5, p.z], 1, 1.6);
        api.toast('Go!', 0.9);
        const T0 = 11.9 + Math.random() * 1.3;
        R.t = R.mine = R.his = R.far = R.idle = 0;
        if (all) shoot();
        R.top = 9;
        for (let i = 0; i < 6; i++) R.top = 100.5 / (T0 - 0.15 - R.top / 14);
        R.api = api;
      } catch (e) {
        over();
        throw e;
      }
    }
    const L = (x, z) => {
      const dx = x - X0,
        a = W(...tw(r(2), Z0)),
        b = W(...tw(r(2), Z1)),
        lx = b[0] - a[0],
        lz = b[1] - a[1],
        l = Math.hypot(lx, lz);
      void dx;
      return ((x - a[0]) * lx + (z - a[1]) * lz) / l;
    };
    const goal = W(...tw(r(3), Z1 - 9)),
      start = W(...home);
    him.steer = (f, dt, p) => {
      if (R.api) {
        if (ctx.env?.mode === 'photo') return 0;
        if (R.v < 0.1 && R.his) f.h += wrap(Math.atan2(p.x - f.x, p.z - f.z) - f.h) * Math.min(1, dt * 5);
        return R.v;
      }
      if (f.p && !R.on) f.p.dash = f.p.duck = 0;
      if (f.stop > 0 && !R.on) {
        him.pose = 'stand';
        return 0;
      }
      him.pose = 'walk';
      if (R.on || f.stop > 0) return 0;
      f.y += (0.005 - f.y) * Math.min(1, dt * 6);
      const dx = start[0] - f.x,
        dz = start[1] - f.z,
        d = Math.hypot(dx, dz);
      if (d < 0.35) {
        him.pose = 'stand';
        f.h += wrap(K.H(HD) - f.h) * Math.min(1, dt * 4);
        return 0;
      }
      const v = Math.min(3.4, d * 2);
      f.x += (dx / d) * v * dt;
      f.z += (dz / d) * v * dt;
      f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 7);
      return v;
    };
    ctx.update((dt, t, p) => {
      if (R.on && him.body?.p) {
        him.body.p.duck = POSE.d;
        him.body.p.dash = R.v > 6 ? 1 : 0;
      }
      if (!R.on && him.body && !him.body.p) {
        him.body.x = start[0];
        him.body.z = start[1];
      }
      if (!R.api || ctx.env?.mode === 'photo') return;
      R.t += dt;
      const f = him.body,
        at = L(p.x, p.z),
        side = Math.abs((p.x - W(...tw(r(2), Z0))[0]) * Math.cos(K.H(HD)) - (p.z - W(...tw(r(2), Z0))[1]) * Math.sin(K.H(HD)));
      if (f && !f.p?.limp && !(f.rt > 0 && f.rp === 'fall')) {
        const dx = goal[0] - f.x,
          dz = goal[1] - f.z,
          d = Math.hypot(dx, dz),
          want = R.t < 0.15 ? 0 : R.his ? Math.min(R.v, d * 1.4) : R.top;
        R.v = R.his ? want : Math.min(want, R.v + 7 * dt);
        if (d > 0.3) {
          f.x += (dx / d) * R.v * dt;
          f.z += (dz / d) * R.v * dt;
          f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 9);
        } else R.v = 0;
        if (!R.his && L(f.x, f.z) >= 100) R.his = R.t;
      } else R.v = 0;
      if (!R.mine && at >= 100 && side < 9) R.mine = R.t;
      if (at > R.far + 0.5) {
        R.far = at;
        R.idle = 0;
      } else R.idle += dt;
      if (!R.mine && (R.t > 60 || R.idle > 6 || side > 14 || at < -12)) {
        R.api.toast(R.his ? 'Haikal waits at the line and claps for himself.' : 'You stop. Haikal shrugs and runs on alone.', 2.6);
        over();
        return;
      }
      if (R.mine && R.field ? (R.his && R.field.every((q) => q.done)) || R.t > R.mine + 7 : R.mine && (R.his || R.t > R.mine + 6)) {
        if (R.field) return finish();
        const api = R.api,
          m = R.mine,
          b = api.flag('dhs100'),
          win = !R.his || m < R.his;
        over();
        if (!b || m < b) api.flag('dhs100', +m.toFixed(2));
        api.sfx(win ? 'perfect' : 'ok');
        api.fx({ sanity: win ? 7 : 3, energy: -4 });
        api.toast(
          `${m.toFixed(2)} seconds${R.his ? `, Haikal ${R.his.toFixed(2)}` : ''}. ${win ? 'He asks to see your shoes.' : 'He is not even breathing.'}${b && m < b ? ' New best.' : ''}`,
          4.4,
        );
      }
    });
  }

  // ---- 3. long jump: run, jump at the white board, the sand tells
  {
    const { a, b } = K.pit,
      wa = W(...a),
      wb = W(...b),
      dx = wb[0] - wa[0],
      dz = wb[1] - wa[1],
      l = Math.hypot(dx, dz),
      D = [dx / l, dz / l],
      along = (p) => (p.x - wa[0]) * D[0] + (p.z - wa[1]) * D[1],
      off = (p) => Math.abs((p.x - wa[0]) * -D[1] + (p.z - wa[1]) * D[0]);
    let from = null,
      air = false,
      short = 0;
    const dm = new Build()
      .ball('#d2b67c', 0, 0, 0, [0.33, 0.045, 0.4], 18)
      .ball('#a88b55', 0.1, 0.034, -0.02, [0.06, 0.022, 0.15], 12)
      .ball('#a88b55', -0.1, 0.034, 0.03, [0.06, 0.022, 0.15], 12)
      .mesh(K.mats.wall, false);
    dm.visible = false;
    dm.userData.live = true;
    dm.rotation.y = Math.atan2(D[0], D[1]);
    ctx.scene.add(dm);
    /** s = where the mark nearest to the board is, in metres past the board. */
    const lands = (p, s, flat) => {
      const api = G()?.api,
        o = from;
      from = null;
      if (!api || off(p) > 1.7) return;
      if (s < 1.9) {
        if (o > -2.5 && s > 0.2 && short <= 0) {
          short = 8;
          api.toast('Before the sand. Run faster, jump later.', 2.4);
        }
        return;
      }
      if (s > 11.5) return;
      snd('rub', [p.x, 0, p.z], 1, 0.6);
      snd('thud', [p.x, 0, p.z], 0.7);
      dm.visible = true;
      dm.position.set(wa[0] + D[0] * s + (p.x - wa[0] - D[0] * along(p)), 0.058, wa[1] + D[1] * s + (p.z - wa[1] - D[1] * along(p)));
      if (!flat) {
        p.v *= 0.15;
        POSE.duck = 1;
        setTimeout(() => (POSE.duck = 0), 380);
      }
      if (o > 0.12) {
        api.sfx('bad');
        api.toast('Foul. Your toe was over the board.', 2.4);
        api.say('Ms Priya', 'Over the board! Again.', 'wave', 2);
        return;
      }
      const m = +(s - 0.1).toFixed(2),
        best = api.flag('dhsJump') ?? 0;
      if (m > best) {
        api.flag('dhsJump', m);
        api.fx({ sanity: best ? 2 : 5 });
      }
      api.toast(
        `${m.toFixed(2)} metres.${m > best && best ? ' New best.' : ''} ${flat ? 'Measured from the nearest part of you.' : m > 6 ? 'Somebody measures it twice.' : m > 4 ? 'Not bad for studio shoes.' : 'Run faster, jump later.'}`,
        3.2,
      );
    };
    ctx.update((dt, t, p) => {
      if (Math.hypot(p.x - wa[0], p.z - wa[1]) > 40) {
        from = null;
        return;
      }
      short -= dt;
      const Q = G()?.leme?.limp;
      if (p.air && !air) {
        const s = along(p);
        from = off(p) < 0.9 && s > -6 && s < 2 ? s : null;
      }
      if (from !== null) {
        if (Q) {
          if (Q.landed) lands(p, Math.min(...Q.points.map(along)), true);
        } else if (!p.air && air) lands(p, along(p) - 0.12);
        else if (!p.air) from = null;
      }
      air = p.air;
    });
    const q = K.tw(-30.4, -1.5);
    person({
      at: [q[0], 0.005, q[1]],
      h: -PI / 2 - A,
      hours: [7.5, 18.5],
      bump: 'Foul! That is a foul!',
      wave: 'Morning! Stretch first!',
      look: who('staff2', {
        sex: 'f',
        skin: '#9c6642',
        tone: 5,
        hair: 'pony',
        top: 'polo',
        topC: '#2f7a9f',
        bottom: 'shorts',
        shoe: 'sneaker',
        bag: null,
        lanyard: true,
      }),
      pose: 'stand',
      name: 'Ms Priya, PE',
      lines: [
        'Run up from the far end. Jump on the white board, not after it.',
        'Sprint first. Speed is distance.',
        'Your scouts raked the sand. Dead straight. I feel bad jumping into it.',
      ],
    });
  }

  // ---- 4. the camp fire of the scouts, on the grass west of the parade square
  {
    const { u, v } = K.camp,
      b = new Build(),
      c = K.at(u, 0, v);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI;
      b.surface('concrete').ball(
        i % 2 ? '#8d8a83' : '#777570',
        u + Math.cos(a) * 0.95,
        0.06,
        v + Math.sin(a) * 0.95,
        [0.17, 0.13, 0.15],
        9,
        a,
      );
    }
    b.surface('timber');
    for (const a of [0.4, 1.9, 3.4, 4.9]) {
      const x = u + Math.cos(a) * 2.7,
        z = v + Math.sin(a) * 2.7,
        r = -a + PI / 2;
      b.cyl('#7a5a3c', x, 0.22 - 0.95, z, 0.22, 1.9, 0.2, 18, r, 0, PI / 2);
      void 0;
      for (const e of [-0.5, 0.5]) K.seat(x + Math.cos(r) * e, 0.02, z - Math.sin(r) * e, r + PI, { height: 0.44, name: 'Log' });
    }
    for (const [x, e] of [
      [-1, 1],
      [1, 1],
    ])
      b.bar('#8a6a48', [u - 5 + x * 1.6, 0, v + 2], [u - 5 + x * 0.9, 4.2, v + 2], 0.07, 12);
    b.bar('#8a6a48', [u - 7.1, 3.5, v + 2], [u - 2.9, 3.5, v + 2], 0.06, 12);
    for (const x of [-1, 1])
      for (let k = 0; k < 6; k++)
        b.tube(
          '#d9c79a',
          [
            [u - 5 + x * 1 - 0.1, 3.4 + k * 0.035, v + 1.9],
            [u - 5 + x * 1 + 0.1, 3.42 + k * 0.035, v + 2.1],
          ],
          0.02,
          { seg: 6 },
        );
    b.surface();
    put(b);
    {
      const t = canvas(768, 160, (g, w, h) => {
          g.fillStyle = '#5c7a4a';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#f3efdc';
          g.font = '800 82px Archivo, Arial';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('Scouts, camp side', w / 2, h / 2, w - 40);
        }),
        q = new T.Mesh(new T.PlaneGeometry(2.7, 0.56), new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.8 }));
      K.set(q, u - 5, 3.1, v + 2.03, 0);
    }
    const inn = [],
      fire = new T.Group();
    fire.position.set(c[0], 0.1, c[2]);
    fire.userData.live = true;
    ctx.scene.add(fire);
    const flames = [];
    for (let i = 0; i < 9; i++) {
      const f = new T.Mesh(
        new T.ConeGeometry(0.22, 1, 16, 5, true).translate(0, 0.5, 0),
        new T.MeshBasicMaterial({
          color: ['#ffb13b', '#ff7a22', '#ffd980'][i % 3],
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
        }),
      );
      f.position.set(Math.cos(i * 2.4) * 0.26, 0, Math.sin(i * 2.4) * 0.26);
      fire.add(f);
      flames.push(f);
    }
    fire.visible = false;
    const n = ctx.lamps.length;
    K.lamp(u, 1.2, v, 0.01, 20, '#ff9a48', 1);
    const L = ctx.lamps[n];
    let lit = 0,
      burnt = false;
    const block = K.disc(u, v, 0.48, 0, 0.45),
      ringOf = block.poly,
      guard = () => ctx.moveSolid(block, inn.length ? ringOf : []);
    guard();
    const LAY = [
        [0, 0.03, -0.16, 0],
        [0, 0.03, 0.16, 0],
        [-0.16, 0.17, 0, PI / 2],
        [0.16, 0.17, 0, PI / 2],
        [0, 0.31, 0, 0.7],
      ],
      cells = LAY.map(([x, y, z, r], i) => {
        const o = { t: null };
        ctx.slot({
          at: K.at(u + x, y, v + z),
          r: 0.8,
          yaw: K.H(r),
          accepts: (t) => t.kind === 'log' && cells.findIndex((q) => !q.t) === i,
          name: 'fire place',
          on: {
            put: (t, api) => {
              o.t = t;
              inn.push(t);
              guard();
              if (inn.length > 2) for (const q of inn) q.o.off = true;
              snd('wood', c, 1, 0.8);
              if (lit > 0) {
                lit = Math.min(200, lit + 35);
                snd('spark', c, 0.8);
              } else if (inn.length === 3) api?.toast?.('Enough wood. Now somebody needs a match.', 2.6);
            },
            take: () => {
              o.t = null;
              inn.splice(0, inn.length, ...cells.map((q) => q.t).filter(Boolean));
              guard();
            },
          },
        });
        return o;
      }),
      pile = [];
    for (let i = 0; i < 6; i++) {
      const q = new Build()
        .surface('timber')
        .cyl('#7d5b3a', 0, -0.45, 0, 0.075, 0.9, 0.068, 16)
        .cyl('#d9b98a', 0, 0.451, 0, 0.066, 0.004, 0.066, 16)
        .cyl('#d9b98a', 0, -0.454, 0, 0.072, 0.004, 0.072, 16)
        .mesh(K.mats.wall);
      q.geometry.rotateZ(PI / 2);
      q.geometry.translate(0, 0.075, 0);
      const at = K.at(u + 4.4 + (i % 3) * 0.05, 0.005 + Math.floor(i / 3) * 0.151, v - 0.5 + (i % 3) * 0.2);
      pile.push({
        at,
        t: ctx.thing({ mesh: q, at, r: K.H(0), shape: 'box', size: [0.9, 0.15, 0.15], mass: 2.4, kind: 'log', name: 'log' }),
      });
    }
    let hot = 0;
    const rain = () => (G()?.feat?.G?.weather?.fall ?? 0) > 0.2;
    spot({
      id: 'dhs-fire',
      at: [u, 0, v + 1.6],
      r: 1.7,
      text: 'Strike a match',
      when: () =>
        lit > 0
          ? 'It burns already'
          : burnt
            ? 'Only ash. Take a walk, somebody brings wood'
            : inn.length < 3
              ? 'Three logs first'
              : rain()
                ? 'Too wet for a match'
                : true,
      act: async (api) => {
        const p = me();
        await still(async () => {}, c);
        POSE.hold = [p.x, p.z];
        POSE.duck = 1;
        try {
          await wait(500);
          for (let i = 0; i < 2; i++) {
            snd('spark', c, 0.8);
            await wait(420);
          }
          snd('whoosh', c, 1, 0.7);
          lit = 150;
          burnt = false;
          fire.visible = true;
          await wait(500);
        } finally {
          POSE.duck = 0;
          POSE.hold = null;
        }
        const sc = api.S.outfit === 'scout',
          d = api.S.week * 10 + api.S.day;
        if (api.flag('dhsFire') !== d) {
          api.flag('dhsFire', d);
          api.fx({ sanity: sc ? 9 : 6 });
        }
        api.toast(
          sc ? 'One match. In uniform it counts double.' : 'It catches. Everybody is suddenly eleven years old and full of stories.',
          3.2,
        );
      },
    });
    ctx.update((dt, t, p) => {
      if (lit <= 0) {
        if (burnt && Math.hypot(p.x - c[0], p.z - c[2]) > 14) {
          burnt = false;
          for (const q of pile)
            if (inn.includes(q.t)) {
              q.t.o.off = false;
              q.t.set(q.at);
            }
          for (const q of cells) q.t = null;
          inn.length = 0;
          guard();
        }
        return;
      }
      lit -= dt * (rain() ? 8 : 1);
      hot -= dt;
      {
        const dx = p.x - c[0],
          dz = p.z - c[2],
          d = Math.hypot(dx, dz);
        if (d < 0.84 && p.y < 0.7 && !G()?.leme?.limp) {
          p.x = c[0] + (d > 0.01 ? dx / d : 1) * 0.95;
          p.z = c[2] + (d > 0.01 ? dz / d : 0) * 0.95;
          if (hot <= 0) {
            hot = 4;
            const api = G()?.api;
            api?.sfx('burn');
            api?.fx({ energy: -2 });
            api?.toast('Hot. Your shoelace is now shorter.', 2.2);
          }
        }
      }
      const k = Math.min(1, lit / 12);
      L.power = 55 * k * (0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7.3));
      flames.forEach((f, i) => {
        const s = 0.7 + 0.5 * Math.abs(Math.sin(t * (5 + i * 0.7) + i * 2));
        f.scale.set(k * (0.9 + 0.2 * Math.sin(t * 9 + i)), k * s * (i % 3 === 2 ? 0.7 : 1.15), k * (0.9 + 0.2 * Math.cos(t * 8 + i)));
        f.rotation.y = t * (1 + i * 0.2);
      });
      if (Math.random() < dt * 3 && Math.hypot(p.x - c[0], p.z - c[2]) < 14)
        snd('spark', c, 0.2 + Math.random() * 0.2, 0.5 + Math.random());
      if (lit <= 0) {
        fire.visible = false;
        L.power = 0.01;
        burnt = true;
      }
    });
  }

  // ---- 5. the statue: three bows. The capsule. The bell
  {
    const q = K.Sd(0, 2.6);
    spot({
      id: 'dhs-kongzi',
      at: [q[0], 0, q[1]],
      r: 1.8,
      text: 'Bow to the old teacher',
      act: async (api) => {
        const d = api.S.week * 10 + api.S.day;
        await still(
          async () => {
            await wait(250);
            for (let i = 0; i < 3; i++) {
              POSE.bow = 1;
              await wait(520);
              api.sfx('tick');
              POSE.bow = 0;
              await wait(480);
            }
          },
          ((s) => K.at(s[0], 0, s[1]))(K.Sd(0, 0)),
        );
        if (api.flag('dhsBow') !== d) {
          api.flag('dhsBow', d);
          api.fx({ sanity: 5 });
          api.toast(
            pick([
              'Three bows. He has seen every excuse for late homework since 551 BC.',
              'You ask for a good crit. He says nothing, kindly.',
              'Three bows. The red cloth moves. There is no wind.',
            ]),
            3.4,
          );
        } else api.toast('Once a day is enough. Now do the work.', 2.4);
      },
    });
    const [cu, cv] = K.capsule;
    spot({
      id: 'dhs-capsule',
      at: [cu, 0, cv - 0.9],
      r: 1.5,
      text: 'Listen at the time capsule',
      act: async (api) => {
        snd('metal', K.at(cu, 0.4, cv), 0.5, 0.5);
        await wait(300);
        api.toast(pick(['A school uniform is inside, folded since 2006. It opens in 2031.', 'Knock knock. 2031 says wait.']), 3);
      },
    });
  }
  {
    const [bu, bv] = ring(1.35, 25),
      b = new Build().rbox('#c8322e', 0, 0, 0, 0.13, 0.13, 0.05, 0.02).mesh(K.mats.shiny),
      k = new Build().cyl('#f4f2ea', 0, 0, 0, 0.032, 0.02, 0.03, 24).mesh(K.mats.shiny, false),
      g = new T.Group();
    K.set(g, bu, 1.35, bv, -1.35 - PI / 2);
    g.add(b);
    k.rotation.x = PI / 2;
    k.position.set(0, 0.065, 0.025);
    g.add(k);
    let rung = -99;
    ctx.button({
      mesh: k,
      axis: 'y',
      travel: 0.01,
      name: 'School bell',
      on: {
        press: (h, api) => {
          const now = performance.now() / 1000;
          if (now - rung < 6) return;
          rung = now;
          for (let r = 0; r < 3; r++)
            for (let i = 0; i < 16; i++) setTimeout(() => snd('metal', K.at(bu, 3, bv), 0.8, 0.92 + (i % 2) * 0.09), r * 900 + i * 42);
          setTimeout(() => {
            let n = 0;
            for (const f of G()?.folk ?? [])
              if (f.p && !f.p.limp && Math.hypot(f.x - me().x, f.z - me().z) < 40) {
                G().react?.(f, 'startled', n++ ? '' : pick(['Recess?', 'Wrong day lah!', 'My heart!']), 1.4);
              }
            api?.toast?.('Everybody within 40 metres looks for their next class.', 2.8);
          }, 700);
        },
      },
    });
  }

  // ---- people
  const M = (o) => person(o),
    chat = (name, q, a) => async (api) => {
      const r = await api.ask(
        name,
        q,
        a.map(([t], i) => [t, i]),
      );
      if (a[r]) await api.talk(name, a[r][1]);
      const k = 'dhsTalk' + name.replace(/\W/g, '');
      if (a[r] && !api.flag(k)) {
        api.flag(k, 1);
        api.fx({ sanity: 2 });
      }
    };
  M({
    at: [...((q) => [q[0], 0, q[1]])(K.D(8.2, -3.6))],
    h: 0.2,
    look: 'guard',
    pose: 'stand',
    name: 'Uncle Guan, security',
    bump: 'Eh! I got write report one ah!',
    wave: 'Morning, chief!',
    lines: [
      'Morning, chief. You no need to sign. Last time I ask you to sign, you check my pen.',
      'School holidays, but your scouts all here. Nobody dare to absent.',
      'Canteen under the hall. Follow the smell.',
    ],
    talk: async (api) => {
      const r = await api.ask('Uncle Guan', 'Chief, today you inspect which side?', [
        ['The round courtyard', 'c'],
        ['Canteen', 'k'],
        ['Running track', 't'],
        ['Performing arts centre', 'p'],
        ['Nothing, thanks', null],
      ]);
      const at = {
        c: [[-2, 0], 'Round courtyard'],
        k: [[-102, -30], 'Canteen'],
        t: [K.tw(TRACK.r + 2, 54), 'Running track'],
        p: [[-5, -117], 'Performing arts centre'],
      }[r];
      if (at) {
        const [x, z] = W(...at[0]);
        G()?.feat?.G?.env?.setPin?.({ x, y: 0, z, name: at[1] });
        await api.talk(
          'Uncle Guan',
          {
            c: "Straight under the porch, then you see grass. Don't play ball there.",
            k: 'Past the blue tower, under the hall. All the way in.',
            t: 'Left side, behind the parade square.',
            p: 'Through the courtyard, under two blocks, then the round black glass.',
          }[r],
        );
      }
    },
  });
  M({
    at: [-124.7, 0.037, -49.2],
    h: 0,
    hours: [6.5, 16.5],
    solid: true,
    bump: 'Aiyo! My rice!',
    wave: 'Eat already or not?',
    look: who('auntie2', { apron: '#c8452f', bag: null }),
    pose: 'stand',
    name: 'Auntie Mei',
    lines: [
      'Boy! So tall already. Still no chilli?',
      "Last time $1.50. Don't tell me, I know.",
      'You so fierce to the scouts, but you still scared of my chilli.',
    ],
    talk: chat('Auntie Mei', 'Your scouts ah, everybody return tray. One of them wipe my counter. What you do to them?', [
      ['I looked at them once', 'Wah. Tomorrow come and look at my supplier.'],
      ['Good habits, auntie', "Good habits. My own son thirty years old, still don't have."],
      ['Did they eat their vegetables?', 'Finish. One of them so scared, he eat the garnish also.'],
    ]),
  });
  M({
    at: [-83.55, 0.037, -49.2],
    h: 0,
    hours: [8, 17.5],
    solid: true,
    bump: 'Eh eh! My pearls!',
    wave: 'Hello dear!',
    look: who('auntie3', {
      apron: '#8a6fae',
      bag: null,
      skin: '#bd8259',
      tone: 4,
      hair: 'tudung',
      tudungC: '#5d6b8f',
      top: 'long',
      topC: '#e4d9c6',
      shoe: 'sneaker',
    }),
    pose: 'stand',
    name: 'Kak Rohana',
    lines: ['Bubble tea is new. Your time only have Milo.', 'Less sugar? In your time nobody asked that.', 'Sit first, I call you.'],
    talk: chat('Kak Rohana', 'You told the scouts to drink less sugar, is it? Now everybody ask for zero percent.', [
      ['Health first', 'Health first, my rent second. Never mind, never mind.'],
      ['Full sugar for me, please', 'Eh! I never see anything. Order quick, before they turn around.'],
    ]),
  });
  M({
    at: [-112.5, 0.037, -37.52],
    h: PI,
    hours: [9, 17],
    bump: 'I said sorry about the gum!',
    wave: 'Eh, Leme! Sit, sit.',
    look: who('student7', {
      sex: 'm',
      hair: 'short',
      top: 'shirt',
      topC: '#9fb6c4',
      bottom: 'straight',
      bag: null,
      cap: null,
      lanyard: false,
      stub: true,
    }),
    pose: 'sit',
    seat: 0.45,
    name: 'Jun Hao, class of 2020',
    lines: [
      'I still wake up at 5.50. My body thinks there is assembly.',
      'We sat at this exact table. The gum is still under it. I checked.',
      'You did architecture? On purpose?',
    ],
    talk: chat('Jun Hao', 'I was a scout for two weeks. You looked at my shoelaces. I joined chess.', [
      ['Were they tied?', "One of them. You didn't say anything. That was worse."],
      ['You can still come back', 'My knees say no. My mother says yes. Let me think about it.'],
    ]),
  });
  M({
    at: [-112.5, 0.037, -38.88],
    h: 0,
    hours: [9, 17],
    bump: 'My ban mian!',
    wave: "Hi! Don't scold us, we graduated.",
    look: who('student2', {
      sex: 'f',
      hair: 'bob',
      top: 'blouse',
      topC: '#d9a7a0',
      bottom: 'straight',
      bag: null,
      cap: null,
      lanyard: false,
    }),
    pose: 'sit',
    seat: 0.45,
    name: 'Shu Ting, class of 2020',
    lines: [
      'He is telling the gum story again, right?',
      'I came for the ban mian. The memories are extra.',
      'He sits up straight when you walk past. Six years already, still like that.',
    ],
  });
  {
    const [u, v] = ring(2.66, 16.5);
    M({
      at: [u, 0.02, v],
      h: -1.09,
      hours: [9, 19],
      bump: 'My phone!',
      wave: 'Wait, wait, let me take one!',
      look: who('student9', { sex: 'f', hair: 'long', top: 'dress', topC: '#33506e', bag: 'sling', cap: null, lanyard: false, prop: null }),
      pose: 'phone',
      name: 'Valerie, class of 2019',
      lines: [
        'Stand there, by the willows. No, your other left.',
        "They are not willows. Don't ask me, I took Literature.",
        'I had my first heartbreak on that bench. It is a very hard bench.',
      ],
      talk: chat('Valerie', 'I need one person in the photo, for scale. Can you look less like an inspection?', [
        ['This is my normal face', 'Okay. I will call it Monument, 2026.'],
        ['Smile, like this?', 'Oh no. Go back. Somebody saluted.'],
      ]),
    });
  }
  M({
    at: [...((q) => [q[0], 0.035, q[1]])(ring(0.9, 24))],
    h: Math.atan2(-Math.cos(0.9), -Math.sin(0.9)),
    hours: [7, 18.5],
    bump: "Newton's third law, young man!",
    look: who('uncle3', {
      skin: '#e0ad84',
      tone: 2,
      hairC: '#c9c9c6',
      shoe: 'dress',
      shoeC: '#2a2320',
      top: 'shirt',
      topC: '#dfe5ea',
      bottom: 'slacks',
      bag: null,
      glasses: 'square',
    }),
    pose: 'stand',
    name: 'Mr Teo, retired',
    lines: [
      'I taught Physics here for twenty two years. The clock was always wrong.',
      'The four words: honesty, trustworthiness, courage, loyalty. In that order for a reason.',
      'You draw buildings? Good. Draw one with a round garden.',
    ],
    wave: 'Good morning, class.',
    talk: chat('Mr Teo', 'I hear the whole scout group stands straight when you cough. How did you do it?', [
      ['I never shout, sir', 'Correct. Shouting is wasted energy. I taught you that, second year.'],
      ['I learnt it from you', 'From me? They slept in my class. Also in straight rows, I admit.'],
      ['Was I a good student?', 'Discipline, excellent. Physics, let us enjoy the garden.'],
    ]),
  });
  M({
    at: [K.room4.u1 - 6, FH * 1 + 0.02, K.room4.v0 + 1.5],
    h: -0.35,
    hours: [7.5, 18],
    bump: '没礼貌！',
    wave: '早！',
    look: who('staff1', {
      sex: 'f',
      skin: '#e8b993',
      tone: 1,
      hair: 'bob',
      top: 'blouse',
      topC: '#a8443a',
      glasses: 'round',
      bottom: 'slacks',
      shoe: 'dress',
      bag: null,
      lanyard: true,
    }),
    pose: 'stand',
    name: 'Ms Lim, Chinese',
    lines: [
      '进来，请坐。 Holiday lesson is optional. The test is not.',
      'The board pen works. That is new.',
      'Your handwriting was a drawing even then.',
    ],
    talk: chat('Ms Lim', 'People say you are very strict with the scouts. 真的吗？', [
      ['Only about lashings', '严师出高徒。 A strict teacher makes good students. Use it in your next essay.'],
      ['No lah, very gentle', '睁眼说瞎话。 That one is also an idiom. Look it up.'],
      ['Can I skip the test?', '不行。 Next question.'],
    ]),
  });
  {
    const P0 = K.pac,
      q = P0.at(-3, 9.6);
    M({
      at: [q[0], 0.97, q[1]],
      h: P0.HF + 0.3,
      hours: [10, 21.5],
      bump: 'Mind the cellos!',
      look: who('student5', { sex: 'f', hair: 'long', top: 'linen', bottom: 'slacks', bag: null, cap: null, lanyard: false }),
      pose: 'stand',
      name: 'Xin Yi, strings',
      wave: 'From the diaphragm!',
      lines: [
        'Sixteen hits in a row on the drum. Nobody manages it.',
        'The faders are for the lights. The blue one makes everybody sad.',
        'Dance if you must. The hall has seen worse.',
      ],
      talk: chat('Xin Yi', 'Your scouts can lift logs, right? I have eleven cellos and no lift.', [
        ['They will be careful', 'I believe you. The cellos are also scared of you.'],
        ['Did you ask them?', 'I asked. They said, permission from Leme first. Very polite, very useless.'],
      ]),
    });
    for (const [a, t, l, n, x] of [
      [
        -2.52,
        19.2,
        who('student3', {
          sex: 'm',
          hair: 'swept',
          top: 'shirt',
          topC: '#33506e',
          bottom: 'straight',
          bag: null,
          cap: null,
          lanyard: false,
          stub: true,
          age: 0.3,
        }),
        'Old boy, class of 2009',
        'I came to listen to the strings. My back also has a sound now.',
      ],
      [
        3.08,
        20.2,
        who('auntie5', { bag: null, shoe: 'dress', topC: '#5c7fa3' }),
        'A proud mother',
        'My daughter plays the second row. Thirty years old, I still come every time.',
      ],
      [
        -0.28,
        22.2,
        who('staff4', { sex: 'f', hair: 'bun', top: 'blouse', topC: '#6b8f6a', bag: null, cap: null, lanyard: false, age: 0.2 }),
        'Alto, class of 2015',
        'The acoustics are best here. Or the air con. One of them.',
      ],
    ]) {
      const y = 0.035 + (t - 16.2) * 0.17,
        z = P0.at(a, t);
      M({
        at: [z[0], y, z[1]],
        h: P0.HF + PI,
        hours: [10, 21.5],
        bump: 'Shh! And ow!',
        wave: '(waves very quietly)',
        look: l,
        pose: 'sit',
        seat: 0.46,
        name: n,
        lines: [x, 'Shh. It is about to start. It has been about to start for an hour.'],
      });
    }
  }
  M({
    at: [12, 0, 10],
    h: 2,
    hours: [6.5, 17.5],
    bump: 'Aiyo, my back!',
    wave: 'Good morning, boss!',
    look: who('uncle1', {
      skin: '#7d4e33',
      tone: 6,
      top: 'tee',
      topC: '#d9732a',
      print: null,
      bottom: 'slacks',
      bottomC: '#3d4148',
      shoe: 'laced',
      shoeC: '#2a2622',
      cap: '#3f5f49',
      prop: 'mop',
    }),
    pose: 'walk',
    path: [
      [12, 10],
      [6, 14],
      [-4, 15],
      [-12, 10],
      [-14, 2],
      [-8, -6],
      [2, -8],
      [10, -2],
    ],
    name: 'Uncle Raju, gardens',
    lines: [
      'Every leaf falls exactly after I sweep.',
      'Those trees at the statue drink more than your whole class.',
      'Grass is for looking. But you, boss, go, go.',
    ],
    talk: chat('Uncle Raju', 'Your boys borrow my bamboo poles. They ask first. Very polite. Eleven times.', [
      ['You will get them back straight', 'Straight can. Last time they came back as a tower.'],
      ['It is for training', 'Everything is for training. My broom also went for training.'],
    ]),
  });
  for (const [ln, k, v] of [
    [0, 6, 2.7],
    [1, 30, 3.3],
    [4, 52, 2.4],
  ]) {
    const o = K.oval(TRACK.r + (ln + 0.5) * TRACK.lw, 14),
      p = [...o.slice(k % o.length), ...o.slice(0, k % o.length)];
    M({
      at: [p[0][0], 0.005, p[0][1]],
      pose: 'walk',
      speed: v,
      path: p,
      loop: true,
      hours: [
        [6, 13],
        [9, 21.5],
        [5.5, 22],
      ][ln > 1 ? 2 : ln],
      bump: 'My lap time!',
      wave: 'Cannot stop!',
      look: [
        who('student2', {
          sex: 'm',
          hair: 'crop',
          top: 'tee',
          topC: '#2f6fa8',
          print: null,
          bottom: 'shorts',
          shoe: 'sneaker',
          bag: null,
          cap: null,
          lanyard: false,
          hands: 'hang',
        }),
        who('student3', {
          sex: 'f',
          skin: '#c98f68',
          tone: 4,
          hair: 'tudung',
          tudungC: '#2b2d33',
          top: 'long',
          topC: '#8d86a8',
          bottom: 'slim',
          bottomC: '#24262a',
          shoe: 'sneaker',
          bag: null,
          lanyard: false,
          hands: 'hang',
        }),
        who('uncle4', {
          hairC: '#a9a7a3',
          top: 'tee',
          topC: '#e8e4da',
          print: null,
          bottom: 'shorts',
          bottomC: '#1f2a44',
          shoe: 'sneaker',
          w: 0.3,
          hands: 'hang',
        }),
      ][ln > 1 ? 2 : ln],
      name: ['Darrel, class of 2016', 'Nadia, class of 2021', 'Mr Koh, still jogging'][ln > 1 ? 2 : ln],
      lines: [
        ['On your left!', 'Two point four, still the same. I am not the same.', 'Your scouts overtook me. Carrying a log.'],
        [
          'On your left!',
          'Six more rounds. Said that six rounds ago.',
          'I run faster when you are watching. Please go and watch somebody else.',
        ],
        ['Slow and steady. Mostly slow.', 'Doctor said walk. I never listen to people who sit all day.', 'I started this lap in 1998.'],
      ][ln > 1 ? 2 : ln],
    });
  }
  {
    const c = -115,
      cv = 30;
    for (const [du, v, h, l, n] of [
      [-2, 0, 1.0, { like: 'student6', skin: '#e0ad84', tone: 2, hair: 'short', hairC: '#1d1917', stub: true }, 'Marcus, class of 2014'],
      [1.8, 2.4, -2.14, { like: 'student1', skin: '#bd8259', tone: 4, hair: 'curly', hairC: '#17151a' }, 'Faris, class of 2014'],
    ])
      M({
        at: [c + du, 0.035, cv + v],
        h,
        hours: [9, 22],
        bump: 'Foul! Two shots!',
        wave: 'Eh, Leme! Game?',
        look: {
          ...l,
          sex: 'm',
          top: 'tee',
          topC: h > 0 ? '#c8322e' : '#2f6fa8',
          print: null,
          bottom: 'shorts',
          bottomC: '#1f2a44',
          shoe: 'sneaker',
          bag: null,
          cap: null,
          lanyard: false,
          glasses: null,
          hands: 'hang',
        },
        pose: h > 0 ? 'stand' : 'talk',
        name: n,
        lines:
          h > 0
            ? ['Next basket wins. We said that an hour ago.', 'You in? The ball is there.', 'Three on three. The other four are at work.']
            : [
                'He says he was fouled. In 2014. We are still discussing.',
                'Roof is good, no more sunburn. No more excuse also.',
                'Watch your scouts later, they set up tents faster than we set up a team.',
              ],
        talk:
          h > 0
            ? chat('Marcus', 'You joining, or you making us do push-ups?', [
                ['Only if you travel', 'He travels every time. Faris! Down!'],
                ['Carry on', 'Yes sir. Sorry. Habit.'],
              ])
            : chat('Faris', 'You be the referee. Nobody argues with you.', [
                ['Then it was a foul', 'Twelve years. Twelve years I wait for this.'],
                ['No foul. Play on', 'Okay. If you say so, then okay. I hate this.'],
              ]),
      });
    const ball = new Build().ball('#d8702c', 0, 0, 0, 0.12, 28);
    for (const r of [
      [0, 0],
      [PI / 2, 0],
      [0, PI / 2],
    ])
      ball.add(new T.TorusGeometry(0.1202, 0.0022, 8, 40), '#33241c', 0, 0, 0, r[0], r[1]);
    for (const [x, v] of [
      [-7, 0.6],
      [32, -3],
    ])
      ctx.thing({
        mesh: ball.mesh(K.mats.wall),
        at: K.at(c + x, 0.16, cv + v),
        shape: 'ball',
        size: [0.24, 0.24, 0.24],
        mass: 0.6,
        bounce: 0.78,
        kind: 'basketball',
        name: 'basketball',
      });
    let sc = 0;
    const RIM = K.rims.map(([u, v]) => K.at(u, 3.05, v)),
      was = new Map();
    ctx.update((dt, t, p) => {
      if (Math.hypot(p.x - RIM[1][0], p.z - RIM[1][2]) > 60) return;
      for (const b of ctx.hands?.things?.('basketball') ?? []) {
        const q = b.mesh?.getWorldPosition?.(new T.Vector3());
        if (!q) continue;
        const y0 = was.get(b) ?? q.y;
        if (y0 >= 3.05 && q.y < 3.05)
          for (const r of RIM)
            if (Math.hypot(q.x - r[0], q.z - r[2]) < 0.27) {
              sc++;
              snd('cloth', r, 1, 1.3);
              const api = G()?.api;
              api?.sfx('good');
              if (sc < 6) api?.fx({ sanity: 2 });
              api?.toast(sc === 1 ? 'Nothing but net. There is no net. Nothing.' : `In! That is ${sc}.`, 2);
            }
        was.set(b, q.y);
      }
    });
  }
  {
    const run = ctx.people.filter((o) => o.at[0] > X0 - 900 && o.pose === 'walk' && o.at[1] === 0.05);
    ctx.update((dt) => {
      for (const o of run) {
        const f = o.body;
        if (f?.p && !f.p.limp && f.y < 0.05) f.y = Math.min(0.05, f.y + dt * 0.2);
      }
    });
  }
  void low;
}
