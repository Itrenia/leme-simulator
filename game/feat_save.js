// The week as a code: copy it here, paste it on another phone, computer or address. Packed JSON, readable by every later version.
const b64 = (u) => {
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
export async function pack(S) {
  const u = new TextEncoder().encode(JSON.stringify(S));
  try {
    return 'LEME2.' + b64(await pipe(u, new CompressionStream('gzip')));
  } catch {
    return 'LEME1.' + b64(u);
  }
}
/** null when it is no save. */
export async function unpack(text) {
  try {
    const t = String(text).replace(/\s+/g, ''),
      m = /LEME([12])\.([\w-]+)/.exec(t);
    if (!m) return null;
    let u = un64(m[2]);
    if (m[1] === '2') u = await pipe(u, new DecompressionStream('gzip'));
    if (u.length > 2e6) return null;
    const o = JSON.parse(new TextDecoder().decode(u)),
      num = (v) => typeof v === 'number' && Number.isFinite(v);
    return o &&
      typeof o === 'object' &&
      o.best &&
      num(o.week) &&
      num(o.day) &&
      o.day >= 0 &&
      o.day < 5 &&
      num(o.min) &&
      num(o.cash) &&
      num(o.energy) &&
      num(o.sanity) &&
      Array.isArray(o.grades)
      ? o
      : null;
  } catch {
    return null;
  }
}
export async function sheet({ ui, board, toast, S, take }) {
  const code = await pack(S),
    out = ui.el('textarea', { class: 'u-code', readonly: true, rows: 3, style: 'min-height:5.4em;flex:none', 'aria-label': 'Your code' }),
    inn = ui.el('textarea', {
      class: 'u-code',
      rows: 3,
      style: 'min-height:5.4em;flex:none',
      placeholder: 'Paste a code here',
      'aria-label': 'Paste a code',
    }),
    note = ui.el('small', {}, '');
  out.value = code;
  out.addEventListener('focus', () => out.select());
  for (const n of [out, inn])
    for (const e of ['keydown', 'keyup'])
      n.addEventListener(e, (q) => {
        if (q.code !== 'Escape') q.stopPropagation();
      });
  let back = 0;
  const said = (ok) => {
    toast(ok ? 'Copied. Paste it on the other device.' : 'Select the code and copy it by hand.', 3);
    const w = cb.querySelector('span:last-child');
    if (w) {
      w.textContent = ok ? 'Copied' : 'Copy it by hand';
      clearTimeout(back);
      back = setTimeout(() => (w.textContent = 'Copy the code'), 2600);
    }
  }; /* toasts wait behind an open sheet: the button says it too */
  const copy = async () => {
      try {
        await navigator.clipboard.writeText(code);
        said(true);
      } catch {
        out.focus();
        out.select();
        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch {
          /* then by hand */
        }
        said(ok);
      }
    },
    cb = ui.button('Copy the code', { icon: 'note', on: () => copy() });
  let s;
  const load = async () => {
    const o = await unpack(inn.value);
    if (!o) {
      note.textContent = inn.value.trim() ? 'That is no Leme code, or a piece of it is missing.' : 'Paste a code first.';
      return;
    }
    for (const k in o) {
      const a = S[k],
        b = o[k];
      if (a != null && (b == null ? Array.isArray(a) : typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b))) delete o[k];
    }
    /* a field of the wrong kind would stop the game from starting: the fresh value is used */ s.close({ load: o });
  };
  const r = await board({
    title: 'Move your week',
    sub: 'To another phone, computer or address',
    body: [
      ui.card('From here', 'Copy this code and paste it over there.'),
      out,
      cb,
      ui.card('To here', 'This replaces the week you are in now.'),
      inn,
      note,
      ui.button('Load this code', { icon: 'restart', on: load }),
    ],
    open: (q) => (s = q),
    foot: [ui.button('Done', { kind: 'main', value: 'ok' })],
  });
  if (r?.load) await take(r.load);
}
