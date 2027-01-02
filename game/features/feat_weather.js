// Weather: clear, hot, monsoon rain. Drops, splashes, thunder, wet ground (U.wet), umbrellas, wet people and wet models.
// One texture knows how high the roof is over every spot of the campus, so that it never rains indoors.
import * as T from '../engine/three.module.min.js';
import { U, Build, painted, LOW } from '../engine/kit.js';
export const part = { kind: 'feature', order: 20 };
const X0 = -260,
  Z0 = -300,
  XW = 660,
  ZW = 540;
export default function (G) {
  const { env, F, stamp, hour } = G,
    { ctx, ui, P, scene, PLAN } = env,
    { cl, pick } = G.R,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fall = 0,
    plan = null,
    planAt = -1,
    flash = 0,
    relit = 0,
    boomT = 9,
    stepT = 0,
    exposed = false,
    inDoor = null,
    clockT = 0,
    hemi0 = null,
    told = {},
    out = null;
  // ---- what the day brings: the same for everybody who plays the same week
  const rnd = (n) => {
    let a = (n * 2654435761 + 977) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function forecast(w, d) {
    const r = rnd(w * 10 + d),
      k = r(),
      rain = [];
    if (w === 1 && d === 0) return { kind: 'clear', rain };
    const wet = d === 1 || k < 0.55 || (d === 4 && k < 0.75);
    if (wet) {
      const a = d === 4 ? 7.6 + r() * 3.5 : d === 1 ? 14.6 + r() * 1.6 : 12.5 + r() * 4.5;
      rain.push([a, a + 0.9 + r() * 1.4, 0.6 + r() * 0.4]);
    }
    if (wet && r() < 0.35) {
      const a = 19.5 + r() * 3;
      rain.push([a, a + 0.7 + r(), 0.5 + r() * 0.5]);
    }
    return { kind: wet ? 'rain' : k > 0.78 ? 'hot' : 'clear', rain };
  }
  const today = () => {
      if (planAt !== stamp()) {
        planAt = stamp();
        plan = forecast(env.S.week, env.S.day);
        told = {};
      }
      return plan;
    },
    ramp = 0.16,
    power = (h) => today().rain.reduce((m, [a, b, s]) => Math.max(m, s * cl(Math.min((h - a) / ramp, (b - h) / ramp))), 0),
    damp = (h) => today().rain.reduce((m, [a, b, s]) => Math.max(m, h < a ? 0 : h < b ? cl((h - a) / 0.2) : cl(1 - (h - b) / 1.2)), 0);
  const words = () => {
    const own = sky();
    if (own !== 'auto') return { t: SKIES[own][0], s: 'Set by you. It stays like this', i: SKIES[own][1] };
    const h = hour(),
      n = today().rain.find((q) => q[1] > h),
      at = n && env.clock(n[0] * 60);
    return fall > 0.15 && n
      ? { t: 'Heavy rain', s: `Stops around ${env.clock(n?.[1] * 60 || env.S.min)}`, i: 'rain' }
      : n && n[0] - h < 6
        ? { t: today().kind === 'rain' ? 'Rain is coming' : 'Showers', s: `From about ${at}`, i: 'rain' }
        : today().kind === 'hot'
          ? { t: '34 degrees', s: 'Feels like 41', i: 'sun' }
          : { t: '30 degrees', s: 'No rain in sight', i: 'sun' };
  };

  // ---- what is chosen: kept with the settings, not with the week. Auto = the forecast of the day
  const SKIES = {
    auto: ['Auto', 'restart', 'The week decides'],
    clear: ['Clear', 'sun', 'Blue, a few heaps of cloud', { fall: 0, wet: 0, cloud: 0, haze: 0 }],
    cloudy: ['Cloudy', 'cloud', 'Grey and soft, no shadows', { fall: 0, wet: 0, cloud: 0.8, haze: 0.1 }],
    hot: ['Hot and hazy', 'haze', '34 degrees, tires you outside', { fall: 0, wet: 0, cloud: 0, haze: 1 }],
    light: ['Light rain', 'drizzle', 'Wet paths, umbrellas out', { fall: 0.34, wet: 0.62, cloud: 0.6, haze: 0 }],
    monsoon: ['Monsoon', 'rain', 'Heavy rain and thunder', { fall: 1, wet: 1, cloud: 1, haze: 0 }],
  };
  const OPT = ui.settings,
    sky = () => (SKIES[OPT.weather] ? OPT.weather : 'auto'),
    CLOUD = { value: 0 },
    N = { fall: 0, wet: 0, cloud: 0, haze: 0 };
  if (env.sky?.material?.uniforms?.uWet) env.sky.material.uniforms.uWet = CLOUD; // the sky goes grey with the clouds, not with the puddles
  const aim = () => {
    const m = SKIES[sky()][3];
    if (m) return m;
    const h = hour(),
      r = today().rain,
      f = power(h),
      w = damp(h),
      near = r.reduce((k, [a, b]) => Math.max(k, h < a ? cl(1 - (a - h) / 1.1) : h < b ? 1 : cl(1 - (h - b) / 1.4)), 0);
    return { fall: f, wet: w, cloud: Math.max(near * 0.85, f), haze: today().kind === 'hot' ? cl(1 - Math.abs(h - 13.5) / 5) : 0 };
  };
  function set(id) {
    if (id === undefined) return sky();
    if (!SKIES[id]) return sky();
    OPT.weather = id;
    told = {};
    boomT = 2.5;
    ui.applySettings();
    return id;
  }
  /** The six choices, for the menu and for the phone. Number keys work too. */
  const list = (after) => {
    const ids = Object.keys(SKIES),
      rows = ids.map((k, i) =>
        ui.row(SKIES[k][0], {
          sub: SKIES[k][2],
          pressed: k === sky(),
          lead: ui.touch ? SKIES[k][1] : ui.key(i + 1),
          end: ui.touch ? null : SKIES[k][1],
          on: () => {
            env.sfx('tick');
            set(k);
            rows.forEach((r, j) => r.setAttribute('aria-pressed', j === i));
            after?.(k);
          },
        }),
      ),
      n = ui.list(rows, { cols: 2 }),
      kd = (e) => {
        if (!n.isConnected) return removeEventListener('keydown', kd);
        const i = /^(Digit|Numpad)[1-6]$/.test(e.code) ? +e.code.slice(-1) - 1 : -1;
        if (i >= 0 && !e.repeat) {
          e.preventDefault();
          rows[i].click();
        }
      };
    addEventListener('keydown', kd);
    return n;
  };
  /** Docked at the bottom, so that one sees the sky turn. */
  const sheet0 = async () => {
    me.live = true;
    try {
      await env.board({
        title: 'Weather',
        sub: 'Stays like this until you set it back to Auto',
        place: 'dock',
        body: list(),
        foot: [ui.button('Back to campus', { kind: 'main', value: 'ok' })],
      });
    } finally {
      me.live = false;
    }
  };

  // ---- the roofs
  const HOUSES = [
    [PLAN.B1, 33],
    [PLAN.B2, 33],
    [PLAN.B3, 33],
    [PLAN.B5, 28],
    [PLAN.CC, 9.4],
    [PLAN.SRC, PLAN.SRC.height],
    ...Object.values(PLAN.HOSTEL).map((b) => [b, b.floors * 3.1]),
  ];
  const roof = (() => {
    const k = LOW ? 1 : 2,
      c = document.createElement('canvas');
    c.width = XW * k;
    c.height = ZW * k;
    const g = c.getContext('2d'),
      col = (h) => `rgb(${Math.round(h * 4)},0,0)`;
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.scale(k, k);
    g.translate(-X0, -Z0);
    const poly = (p) => {
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      g.closePath();
    };
    for (const [b, h] of HOUSES) {
      g.fillStyle = col(h);
      poly(b.outer);
      g.fill();
      g.fillStyle = '#000';
      for (const q of [...(b.courts ?? []), ...(b.well ? [b.well] : [])]) {
        poly(q);
        g.fill();
      }
    }
    for (const h of PLAN.HOUSES) {
      g.save();
      g.translate(...h.c);
      g.rotate(-h.r);
      g.fillStyle = col(5);
      g.fillRect(-h.s[0] / 2 - 1, -h.s[1] / 2 - 1, h.s[0] + 2, h.s[1] + 2);
      g.restore();
    }
    g.lineCap = 'butt';
    g.lineJoin = 'round';
    for (const w of PLAN.WALKS)
      if (w.roof) {
        g.strokeStyle = col(3);
        g.lineWidth = w.w;
        g.beginPath();
        w.p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
        g.stroke();
      }
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = t.magFilter = T.NearestFilter;
    return t;
  })();
  const above = (x, z) => {
    if (x > 900) return ctx.farAbove?.(x, z) ?? 0;
    for (const [b, h] of HOUSES)
      if (PLAN.inside(b.outer, x, z) && !(b.courts ?? []).some((c) => PLAN.inside(c, x, z)) && !(b.well && PLAN.inside(b.well, x, z)))
        return h;
    return 0;
  };
  /** Nothing over the head? */
  const open = (q) => above(q.x, q.z) < q.y + 1.5 && !(ctx.ceilAt(q.x, q.z, q.y) < q.y + 12);

  // ---- the water in the air and on the ground: two draw calls
  const uni = {
      uT: { value: 0 },
      uN: { value: 0 },
      uG: { value: 0 },
      uWind: { value: new T.Vector2(1.4, 0.8) },
      uDay: U.day,
      tRoof: { value: roof },
      uBox: { value: new T.Vector4(X0, Z0, XW, ZW) },
    },
    HEAD = `uniform float uT,uN,uG,uDay;uniform vec2 uWind;uniform sampler2D tRoof;varying float a;varying vec2 q;uniform vec4 uBox;float cover(vec2 p){return texture2D(tRoof,(p-uBox.xy)/uBox.zw).r*63.75;}\n`,
    sheet = (n, vs, fs) => {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const o = new Float32Array(n * 4);
      for (let i = 0; i < o.length; i++) o[i] = Math.random();
      g.setAttribute('o', new T.InstancedBufferAttribute(o, 4));
      g.instanceCount = n;
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          fog: false,
          uniforms: uni,
          vertexShader: 'attribute vec4 o;' + HEAD + vs,
          fragmentShader: 'varying float a;varying vec2 q;uniform float uDay;' + fs,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 6;
      m.visible = false;
      m.userData.live = true;
      m.name = 'rain';
      scene.add(m);
      return m;
    };
  const drops = sheet(
    LOW ? 1100 : 4200,
    `void main(){vec3 B=vec3(28.,17.,28.),C=cameraPosition+vec3(0.,2.5,0.),s=o.xyz*B;float v=12.+o.w*5.;s.y-=uT*v;s.xz+=uWind*uT;vec3 p=mod(s-C,B)-B*.5+C;vec3 dir=normalize(vec3(uWind.x,-v,uWind.y)),e=p-cameraPosition;float d=length(e);vec3 side=normalize(cross(dir,e));q=vec2(position.x*2.,position.y);a=(o.w>uN||p.y<cover(p.xz)-.1)?0.:smoothstep(.5,1.6,d)*(1.-smoothstep(9.,14.,d));p+=side*position.x*(.011+d*.0011)+dir*position.y*(.34+o.w*.3);gl_Position=a>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
    `void main(){float k=(1.-abs(q.x))*sin(q.y*3.14);gl_FragColor=vec4(mix(vec3(.34,.38,.46),vec3(.86,.91,.95),uDay),a*k*.62);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  );
  const rings = sheet(
    LOW ? 170 : 620,
    `float h1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.55);}void main(){float t=uT*(1.7+o.w)+o.z*9.,n=floor(t),f=fract(t);vec2 r=vec2(h1(o.xy+n*.17),h1(o.yx+n*.31)),B=vec2(24.);vec2 p=mod(r*B-cameraPosition.xz,B)-B*.5+cameraPosition.xz;float d=distance(p,cameraPosition.xz);q=position.xy*2.-vec2(0.,1.);a=(o.w*.98>uN||cover(p)>uG+.5)?0.:(1.-f)*(1.-smoothstep(8.,12.,d));float s=(.03+f*.13);vec3 w=vec3(p.x+position.x*s*2.,uG+.045,p.y+(position.y-.5)*s*2.);gl_Position=a>0.?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.);}`,
    `void main(){float r=length(q),k=smoothstep(.45,.84,r)*(1.-smoothstep(.86,1.,r))+(1.-smoothstep(0.,.2,r))*.35*a;gl_FragColor=vec4(mix(vec3(.4,.45,.55),vec3(.8,.85,.9),uDay),a*a*k*.3);/* soft rings that fade as they widen, not drawn outlines */\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  );

  // ---- umbrellas: eight panels, a shaft, a bent handle. One shape for everybody
  const canopy = (() => {
    const g = new T.BufferGeometry(),
      p = [],
      c = [],
      ix = [],
      N = LOW ? 24 : 48,
      M = 7,
      R = 0.56,
      white = new T.Color('#fff'),
      dark = new T.Color('#cfcfcf');
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2,
          s = Math.abs(Math.sin(a * 4)),
          t = j / M,
          r = R * t * (1 - 0.06 * s * t),
          y = 0.2 * (1 - t * t) - 0.02 * t ** 4 * (1 - s);
        p.push(Math.sin(a) * r, y, Math.cos(a) * r);
        const k = Math.floor((i / N) * 8 - 1e-6) % 2 ? white : dark;
        c.push(k.r, k.g, k.b);
      }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i,
          b = a + N + 1;
        ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  })();
  const stick = (o) => {
    const b = new Build();
    b.cyl('#30363a', 0, -0.92, 0, 0.0075, 1.16, 0.0075, 10);
    b.cyl('#c9ccca', 0, 0.2, 0, 0.006, 0.07, 0.003, 8);
    b.tube(
      '#8a5a34',
      [
        [0, -0.9, 0],
        [0, -1.0, 0],
        [0.012, -1.05, 0],
        [0.045, -1.075, 0],
        [0.078, -1.05, 0],
        [0.085, -1.01, 0],
      ],
      0.0125,
      { caps: true },
    );
    if (!o) {
      b.cyl('#ee7233', 0, -0.5, 0, 0.03, 0.62, 0.012, 14);
      b.cyl('#b34d18', 0, -0.4, 0, 0.034, 0.03, 0.034, 14);
    }
    return b;
  };
  const cloth = (c) => new T.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.55, side: T.DoubleSide }),
    mine = new T.Group();
  {
    const m = new T.Mesh(canopy, cloth('#ee7233'));
    m.castShadow = true;
    m.userData.live = true;
    const s = stick(1).mesh(painted({ roughness: 0.5 }, 0));
    s.userData.live = true;
    mine.add(m, s);
    mine.visible = false;
    mine.userData.live = true;
    scene.add(mine);
  }
  const left = stick(0).mesh(painted({ roughness: 0.6 }, 0));
  left.visible = false;
  left.userData.live = true;
  left.rotation.z = 0.2;
  scene.add(left);
  const MAX = LOW ? 8 : 16,
    herd = new T.InstancedMesh(canopy, cloth('#fff'), MAX),
    poles = new T.InstancedMesh(stick(1).mesh(painted({}, 0)).geometry, painted({ roughness: 0.5 }, 0), MAX),
    HUE = ['#24496b', '#1f2629', '#b8413a', '#d8c08a', '#3d6b62', '#8d86a8', '#e9e5db', '#2f7a5b'];
  for (const m of [herd, poles]) {
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    m.userData.live = true;
    m.visible = false;
    scene.add(m);
  }
  {
    const c = new T.Color();
    for (let i = 0; i < MAX; i++) herd.setColorAt(i, c.set(HUE[i % HUE.length]));
  }

  // ---- an arm that holds something: shoulder, elbow, hand (bones u e h, side 0 = right)
  const BN = new WeakMap(),
    A = new T.Vector3(),
    E = new T.Vector3(),
    H = new T.Vector3(),
    K = new T.Vector3(),
    PO = new T.Vector3(),
    D1 = new T.Vector3(),
    D2 = new T.Vector3(),
    q0 = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion();
  const bones = (g) => {
      let b = BN.get(g);
      if (!b) {
        b = {};
        g.traverse((n) => {
          if (n.isBone || n.type === 'Bone') b[n.name] ??= n;
        });
        BN.set(g, b);
      }
      return b;
    },
    swing = (n, from, to) => {
      n.parent.getWorldQuaternion(q1);
      q0.setFromUnitVectors(from, to);
      q2.copy(q1).invert().multiply(q0).multiply(q1);
      n.quaternion.premultiply(q2);
      n.updateWorldMatrix(false, true);
    };
  function arm(g, j, to, h) {
    const b = bones(g),
      u = b['u' + j],
      e = b['e' + j],
      w = b['h' + j];
    if (!u || !e || !w) return;
    u.updateWorldMatrix(true, true);
    A.setFromMatrixPosition(u.matrixWorld);
    E.setFromMatrixPosition(e.matrixWorld);
    H.setFromMatrixPosition(w.matrixWorld);
    const a = A.distanceTo(E),
      c = E.distanceTo(H);
    K.subVectors(to, A);
    const d = cl(K.length(), Math.abs(a - c) + 0.03, a + c - 0.004);
    K.normalize();
    const s = j ? 1 : -1;
    PO.set(Math.cos(h) * s * 0.5 - Math.sin(h) * 0.3, -1, -Math.sin(h) * s * 0.5 - Math.cos(h) * 0.3);
    PO.addScaledVector(K, -PO.dot(K)).normalize();
    const cs = cl((a * a + d * d - c * c) / (2 * a * d), -1, 1);
    D2.copy(K)
      .multiplyScalar(cs)
      .addScaledVector(PO, Math.sqrt(1 - cs * cs));
    D1.subVectors(E, A).normalize();
    swing(u, D1.clone(), D2);
    E.setFromMatrixPosition(e.matrixWorld);
    H.setFromMatrixPosition(w.matrixWorld);
    D1.subVectors(H, E).normalize();
    D2.subVectors(to, E).normalize();
    swing(e, D1.clone(), D2);
  }
  G.arm = arm;
  const tmp = new T.Vector3(),
    M4 = new T.Matrix4(),
    QQ = new T.Quaternion(),
    EU = new T.Euler(),
    ONE = new T.Vector3(1, 1, 1);
  const hold = (x, y, z, h, side = -0.13, up = 1.22, ahead = 0.24) =>
    tmp.set(x + Math.cos(h) * side + Math.sin(h) * ahead, y + up, z - Math.sin(h) * side + Math.cos(h) * ahead);

  // ---- what Leme carries from one building to the next
  const load = new T.Group();
  load.userData.live = true;
  scene.add(load);
  let loadIs = '';
  const NAME = { plates: 'plates', model: 'model', panels: 'panels' },
    KEY = { plates: 'laser', model: 'model', panels: 'panels' },
    HURT = { plates: 0.5, model: 0.7, panels: 0.75 };
  function dress() {
    const c = F().carry,
      k =
        Object.keys(c)
          .filter((q) => c[q])
          .sort()
          .join(' ') + (c.model ? env.S.floors.length : '');
    if (k === loadIs) return;
    loadIs = k;
    load.traverse((m) => m.isMesh && m.geometry.dispose());
    load.clear();
    if (c.plates && !c.model) {
      const b = new Build();
      for (let i = 0; i < 5; i++)
        b.box(i % 2 ? '#c9a06c' : '#d8bf95', (i % 3) * 0.006, i * 0.011, (i % 2) * 0.008, 0.46, 0.008, 0.34, i * 0.02);
      const m = b.mesh(painted({}, 0.1));
      m.position.set(0, 1.0, 0.36);
      m.name = 'front';
      load.add(m);
    }
    if (c.model) {
      const m = env.paperModel(env.S.floors, 0.062);
      m.position.set(0, 1.0, 0.38);
      m.name = 'front';
      load.add(m);
    }
    if (c.panels) {
      const b = new Build();
      b.cyl('#24272c', 0, 0, 0, 0.05, 0.92, 0.05, 28);
      b.cyl('#ee7233', 0, 0.86, 0, 0.053, 0.07, 0.053, 28);
      const m = b.mesh(painted({ roughness: 0.7 }, 0));
      m.position.set(0.22, 0.82, -0.2);
      m.rotation.z = 0.42;
      load.add(m);
    }
    load.traverse((m) => (m.userData.live = true));
  }
  const start = (k) => {
    F().carry[k] = { w: 0, base: env.S.best[KEY[k]] };
    dress();
  };
  function deliver() {
    const c = F().carry,
      there = G.near('build', 17) || G.near('crit', 14);
    if (!there) return;
    for (const k of ['plates', 'model', 'panels'])
      if (c[k]) {
        const w = c[k].w;
        c[k] = null;
        delete c[k];
        env.sfx('ok');
        G.say(
          w > 0.5
            ? `Your ${NAME[k]} made it. Mostly.`
            : k === 'model'
              ? 'The model is back on the big table.'
              : `Your ${NAME[k]} are safe in the studio.`,
          3.5,
        );
        if (k === 'model') env.showModel();
      }
    dress();
    env.save();
  }
  function carry(id) {
    if (id === 'laser') {
      start('plates');
      G.later(() => G.say('Now carry the plates to the studio. Keep them dry.', 4.5));
    }
    if (id === 'print') {
      start('panels');
      G.later(() => G.say('Panels in the tube. Take them to the studio, dry.', 4.5));
    }
    if (id === 'build')
      G.later(async () => {
        const r = await env.pickOne('The model is standing', [
          ['Leave it in the studio', 'stay', { sub: 'Dry and safe', lead: 'home' }],
          ['Take it home tonight', 'take', { sub: 'You can fix the edges before bed. It has to stay dry both ways', lead: 'hand' }],
        ]);
        if (r === 'take') {
          start('model');
          env.save();
        }
      });
  }

  // ---- people outdoors
  const spots = PLAN.WALKS.filter((w) => w.roof).flatMap((w) =>
    w.p.slice(1).flatMap((b, i) => {
      const a = w.p[i],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
      return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
    }),
  );
  const gone = new Set(),
    runners = new Map();
  function people() {
    const wet = fall > 0.22;
    for (const f of env.folk) {
      const o = f.o;
      if (wet) {
        if (gone.has(o) || runners.has(o) || o.steer || f.y > 1.5) continue;
        const here = { x: f.x, y: f.y, z: f.z };
        if (!open(here)) continue;
        const d = Math.hypot(f.x - P.x, f.z - P.z);
        if (o.pose !== 'walk' && !f.p && !o.talk && !G.friends?.who(o)) {
          o.hours0 = o.hours;
          o.hours = [99, 99];
          gone.add(o);
          continue;
        }
        if (!f.p || d > 45) continue;
        const n = f.i % 3;
        if (n === 1 || f.p.sit || o.talk || G.friends?.who(o)) {
          f.umb = true;
          continue;
        }
        let best = null,
          bd = 60;
        for (const s of spots) {
          const e = Math.hypot(s[0] - f.x, s[1] - f.z);
          if (e < bd) {
            bd = e;
            best = s;
          }
        }
        if (!best) {
          f.umb = true;
          continue;
        }
        const to = [best[0] + (((f.i * 7) % 5) - 2) * 0.5, best[1] + (((f.i * 3) % 5) - 2) * 0.5];
        runners.set(o, { back: false });
        o.pose0 = o.pose;
        o.pose = 'walk';
        o.steer = run(o, f, to);
        if (d < 12) env.react(f, 'startled', pick(['Rain! Run!', 'My laptop!', 'Aiyo, the laundry.', 'Go, go, go!']), 1);
      } else {
        if (gone.has(o)) {
          o.hours = o.hours0;
          gone.delete(o);
        }
        const r = runners.get(o);
        if (r && !r.back) r.back = true;
        if (fall < 0.05) f.umb = false;
      }
    }
  }
  const run = (o, f, to) => (_, dt) => {
    const r = runners.get(o),
      t = r?.back ? (o.pose0 === 'walk' ? null : [o.at[0], o.at[2]]) : to;
    const stop = () => {
      runners.delete(o);
      delete o.steer;
      o.pose = o.pose0;
    };
    if (!r || (r.back && !t)) {
      stop();
      return 0;
    }
    if (f.stop > 0) return 0;
    const dx = t[0] - f.x,
      dz = t[1] - f.z,
      d = Math.hypot(dx, dz),
      v = r.back ? 1.3 : 3.7;
    if (d < 0.4) {
      if (r.back) stop();
      else {
        f.h += Math.atan2(Math.sin(P.x > f.x ? 1.2 - f.h : -1.2 - f.h), Math.cos((P.x > f.x ? 1.2 : -1.2) - f.h)) * dt;
      }
      return 0;
    }
    f.x += (dx / d) * Math.min(d, v * dt);
    f.z += (dz / d) * Math.min(d, v * dt);
    ctx.pushOut(f, f.y, 0.3);
    const a = Math.atan2(dx, dz) - f.h;
    f.h += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 7);
    return v;
  };
  function herdUp() {
    let n = 0;
    if (fall > 0.08)
      for (const f of env.folk) {
        if (n >= MAX) break;
        if (!f.p || (!f.umb && !(f.o.direct && open(f))) || f.p.g.visible === false) continue;
        hold(f.x, f.y + (f.p.sit ? -0.32 : 0), f.z, f.h);
        if (!(f.rt > 0)) arm(f.p.g, 0, tmp, f.h);
        EU.set(0.06, f.h, 0.05, 'YXZ');
        M4.compose(D1.copy(tmp).setY(tmp.y + 0.86), QQ.setFromEuler(EU), ONE);
        herd.setMatrixAt(n, M4);
        poles.setMatrixAt(n, M4);
        n++;
      }
    herd.count = poles.count = n;
    herd.visible = poles.visible = n > 0;
    if (n) herd.instanceMatrix.needsUpdate = poles.instanceMatrix.needsUpdate = true;
  }

  // ---- umbrellas one can take: three stands. And the one that was left behind
  const stands = [
    ['cc-count', 'student counter'],
    ['fab-signin', 'Fab Lab'],
    ['h59-notice', 'hostel'],
    ['lib-return', 'library'],
  ];
  const taken = () => F().umb.have;
  for (const [id, n] of stands)
    G.later(() => {
      const at = ctx.spots.find((s) => s.id === id)?.at;
      if (!at) return;
      const q = { x: at[0] + 1.6, z: at[2] + 0.8 };
      for (let i = 0; i < 5; i++) ctx.pushOut(q, at[1], 0.35);
      const y = ctx.heightAt(q.x, q.z, at[1] + 0.2),
        b = new Build();
      b.cyl('#30363a', 0, 0, 0, 0.17, 0.5, 0.19, 32).cyl('#1f2426', 0, 0.02, 0, 0.16, 0.485, 0.175, 32);
      ['#24496b', '#b8413a', '#d8c08a', '#2f7a5b'].forEach((c, i) => {
        const a = i * 1.57 + 0.4,
          x = Math.sin(a) * 0.09,
          z = Math.cos(a) * 0.09;
        b.cyl(c, x, 0.12, z, 0.014, 0.62, 0.03, 14);
        b.cyl('#c9ccca', x, 0.72, z, 0.007, 0.14, 0.007, 8);
        b.cyl('#8a5a34', x, 0.84, z, 0.012, 0.1, 0.012, 10);
      });
      const m = b.mesh(painted({ roughness: 0.6 }, 0.1));
      m.position.set(q.x, y, q.z);
      m.userData.live = true;
      m.name = 'umbrellas';
      ctx.scene.add(m);
      ctx.disc(q.x, q.z, 0.19, y, y + 0.6);
      stand.push(m);
      ctx.spots.push({
        id: 'p12-stand-' + id,
        at: [q.x, y, q.z],
        r: 1.7,
        text: 'Take an umbrella',
        when: () => !taken(),
        act: async (api) => {
          F().umb = { have: true, at: null, lent: F().umb.lent };
          api.sfx('ok');
          G.say(`An umbrella from the ${n}. Bring it back, says the sticker.`, 4);
          api.save();
        },
      });
    }, true);
  const stand = [];
  const lostSpot = {
    id: 'p12-lost',
    at: [0, -99, 0],
    r: 1.8,
    text: 'Pick up your umbrella',
    when: () => !!F().umb.at,
    act: async (api) => {
      const u = F().umb;
      u.have = true;
      u.at = null;
      place();
      api.sfx('ok');
      G.say('Still wet. Still yours.', 3);
      api.save();
    },
  };
  ctx.spots.unshift(lostSpot);
  function place() {
    const u = F().umb;
    left.visible = !!u.at;
    if (u.at) {
      left.position.set(u.at[0], u.at[1] + 1.09, u.at[2]);
      lostSpot.at = [...u.at];
    } else lostSpot.at = [0, -99, 0];
  }
  let used = 0;
  function doors() {
    const n = open(P) ? null : above(P.x, P.z) > 0 ? (env.where(P)?.b ?? null) : (inDoor?.b ?? null);
    if (n && !inDoor) inDoor = { b: n, at: [P.x, P.y, P.z], t: env.S.min, wet: used > 6 };
    else if (inDoor && !n) {
      const u = F().umb;
      if (u.have && inDoor.wet && env.S.min - inDoor.t > 25 && fall < 0.2 && Math.random() < 0.5) {
        const w = env.where({ x: inDoor.at[0], y: inDoor.at[1], z: inDoor.at[2] })?.t ?? 'the building';
        u.have = false;
        u.at = inDoor.at;
        u.where = w;
        place();
        G.count('forgot');
      }
      inDoor = null;
      if (!u.have) used = 0;
    }
    if (inDoor) used = Math.max(0, used - 0.02);
  }

  // ---- sound
  let hiss = null;
  function rainSound(dt) {
    const s = env.sound();
    if (!s.ac || s.ac.state !== 'running') return;
    if (!hiss) {
      const b = s.ac.createBuffer(1, s.ac.sampleRate * 2, s.ac.sampleRate),
        d = b.getChannelData(0);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        l += (w - l) * 0.35;
        d[i] = l * 0.8 + (Math.random() < 0.0016 ? w * 0.9 : 0);
      }
      const n = s.ac.createBufferSource(),
        f = s.ac.createBiquadFilter(),
        g = s.ac.createGain();
      n.buffer = b;
      n.loop = true;
      f.type = 'lowpass';
      f.frequency.value = 900;
      g.gain.value = 0;
      n.connect(f).connect(g).connect(s.out);
      n.start();
      hiss = { f, g };
    }
    const t = s.ac.currentTime,
      on = env.mode !== 'game' || env.photo ? 1 : 0.3;
    hiss.g.gain.setTargetAtTime(env.titleOn ? 0 : fall * (exposed ? 0.34 : 0.13) * on, t, 0.4);
    hiss.f.frequency.setTargetAtTime(exposed ? (taken() ? 2600 : 6500) : 620, t, 0.3);
  }
  function thunder(near) {
    flash = calm ? 0.15 : near;
    const s = env.sound();
    setTimeout(
      () => {
        if (!s.ac || s.ac.state !== 'running') return;
        const t = s.ac.currentTime;
        s.noise(t, 0.35, 0.5 * near, 300, 0.5);
        s.noise(t + 0.08, 2.6, 0.75 * near, 85, 0.5);
        s.noise(t + 0.7, 2.2, 0.35 * near, 60, 0.6);
        s.tone(52, t, 1.6, 0.25 * near, 'sine', 30);
        if (near > 0.8)
          for (const f of env.folk)
            if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 9) {
              env.react(f, 'startled', pick(['WAH.', 'That one was close.', 'Unplug everything!']), 1);
              break;
            }
      },
      300 + (1 - near) * 2600,
    );
  }

  const me = (G.weather = {
    live: false,
    set,
    list,
    sheet: sheet0,
    now: () => ({ i: SKIES[sky()][1], n: SKIES[sky()][0] }),
    SKIES,
    get haze() {
      return N.haze;
    },
    get fall() {
      return fall;
    },
    get raining() {
      return fall > 0.15;
    },
    soon: () => sky() === 'auto' && today().rain.some(([a]) => a > hour() && a - hour() < 1.6),
    words,
    open,
    carry,
    dress,
    thunder,
    forecast,
    umbrella: () => mine.visible,
    drops,
    plan: today,
  });
  env.api.weather = (id) => set(id);
  return {
    day() {
      today();
      F().soaked = 0;
      place();
      dress();
      used = 0;
      inDoor = null;
    },
    tick(dt) {
      const S = env.S,
        f = F();
      exposed = open(P);
      if (exposed && fall > 0.05) {
        const um = f.umb.have;
        f.soaked = cl(f.soaked + dt * fall * (um ? (P.v > 4.5 ? 0.012 : 0.003) : 0.034));
        if (um) used += dt;
        for (const k in f.carry) {
          const c = f.carry[k];
          if (!c) continue;
          const dw = Math.min(1 - c.w, dt * fall * (um ? 0.0035 : 0.03)),
            b = c.w;
          c.w += dw;
          S.best[KEY[k]] = Math.max(0.04, S.best[KEY[k]] - c.base * HURT[k] * dw);
          for (const [q, t] of [
            [0.08, `Rain on your ${NAME[k]}. Get under a roof.`],
            [0.45, k === 'model' ? 'The top floor is curling. Run.' : `The ${NAME[k]} are going soft.`],
            [0.99, k === 'model' ? 'It is soup now. Contextual soup.' : `The ${NAME[k]} are pulp.`],
          ])
            if (b < q && c.w >= q) {
              env.sfx('bad');
              G.say(t, { s: 4, icon: 'rain' });
              if (q === 0.99) G.count('soup');
            }
        }
      } else f.soaked = cl(f.soaked - dt * (exposed ? 0.012 : 0.02));
      if (!told.soak && f.soaked > 0.5) {
        told.soak = 1;
        G.tell('You are soaked. The aircon will finish you.', { s: 4, icon: 'rain' });
      }
      if (exposed && N.haze > 0.4 && hour() > 9 && hour() < 18) {
        S.energy = Math.max(0, S.energy - dt * 0.055);
        if (!told.hot) {
          told.hot = 1;
          G.tell('34 degrees and no wind. Stay in the shade.', { s: 4, icon: 'sun', ok: () => N.haze > 0.4 });
        }
      }
      if (U.wet.value > 0.45 && exposed && P.y < 0.4 && P.v > 0.8 && (stepT -= dt * P.v) < 0) {
        stepT = 1.5;
        ctx.hands?.sound?.('splash', [P.x, P.y, P.z], 0.25 * U.wet.value, 1.5);
      }
      if (!told.rain && fall > 0.3) {
        told.rain = 1;
        const c = Object.keys(f.carry).filter((k) => f.carry[k]);
        (c.length ? G.say : G.tell)(
          f.umb.have
            ? 'Rain. You have an umbrella. Look at you.'
            : f.umb.at
              ? `Rain. Your umbrella is at ${f.umb.where}.`
              : c.length
                ? `Rain, and you are carrying your ${NAME[c[0]]}. ${sky() === 'auto' ? 'Wait under a roof.' : 'Umbrellas stand by the doors.'}`
                : 'Rain. The covered walk is your friend.',
          { s: 5, icon: 'rain', ok: () => fall > 0.2 },
        );
      }
    },
    slow() {
      people();
      doors();
      deliver();
      dress();
      if (left.visible !== !!F().umb.at) place();
      if (told.day !== stamp()) {
        told.day = stamp();
        place();
      }
    },
    frame(dt) {
      if (ctx.farRoof && P.x > 900 !== !!ctx.rainFar) {
        ctx.rainFar = P.x > 900;
        const q = ctx.rainFar ? (ctx.roof2 ??= ctx.farRoof()) : null;
        uni.tRoof.value = q?.t ?? roof;
        uni.uBox.value.set(...(q?.box ?? [X0, Z0, XW, ZW]));
      }
      const on = !env.titleOn,
        W = on ? aim() : SKIES.clear[3];
      const now = performance.now(),
        dT = Math.min(0.4, (now - clockT) / 1000);
      clockT = now;
      /* true time, so that a slow phone turns the sky as fast */ let far = 0;
      for (const k in N) {
        const d = W[k] - N[k];
        N[k] += d * (1 - Math.exp(-dT * (k === 'wet' && d < 0 ? 0.75 : 1.15)));
        if (Math.abs(d) < 0.004) N[k] = W[k];
        else far = Math.max(far, Math.abs(d));
      }
      fall = N.fall;
      U.wet.value = N.wet;
      CLOUD.value = N.cloud;
      if (far > 0.02 && (relit -= dt) < 0) {
        relit = 0.1;
        env.relight();
      }
      uni.uT.value = (uni.uT.value + dt) % 400;
      uni.uN.value = fall;
      uni.uG.value = open(P) && P.y > 1 ? P.y : 0;
      drops.visible = rings.visible = fall > 0.02;
      rainSound(dt);
      if (fall > 0.55 && (boomT -= dt) < 0) {
        boomT = 12 + Math.random() * 26;
        thunder(0.35 + Math.random() * 0.65);
      }
      if (flash > 0.01) {
        flash *= Math.exp(-dt * 5);
        if (hemi0 !== null) env.hemi.intensity = hemi0 + flash * (2.6 + (Math.sin(uni.uT.value * 60) > 0 ? 1.2 : 0));
      } else if (hemi0 !== null && flash) {
        env.hemi.intensity = hemi0;
        flash = 0;
      }
      herdUp();
      for (const m of stand) m.visible = Math.abs(m.position.y - P.y) < 4 && Math.hypot(m.position.x - P.x, m.position.z - P.z) < 40;
    },
    /** After main.js has set the light for the hour: clouds take the sun away. */
    light() {
      const f = (env.sceneFog ??= { n: scene.fog.near, f: scene.fog.far }),
        k = Math.max(fall, N.cloud * 0.8),
        z = N.haze,
        d = U.day.value;
      env.sun.intensity *= (1 - 0.86 * k) * (1 + 0.08 * z);
      env.sun.shadow.intensity = 1 - cl(Math.max(fall, N.cloud / 0.8));
      env.sun.color.lerp(D1c.set('#ffd9a0'), z * 0.35 * d);
      env.hemi.intensity *= (1 + 0.1 * k * (1 - fall)) * (1 - 0.14 * fall) * (1 + 0.12 * z);
      env.hemi.color.lerp(D1c.set('#c9d0d4').multiplyScalar(0.3 + 0.7 * d), k * 0.6);
      hemi0 = env.hemi.intensity;
      scene.environmentIntensity *= 1 - 0.35 * k;
      scene.fog.near = f.n * (1 - 0.82 * fall) * (1 - 0.7 * z);
      scene.fog.far = f.f * (1 - 0.55 * fall) * (1 - 0.4 * z);
      if (k > 0.01) scene.fog.color.lerp(D1c.set('#8d989e').multiplyScalar(0.1 + d * 0.9), k * 0.75);
      if (z > 0.01) scene.fog.color.lerp(D1c.set('#e9dfc8').multiplyScalar(0.08 + d * 0.92), z * 0.65);
    },
    figure(me, dt) {
      const f = F(),
        up = f.umb.have && fall > 0.06 && exposed && !P.air && !ctx.hands?.held && !ctx.hands?.seat && !P.riding;
      mine.visible = up && me.g.visible;
      const any = loadIs !== '';
      load.visible = any && me.g.visible;
      if (any) {
        load.position.copy(me.g.position);
        load.rotation.y = me.g.rotation.y;
      }
      const h = me.g.rotation.y,
        fr = load.getObjectByName('front');
      if (fr) {
        fr.visible = !ctx.hands?.held && !ctx.hands?.seat;
        if (fr.visible)
          for (const j of up ? [1] : [0, 1]) {
            hold(P.x, me.g.position.y, P.z, h, j ? 0.17 : -0.17, 1.02, 0.36);
            arm(me.g, j, tmp, h);
          }
      }
      if (up) {
        const b = Math.sin(uni.uT.value * 2) * 0.01;
        hold(P.x, me.g.position.y, P.z, h, -0.13, 1.24 + b, 0.22);
        arm(me.g, 0, tmp, h);
        mine.position.set(tmp.x, tmp.y + 0.86, tmp.z);
        mine.rotation.set(0.05 + P.v * 0.03, h, 0.05, 'YXZ');
      }
    },
  };
}
const D1c = new T.Color();
