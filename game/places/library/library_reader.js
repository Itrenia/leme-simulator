// Reading: the book comes close, pages follow the finger, curl, fall over and rustle. For books, folios and magazines alike.
import * as T from '../../engine/three.module.min.js';
import { closeup, clamp, reading } from '../centre/centre_close.js';
import { printPage, PAGES, TITLES } from './library_books.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  sm = (t) => t * t * (3 - 2 * t);
/** o = { v (title number) or title, author, sub, lines, colour; w, h page size in metres; buttons: [[label, value, kind]]; note } -> value of the button, or null */
export function read(ctx, api, o) {
  const b =
    o.v !== undefined
      ? { title: TITLES[o.v][0], author: TITLES[o.v][1], sub: TITLES[o.v][2], ink: TITLES[o.v][3][0], lines: TITLES[o.v][5], ...o }
      : { sub: 'MAG', lines: ['...'], ink: '#b8452f', ...o };
  const w = o.w ?? 0.18,
    h = o.h ?? 0.25,
    thick = o.thick ?? 0.022,
    low = ctx.low,
    NU = low ? 14 : 34,
    G = new T.Group(),
    room = reading(ctx);
  // it lies on the reading table, the camera looks over the reader's nose
  const at = V(0, 0.004, 0),
    nrm = V(0, 0.9, 0.436).normalize();
  G.position.copy(at);
  G.traverse((m) => (m.castShadow = true));
  // page pictures: left under, front of the leaf, back of the leaf, right under
  const px = low ? 384 : 640,
    tex = [0, 1, 2, 3].map(() => {
      const c = document.createElement('canvas');
      c.width = px;
      c.height = Math.round((px * h) / w);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = low ? 2 : 8;
      return { c, t, n: -1 };
    }),
    print = (i, n) => {
      const q = tex[i];
      if (q.n === n) return;
      q.n = n;
      const g = q.c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      if (o.print) o.print(g, q.c.width, q.c.height, n, b, printPage);
      else printPage(g, q.c.width, q.c.height, n, b);
      q.t.needsUpdate = true;
    };
  const mats = tex.map(
      (q) =>
        new T.MeshStandardMaterial({
          map: q.t,
          roughness: 0.9,
          emissive: '#fff',
          emissiveMap: q.t,
          emissiveIntensity: 0.05,
          side: T.FrontSide,
        }),
    ),
    paper = new T.MeshStandardMaterial({ color: '#ece4cf', roughness: 1, emissive: '#ece4cf', emissiveIntensity: 0.03 }),
    cloth = new T.MeshStandardMaterial({ color: b.ink ?? '#b8452f', roughness: 0.75 });
  // a page is a line in x, y: angle a(s) along it. t = 0 lies right, 1 lies left
  const X = new Float32Array(NU + 1),
    Y = new Float32Array(NU + 1);
  function line(t, y0r, y0l, bend = 0, lead = 0) {
    let x = 0,
      y = y0r + (y0l - y0r) * sm(clamp(t, 0, 1));
    const ds = w / NU;
    X[0] = 0;
    Y[0] = y;
    for (let i = 1; i <= NU; i++) {
      const s = i / NU,
        r = 1.05 * Math.exp(-s * 6.5) - 0.05 * s,
        q = clamp(t + bend * (s - 0.45) + lead * s * s, 0, 1),
        a = r * (1 - q) + (PI - r) * q;
      x += Math.cos(a) * ds;
      y += Math.sin(a) * ds;
      X[i] = x;
      Y[i] = Math.max(y, y0r * 0.1 + 0.0004);
    }
  }
  function leaf(mat, flipU, faceUp = 1) {
    const g = new T.BufferGeometry(),
      n = NU + 1,
      pos = new Float32Array(n * 6),
      nor = new Float32Array(n * 6),
      uv = new Float32Array(n * 4),
      ix = [];
    for (let i = 0; i < n; i++)
      for (const j of [0, 1]) {
        const o2 = i * 2 + j;
        uv[o2 * 2] = flipU ? 1 - i / NU : i / NU;
        uv[o2 * 2 + 1] = j;
        if (i < NU && !j) faceUp > 0 ? ix.push(o2, o2 + 2, o2 + 3, o2, o2 + 3, o2 + 1) : ix.push(o2, o2 + 3, o2 + 2, o2, o2 + 1, o2 + 3);
      }
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(ix);
    const m = new T.Mesh(g, mat);
    m.frustumCulled = false;
    m.receiveShadow = true;
    G.add(m);
    m.lay = (up, dy = 0) => {
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1),
          c = Math.min(NU, i + 1),
          tx = X[c] - X[a],
          ty = Y[c] - Y[a],
          l = Math.hypot(tx, ty) || 1,
          nx = (-ty / l) * up,
          ny = (tx / l) * up;
        for (const j of [0, 1]) {
          const k = (i * 2 + j) * 3;
          pos[k] = X[i] + nx * dy;
          pos[k + 1] = Y[i] + ny * dy;
          pos[k + 2] = (0.5 - j) * h;
          nor[k] = nx;
          nor[k + 1] = ny;
          nor[k + 2] = 0;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    };
    return m;
  }
  // in this group: +x right page, z towards the reader's belly = bottom of the page (v = 0 at +z)
  const LU = leaf(mats[0], true, -1),
    FR = leaf(mats[1], false),
    BK = leaf(mats[2], true, -1),
    RU = leaf(mats[3], false);
  const block = (side) => {
      const g = new T.BufferGeometry(),
        m = new T.Mesh(g, paper);
      m.frustumCulled = false;
      G.add(m);
      m.set = (k) => {
        const top = 0.0012 + thick * k,
          P2 = [],
          ix = [];
        line(side > 0 ? 0 : 1, top, top);
        for (let i = 0; i <= NU; i++) {
          const x = X[i] * 0.995;
          for (const [y, z] of [
            [Y[i] - 0.0006, h / 2],
            [0, h / 2],
            [Y[i] - 0.0006, -h / 2],
            [0, -h / 2],
          ])
            P2.push(x, y, z);
        }
        for (let i = 0; i < NU; i++) {
          const a = i * 4,
            e = a + 4;
          ix.push(a, a + 1, e, a + 1, e + 1, e, a + 2, e + 2, a + 3, a + 3, e + 2, e + 3);
        }
        const a = NU * 4;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        g.setAttribute('position', new T.Float32BufferAttribute(P2, 3));
        g.setIndex(ix);
        g.computeVertexNormals();
      };
      m.material.side = T.DoubleSide;
      return m;
    },
    BL = block(-1),
    BR = block(1);
  for (const s of [-1, 1]) {
    const c = new T.Mesh(new T.BoxGeometry(w + 0.006, 0.0028, h + 0.008), cloth);
    c.position.set(s * (w / 2 + 0.003), -0.0016, 0);
    c.castShadow = true;
    G.add(c);
  }
  if (o.sub !== 'MAG') {
    const c = new T.Mesh(new T.CylinderGeometry(0.0085, 0.0085, h + 0.008, low ? 10 : 24, 1, false, PI / 2, PI).rotateX(PI / 2), cloth);
    c.position.y = -0.001;
    G.add(c);
  }
  const last = (o.pages ?? PAGES) / 2 - 1;
  let sp = clamp(o.open ?? 1, 0, last),
    turn = null; // sp = open spread: pages 2 sp, 2 sp + 1
  const stacks = () => {
      const k = sp / last;
      BL.set(k * 0.86 + 0.07);
      BR.set((1 - k) * 0.86 + 0.07);
    },
    topL = () => 0.0014 + thick * ((sp / last) * 0.86 + 0.07),
    topR = () => 0.0014 + thick * ((1 - sp / last) * 0.86 + 0.07);
  const rest = () => {
      turn = null;
      FR.visible = BK.visible = false;
      stacks();
      print(0, sp * 2);
      print(3, sp * 2 + 1);
      line(1, topR(), topL());
      LU.lay(-1);
      line(0, topR(), topL());
      RU.lay(1);
    },
    noise = (n, l = 0.6, p = 1) => ctx.hands?.sound?.(n, null, l, p);
  /** dir 1: next. The leaf lifts from the right; what is under it is printed first. */
  function lift(dir) {
    if (turn || (dir > 0 ? sp >= last : sp <= 0)) return null;
    const s = dir > 0 ? sp : sp - 1;
    turn = { dir, s, t: dir > 0 ? 0 : 1, v: 0, goal: null, lead: 0 };
    print(1, s * 2 + 1);
    print(2, s * 2 + 2);
    print(0, s * 2);
    print(3, s * 2 + 3);
    FR.visible = BK.visible = true;
    noise('paper', 0.35, 1.2);
    return turn;
  }
  let riffle = 0;
  const show = () => {
    if (!turn) return;
    const q = turn,
      bend = q.lead;
    line(q.t, topR(), topL(), bend + 0.35 * Math.sin(PI * q.t) * -q.dir * 0.4, 0);
    FR.lay(1, 0.0004);
    BK.lay(-1, 0.0004);
    line(1, topR(), topL());
    LU.lay(-1);
    line(0, topR(), topL());
    RU.lay(1);
    FR.visible = BK.visible = true;
  };
  const width = (k) => {
    const a = k.screen(G.localToWorld(V(-w, 0.02, 0))),
      c = k.screen(G.localToWorld(V(w, 0.02, 0)));
    return Math.max(120, Math.hypot(c[0] - a[0], c[1] - a[1]));
  };
  const fit = (k) => {
    const as = innerWidth / innerHeight,
      vf = ((k.tall ? 60 : 42) * PI) / 180,
      need = Math.max((w * 2 * 1.16) / (2 * Math.tan(vf / 2) * as), (h * 1.32) / (2 * Math.tan(vf / 2))),
      e = at
        .clone()
        .addScaledVector(nrm, need)
        .addScaledVector(V(0, 1, 0), 0.02);
    k.eyeNow = e.toArray();
    k.atNow = at.toArray();
  };
  return closeup(ctx, api, {
    title: b.title,
    how: o.how ?? (o.note || 'Drag a page over. Flick it and several go at once.'),
    eye: at.clone().addScaledVector(nrm, 0.5).toArray(),
    at: at.toArray(),
    scene: room,
    fov: 42,
    tall: { fov: 60 },
    foot: (k) =>
      (o.buttons ?? []).map(([t, v, kind]) =>
        k.ui.button(t, {
          kind: kind ?? 'plain',
          on: () => {
            o.tap?.(v, k, sp) || k.done(v);
          },
        }),
      ),
    begin(k) {
      G.traverse((m) => {
        if (m.isMesh) m.castShadow = m.receiveShadow = true;
      });
      room.add(G);
      k.spread = () => sp;
      rest();
      fit(k);
      noise('paper', 0.8, 0.8);
    },
    end() {
      G.removeFromParent();
      noise('thud', 0.35, 1.4);
      for (const q of tex) q.t.dispose();
      for (const m of [LU, FR, BK, RU, BL, BR]) m.geometry.dispose();
      for (const m of [...mats, paper, cloth]) m.dispose();
      o.closed?.(sp);
    },
    down(p, k) {
      if (turn && turn.goal !== null) {
        turn.t = turn.goal;
        finish();
      }
      riffle = 0;
      p.mid = k.screen(at)[0];
      p.w = width(k);
      p.side = p.x > p.mid ? 1 : -1;
    },
    move(p) {
      const d = p.x - p.x0;
      if (!turn) {
        if (Math.abs(d) < 7) return;
        const dir = d < 0 ? 1 : -1;
        p.on = lift(dir);
        if (!p.on) return;
      }
      if (p.on !== turn || !turn) return;
      const span = Math.max(p.w * 0.72, 1),
        t = clamp(turn.dir > 0 ? -d / span : 1 - d / span, 0.01, 0.99);
      turn.hand = t;
    },
    up(p) {
      if (!turn) {
        if (p.far < 8 && p.held < 350) {
          const q = lift(p.side);
          if (q) q.goal = q.dir > 0 ? 1 : 0;
          else noise('thud', 0.2, 1.5);
        }
        return;
      }
      if (p.on !== turn) return;
      const v = -p.vx / (p.w || 300);
      turn.hand = undefined;
      const go = turn.dir > 0 ? turn.t + v * 0.16 > 0.5 : turn.t + v * 0.16 < 0.5;
      turn.goal = go ? (turn.dir > 0 ? 1 : 0) : turn.dir > 0 ? 0 : 1;
      if (go && Math.abs(v) > 5) riffle = 2;
      o.flip?.();
    },
    key(c, dn, k) {
      if (!dn) return false;
      const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[c];
      if (d) {
        const q = lift(d);
        if (q) q.goal = d > 0 ? 1 : 0;
        return true;
      }
      if (c === 'KeyQ') {
        k.done(null);
        return true;
      }
      return false;
    },
    tick(dt, k) {
      fit(k);
      k.f.progress(null, `Page ${sp * 2 + 18} to ${sp * 2 + 19}`);
      if (!turn) return;
      const q = turn,
        t0 = q.t;
      if (q.hand !== undefined) {
        q.t += (q.hand - q.t) * (1 - Math.exp(-18 * dt));
      } else if (q.goal !== null) {
        const e = q.goal - q.t;
        q.v += (e * 60 - q.v * 11) * dt;
        q.v += Math.sign(e) * 5 * dt;
        q.t = clamp(q.t + q.v * dt, 0, 1);
        if (Math.abs(q.goal - q.t) < 0.012) {
          q.t = q.goal;
          finish();
          return;
        }
      }
      const sp2 = (q.t - t0) / Math.max(dt, 1e-3);
      q.lead += (clamp(sp2 * -0.13, -0.45, 0.45) - q.lead) * (1 - Math.exp(-9 * dt));
      if (Math.abs(sp2) > 1.2 && Math.random() < dt * 7) noise('paper', 0.18, 1.3);
      show();
    },
  });
  function finish() {
    const q = turn;
    if (!q) return;
    const on = q.goal === 1;
    const s0 = sp;
    sp = on ? q.s + 1 : q.s;
    const tmp = q.dir;
    rest();
    if (sp !== s0) {
      noise('paper', 0.5, 0.95 + Math.random() * 0.2);
      o.turned?.(sp);
    }
    if (riffle > 0) {
      riffle--;
      const n = lift(tmp);
      if (n) {
        n.goal = tmp > 0 ? 1 : 0;
        n.v = tmp * 4;
      }
    }
  }
}
