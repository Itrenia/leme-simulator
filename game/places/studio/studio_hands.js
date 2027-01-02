// Everything in the studio, the review space and on the corridor that one takes hold of. Frames come from studio.js (keep('name')). Kits: studio_props.js, studio_cut.js.
import * as T from '../../engine/three.module.min.js';
import { Build, painted } from '../../engine/kit.js';
import { P, ringSolid, hollow } from './studio_props.js';
import { Pieces, cutter, gluing } from './studio_cut.js';
import { F, W, at, pick, TOP } from './studio_kit.js';
import { flyer, planeOpts } from './studio_fly.js';
import { B, C } from './studio_art.js';
const PI = Math.PI,
  INK = ['#1f4fa0', '#cf2f2a', '#1c7a4a', '#26282b'];
/** A drawing as a sheet of its own: picture on top, plain below. */
export function sheetGeo(R, w, h, blank = C.blank, S = 1024) {
  const g = new T.BoxGeometry(w, 0.002, h),
    u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) {
    if (i >= 8 && i < 12) u.setXY(i, (R[0] + 1 + u.getX(i) * (R[2] - 2)) / S, 1 - (R[1] + 1 + (1 - u.getY(i)) * (R[3] - 2)) / S);
    else u.setXY(i, (blank[0] + 10) / S, 1 - (blank[1] + 10) / S);
  }
  g.translate(0, 0.001, 0);
  return g;
}

export async function hands(e) {
  const { ctx, Y, at: spots, fr, lit, K, lots, grp, mat, own, pcv, pc, bT, cT, boards, mg, LOW } = e,
    metal = own(painted({ roughness: 0.3, metalness: 0.8 }, 0)),
    shiny = own(painted({ roughness: 0.28 }, 0));
  let API = null,
    S = null;
  const S_ = (k, p, v = 1, q = 1) => ctx.hands?.sound?.(k, p, v, q),
    inF = (id, fn) => {
      const f = fr[id] ?? id;
      if (!f) return;
      const o = { ...F };
      Object.assign(F, f);
      try {
        return fn();
      } finally {
        Object.assign(F, o);
      }
    },
    L3 = (x, y, z) => {
      const [a, b] = W(x, z);
      return [a, y, b];
    },
    w3 = (x, y, z) => {
      const [a, b] = W(x, z);
      return [a, Y + y, b];
    };
  const day = (s) => `${s.week}.${s.day}`,
    once = (api, k) => {
      const d = day(api.S);
      if (api.flag(k) === d) return false;
      api.flag(k, d);
      return true;
    },
    joy = (api, k, fx, t) => {
      if (once(api, k)) {
        api.fx(fx);
        if (t) api.toast(t, 4.5);
        return true;
      }
      return false;
    },
    note = (api, k, text) => {
      if (!api.flag(k)) {
        api.flag(k, 1);
        api.toast(text, 5);
      }
    },
    see =
      (f) =>
      (...a) => {
        const q = a.find((v) => v?.S && v?.toast);
        if (q) {
          API = q;
          S = q.S;
        }
        return f?.(...a);
      };
  const lay = (b, x, y, z, r = 0, m = mat) => {
      const o = b.isObject3D ? b : b.mesh(m);
      o.position.set(...L3(x, y, z));
      o.rotation.y = F.r + r;
      grp.add(o);
      return o;
    },
    drop = (key, b, x, y, z, r, o, q) => lots.add(key, b, L3(x, y, z), F.r + (r ?? 0), { ...o, on: { ...o.on, grab: see(o.on?.grab) } }, q);
  const near = (p, d) => {
    const Q = ctx.P ?? e.P0;
    return Q && Math.hypot(Q.x - p[0], Q.z - p[2]) < d;
  };
  ctx.updates.push((dt, t, p, s) => {
    e.P0 = p;
    S = s;
  });

  // ================================================================ chairs, stools and boards roll, push and seat you
  const seats = [];
  for (const [x, z, r, off] of K.chairs) {
    const q = lots.add(
      'chair',
      P.chair(),
      [x, 0.02, z],
      r,
      { mass: 7, size: [0.46, 0.46, 0.46], wheels: false, stuff: 'plastic', name: 'chair', verb: 'push' },
      { type: off ? null : 'pushable' },
    );
    if (off) ctx.rbox(x, z, 0.42, 0.42, r, Y, Y + 0.46);
    else seats.push([q, x, z, r + PI, 0.47]);
  }
  for (const [x, z, r, c, off] of K.stools) {
    const q = lots.add(
      'stool' + c,
      P.stool(c),
      [x, 0.02, z],
      r,
      { mass: 4, size: [0.36, 0.455, 0.36], wheels: false, stuff: 'wood', name: 'stool', verb: 'push' },
      { type: off ? null : 'pushable' },
    );
    if (!off) seats.push([q, x, z, r + PI, 0.46]);
  }
  lots.done();
  for (const [q, x, z, h, y] of seats)
    ctx.seat({
      at: [x, Y, z],
      h,
      height: y,
      kind: 'chair',
      rides: q.h,
      on: {
        sit: (s, api) => {
          see()(api);
          joy(api, 'st-sit', { energy: 3, sanity: 2 }, 'You sit. Nobody asks for anything for eleven seconds.');
        },
      },
    });
  const pins = [];
  for (const [x, z, r, w, h, f, k, o] of boards) {
    const m = K.rolling(w, h, f, k, pcv, o);
    m.position.set(x, 0.02, z);
    m.rotation.y = r;
    grp.add(m);
    pins[pins.length] = ctx.pushable({
      mesh: m,
      at: [x, Y + 0.02, z],
      r,
      mass: 24,
      size: [w + 0.06, h + 0.66, 0.5],
      wheels: true,
      stuff: 'metal',
      name: 'pin-up board',
      verb: 'wheel',
      on: {
        hit: (v, q, api) => {
          if (v > 1.5) {
            see()(api);
            api.toast(pick(['The section shakes. It was already shaking.', 'A pin falls. You will find it later, with your foot.']));
          }
        },
      },
    });
  }
  // nobody stays wedged between boards that cannot roll away: whoever walks against one for a moment without getting anywhere slips past it to its other face
  {
    let sq = 0,
      lx = 0,
      lz = 0,
      lt = 0;
    const gap = (h, x, z) => {
      const B = h.body;
      if (!B || h.gone) return null;
      const dx = x - B.p.x,
        dz = z - B.p.z;
      if (Math.abs(dx) + Math.abs(dz) > 3.2) return null;
      const s = Math.sin(h.yaw),
        c = Math.cos(h.yaw),
        ux = dx * c - dz * s,
        uz = dx * s + dz * c;
      return [Math.hypot(Math.max(0, Math.abs(ux) - B.h.x), Math.max(0, Math.abs(uz) - B.h.z)), ux, uz];
    };
    ctx.updates.push((dt, t, p) => {
      if (!p || Math.abs(p.y - Y) > 1 || !(p.v > 1) || ctx.game || ctx.hands?.seat || ctx.hands?.grab) {
        sq = 0;
        return;
      }
      if ((lt += dt) > 0.4) {
        if (Math.hypot(p.x - lx, p.z - lz) > 0.2) sq = 0;
        lx = p.x;
        lz = p.z;
        lt = 0;
      }
      let hit = null,
        q = null;
      for (const h of pins) {
        const g = gap(h, p.x, p.z);
        if (g && g[0] < (q ? q[0] : 0.36)) {
          hit = h;
          q = g;
        }
      }
      if (!hit) {
        sq = 0;
        return;
      }
      if ((sq += dt) < 1.3) return;
      sq = 0;
      const B = hit.body,
        s = Math.sin(hit.yaw),
        c = Math.cos(hit.yaw),
        ux = Math.max(-B.h.x, Math.min(B.h.x, q[1])),
        uz = (q[2] > 0 ? -1 : 1) * (B.h.z + 0.45),
        to = { x: B.p.x + ux * c + uz * s, z: B.p.z - ux * s + uz * c },
        x0 = to.x,
        z0 = to.z;
      ctx.pushOut(to, Y, 0.3);
      if (Math.hypot(to.x - x0, to.z - z0) > 0.05 || pins.some((h) => h !== hit && (gap(h, to.x, to.z)?.[0] ?? 9) < 0.34)) return;
      p.x = to.x;
      p.z = to.z;
    });
  }
  await ctx.breath?.();

  // ================================================================ paper balls and bins: the studio's own sport
  let shots = 0,
    streak = 0,
    thrown = null;
  const bins = K.bins.filter(([, , full]) => !full || true),
    scoreBin = (x, z) =>
      ctx.slot({
        at: [x, Y + 0.24, z],
        r: 0.27,
        accepts: (t) => ['ball', 'scrap', 'trash', 'piece', 'paper'].includes(t.kind),
        swallow: true,
        sound: 'paper',
        name: 'bin',
        ring: false,
        on: {
          put: (t, api) => {
            see()(api);
            if (t.kind !== 'ball') {
              trash(t, api);
              return;
            }
            const d = thrown?.t === t ? Math.hypot(thrown.x - x, thrown.z - z) : 0;
            if (d < 1.2) {
              api.toast(d ? 'In. From this distance it is called tidying.' : 'In the bin. Very responsible.');
              return;
            }
            shots++;
            streak++;
            const best = api.flag('binBest') ?? 0;
            if (d > best) api.flag('binBest', Math.round(d * 10) / 10);
            api.sfx(d > 4 ? 'perfect' : 'good');
            api.toast(
              `${d.toFixed(1)} m${streak > 1 ? `, ${streak} in a row` : ''}. ${d > best ? 'Personal best.' : pick(['Swish.', 'Off the rim and in.', 'Somebody at the back claps once.'])}`,
            );
            if (streak === 3) joy(api, 'st-hoop', { sanity: 6 });
          },
        },
      });
  for (const [x, z] of bins) hollow(ctx, scoreBin(x, z), x, z, 0.19, Y, 0.41);
  const missed = (v, t, api) => {
    if (thrown?.t === t && v > 0.6) {
      if (streak > 1) api?.toast(`Streak over at ${streak}.`);
      streak = 0;
    }
  };
  inF('big', () => {
    const n = LOW ? 7 : 12;
    at(-1.35, 0.42, 0, () => {
      const g = lay(
        new Build().surface('metal').lathe(
          '#8b9196',
          [
            [0, 0],
            [0.13, 0],
            [0.135, 0.004],
            [0.16, 0.055],
            [0.163, 0.056],
            [0.139, 0.002],
            [0, 0.003],
          ],
          0,
          0,
          0,
        ),
        0,
        TOP,
        0,
      );
      g.name = 'tray';
      {
        const [X, Z] = W(0, 0);
        ctx.disc(X, Z, 0.13, Y + TOP, Y + TOP + 0.006);
        ringSolid(ctx, X, Z, 0.152, Y + TOP, Y + TOP + 0.05);
      }
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          r = i < 5 ? 0.065 : 0.03,
          y = TOP + 0.007 + (i < 5 ? 0 : i < 9 ? 0.05 : 0.1);
        drop('ball' + (i % 3), P.ball('#f6f4ec', 3 + (i % 3)), Math.cos(a) * r, y, Math.sin(a) * r, a, {
          shape: 'ball',
          mass: 0.03,
          bounce: 0.3,
          kind: 'ball',
          stuff: 'paper',
          name: 'failed plan',
          drag: 0.12,
          roll: 2.5,
          keep: true,
          back: 40,
          on: {
            throw: (t) => {
              thrown = { t, x: e.P0?.x ?? 0, z: e.P0?.z ?? 0 };
            },
            hit: missed,
          },
        });
      }
    });
  });

  // ================================================================ your desk: cut, stack, glue
  const pieces = new Pieces(ctx, mat);
  let bottle = null,
    cut = null,
    model = null,
    home = null;
  const sheets = [
    ['card', 0.3, 0.2, 0.003],
    ['foam', 0.3, 0.2, 0.04],
    ['white', 0.3, 0.2, 0.005],
    ['foam', 0.3, 0.2, 0.025],
    ['balsa', 0.3, 0.06, 0.006],
  ]; // never two thin ones in a row: the hand would take both
  const stock = () =>
    inF('mine', () => {
      let y = TOP + 0.002;
      for (const [k, w, d, h] of sheets) {
        const [X, Z] = W(-0.56, -0.46);
        pieces.add(
          k,
          [
            [-w / 2, -d / 2],
            [w / 2, -d / 2],
            [w / 2, d / 2],
            [-w / 2, d / 2],
          ],
          h,
          X,
          Y + y,
          Z,
          F.r + (Math.random() - 0.5) * 0.08,
        );
        y += h + 0.0015;
      }
    });
  inF('mine', () => {
    lay(new Build().surface('plastic').rbox('#27634a', 0, 0, 0, 0.66, 0.004, 0.44, 0.0019), -0.06, TOP, -0.34);
    const mt = new T.Mesh(new T.PlaneGeometry(0.65, 0.43).rotateX(-PI / 2), null);
    mt.material = e.bm ?? (e.bm = own(new T.MeshStandardMaterial({ map: bT, roughness: 0.9, color: '#dedcd8' })));
    {
      const u = mt.geometry.attributes.uv,
        R = B.mat;
      for (let i = 0; i < u.count; i++) u.setXY(i, (R[0] + u.getX(i) * R[2]) / 1024, 1 - (R[1] + (1 - u.getY(i)) * R[3]) / 1024);
    }
    lay(mt, -0.06, TOP + 0.0046, -0.34);
    const [mx, mz] = W(-0.06, -0.34);
    cut = cutter(ctx, {
      group: grp,
      mat,
      metal,
      P,
      pieces,
      f: { x: mx, z: mz, r: F.r },
      y: Y + TOP + 0.005,
      w: 0.66,
      d: 0.44,
      steel: () => home?.thing?.kind === 'ruler',
      say: {
        cut: (api, n, sharp, slip) => {
          see()(api);
          if (slip) {
            api.fx({ sanity: -1 });
            api.toast('Cut, but not where the ruler was. A trapezium. Call it intentional.');
          } else if (n === 1)
            joy(api, 'st-cut', { sanity: 5 }, 'One clean line. Pick up a piece, turn it, cut again. Then glue it on the board.');
          else if (sharp < 0.6 && n % 3 === 0) api.toast('The blade drags. Snap a segment off: turn the wheel of the spare knife.');
        },
        shallow: (api, sharp) => {
          see()(api);
          api.toast(
            sharp < 0.6
              ? 'Blunt blade. It needs three passes, or a fresh segment.'
              : pick(['Not through yet. Once more, same line.', 'Slow and from the far end to you.']),
          );
        },
        slip: (api, v) => {
          see()(api);
          if (v > 2.6) {
            api.sfx('bad');
            api.fx({ energy: -3 });
            api.toast('Too fast. The ruler has a finger on it, yours. Plaster is in the top drawer.');
          }
        },
      },
    });
    // the base, the glue, the slot where the steel ruler lives
    const bs = [0.26, 0.012, 0.22],
      bm = new Build()
        .surface('timber')
        .box('#b78d5c', 0, 0, 0, ...bs)
        .surface('paper')
        .box('#e6dfcd', 0, 0.012, 0, 0.245, 0.0008, 0.205, 0, 0, 0, 0)
        .mesh(mat);
    grp.add(bm);
    model = gluing(ctx, {
      mat,
      mesh: bm,
      at: w3(0.52, TOP + 0.001, -0.32),
      r: F.r,
      size: bs,
      pieces,
      bottle: () => bottle?.h,
      on: {
        api: () => API,
        put: (s, api) => s.o.crit && review(api),
        stuck: (p, L2, api) => {
          api = api ?? API;
          if (!api) return;
          api.sfx('ok');
          const h = model.height * 100;
          if (L2.length === 1) api.toast('It holds. Next: a drop on top of it, then another piece.');
          else if (L2.length === 5 && joy(api, 'st-model', { sanity: 6 }))
            api.toast(`Five pieces, ${h.toFixed(1)} cm. Carry the board to the review space, there is an empty plinth.`, 5.5);
          else if (L2.length % 3 === 0) api.toast(`${L2.length} pieces, ${h.toFixed(1)} cm.`);
        },
      },
    });
    bottle = drop('glue', P.glue(), 0.3, TOP, -0.62, 0, {
      shape: 'cyl',
      mass: 0.18,
      kind: 'glue',
      name: 'white glue',
      useText: 'One drop',
      use: (api) => {
        see()(api);
        const p = model.parts.at(-1);
        let ok = false;
        if (near([model.base.body.p.x, 0, model.base.body.p.z], 1.7))
          ok = p
            ? model.blob(p.P.reduce((a, q) => a + q[0], 0) / p.P.length, p.P.reduce((a, q) => a + q[1], 0) / p.P.length, api)
            : model.blob(0, 0, api);
        api.toast(ok ? 'One drop, on top. Now the next piece.' : 'Hold it over your board. One drop is enough.');
      },
    });
    drop('glue', P.glue(), 0.37, TOP, -0.66, 1, { shape: 'cyl', mass: 0.16, kind: 'glue', name: 'nearly empty glue' });
    // blade: a spare knife with a wheel, the old bit goes into the mint tin
    lay(P.tin('#5fae9a'), 0.66, TOP, -0.66);
    lots.add('bit', P.bit(), L3(0.662, TOP + 0.004, -0.655), 0.4, {}, { type: null });
    lots.add('bit', P.bit(), L3(0.652, TOP + 0.005, -0.665), 1.4, {}, { type: null });
    const kb = lay(P.knife('#d8462f'), 0.5, TOP, -0.66, PI / 2 + 0.2),
      wheel = lay(
        new Build()
          .surface('metal')
          .cyl('#c9ced2', 0, 0, 0, 0.014, 0.007, 0.0135, 20)
          .surface('plastic')
          .cyl('#22262a', 0, 0.007, 0, 0.0045, 0.002, 0.004, 12),
        0.5,
        TOP + 0.013,
        -0.66,
      );
    kb.name = 'spare';
    let w0 = 0;
    ctx.knob({
      mesh: wheel,
      axis: 'y',
      min: 0,
      max: 3,
      steps: 3,
      turn: 2.4,
      name: 'blade wheel',
      verb: 'turn',
      on: {
        change: (v, h, api) => {
          see()(api);
          if (v > w0 && v === 3) {
            api.sfx('snap');
            cut.sharp = 1;
            api.toast('Snap. New edge. The old bit goes into the mint tin with the others.');
            joy(api, 'st-blade', { sanity: 3 });
            setTimeout(() => h.move?.(0), 500);
          }
          w0 = v;
        },
      },
    });
    // ruler rest along the back edge
    home = ctx.slot({
      at: w3(0.02, TOP + 0.001, -0.69),
      r: 0.2,
      accepts: 'ruler',
      yaw: F.r + PI / 2,
      name: 'your ruler',
      on: {
        put: (t, api) => {
          see()(api);
          api.sfx('zap');
          if (!joy(api, 'ruler', { sanity: 5 }, 'Your steel ruler, back on your desk. Straight cuts again. By tomorrow it will have legs.'))
            api.toast('Clink. Straight cuts again.');
        },
      },
    });
    // brush for the crumbs
    lots.add(
      'brush',
      new Build()
        .surface('timber')
        .rbox('#c79d6b', 0, 0.03, 0, 0.03, 0.018, 0.2, 0.007)
        .surface('fabric')
        .box('#2f3337', 0, 0, 0.03, 0.022, 0.032, 0.12),
      L3(0.7, TOP, -0.42),
      F.r,
      {
        mass: 0.1,
        kind: 'brush',
        stuff: 'wood',
        name: 'brush',
        useText: 'Sweep',
        on: { grab: see() },
        use: (api) => {
          const n = cut.sweep();
          api.sfx('rub');
          if (!n) return api.toast('Nothing to sweep. Suspicious desk.');
          joy(api, 'st-sweep', { sanity: 3 });
          api.toast(n > 60 ? 'Blue snow on the floor. Uncle Rahmat saw. He says nothing, loudly.' : 'Swept.');
        },
      },
    );
    drop('mugw', P.mug('#e6b84a'), 0.67, TOP, -0.16, 0.6, {
      shape: 'cyl',
      size: [0.078, 0.092, 0.078],
      mass: 0.3,
      kind: 'cup',
      name: 'your mug',
      useText: 'Drink',
      use: drink,
      level: 0,
    });
    // drawers under the right half
    const D0 = 0.44;
    lay(
      new Build()
        .surface('metal')
        .box('#d9d8d2', -0.19, 0.03, 0, 0.012, 0.64, 0.52)
        .box('#d9d8d2', 0.19, 0.03, 0, 0.012, 0.64, 0.52)
        .box('#d9d8d2', 0, 0.03, -0.254, 0.38, 0.64, 0.012)
        .box('#d9d8d2', 0, 0.658, 0, 0.392, 0.014, 0.52)
        .box('#d9d8d2', 0, 0.03, 0, 0.392, 0.012, 0.52)
        .surface('plastic')
        .cyl('#22262a', -0.15, 0, 0.2, 0.022, 0.03, 0.022, 12)
        .cyl('#22262a', 0.15, 0, 0.2, 0.022, 0.03, 0.022, 12)
        .cyl('#22262a', -0.15, 0, -0.2, 0.022, 0.03, 0.022, 12)
        .cyl('#22262a', 0.15, 0, -0.2, 0.022, 0.03, 0.022, 12),
      D0,
      0,
      -0.34,
    );
    [
      [0.045, 0.27],
      [0.32, 0.16],
      [0.485, 0.165],
    ].forEach(([y, h], i) => {
      const d = new Build()
          .surface('metal')
          .rbox(i === 2 ? '#a9c23a' : '#e8e7e2', 0, 0, 0.262, 0.374, h - 0.008, 0.018, 0.005)
          .box('#c9c8c2', 0, 0.012, 0, 0.35, 0.006, 0.5)
          .box('#c9c8c2', -0.174, 0.012, 0, 0.006, Math.min(h - 0.05, 0.09), 0.5)
          .box('#c9c8c2', 0.174, 0.012, 0, 0.006, Math.min(h - 0.05, 0.09), 0.5)
          .box('#c9c8c2', 0, 0.012, -0.25, 0.35, 0.08, 0.006)
          .rbox('#6b7074', 0, h - 0.045, 0.278, 0.12, 0.012, 0.02, 0.004),
        m = lay(d, D0, y, -0.34),
        [X, Z] = W(D0, -0.34);
      ctx.slider({
        mesh: m,
        axis: 'z',
        max: 0.36,
        mass: 3 + i,
        solid: ctx.rbox(X, Z, 0.35, 0.5, F.r, Y + y, Y + y + 0.0185),
        stuff: 'metal',
        name: ['bottom drawer', 'middle drawer', 'top drawer'][i],
        on: {
          open: (q, api) => {
            see()(api);
            if (!i) note(api, 'st-dr0', 'The bottom drawer is where models go to be forgiven.');
          },
        },
      });
    });
    drop('tape#e0c98f', P.tape(), D0 - 0.1, 0.504, -0.32, 0, { shape: 'cyl', mass: 0.05, kind: 'tape', name: 'masking tape' });
    drop('superg', P.superg(), D0 + 0.03, 0.504, -0.4, 0, {
      shape: 'cyl',
      mass: 0.03,
      kind: 'tube',
      name: 'super glue',
      useText: 'Open',
      use: (api) => {
        api.sfx('bad');
        api.toast('Dried shut. All super glue is always dried shut.');
      },
    });
    drop(
      'plaster',
      new Build()
        .surface('paper')
        .rbox('#f3efe4', 0, 0, 0, 0.08, 0.018, 0.06, 0.004)
        .box('#c8402c', 0, 0.018, 0, 0.026, 0.0008, 0.008, 0, 0, 0, 0)
        .box('#c8402c', 0, 0.018, 0, 0.008, 0.0008, 0.026, 0, 0, 0, 0),
      D0 + 0.1,
      0.504,
      -0.28,
      0.2,
      {
        mass: 0.03,
        kind: 'box',
        stuff: 'paper',
        name: 'plasters',
        useText: 'Use one',
        use: (api) => {
          api.sfx('rip');
          if (!joy(api, 'st-plaster', { energy: 3, sanity: 1 }, 'With a dinosaur on it. You feel braver.'))
            api.toast('One finger, one plaster. Nine to go.');
        },
      },
    );
    drop(
      'biscuit',
      new Build()
        .surface('plastic')
        .rbox('#c4322a', 0, 0, 0, 0.13, 0.03, 0.07, 0.009)
        .box('#f3e2b8', 0, 0.03, 0, 0.09, 0.0008, 0.04, 0, 0, 0, 0),
      D0 - 0.05,
      0.339,
      -0.3,
      0.4,
      {
        mass: 0.09,
        kind: 'food',
        stuff: 'paper',
        name: 'emergency biscuits',
        useText: 'Eat',
        back: 9999,
        use: (api, t) => {
          api.sfx('rip');
          if (!joy(api, 'st-bisc', { energy: 6, sanity: 1 }, 'Week 9 is an emergency.'))
            api.toast('Second pack today. The bear watches you.');
          t.remove();
        },
      },
    );
    drop('plushc', P.plushie('#e8c48a'), D0 + 0.11, 0.064, -0.45, 0.3, {
      mass: 0.1,
      kind: 'toy',
      stuff: 'cloth',
      bounce: 0.4,
      name: 'studio bear',
    });
    drop(
      'sad',
      (() => {
        const b = new Build().surface('paper');
        b.box('#b78d5c', 0, 0, 0, 0.16, 0.008, 0.13);
        for (let i = 0; i < 3; i++) b.box('#f3f1ea', 0.01 * i, 0.03 + i * 0.045, 0.004 * i, 0.11, 0.004, 0.09, 0.1 * i, 0, 0.09 * (i + 1));
        b.surface('timber');
        for (const [x, z, t] of [
          [-0.045, -0.035, 0.1],
          [0.045, -0.035, 0.24],
          [-0.045, 0.035, -0.12],
          [0.05, 0.035, 0.3],
        ])
          b.box('#e2c998', x, 0.008, z, 0.005, 0.13, 0.005, 0, 0, t);
        return b;
      })(),
      D0 - 0.05,
      0.064,
      -0.28,
      0.2,
      {
        mass: 0.1,
        kind: 'model',
        stuff: 'wood',
        name: 'model from week 3',
        size: [0.16, 0.15, 0.13],
        on: { hit: (v, t, api) => v > 1.2 && api?.toast('It loses another column. It had four.') },
      },
    );
    lampAt(-0.64, -0.68, -0.25, '#2c2f33', 1);
  });
  stock();
  // a new day: fresh stock, the ruler walks, the balls are back
  const RH = [
      ['2e2', 0.62, -0.18, 0.2],
      ['1w2', 0.5, -0.12, 1.2],
      ['3w1', 0.55, -0.14, 0.4],
      ['0e2', 0.45, -0.1, 1.5],
      ['5w2', 0.5, -0.12, 0.7],
    ],
    ruler = lots.add('ruler', P.ruler(0.46), [0, -5, 0], 0, {
      mass: 0.22,
      kind: 'ruler',
      stuff: 'metal',
      name: 'your steel ruler',
      size: [0.032, 0.008, 0.46],
      back: 9999,
      stays: true,
      on: {
        grab: see((t, api) => {
          if (!home.things.includes(t))
            note(
              api,
              'st-ruler',
              'Your steel ruler. Your name is on the back, under two other names. Its place is behind your cutting mat.',
            );
        }),
      },
    });
  function walkRuler(d) {
    const [id, x, z, r] = RH[d % 5],
      s = spots.seat[id];
    if (!s || !ruler.h?.ready) return;
    const c = Math.cos(s[2]),
      n = Math.sin(s[2]),
      dz = 0.42;
    const X = s[0] + n * dz + c * (x - 0.35),
      Z = s[1] + c * dz - n * (x - 0.35);
    ruler.h.set([X, Y + TOP + 0.03, Z]);
    ruler.where = id;
  }
  let today = '';
  ctx.updates.push((dt, t, p, s) => {
    if (!s || today === day(s)) return;
    if (Math.abs(p.y - Y) > 30) return;
    if (!ruler.h?.ready) return;
    const first = !today;
    today = day(s);
    if (home.things.length) home.set?.(null);
    walkRuler(s.day);
    if (!first) {
      stock();
      messy();
    }
  });
  function review(api) {
    see()(api);
    const n = model.parts.length,
      h = model.height * 100;
    if (!n) return api.toast('An empty board on a plinth. Very conceptual.');
    const kinds = new Set(model.parts.map((p) => p.kind)).size,
      q = Math.min(1, (n / 12) * 0.5 + (h / 26) * 0.35 + kinds * 0.06),
      first = once(api, 'st-shown');
    if (first) {
      const b = api.S.best;
      b.model = Math.max(b.model, Math.min(0.62, q));
      api.fx({ sanity: q > 0.45 ? 8 : 2 });
    }
    api.sfx(q > 0.45 ? 'good' : 'ok');
    api.ask(
      q > 0.45 ? 'Mr Koh, passing by' : 'Someone on a stool',
      q > 0.7
        ? `${n} pieces, ${h.toFixed(0)} cm, and it stands by itself. "Who cut this? Clean."`
        : q > 0.45
          ? `"${kinds > 1 ? 'Two materials, good. ' : ''}I can see the idea. ${h > 15 ? 'Tall, ah.' : 'Go up one more floor.'}"`
          : '"Is it finished?" It is a fair question.',
      [['Nod slowly', 0]],
    );
  }

  // ================================================================ desk lamps: press the foot, turn the arm
  function lampAt(x, z, r = 0, c = '#2c2f33', on = 0) {
    const y = TOP,
      foot = lay(
        new Build().surface('metal').lathe(
          c,
          [
            [0, 0],
            [0.075, 0],
            [0.08, 0.004],
            [0.078, 0.014],
            [0.03, 0.022],
            [0.014, 0.03],
            [0.012, 0.05],
            [0, 0.05],
          ],
          0,
          0,
          0,
        ),
        x,
        y,
        z,
        r,
        shiny,
      ),
      arm = new Build()
        .surface('metal')
        .bar(c, [0, 0.04, 0], [-0.06, 0.3, 0], 0.0055, 10)
        .bar(c, [-0.06, 0.3, 0], [0.16, 0.46, 0.05], 0.0055, 10)
        .cyl(c, -0.06, 0.288, -0.012, 0.013, 0.024, 0.013, 12, 0, PI / 2)
        .cyl(c, 0.16, 0.448, 0.036, 0.011, 0.024, 0.011, 12, 0, PI / 2);
    if (!LOW)
      for (const s of [-1, 1])
        arm.tube(
          '#9aa0a4',
          Array.from({ length: 26 }, (_, i) => [
            0.004 - 0.052 * (i / 25) + 0.004 * Math.cos(i * 2.1),
            0.07 + 0.19 * (i / 25),
            s * 0.009 + 0.004 * Math.sin(i * 2.1),
          ]),
          0.0009,
          { seg: 3, steps: 60 },
        );
    arm
      .lathe(
        c,
        [
          [0.068, -0.03],
          [0.066, 0],
          [0.05, 0.036],
          [0.024, 0.058],
          [0.018, 0.07],
          [0, 0.071],
        ],
        0.19,
        0.41,
        0.06,
        { rz: 0.3 },
      )
      .lathe(
        '#f6f1e2',
        [
          [0, 0.05],
          [0.022, 0.05],
          [0.047, 0.032],
          [0.063, 0],
          [0.067, -0.03],
        ],
        0.19,
        0.41,
        0.06,
        { rz: 0.3 },
      )
      .ball('#fff8e6', 0.186, 0.415, 0.06, 0.02);
    const am = lay(arm, x, y, z, r, shiny),
      glow = new T.Mesh(new T.CircleGeometry(0.056, 24).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#ffe3a8' }));
    glow.position.set(0.196, 0.392, 0.06);
    glow.rotation.z = 0.3;
    am.add(glow);
    const [X, Z] = W(x + 0.18, z + 0.1),
      l = { x: X, y: Y + y + 0.42, z: Z, power: 5, range: 3.4, color: '#ffd9a0', day: 1 },
      set = (v) => {
        glow.visible = !!v;
        const i = ctx.lamps.indexOf(l);
        if (v && i < 0) ctx.lamps.push(l);
        if (!v && i >= 0) ctx.lamps.splice(i, 1);
      };
    set(on);
    ctx.button({ mesh: foot, toggle: true, value: on, axis: '-y', travel: 0.004, name: 'desk lamp', verb: 'press', on: { change: set } });
    ctx.knob({
      mesh: am,
      axis: 'y',
      min: -2.4,
      max: 2.4,
      turn: 4.8,
      value: 0,
      name: 'lamp arm',
      verb: 'turn',
      sound: 'squeak',
      on: {
        change: (v) => {
          const a = F.r;
          void a;
          const p = new T.Vector3(0.19, 0.39, 0.06).applyMatrix4(am.matrixWorld);
          l.x = p.x;
          l.z = p.z;
        },
      },
    });
    return set;
  }
  for (const [x, z, r, c] of K.lamps) {
    const o = { ...F };
    Object.assign(F, { x, z, r, c: Math.cos(r), s: Math.sin(r) });
    lampAt(0, 0, 0, c, Math.random() < 0.5 ? 1 : 0);
    Object.assign(F, o);
  }

  // ================================================================ light switches: three rockers by the notice panel
  inF('switch', () => {
    const pl = lay(new Build().surface('plastic').rbox('#f4f3ee', 0, 0, 0, 0.23, 0.1, 0.012, 0.005), -1.32, 1.15, -0.004);
    pl.name = 'plate';
    ['Section A', 'the middle', 'Section B'].forEach((n, i) => {
      const m = lay(
        new Build()
          .surface('plastic')
          .rbox('#ffffff', 0, 0, 0, 0.052, 0.07, 0.012, 0.004)
          .box('#c04a28', 0, 0.056, 0.0061, 0.012, 0.003, 0.0006, 0, 0, 0, 0),
        -1.32 + (i - 1) * 0.068,
        1.165,
        0.005,
        0,
        shiny,
      );
      ctx.button({
        mesh: m,
        toggle: true,
        value: 1,
        travel: 0.005,
        axis: '-z',
        name: `lights, ${n}`,
        on: {
          change: (v, h, api) => {
            see()(api);
            for (const q of lit)
              if (q.sec === i) {
                if (q.o) q.o.set({ color: v ? '#fff3dd' : '#5d5a54' });
                if (q.l) q.l.power = v ? q.p : 0.5;
              }
            if (!v && (api.hour > 18.5 || api.hour < 7)) {
              api.fx({ sanity: -1 });
              api.toast(
                pick([
                  '"EH." "Who." "WHO." Nineteen people, one voice.',
                  '"I was cutting!" says the dark.',
                  "In the dark you can hear Dinesh's render.",
                ]),
              );
            } else if (!v) api.toast('Daylight is enough, you decide, for everybody.');
          },
        },
      });
    });
  });

  // ================================================================ pantry: kettle, sink, microwave, fridge, noodles
  let hot = -1e9,
    boil = 0,
    steam = null,
    nood = [];
  function drink(api, t) {
    see()(api);
    if ((t.level ?? 0) < 0.06) return api.toast('Empty. Like your sketchbook.');
    const hotNow = t.hot && performance.now() - t.hot < 40000;
    t.set(t.level - 0.34);
    api.sfx('pour');
    if (once(api, 'st-drink')) api.fx({ energy: 4, sanity: 3 });
    api.toast(hotNow ? 'Hot water. Aunties are right about hot water.' : 'Room temperature. Room is eighteen degrees.');
  }
  inF('pantry', () => {
    const c = '#e9e7e1',
      b = new Build();
    b.surface('terrazzo')
      .rbox('#dcd9d1', 0, 0.86, 0, 2.6, 0.04, 0.6, 0.008)
      .surface('timber')
      .box('#c7ab7e', 0, 0.09, -0.02, 2.5, 0.57, 0.5)
      .box('#33363a', 0, 0, -0.03, 2.44, 0.09, 0.44)
      .box('#c7ab7e', -1.24, 0.66, -0.02, 0.02, 0.2, 0.5)
      .box('#c7ab7e', 1.24, 0.66, -0.02, 0.02, 0.2, 0.5)
      .box('#c7ab7e', 0, 0.66, -0.26, 2.5, 0.2, 0.02);
    for (let i = 0; i < 4; i++)
      b.rbox('#d9bf92', -0.93 + i * 0.62, 0.11, 0.237, 0.605, 0.53, 0.018, 0.004)
        .surface('metal')
        .bar('#3a3e42', [-0.93 + i * 0.62 - 0.08, 0.6, 0.262], [-0.93 + i * 0.62 + 0.08, 0.6, 0.262], 0.006, 10)
        .surface('timber');
    for (const x of [-0.93, 0.31, 0.93]) b.rbox('#d9bf92', x, 0.665, 0.237, 0.605, 0.188, 0.018, 0.004);
    // shelf above with the cups, splashback
    b.surface('tiles')
      .box('#dfe6e2', 0, 0.9, -0.292, 2.6, 0.52, 0.012)
      .surface('timber')
      .rbox('#d9bf92', 0.2, 1.5, -0.2, 1.5, 0.026, 0.2, 0.006)
      .surface('metal')
      .box('#3a3e42', -0.4, 1.36, -0.285, 0.02, 0.14, 0.02)
      .box('#3a3e42', 0.8, 1.36, -0.285, 0.02, 0.14, 0.02);
    // sink, tap
    b.surface('brushed')
      .rbox('#c3c9cb', 0.86, 0.9, 0.02, 0.52, 0.005, 0.4, 0.002)
      .box('#8d9498', 0.86, 0.9045, 0.02, 0.44, 0.0012, 0.32, 0, 0, 0, 0);
    for (let i = 0; i < 11; i++) b.box('#5b6266', 0.68 + i * 0.036, 0.9057, 0.02, 0.012, 0.0006, 0.28, 0, 0, 0, 0);
    b.surface('metal')
      .cyl('#dde1e2', 0.86, 0.9, -0.2, 0.022, 0.03, 0.018, 18)
      .tube(
        '#dde1e2',
        [
          [0.86, 0.92, -0.2],
          [0.86, 1.14, -0.2],
          [0.86, 1.21, -0.16],
          [0.86, 1.2, -0.07],
          [0.86, 1.15, -0.05],
        ],
        0.011,
        { seg: 12 },
      );
    // dish rack
    b.surface('plastic').rbox('#7fa8a0', 0.42, 0.9, 0.0, 0.26, 0.02, 0.36, 0.008);
    lay(b, 0, 0, 0);
    const [X, Z] = W(0, 0);
    ctx.rbox(X, Z, 2.6, 0.6, F.r, Y + 0.86, Y + 0.9);
    {
      const [a, d] = W(0.42, 0);
      ctx.rbox(a, d, 0.26, 0.36, F.r, Y + 0.89, Y + 0.92);
    }
    {
      const [a, d] = W(0.2, -0.2);
      ctx.rbox(a, d, 1.5, 0.2, F.r, Y + 1.5, Y + 1.526);
    }
    const tap = ctx.knob({
      mesh: lay(
        new Build()
          .surface('metal')
          .cyl('#dde1e2', 0, 0, 0, 0.014, 0.018, 0.013, 14)
          .rbox('#dde1e2', 0, 0.014, 0.034, 0.013, 0.009, 0.075, 0.004),
        0.93,
        0.93,
        -0.2,
        0,
        metal,
      ),
      axis: 'y',
      turn: 1.5,
      name: 'tap',
      on: { change: see() },
    });
    lay(new Build().surface('metal').cyl('#dde1e2', 0, 0, 0, 0.011, 0.06, 0.011, 12, 0, 0, PI / 2), 0.9, 0.905, -0.2, 0, metal);
    ctx.pour({
      from: { at: w3(0.86, 1.15, -0.05), flow: () => tap.value },
      into: ['kettle', 'cup', 'bottle', 'can'],
      color: '#cfe6ee',
      rate: 0.3,
      on: {
        level: (v, t) => {
          t.hot = 0;
        },
      },
    });
    // drawer with sticks and one metal fork
    const dr = lay(
      new Build()
        .surface('timber')
        .rbox('#d9bf92', 0, 0, 0.252, 0.605, 0.188, 0.018, 0.004)
        .box('#e9e2d2', 0, 0.02, 0, 0.57, 0.008, 0.48)
        .box('#e9e2d2', -0.282, 0.02, 0, 0.008, 0.09, 0.48)
        .box('#e9e2d2', 0.282, 0.02, 0, 0.008, 0.09, 0.48)
        .box('#e9e2d2', 0, 0.02, -0.236, 0.57, 0.09, 0.008)
        .surface('metal')
        .bar('#3a3e42', [-0.08, 0.15, 0.278], [0.08, 0.15, 0.278], 0.006, 10),
      -0.31,
      0.665,
      -0.015,
    );
    {
      const [a, d] = W(-0.31, -0.015);
      ctx.slider({ mesh: dr, axis: 'z', max: 0.36, mass: 3, name: 'drawer', solid: ctx.rbox(a, d, 0.57, 0.48, F.r, Y + 0.68, Y + 0.6935) });
    }
    for (let i = 0; i < 4; i++)
      drop('sticks', P.sticks(), -0.45 + i * 0.03, 0.695, -0.02, 0.05 * i, {
        mass: 0.02,
        kind: 'sticks',
        stuff: 'wood',
        name: 'chopsticks',
      });
    drop(
      'fork',
      new Build()
        .surface('metal')
        .box('#d5dadd', 0, 0.002, 0.02, 0.009, 0.0025, 0.12)
        .box('#d5dadd', 0, 0.003, -0.05, 0.022, 0.0025, 0.03)
        .box('#d5dadd', -0.008, 0.003, -0.078, 0.0032, 0.0022, 0.032)
        .box('#d5dadd', 0, 0.003, -0.078, 0.0032, 0.0022, 0.032)
        .box('#d5dadd', 0.008, 0.003, -0.078, 0.0032, 0.0022, 0.032),
      -0.2,
      0.695,
      -0.02,
      0.2,
      { mass: 0.05, kind: 'fork', stuff: 'metal', name: 'fork' },
      { mat: metal },
    );
    // mugs, noodles
    ['#efefe9', '#e2573a', '#3f6f8f'].forEach((k, i) =>
      drop(
        'mug',
        P.mug('#ffffff'),
        0.4 + (i % 2) * 0.09,
        0.921,
        -0.1 + i * 0.1,
        i,
        { shape: 'cyl', size: [0.078, 0.092, 0.078], mass: 0.3, kind: 'cup', name: 'mug', useText: 'Drink', use: drink, level: 0 },
        { tint: k },
      ),
    );
    ['Curry', 'Chicken', 'Prawn', 'Curry', 'Chicken'].forEach((n, i) => {
      const k = { Curry: '#e8b325', Chicken: '#4f9a4b', Prawn: '#d9402e' }[n],
        q = drop('noodle' + n, P.noodle(k), -0.4 + i * 0.13, 1.527, -0.2, i, {
          shape: 'cyl',
          size: [0.095, 0.1, 0.095],
          mass: 0.12,
          kind: 'noodle',
          stuff: 'paper',
          name: `cup noodles, ${n.toLowerCase()}`,
          level: 0,
          volume: 0.32,
          useText: 'Eat',
          back: 9999,
          use: eat,
          on: { grab: see((t, api) => note(api, 'st-nood', '$1.20 goes into the tin when you eat it. Pour hot water in and wait.')) },
        });
      q.flavour = n;
      nood.push(q);
    });
    lay(
      new Build().copy(P.tin('#c4322a')).surface('paper').box('#f3efe4', 0, 0.008, 0.0365, 0.045, 0.018, 0.001, 0, 0, 0, 0),
      0.12,
      0.9,
      0.12,
    );
    // kettle on its base, a lever that clicks up when it boils
    lay(P.kettlebase(), -0.18, 0.9, -0.04, 0, shiny);
    const ks = ctx.slot({
        at: w3(-0.18, 0.918, -0.04),
        r: 0.16,
        accepts: 'kettle',
        name: 'kettle base',
        on: {
          put: (t, api) => {
            see()(api);
          },
          take: () => {
            if (boil > 0) {
              boil = 0;
              lever.set(0);
            }
          },
        },
      }),
      kettle = drop(
        'kettle',
        P.kettle(),
        -0.18,
        0.918,
        -0.04,
        0.5,
        {
          shape: 'cyl',
          size: [0.17, 0.23, 0.17],
          mass: 1.1,
          kind: 'kettle',
          name: 'the good kettle',
          spout: [0.115, 0.19, 0],
          volume: 1.1,
          level: 0.15,
          fill: false,
          slot: ks,
        },
        { mat: shiny },
      );
    const lever = ctx.button({
      mesh: lay(new Build().surface('plastic').rbox('#c04a28', 0, 0, 0, 0.034, 0.014, 0.022, 0.005), -0.18, 0.912, 0.055),
      toggle: true,
      axis: '-y',
      travel: 0.007,
      name: 'boil',
      verb: 'switch on',
      on: {
        change: (v, h, api) => {
          see()(api);
          if (!v) {
            boil = 0;
            return;
          }
          const k = kettle.h;
          if (!ks.things.includes(k)) {
            api.toast('Click. A base heating the air.');
            setTimeout(() => h.set(0), 900);
            return;
          }
          if (k.level < 0.12) {
            api.toast('Almost no water in it. The tap is right there.');
            setTimeout(() => h.set(0), 500);
            return;
          }
          boil = 7 + k.level * 9;
        },
      },
    });
    steam = new T.InstancedMesh(
      new T.SphereGeometry(0.03, 10, 8),
      new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }),
      14,
    );
    steam.frustumCulled = false;
    steam.count = 0;
    grp.add(steam);
    const SP = L3(-0.06, 1.12, -0.04),
      M = new T.Matrix4();
    let st = 0;
    ctx.update((dt, t) => {
      if (!grp.visible) return;
      if (boil > 0) {
        boil -= dt;
        const k = 1 - Math.min(1, boil / 8);
        if (Math.random() < dt * (3 + k * 14)) S_('roll', [SP[0], Y + 1, SP[2]], 0.15 + k * 0.5, 1.4 + k);
        st = Math.max(st, k * 1.2);
        if (boil <= 0) {
          lever.set(0);
          hot = performance.now();
          kettle.h.hot = hot;
          S_('latch', [SP[0], Y + 1, SP[2]], 1);
          API?.toast('Click. It boils.');
          st = 5;
        }
      }
      if ((st -= dt * 0.5) > 0) {
        steam.count = 14;
        for (let i = 0; i < 14; i++) {
          const a = (t * 0.45 + i / 14) % 1,
            s = Math.min(1, st) * (0.3 + a * 1.6) * (1 - a);
          steam.setMatrixAt(
            i,
            M.makeScale(s, s, s).setPosition(
              SP[0] + Math.sin(i * 5 + t) * 0.05 * a,
              SP[1] + a * 0.42,
              SP[2] + Math.cos(i * 3 + t) * 0.05 * a,
            ),
          );
        }
        steam.instanceMatrix.needsUpdate = true;
      } else steam.count = 0;
      for (const q of nood) {
        const h = q.h;
        if (h?.cook && h.cook > 0) {
          h.cook -= dt;
          if (h.cook <= 0) {
            h.cook = 0;
            h.ready2 = 1;
            if (near([h.body.p.x, 0, h.body.p.z], 6)) API?.toast('Three minutes are up. Noodles ready, somewhere near you.');
          }
        }
      }
    });
    const isHot = () => performance.now() - hot < 75000;
    ctx.pour({
      from: 'kettle',
      into: ['cup', 'noodle', 'plant', 'bottle'],
      color: '#dcebee',
      rate: 0.2,
      on: {
        level: (v, t, api) => {
          see()(api);
          if (isHot()) t.hot = performance.now();
          if (t.kind === 'plant') return watered(t, api, isHot());
          if (t.kind === 'noodle' && v > 0.6 && !t.cook && !t.ready2) {
            if (!isHot()) {
              if (!t.cold) {
                t.cold = 1;
                api.toast('Cold water on noodles. You could also just chew them.');
              }
              return;
            }
            t.cook = 14;
            t.color = '#c98a3c';
            api.toast('Lid down with a scale ruler. Three minutes, that is about fifteen seconds here.');
          }
        },
        spill: (n, t, api) => {
          see()(api);
          if (n > 0.05 && api) note(api, 'st-spill', 'Water on the counter. At least it is not on a laptop.');
        },
      },
    });
    ctx.pour({
      from: (t) => t.kind === 'can' || t.kind === 'bottle',
      into: ['plant', 'cup'],
      color: '#cfe6ee',
      on: {
        level: (v, t, api) => {
          see()(api);
          if (t.kind === 'plant') watered(t, api, false);
        },
      },
    });
    async function eat(api, t) {
      see()(api);
      if (!t.ready2)
        return api.toast(t.cook ? 'Not yet. Smell it, that is allowed.' : 'Dry noodles. You are not there yet. Hot water first.');
      if (api.S.cash < 1.2) return api.toast('Not even noodle money. Nadia pretends not to see.');
      const f = once(api, 'st-noodle');
      api.sfx('burn');
      api.fx({ cash: -1.2, energy: f ? 13 : 5, sanity: f ? 5 : 0 });
      api.pass(12, false);
      const q = nood.find((n) => n.h === t);
      api.toast(
        {
          Curry: 'The whole studio smells of curry now. Three heads turn. You share.',
          Chicken: 'Perfect. You drink the soup looking at the ducts.',
          Prawn: 'There is no prawn in it. There is hope in it.',
        }[q?.flavour] ?? 'Gone in four minutes.',
        5,
      );
      t.set(0.02);
      t.ready2 = 0;
      t.eaten = 1;
      t.kind = 'trash';
    }
    // microwave
    const mw = [-0.86, 0.9, -0.03],
      g = new Build();
    g.surface('plastic')
      .box('#e8e8e4', 0, 0, 0, 0.5, 0.02, 0.36)
      .box('#e8e8e4', 0, 0.28, 0, 0.5, 0.018, 0.36)
      .box('#e8e8e4', 0, 0, -0.172, 0.5, 0.298, 0.016)
      .box('#e8e8e4', -0.242, 0, 0, 0.016, 0.298, 0.36)
      .rbox('#dcdcd8', 0.19, 0.0, 0, 0.12, 0.298, 0.36, 0.008)
      .box('#b9bdbc', -0.05, 0.02, -0.16, 0.37, 0.26, 0.004)
      .surface('glass')
      .cyl('#c6dadd', -0.05, 0.022, 0, 0.135, 0.005, 0.135, 28);
    lay(g, ...mw);
    {
      const [a, d] = W(mw[0], mw[2]);
      ctx.rbox(a, d, 0.5, 0.36, F.r, Y + 0.9, Y + 0.926);
      ctx.rbox(a, d, 0.5, 0.36, F.r, Y + 1.18, Y + 1.2);
    }
    const glow = lay(
      new T.Mesh(
        new T.PlaneGeometry(0.34, 0.24),
        new T.MeshBasicMaterial({ color: '#ffca6a', transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }),
      ),
      mw[0] - 0.05,
      mw[1] + 0.15,
      mw[2] - 0.1,
    );
    glow.visible = false;
    let run = 0,
      dead = '',
      inside = null;
    const door = ctx.hinge({
      mesh: (() => {
        const m = new Build()
          .surface('plastic')
          .rbox('#22252a', 0.19, 0, 0.012, 0.378, 0.296, 0.022, 0.006)
          .box('#3a3f45', 0.19, 0.05, 0.0235, 0.28, 0.19, 0.001, 0, 0, 0, 0)
          .surface('metal')
          .bar('#c9ced2', [0.355, 0.05, 0.045], [0.355, 0.25, 0.045], 0.007, 12);
        return lay(m, mw[0] - 0.25, mw[1] + 0.001, mw[2] + 0.18);
      })(),
      axis: '-y',
      max: 1.9,
      mass: 1.5,
      stuff: 'plastic',
      name: 'microwave door',
      on: {
        open: (h, api) => {
          see()(api);
          if (run > 0) {
            run = 0;
            dial.set(0, true);
            glow.visible = false;
          }
        },
      },
    });
    const plate = ctx.slot({
      at: w3(mw[0] - 0.05, mw[1] + 0.028, mw[2]),
      r: 0.14,
      accepts: (t) => door.value > 0.6 && t.size?.[0] < 0.3 && t.size[2] < 0.36,
      name: 'microwave',
      on: { put: (t) => (inside = t), take: () => (inside = null) },
    });
    const dial = ctx.knob({
      mesh: lay(
        new Build()
          .surface('plastic')
          .cyl('#26282b', 0, 0, 0, 0.03, 0.02, 0.027, 24, 0, PI / 2)
          .box('#ffffff', 0, 0.018, 0.0205, 0.004, 0.012, 0.002, 0, 0, 0, 0),
        mw[0] + 0.19,
        mw[1] + 0.075,
        mw[2] + 0.182,
      ),
      axis: 'z',
      min: 0,
      max: 60,
      turn: 5,
      name: 'timer',
      verb: 'wind up',
      on: {
        rest: (v, h, api) => {
          see()(api);
          if (v < 4 || run > 0) return;
          if (door.value > 0.1) {
            api.toast('It does not start with an open door. Good.');
            h.move(0);
            return;
          }
          if (dead === day(api.S)) {
            api.toast('Dead for today. The note says "WHO PUT METAL". You know who.');
            h.move(0);
            return;
          }
          run = v / 5;
          glow.visible = true;
        },
      },
    });
    ctx.update((dt, t) => {
      if (run <= 0) return;
      run -= dt;
      dial.set(Math.max(0, run * 5), true);
      if (inside?.body && Math.random() < dt * 9) S_('roll', inside.body.p, 0.35, 0.5);
      const met = inside && (['fork', 'ruler', 'can330'].includes(inside.kind) || inside.stuff === 'metal');
      if (met && Math.random() < dt * 9) {
        S_('spark', inside.body.p, 1, 0.7 + Math.random());
        glow.material.color.set(Math.random() < 0.5 ? '#bfe0ff' : '#ff8a3a');
      }
      if (run <= 0) {
        glow.visible = false;
        glow.material.color.set('#ffca6a');
        S_('metal', w3(0, 1, 0), 0.9, 1.6);
        if (met && API) {
          dead = day(API.S);
          API.sfx('zap');
          API.fx({ sanity: -4 });
          API.toast('Lightning in a box. Then silence. You killed the microwave, for today. Wen Xin whispers "wow".', 5.5);
          for (const q of lit)
            if (q.sec === 2 && q.o) {
              q.o.set({ color: '#5d5a54' });
              setTimeout(() => q.o.set({ color: '#fff3dd' }), 1400);
            }
        } else if (inside) {
          inside.hot = performance.now();
          if (inside.kind === 'lunch') {
            inside.warm = 1;
            API?.toast('Ding. Hot outside, Antarctica in the middle.');
          } else if (inside.kind === 'noodle' && inside.level > 0.5) {
            inside.ready2 = 1;
            API?.toast('Ding. Ready, and the cup is soft now.');
          } else if (inside.kind === 'ball') API?.toast('Ding. Warm failed plan.');
          else API?.toast('Ding.');
        } else API?.toast('Ding. One serving of hot air.');
      }
    });
    // fridge
    const fx2 = -1.72,
      fh = 1.42,
      fb = new Build();
    fb.surface('plastic')
      .box('#eceae4', 0, 0.03, -0.25, 0.56, fh, 0.02)
      .box('#eceae4', -0.272, 0.03, 0, 0.016, fh, 0.5)
      .box('#eceae4', 0.272, 0.03, 0, 0.016, fh, 0.5)
      .rbox('#eceae4', 0, fh, 0, 0.56, 0.05, 0.52, 0.01)
      .box('#33363a', 0, 0, 0, 0.5, 0.03, 0.46);
    for (const y of [0.05, 0.42, 0.78, 1.12])
      fb.surface(y < 0.1 ? 'plastic' : 'glass').box(y < 0.1 ? '#f7f6f2' : '#cfdfe2', 0, y, 0, 0.53, 0.012, 0.46);
    lay(fb, fx2, 0, 0.02);
    {
      const [a, d] = W(fx2, 0.02);
      for (const y of [0.05, 0.42, 0.78, 1.12]) ctx.rbox(a, d, 0.53, 0.46, F.r, Y + y - 0.02, Y + y + 0.012);
      ctx.rbox(a, d, 0.56, 0.52, F.r, Y + fh, Y + fh + 0.05);
    }
    const fl = new T.Mesh(
      new T.PlaneGeometry(0.5, fh - 0.06),
      new T.MeshBasicMaterial({ color: '#dff0f4', transparent: true, opacity: 0.0, depthWrite: false }),
    );
    lay(fl, fx2, fh / 2, -0.2);
    fl.rotation.y = F.r;
    const fd = new Build()
        .surface('plastic')
        .rbox('#f4f2ec', 0.28, 0, 0.03, 0.56, fh + 0.02, 0.05, 0.014)
        .surface('metal')
        .bar('#9aa0a4', [0.5, 0.6, 0.085], [0.5, 1.0, 0.085], 0.009, 12)
        .surface('paper')
        .box('#f0c93a', 0.2, 1.05, 0.0555, 0.075, 0.075, 0.001, 0, 0, 0.06, 0)
        .box('#e78fa5', 0.32, 0.98, 0.0555, 0.075, 0.075, 0.001, 0, 0, -0.1, 0)
        .box('#fbfaf4', 0.25, 0.72, 0.0555, 0.21, 0.15, 0.001, 0, 0, 0.03, 0)
        .surface('plastic')
        .ball('#c4322a', 0.25, 0.86, 0.058, [0.012, 0.012, 0.007], 10),
      fm = lay(fd, fx2 - 0.28, 0.035, 0.27);
    {
      const wd = ctx.rbox(...W(fx2, 0.3), 0.56, 0.05, F.r, Y, Y + fh);
      ctx.hinge({
        mesh: fm,
        axis: '-y',
        max: 1.9,
        mass: 9,
        solid: wd,
        push: false,
        closer: 0.25,
        stuff: 'plastic',
        name: 'fridge',
        on: {
          change: (v) => (fl.material.opacity = Math.min(0.55, v)),
          open: (h, api) => {
            see()(api);
            note(api, 'st-fridge', 'Everything in here has a name on it. None of the names is yours.');
          },
        },
      });
    }
    const food = (key, b, x, y, z, n, o, t) =>
      drop(key, b, fx2 + x, y, z, 0.2, { mass: 0.25, name: n, useText: 'Eat', back: 9999, ...o }, t);
    food('lunchP', P.lunch('#e78fa5'), -0.08, 0.793, 0.02, '"PRIYA. I counted."', {
      kind: 'lunch',
      stuff: 'plastic',
      use: (api, t) => {
        see()(api);
        api.sfx('ok');
        api.fx({ energy: once(api, 'st-lunch') ? (t.warm ? 14 : 8) : 0, sanity: -3 });
        api.flag('ateLunch', api.S.day + 1);
        api.toast('Her lunch. Excellent rice. You feel the whole weight of it.', 5);
        t.remove();
      },
    });
    food('lunchL', P.lunch('#8fc4dd'), 0.06, 0.433, 0.03, 'box from week 6', {
      kind: 'lunch',
      stuff: 'plastic',
      use: (api) => {
        see()(api);
        api.sfx('bad');
        api.fx({ sanity: -2 });
        api.toast('You open it one centimetre. It has a skyline.');
      },
    });
    for (let i = 0; i < 4; i++)
      food(
        'can330',
        P.can330('#ffffff'),
        -0.18 + i * 0.09,
        1.133,
        0.05,
        ['barley', 'grass jelly', 'chrysanthemum', 'barley'][i] + ' drink',
        {
          shape: 'cyl',
          mass: 0.33,
          kind: 'can330',
          stuff: 'metal',
          useText: 'Drink',
          use: (api, t) => {
            see()(api);
            api.sfx('zap');
            if (t.drunk) return api.toast('Empty. Recycling is by the landing.');
            if (api.S.cash < 1) return api.toast('One dollar into the tin first. You have less than that.');
            {
              const f = once(api, 'st-can');
              api.fx({ cash: -1, energy: f ? 6 : 2, sanity: f ? 1 : 0 });
            }
            api.toast('Cold. One dollar into the tin, honest.');
            t.drunk = 1;
            t.kind = 'trash';
          },
        },
        { tint: ['#e6d9a8', '#33302c', '#e8b325', '#e6d9a8'][i] },
      );
    food('mochi', new Build().surface('fabric').ball('#f3efe2', 0, 0.022, 0, [0.03, 0.022, 0.03]), 0.12, 0.793, 0.08, 'durian mochi', {
      shape: 'cyl',
      kind: 'food',
      stuff: 'rubber',
      mass: 0.05,
      use: (api, t) => {
        see()(api);
        if (once(api, 'mochi')) api.fx({ energy: 5, sanity: 3 });
        api.toast('Now everybody knows. For the next two hours, everybody knows.');
        t.remove();
      },
    });
  });
  // the plant: carry it, water it, do not boil it
  let grow = null;
  function watered(t, api, boiling) {
    if (!api) return;
    if (boiling) {
      if (!t.cooked) {
        t.cooked = 1;
        api.sfx('bad');
        api.flag('plant', 0);
        api.fx({ sanity: -4 });
        api.toast('That was from the kettle. Boiling. One leaf looks at you and lets go.', 5);
        grow?.(0);
        setTimeout(() => (t.cooked = 0), 20000);
      }
      return;
    }
    if (!once(api, 'plantDay')) return;
    const w = Math.min(5, (api.flag('plant') ?? 0) + 1);
    api.flag('plant', w);
    grow?.(w);
    api.fx({ sanity: 3 + w });
    api.toast(
      [
        'Very dead. A label says "Mr Cantilever, since 2023". You water it anyway.',
        'Wait. Is that a leaf? One. Green. You tell nobody.',
        'Two leaves. Uncle Rahmat has turned the pot towards the light.',
        'Three. Somebody gave it a little scale figure for company.',
        'It is an actual plant. The studio has a mother now, and it is you.',
      ][w - 1],
      5.5,
    );
  }
  inF('plant', () => {
    const b = new Build();
    b.surface('concrete')
      .lathe(
        '#d5d1c7',
        [
          [0, 0],
          [0.12, 0],
          [0.126, 0.008],
          [0.16, 0.24],
          [0.166, 0.246],
          [0.166, 0.262],
          [0.15, 0.262],
          [0.144, 0.22],
        ],
        0,
        0,
        0,
      )
      .surface('fabric')
      .cyl('#4a3a2b', 0, 0.2, 0, 0.14, 0.02, 0.146, 20)
      .surface('timber')
      .tube(
        '#7d6242',
        [
          [0, 0.21, 0],
          [0.01, 0.36, 0.01],
          [-0.02, 0.5, 0],
          [0.02, 0.64, 0.02],
        ],
        (t) => 0.011 - 0.006 * t,
        { seg: 8 },
      );
    for (let i = 0; i < 6; i++) {
      const a = i * 2.1,
        y = 0.38 + i * 0.05;
      b.tube(
        '#7d6242',
        [
          [0, y, 0],
          [Math.cos(a) * 0.09, y + 0.1, Math.sin(a) * 0.09],
          [Math.cos(a) * 0.19, y + 0.13, Math.sin(a) * 0.19],
        ],
        (t) => 0.006 - 0.004 * t,
      );
      b.sheet(
        ['#9c7b46', '#86683a', '#b0935a'][i % 3],
        Build.at(Math.cos(a) * 0.19, y + 0.12, Math.sin(a) * 0.19, -a + PI / 2, 1.1),
        5,
        7,
        (u, v, o) => {
          const s = Math.sin(PI * (v * 0.94 + 0.03));
          o.set((u - 0.5) * 0.06 * s, 0.012 * Math.sin(u * 9 + v * 4), v * 0.11);
        },
        { both: true },
      );
    }
    const m = lay(b, 0, 0.02, 0);
    const L = [0, 1, 2, 3, 4].map((i) => {
      const a = i * 1.35,
        q = new Build()
          .surface('plastic')
          .sheet(
            '#6fae4e',
            Build.at(Math.cos(a) * 0.05, 0.36 + i * 0.07, Math.sin(a) * 0.05, -a + PI / 2, -0.5),
            6,
            9,
            (u, v, o) => {
              const s = Math.sin(PI * (v * 0.95 + 0.025)) ** 0.8;
              o.set((u - 0.5) * 0.09 * s, 0.03 * Math.sin(v * 2.6) - 0.05 * v * v + Math.abs(u - 0.5) * 0.03, v * 0.15);
            },
            { both: true },
          )
          .mesh(mat);
      q.visible = false;
      m.add(q);
      return q;
    });
    grow = (n) => L.forEach((q, i) => (q.visible = i < n));
    let set = -1;
    ctx.updates.push((dt, t, p, s) => {
      const n = s?.flags?.plant ?? 0;
      if (n !== set) {
        set = n;
        grow(n);
      }
    });
    ctx.thing({
      mesh: m,
      at: w3(0, 0.02, 0),
      r: F.r,
      shape: 'cyl',
      size: [0.32, new T.Box3().setFromObject(m).getSize(new T.Vector3()).y, 0.32],
      mass: 3.6,
      kind: 'plant',
      stuff: 'ceramic',
      name: 'Mr Cantilever',
      fill: false,
      level: 0,
      volume: 1,
      stays: true,
      on: {
        grab: see(),
        hit: (v, t, api) => {
          if (v > 3.2 && api) {
            api.fx({ sanity: -2 });
            api.toast('Soil everywhere. He has survived worse. He has survived us.');
          }
        },
      },
    });
  });
  drop.water = inF('sill', () =>
    drop(
      'wcan',
      new Build()
        .surface('metal')
        .lathe(
          '#5d8f7a',
          [
            [0, 0],
            [0.07, 0],
            [0.074, 0.004],
            [0.07, 0.12],
            [0.062, 0.13],
            [0.06, 0.128],
            [0.066, 0.01],
            [0, 0.008],
          ],
          0,
          0,
          0,
        )
        .tube(
          '#5d8f7a',
          [
            [0.06, 0.03, 0],
            [0.13, 0.09, 0],
            [0.19, 0.16, 0],
          ],
          (t) => 0.013 - 0.005 * t,
          { seg: 10 },
        )
        .lathe(
          '#5d8f7a',
          [
            [0.008, 0],
            [0.022, 0.022],
            [0.021, 0.026],
            [0, 0.027],
          ],
          0.187,
          0.156,
          0,
          { rz: -0.85 },
        )
        .tube(
          '#5d8f7a',
          [
            [-0.02, 0.128, 0],
            [-0.04, 0.2, 0],
            [-0.11, 0.17, 0],
            [-0.068, 0.05, 0],
          ],
          0.007,
          { seg: 8 },
        ),
      26.6,
      0.801,
      0.3,
      0.4,
      {
        shape: 'cyl',
        size: [0.15, 0.13, 0.15],
        mass: 0.7,
        kind: 'can',
        stuff: 'metal',
        name: 'watering can',
        spout: [0.2, 0.17, 0],
        volume: 0.8,
        level: 0.7,
        useText: 'Water',
        use: (api, t) => {
          see()(api);
          if (t.level < 0.06) return api.toast('Empty. The tap is in the pantry.');
          t.set(t.level - 0.2);
          api.sfx('pour');
          const p = e.P0;
          if (p && p.z > -13 && p.z < -10 && p.x < -36) {
            if (joy(api, 'planter', { sanity: 4 })) api.toast('The ferns drip onto level 3. "Eh! Who!" You step back.');
            else api.toast('Any more and the canteen gets an indoor waterfall.');
          } else api.toast('You water the floor. It does not grow.');
        },
      },
    ),
  );
  await ctx.breath?.();

  // ================================================================ lockers: twelve doors, things behind them
  inF('lockers', () => {
    for (const [a, b] of [
      [0, 2],
      [9, 12],
    ]) {
      const [X, Z] = W((a + b) * 0.2, 0);
      ctx.rbox(X, Z, (b - a) * 0.4, 0.5, F.r, Y, Y + 1.93);
    }
    {
      const [X, Z] = W(2.2, 0);
      for (const [y0, y1] of [
        [0, 0.0525],
        [0.96, 0.9975],
        [1.9, 1.93],
      ])
        ctx.rbox(X, Z, 2.8, 0.49, F.r, Y + y0, Y + y1);
      for (let i = 2; i <= 9; i++) {
        const [U, V] = W(i * 0.4, 0);
        ctx.rbox(U, V, 0.012, 0.48, F.r, Y + 0.05, Y + 1.9);
      }
    }
    const lk = [
      'Not yours. It smells of oranges and regret.',
      'Empty, except for one sock and a site plan.',
      '"IF YOU CAN READ THIS, CLOSE IT." Fair.',
      'Six empty bubble tea cups, washed. For a model, says the label.',
      'A tie. For the final crit, or for the job interview after it.',
    ];
    let ln = 0;
    const col = ['#d6d5cf', '#d6d5cf', '#a9c23a', '#7c5d78'],
      door = new Build()
        .surface('metal')
        .rbox('#ffffff', 0.194, 0, 0, 0.388, 0.908, 0.016, 0.005)
        .box('#e2e2dd', 0.194, 0.02, -0.0095, 0.34, 0.86, 0.004);
    door.surface('plastic').rbox('#2e3134', 0.34, 0.4, 0.009, 0.026, 0.1, 0.012, 0.004);
    for (let i = 0; i < 5; i++) door.box('#8d9092', 0.16, 0.76 + i * 0.018, 0.0082, 0.18, 0.006, 0.0012, 0, 0, 0, 0);
    const names = {};
    for (let i = 2; i < 9; i++)
      for (let j = 0; j < 2; j++) {
        const k = (i * 7 + j * 5) % 9,
          y = 0.08 + j * 0.924,
          mine = i === 5 && j === 1;
        names[i + '' + j] = 1;
        lots.add(
          'ldoor',
          door,
          L3(i * 0.4 + 0.006, y, 0.25),
          F.r,
          {
            axis: '-y',
            max: 2.1,
            mass: 2.4,
            stuff: 'metal',
            name: mine ? 'your locker' : `locker ${i * 2 + j + 1}`,
            on: {
              open: (h, api) => {
                see()(api);
                if (mine) joy(api, 'locker', { sanity: 3 }, 'Three failed models, one umbrella, dry shampoo, and a jumper for the aircon.');
                else if ((i + j) % 3 === 1 && !h.told) {
                  h.told = 1;
                  note(api, `st-l${i}${j}`, lk[ln++ % lk.length]);
                }
              },
            },
          },
          { type: 'hinge', tint: mine ? '#d9693f' : k === 2 ? col[2] : k === 6 ? col[3] : col[0] },
        );
      }
    const put = (i, j, key, b, x, o, dy = 0, t) =>
      drop(key, b, (i + 0.5) * 0.4 + x, (j ? 1.005 : 0.053) + dy, o.z ?? -0.02, o.r ?? 0.2, o, t);
    put(5, 1, 'jumper', P.jumper(), 0.02, {
      mass: 0.5,
      kind: 'cloth',
      stuff: 'cloth',
      name: 'your jumper',
      useText: 'Wear',
      use: (api) => {
        see()(api);
        api.sfx('cloth');
        if (!joy(api, 'jumper', { energy: 6, sanity: 2 }, 'Warm. It smells of balsa and week 5.'))
          api.toast('Already warm. Two jumpers is a decision.');
      },
    });
    put(5, 1, 'shampoo', P.can('#b98a96'), -0.13, {
      shape: 'cyl',
      mass: 0.2,
      kind: 'spray',
      stuff: 'metal',
      name: 'dry shampoo',
      z: 0.12,
      useText: 'Spray',
      use: (api) => {
        see()(api);
        api.sfx('zap');
        if (!joy(api, 'shampoo', { sanity: 5 }, 'You are a new person from the ears up.')) api.toast('You are now mostly powder.');
      },
    });
    put(5, 1, 'umbrella', P.umbrella(), 0.14, {
      shape: 'cyl',
      size: [0.06, 0.76, 0.06],
      mass: 0.4,
      kind: 'umbrella',
      stuff: 'cloth',
      name: 'umbrella',
      z: -0.14,
      r: 0,
    });
    put(5, 0, 'shoes', P.shoes(), 0, { mass: 0.6, kind: 'shoes', stuff: 'cloth', name: 'site shoes' });
    put(3, 0, 'parcel', P.parcel(), 0, { mass: 0.8, kind: 'box', stuff: 'paper', name: 'parcel, still taped' });
    put(3, 1, 'toy', P.ball('#d9693f', 5), 0, {
      shape: 'ball',
      mass: 0.03,
      bounce: 0.75,
      stuff: 'rubber',
      kind: 'ball',
      name: 'stress ball',
    });
    put(7, 1, 'bearp', P.plushie('#a9cbe0'), 0.02, { mass: 0.1, kind: 'toy', stuff: 'cloth', bounce: 0.4, name: "someone's bear" });
    put(7, 0, 'umbrella', P.umbrella(), -0.05, {
      shape: 'cyl',
      size: [0.06, 0.76, 0.06],
      mass: 0.4,
      kind: 'umbrella',
      stuff: 'cloth',
      name: 'umbrella',
      r: 0,
    });
    put(4, 1, 'mugl', P.mug('#a9c23a'), 0, {
      shape: 'cyl',
      size: [0.078, 0.092, 0.078],
      mass: 0.3,
      kind: 'cup',
      name: 'the missing mug',
      useText: 'Drink',
      use: drink,
      level: 0,
    });
    put(8, 0, 'bagl', P.bag('#8b3f36'), 0, { mass: 1.6, kind: 'bag', stuff: 'cloth', name: 'gym bag, heroic', r: 0.1 });
    put(6, 0, 'tubel', P.roll(0.6, '#c79d6b', 0.045), 0, {
      mass: 0.3,
      kind: 'roll',
      stuff: 'paper',
      name: 'drawing tube',
      r: PI / 2 - 0.3,
    });
  });

  // ================================================================ blinds: pull the bar
  inF('sill', () => {
    for (let k = 0; k < (LOW ? 3 : 5); k++) {
      const x = [30.4, 27.57, 24.74, 21.9, 33.2][k],
        sheet = lay(new Build().surface('fabric').box('#d6d6d0', 0, -1, 0, 1.36, 1, 0.006), x, 3.12, 0.1),
        bar = lay(
          new Build()
            .surface('metal')
            .rbox('#9a9d9e', 0, -0.03, 0, 1.38, 0.03, 0.022, 0.007)
            .surface('plastic')
            .cyl('#e9e9e6', 0, -0.075, 0, 0.009, 0.05, 0.012, 12),
          x,
          3.1,
          0.1,
        ),
        fit = (v) => {
          sheet.scale.y = Math.max(0.05, v);
          sheet.updateMatrix();
        };
      ctx.slider({
        mesh: bar,
        axis: '-y',
        min: 0,
        max: 1.9,
        value: [1.55, 1.2, 1.5, 0.5, 1.4][k],
        mass: 1,
        catch: 0,
        reach: 3.6,
        stuff: 'cloth',
        name: 'blind',
        on: {
          change: (v) => fit(v),
          rest: (v, h, api) => {
            see()(api);
            if (v < 0.9 && !h.said) {
              h.said = 1;
              const n = api.hour > 19 || api.hour < 6.5;
              joy(
                api,
                'blind',
                { sanity: 3 },
                n
                  ? 'Building 5 is still lit. Someone at the lasers is waving. No, dancing.'
                  : 'Building 5, so close you can read their whiteboard. The Fab Lab queue is already long.',
              );
            }
          },
        },
      });
      fit([1.55, 1.2, 1.5, 0.5, 1.4][k]);
    }
  });

  // ================================================================ whiteboard, trace paper on the big table
  const pens = (y, x, z, n, id) =>
    INK.slice(0, n).forEach((c, i) =>
      drop('marker' + c, P.marker(c), x + i * 0.16, y, z, PI / 2 + 0.1 * (i % 2), {
        mass: 0.02,
        kind: 'marker',
        ink: c,
        stuff: 'plastic',
        name: 'marker',
        on: { grab: see() },
      }),
    );
  inF('board', () => {
    const face = new T.Mesh(new T.PlaneGeometry(2.5, 1.25), new T.MeshStandardMaterial({ color: '#fdfdfb', roughness: 0.25 }));
    lay(face, 0, 1.4, 0.0165);
    let was = null;
    ctx.surface({
      mesh: face,
      w: 2.5,
      h: 1.25,
      tools: ['pen', 'eraser'],
      colors: INK,
      save: 'st-schedule',
      reach: 3.2,
      draw: (g, w, h) => g.drawImage(bT.image, B.board[0], B.board[1], B.board[2], B.board[3], 0, 0, w, h),
      on: {
        change: (v, h, api) => {
          see()(api);
          if (was === null) was = v;
          if (v < was * 0.45 && !h.shame) {
            h.shame = 1;
            api.fx({ sanity: -3 });
            api.sfx('bad');
            api.toast("You wiped the review schedule. Twelve people now believe they are at 10 o'clock.", 5.5);
          } else if (Math.abs(v - was) > 0.002)
            joy(api, 'doodle', { sanity: 4 }, 'Your mark on the schedule. Somebody will write "same" under it by tonight.');
          was = v;
        },
      },
    });
    const tr = lay(new Build().surface('metal').rbox('#b4b7b9', 0, 0, 0, 2.3, 0.012, 0.1, 0.004), 0, 0.728, 0.07);
    tr.name = 'tray';
    const [X, Z] = W(0, 0.07);
    ctx.rbox(X, Z, 2.3, 0.1, F.r, Y + 0.72, Y + 0.74);
    pens(0.7405, -0.45, 0.07, 4);
    drop('eraser', P.eraser(), 0.45, 0.7405, 0.07, 0.1, {
      mass: 0.08,
      kind: 'eraser',
      stuff: 'plastic',
      name: 'board eraser',
      on: { grab: see() },
    });
  });
  inF('big', () => {
    const m = new T.Mesh(new T.BoxGeometry(0.84, 0.0012, 0.594), new T.MeshStandardMaterial({ color: '#f6efd6', roughness: 0.7 }));
    lay(m, -0.72, TOP, 0.42, 0.05);
    ctx.surface({
      mesh: m,
      face: 'y',
      w: 0.84,
      h: 0.594,
      tools: ['pen', 'eraser', 'tape'],
      colors: ['#26282b', '#cf2f2a', '#2467a8'],
      width: { pen: 0.0035 },
      save: 'st-trace',
      draw: (g, w, h) => {
        g.globalAlpha = 0.28;
        g.drawImage(
          cT.image,
          (C.l1[0] * cT.image.width) / 1024,
          (C.l1[1] * cT.image.width) / 1024,
          (C.l1[2] * cT.image.width) / 1024,
          (C.l1[3] * 0.92 * cT.image.width) / 1024,
          w * 0.08,
          h * 0.06,
          w * 0.84,
          h * 0.86,
        );
        g.globalAlpha = 1;
      },
      on: {
        change: (v, h, api) => {
          see()(api);
          if (joy(api, 'st-trace1', { sanity: 4 })) {
            api.S.best.site = Math.min(1, api.S.best.site + 0.02);
            api.toast('You trace over the plan and move one wall. Everything else says thank you.');
          }
        },
      },
    });
    drop('penK', P.pen('#26282b'), -0.2, TOP, 0.35, 0.7, { mass: 0.012, kind: 'pen', ink: '#26282b', name: 'fineliner' });
    drop('penR', P.pen('#d8352a'), -0.22, TOP, 0.5, 0.2, { mass: 0.012, kind: 'pen', ink: '#cf2f2a', name: 'red pen' });
    // building blocks without a purpose: stack, knock over, stack
    const n = LOW ? 9 : 18;
    for (let i = 0; i < n; i++) {
      const c = ['#9cc7de', '#e07a4a', '#f3f1ea', '#e2c998'][i % 4],
        k = i % 5,
        cyl = k === 4,
        x = 0.2 + (i % 6) * 0.075 - 0.18,
        z = -0.6 + Math.floor(i / 6) * 0.08;
      drop(
        cyl ? 'blockC' : 'block' + (k % 2),
        cyl
          ? new Build().surface('timber').cyl('#ffffff', 0, 0, 0, 0.022, 0.055, 0.022, 20)
          : new Build().surface('timber').box('#ffffff', 0, 0, 0, k % 2 ? 0.055 : 0.04, k % 2 ? 0.028 : 0.04, 0.04),
        x,
        TOP,
        z,
        (i % 3) * 0.1,
        { shape: cyl ? 'cyl' : 'box', mass: 0.06, kind: 'block', stuff: 'wood', name: 'block' },
        { tint: c },
      );
    }
  });
  // glue table: scraps to sweep, two dollars under them
  function trash(t, api) {
    if (t.o?.mess) {
      left--;
      if (left <= 0 && joy(api, 'tidy', { sanity: 7 })) {
        api.sfx('good');
        api.flag('tidied', api.S.day + 1);
        api.toast('A clean desk. You did not even do your own. Tomorrow somebody will find out who it was.', 5);
      } else if (left > 0 && left % 3 === 0) api.toast(`${left} more things and one can see the table.`);
      return;
    }
    if (t.kind === 'piece') {
      pieces.all.delete(t);
      api.toast('Into the bin. The offcut box is crying.');
    }
  }
  inF('glue', () => {
    for (let i = 0; i < (LOW ? 6 : 10); i++) {
      const a = i * 2.4;
      drop(
        'scrap' + (i % 2),
        i % 2
          ? new Build().surface('paper').box('#ffffff', 0, 0, 0, 0.11, 0.005, 0.045)
          : new Build().surface('paper').prism(
              '#ffffff',
              [
                [-0.05, -0.03],
                [0.06, -0.02],
                [-0.03, 0.04],
              ],
              0,
              0,
              0,
              0.005,
              { bevel: 0.001 },
            ),
        0.22 + Math.cos(a) * 0.12 * (0.4 + (i % 3) * 0.3),
        TOP + 0.005 + (i % 4) * 0.006,
        0.06 + Math.sin(a) * 0.1,
        a,
        { mass: 0.03, kind: 'scrap', stuff: 'paper', name: 'offcut' },
        { tint: ['#c3bfb4', '#f3f1ea', '#e2c998', '#9cc7de'][i % 4] },
      );
    }
    drop(
      'coin',
      new Build()
        .surface('metal')
        .cyl('#d9b64a', 0, 0, 0, 0.0125, 0.0022, 0.0125, 24)
        .cyl('#c9ced2', 0, 0.0006, 0, 0.008, 0.002, 0.008, 18),
      0.23,
      TOP + 0.003,
      0.07,
      0,
      {
        shape: 'cyl',
        mass: 0.02,
        kind: 'coin',
        stuff: 'metal',
        name: 'a coin',
        useText: 'Keep',
        back: 9999,
        use: (api, t) => {
          see()(api);
          api.sfx('metal');
          api.fx({ cash: 2 });
          api.toast('Two dollars, glued down. Now not glued down.');
          t.remove();
        },
      },
      { mat: metal },
    );
  });

  // ================================================================ Kai Ting's nine foam towers. The orange one is called Gerald
  const nine = [];
  {
    const s = spots.seat['2e2'];
    if (s) {
      const o = { ...F };
      const c = Math.cos(s[2]),
        n = Math.sin(s[2]);
      for (let i = 0; i < 9; i++) {
        const u = (i % 5) * 0.14 - 0.36,
          v = 0.5 + Math.floor(i / 5) * 0.15,
          x = s[0] + c * -u + n * v,
          z = s[1] - n * -u + c * v,
          w = 0.05 + (i % 3) * 0.012,
          h = 0.07 + ((i * 5) % 7) * 0.013,
          b = new Build().surface('fabric');
        b.box('#ffffff', 0, 0, 0, w, h, w);
        if (i % 3 === 0) b.box('#ffffff', w * 0.32, 0, 0, w * 0.7, h * 0.55, w * 0.8);
        if (i % 3 === 1) b.box('#ffffff', 0, h, 0, w * 0.6, h * 0.35, w * 0.7);
        const ger = i === 7;
        nine.push(
          lots.add(
            'ks' + (i % 3) + ((i * 5) % 7),
            b,
            [x, TOP, z],
            s[2] + i * 0.03,
            {
              mass: 0.04,
              kind: 'tower',
              stuff: 'foam',
              name: ger ? 'Gerald' : `iteration ${i + 1}`,
              back: 9999,
              on: {
                grab: see((t, api) => {
                  if (ger) note(api, 'st-ger', '"That is Gerald," says Kai Ting, without looking up.');
                }),
                rest: (t) => fell(t, ger),
              },
            },
            { tint: ger ? '#e07a4a' : '#9cc7de' },
          ),
        );
      }
      Object.assign(F, o);
    }
  }
  let cross = 0;
  function fell(t, ger) {
    const far = t.body.p.distanceTo(t.home.p);
    if (far < 0.12 || !API || performance.now() - cross < 9000) return;
    const floor = t.body.p.y < Y + 0.3;
    if (!floor && far < 0.6) return;
    cross = performance.now();
    if (floor) API.fx({ sanity: -3 });
    API.sfx('bad');
    API.toast(
      ger
        ? 'Kai Ting: "GERALD." The whole row stops cutting.'
        : pick(['Kai Ting: "Iteration nine is not a football."', 'Kai Ting picks it up, blows on it, puts it back. Looks at you.']),
      4.5,
    );
    setTimeout(() => {
      for (const q of nine) if (q.h?.body && !q.h.held && q.h.body.p.distanceTo(q.h.home.p) > 0.1) q.h.goHome();
    }, 6000);
  }
  // ================================================================ a desk that nobody has cleaned since week 5
  let left = 0;
  const rubbish = [];
  function messy() {
    left = rubbish.length;
    for (const q of rubbish)
      if (q.h?.hidden) {
        q.h.hidden = false;
        q.h.node.visible = true;
        q.h.goHome();
      }
  }
  {
    const s = spots.seat['4w2'];
    if (s) {
      const c = Math.cos(s[2]),
        n = Math.sin(s[2]),
        P9 = [
          ['noodle', P.noodle('#4f9a4b')],
          ['noodle2', P.noodle('#d9402e')],
          ['noodle', P.noodle('#4f9a4b')],
          ['kopib', P.kopi('#8a5a34')],
          ['kopib', P.kopi('#8a5a34')],
          ['bobam', P.boba('#c99a6b')],
          ['ball0', P.ball('#f6f4ec', 3)],
          ['ball0', P.ball('#f6f4ec', 3)],
          ['canm', P.can330('#c4322a')],
        ];
      P9.forEach(([k, b], i) => {
        const u = (i % 5) * 0.15 - 0.3,
          v = 0.42 + Math.floor(i / 5) * 0.17 + (i % 2) * 0.05;
        rubbish.push(
          lots.add('m-' + k, b, [s[0] + c * -u + n * v, TOP + 0.001, s[1] - n * -u + c * v], i, {
            shape: k.startsWith('ball') ? 'ball' : 'cyl',
            mass: 0.05,
            kind: 'trash',
            mess: 1,
            stuff: k.startsWith('can') ? 'metal' : 'paper',
            name: [
              'noodle cup, crusty',
              'noodle cup',
              'noodle cup, brave',
              'kopi bag',
              'kopi bag',
              'bubble tea, week 5',
              'failed plan',
              'failed plan',
              'empty can',
            ][i],
            on: { grab: see() },
          }),
        );
      });
      left = rubbish.length;
    }
  }
  let paid = 0;
  ctx.updates.push((dt, t, p, s) => {
    const f = s?.flags;
    if (!f || !API) return;
    if (f.tidied !== undefined && f.tidied === s.day && paid !== s.day + 1 && Math.abs(p.y - Y) < 2 && p.x > -68 && p.z < -38) {
      paid = s.day + 1;
      API.fx({ cash: 2, sanity: 3 });
      API.toast('A yellow note on your screen: "thanks, whoever you are". Two dollars under it.', 5);
    }
    if (f.ateLunch !== undefined && f.ateLunch === s.day && Math.abs(p.y - Y) < 2 && p.x > -68 && p.z < -38) {
      API.flag('ateLunch', -1);
      API.fx({ sanity: -4 });
      API.toast('Email to all: "To the person who ate my lunch: it had a name on it. So do you."', 6);
    }
  });

  // ================================================================ speaker, fan
  inF('speaker', () => {
    let vol = 0.5,
      tune = 1,
      step = 0,
      tt = 0;
    const pos = w3(0, 0.55, 0),
      PENT = [
        [0, 3, 7, 10, 12, 10, 7, 3],
        [0, 4, 7, 11, 14, 11, 7, 4],
        [0, 5, 7, 12, 7, 5, 3, 5],
      ];
    const kn = ctx.knob({
      mesh: lay(
        new Build()
          .surface('metal')
          .cyl('#c9ced2', 0, 0, 0, 0.017, 0.014, 0.016, 24)
          .box('#22262a', 0, 0.014, 0.009, 0.0025, 0.001, 0.01, 0, 0, 0, 0),
        0.085,
        0.605,
        0,
        0,
        shiny,
      ),
      axis: 'y',
      value: 0.5,
      name: 'volume',
      on: {
        change: (v, h, api) => {
          see()(api);
          vol = v;
          ctx.studioLed.set({ color: v > 0.03 ? ['#ff7ac0', '#6fb6ff', '#ffc34d'][tune] : '#333' });
          if (v > 0.93 && !h.loud) {
            h.loud = 1;
            api.toast('Section B stands up as one person. Then dances, slightly.');
            setTimeout(() => (h.loud = 0), 30000);
          }
        },
      },
    });
    void kn;
    ['city pop', 'rain sounds', 'Mandopop'].forEach((n, i) =>
      ctx.button({
        mesh: lay(
          new Build().surface('plastic').cyl(['#ff7ac0', '#6fb6ff', '#ffc34d'][i], 0, 0, 0, 0.0105, 0.007, 0.0095, 18),
          -0.09 + i * 0.045,
          0.604,
          0.0,
          0,
          shiny,
        ),
        axis: '-y',
        travel: 0.004,
        name: n,
        on: {
          press: (h, api) => {
            see()(api);
            tune = i;
            ctx.studioLed.set({ color: ['#ff7ac0', '#6fb6ff', '#ffc34d'][i] });
            joy(
              api,
              'spk',
              { sanity: 4 },
              [
                'Shoulders start to move in Section B. Cutting speed up ten percent.',
                'It is also actually raining. Now nobody can tell which is which.',
                'By the second chorus the whole back row is singing. Quietly. With feeling.',
              ][i],
            );
          },
        },
      }),
    );
    ctx.update((dt) => {
      if (vol < 0.03 || !near(pos, 12)) return;
      tt -= dt;
      const beat = [0.23, 0.31, 0.36][tune];
      ctx.studioSpk.forEach((k, i) => {
        const s = 1 + Math.max(0, tt / beat) * 0.14 * vol;
        k.set({ w: (i ? 0.07 : 0.1) * s, h: (i ? 0.07 : 0.1) * s });
      });
      if (tt > 0) return;
      tt = beat;
      const q = PENT[tune],
        bar = Math.floor(step / 16) % 4,
        root = [0, -4, -7, -2][bar],
        n = q[step % 8] + root;
      step++;
      if (tune === 1) {
        S_('pour', pos, 0.16 * vol, 2 + Math.random());
        if (step % 5) return;
      }
      S_('glass', pos, 0.34 * vol, 0.5 * 2 ** (n / 12));
      if (step % 4 === 0) S_('thud', pos, 0.4 * vol, 0.9);
      if (step % 4 === 2) S_('click', pos, 0.35 * vol, 0.6);
    });
  });
  inF('fan', () => {
    const f = ctx.studioFan,
      bl = new T.Group(),
      g = new Build().surface('plastic');
    for (let i = 0; i < 3; i++)
      g.sheet(
        '#7fb0bd',
        Build.at(0, 0, 0, 0, 0, i * 2.094),
        LOW ? 5 : 12,
        LOW ? 5 : 12,
        (u, v, o) => {
          const r = 0.03 + v * 0.165,
            a = (u - 0.5) * (0.6 + v * 0.75);
          o.set(Math.sin(a) * r, Math.cos(a) * r, (u - 0.5) * 0.055);
        },
        { both: true },
      );
    g.ball('#dfe5e6', 0, 0, 0.012, [0.034, 0.034, 0.02]);
    bl.add(g.mesh(mat));
    bl.position.set(...L3(0, 1.2, 0.08));
    bl.rotation.y = F.r;
    grp.add(bl);
    let spd = 0,
      want = 1,
      tick = 0;
    const base = L3(0, 1.2, 0.08),
      dx = Math.sin(F.r),
      dz = Math.cos(F.r);
    ctx.knob({
      mesh: lay(
        new Build()
          .surface('plastic')
          .cyl('#c4532d', 0, 0, 0, 0.022, 0.018, 0.019, 22, 0, PI / 2)
          .box('#fff', 0, 0.008, 0.02, 0.003, 0.01, 0.001, 0, 0, 0, 0),
        0,
        0.98,
        0.03,
      ),
      axis: 'z',
      min: 0,
      max: 3,
      steps: 3,
      value: 1,
      turn: 3.6,
      name: 'fan',
      verb: 'turn',
      on: {
        change: (v, h, api) => {
          see()(api);
          want = v;
          if (v === 3) api.toast('Speed three. Every loose sheet in front of it says goodbye.');
        },
      },
    });
    ctx.update((dt) => {
      spd += (want * 7 - spd) * Math.min(1, dt * 1.4);
      if (spd > 0.05) bl.children[0].rotation.z += spd * dt * 2.2;
      if (want < 2 || (tick -= dt) > 0 || !near(base, 7)) return;
      tick = 0.12;
      for (const k of ['ball', 'scrap', 'piece', 'plane', 'sheet'])
        for (const h of ctx.hands?.things?.(k) ?? []) {
          if (!h.body || h.held || h.slot || h.carrier) continue;
          const x = h.body.p.x - base[0],
            z = h.body.p.z - base[2],
            d = Math.hypot(x, z);
          if (d > 1.1 * want || d < 0.05 || (x * dx + z * dz) / d < 0.8 || h.mass > 0.12) continue;
          h.wake();
          const p = (want * 0.5) / (0.4 + d);
          h.body.v.x += dx * p;
          h.body.v.z += dz * p;
          h.body.v.y += 0.25 * p;
        }
    });
  });

  // ================================================================ sofa, bed, beanbags, benches
  const soft = (api, k, fx, mins, t) => {
    see()(api);
    if (once(api, k)) {
      api.fx(fx);
      if (mins) api.pass(mins, false);
      api.toast(t, 5);
    }
  };
  inF('sofa', () => {
    const [X, Z] = W(0, 0.05);
    ctx.rbox(X, Z, 2.1, 0.75, F.r, Y, Y + 0.43);
    const [U, V] = W(0, -0.33);
    ctx.rbox(U, V, 2.1, 0.2, F.r, Y + 0.4, Y + 0.75);
    for (const x of [-0.44, 0.44]) {
      const [a, b] = W(x, 0.1);
      ctx.seat({
        at: [a, Y, b],
        h: F.r,
        height: 0.44,
        kind: 'sofa',
        on: {
          sit: (h, api) =>
            soft(api, 'sofa', { energy: 4, sanity: 3 }, 5, 'The sofa has a hole that is exactly your shape. Or it made you that shape.'),
        },
      });
    }
  });
  inF('bed', () => {
    const [a, b] = W(0, 0);
    ctx.seat({
      at: [a, Y, b],
      h: F.r + 0,
      height: 0.42,
      kind: 'bed',
      name: 'camp bed',
      on: {
        sit: (h, api) =>
          soft(
            api,
            'st-bed',
            { energy: 8, sanity: 3 },
            15,
            'Fifteen minutes. The ceiling is all ducts. One red pipe goes to the end, turns once, and stops. Somebody drew that turn.',
          ),
      },
    });
  });
  inF('bags', () => {
    for (const [x, z, r] of [
      [0, 0.1, 0],
      [1.03, -0.45, 0.2],
    ]) {
      const [a, b] = W(x, z);
      ctx.seat({
        at: [a, Y, b],
        h: F.r + r,
        height: 0.36,
        kind: 'sofa',
        name: 'beanbag',
        on: { sit: (h, api) => soft(api, 'st-bean', { energy: 5, sanity: 3 }, 8, 'Standing up again takes four attempts and one friend.') },
      });
    }
  });
  for (const [x, z, r, l] of fr.benches ?? [])
    for (const s of [-0.45, 0.45])
      ctx.seat({
        at: [x + Math.cos(r) * s * (l / 2), Y, z - Math.sin(r) * s * (l / 2)],
        h: Math.abs(r) < 0.1 ? PI : x < -60 ? -PI / 2 : PI / 2,
        height: 0.45,
        kind: 'bench',
        on: {
          sit: (h, api) =>
            soft(
              api,
              'bench',
              { energy: 4, sanity: 4 },
              8,
              pick([
                'Warm air, no screens. Your eyes remember how to look far.',
                'A plane comes over, low, wheels down. You count the windows.',
                'You hear the piano from the Campus Centre. Wrong note, same place, every day.',
              ]),
            ),
        },
      });
  inF('critbench', () => {
    for (const z of [11.6, 12.6, 13.6]) {
      const [a, b] = W(-1.4, z);
      ctx.seat({ at: [a, Y, b], h: F.r + PI / 2, height: 0.47, kind: 'bench' });
    }
  });
  inF('lounge', () => {
    for (let i = 0; i < 4; i++) {
      const a = -0.1 + ((PI + 0.2) * (i + 0.5)) / 4,
        [x, z] = W(Math.cos(a) * 1.5, Math.sin(a) * 1.5);
      ctx.seat({
        at: [x, Y, z],
        h: Math.atan2(-Math.cos(a), -Math.sin(a)),
        height: 0.43,
        kind: 'sofa',
        on: {
          sit: (h, api) =>
            soft(
              api,
              'lounge',
              { energy: 4, sanity: 4 },
              6,
              'The round sofa. Four conversations go on at once and all of them are about glue.',
            ),
        },
      });
    }
  });
  inF('arch', () => {
    for (const [x, s] of [
      [1.02, -1],
      [-1.02, 1],
    ])
      for (const z of [-0.7, 0.1]) {
        const [a, b] = W(x, z);
        ctx.seat({
          at: [a, Y, b],
          h: F.r + (s * PI) / 2,
          height: 0.4,
          kind: 'bench',
          on: {
            sit: (h, api) =>
              soft(
                api,
                'arch',
                { sanity: 5 },
                5,
                'Inside it smells of cardboard. Year 2, 2024, eleven nights. The label says "temporary".',
              ),
          },
        });
      }
  });
  inF('recycle', () => {
    ['paper', 'cans', 'plastic'].forEach((n, i) => {
      ctx.slot({
        at: w3((i - 1) * 0.44, 0.86, 0),
        r: 0.17,
        accepts: (t) => ['ball', 'scrap', 'trash', 'can330', 'plane', 'cup0'].includes(t.kind),
        swallow: true,
        name: n,
        sound: 'plastic',
        on: {
          put: (t, api) => {
            see()(api);
            const ok = (i === 0) === (t.stuff === 'paper') && (i === 1) === (t.stuff === 'metal');
            api.sfx(ok ? 'good' : 'bad');
            if (ok) joy(api, 'recyc', { sanity: 3 });
            api.toast(ok ? 'Right hole. The planet nods.' : `That was not ${n}. A tiny sigh comes out of the bin.`);
            trash(t, api);
          },
        },
      });
    });
  });
  await ctx.breath?.();

  // ================================================================ review space: pin your set, bring your model, projector
  inF('crit', () => {
    const pins = [],
      kinds = [
        ['l0', 1.14, 0.8, 0.76, 1.64],
        ['l6', 1.14, 0.8, 1.94, 1.64],
        ['p0', 1.0, 1.41, 4.36, 2.15],
      ];
    for (const [, w, h, x, y] of kinds) {
      const s = ctx.slot({
        at: w3(x, y - h / 2, 0.215),
        r: 0.5,
        accepts: (t) => t.kind === 'sheet',
        yaw: F.r,
        rot: [PI / 2, 0, 0],
        name: 'free place on the wall',
        on: {
          put: (t, api) => {
            see()(api);
            api.sfx('click');
            const n = pins.filter((q) => q.things.length).length;
            if (n < pins.length)
              return api.toast(n === 1 ? 'Pinned. Step back, tilt your head, lie to yourself.' : 'Two up. One hole left.');
            const sec = pins.find((q) => q.things[0]?.name === 'your section'),
              mid = sec && Math.abs(sec.pos.y - Y - 1.24) < 0.5;
            if (once(api, 'pinup')) {
              api.fx({ sanity: mid ? 8 : 4 });
              if (mid) api.S.best.panels = Math.min(1, Math.max(api.S.best.panels, 0.2) + 0.05);
            }
            api.sfx('good');
            api.toast(
              mid
                ? 'All three up, the section at eye level. "Tall jury, short jury, all have eyes," says Mr Koh, pleased.'
                : 'All three up. Mr Koh looks up, up, up at your section. "For giraffes?"',
              5.5,
            );
          },
          take: () => {},
        },
      });
      pins.push(s);
    }
    const [tx, tz] = [6.6, 1.35];
    at(tx, tz, 0.08, () => {
      const tb = new Build().surface('plastic').rbox('#ecebe5', 0, 0.71, 0, 2.2, 0.03, 0.85, 0.008).surface('metal');
      for (const i of [-1, 1]) for (const j of [-1, 1]) tb.rbox('#aeb1b3', i * 1.02, 0, j * 0.36, 0.04, 0.71, 0.04, 0.006);
      lay(tb, 0, 0, 0);
      const [X, Z] = W(0, 0);
      ctx.rbox(X, Z, 2.2, 0.85, F.r, Y + 0.71, Y + 0.74);
      [
        ['l0', 1.0, 0.706, 'your section'],
        ['l6', 1.0, 0.706, 'your perspective'],
        ['p0', 0.78, 1.1, 'your elevation'],
      ].forEach(([id, w, h, n], i) => {
        const m = new T.Mesh(sheetGeo(C[id], w, h), pc);
        m.castShadow = true;
        ctx.thing({
          mesh: (grp.add(m), m),
          at: w3([-0.56, 0.02, 0.62][i], 0.741 + i * 0.0045, 0.02 * i),
          r: F.r + (i === 2 ? PI / 2 + 0.05 : 0.04 * i),
          size: [w, 0.008, h],
          mass: 0.09,
          kind: 'sheet',
          stuff: 'paper',
          name: n,
          drag: 1.1,
          stays: false,
          on: {
            grab: see(),
            hit: (v, t, api) => {
              if (v > 4 && api) api.toast('A corner folds. That corner will be the only thing the jury sees.');
            },
          },
        });
      });
      for (let i = 0; i < 6; i++)
        lots.add(
          'tack',
          new Build()
            .surface('plastic')
            .cyl('#ffffff', 0, 0, 0, 0.0055, 0.003, 0.0055, 12)
            .cyl('#ffffff', 0, 0.003, 0, 0.003, 0.006, 0.0045, 12),
          L3(1.02 + (i % 3) * 0.03, 0.74, 0.36 + Math.floor(i / 3) * 0.03),
          i,
          {},
          { type: null, tint: ['#d8352a', '#2b62a8', '#e8b325'][i % 3] },
        );
    });
    // an empty plinth for the model from your desk
    at(5.4, 3.0, 0.1, () => {
      lay(new Build().surface('plaster').box('#f1efe9', 0, 0.03, 0, 0.42, 0.93, 0.42).box('#8f8d87', 0, 0, 0, 0.37, 0.03, 0.37), 0, 0, 0);
      const [X, Z] = W(0, 0);
      ctx.rbox(X, Z, 0.42, 0.42, F.r, Y, Y + 0.96);
      const s = ctx.slot({
        at: w3(0, 0.961, 0),
        r: 0.3,
        accepts: ['base', 'model'],
        yaw: F.r,
        name: 'empty plinth',
        on: {
          put: (t, api) => {
            see()(api);
            if (t.kind === 'model') api.toast('The model from week 3 gets its day in the sun. It leans into it.');
          },
        },
      });
      s.o.crit = true;
      const lb = lay(new Build().surface('paper').box('#fbfaf5', 0, 0, 0, 0.16, 0.09, 0.0015, 0, 0, 0, 0), 0, 0.7, 0.2115);
      lb.name = 'label';
    });
    // projector: a screen on a pull bar, a switch, a focus ring
    const cv = document.createElement('canvas');
    cv.width = LOW ? 512 : 1024;
    cv.height = LOW ? 288 : 576;
    const g = cv.getContext('2d'),
      tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const bmap = bT.image,
      beam = new T.Mesh(new T.PlaneGeometry(2.9, 1.63), new T.MeshBasicMaterial({ map: tex }));
    lay(beam, 10.4, 1.88, 0.232);
    let on = 0,
      focus = 0.25,
      page = 0;
    const show = () => {
      g.fillStyle = '#0d0e10';
      g.fillRect(0, 0, cv.width, cv.height);
      const q = Math.abs(focus - 0.6) * 26;
      g.filter = q > 0.6 ? `blur(${((q * cv.width) / 1024).toFixed(1)}px)` : 'none';
      if (!page) g.drawImage(bmap, B.slide[0], B.slide[1], B.slide[2], B.slide[3], 0, 0, cv.width, cv.height);
      else {
        const R = C[['l0', 'l6', 'l3', 'l7'][page - 1]],
          k = cT.image.width / 1024;
        g.fillStyle = '#f7f5ef';
        g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(cT.image, R[0] * k, R[1] * k, R[2] * k, R[3] * k, cv.width * 0.12, cv.height * 0.03, cv.width * 0.76, cv.height * 0.95);
      }
      g.filter = 'none';
      tex.needsUpdate = true;
    };
    show();
    beam.visible = false;
    const cloth = lay(new Build().surface('fabric').box('#f8f7f2', 0, -1, 0, 3.04, 1, 0.004), 10.4, 2.76, 0.222),
      bar = lay(
        new Build()
          .surface('metal')
          .rbox('#c9ccce', 0, -0.03, 0, 3.08, 0.03, 0.03, 0.009)
          .surface('plastic')
          .tube(
            '#e9e9e6',
            [
              [0, -0.03, 0.01],
              [0, -0.1, 0.012],
              [0, -0.16, 0.01],
            ],
            0.004,
          )
          .ball('#e9e9e6', 0, -0.17, 0.01, 0.014),
        10.4,
        2.76,
        0.226,
      ),
      fit = (v) => {
        cloth.scale.y = Math.max(0.03, v);
        beam.visible = !!on && v > 1.55;
      };
    let scr = 0;
    ctx.slider({
      mesh: bar,
      axis: '-y',
      max: 1.75,
      value: 0.35,
      mass: 2,
      catch: 0,
      reach: 3.2,
      stuff: 'cloth',
      name: 'screen',
      on: {
        change: (v) => {
          scr = v;
          fit(v);
        },
      },
    });
    fit(0.35);
    scr = 0.35;
    const ped = new Build()
      .surface('timber')
      .rbox('#cfae7c', 0, 0.98, 0, 0.46, 0.025, 0.36, 0.008)
      .surface('metal')
      .bar('#3a3e42', [0, 0.01, 0], [0, 0.98, 0], 0.018, 14)
      .cyl('#3a3e42', 0, 0, 0, 0.2, 0.014, 0.19, 24)
      .surface('plastic')
      .rbox('#26282b', 0, 1.004, -0.02, 0.24, 0.05, 0.14, 0.012);
    at(8.9, 1.1, 0, () => {
      lay(ped, 0, 0, 0);
      const [X, Z] = W(0, 0);
      ctx.disc(X, Z, 0.2, Y, Y + 1.0);
      const say = (api) => {
        see()(api);
        if (on && scr <= 1.55) note(api, 'st-scr', 'The projector paints the wall. Pull the screen down first.');
      };
      ctx.button({
        mesh: lay(new Build().surface('plastic').cyl('#c4532d', 0, 0, 0, 0.013, 0.008, 0.012, 20), -0.085, 1.054, -0.02, 0, shiny),
        axis: '-y',
        toggle: true,
        name: 'projector',
        verb: 'switch',
        on: {
          change: (v, h, api) => {
            on = v;
            say(api);
            fit(scr);
            if (v)
              joy(api, 'proj', { sanity: 3 }, 'Your interim slides, still open since week 5. The title has a typo. It always had a typo.');
          },
        },
      });
      for (const s of [-1, 1])
        ctx.button({
          mesh: lay(
            new Build().surface('plastic').rbox('#dfe3e4', 0, 0, 0, 0.03, 0.008, 0.024, 0.003),
            -0.02 + s * 0.02,
            1.054,
            -0.02,
            0,
            shiny,
          ),
          axis: '-y',
          travel: 0.004,
          name: s > 0 ? 'next slide' : 'slide back',
          on: {
            press: (h, api) => {
              page = (page + s + 5) % 5;
              show();
              say(api);
            },
          },
        });
      ctx.knob({
        mesh: lay(
          new Build()
            .surface('metal')
            .cyl('#c9ced2', 0, 0, 0, 0.021, 0.016, 0.02, 28)
            .box('#c4532d', 0, 0.016, 0.012, 0.003, 0.001, 0.012, 0, 0, 0, 0),
          0.075,
          1.054,
          -0.02,
          0,
          shiny,
        ),
        axis: 'y',
        value: 0.25,
        name: 'focus',
        on: {
          change: (v, h, api) => {
            see()(api);
            focus = v;
            show();
            if (Math.abs(v - 0.6) < 0.03 && on) joy(api, 'focus', { sanity: 3 }, 'Sharp. Now everybody can read the typo.');
          },
        },
      });
    });
  });
  // models under glass: lift the cover
  for (const i of [0, 1])
    inF('case' + i, () => {
      const gm = new T.MeshPhysicalMaterial({
          color: '#cfe4e6',
          transparent: true,
          opacity: 0.2,
          roughness: 0.05,
          side: T.DoubleSide,
          depthWrite: false,
        }),
        g = new T.Mesh(new T.BoxGeometry(1.24, 0.66, 0.74).translate(0, 0.33, 0.37), gm);
      g.renderOrder = 2;
      const ed = new Build().surface('metal');
      for (const [a, b] of [
        [
          [-0.62, 0, 0],
          [0.62, 0, 0],
        ],
        [
          [-0.62, 0, 0.74],
          [0.62, 0, 0.74],
        ],
        [
          [-0.62, 0.66, 0.74],
          [0.62, 0.66, 0.74],
        ],
        [
          [-0.62, 0.66, 0],
          [0.62, 0.66, 0],
        ],
        [
          [-0.62, 0, 0.74],
          [-0.62, 0.66, 0.74],
        ],
        [
          [0.62, 0, 0.74],
          [0.62, 0.66, 0.74],
        ],
        [
          [-0.62, 0.66, 0],
          [-0.62, 0.66, 0.74],
        ],
        [
          [0.62, 0.66, 0],
          [0.62, 0.66, 0.74],
        ],
      ])
        ed.bar('#b9bfc2', a, b, 0.004, 6);
      g.add(ed.mesh(metal));
      lay(g, 0, 0.801, -0.37);
      ctx.hinge({
        mesh: g,
        axis: '-x',
        max: 1.25,
        mass: 4,
        stuff: 'glass',
        name: 'glass cover',
        on: {
          open: (h, api) => {
            see()(api);
            note(api, 'st-case', '"A+, and the wind load is real." You are holding the lid. You could check.');
          },
        },
      });
      drop(
        'best',
        (() => {
          const b = new Build().surface('timber');
          b.box('#b78d5c', 0, 0, 0, 0.2, 0.012, 0.18);
          for (let k = 0; k < 7; k++) {
            const w = 0.15 - (k % 3) * 0.014;
            b.surface('paper')
              .box(k % 2 ? '#f3f1ea' : '#e8dcc3', (k % 3) * 0.008, 0.012 + k * 0.058, 0, w, 0.004, w * 0.86)
              .surface('timber');
            if (k < 6)
              for (const [p, r] of [
                [-1, -1],
                [1, -1],
                [-1, 1],
                [1, 1],
              ])
                b.box('#e2c998', p * 0.052, 0.016 + k * 0.058, r * 0.044, 0.004, 0.054, 0.004);
          }
          return b.surface('paper').box('#f3f1ea', 0.02, 0.012, 0, 0.034, 0.38, 0.034);
        })(),
        0.38,
        0.801,
        0.02,
        0.2 * i,
        {
          mass: 0.3,
          size: [0.2, 0.4, 0.18],
          kind: 'model',
          stuff: 'wood',
          name: "last year's A+",
          back: 60,
          on: {
            grab: see((t, api) =>
              joy(api, 'case', { sanity: 3 }, 'It weighs almost nothing. Up close there is one fingerprint, in glue. That is the award.'),
            ),
            hit: (v, t, api) => {
              if (v > 1.6 && api) {
                api.fx({ sanity: -5 });
                api.sfx('bad');
                api.toast('You dropped an A+. Two floors came off. It is now a B, with atmosphere.', 5);
              }
            },
          },
        },
      );
    });

  // ================================================================ corridor: paper planes over the courtyard
  const fly = flyer(ctx, {
    P0: () => e.P0,
    land: (t, d, dy) => {
      if (!API || d < 3) return;
      const best = API.flag('planeBest') ?? 0;
      if (d > best) API.flag('planeBest', Math.round(d * 10) / 10);
      API.toast(
        `${d.toFixed(1)} m${dy > 3 ? `, and ${Math.round(dy / 4.6)} floors down. "OI!" says the courtyard` : ''}.${d > best && best ? ' New record.' : ''}`,
      );
      if (d > 9) joy(API, 'plane', { sanity: 6 });
    },
  });
  world0(() => {
    const X = -50,
      Z = -40.95;
    const [a, b] = [X, Z];
    at(a, b, 0.14, () => {
      lay(
        new Build()
          .surface('timber')
          .rbox('#c7a072', 0, 0.62, 0, 0.7, 0.03, 0.3, 0.008)
          .surface('metal')
          .bar('#3a3e42', [-0.26, 0, 0], [-0.26, 0.62, 0], 0.012, 10)
          .bar('#3a3e42', [0.26, 0, 0], [0.26, 0.62, 0], 0.012, 10)
          .rbox('#3a3e42', -0.26, 0, 0, 0.05, 0.014, 0.28, 0.005)
          .rbox('#3a3e42', 0.26, 0, 0, 0.05, 0.014, 0.28, 0.005),
        0,
        0,
        0,
      );
      const [U, V] = W(0, 0);
      ctx.rbox(U, V, 0.7, 0.3, F.r, Y + 0.6, Y + 0.65);
      for (let i = 0; i < 4; i++)
        drop('plane', P.plane(), -0.258 + i * 0.172, 0.66, (i % 2) * 0.03 - 0.015, 0, {
          ...planeOpts,
          on: {
            grab: see((t, api) => note(api, 'st-plane', 'Trace paper, folded by an engineer. Throw it over the parapet.')),
            throw: fly,
          },
        });
    });
  });
  function world0(f) {
    const o = { ...F };
    Object.assign(F, { x: 0, z: 0, r: 0, c: 1, s: 0 });
    try {
      return f();
    } finally {
      Object.assign(F, o);
    }
  }
  // ping pong
  inF('pong', () => {
    const bat = (c) =>
      new Build()
        .surface('timber')
        .rbox('#c79d6b', 0, 0, 0.115, 0.028, 0.02, 0.1, 0.008)
        .surface('rubber')
        .prism(
          c,
          Array.from({ length: LOW ? 16 : 44 }, (_, i) => {
            const a = (i / (LOW ? 16 : 44)) * 2 * PI;
            return [Math.cos(a) * 0.075, Math.sin(a) * 0.08];
          }),
          0,
          0.003,
          0,
          0.013,
          { bevel: 0.002 },
        );
    for (const [z, c, r] of [
      [1.0, '#c4322a', 0.4],
      [-1.0, '#22262a', 3.5],
    ])
      drop('bat' + c, bat(c), 0.3, 0.761, z, r, {
        mass: 0.17,
        size: [0.15, 0.02, 0.24],
        bounce: 0.75,
        kind: 'bat',
        stuff: 'wood',
        name: 'bat',
        on: { grab: see() },
      });
    let run = 0,
      last = 0;
    for (let i = 0; i < 3; i++)
      drop('pball', new Build().surface('plastic').ball('#f6a13a', 0, 0.02, 0, 0.02), -0.4 + i * 0.12, 0.761, 1.1 - i * 0.06, 0, {
        shape: 'ball',
        mass: 0.02,
        bounce: 0.88,
        kind: 'ball',
        stuff: 'plastic',
        name: 'ping pong ball',
        roll: 0.05,
        back: 30,
        on: {
          grab: see(),
          hit: (v, t, api) => {
            const n = performance.now();
            if (v < 0.5) return;
            run = n - last < 900 ? run + 1 : 1;
            last = n;
            if (run === 6 && api) {
              see()(api);
              joy(api, 'pong', { sanity: 4 });
              api.toast('Six bounces. Clarence stops to watch, tube on his shoulder.');
            }
          },
        },
      });
  });
  lots.done();
}
