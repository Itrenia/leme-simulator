// The interface: functions that return elements. Looks are in ui.css, how to use them is in docs/UI.md.
// Nothing in here knows about the game; main.js, games.js and the modules (through api.ui) put these together.
const rand = Math.random,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  root = document.documentElement;
export const touch = matchMedia('(pointer: coarse)').matches,
  calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Keeps a number with the word it belongs to, so that no line ends in one lonely digit. */
export const nb = (t) =>
  String(t ?? '').replace(
    /\b(level|levels|block|building|buildings|studio|studios|week|day|floor|floors|reel|by|of|at|to|and|\$?[\d.,:]+|LT|No\.)\s+(?=\d|am\b|pm\b|m\b|h\b|min\b|of\b)/gi,
    '$1\u00a0',
  );
/** el('div', { class: 'x', onclick }, 'text', child, ...) */
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || (v === false && !k.startsWith('aria-'))) continue;
    if (k.startsWith('on')) n[k] = v;
    else if (k === 'data') Object.assign(n.dataset, v);
    else n.setAttribute(k, v === true ? (k.startsWith('aria') ? 'true' : '') : v);
  }
  n.append(
    ...kids
      .flat()
      .filter((k) => k !== null && k !== undefined && k !== false)
      .map((k) => (k instanceof Node ? k : nb(k))),
  );
  return n;
}

// ---- icons: one family, 24 grid, 2 px stroke, round ends
const I = {
  bell: 'M5.500 16.500h13c-1.600-1.500-2.200-3.200-2.200-6a4.300 4.300 0 0 0-8.600 0c0 2.800-.600 4.500-2.200 6zM10 19.500a2.100 2.100 0 0 0 4 0M12 3.500v2.700',
  brake:
    'M20.500 12a8.500 8.500 0 1 1-17 0 8.500 8.500 0 0 1 17 0zM14.500 12a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM12 6.500h.01M17.500 12h.01M12 17.500h.01M6.500 12h.01',
  dance:
    'M14 4.500a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0zM4 8l4.500 1.500h5L18.500 5M10 9.500L10.500 14l-3 6.500M13.500 9.500L13 14l4 2-1 5M10.500 14H13',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.500 4.500L19 7.500',
  chevron: 'M6 9.500l6 6 6-6',
  next: 'M9.500 6l6 6-6 6',
  back: 'M14.500 6l-6 6 6 6',
  arrow: 'M12 20V4M5 11l7-7 7 7',
  here: 'M12 4v16M5 13l7 7 7-7',
  left: 'M20 12H4M11 5l-7 7 7 7',
  right: 'M4 12h16M13 5l7 7-7 7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  phone: 'M8.500 2.500h7a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM11 18.500h2',
  map: 'M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20',
  wave: 'M8 12.500V6.200a1.500 1.500 0 0 1 3 0V11M11 10.500V4.500a1.500 1.500 0 0 1 3 0V11M14 11V5.700a1.500 1.500 0 0 1 3 0V12M17 9.500a1.500 1.500 0 0 1 3 0v5c0 4-2.600 6.500-6.300 6.500-3 0-4.700-1.300-6.100-3.700l-2.200-3.900c-.9-1.600 1.300-2.900 2.600-1.400',
  push: 'M4 12h9M9.500 8.500L13 12l-3.500 3.500M17 5v14M20.500 5v14',
  punch:
    'M7 10.500V8.500a1.700 1.700 0 0 1 3.300 0V8a1.700 1.700 0 0 1 3.400 0v.5a1.700 1.700 0 0 1 3.300 0v1a1.600 1.600 0 0 1 3 .7V14c0 3-2 5-5 5h-4c-3 0-5-2-5-5v-1.500a2 2 0 0 1 2-2h4a1.800 1.800 0 0 1 0 3.600H10',
  crouch:
    'M9.500 5.500a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM8.500 9.500l5.500 1.500 4 4.500M14 11l-4.500 4.500 4.500 1.500-1 4M8.500 9.500l-1 4.500 4 1M3.500 21h17',
  jump: 'M12 15.500V4M6.500 9.500L12 4l5.500 5.500M5 20h14',
  drop: 'M12 3v11.500M6.500 9L12 14.500 17.500 9M5 20h14',
  throw: 'M4 19C5 11 10 6.500 18.500 6.500M14 2.500l5 4-4.500 4.500',
  hand: 'M8 12V8.500a1.500 1.500 0 0 1 3 0V11M11 10.500V7.500a1.500 1.500 0 0 1 3 0V11M14 11V8.500a1.500 1.500 0 0 1 3 0V12M17 10.500a1.500 1.500 0 0 1 3 0v4c0 4-2.600 6.500-6.300 6.500-3 0-4.700-1.300-6.100-3.700l-1.900-3.400c-.9-1.600 1-3 2.300-1.900',
  look: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  stick: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  bolt: 'M13 3L5.500 13.500H12L11 21l7.500-10.500H12z',
  mind: 'M9 20.500v-3H7a2 2 0 0 1-2-2v-2.500l-1.500-.500L5 9a7 7 0 1 1 11.500 6v5.500M9.500 9.500c0-3 5-3 5 0 0 2-2.500 2-2.500 4',
  shirt: 'M8.500 4L3 7l2 4 2.500-1v10h9V10l2.500 1 2-4-5.500-3a3.500 3.500 0 0 1-7 0z',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  text: 'M3 19L8.500 5 14 19M5 14.500h7M15.500 19l3-8 3 8M16.700 16h3.700',
  restart: 'M5 12a7 7 0 1 0 2.300-5.200M4.500 3.500v4h4',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500v-5M9 19.500v-5',
  bed: 'M3 19V6M3 16h18v3M21 16v-2.500a3 3 0 0 0-3-3h-7V16M7.500 12.500h.01',
  heart: 'M12 20C5.500 15.500 3 12.200 3 8.700A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 1.700c0 3.500-2.500 6.800-9 11.300z',
  mark: 'M6.500 4h11v16L12 15.500 6.500 20z',
  camera:
    'M3 8.500A1.500 1.500 0 0 1 4.500 7H7l1.500-2.500h7L17 7h2.500A1.500 1.500 0 0 1 21 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500zM15.500 13a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0z',
  tree: 'M12 21v-9M12 16l3.500-2.500M12 3a5 5 0 0 0-4.700 6.600A3.600 3.600 0 0 0 8.500 16.500h7a3.600 3.600 0 0 0 1.200-6.900A5 5 0 0 0 12 3z',
  battery: 'M3 8h15v8H3zM21 11v2M6 11v2',
  leave: 'M10 4H5v16h5M9.500 12H20M16 8l4 4-4 4',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3.500 2',
  chat: 'M4 5h16v11h-9l-4.500 4v-4H4zM8 9.500h8M8 12.500h5',
  talk: 'M4 5h16v11h-9l-4.500 4v-4H4zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01',
  people:
    'M12 8.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 19.500c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M15 5.700a3 3 0 0 1 0 5.600M17.500 14.500c2.200.6 3.500 2.300 3.500 5',
  home: 'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6',
  board: 'M4 4h16v11H4zM8 20l2-5M16 20l-2-5M8 8h8M8 11h5',
  work: 'M3.500 8h17v11h-17zM9 8V5h6v3M3.500 13h17',
  wallet: 'M4 7.500V17a2 2 0 0 0 2 2h14V9H5.500A1.500 1.500 0 0 1 4 7.500 1.500 1.500 0 0 1 5.500 6H18M16.500 14h.01',
  note: 'M6 3.500h9l4 4v13H6zM15 3.500v4h4M9.500 12h6M9.500 15.500h6',
  star: 'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z',
  gift: 'M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C10 3 5.500 4 7.500 7.500M12 7.500C14 3 18.500 4 16.500 7.500',
  cloud: 'M7 18.500a4.500 4.500 0 0 1 .3-9 6 6 0 0 1 11.400 1.700A3.700 3.700 0 0 1 18 18.500z',
  haze: 'M15.500 9.500a3.500 3.500 0 1 0-7 0M12 2.500V4M5.500 5l1 1M18.500 5l-1 1M3 13h18M5 16.500h14M8 20h8',
  drizzle:
    'M7 14.500a4 4 0 0 1 .3-8 5.500 5.500 0 0 1 10.400 1.500 3.300 3.300 0 0 1-.7 6.500M9 18.500v.01M12.500 20.500v.01M16 18.500v.01',
  umbrella:
    'M12 3.500V19a2.200 2.200 0 0 1-4.400 0M3 12.500a9 9 0 0 1 18 0c-1.500-1.500-4.500-1.500-6 0-1.500-1.500-4.500-1.500-6 0-1.500-1.500-4.500-1.500-6 0z',
  rain: 'M7 14.500a4 4 0 0 1 .3-8 5.500 5.500 0 0 1 10.400 1.500 3.300 3.300 0 0 1-.7 6.500M8 17.500l-1 3M12.500 15.500l-1.500 5M17 17.500l-1 3',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M5.300 18.700L7 17M17 7l1.700-1.700',
  play: 'M5 4.500h14v15H5zM10 8.500l5.500 3.500-5.500 3.500z',
};
export function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'u-icon');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', I[name] ?? I.here);
  s.append(p);
  return s;
}
export const icons = Object.keys(I);
/** Fills <i data-icon="map"> in static markup. */
export const paintIcons = (n = document) => n.querySelectorAll('i[data-icon]').forEach((i) => i.replaceWith(icon(i.dataset.icon)));
/** The plate with a building number, a level or a day, as on the walls of the campus. */
export const tile = (text, kind = '') => el('b', { class: 'u-tile', data: { kind, long: String(text).length > 2 ? 1 : 0 } }, text);
/** A key of the keyboard. Only shown when there is a keyboard. */
export const key = (k) => (touch ? null : el('kbd', { class: 'u-key' }, k));

// ---- buttons
// a second finger gets no click from the browser: on touch a button acts when the finger lifts on it, and the click that may follow is dropped
{
  const held = new Map();
  let tapped = -1e9;
  const on = (t, f) => addEventListener(t, f, true);
  on('pointerdown', (e) => {
    tapped = -1e9;
    if (e.pointerType === 'mouse') return;
    const b = e.target.closest?.('.hud button, .u-layer button');
    if (b) held.set(e.pointerId, [b, e.clientX, e.clientY]);
  });
  on('pointercancel', (e) => held.delete(e.pointerId));
  on('pointerup', (e) => {
    const [b, x, y] = held.get(e.pointerId) ?? [];
    if (!b) return;
    held.delete(e.pointerId);
    const r = b.getBoundingClientRect();
    if (
      b.disabled ||
      !r.width ||
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom ||
      (!b.closest('.hud') && Math.hypot(e.clientX - x, e.clientY - y) > 16)
    )
      return;
    b.click();
    tapped = performance.now();
  });
  on('click', (e) => {
    if (!e.isTrusted || !e.detail || e.pointerType === 'mouse' || performance.now() - tapped > 600) return;
    tapped = -1e9;
    e.preventDefault();
    e.stopImmediatePropagation();
  });
}
/** kind: 'main' (orange, one per screen), 'plain'. value: what the sheet around it answers. */
export const button = (label, o = {}) =>
  el(
    'button',
    {
      class: 'u-btn',
      type: 'button',
      disabled: o.disabled,
      onclick: o.on,
      'aria-pressed': o.pressed === undefined ? null : String(o.pressed),
      data: { kind: o.kind ?? 'plain', ...(o.value !== undefined ? { value: o.value } : {}) },
    },
    o.icon ? icon(o.icon) : null,
    o.key ? key(o.key) : null,
    el('span', {}, label),
  );
/** A square plate with one picture; round = the big thumb buttons. */
export const iconButton = (name, label, o = {}) =>
  el(
    'button',
    {
      class: 'u-ib',
      type: 'button',
      id: o.id,
      'aria-label': label,
      title: touch ? null : label,
      onclick: o.on,
      onpointerdown: o.down,
      data: { round: o.round ? 1 : 0 },
    },
    icon(name),
    o.key ? key(o.key) : null,
  );
/** One line of anything one can pick: tasks, answers, outfits, places. lead = icon name, element or nothing. */
export const row = (label, o = {}) =>
  el(
    o.still ? 'div' : 'button',
    {
      class: 'u-row',
      type: o.still ? null : 'button',
      disabled: o.disabled,
      onclick: o.on,
      'aria-pressed': o.pressed === undefined ? null : String(o.pressed),
      'aria-current': o.current ? 'true' : null,
      data: { done: o.done ? 1 : 0 },
    },
    typeof o.lead === 'string' ? icon(o.lead) : o.lead,
    el('span', { class: 'u-rt' }, el('b', {}, label), o.sub ? el('small', {}, o.sub) : null),
    typeof o.end === 'string' ? icon(o.end) : o.end,
  );
export const list = (rows, o = {}) => el('div', { class: 'u-list', data: { cols: o.cols ?? 1 } }, rows);
/** items: [label, value, { sub, lead, end, disabled }]. picked = promise of the value. Keys 1 to 9 work. */
export function choices(items, o = {}) {
  let done;
  const picked = new Promise((r) => (done = r)),
    keys = items.map((q, i) => String(q[2]?.key ?? i + 1)),
    rows = items.map(([t, v, q = {}], i) => row(t, { ...q, lead: q.lead ?? (i < 9 ? key(i + 1) : null), on: () => end(v) })),
    n = list(rows, { cols: o.cols ?? 1 });
  n.classList.add('u-choices');
  const kd = (e) => {
      if (!n.isConnected) return removeEventListener('keydown', kd);
      const b = /^(Digit|Numpad)[1-9]$/.test(e.code) && rows[keys.indexOf(e.code.slice(-1))];
      if (b && !e.repeat) {
        e.preventDefault();
        b.click();
      }
      if (/^Arrow(Up|Down)$/.test(e.code)) {
        e.preventDefault();
        const L = rows.filter((x) => !x.disabled),
          k = L.indexOf(document.activeElement);
        L.at((k + (e.code === 'ArrowDown' ? 1 : -1 + (k < 0))) % L.length)?.focus();
      }
    },
    end = (v) => {
      removeEventListener('keydown', kd);
      done(v);
    };
  addEventListener('keydown', kd);
  return { el: n, picked, first: rows.find((x) => !x.disabled) };
}

// ---- values
/** Energy, mood, marks: 0 to 100. Turns orange when low. m.set(v) */
export function meter(label, v = 0, o = {}) {
  const u = el('u'),
    b = el('b', {}, ''),
    n = el(
      'div',
      {
        class: 'u-meter' + (o.icon ? ' has-icon' : '') + (o.bare ? ' bare' : ''),
        role: 'meter',
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
      },
      o.icon ? icon(o.icon) : null,
      el('span', {}, label),
      el('i', {}, u),
      o.bare ? null : b,
    );
  n.set = (x) => {
    x = clamp(Math.round(x), 0, 100);
    u.style.width = x + '%';
    b.textContent = x;
    n.setAttribute('aria-valuenow', x);
    n.dataset.low = x < (o.low ?? 25) ? 1 : 0;
  };
  n.set(v);
  return n;
}
/** Keep the needle in the green. g.set(value, low, high), all 0 to 1. */
export function gauge(words = ['too little', 'too much']) {
  const band = el('i'),
    pin = el('u'),
    n = el(
      'div',
      { class: 'u-gauge', 'aria-hidden': 'true' },
      el('div', {}, band, pin),
      el('small', {}, el('span', {}, words[0]), el('span', {}, words[1])),
    );
  n.set = (v, a, b) => {
    band.style.left = a * 100 + '%';
    band.style.width = (b - a) * 100 + '%';
    pin.style.left = clamp(v, 0, 1) * 100 + '%';
    n.dataset.at = v < a ? 'low' : v > b ? 'high' : 'in';
  };
  return n;
}
/** s.value; on(v) while it moves. */
export function slider(label, o = {}) {
  const f = o.format ?? ((v) => v),
    out = el('output', {}, f(o.value ?? 0)),
    i = el('input', { type: 'range', min: o.min ?? 0, max: o.max ?? 100, step: o.step ?? 1, value: o.value ?? 0, 'aria-label': label });
  const fill = () => i.style.setProperty('--v', ((i.value - i.min) / (i.max - i.min)) * 100 + '%');
  fill();
  i.oninput = () => {
    fill();
    out.textContent = f(+i.value);
    o.on?.(+i.value);
  };
  return el('label', { class: 'u-slider' }, el('span', {}, o.icon ? icon(o.icon) : null, label), i, out);
}
/** One of a few: segments('Graphics', [['Low', 'low'], ['High', 'high']], 'low', on, 'note') */
export function segments(label, items, value, on, o = {}) {
  const bs = items.map(([t, v]) =>
    el(
      'button',
      {
        type: 'button',
        'aria-pressed': v === value,
        onclick: () => {
          bs.forEach((b, i) => b.setAttribute('aria-pressed', items[i][1] === v));
          on?.(v);
        },
      },
      t,
    ),
  );
  return el(
    'div',
    { class: 'u-seg', role: 'group', 'aria-label': label },
    el('span', {}, o.icon ? icon(o.icon) : null, label),
    el('div', {}, bs),
    o.note ? el('small', {}, o.note) : null,
  );
}
/** One colour of a few: swatches('Hair', [['Black', '#18161a']], '#18161a', on). A null colour is a plain "none". */
export function swatches(label, items, value, on) {
  const bs = items.map(([t, v]) =>
    el('button', {
      type: 'button',
      title: t,
      'aria-label': t,
      'aria-pressed': v === value,
      style: v ? `--c:${v}` : null,
      data: { none: v ? 0 : 1 },
      onclick: () => {
        bs.forEach((b, i) => b.setAttribute('aria-pressed', items[i][1] === v));
        on?.(v);
      },
    }),
  );
  return el('div', { class: 'u-sw', role: 'group', 'aria-label': label }, el('span', {}, label), el('div', {}, bs));
}
/** tabs([['Today', node], ['All places', node]]) */
export function tabs(pages) {
  const box = el('div', { class: 'u-page' }),
    bs = pages.map(([t, n], i) => el('button', { type: 'button', role: 'tab', onclick: () => go(i) }, t)),
    go = (i) => {
      bs.forEach((b, j) => b.setAttribute('aria-selected', i === j));
      box.replaceChildren(pages[i][1]);
      box.scrollTop = 0;
    };
  go(0);
  return el('div', { class: 'u-tabs' }, el('div', { role: 'tablist' }, bs), box);
}
/** A block of text with a title, for notes inside a sheet. */
export const card = (title, text, ...kids) =>
  el('div', { class: 'u-card' }, title ? el('b', {}, title) : null, text ? el('p', {}, text) : null, kids);
/** A small plate: state, count, price. */
export const tag = (text, name) => el('span', { class: 'u-tag' }, name ? icon(name) : null, text);

// ---- sheets
const LAYER = { talk: 'talk', game: 'mg', sheet: 'big' },
  layer = (k) => {
    const id = LAYER[k] ?? k;
    let n = document.getElementById(id);
    if (!n) {
      n = el('div', { id, class: 'u-layer', hidden: true });
      document.body.append(n);
    }
    return n;
  };
const head = (title, sub, leave, onleave, word = 'Close') => {
  const s = el('small', {}, sub ?? ''),
    h = el(
      'header',
      { class: 'u-head' },
      el('div', {}, el('h2', {}, title), s),
      leave
        ? el(
            'button',
            { class: 'u-btn u-leave', type: 'button', onclick: onleave, 'aria-label': word },
            icon(word === 'Leave' ? 'leave' : 'close'),
            el('span', {}, word),
          )
        : null,
      el('i', { class: 'u-prog', hidden: true }, el('u')),
    );
  return { h, s };
};
/** Tab stays inside, Escape leaves, the old focus comes back. */
function hold(n, esc) {
  const was = document.activeElement,
    kd = (e) => {
      if (!n.isConnected) return off();
      if (e.code === 'Escape' && esc) {
        e.preventDefault();
        e.stopPropagation();
        esc();
      }
      if (e.code === 'Tab') {
        const L = [...n.querySelectorAll('button:not(:disabled),input')].filter((x) => x.getClientRects().length);
        if (!L.length) return;
        const i = L.indexOf(document.activeElement);
        if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) {
          e.preventDefault();
          L.at(e.shiftKey ? -1 : 0).focus();
        }
      }
    },
    off = () => {
      removeEventListener('keydown', kd, true);
      if (was?.isConnected && was !== document.body) was.focus?.({ preventScroll: true });
    };
  addEventListener('keydown', kd, true);
  return off;
}
/** The one sheet. place 'board' = in the middle, the campus is dimmed; 'dock' = at the bottom, one still sees what it is about.
 *  s = sheet({ title, sub, text, body, foot: [button('Yes', { value: 'yes' })], place, close: true }); await s.done gives the value (null when closed). */
export function sheet(o) {
  let done;
  const p = new Promise((r) => (done = r)),
    H = layer(o.layer ?? 'sheet'),
    close = (v = null) => {
      if (!n.isConnected) return;
      off();
      H.hidden = true;
      H.replaceChildren();
      done(v);
    },
    { h } = head(o.title, o.sub, o.close !== false, () => close(null)),
    bd = el('div', { class: 'u-body' }, o.body ?? []),
    ft = el('footer', { class: 'u-foot' }, o.foot ?? []),
    n = el(
      'section',
      {
        class: 'u-sheet',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': o.title,
        data: { place: o.place ?? 'board', wide: o.wide ? 1 : 0 },
      },
      h,
      o.text ? el('p', { class: 'u-how' }, o.text) : null,
      bd,
      ft,
    );
  H.dataset.scrim = o.place === 'dock' || o.scrim === false ? 0 : 1;
  H.replaceChildren(n);
  H.hidden = false;
  const off = hold(n, o.close !== false ? () => close(null) : null);
  ft.addEventListener('click', (e) => {
    const b = e.target.closest('[data-value]');
    if (b) close(b.dataset.value);
  });
  if (!touch)
    (ft.querySelector('[data-kind=main]') ?? n.querySelector('.u-body button') ?? n.querySelector('button')).focus({ preventScroll: true });
  return { el: n, bd, ft, close, done: p };
}
/** Somebody talks. items as in choices(). Resolves with the value. */
export async function speech(who, text, items) {
  const H = layer('talk'),
    L = items?.length ? items : [['Okay', 0]],
    short = L.every((q) => q[0].length < 26 && !q[2]?.sub),
    c = choices(L, { cols: L.length > 1 && short ? 2 : 1 }),
    n = el(
      'section',
      { class: 'u-sheet u-speech', role: 'dialog', 'aria-label': who, data: { place: 'dock' } },
      el('b', { class: 'u-who' }, who),
      el('p', { class: 'u-say' }, text),
      c.el,
    );
  H.dataset.scrim = 0;
  H.replaceChildren(n);
  H.hidden = false;
  const off = hold(n);
  if (!touch) c.first?.focus({ preventScroll: true });
  const v = await c.picked;
  off();
  if (n.isConnected) {
    H.hidden = true;
    H.replaceChildren();
  }
  return v;
}

// ---- the frame every mini-game sits in
/** f = frame({ title, how, see }). see = one looks through it at a stage. f.bd body, f.ft foot (the thumb's place), f.progress(0..1, 'Order 1 of 3'), f.how('text'), f.left (promise, null when the player leaves), f.close(). */
export function frame(o) {
  let quit;
  const left = new Promise((r) => (quit = r)),
    H = layer('game'),
    { h, s } = head(o.title, '', true, () => quit(null), 'Leave'),
    how = el('p', { class: 'u-how', hidden: !o.how }, o.how ?? ''),
    bd = el('div', { class: 'u-body' }),
    ft = el('footer', { class: 'u-foot' }),
    n = el(
      'section',
      {
        class: 'u-sheet u-frame ' + (o.cls ?? ''),
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': o.title,
        data: { place: 'board', see: o.see ? 1 : 0 },
      },
      h,
      how,
      bd,
      ft,
    ),
    bar = h.querySelector('.u-prog');
  H.dataset.scrim = o.see ? 0 : 1;
  H.replaceChildren(n);
  H.hidden = false;
  const off = hold(n, () => quit(null));
  return {
    el: n,
    bd,
    ft,
    left,
    how(t) {
      how.textContent = nb(t);
      how.hidden = !t;
    },
    progress(k, t) {
      if (k !== null) {
        bar.hidden = false;
        bar.firstChild.style.width = clamp(k, 0, 1) * 100 + '%';
      }
      if (t !== undefined && s.textContent !== nb(t)) s.textContent = nb(t);
    },
    close() {
      off();
      H.hidden = true;
      H.replaceChildren();
    },
  };
}
/** The end of every mini-game: one sentence, the mark, carry on. Closes the frame, gives the score back. */
export async function result(f, score, lines, word = 'Carry on') {
  const n = score > 0.85 ? 3 : score > 0.6 ? 2 : score > 0.3 ? 1 : 0,
    m = meter('Result', 0),
    b = button(word, { kind: 'main' }),
    text = el('div', { class: 'u-result' }, el('b', {}, lines[n]), m),
    see = f.el.dataset.see === '1';
  f.how('');
  f.progress(1, 'Done');
  f.el.dataset.over = 1;
  if (see) {
    f.bd.replaceChildren();
    f.ft.replaceChildren(text, b);
  } else {
    f.bd.replaceChildren(text);
    f.ft.replaceChildren(b);
  }
  requestAnimationFrame(() => m.set(score * 100));
  b.focus({ preventScroll: true });
  await Promise.race([
    new Promise((r) => {
      const t0 = performance.now();
      b.onclick = () => performance.now() - t0 > 700 && r();
    }),
    f.left,
  ]);
  f.close();
  return score;
}

// ---- short messages. They sit in the top part of the screen in the flow, so they never cover a button or each other
const shown = [];
export function toast(text, o = {}) {
  if (typeof o === 'number') o = { s: o };
  const H = document.getElementById('toasts');
  if (!H) return;
  const old = shown.find((q) => q.text === text);
  if (old) {
    old.s = o.s ?? 3.4;
    return;
  }
  const n = el('p', { class: 'u-toast' }, o.icon ? icon(o.icon) : null, el('span', {}, text)),
    q = { n, text, s: o.s ?? 3.4 };
  H.append(n);
  shown.push(q);
  while (shown.length > 2) shown.shift().n.remove();
}
setInterval(() => {
  for (const q of [...shown]) {
    if (!q.n.getClientRects().length) continue;
    q.s -= 0.2;
    if (q.s <= 0 && !q.out) {
      q.out = 1;
      q.n.dataset.out = 1;
    }
    if (q.s <= -0.4) {
      q.n.remove();
      shown.splice(shown.indexOf(q), 1);
    }
  }
}, 200);
/** +12 beside a meter of the HUD for a moment. */
export function delta(m, d) {
  d = Math.round(d);
  if (Math.abs(d) < 2) return;
  const n = el('em', { class: 'u-delta' }, (d > 0 ? '+' : '\u2212') + Math.abs(d));
  m.querySelector('.u-delta')?.remove();
  m.append(n);
  setTimeout(() => n.remove(), 1600);
}

// ---- how tall the thumb buttons are now: what one holds has its own buttons above them (ui.css)
if (touch) {
  const n = document.getElementById('thumbs');
  if (n)
    new ResizeObserver(() => n.offsetHeight && document.documentElement.style.setProperty('--thumbs', n.offsetHeight + 'px')).observe(n);
}

// ---- things that float over the campus: they step aside for everything fixed
let fixed = [],
  fixedAt = 0;
const FIX = touch
  ? ['card', 'mapw', 'toasts', 'thumbs', 'stick', 'hand-btns', 'hand-tools']
  : ['card', 'mapw', 'toasts', 'side', 'act', 'hand-tools'];
function rects() {
  const now = performance.now();
  if (now - fixedAt > 200) {
    fixedAt = now;
    fixed = FIX.flatMap((id) => {
      const n = document.getElementById(id);
      if (!n) return [];
      if (id === 'stick') {
        const r = n.getBoundingClientRect();
        return n.dataset.on ? [] : [[r.left - 72, r.top - 72, r.left + 72, r.top + 72]];
      }
      return (id === 'toasts' ? [...n.children] : [n])
        .map((x) => (getComputedStyle(x).visibility === 'hidden' ? null : x.getBoundingClientRect()))
        .filter((r) => r?.width)
        .map((r) => [r.left - 8, r.top - 8, r.right + 8, r.bottom + 8]);
    });
  }
  return fixed;
}
function settle(x, y, w, h, more = []) {
  const W = innerWidth,
    H = innerHeight,
    L = [...rects(), ...more];
  x = clamp(x, w / 2 + 12, W - w / 2 - 12);
  y = clamp(y, h / 2 + 8, H - h / 2 - 8);
  for (let i = 0; i < 5; i++) {
    const r = L.find((q) => x + w / 2 > q[0] && x - w / 2 < q[2] && y + h / 2 > q[1] && y - h / 2 < q[3]);
    if (!r) break;
    const m = [
      [r[0] - w / 2 - x - 0.5, 0],
      [r[2] + w / 2 - x + 0.5, 0],
      [0, r[1] - h / 2 - y - 0.5],
      [0, r[3] + h / 2 - y + 0.5],
    ]
      .filter(([a, b]) => x + a > w / 2 + 6 && x + a < W - w / 2 - 6 && y + b > h / 2 + 6 && y + b < H - h / 2 - 6)
      .sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
    if (!m) break;
    x += m[0];
    y += m[1];
  }
  return [x, y];
}
/** Words over somebody's head. say(text) shows, say(null) hides, say.at(x, y) in px puts the tip there (null = off the screen). */
export const bubble = (() => {
  let box = null,
    w = 0,
    h = 0;
  const N = () => document.getElementById('bubble'),
    f = (t) => {
      const n = N();
      n.hidden = !t;
      box = null;
      if (t) {
        n.textContent = nb(t);
        w = n.offsetWidth;
        h = n.offsetHeight;
      }
    };
  f.at = (x, y) => {
    const n = N();
    if (n.hidden) return;
    n.dataset.off = x === null ? 1 : 0;
    if (x === null) {
      box = null;
      return;
    }
    const q = settle(x, y - h / 2 - 8, w, h);
    n.style.translate = `${q[0] - w / 2}px ${q[1] - h / 2}px`;
    n.style.setProperty('--tip', clamp(x - q[0] + w / 2, 14, w - 14) + 'px');
    n.dataset.tip = Math.abs(q[1] - (y - h / 2 - 8)) < 6 ? 1 : 0;
    box = [q[0] - w / 2 - 8, q[1] - h / 2 - 8, q[0] + w / 2 + 8, q[1] + h / 2 + 8];
  };
  Object.defineProperty(f, 'box', { get: () => (N().hidden ? null : box) });
  return f;
})();
/** The nearest place where the sign touches none of the boxes in L. */
function clear(q, w, h, L) {
  const hit = (x, y) => L.some((r) => x + w / 2 > r[0] && x - w / 2 < r[2] && y + h / 2 > r[1] && y - h / 2 < r[3]);
  if (!hit(...q)) return q;
  let best = q,
    bd = 1e9;
  for (let y = h / 2 + 8; y <= innerHeight - h / 2 - 8; y += 12)
    for (let x = w / 2 + 12; x <= innerWidth - w / 2 - 12; x += 12) {
      const d = Math.hypot(x - q[0], y - q[1]);
      if (d < bd && !hit(x, y)) {
        bd = d;
        best = [x, y];
      }
    }
  return best;
}
// at Dunman High the sign only comes when somebody asks for the way: after the map, on the way to a chosen place, near the gate
let asked = 0;
const school = () => globalThis.__leme?.P.x > 900,
  mapUsed = (e) => {
    if (document.querySelector('.u-map'))
      asked = Math.max(asked, e.type === 'click' && e.target.closest?.('.u-map .u-row') ? Infinity : performance.now() + 30000);
  };
for (const k of ['click', 'keydown']) addEventListener(k, mapUsed, true);
/** The orange sign of the route. route(null) hides it. x, y px on the screen, or behind = angle to it (0 ahead, right positive) when it is not in the picture. */
export const route = (() => {
  let at = null,
    w = 0,
    h = 0,
    was = '',
    text = '';
  return (o) => {
    const n = document.getElementById('way'),
      far = school(),
      leg = (t) => /^(Lift|Stairs) to /.test(t);
    if (!o && text && !leg(text)) asked = 0;
    text = o?.text ?? '';
    if (far && o) {
      if (!leg(text) && !/back to SUTD/.test(text)) asked = Infinity;
      if (performance.now() > asked && !(/back to SUTD/.test(text) && parseInt(o.far) <= 40)) o = null;
    }
    n.hidden = !o;
    if (!o) {
      at = null;
      return;
    }
    const a = n.children;
    a[1].firstChild.textContent = nb(o.far);
    a[1].lastChild.textContent = nb(o.text);
    const k = o.text + String(o.far).length;
    if (k !== was) {
      was = k;
      w = n.offsetWidth;
      h = n.offsetHeight;
    }
    const W = innerWidth,
      H = innerHeight;
    let x, y, turn;
    if (o.behind !== undefined) {
      const s = Math.sin(o.behind),
        c = Math.cos(o.behind),
        m = Math.min(W / 2 / (Math.abs(s) || 1e-3), H / 2 / (Math.abs(c) || 1e-3));
      x = W / 2 + s * m;
      y = H * 0.5 - c * m * 0.6;
      turn = o.behind;
    } else {
      x = o.x;
      y = o.y - h / 2 - 8;
    }
    const more = [...(bubble.box ? [bubble.box] : []), ...(far ? [[W / 2 - H * 0.1, H * 0.4, W / 2 + H * 0.1, H * 0.84]] : [])];
    let q = settle(x, y, w, h, more);
    if (far || (W > H && H <= 480)) q = clear(q, w, h, [...rects(), ...more]);
    if (turn === undefined) {
      const dx = o.x - q[0],
        dy = o.y - q[1];
      turn = Math.abs(dx) < w * 0.6 && dy > 0 ? Math.PI : Math.atan2(dx, -dy);
    }
    if (!at || calm.matches) at = q;
    else at = [at[0] + (q[0] - at[0]) * 0.35, at[1] + (q[1] - at[1]) * 0.35];
    n.style.translate = `${at[0] - w / 2}px ${at[1] - h / 2}px`;
    a[0].style.rotate = turn.toFixed(2) + 'rad';
  };
})();

// ---- the week as a directory board, loading, text size
/** week: [[name, line], ...]; day = where one is; -1 = nowhere yet. */
export const weekBoard = (week, day) =>
  el(
    'ol',
    { class: 'u-week' },
    week.map(([n, t], i) =>
      el(
        'li',
        { data: { at: i < day ? 'past' : i === day ? 'here' : 'later' }, 'aria-current': i === day ? 'step' : null },
        tile(n.slice(0, 3)),
        el('span', {}, t),
        i < day ? icon('check') : i === day ? icon('left') : null,
      ),
    ),
  );
export function loading(k, text) {
  const n = document.getElementById('load');
  if (!n) return;
  if (k === null) {
    n.remove();
    return;
  }
  n.querySelector('u').style.width = clamp(k, 0, 1) * 100 + '%';
  if (text) n.querySelector('p').textContent = nb(text);
}
/** What the player chose. Kept apart from the game, so that a new week does not reset it. gfx: 'auto' | 'low' | 'medium' | 'high'. */
export const settings = {
  look: 1,
  sound: 60,
  hand: 'right',
  text: 1,
  gfx: 'auto',
  fps: 0,
  res: 'auto',
  view: 1,
  shadow: 1,
  big: 1,
  buzz: 1,
  meter: 0,
  step: 0,
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('leme-settings')) ?? {});
} catch {
  /* no storage */
}
export function applySettings() {
  root.style.setProperty('--text', settings.text);
  root.dataset.hand = settings.hand;
  root.style.setProperty('--big', settings.big);
  try {
    if (settings.buzz) delete navigator.vibrate;
    else Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => false });
  } catch {
    /* fine */
  }
  root.dataset.touch = touch ? 1 : 0;
  fixedAt = 0;
  try {
    localStorage.setItem('leme-settings', JSON.stringify(settings));
  } catch {
    /* fine */
  }
}
applySettings();
paintIcons();
