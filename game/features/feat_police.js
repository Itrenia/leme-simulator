// Police. Whoever pushes and punches too much gets a visit: first a warning, then a fine, then a run, and in the end a night on a hard bench.
// Nothing here happens at Dunman High, and nothing one does near the scouts counts: nothing can be done to them.
import { show } from './feat_scene.js';
import { pill } from '../places/sports/sports_kit.js';
export const part = { kind: 'feature', order: 110 };
export default function (G) {
  const { env, F } = G,
    { ctx, P } = env,
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    cl = G.R.cl,
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    law = () => (F().law ??= { heat: 0, warned: 0, fines: 0, cells: 0, week: -1 });
  const NAME = 'Officer Lim',
    note = pill();
  let me = null,
    mode = 'off',
    t = 0,
    far = 0,
    still = 0,
    lx = 0,
    lz = 0,
    lastMin = null,
    talking = false,
    gone = 0;
  ctx.person({
    at: [0, -60, 0],
    h: 0,
    hours: [0, 30],
    look: {
      like: 'guard',
      hair: 'crop',
      cap: '#16203a',
      top: 'uniform',
      topC: '#2a3c66',
      bottomC: '#1b2540',
      w: 0.2,
      age: 0.45,
      lanyard: false,
    },
    pose: 'stand',
    name: NAME,
    bump: 'Really? Me also?',
    lines: [],
  });
  me = ctx.people.at(-1);
  me.solid = true;
  env.gather();
  const body = () => me.body,
    away = () => {
      mode = 'off';
      note.off();
      const f = body();
      me.at = [0, -60, 0];
      if (f) {
        f.x = 0;
        f.y = -60;
        f.z = 0;
      }
    };
  /** A free place some metres off, best behind the player. */
  /** Can he walk from x, z to the player in a straight line? */
  const way = (x, z) => {
    const n = Math.ceil(Math.hypot(P.x - x, P.z - z) / 0.45);
    for (let k = 1; k < n - 1; k++) {
      const o = { x: x + ((P.x - x) * k) / n, z: z + ((P.z - z) * k) / n },
        q = { ...o };
      ctx.pushOut(q, P.y, 0.28);
      if (Math.hypot(q.x - o.x, q.z - o.z) > 0.05 || Math.abs(ctx.heightAt(o.x, o.z, P.y + 0.2) - P.y) > 0.35 || ctx.land?.wet?.(o.x, o.z))
        return false;
    }
    return true;
  };
  const near = (r, open) => {
    for (let i = 0; i < 26; i++) {
      const a = env.yaw + Math.PI + (i % 2 ? 1 : -1) * Math.floor(i / 2) * 0.24,
        x = P.x + Math.sin(a) * r,
        z = P.z + Math.cos(a) * r,
        o = { x, z };
      ctx.pushOut(o, P.y, 0.3);
      if (
        Math.hypot(o.x - x, o.z - z) < 0.05 &&
        Math.abs(ctx.heightAt(x, z, P.y + 0.2) - P.y) < 0.3 &&
        !ctx.land?.wet?.(x, z) &&
        (!open || way(x, z))
      )
        return [x, z];
    }
    return null;
  };
  const appear = (r) => {
    const q = near(r, 1) ?? near(r * 0.6, 1) ?? near(4, 1) ?? near(2.4, 1) ?? near(r) ?? near(r * 0.6) ?? near(4);
    if (!q) return false;
    const f = body();
    if (!f) return false;
    f.x = q[0];
    f.y = P.y;
    f.z = q[1];
    f.h = Math.atan2(P.x - f.x, P.z - f.z);
    f.home = null;
    f.rt = 0;
    still = 0;
    return true;
  };
  me.steer = (f, dt) => {
    if (mode === 'off' || talking) {
      me.pose = 'stand';
      return 0;
    }
    if (mode === 'leave') {
      me.pose = 'walk';
      f.x += Math.sin(f.h) * 1.4 * dt;
      f.z += Math.cos(f.h) * 1.4 * dt;
      ctx.pushOut(f, f.y, 0.3);
      return 1.4;
    }
    const dx = P.x - f.x,
      dz = P.z - f.z,
      d = Math.hypot(dx, dz),
      v = mode === 'chase' ? Math.max(5.2, (d > 16 ? 7.5 : 6.9) - t * 0.035) : d > 9 ? 3.4 : 1.7;
    if (f.p) f.p.dash = mode === 'chase' ? 1 : 0;
    if (mode === 'chase' && t < 2.4) {
      me.pose = 'stand';
      return 0;
    }
    me.pose = 'walk';
    if (d < 1) return 0;
    f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 8);
    f.x += Math.sin(f.h) * v * dt;
    f.z += Math.cos(f.h) * v * dt;
    ctx.pushOut(f, f.y, 0.28);
    ctx.pushOut(f, f.y, 0.28);
    f.y += (ctx.heightAt(f.x, f.z, f.y + 0.3) - f.y) * Math.min(1, dt * 10);
    return v;
  };
  const add = (n) => {
    const L = law();
    L.heat = cl(L.heat + n, 0, 100);
    if (mode !== 'off' || L.heat < 34 || P.x > 900 || env.leme.limp) return;
    if (!env.folk.some((f) => f.p && f.o !== me && Math.hypot(f.x - P.x, f.z - P.z) < 18)) return;
    setTimeout(() => {
      if (mode !== 'off' || P.x > 900 || env.mode !== 'walk') return;
      if (appear(17)) {
        mode = 'come';
        t = 0;
        env.sfx('bad');
        G.say(pick(['Somebody called the police. An officer is coming over.', 'You hear a radio. It says your outfit.']), {
          s: 3.5,
          icon: 'people',
        });
      }
    }, 1500);
  };

  async function stop() {
    if (talking || env.mode !== 'walk' || env.busy) return;
    talking = true;
    note.off();
    const L = law(),
      S = env.S,
      ran = mode === 'chase',
      A = env.api;
    P.v = 0;
    const f = body();
    if (f) {
      f.h = Math.atan2(P.x - f.x, P.z - f.z);
      P.h = Math.atan2(f.x - P.x, f.z - P.z);
    }
    try {
      if (ran) {
        await A.ask(NAME, pick(['You run well. Now you sit well.', 'I also did 5x30 in school. Come.']), [['Okay. Okay', 1]]);
        return await cell(true);
      }
      const free = 1 + (ctx.outfit?.warn?.() ?? 0);
      if (L.warned < free) {
        L.warned++;
        const a = await A.ask(NAME, pick(['You are the one pushing people?', 'I have three phone calls about one person. Guess who.']), [
          ['Sorry. It was a hard week', 1],
          ['It is performance art', 2],
          ['Run', 3],
        ]);
        if (a === 3) return run();
        L.heat = a === 1 ? 0 : 12;
        await A.ask(
          NAME,
          a === 1
            ? 'Everybody has a hard week. Use words. This is a warning.'
            : 'My daughter also studies art. She does not push. This is a warning.',
          [['Understood', 1]],
        );
        if (a === 1) G.bless?.(1, 'Said sorry to the police');
        return leave();
      }
      const fine = Math.min(20, 5 + L.fines * 5),
        a = await A.ask(NAME, `You again. This time it costs $${fine}.`, [
          [`Pay $${fine}`, 1, { disabled: S.cash < fine }],
          ['Talk your way out', 2],
          ['Run', 3],
        ]);
      if (a === 1) {
        L.fines++;
        L.heat = 0;
        G.pay({ cash: -fine, why: 'Fine' });
        await A.ask(NAME, 'Thank you. Buy the next person a kopi instead.', [['I will', 1]]);
        return leave();
      }
      if (a === 3) return run();
      const c = await A.ask(NAME, 'I am listening. One sentence.', [
          ['My model fell and I fell with it', 'a'],
          ['Do you know who I am?', 'b'],
          ['I will say sorry to all of them', 'c'],
        ]),
        ok = c === 'c' || (c === 'a' && Math.random() < 0.5) || (S.outfit === 'polo' && c !== 'b');
      if (ok) {
        L.heat = 0;
        await A.ask(NAME, c === 'c' ? 'Good. I will watch you do it.' : 'That is so sad that I believe it. Go.', [['Thank you', 1]]);
        G.pay({ sanity: 2 });
        return leave();
      }
      await A.ask(NAME, c === 'b' ? 'No. But soon we will both know. Come along.' : 'I heard that one on Tuesday. Come along.', [
        ['...', 1],
      ]);
      await cell(false);
    } catch (e) {
      console.error('police:', e);
      away();
    } finally {
      talking = false;
      env.save();
    }
  }
  const leave = () => {
      mode = 'leave';
      gone = 9;
      const f = body();
      if (f) f.h = Math.atan2(f.x - P.x, f.z - P.z);
    },
    run = () => {
      mode = 'chase';
      t = 0;
      far = 0;
      const f = body();
      if (f) f.stop = 0;
      law().heat = 60;
      env.sfx('bad');
      G.count('chase');
      G.say('Go! Sprint, take a lift, or crawl under a table.', 3);
      if (f) env.react(f, 'startled', 'OI! STOP!', 1.1);
    };
  const lost = (why) => {
    away();
    law().heat = 26;
    G.count('escaped');
    env.sfx('perfect');
    G.pay({ sanity: 5 });
    G.crew?.event('bump', {}, 0);
    G.say(why, 3.5);
    env.save();
  };

  // ---------------------------------------------------------------- the cell
  async function cell(ran) {
    away();
    const L = law();
    L.cells++;
    L.heat = 0;
    L.warned = 0;
    const hrs = ran ? 4 : 3;
    let bars = null;
    void bars;
    await show(env, {
      title: 'The holding cell',
      bg: '#23262a',
      from: [2.3, 1.75, 3.6],
      to: [1.5, 1.5, 2.7],
      aim: [-0.3, 0.85, -0.5],
      fov: 44,
      build(q) {
        const b = q.b;
        b.box('#8d9090', 0, -0.1, 0, 9, 0.1, 9)
          .box('#b9beb6', 0, 0, -1.7, 9, 3, 0.15)
          .box('#b2b7af', -2.5, 0, 0, 0.15, 3, 9)
          .box('#7f9a8a', 0, 0.0, -1.61, 9, 1.1, 0.02)
          .box('#7f9a8a', -2.41, 0, 0, 0.02, 1.1, 9)
          .box('#5d6266', -0.5, 0.42, -1.2, 3.4, 0.07, 0.6)
          .box('#4a4f53', -1.9, 0, -1.2, 0.08, 0.42, 0.55)
          .box('#4a4f53', 0.9, 0, -1.2, 0.08, 0.42, 0.55)
          .box('#16181b', 0.6, 2.1, -1.61, 0.8, 0.5, 0.02)
          .box('#9fc3dc', 0.6, 2.12, -1.6, 0.74, 0.44, 0.02);
        for (let i = 0; i < 5; i++) b.cyl('#5d6266', 0.3 + i * 0.15, 2.1, -1.57, 0.012, 0.5, 0.012, 12);
        for (let i = 0; i < 17; i++) b.cyl('#4a4f53', -2.4 + i * 0.16, 0, 1.55, 0.016, 2.9, 0.016, 14);
        b.box('#4a4f53', -1.1, 2.4, 1.55, 2.7, 0.07, 0.05).box('#4a4f53', -1.1, 0.9, 1.55, 2.7, 0.05, 0.05);
        for (let i = 0; i < 14; i++) b.box('#f0eee6', -1.55 + (i % 7) * 0.05 + Math.floor(i / 7) * 0.5, 1.5, -1.6, 0.008, 0.14, 0.005);
        b.cyl('#c9ced0', 2.6, 0, -1.2, 0.17, 0.42, 0.2, 30);
        q.sky('#e9f0f2', '#585c5e', 1.05);
        q.key('#fff6e0', 2, 1.6, 4, 2.4, 4);
        q.me1 = q.add(q.me(), 0.25, -0.33, -1.02, 0.15, 'sit', true);
        q.add(env.person('uncle5'), -1.15, -0.33, -1.02, 0.5, 'sleep', true);
      },
      async play(q) {
        env.sfx('drop');
        q.progress(0.1, `${hrs} hours`);
        if (
          !(await q.say(
            ran
              ? 'The door closes. "Four hours," says the officer. "One extra for the running."'
              : 'The door closes. It is a very honest sound. Three hours.',
            [['Sit down', 1]],
          ))
        )
          return;
        const a = await q.say('An uncle sleeps on the other end of the bench. There is a pencil on the floor.', [
          ['Draw the room in plan', 1],
          ['Ask the uncle what he did', 2],
          ['Think about what you did', 3],
        ]);
        q.progress(0.6, 'Later');
        if (a === 1) {
          const b = env.S.best;
          b.site = Math.min(1, b.site + 0.08);
          await q.say(
            '2.4 by 3.1 metres, one window, no view. The best measured drawing of your week. The officer asks if he can keep it.',
            [['It is yours', 1]],
          );
        } else if (a === 2) {
          q.who[1].pose = 'sit';
          await q.say('"Fed the pigeons," he says. "Eleven years I feed the pigeons." You talk until the light goes.', [['Nod', 1]]);
          G.pay({ sanity: 6 });
        } else if (a === 3) {
          await q.say('You go through all the faces. It takes a while. You will say sorry to at least two of them.', [['Breathe out', 1]]);
          G.bless?.(6, 'Thought about it in the cell');
        }
        q.progress(1, 'The door opens');
        await q.say('"Go," says the officer. "And use words."', [['Back to campus', 1]]);
      },
    });
    await env.fade(() => {
      env.pass(hrs * 60, false);
      G.pay({ cash: -Math.min(10, env.S.cash), why: 'Paperwork' });
      G.pay({ sanity: -6, energy: 6 });
      const q = ctx.places.mrt ?? { x: 0, z: 14 };
      ctx.warp({ x: q.x, y: 0, z: q.z, h: q.h ?? 0 });
    });
    G.count('cell');
    G.note('You', `Spent ${hrs} hours in a cell. The bench was 42 cm high.`);
    G.say(`${env.clock(env.S.min)}. ${hrs} hours and some money lighter. The station is where they let you out.`, 5);
    G.crew?.chat?.(pick(['Winson', 'Chiap', 'Zhang']), 'free Leme. oh wait he is out');
    env.save();
  }

  G.law = {
    law,
    add,
    stop,
    cell,
    get mode() {
      return mode;
    },
    set mode(v) {
      mode = v;
    },
    me,
  };
  return {
    on(e, f) {
      if (e !== 'bump' || P.x > 900) return;
      const p = env.leme.pose;
      if (f?.o === me) {
        law().heat = 60;
        if (mode === 'come') setTimeout(() => stop(), 900);
        return;
      }
      add(p === 'punch' ? 18 : p === 'push' ? 12 : 5);
    },
    day() {
      const L = law();
      L.heat = 0;
      if (L.week !== env.S.week) {
        L.week = env.S.week;
        L.warned = 0;
        L.fines = Math.max(0, L.fines - 1);
      }
      away();
    },
    tick(dt) {
      const L = law(),
        m = env.S.min,
        d0 = lastMin === null || m < lastMin ? 0 : m - lastMin;
      lastMin = m;
      if (mode === 'off') {
        L.heat = Math.max(0, L.heat - d0 * 0.3);
        return;
      }
      const f = body();
      if (!f || P.x > 900) return away();
      if (talking) return;
      t += dt;
      if (mode === 'leave') {
        if ((gone -= dt) < 0) away();
        return;
      }
      const d = Math.hypot(P.x - f.x, P.z - f.z),
        level = Math.abs(P.y - f.y) < 1.3,
        hid = ctx.crouch?.deep;
      still += dt;
      if (Math.hypot(f.x - lx, f.z - lz) > 0.7) {
        still = 0;
        lx = f.x;
        lz = f.z;
      }
      if (mode === 'come') {
        if (d < 1.7 && level && !P.air && !ctx.game && !ctx.hands?.seat && !env.leme.limp) return void stop();
        if (t > 45) return away();
        if ((!level && t % 7 < dt) || still > 2.5) appear(9);
        return;
      }
      // the chase
      note.set(hid ? 'Hidden. Stay down' : `Police ${Math.round(level ? d : d + 20)} m behind`, 'people');
      if (t > 2.4 && d < 1.15 && level && !P.air && !hid) return void stop();
      if (hid && d > 1.2) {
        far += dt * 1.4;
        f.stop = 0.3;
      } else if (d > 20 || !level) far += dt;
      else far = Math.max(0, far - dt * 0.6);
      if (far > 5)
        return lost(
          hid
            ? 'He walks past the table twice. You are furniture.'
            : level
              ? 'You lost him. He holds his side and waves you off.'
              : 'Wrong lift. He is on another floor, asking a poster.',
        );
      if (still > 2.2 && !hid && level && d > 3) appear(Math.min(14, d + 2));
      if (t > 75) lost('He gives up. "Tomorrow," he says, to himself.');
    },
  };
}
