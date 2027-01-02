// The phone: home screen, messages that react, notes, wallet, stickers; it also opens the camera, the map, the jobs and Reelz (reels.js). Looks: "the phone, inside" in ui.css.
import { MSG, THREADS } from './feat_talk.js';
import { FOLK } from './feat_folk.js';
export const part = { kind: 'feature', order: 60 };
export default function (G) {
  const { env, F, stamp, hour } = G,
    { ui, ctx } = env,
    { el, icon, row, list, button, iconButton } = ui,
    B = () => document.getElementById('phoneB');
  let up = null,
    next = null,
    gap = 0,
    lastAt = -99;
  const name = (t) => THREADS[t]?.[0] ?? G.friends?.name(t) ?? t,
    pic = (t) => (THREADS[t] ? tile(icon(THREADS[t][1])) : el('b', { class: 'u-friend' }, G.friends.letters(t))),
    tile = (n) => {
      const t = ui.tile('');
      t.append(n);
      return t;
    };
  const unread = () => Object.values(F().msg.unread).reduce((a, b) => a + b, 0),
    badge = () => {
      const n = unread(),
        b = B();
      if (!b) return;
      b.dataset.n = n > 9 ? '9+' : n;
      b.toggleAttribute('data-new', n > 0);
      b.setAttribute('aria-label', n ? `Your phone, ${n} new ${n === 1 ? 'message' : 'messages'}` : 'Your phone');
    };
  const put = (t, text, o = {}) => {
    const M = F().msg,
      L = (M.th[t] ??= []);
    L.push({ t: text, me: o.me ? 1 : 0, w: o.who, d: env.S.day, m: Math.round(env.S.min) });
    if (L.length > 40) L.splice(0, L.length - 40);
    if (!o.me && !(up?.at === 't:' + t)) M.unread[t] = (M.unread[t] ?? 0) + 1;
    badge();
    up?.again(t);
  };
  /** A message comes in: also used by friends, jobs and the weather. */
  const inbox = (t, text, o = {}) => {
    put(t, text, o);
    if (!up && !env.titleOn) {
      const s = `${o.who ?? name(t)}: ${text}`.replace(/^([^:]+): \1: /, '$1: '),
        short = s.length > 84 ? s.slice(0, s.lastIndexOf(' ', 80)) + ' ...' : s;
      G.tell(
        () => {
          const n = unread();
          navigatorBuzz();
          return n > 1 && short.length < 70 ? `${short} (+${n - 1})` : short;
        },
        { s: 5, icon: 'chat', key: 'sms', sound: 'ok', ok: () => unread() > 0 },
      );
    }
  };
  G.inbox = inbox;
  const navigatorBuzz = () => ui.touch && navigator.vibrate?.(30);

  // ---- which message comes next
  const C = () => {
    const S = env.S,
      f = F();
    return {
      S,
      F: f,
      h: hour(),
      day: S.day,
      owed: G.owed(),
      rain: G.weather?.fall ?? 0,
      soon: G.weather?.soon() ?? false,
      lv: (id) => (f.fr[id]?.met ? G.friends.lv(id) : 0),
      did: (k) => !!S.done[k],
      b: S.best,
    };
  };
  function look() {
    const f = F(),
      M = f.msg,
      now = env.S.min + env.S.day * 1440;
    if (now < lastAt) lastAt = -99;
    if (now - lastAt < 22 || G.pop.calm < G.pop.GAP) return;
    /* one that nobody asked for at a time */ const c = C();
    for (const m of MSG) {
      const seen = M.seen[m.id];
      if (seen !== undefined && (m.once !== 'day' || seen === stamp())) continue;
      let ok = false;
      try {
        ok = m.when(c);
      } catch {
        /* not yet */
      }
      if (!ok) continue;
      if (M.open[m.from]) continue;
      M.seen[m.id] = m.once === 'ever' ? 'ever' : stamp();
      M.open[m.from] = { id: m.id, day: stamp() };
      lastAt = now;
      inbox(m.from, m.text, { who: m.who });
      return;
    }
  }
  function answer(t, i) {
    const M = F().msg,
      m = MSG.find((q) => q.id === M.open[t]?.id),
      a = m?.a[i];
    delete M.open[t];
    if (!a) return;
    put(t, a[0], { me: true });
    env.sfx('tick');
    let back = a[1];
    const E = {
      fx: (o) => G.pay(o),
      love: (n) => {
        const s = env.S.stef;
        if (s) s.love = G.R.cl(s.love + n, 0, 100);
      },
      pts: (id, n) => {
        if (F().fr[id]?.met || id === 'darren') {
          G.friends.rec(id).met ||= stamp();
          G.friends.pts(id, n);
        }
      },
      set: (k, v) => {
        F()[k] = v;
      },
      min: (n) => env.pass(n, false),
      site: (n) => {
        const b = env.S.best;
        b.site = Math.min(1, b.site + n);
      },
      back: (s) => (back = s),
    };
    try {
      a[2]?.(E, C());
    } catch (e) {
      console.error('message:', e);
    }
    env.pass(1, false);
    G.count('sms');
    if (back)
      setTimeout(() => {
        put(t, back, { who: m.who && !/^[A-Z][\w ]+: /.test(back) ? m.who : undefined });
        if (up?.at === 't:' + t) env.sfx('ok');
        env.save();
      }, 900);
    env.save();
  }

  // ---- the thing in the hand
  function open() {
    return new Promise((done) => {
      const H = document.getElementById('mg'),
        page = el('div', { class: 'os-page' }),
        bar = el('header', { class: 'os-bar' }),
        back = iconButton('back', 'Back', { on: () => go(stack.length > 1 ? stack.at(-2) : 'home', true) }),
        nav = el(
          'nav',
          { class: 'os-nav' },
          back,
          iconButton('home', 'Home screen', { on: () => go('home') }),
          iconButton('close', 'Put the phone away', { on: () => shut() }),
        ),
        scr = el('div', { class: 'scr os' }, bar, page, nav),
        box = el('section', { class: 'u-phone', data: { os: 1 }, role: 'dialog', 'aria-label': 'Your phone' }, scr);
      let stack = [],
        over = false;
      const shut = (n = null) => {
          if (over) return;
          over = true;
          next = n;
          removeEventListener('keydown', kd, true);
          up = null;
          if (G.weather) G.weather.live = false;
          H.hidden = true;
          H.replaceChildren();
          badge();
          env.save();
          done();
        },
        kd = (e) => {
          if (e.code === 'Escape' || e.code === 'KeyR') {
            e.preventDefault();
            e.stopPropagation();
            if (e.repeat) return;
            stack.length > 1 && e.code === 'Escape' ? back.click() : shut();
          }
        };
      addEventListener('keydown', kd, true);
      const go = (at, isBack) => {
        if (isBack) stack.pop();
        else if (at === 'home') stack = ['home'];
        else if (stack.at(-1) !== at) stack.push(at);
        if (!stack.length) stack = ['home'];
        at = stack.at(-1);
        up.at = at;
        if (G.weather) G.weather.live = at === 'sky';
        back.disabled = stack.length < 2;
        box.dataset.at = at.split(':')[0];
        bar.replaceChildren(
          el('b', {}, env.clock(env.S.min)),
          el('span', {}, ''),
          el('b', {}, `${Math.round(env.S.energy)}%`),
          icon('battery'),
        );
        const [k, arg] = at.split(':'),
          P = PAGES[k](arg);
        page.replaceChildren(
          ...[
            P.title ? el('div', { class: 'os-title' }, el('h2', {}, P.title), P.sub ? el('small', {}, P.sub) : null) : null,
            ...[].concat(P.body),
            P.foot ? el('div', { class: 'os-foot' }, P.foot) : null,
          ].filter(Boolean),
        );
        page.scrollTop = P.end ? 1e6 : 0;
        if (P.end) requestAnimationFrame(() => (page.scrollTop = 1e6));
        if (!isBack) env.sfx('tick');
      };
      const wait = (f) => {
        shut(f);
      };
      const PAGES = {
        app: (id) => G.apps.find((a) => a.id === id).page((again) => go('app:' + id, again), wait),
        home() {
          const S = env.S,
            W = G.weather?.words(),
            n = unread(),
            apps = [
              ['chat', 'Messages', () => go('chats'), n],
              ['play', 'Reelz', () => shut('reelz')],
              ['camera', 'Camera', () => wait(() => G.photo?.open())],
              ['map', 'Map', () => wait(() => env.bigMap())],
              ['wallet', 'Wallet', () => go('wallet')],
              ['note', 'Notes', () => go('notes')],
              ['work', 'Jobs', () => go('jobs'), F().shift ? '!' : 0],
              ['star', 'Stickers', () => go('stars')],
              ...(G.apps ?? []).map((a) => [a.icon, a.name, () => go('app:' + a.id), a.badge?.() ?? 0]),
            ].filter(Boolean);
          return {
            body: [
              el(
                'div',
                { class: 'os-clock' },
                el('b', {}, env.clock(S.min).replace(/ .m$/, '')),
                el('span', {}, `${env.WEEK[S.day][0]}, week ${S.week}`),
                F().title ? ui.tag(F().title, 'star') : null,
              ),
              list(
                [
                  W ? row(W.t, { sub: W.s, lead: W.i, end: 'next', on: () => go('sky') }) : null,
                  row(env.nextTask().t, { sub: env.nextTask().s, lead: 'here', end: 'next', on: () => wait(() => env.bigMap()) }),
                ].filter(Boolean),
              ),
              el(
                'div',
                { class: 'os-apps' },
                apps.map(([i, t, on, b]) =>
                  el(
                    'button',
                    { type: 'button', onclick: on, 'aria-label': b ? `${t}, ${b} new` : t },
                    el('i', {}, icon(i), b ? el('u', {}, String(b)) : null),
                    el('span', {}, t),
                  ),
                ),
              ),
            ],
          };
        },
        chats() {
          const M = F().msg,
            last = (t) => M.th[t]?.at(-1),
            all = [
              ...Object.keys(THREADS),
              ...FOLK.map((d) => d.id).filter((id) => id !== 'darren' && F().fr[id]?.met && G.friends.lv(id) >= 2),
            ]
              .filter((t) => last(t) || !THREADS[t])
              .sort((a, b) =>
                ((q) => q(b) - q(a))((t) => {
                  const l = last(t);
                  return l ? (M.unread[t] ? 1e6 : 0) + l.d * 1440 + l.m : -1;
                }),
              );
          return {
            title: 'Messages',
            body: all.length
              ? list(
                  all.map((t) => {
                    const l = last(t),
                      s = l ? `${l.me ? 'You: ' : l.w ? l.w + ': ' : ''}${l.t}` : 'Say something';
                    return row(name(t), {
                      sub: s.length > 62 ? s.slice(0, 60) + ' ...' : s,
                      lead: pic(t),
                      end: M.unread[t] ? el('b', { class: 'os-n' }, String(M.unread[t])) : 'next',
                      on: () => go('t:' + t),
                    });
                  }),
                )
              : ui.card('Quiet', 'Nobody has written yet. Enjoy it. It is Monday.'),
          };
        },
        t(t) {
          const M = F().msg,
            L = M.th[t] ?? [],
            m = MSG.find((q) => q.id === M.open[t]?.id);
          delete M.unread[t];
          badge();
          let day = -1;
          const DAYS = env.WEEK.map((q) => q[0]),
            out = [];
          for (const q of L.slice(-24)) {
            if (q.d !== day) {
              day = q.d;
              out.push(el('small', { class: 'os-day' }, DAYS[q.d] ?? ''));
            }
            out.push(
              el(
                'p',
                { class: 'os-b', data: { me: q.me } },
                q.w ? el('b', {}, q.w) : null,
                el('span', {}, q.t),
                el('small', {}, env.clock(q.m)),
              ),
            );
          }
          const f = !THREADS[t] || t === 'stef' || t === 'room';
          return {
            title: name(t),
            sub: THREADS[t] ? (t === 'group' ? '7 people, 1 ruler' : t === 'crew' ? '6 people, 0 plans' : null) : G.friends.by[t].job,
            body: el('div', { class: 'os-chat' }, out),
            end: true,
            foot: m
              ? m.a.map((a, i) =>
                  button(a[0], {
                    on: () => {
                      answer(t, i);
                      go('t:' + t);
                    },
                  }),
                )
              : f
                ? [
                    button('Where are you?', {
                      icon: 'here',
                      on: () => {
                        ask(t);
                        go('t:' + t);
                      },
                    }),
                  ]
                : null,
          };
        },
        wallet() {
          const S = env.S,
            f = F(),
            left = ['laser', 'build', 'print'].filter((k) => !S.best[{ laser: 'laser', build: 'model', print: 'panels' }[k]]),
            need = left.reduce((a, k) => a + G.R.cost(S, k), 0),
            bag = [];
          if (f.umb.have) bag.push(row('Umbrella', { still: true, lead: 'umbrella', sub: 'It opens by itself in the rain' }));
          else if (f.umb.at) bag.push(row('No umbrella', { still: true, lead: 'umbrella', sub: `You left it: ${f.umb.where}` }));
          else if (f.umb.lent)
            bag.push(row('No umbrella', { still: true, lead: 'umbrella', sub: `${G.friends.name(f.umb.lent.id)} has it until tomorrow` }));
          for (const k in f.carry)
            if (f.carry[k])
              bag.push(
                row({ plates: 'Laser cut plates', model: 'Your model', panels: 'A1 panels in a tube' }[k], {
                  still: true,
                  lead: 'hand',
                  sub: f.carry[k].w > 0.05 ? `${Math.round(f.carry[k].w * 100)}% wet` : 'Dry. Take it to the studio',
                }),
              );
          return {
            title: 'Wallet',
            body: [
              el(
                'div',
                { class: 'os-clock' },
                el('b', {}, '$' + env.money(S.cash)),
                el(
                  'span',
                  {},
                  need > S.cash
                    ? `This week still needs about $${need} of material. You are short.`
                    : need
                      ? `This week still needs about $${need} of material`
                      : 'All material for this week is bought',
                ),
              ),
              bag.length ? list(bag) : null,
              ui.card('Lately'),
              list(
                (f.led ?? [])
                  .slice(0, 9)
                  .map((q) => row(q.t, { still: true, end: el('b', {}, `${q.c > 0 ? '+' : '\u2212'}$${env.money(Math.abs(q.c))}`) }))
                  .concat(f.led?.length ? [] : [row('Nothing yet', { still: true })]),
              ),
            ].filter(Boolean),
          };
        },
        notes() {
          const f = F(),
            S = env.S,
            L = f.log.filter((q) => q.w === S.week && q.h);
          return {
            title: 'Notes',
            sub: 'What people told you, and how you slept',
            body: [
              L.length
                ? list(
                    L.map((q) =>
                      row(env.WEEK[q.d][0], { still: true, lead: 'bed', sub: `${q.done} of ${q.of} done`, end: el('b', {}, `${q.h} h`) }),
                    ),
                  )
                : null,
              f.notes.length
                ? list(f.notes.slice(0, 40).map((q) => row(q.w, { still: true, sub: q.t, lead: 'note' })))
                : ui.card('Empty', 'Talk to people. The things they tell you end up here, and some of them matter later.'),
            ].filter(Boolean),
          };
        },
        jobs() {
          return G.jobs?.page(() => go('jobs', false), wait) ?? { title: 'Jobs', body: ui.card('Nothing today', 'Come back tomorrow.') };
        },
        sky() {
          const W = G.weather;
          return {
            title: 'Weather',
            sub: `${W.words().t}. ${W.words().s}`,
            body: [
              W.list(() => go('sky')),
              ui.el('p', { class: 'os-hint' }, 'Auto lets the week decide. Anything else stays until you change it back.'),
            ],
          };
        },
        stars() {
          const f = F(),
            n = Object.keys(f.st).length;
          return {
            title: 'Stickers',
            sub: `${n} of ${G.stickers.length}. Tap one to wear it as a title`,
            body: list(
              G.stickers
                .slice()
                .sort((a, b) => (f.st[b.id] ? 1 : 0) - (f.st[a.id] ? 1 : 0))
                .map((s) =>
                  row(f.st[s.id] ? s.name : 'Not yet', {
                    sub: s.how,
                    lead: f.st[s.id] ? tile(icon('star')) : 'star',
                    disabled: !f.st[s.id],
                    pressed: f.title === s.name,
                    on: () => {
                      f.title = f.title === s.name ? '' : s.name;
                      go('stars');
                    },
                  }),
                ),
            ),
          };
        },
      };
      up = {
        at: 'home',
        go,
        again: (t) => {
          if (up?.at === 't:' + t) go('t:' + t);
          else if (up?.at === 'chats') go('chats');
        },
      };
      H.dataset.scrim = 1;
      H.replaceChildren(box);
      H.hidden = false;
      G.hooks.on('phone');
      go('home');
      const M = F().msg.unread,
        k = Object.keys(M).filter((t) => M[t]);
      if (k.length === 1 && F().n.phone > 1) go('t:' + k[0]);
    });
  }
  function ask(t) {
    put(t, 'Where are you?', { me: true });
    const q =
      t === 'stef'
        ? (() => {
            const o = ctx.people.find((p) => p.name === 'Stef'),
              b = o?.body;
            return b && b.y > -9 ? { x: b.x, y: b.y, z: b.z } : null;
          })()
        : G.friends.find(t === 'room' ? 'darren' : t);
    setTimeout(() => {
      if (q) {
        const w = env.where(q)?.t ?? 'outside';
        put(t, `${w}. ${G.R.pick(['Come.', 'Bring food.', 'Look for the tired person.', 'I wave.'])}`);
        env.setPin({ ...q, name: name(t), sub: w });
      } else put(t, G.R.pick(['Not on campus. Tomorrow.', 'Sleeping. This is an automatic reply. From me. Asleep.']));
    }, 800);
  }
  /** What leaves the phone (camera, map, a shift) runs once main.js has given the campus back; Reelz stays in the hand. */
  G.phone = {
    badge,
    inbox,
    async open(o) {
      await open();
      const n = next;
      next = null;
      if (n === 'reelz') {
        const a = await o.reelz(),
          f = F();
        f.reelsToday = (f.reelsToday ?? 0) + (a?.reels ?? 0);
        if ((a?.reels ?? 0) > 14) G.pay({ sanity: -4 });
      } else if (n) G.later(n);
    },
  };
  return {
    slow() {
      if ((gap -= 0.5) < 0) {
        gap = 2;
        look();
        badge();
      }
    },
    day() {
      const M = F().msg;
      lastAt = env.S.min + env.S.day * 1440 - 10;
      for (const t in M.open)
        if (M.open[t].day < stamp()) {
          if (t === 'stef' && env.S.stef) env.S.stef.love = Math.max(0, env.S.stef.love - 3);
          delete M.open[t];
        }
      badge();
    },
  };
}
