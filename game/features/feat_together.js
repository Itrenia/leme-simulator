// Playing together: friends with the same code see each other on the campus, wave, say the ready phrases and visit each other's room.
// Everybody keeps their own week: time, tasks, money and the people of the campus are not shared. The server is in server/, the messages in together/words.js.
import { keys } from '../play/input.js';
import { drill } from '../play/emotes.js';
import { playerLook } from '../body/people.js';
import { plank } from '../together/plank.js';
import { SAY, POSES, LETTERS, isCode, cleanName, cleanProfile } from '../together/words.js';
export const part = { kind: 'feature', order: 130 };
/** The server. ?server=localhost:5195 takes the one on this computer, and nothing else. */
const LOCAL = new URLSearchParams(globalThis.location?.search ?? '').get('server'),
  SERVER = /^localhost:\d+$/.test(LOCAL ?? '') ? 'ws://' + LOCAL : 'wss://leme-together.jieqiboh.workers.dev';

export default function (G) {
  const { env, F } = G,
    { ctx, ui, P } = env,
    { el } = ui,
    clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    now = () => performance.now(),
    mine = () => (F().mates ??= { name: '' }),
    box = () => (F().box ??= { cups: 0, belt: false }),
    memo = (k, v) => {
      try {
        if (v === undefined) return sessionStorage.getItem(k);
        v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v);
      } catch {
        /* private window */
      }
      return null;
    },
    key = memo('leme-me') ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  memo('leme-me', key);
  const mates = new Map(), // id -> { id, who, o (the entry in ctx.people), q: [[their clock, position], ...], tag }
    spare = [], // entries of who left: used again
    on = {}; // message -> what the boxing (feat_boxing.js) does with it
  let ws = null,
    code = null,
    me = 0,
    state = 'off', // off, joining, on, lost
    tries = 0,
    guest = null, // whose room one stands in, when it is not the own one
    sent = '',
    sentAt = 0,
    told = '',
    fast = false; // in the ring: three times as often
  const cast = (m) => {
    if (ws?.readyState === 1) ws.send(JSON.stringify(m));
  };

  // ---- the others
  const profile = () =>
    cleanProfile({
      name: mine().name,
      fit: env.S.outfit ?? 'leme',
      look: env.S.look,
      room: env.S.room,
      belt: box().belt,
      cups: box().cups,
    });
  const hide = (f) => {
    f.y = -60;
    f.v = 0;
  };
  function dress(m) {
    const look = playerLook(m.who),
      s = JSON.stringify(look) + m.who.belt;
    m.o.name = m.who.name;
    m.tag.textContent = m.who.name;
    if (m.worn === s) return;
    m.worn = s;
    m.o.look = look;
    m.o.belt = m.who.belt;
    const f = m.o.body;
    if (f?.p) {
      // a new body at the next look round
      env.scene.remove(f.p.g);
      f.p.g.traverse((q) => q.geometry?.dispose());
      f.p = null;
    }
  }
  function add({ id, who, p }) {
    drop(id);
    let o = spare.pop();
    if (!o) {
      ctx.person({
        at: [0, -60, 0],
        hours: [0, 99],
        pose: 'stand',
        seat: 0.78,
        crowd: true,
        kid: true,
        direct: false,
        lines: [],
        wave: '',
      });
      o = ctx.people.at(-1); // it keeps its own copy
      o.steer = (f) => {
        f.rt = 0; // what they do comes from them, not from here
        return Math.min(f.v ?? 0, 13);
      };
      env.gather();
    }
    const m = {
      id,
      o,
      who: cleanProfile(who),
      q: [],
      tag: el('b', { class: 'u-name', hidden: true }),
      plank: {},
      off: null,
      lag: 250,
      worn: '',
    };
    o.talk = () => meet(m);
    document.querySelector('.hud:not(#eyes)').prepend(m.tag);
    hide(o.body);
    mates.set(id, m);
    dress(m);
    if (p) m.q.push([0, p]);
    count();
    return m;
  }
  function drop(id) {
    const m = mates.get(id);
    if (!m) return;
    hide(m.o.body);
    m.o.talk = null;
    m.tag.remove();
    spare.push(m.o);
    mates.delete(id);
    if (guest === id) leave();
    count();
  }
  /** One more position. Their clock runs on its own: off = how far ours is ahead, at the best moment so far. */
  function heard(m, p, s) {
    const d = now() - s;
    m.off = m.off === null || Math.abs(d - m.off) > 3000 ? d : Math.min(d, m.off + 1);
    const last = m.q.at(-1);
    if (last && (s <= last[0] || last[0] === 0)) m.q.length = 0;
    else if (last && s - last[0] > 350) m.q.push([s - 200, last[1]]); // stood still until just now
    m.q.push([s, p]);
    if (m.q.length > 12) m.q.shift();
    m.lag += ((p[5] === 'box' ? 95 : 250) + clamp(d - m.off, 0, 150) - m.lag) * 0.1;
  }
  const here = () => !!ctx.myRoom?.inside(P);
  function move(m, dt) {
    const f = m.o.body,
      Q = m.q;
    if (!Q.length) return;
    const t = m.off === null ? 0 : now() - m.off - m.lag;
    while (Q.length > 1 && Q[1][0] <= t) Q.shift();
    const [s0, a] = Q[0],
      b = Q[1]?.[1];
    let x = a[0],
      y = a[1],
      z = a[2],
      h = a[3];
    if (b && Math.hypot(b[0] - x, b[1] - y, b[2] - z) < 9) {
      const k = clamp((t - s0) / (Q[1][0] - s0), 0, 1);
      x += (b[0] - x) * k;
      y += (b[1] - y) * k;
      z += (b[2] - z) * k;
      h += wrap(b[3] - h) * k;
    }
    // somebody in a room is only there for who is in the same room of the same friend
    const at = a[6] & 8 ? a[7] : 0;
    if (at && !(here() && at === (guest ?? me))) return hide(f);
    f.v = b || Q.length > 1 || a[4] === 0 ? a[4] : t - s0 > 900 ? 0 : a[4];
    Object.assign(f, { x, y, z, h, home: null });
    const trains = a[5] === 'dance' && a[8] === '5x30';
    m.o.pose = trains ? 'stand' : a[5];
    const p = f.p;
    m.low = plank(p, m.plank, trains, dt, drill.part === 'loop' ? drill.phase : null);
    if (!p) return;
    p.sit = !!(a[6] & 1);
    p.duck = clamp((p.duck ?? 0) + (a[6] & 2 ? dt : -dt) * 6, 0, 1);
    p.flat = !!(a[6] & 4);
    p.dash = a[6] & 16 ? 1 : 0;
    p.dance = a[8] || p.dance;
    G.boxing?.body(m.id, p, a, dt);
  }
  // ---- what the others see of me
  function tellWhere() {
    if (state !== 'on' || !env.leme?.g) return;
    const t = now(),
      walk = env.mode === 'walk';
    if (t - sentAt < (fast ? 62 : 195)) return;
    let p;
    if (walk) {
      const l = env.leme,
        g = l.g.position,
        inside = here(),
        trains = drill.on && drill.part !== 'up';
      if (guest && !inside) leave();
      const pose = l.limp ? 'fall' : POSES.includes(l.pose) ? l.pose : 'stand';
      p = [
        l.limp ? P.x : g.x,
        l.limp ? P.y : g.y - 0.03,
        l.limp ? P.z : g.z,
        l.g.rotation.y - (l.spin ?? 0),
        ctx.game && !fast ? 0 : P.v,
        trains ? 'dance' : env.busy && pose === 'stand' ? 'phone' : pose,
        (l.sit ? 1 : 0) |
          (l.duck > 0.5 ? 2 : 0) |
          (l.flat ? 4 : 0) |
          (inside ? 8 : 0) |
          (l.dash > 0.5 ? 16 : 0) |
          (l.box?.guard > 0.5 ? 32 : 0),
        inside ? (guest ?? me) : 0,
        trains ? '5x30' : l.pose === 'dance' ? (l.dance ?? 0) : 0,
      ].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
      was = p;
    } else if (was) p = [...was.slice(0, 4), 0, was[6] & 1 ? was[5] : 'phone', ...was.slice(6)]; // in a menu or a mini-game: busy with the phone
    if (!p) return;
    const s = JSON.stringify(p);
    if (s === sent && t - sentAt < 20000) return;
    if (s === sent && !walk) return;
    sent = s;
    sentAt = t;
    cast({ t: 'p', p, s: Math.round(t) });
  }
  let was = null;
  setInterval(tellWhere, 31);
  setInterval(() => state === 'on' && ws?.readyState === 1 && ws.send('ping'), 25000);

  // ---- the line
  function join(c, make) {
    quit(true);
    code = c;
    tries = 0;
    state = 'joining';
    memo('leme-code', c);
    return dial(make);
  }
  const WHY = {
    empty: 'Nobody is there with this code. Check it, or make a new one.',
    full: 'This campus is full: 12 is the most.',
    'opened somewhere else': 'You joined from another window, so this one left.',
  };
  function dial(make) {
    return new Promise((done) => {
      const w = new WebSocket(`${SERVER}/${code}${make ? '?make' : ''}`);
      ws = w;
      const slow = setTimeout(() => w.close(), 9000);
      w.onopen = () => cast({ t: 'hi', key, who: (told = JSON.stringify(profile())) && JSON.parse(told) });
      w.onmessage = (e) => {
        if (w !== ws || e.data === 'pong') return;
        let m;
        try {
          m = JSON.parse(e.data);
        } catch {
          return;
        }
        if (m.t === 'you') {
          clearTimeout(slow);
          for (const id of [...mates.keys()]) drop(id);
          me = m.id;
          state = 'on';
          tries = 0;
          sent = '';
          m.all.forEach(add);
          count();
          done(null);
        } else if (m.t === 'in') {
          add(m);
          env.toast(`${mates.get(m.id).who.name} is here`, 3);
          env.sfx('note');
          sent = ''; // so that they know where I am
        } else if (m.t === 'out') {
          const q = mates.get(m.id);
          if (q) env.toast(`${q.who.name} left`, 2.5);
          drop(m.id);
        } else if (m.t === 'who') {
          const q = mates.get(m.id);
          if (!q) return;
          q.who = cleanProfile(m.who);
          dress(q);
          if (guest === m.id) ctx.myRoom.draw(q.who.room, q.who.cups);
        } else if (m.t === 'p') {
          const q = mates.get(m.id);
          if (q) heard(q, m.p, m.s);
        } else if (m.t === 'say') {
          const q = mates.get(m.id);
          if (q && SAY[m.n]) said(q, SAY[m.n]);
        } else on[m.t]?.(m);
      };
      w.onclose = (e) => {
        clearTimeout(slow);
        if (w !== ws) return done('off');
        const why = WHY[e.reason];
        if (why || !code) {
          end();
          return done(why ?? 'off');
        }
        // the line broke: try again, slower each time. The game goes on alone meanwhile
        if (state === 'on') env.toast('Lost the others. Trying to get back.', 3);
        for (const id of [...mates.keys()]) drop(id);
        on.lost?.();
        state = state === 'joining' && !tries ? 'joining' : 'lost';
        count();
        if (++tries > 8) {
          end();
          env.toast('Could not get back to the others. You play alone now.', 5);
          return done('The others cannot be reached right now. Try again later.');
        }
        if (tries === 1 && state === 'joining') {
          end();
          return done('The others cannot be reached right now. Check your connection, or try again later.');
        }
        setTimeout(() => w === ws && code && dial(true).then(done), Math.min(1000 * 2 ** (tries - 1), 15000));
      };
    });
  }
  function end() {
    code = null;
    state = 'off';
    memo('leme-code', null);
    for (const id of [...mates.keys()]) drop(id);
    on.lost?.();
    count();
  }
  function quit(quiet) {
    const w = ws;
    ws = null;
    if (code) end();
    w?.close();
    if (!quiet) env.toast('You play alone again.', 2.5);
  }

  // ---- talking: ready phrases only
  function said(m, text) {
    const f = m.o.body;
    if (!f.p || Math.hypot(f.x - P.x, f.z - P.z) > 30) return env.toast(`${m.who.name}: ${text}`, 3.5);
    f.says = { text, t: 3.6 };
  }
  let mySay = null;
  const say = (n) => {
    cast({ t: 'say', n });
    G.count('mates-say');
    mySay = { text: SAY[n], t: 2.6 };
    env.sfx('tick');
  };

  // ---- rooms
  function leave() {
    if (guest === null) return;
    guest = ctx.guest = null;
    ctx.myRoom?.draw(env.S.room, box().cups);
    env.pic.contacts();
  }
  ctx.leaveGuest = leave;
  async function visit(id) {
    G.count('mates-visit');
    const m = mates.get(id),
      q = ctx.places.wake;
    if (id !== me && !m) return;
    if (!ctx.myRoom || !q) return env.toast('The rooms are still being built. Try again in a moment.');
    await env.fade(() => {
      if (id === me) leave();
      else {
        guest = ctx.guest = id;
        ctx.myRoom.draw(m.who.room, m.who.cups);
      }
      ctx.warp(q);
      env.pic.contacts();
    });
    env.toast(id === me ? 'Your room' : `${m.who.name}'s room`, 2.5);
  }
  /** Next to a friend. In their room when they are in one. */
  async function goTo(id) {
    const m = mates.get(id),
      a = m?.q.at(-1)?.[1];
    if (!a) return env.toast('They are not on the campus yet.');
    if (a[6] & 8) return visit(a[7]);
    for (let i = 0; i < 12; i++) {
      const d = a[3] + 0.5 + i * 0.52,
        q = { x: a[0] + Math.sin(d) * 1.3, y: a[1], z: a[2] + Math.cos(d) * 1.3 },
        o = { x: q.x, z: q.z };
      ctx.pushOut(o, q.y, 0.3);
      if (Math.hypot(o.x - q.x, o.z - q.z) > 0.05 || Math.abs(ctx.heightAt(q.x, q.z, q.y + 0.3) - q.y) > 0.5) continue;
      await env.fade(() => ctx.warp({ ...q, h: Math.atan2(a[0] - q.x, a[2] - q.z) }));
      return;
    }
    env.toast('No room next to them. Ask them to step outside.');
  }

  // ---- screens
  const chips = (close) =>
      el(
        'div',
        { class: 'u-say' },
        SAY.map((t, n) => ui.button(t, { on: () => (close(), say(n)) })),
      ),
    rows = (close) =>
      [...mates.values()].map((m) =>
        ui.row(m.who.name, {
          lead: 'people',
          sub: m.who.belt ? 'Boxing champion' : 'Go there, or visit the room',
          end: 'next',
          on: () => close(m.id),
        }),
      );
  async function meet(m) {
    let s;
    const r = await env.board({
      title: m.who.name,
      sub: m.who.belt ? 'Boxing champion' : null,
      place: 'dock',
      body: [chips((v) => s.close(v ?? null))],
      foot: [ui.button(`${m.who.name}'s room`, { value: 'room' }), here() && guest ? null : ui.button('Go there', { value: 'go' })].filter(
        Boolean,
      ),
      open: (q) => (s = q),
    });
    if (r === 'room') await visit(m.id);
    if (r === 'go') await goTo(m.id);
  }
  const link = () => `${location.origin}${location.pathname}?join=${code}${LOCAL ? '&server=' + LOCAL : ''}`;
  async function share() {
    const o = { title: 'Leme Simulator', text: `Play with me. Code ${code}`, url: link() };
    try {
      if (ui.touch && navigator.share) return await navigator.share(o);
      await navigator.clipboard.writeText(o.url);
      env.toast('Link copied. Send it to your friends.', 3);
    } catch (e) {
      if (e?.name !== 'AbortError') env.toast(`The code is ${code}`, 6);
    }
  }
  const field = (label, o) => {
    const i = el('input', { class: 'u-in', type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': label, ...o });
    i.addEventListener('keydown', (e) => e.stopPropagation());
    return el('label', { class: 'u-field' }, el('span', {}, label), i);
  };
  async function sheet(given) {
    if (state === 'on') {
      let s;
      const r = await env.board({
        title: 'Playing together',
        sub: mates.size ? `${mates.size + 1} on this campus` : 'Nobody else is here yet',
        body: [
          el('p', { class: 'u-join' }, el('b', {}, code), ui.button(ui.touch ? 'Send the link' : 'Copy the link', { on: share })),
          mates.size
            ? chips((v) => s.close(v ?? null))
            : el('p', {}, 'Send the link to your friends. Each of you keeps your own week, and you see each other on the campus.'),
          ui.list([
            ...rows((id) => s.close('m' + id)),
            ui.row('Boxing ring', { lead: 'punch', sub: G.boxing?.sub() ?? '', end: 'next', on: () => s.close('ring') }),
            ...(guest ? [ui.row('My own room', { lead: 'home', end: 'next', on: () => s.close('own') })] : []),
          ]),
        ],
        foot: [ui.button('Leave the others', { value: 'quit' }), ui.button('Back to campus', { kind: 'main', value: 'ok' })],
        open: (q) => (s = q),
      });
      if (r === 'quit') return quit();
      if (r === 'ring') return G.boxing?.go();
      if (r === 'own') return visit(me);
      if (r?.[0] === 'm' && mates.has(+r.slice(1))) return meet(mates.get(+r.slice(1)));
      return;
    }
    if (state === 'lost') {
      if (
        (await env.board({
          title: 'Lost the others',
          text: 'The game is trying to get back to them.',
          foot: [ui.button('Play alone', { value: 'quit' }), ui.button('Keep trying', { kind: 'main', value: 'ok' })],
        })) === 'quit'
      )
        quit();
      return;
    }
    const name = field('Your name', { maxlength: 12, value: mine().name, placeholder: 'Leme' }),
      cd = field('Code from a friend', { maxlength: 6, value: given ?? '', placeholder: 'ABC234', autocapitalize: 'characters' }),
      nameOf = () => name.querySelector('input').value,
      r = await env.board({
        title: 'Play together',
        sub: 'Up to 12 friends on one campus',
        body: [
          name,
          cd,
          el(
            'p',
            {},
            'Everybody with the same code sees each other, can visit rooms and box for the belt. There is no chat, only ready phrases. Use a nickname.',
          ),
        ],
        foot: given
          ? [ui.button('Play alone', { value: 'ok' }), ui.button('Join', { kind: 'main', value: 'join' })]
          : [ui.button('Join with the code', { value: 'join' }), ui.button('Make a new code', { kind: 'main', value: 'make' })],
      });
    if (r !== 'make' && r !== 'join') return;
    const n = cleanName(nameOf());
    if (nameOf().trim() && !n) {
      env.toast('Pick another name, please.');
      return sheet(given);
    }
    mine().name = n;
    env.save();
    let c = cd.querySelector('input').value.trim().toUpperCase();
    if (r === 'make') c = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => LETTERS[b % LETTERS.length]).join('');
    if (!isCode(c)) {
      env.toast('A code has six letters and numbers.');
      return sheet(given);
    }
    env.toast('Calling the others', 2);
    const why = await join(c, r === 'make');
    if (why) {
      env.toast(why, 5);
      return;
    }
    env.sfx('good');
    if (r === 'make') return sheet();
    env.toast(mates.size ? `You are in. ${mates.size + 1} on this campus.` : 'You are in.', 3);
  }
  // ---- the button next to the map, the names over the heads
  const btn = ui.iconButton('people', 'Play together', { id: 'matesB', on: () => open() }),
    num = el('b', {});
  btn.append(num);
  btn.hidden = true;
  document.querySelector('#mapw').append(btn);
  const open = async () => {
    if (env.busy || env.mode !== 'walk' || ctx.game) return;
    await sheet();
  };
  function count() {
    btn.hidden = state === 'off';
    num.textContent = state === 'on' ? String(mates.size + 1) : '...';
  }
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || env.mode !== 'walk' || /INPUT/.test(e.target?.tagName))
      return;
    if (state === 'off') return;
    e.preventDefault();
    keys.clear();
    open();
  });
  const mySign = el('b', { class: 'u-name', data: { say: 1 }, hidden: true });
  document.querySelector('.hud:not(#eyes)').prepend(mySign);
  const v = new env.T.Vector3();
  function label(n, x, y, z, far) {
    v.set(x, y, z);
    const d = v.distanceTo(env.camera.position);
    v.project(env.camera);
    const ok = env.mode === 'walk' && d < far && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    if (n.hidden === ok) n.hidden = !ok;
    if (ok)
      n.style.translate = `calc(${((v.x / 2 + 0.5) * innerWidth).toFixed(1)}px - 50%) calc(${((0.5 - v.y / 2) * innerHeight).toFixed(1)}px - 100%)`;
  }
  function names(dt) {
    for (const m of mates.values()) {
      const f = m.o.body,
        q = f.says;
      if (q && (q.t -= dt) < 0) f.says = null;
      const text = f.says?.text ?? m.who.name;
      if (m.tag.textContent !== text) {
        m.tag.textContent = text;
        m.tag.dataset.say = f.says ? 1 : 0;
      }
      if (!f.p || (G.boxing?.foe() === m.id && !f.says)) {
        if (!m.tag.hidden) m.tag.hidden = true;
      } else label(m.tag, f.x, f.y + (f.p.sit ? 1.5 : f.p.flat || m.low ? 0.7 : 1.98), f.z, 34);
    }
    if (mySay) {
      if ((mySay.t -= dt) < 0) {
        mySay = null;
        mySign.hidden = true;
      } else {
        if (mySign.textContent !== mySay.text) mySign.textContent = mySay.text;
        label(mySign, P.x, P.y + 2, P.z, 60);
      }
    }
  }

  G.together = {
    sheet,
    sub: () =>
      state === 'on' ? `Code ${code}, ${mates.size + 1} here` : state === 'off' ? 'Friends, their rooms, boxing' : 'Trying to get back',
    mates,
    on,
    cast,
    visit,
    get id() {
      return state === 'on' ? me : 0;
    },
    get live() {
      return state === 'on';
    },
    set fast(v) {
      fast = v;
      sentAt = 0;
    },
    nameOf: (id) => (id === me ? mine().name || 'You' : (mates.get(id)?.who.name ?? 'Somebody')),
    /** For tests. */ join,
    quit,
    get state() {
      return { state, code, me, guest };
    },
  };
  // a link from a friend, or the page was loaded again
  {
    const q = new URL(location.href),
      c = (q.searchParams.get('join') ?? '').toUpperCase(),
      old = memo('leme-code');
    if (q.searchParams.has('join')) {
      q.searchParams.delete('join');
      history.replaceState(null, '', q);
    }
    if (isCode(c) && c !== old) G.later(() => sheet(c), true);
    else if (isCode(old ?? '')) G.later(() => void join(old, true).then((why) => why && env.toast(why, 4)), true);
  }
  return {
    frame(dt) {
      for (const m of mates.values()) move(m, dt);
      names(dt);
    },
    slow() {
      if (state !== 'on') return;
      const s = JSON.stringify(profile());
      if (s !== told) cast({ t: 'hi', key, who: JSON.parse((told = s)) });
    },
  };
}
