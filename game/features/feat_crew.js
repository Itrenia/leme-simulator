// The others: a friend at the Campus Centre who is always in a ranked match (an invented game, Lane Lords), and the group chat that sees everything Leme does.
import { Build, painted } from '../engine/kit.js';
import { WHO } from './feat_who.js';
export const part = { kind: 'feature', order: 100 };
const pick = (a) => a[Math.floor(Math.random() * a.length)],
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** A match that plays itself: three lanes, five towers a side, two crowds that push. win < 0 when he loses. */
function match() {
  const M = { t: 0, k: 0, hp: [5, 5], u: [], fx: [], bias: -0.12, kills: 0, deaths: 0 },
    LY = (l, x) =>
      l === 1
        ? 0.5
        : l === 0
          ? 0.5 - 0.36 * Math.sin(Math.PI * cl(x * 1.15 - 0.075))
          : 0.5 + 0.36 * Math.sin(Math.PI * cl(x * 1.15 - 0.075)),
    TW = [0.06, 0.2, 0.34];
  M.step = (dt) => {
    M.t += dt;
    if ((M.k -= dt) < 0) {
      M.k = 0.7;
      for (const s of [0, 1])
        M.u.push({
          s,
          l: Math.floor(Math.random() * 3),
          x: s ? 0.95 : 0.05,
          hp: 1,
          h: Math.random() < 0.16,
          y: (Math.random() - 0.5) * 0.05,
        });
    }
    for (const u of M.u) {
      const f = M.u.find((q) => q.s !== u.s && q.l === u.l && Math.abs(q.x - u.x) < 0.05);
      if (f) {
        f.hp -= dt * (u.h ? 1.5 : 0.6) * (1 + (u.s ? -M.bias : M.bias));
        if (Math.random() < dt * 5)
          M.fx.push({ x: f.x, y: LY(f.l, f.x) + f.y, t: 0.25, c: u.s ? '#ff8a6a' : '#7fd0ff', r: u.h ? 0.05 : 0.022 });
        if (f.hp <= 0 && f.h) {
          if (f.s) M.kills++;
          else M.deaths++;
        }
      } else u.x += (u.s ? -1 : 1) * dt * 0.075;
      if (u.s ? u.x < 0.05 : u.x > 0.95) {
        u.hp = 0;
        M.hp[u.s ? 0 : 1] = Math.max(0, M.hp[u.s ? 0 : 1] - (u.h ? 0.35 : 0.12));
      }
    }
    M.u = M.u.filter((u) => u.hp > 0).slice(-90);
    for (const f of M.fx) f.t -= dt;
    M.fx = M.fx.filter((f) => f.t > 0);
    if (M.hp[0] <= 0 || M.hp[1] <= 0) {
      M.over = M.hp[0] <= 0 ? -1 : 1;
    }
    return M.over;
  };
  M.draw = (g, w, h) => {
    g.fillStyle = '#1c3526';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#16402f';
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      g.arc((((i * 97) % 100) / 100) * w, (((i * 61) % 100) / 100) * h, h * (0.04 + (i % 4) * 0.012), 0, 7);
      g.fill();
    }
    g.strokeStyle = '#7b6a46';
    g.lineWidth = h * 0.05;
    for (const l of [0, 1, 2]) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) g[i ? 'lineTo' : 'moveTo']((i / 24) * w, LY(l, i / 24) * h);
      g.stroke();
    }
    g.strokeStyle = '#2f7f97';
    g.lineWidth = h * 0.04;
    g.beginPath();
    g.moveTo(w * 0.56, 0);
    g.quadraticCurveTo(w * 0.42, h * 0.5, w * 0.52, h);
    g.stroke();
    for (const s of [0, 1]) {
      g.fillStyle = s ? '#d9583f' : '#3f8fd9';
      TW.forEach((x, i) => {
        for (const l of i ? [0, 1, 2] : [1])
          if (M.hp[s] > 4 - i * 1.6 || !i) {
            const X = (s ? 1 - x : x) * w,
              Y = LY(l, s ? 1 - x : x) * h,
              r = h * (i ? 0.025 : 0.05);
            g.fillRect(X - r, Y - r * 1.5, r * 2, r * 3);
          }
      });
    }
    for (const u of M.u) {
      const X = u.x * w,
        Y = (LY(u.l, u.x) + u.y) * h,
        r = h * (u.h ? 0.026 : 0.012);
      g.fillStyle = u.s ? (u.h ? '#ffb09c' : '#e87358') : u.h ? '#c4e6ff' : '#66b1ee';
      g.beginPath();
      g.arc(X, Y, r, 0, 7);
      g.fill();
      if (u.h) {
        g.fillStyle = '#10151a';
        g.fillRect(X - r * 1.3, Y - r * 2.1, r * 2.6, h * 0.012);
        g.fillStyle = u.s ? '#ff6b4a' : '#5fe08a';
        g.fillRect(X - r * 1.3, Y - r * 2.1, r * 2.6 * cl(u.hp), h * 0.012);
      }
    }
    for (const f of M.fx) {
      g.globalAlpha = f.t * 3;
      g.strokeStyle = f.c;
      g.lineWidth = h * 0.009;
      g.beginPath();
      g.arc(f.x * w, f.y * h, f.r * h * (2.2 - f.t * 4), 0, 7);
      g.stroke();
      g.globalAlpha = 1;
    }
    g.fillStyle = 'rgba(10,14,18,.78)';
    g.fillRect(w * 0.33, 0, w * 0.34, h * 0.1);
    g.font = `700 ${Math.round(h * 0.062)}px Archivo, Inter, Arial`;
    g.textAlign = 'center';
    g.fillStyle = '#7fc4ff';
    g.fillText(String(M.kills), w * 0.4, h * 0.074);
    g.fillStyle = '#fff';
    g.fillText(`${Math.floor(M.t / 6) + 12}:${String(Math.floor(M.t * 10) % 60).padStart(2, '0')}`, w * 0.5, h * 0.074);
    g.fillStyle = '#ff9a80';
    g.fillText(String(M.deaths), w * 0.6, h * 0.074);
    if (M.over) {
      g.fillStyle = 'rgba(10,14,18,.72)';
      g.fillRect(0, h * 0.36, w, h * 0.28);
      g.fillStyle = M.over > 0 ? '#ffd76a' : '#ff8a6a';
      g.font = `800 ${Math.round(h * 0.17)}px Archivo, Inter, Arial`;
      g.fillText(M.over > 0 ? 'VICTORY' : 'DEFEAT', w / 2, h * 0.56);
    }
  };
  return M;
}

export default function (G) {
  const { env, F } = G,
    { ctx, ui, P, T } = env,
    rec = () => (F().crew ??= { lost: 0, won: 0, d: {} });

  // ---------------------------------------------------------------- the player at the laptop
  let M = match(),
    him = null,
    tex = null,
    g2 = null,
    cv = null,
    drawT = 0,
    pause = 0,
    watching = false;
  const place = () => {
    const free = (x, z) => {
      for (let a = 0; a < 12; a++)
        for (const r of [0.3, 0.8, 1.25]) {
          const o = { x: x + Math.cos(a / 2) * r, z: z + Math.sin(a / 2) * r },
            b = { ...o };
          ctx.pushOut(b, 0, 0.2);
          if (Math.hypot(b.x - o.x, b.z - o.z) > 0.01 || ctx.heightAt(o.x, o.z, 0.2) > 0.12) return false;
        }
      return (
        !ctx.people.some(
          (q) =>
            Math.abs(q.at[1]) < 1 &&
            [q.at, ...(q.path ?? []).map((p) => [p[0], 0, p[1]])].some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.7),
        ) && !ctx.spots.some((s) => Math.abs(s.at[1]) < 1 && Math.hypot(s.at[0] - x, s.at[2] - z) < 1.5)
      );
    };
    const C = [-12.5, 0.5];
    let best = null,
      bd = 1e9;
    for (let x = -26; x < 14; x += 0.7)
      for (let z = 4; z < 34; z += 0.7) {
        const d = Math.hypot(x - C[0], z - C[1]);
        if (d < bd && ctx.ceilAt(x, z, 0) < 30 && free(x, z)) {
          bd = d;
          best = [x, z];
        }
      }
    return best ?? [-12.5, 0.5];
  };
  G.later(async () => {
    await env.rest;
    const [x, z] = place(),
      h = Math.atan2(4 - x, 4 - z),
      s = Math.sin(h),
      c = Math.cos(h),
      w = (a, b) => [x + c * a + s * b, z - s * a + c * b],
      b = new Build(),
      y = 0.02;
    const put = (col, a, yy, bb, ww, hh, dd, r = 0.01) => {
      const [X, Z] = w(a, bb);
      b.rbox(col, X, yy, Z, ww, hh, dd, r, h);
    };
    b.surface('wood');
    put('#c9a877', 0, 0.71, 0.3, 1.05, 0.03, 0.62);
    b.surface('metal');
    for (const a of [-0.46, 0.46]) for (const q of [0.06, 0.54]) put('#30363a', a, y, q, 0.035, 0.69, 0.035, 0.004);
    put('#2b3036', 0, 0.42, -0.42, 0.42, 0.05, 0.42);
    for (const a of [-0.17, 0.17]) for (const q of [-0.59, -0.25]) put('#30363a', a, y, q, 0.03, 0.4, 0.03, 0.004);
    b.surface('fabric');
    put('#b5332e', 0, 0.5, -0.63, 0.42, 0.42, 0.05, 0.02);
    b.surface('plastic');
    put('#1d2024', 0, 0.741, 0.22, 0.38, 0.018, 0.26, 0.006);
    put('#30343a', 0.32, 0.741, 0.2, 0.065, 0.03, 0.11, 0.014);
    put('#1d2024', 0, 0.75, 0.385, 0.38, 0.25, 0.012, 0.005);
    const can = w(-0.38, 0.28);
    b.surface('metal')
      .cyl('#3fb56a', can[0], 0.741, can[1], 0.031, 0.12, 0.031, 28)
      .cyl('#d9482f', ...(([a, q]) => [a, 0.741, q])(w(-0.43, 0.42)), 0.031, 0.12, 0.031, 28);
    const m = b.mesh(painted({}, 0.3));
    ctx.scene.add(m);
    ctx.rbox(...w(0, 0.3), 1.05, 0.62, h, 0, 0.74);
    ctx.rbox(...w(0, -0.45), 0.44, 0.44, h, 0, 0.5);
    cv = document.createElement('canvas');
    cv.width = 320;
    cv.height = 200;
    g2 = cv.getContext('2d');
    M.draw(g2, 320, 200);
    tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const sc = new T.Mesh(new T.PlaneGeometry(0.36, 0.228), new T.MeshBasicMaterial({ map: tex })),
      q = w(0, 0.377);
    sc.position.set(q[0], 0.875, q[1]);
    sc.rotation.y = h + Math.PI;
    ctx.scene.add(sc);
    const seat = w(0, -0.4),
      W0 = WHO.find((q) => q.id === 'nade');
    ctx.person({
      at: [seat[0], 0.02, seat[1]],
      h,
      seat: 0.47,
      pose: 'type',
      look: { like: 'friend', ...W0.face, top: 'hoodie', topC: '#2b2e35', bag: null, tube: false, hands: 'hang' },
      name: 'Yepi, in a ranked match',
      hours: [9, 26],
      bump: 'BRO. I am in a FIGHT.',
      wave: 'Cannot. Two hands.',
      lines: [
        'One more match. Then studio.',
        'My team is asleep. All four. Different countries.',
        'It is not a game. It is spatial planning.',
        'I was winning until I looked up.',
        'They always go top. WHY do they always go top.',
        'Lane Lords is basically urbanism with swords.',
      ],
      talk: () => watch(),
    });
    him = ctx.people.at(-1);
    him.direct = true;
    ctx.hold?.(him);
    env.gather();
    G.nade = him;
  });
  const CALL = [
    [
      'They push the top lane!',
      [
        ['Everybody defend', 0.1],
        ['Trade. Take the bottom', 0.2],
        ['Buy boots', -0.05],
      ],
    ],
    [
      'The river monster is up. Go?',
      [
        ['Go, all five', 0.12],
        ['Bait, then turn', 0.2],
        ['Dance on it', -0.2],
      ],
    ],
    [
      'Their carry is alone in the trees.',
      [
        ['Jump him now', 0.14],
        ['Wait for two more', 0.16],
        ['Say hello in chat', -0.1],
      ],
    ],
    [
      'Your mage has one life left and is typing.',
      [
        ['Mute him, play on', 0.15],
        ['Type back', -0.25],
        ['Send a heart', 0.08],
      ],
    ],
    [
      'Tower or fight?',
      [
        ['Tower. Always tower', 0.2],
        ['Fight. For honour', -0.1],
      ],
    ],
  ];
  async function watch() {
    if (watching) return;
    watching = true;
    const f = him?.body;
    try {
      const st = await env.api.ask('Yepi', M.over ? 'Next one starts now. Sit.' : 'Shh. This one is important.', [
        ['Watch a match', 1],
        ['Did you do the model?', 2],
        ['Leave him to it', 0],
      ]);
      if (st === 2) {
        await env.api.talk(
          'Yepi',
          pick([
            'The model is in the queue. Behind this match.',
            'Mentally, yes.',
            'I have eleven hours. That is seven matches and a model.',
          ]),
        );
        return;
      }
      if (!st) return;
      M = match();
      let call = [...CALL].sort(() => Math.random() - 0.5).slice(0, 3),
        won = false;
      const out = await env.api.play(async (c) => {
        const fr = c.ui.frame({ title: 'Lane Lords, ranked', see: false }),
          big = document.createElement('canvas');
        big.width = 800;
        big.height = 450;
        big.style.cssText =
          'width:auto;height:auto;max-width:100%;max-height:52dvh;aspect-ratio:16/9;margin:0 auto;border-radius:10px;display:block;background:#10151a';
        const g = big.getContext('2d');
        fr.bd.append(big);
        let on = true,
          last = performance.now(),
          gone = false;
        fr.left.then(() => (gone = true));
        const loop = () => {
          if (!on) return;
          const n = performance.now(),
            dt = Math.min(0.05, (n - last) / 1000);
          last = n;
          if (!M.over) M.step(dt * 1.6);
          M.draw(g, 800, 450);
          requestAnimationFrame(loop);
        };
        loop();
        const dock = (s, a) => {
            const ch = a ? ui.choices(a.map(([t, v]) => [t, v])) : null;
            fr.ft.replaceChildren(ui.el('div', { class: 'u-dock', style: 'width:100%' }, ui.el('p', { class: 'u-say' }, s), ch?.el));
            return ch ? Promise.race([ch.picked, fr.left.then(() => null)]) : null;
          },
          nap = (s) => new Promise((r) => setTimeout(r, s * 1000));
        let k = 0;
        for (const [q, a] of call) {
          fr.progress(k++ / 3, `Call ${k} of 3`);
          dock(pick(['He leans in. The keyboard suffers.', '"Okay okay okay okay."', 'He has not blinked since you sat down.']));
          await nap(2.2);
          if (gone) break;
          const v = await dock(`Yepi: ${q}`, a);
          if (v === null) break;
          M.bias += v;
          env.sfx(v > 0.13 ? 'good' : v > 0 ? 'ok' : 'bad');
          dock(v > 0.13 ? '"YES. Yes. That one. You should coach."' : v > 0 ? '"Okay, can work."' : '"Why did I ask."');
          await nap(1.8);
          if (gone) break;
        }
        fr.progress(0.95, 'The last fight');
        won = M.bias > 0.36 && Math.random() < 0.75;
        if (!gone) {
          M.bias = won ? 0.6 : -0.6;
          dock('Everybody is in the middle. Everybody is shouting.');
          for (let i = 0; i < 24 && !M.over && !gone; i++) {
            M.hp[won ? 1 : 0] -= 0.22;
            await nap(0.16);
          }
          M.hp[won ? 1 : 0] = 0;
          M.step(0.01);
          env.sfx(won ? 'perfect' : 'bad');
          await dock(
            won
              ? 'He wins. He looks at you, then at the screen, then at you.'
              : pick([
                  'He loses. "My team," he says. He says it very quietly.',
                  'He loses by one tower. "Best of three," he tells nobody.',
                  'He loses. "Lag," he says. He is on a cable.',
                ]),
            [['Pat his shoulder', 1]],
          );
        }
        on = false;
        fr.close();
        return gone ? null : won;
      });
      pause = 6;
      if (out === null) return;
      const r = rec();
      if (out) {
        r.won++;
        G.count('ladder');
        G.pay({ sanity: 12 });
        chat('Yepi', 'WE WON. LEME CALLED IT. SCREENSHOT.');
      } else {
        r.lost++;
        G.pay({ sanity: 3 });
        if (r.lost % 3 === 0) chat('Yepi', `that is ${r.lost} in a row. new keyboard maybe`);
      }
      env.pass(35, false);
      if (f) env.react(f, out ? 'highfive' : 'angry', out ? 'COACH!' : pick(['One more.', 'It was the boots.', 'I blame the river.']), 2.4);
    } finally {
      watching = false;
      env.save();
    }
  }
  ctx.update((dt) => {
    if (!tex || P.x > 900) return;
    const d = Math.hypot(P.x - him.at[0], P.z - him.at[2]);
    if (d > 14 || Math.abs(P.y) > 3) return;
    if (M.over && (pause -= dt) < 0) {
      M = match();
    }
    if (!M.over && !watching) {
      M.step(dt);
      if (M.hp[0] <= 0.01) pause = 5;
    }
    if ((drawT -= dt) < 0) {
      drawT = d < 5 ? 0.08 : 0.3;
      M.draw(g2, 320, 200);
      tex.needsUpdate = true;
    }
  });

  // ---------------------------------------------------------------- the group chat: it sees everything
  const chat = (who, text) => G.inbox?.('crew', text, { who }),
    others = () => WHO.filter((w) => w.id !== (env.S.who ?? 'leme')).map((w) => w.name),
    me = () => WHO.find((w) => w.id === env.S.who)?.name ?? 'Leme';
  const SAY = {
    fall: [
      'somebody just dropped {m} metres and did not spill the kopi',
      '{me} fell off a building again. 7 out of 10, bad landing',
      'gravity 1, {me} 0. gravity {n}, {me} 0 actually',
    ],
    pond: ['WHO is in the pond', '{me} went swimming. fully dressed. in the pond', 'the turtles have filed a report about {me}'],
    bump: [
      '{me} is throwing hands at the campus centre??',
      'eh {me} stop pushing people, that one is my TA',
      'security is asking who {me} is. i said i do not know him',
    ],
    dance: [
      '{me} is dancing in public again. i am crossing the road',
      'posted. 41 views already',
      'can somebody teach {me} a second dance',
    ],
    reels: ['{me} has been online for {n} reels. pray for him', 'type 1 if {me} is on his phone in the toilet'],
    late: ['why is {me} still awake', 'studio light still on. respect. also go home', 'whoever is awake: maggi at block 57 in 10'],
    train: ['saw {me} on the train talking to an auntie', '{me} took the train. where are you going. WHERE'],
    church: ['proud of {me}. no joke', 'light one for my model also'],
    simei: ['HE WENT TO SIMEI', 'nobody tell {me} what happens next'],
    boil: ['zhang is shouting again. is it hair day', "somebody count zhang's hair"],
    trip: ['yepi fell over NOTHING. i have it on video', 'yepi the floor is flat bro. FLAT'],
    race: ['{t} on the 100? old man strength', 'rematch. now. i had slippers on'],
    meet: [
      'group name changed to "{me} fan club (0 members)"',
      'who is free for prata friday',
      'my model fell. i am at peace',
      'poll: is a door a wall that gave up',
      'somebody took my chair. i know who. i am waiting',
      'i slept 9 hours, ask me anything',
    ],
  };
  const said = {};
  const event = (k, v = {}, gap = 45) => {
    const now = G.stamp() * 1440 + env.S.min;
    if (now - (said[k] ?? -1e9) < gap || Math.random() < 0.25) return;
    said[k] = now;
    const L = SAY[k],
      i = ((rec().d[k] ?? -1) + 1) % L.length;
    rec().d[k] = i;
    const t = L[i].replace(/\{(\w+)\}/g, (_, q) => (q === 'me' ? me() : (v[q] ?? ''))),
      w = pick(others().filter((q) => q !== { boil: 'Zhang', trip: 'Yepi' }[k]));
    setTimeout(() => chat(w, t), 1500 + Math.random() * 2500);
    if (Math.random() < 0.45) {
      const r = pick(others().filter((q) => q !== w));
      setTimeout(
        () =>
          chat(
            r,
            pick([
              'LOL',
              'classic',
              'i was there. it is true',
              'delete this',
              'no way',
              'again??',
              '(sends a sticker of a crying cat)',
              'pics or it did not happen',
            ]),
          ),
        6000 + Math.random() * 3000,
      );
    }
  };
  G.crew = {
    event,
    chat,
    watch,
    get match() {
      return M;
    },
  };
  let n0 = null,
    hi = -1;
  return {
    on(e, a) {
      if (e === 'fall' && a > 2.4) event('fall', { m: a.toFixed(1), n: env.S.falls ?? 1 });
      if (e === 'bump' && Math.random() < 0.4) event('bump', {}, 90);
      if (e === 'dance') event('dance', {}, 120);
    },
    slow() {
      if (him) him.hours = G.yepiOut ? [99, 99] : [9, 26];
      const n = F().n,
        h = G.hour();
      n0 ??= { ...n };
      for (const k of ['pond', 'train', 'church', 'simei', 'boil', 'trip'])
        if ((n[k] ?? 0) > (n0[k] ?? 0)) {
          n0[k] = n[k];
          event(k, {}, 20);
        }
      if ((F().reelsToday ?? 0) > 15) event('reels', { n: F().reelsToday }, 600);
      if (h > 24.6) event('late', {}, 400);
      if (h > 10 && h < 23 && G.stamp() !== hi) {
        hi = G.stamp();
        if (Math.random() < 0.8) G.later(() => event('meet', {}, 200));
      }
    },
  };
}
