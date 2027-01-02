// The way to Dunman High and back. The school itself is only built when somebody goes there for the first time.
import { X0, W, L, P as B, HOLE, SITE, ROAD, ARANG, DRIVE, inn, FH } from './dhs_plan.js';
export const part = { kind: 'place', order: 180, title: 'the way to Dunman High', weight: 2 };
const pick = (a) => a[Math.floor(Math.random() * a.length)],
  FARE = 1.9,
  MIN = 35,
  LAST = 23.5 * 60;
export default async function (ctx, { T }) {
  const far = (p) => p.x > X0 - 900;
  let ready = null,
    K = null;
  ctx.isFar = far;
  const get = (f) => import(`./${f}.js`).catch(() => import(`./${f}.js?again=${Date.now()}`)),
    PARTS = ['site', 'blocks', 'court', 'rooms', 'play'];
  /** All files first: a lost connection must not leave half a school. */
  const build = () =>
    (ready ??= (async () => {
      const t0 = performance.now(),
        [V0, K0, ...M] = await Promise.all(
          ['../../places/landscape/landscape_veg', 'dhs_kit', ...PARTS.map((m) => 'dhs_' + m)].map((f) =>
            get(f).catch((e) => {
              if (!(e instanceof SyntaxError)) throw e;
              console.error(`${f}:`, e.message);
              return { default() {} };
            }),
          ),
        ).catch((e) => {
          ready = null;
          throw e;
        }),
        veg0 = V0.createVeg(ctx, T);
      K = K0.createKit(ctx, T);
      const n0 = ctx.scene.children.length;
      for (const [i, m] of PARTS.entries()) {
        try {
          await M[i].default(ctx, T, K, veg0);
        } catch (e) {
          console.error(`dhs_${m}:`, e.stack ?? e);
        }
        await ctx.breath?.();
      }
      for (const m of ['scoutroom', 'scouts', 'pioneer']) {
        try {
          const q = await get('dhs_' + m);
          await q.default(ctx, T, K);
        } catch (e) {
          console.error(`dhs_${m}:`, e.stack ?? e);
        }
        await ctx.breath?.();
      }
      try {
        await K.squad?.bodies.prepare(ctx.breath);
      } catch (e) {
        console.error('scouts:', e.stack ?? e);
      }
      veg0.build(ctx.scene);
      const near = (p, u, v, d) => {
          for (let i = 1; i < p.length; i++) {
            const [a, b] = [p[i - 1], p[i]],
              dx = b[0] - a[0],
              dz = b[1] - a[1],
              t = Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            if (Math.hypot(u - a[0] - dx * t, v - a[1] - dz * t) < d) return true;
          }
          return false;
        },
        oval = K.oval(45.6, 16),
        grass = (x, z) => {
          const [u, v] = L(x, z);
          if (Math.hypot(u, v) < 21.2) return Math.hypot(u - K.statue.u, v - K.statue.v) > 3;
          if (
            !inn(SITE, u, v) ||
            inn(oval, u, v) ||
            (u > -145 && u < -54 && v > 12 && v < 44.2) ||
            (u > -166 && u < -143 && v > -58 && v < 3 && Math.abs((u + 203.5) * 0.96505 + (v + 38) * -0.26205 - 48.3) < 4.2) ||
            (u > 1 && u < 33 && v > 49 && v < 62) ||
            Math.hypot(u + 156, v - 27) < 2 ||
            (u > -35 && u < 15 && v > -138 && v < -66) ||
            (u > -1 && u < 8 && v < -30 && v > -70) ||
            (Math.hypot(u, v) < 48 && Math.hypot(u, v) > 21)
          )
            return false;
          for (const [p] of ALL) if (inn(p, u, v)) return false;
          for (const k in DRIVE) if (near(DRIVE[k], u, v, k === 'gate' ? 5.4 : 4.2)) return false;
          return !near(
            [
              [-46, 16],
              [-46, -20],
            ],
            u,
            v,
            3,
          );
        };
      ctx.update((dt, t, p) => {
        if (far(p)) veg0.step(p.x, p.y, p.z, grass);
      });
      veg0.step(X0, 0, 0, grass);
      for (const o of ctx.scene.children.slice(n0))
        o.traverse((m) => {
          for (const q of [m.material].flat()) if (q) sheltered(q);
        });
      const q = K.bus?.D(3.6, 1.7) ?? [-31, 76],
        w = K.at(q[0], 0, q[1]);
      home.at = w;
      ctx.places.dhsBack = { x: w[0], y: 0, z: w[2], h: 0 };
      for (const [id, n, u, y, v] of [
        ['dhsCourt', 'Zhengxinyuan 正心园', 6, 0, 2],
        ['dhsCanteen', 'Canteen', -102, 0, -31],
        ['dhsTrack', 'Running track', ...((c) => [c[0], 0, c[1]])(K.tw(38, 57))],
        ['dhsFlag', 'Parade square', -132, 0, 36],
        ['dhsStage', 'Performing arts centre', -5.4, 0, -118],
        ['dhsClass', 'Classroom', 28.6, FH, -11.2],
        ['dhsFire', 'Scouts, camp side', -156, 0, 29.5],
        ['dhsRoof', 'Tennis on the roof', -70, 12.15, -27],
      ]) {
        ctx.placeName?.(id, n);
        ctx.place(id, ...K.at(u, y, v));
      }
      ctx.placeName?.('dhsBack', 'Train back to SUTD');
      ctx.took = { ...ctx.took, dhsAll: Math.round(performance.now() - t0) };
    })());
  // ---- the ride
  const ride = async (api, there) => {
    const late = api.S.min >= 24 * 60,
      poor = api.S.cash < FARE,
      no = (t) => {
        api.sfx('bad');
        api.toast(t, 2.6);
      },
      B0 = ctx.bikes?.on;
    if (B0 ? ['walk', 'tumble', 'down'].includes(B0.phase) : ctx.game) return no(B0 ? 'Bike first, then the train.' : 'Finish this first.');
    if (there) {
      if (api.S.min >= LAST) return no('No more trains that way tonight. The last one left at 11.30 pm.');
      if (poor) {
        api.sfx('bad');
        api.toast(`The gate wants $${FARE.toFixed(2)}. You have less.`, 2.4);
        return;
      }
    }
    api.sfx('tick');
    let ok = true;
    if (ctx.hands?.seat) ctx.hands.stand(true);
    await api.fade(async () => {
      if (there) {
        try {
          await ctx.late(build);
        } catch (e) {
          console.error('dhs:', e.stack ?? e);
          ok = false;
          return;
        }
      }
      if (ctx.bikes?.on) ctx.game = null;
      /* off the bike: it stays where it is */ api.pass(MIN, false);
      api.fx({ cash: -FARE });
      if (there) {
        const p = W(-31, 72),
          h = K.H(Math.PI);
        ctx.warp({ x: p[0], y: 0.03, z: p[1], h });
      } else {
        const m = ctx.places.mrt ?? { x: 0, z: 14, h: 0 };
        ctx.warp({ x: m.x, y: 0, z: m.z, h: m.h });
      }
      await new Promise((r) => setTimeout(r, 500));
    });
    if (!ok) {
      api.toast('Train fault. Try again in a while.', 3);
      return;
    }
    const n = (api.flag(there ? 'dhs' : 'dhsHome') ?? 0) + 1;
    api.flag(there ? 'dhs' : 'dhsHome', n);
    if (there && n === 1) api.fx({ sanity: 6 });
    api.toast(
      there
        ? n === 1
          ? 'Dunman High School. The gate got smaller. Or you got taller.'
          : pick(['Back at the gate. The uncle nods.', 'Tanjong Rhu Road. Your feet know the way.'])
        : poor
          ? 'Card short. The uncle at the gate waves you through.'
          : late
            ? 'Last train. You and one sleeping auntie.'
            : pick(['Upper Changi. Back to the brief.', 'You wake up one stop too early, for the first time in years.']),
      4,
    );
    if (there && n === 1 && guide.next())
      setTimeout(() => {
        if (far(api.P)) api.toast('The scouts wait for you at the parade square. Follow the marker, or look around first.', 5);
      }, 4500);
  };
  const spot =
      ctx.spot({ id: 'dhs-train', at: [0, -99, 0], r: 3, text: 'Train to Dunman High, $1.90', act: (api) => ride(api, true) }) &&
      ctx.spots.at(-1),
    home =
      ctx.spot({ id: 'dhs-back', at: [0, -99, 0], r: 2.4, text: 'Train back to SUTD, $1.90', act: (api) => ride(api, false) }) &&
      ctx.spots.at(-1);
  const m0 = () => {
    const m = ctx.places.mrt;
    if (m) spot.at = [m.x, 0, m.z];
    return !!m;
  };
  if (!m0()) {
    const t = setInterval(() => m0() && clearInterval(t), 1500);
  }
  /** For the menu: there or back at once. */ ctx.visit = (api) => ride(api, !far(api.P));
  ctx.away = (p) => {
    if (!far(p) || !ctx.places.dhsBack) return null;
    const n = guide.next();
    if (!n) return { ...ctx.places.dhsBack, far: true, name: 'Train back to SUTD' };
    const q = K.at(...n.at());
    return { x: q[0], y: q[1], z: q[2], h: 0, far: true, name: n.n };
  };
  // ---- a first visit: what the scouts want, one thing after the other. The marker leads there. S.flags.dhsGuide keeps it
  const STEPS = [
    {
      id: 'fall',
      i: 'people',
      n: 'Scouts, parade square',
      t: 'Make the scouts fall in',
      how: () => (ctx.ui?.touch ? 'Parade square. Tap the button with the two heads' : 'Parade square. Press O'),
      at: () => [(K.parade.u0 + K.parade.u1) / 2, 0, (K.parade.v0 + K.parade.v1) / 2],
      has: () => K?.squad && K.parade,
      test: () => K.squad.state === 'fallin',
      done: 'They stand in rows for you',
    },
    {
      id: 'build',
      i: 'work',
      n: 'Pioneering ground',
      t: 'Build something with them',
      how: () => 'Behind the canteen. Pick a plan at the board',
      at: () => {
        const q = ctx.places.dhsPioneer,
          [u, v] = L(q.x, q.z);
        return [u, 0, v];
      },
      has: () => ctx.places.dhsPioneer,
      test: (S) => Object.values(S.flags?.dhsPio?.best ?? {}).some((q) => q > 0.6),
      done: 'Built. The whole troop talks about it',
    },
    {
      id: 'den',
      i: 'here',
      n: 'Scouts room',
      t: 'Inspect the scouts room',
      how: () => 'Level 1, by the round courtyard',
      at: () => {
        const [u, v, y] = K.scoutroom.door;
        return [u, y, v];
      },
      has: () => K?.scoutroom,
      test: (S, p) => K.scoutroom.inside(...L(p.x, p.z), p.y - K.scoutroom.door[2]),
      done: 'Room inspected',
    },
  ];
  const guide = (ctx.guide = {
    t: 0,
    seen: false,
    get f() {
      return ctx.env?.S?.flags?.dhsGuide ?? {};
    },
    list: () => STEPS.filter((s) => s.has()),
    set(o) {
      ctx.env.api.flag('dhsGuide', { ...this.f, ...o });
    },
    next() {
      const E = ctx.env,
        h = (E?.S?.min ?? 0) / 60;
      return !E || !ctx.places.dhsBack || !far(E.P) || this.f.off || h >= 19 ? null : (this.list().find((s) => !this.f[s.id]) ?? null);
    },
    /** For the line under the day plate. */ line() {
      const n = this.next(),
        a = this.list();
      return n && { i: n.i, t: n.t, s: `${a.filter((s) => this.f[s.id]).length} of ${a.length}` };
    },
    async sheet() {
      const E = ctx.env,
        U = E.ui;
      if (E.busy) return;
      let s;
      const r = await E.board({
        title: 'The scouts want you',
        sub: 'In any order. Or none of it',
        open: (q) => (s = q),
        body: U.list([
          ...this.list().map((k) =>
            U.row(k.t, { sub: k.how(), lead: this.f[k.id] ? 'check' : k.i, done: !!this.f[k.id], end: 'next', on: () => s.close(k) }),
          ),
          U.row('Train back to SUTD', { sub: 'The marker leads to the bus stop', lead: 'leave', end: 'next', on: () => s.close('train') }),
        ]),
        foot: [U.button('Skip all this', { value: 'skip' }), U.button('Okay', { kind: 'main', value: 'ok' })],
      });
      if (r === 'skip') this.set({ off: 1 });
      else if (r === 'train') E.setPin({ ...ctx.places.dhsBack, name: 'Train back to SUTD', sub: 'Bus stop' });
      else if (r?.id) {
        const q = K.at(...r.at());
        E.setPin({ x: q[0], y: q[1], z: q[2], name: r.n, sub: 'Dunman High School' });
      }
    },
  });
  ctx.update((dt, t, p, S) => {
    if (!far(p) || !ctx.places.dhsBack || !ctx.env?.api || (guide.t -= dt) > 0) return;
    guide.t = 0.5;
    if (guide.f.off) return;
    const a = guide.list(),
      got = a.filter((s) => !guide.f[s.id] && s.test(S, p));
    if (got.length) {
      guide.set(Object.fromEntries(got.map((s) => [s.id, 1])));
      if (guide.seen) {
        const n = a.find((s) => !guide.f[s.id]);
        ctx.env.api.sfx('good');
        ctx.env.api.toast(`${got[0].done}. ${n ? `Next: ${n.t.toLowerCase()}.` : 'That was all of it. The train runs until late.'}`, 4.5);
      }
    }
    guide.seen = true;
  });
  /** Rain wets only what has no roof above it: the same picture of the roofs that stops the drops. A wall looks half a metre outwards. */
  const sheltered = (m) => {
    if (!m.userData.painted || m.userData.far) return;
    m.userData.far = true;
    const was = m.onBeforeCompile,
      key = m.customProgramCacheKey(),
      R = (ctx.roof2 ??= ctx.farRoof());
    m.onBeforeCompile = (s, r) => {
      was.call(m, s, r);
      s.uniforms.tFar = { value: R.t };
      s.uniforms.uFar = { value: new T.Vector4(...R.box) };
      s.fragmentShader = s.fragmentShader
        .replace('uniform float uWet,uRoof,uDayS;', 'uniform float uWet,uRoof,uDayS;uniform sampler2D tFar;uniform vec4 uFar;')
        .replace('if(uWet>.001&&uRoof<.5){', 'if(uWet>.001&&uRoof<.5&&texture2D(tFar,(vW.xz+vO.xz*.5-uFar.xy)/uFar.zw).r*63.75<vW.y+1.5){')
        .replace('pud=smoothstep(.5,.62,blot.a)', 'pud=(sk==14?0.:1.)*smoothstep(.5,.62,blot.a)')
        .replace('sB=vec4(mix(.38,.05,pud),w,', 'sB=vec4(sk==14?.8:mix(.38,.05,pud),w,'); /* 14 = grass: the water sinks in */
    };
    m.customProgramCacheKey = () => key + 'dhs';
    m.needsUpdate = true;
  };
  // ---- plan for the map, roofs for the rain
  const poly = (g, p) => {
      g.beginPath();
      p.forEach((q, i) => {
        const [x, z] = W(...q);
        i ? g.lineTo(x, z) : g.moveTo(x, z);
      });
    },
    ann = (r0, r1) => {
      const o = [];
      for (let i = 0; i <= 40; i++) o.push([Math.cos(-0.22 + (i / 40) * 4.34) * r1, Math.sin(-0.22 + (i / 40) * 4.34) * r1]);
      for (let i = 40; i >= 0; i--) o.push([Math.cos(-0.22 + (i / 40) * 4.34) * r0, Math.sin(-0.22 + (i / 40) * 4.34) * r0]);
      return o;
    },
    RING = ann(22.4, 40.8),
    ALL = [
      [B.hall, 21.5],
      [B.deck, 12],
      [B.east, 19.5],
      [B.north, 18.5],
      [B.labs, 15.8, HOLE.labs],
      [B.comb, 18],
      [B.fan, 20.5],
      [B.music, 21.6, HOLE.music],
      [B.hostel, 24.8, HOLE.hostel],
      [RING, 12],
      [
        [
          [-139.5, 17],
          [-56.5, 17],
          [-56.5, 43],
          [-139.5, 43],
        ],
        7,
      ],
      [
        [
          [-53, 25.5],
          [-30.5, 25.5],
          [-30.5, 39.5],
          [-53, 39.5],
        ],
        5.5,
      ],
    ];
  const M0 = [X0 - 360, -260, 540, 400],
    base = document.createElement('canvas');
  {
    base.width = M0[2] * 2.5;
    base.height = M0[3] * 2.5;
    const g = base.getContext('2d');
    g.scale(2.5, 2.5);
    g.translate(-M0[0], -M0[1]);
    g.fillStyle = '#c3cda2';
    g.fillRect(...M0);
    g.lineJoin = g.lineCap = 'round';
    poly(g, SITE);
    g.closePath();
    g.fillStyle = '#a9c17c';
    g.fill();
    const line = (p, w, c) => {
      poly(g, p);
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    };
    line(ROAD, 15, '#fff');
    line([...ARANG, [262, -174]], 10, '#fff');
    for (const k in DRIVE) line(DRIVE[k], 6, '#eceae0');
    {
      const c = W(-203.5, -38);
      g.save();
      g.translate(...c);
      g.strokeStyle = '#b9573f';
      g.lineWidth = 8;
      g.beginPath();
      g.roundRect(-40, -82, 80, 164, 40);
      g.stroke();
      g.restore();
    }
    for (const [p, , h] of ALL) {
      poly(g, p);
      g.closePath();
      if (h) {
        h.forEach((q, i) => {
          const [x, z] = W(...q);
          i ? g.lineTo(x, z) : g.moveTo(x, z);
        });
        g.closePath();
      }
      g.fillStyle = '#fbf8f0';
      g.fill('evenodd');
      g.strokeStyle = '#7d8587';
      g.lineWidth = 0.8;
      g.stroke();
    }
    g.fillStyle = '#5b6656';
    g.font = '600 10px Archivo, Arial';
    g.textAlign = 'right';
    g.fillText('Outlines \u00a9 OpenStreetMap contributors', X0 + 176, 106);
  }
  ctx.farMap = { base, M0, X: [X0 - 360, X0 + 180], Z: [-250, 110], labels: [] };
  const stop = () => {
    const D = K?.bus?.D;
    return D ? [...ALL, [[D(-4.8, -1.3), D(4.8, -1.3), D(4.8, 1.3), D(-4.8, 1.3)], 2.8]] : ALL;
  };
  ctx.farAbove = (x, z) => {
    const [u, v] = L(x, z);
    let m = 0;
    for (const [p, h, o] of stop()) if (h > m && inn(p, u, v) && !(o && inn(o, u, v))) m = h;
    return m;
  };
  ctx.farWhere = (q) => {
    const [u, v] = L(q.x, q.z),
      k =
        [
          ['hall', 'Hall block'],
          ['deck', 'Canteen'],
          ['fan', 'Performing arts centre'],
          ['east', 'East wing'],
          ['north', 'North wing'],
          ['labs', 'Labs'],
        ].find(([n]) => inn(B[n], u, v))?.[1] ??
        (inn(RING, u, v) ? 'Zhengxin Block 正心楼' : Math.hypot(u, v) < 22.4 ? 'Zhengxinyuan 正心园' : null);
    return { b: 'DH', t: k ? (/^Zheng/.test(k) ? k : `Dunman High, ${k.toLowerCase()}`) : 'Dunman High School' };
  };
  ctx.farRoof = () => {
    const w = 660,
      d = 540,
      x0 = X0 - 400,
      z0 = -300,
      k = ctx.low ? 1 : 2,
      c = document.createElement('canvas');
    c.width = w * k;
    c.height = d * k;
    const g = c.getContext('2d'),
      col = (h) => `rgb(${Math.round(h * 4)},0,0)`;
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.scale(k, k);
    g.translate(-x0, -z0);
    for (const [p, h, o] of stop()) {
      poly(g, p);
      g.closePath();
      g.fillStyle = col(h);
      g.fill();
      if (o) {
        poly(g, o);
        g.closePath();
        g.fillStyle = '#000';
        g.fill();
      }
    }
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = t.magFilter = T.NearestFilter;
    return { t, box: [x0, z0, w, d] };
  };
  if (ctx.startAt && ctx.startAt[0] > X0 - 900) await build();
}
