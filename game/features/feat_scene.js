// A little stage for things that happen somewhere else: a table, a pew, a train seat, a cell. show(env, o) puts it up, runs o.play(S) and takes it down again.
// o: { title, bg, fov, from, to, aim, tall: { aim, wide } for upright screens, build(S), tick(dt, t, S), play: async (S) => anything }
// S: { sc, b: Build, T, add(person, x, y, z, h, pose, sit), key(colour, strength, x, y, z, width), say(text, answers, small), text(t), progress(k, words), left(): did the player leave? }
import * as T from '../engine/three.module.min.js';
import { Build, painted } from '../engine/kit.js';
export async function show(env, o) {
  const { ui } = env;
  let out = null;
  await env.api.play(async (c) => {
    const f = c.ui.frame({ title: o.title, see: true }),
      sc = new T.Scene(),
      cam = new T.PerspectiveCamera(40, 1, 0.05, o.far ?? 80),
      who = [],
      b = new Build();
    let t = 0,
      gone = false;
    f.left.then(() => (gone = true));
    sc.background = new T.Color(o.bg ?? '#1a2230');
    const S = {
      T,
      sc,
      b,
      cam,
      who,
      env,
      api: env.api,
      left: () => gone,
      me: () => env.person(env.S.outfit && env.S.outfit !== 'leme' ? 'leme:' + env.S.outfit : 'leme'),
      M: painted({}, 0.35),
      add(p, x, y, z, h, pose = 'stand', sit) {
        p.g.position.set(x, y, z);
        p.g.rotation.y = h;
        p.pose = pose;
        if (sit) p.sit = true;
        sc.add(p.g);
        who.push(p);
        return p;
      },
      key(col, k, x, y, z, w = 5) {
        const l = new T.DirectionalLight(col, k);
        l.position.set(x, y, z);
        l.castShadow = true;
        l.shadow.mapSize.set(1024, 1024);
        Object.assign(l.shadow.camera, { left: -w, right: w, top: w, bottom: -w });
        l.shadow.bias = -0.0008;
        sc.add(l);
        return l;
      },
      sky(a, g, k) {
        const l = new T.HemisphereLight(a, g, k);
        sc.add(l);
        return l;
      },
      progress: (k, w) => f.progress(k, w),
      text: (s) => dock(s, []),
      /** Words below the picture, and buttons. Gives back the value of the button, or undefined when the player leaves. */
      say: (s, answers = [['Go on', 1]], small) => dock(s, answers, small),
      wait: (sec) =>
        new Promise((r) => {
          const at = t + sec,
            i = setInterval(() => {
              if (t >= at || gone) {
                clearInterval(i);
                r();
              }
            }, 40);
        }),
    };
    function dock(s, answers, small) {
      let pick;
      const done = new Promise((r) => (pick = r)),
        many = answers.length > 1 ? ui.choices(answers) : null;
      many?.picked.then(pick);
      const row = many
          ? [many.el]
          : answers.map(([label, v]) =>
              ui.button(label, {
                kind: 'main',
                on: () => {
                  c.sfx('tick');
                  pick(v);
                },
              }),
            ),
        side = innerHeight < 500 && innerWidth > innerHeight && s && !small && row.length === 1 && !many;
      /* a phone on its side: words and the one button share a line, the picture keeps the height */ if (side)
        row[0].style.minWidth = '9.5rem';
      f.ft.replaceChildren(
        ui.el(
          'div',
          { class: 'u-dock', style: side ? 'grid-template-columns:minmax(0,1fr) auto;align-items:center' : null },
          s ? ui.el('p', { class: 'u-say' }, s) : null,
          small ? ui.el('small', {}, small) : null,
          ...row,
        ),
      );
      return answers.length ? Promise.race([done, f.left.then(() => undefined)]) : Promise.resolve();
    }
    await o.build(S);
    if (b.vn || b.soup) sc.add(b.mesh(S.M));
    const A = new T.Vector3(...o.aim),
      A2 = new T.Vector3(...(o.tall?.aim ?? o.aim)),
      to = o.to ?? o.from;
    c.stage({
      scene: sc,
      camera: cam,
      update(dt) {
        t += dt;
        const k = 1 - Math.exp(-t * 0.35),
          W = innerWidth,
          H = innerHeight,
          top = 70,
          bot = Math.max(top + 120, f.ft.getBoundingClientRect().top || H),
          port = H > W;
        cam.aspect = W / H;
        cam.fov =
          (2 *
            Math.atan(
              Math.max(
                Math.tan(((o.fov ?? 38) * Math.PI) / 360) * (H / (bot - top)) * Math.min(1, Math.max(0.74, (bot - top) / 290)),
                ((port && o.tall?.wide) || (o.wide ?? 0.42)) * (H / W),
              ),
            ) *
            180) /
          Math.PI;
        /* a low strip of picture (a phone on its side) is shown a little closer */ cam.setViewOffset(
          W,
          H,
          0,
          H / 2 - (top + bot) / 2,
          W,
          H,
        );
        cam.position.set(...o.from.map((v, i) => (v + (to[i] - v) * k) * (port && i !== 1 && o.far !== 900 ? 1.06 : 1)));
        cam.lookAt(port ? A2 : A);
        o.tick?.(dt, t, S);
        for (const p of who) p.step(dt, p.v ?? 0);
      },
    });
    try {
      out = await o.play(S);
    } finally {
      f.close();
      c.stage(null);
      for (const p of who) p.g.removeFromParent();
      sc.traverse((m) => {
        m.geometry?.dispose();
        for (const q of [m.material].flat()) q?.map?.dispose?.();
      });
    }
  });
  return out;
}
