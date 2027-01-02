// How a week ends: three little scenes. The wall, the supper, the long sleep.
import * as T from '../engine/three.module.min.js';
import { Build, painted } from '../engine/kit.js';
export const part = { kind: 'feature', order: 70 };
export default function (G) {
  const { env } = G,
    { ctx, ui } = env,
    { pick } = G.R;
  const looks = (names) =>
    names.map((n) => ctx.people.find((o) => o.name.split(',')[0] === n && G.friends?.who(o))?.look).filter((q) => q !== undefined);
  const art = (i) => {
    const c = document.createElement('canvas');
    c.width = 420;
    c.height = 594;
    const g = c.getContext('2d'),
      F = env.S.floors;
    g.fillStyle = i === 1 ? '#244f6b' : '#faf8f1';
    g.fillRect(0, 0, 420, 594);
    g.strokeStyle = g.fillStyle = i === 1 ? '#e8f1f7' : '#1f2629';
    g.lineWidth = 2;
    g.font = '800 26px Archivo, Inter, Arial';
    g.fillText(['THE LEME TOWER', 'SECTION', 'SITE'][i], 28, 46);
    if (i < 2)
      F.forEach((q, j) => {
        const w = (i ? q.d : q.w) * 68,
          x = 210 + (i ? q.z : q.x) * 68 - w / 2,
          y = 500 - j * 31;
        g.strokeRect(x, y - 27, w, 27);
        for (let z = 10; z < w; z += i ? 40 : 13) {
          g.beginPath();
          g.moveTo(x + z, y - 27);
          g.lineTo(x + z, y);
          g.stroke();
        }
      });
    else {
      for (let j = 0; j < 9; j++) {
        g.beginPath();
        g.ellipse(210, 300, 40 + j * 19, 60 + j * 22, 0.4, 0, 7);
        g.stroke();
      }
      g.fillStyle = '#ee7233';
      g.fillRect(160, 250, 100, 90);
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return new T.MeshStandardMaterial({ map: t, roughness: 0.9 });
  };
  G.endings = (end, E, pals) =>
    env.api.play(async (c) => {
      const f = c.ui.frame({ title: E.name, see: true }),
        sc = new T.Scene(),
        cam = new T.PerspectiveCamera(40, 1, 0.1, 60),
        who = [],
        me = env.person(env.S.outfit && env.S.outfit !== 'leme' ? 'leme:' + env.S.outfit : 'leme');
      let from,
        to,
        aim,
        t = 0;
      const add = (p, x, y, z, h, pose, sit) => {
          p.g.position.set(x, y, z);
          p.g.rotation.y = h;
          p.pose = pose;
          if (sit) p.sit = true;
          sc.add(p.g);
          who.push(p);
          return p;
        },
        key = (col, k, x, y, z, w = 5) => {
          const l = new T.DirectionalLight(col, k);
          l.position.set(x, y, z);
          l.castShadow = true;
          l.shadow.mapSize.set(1024, 1024);
          Object.assign(l.shadow.camera, { left: -w, right: w, top: w, bottom: -w });
          l.shadow.bias = -0.0008;
          sc.add(l);
          return l;
        },
        M = painted({}, 0.35),
        b = new Build();
      if (end === 'work') {
        sc.background = new T.Color('#cfcabd');
        b.box('#c4bcad', 0, -0.1, 0, 14, 0.1, 10)
          .box('#f3f0e8', 0, 0, -2.6, 14, 4.4, 0.2)
          .box('#efece4', 0.75, 0, -1.1, 0.8, 0.94, 0.8)
          .box('#8c9296', 0, 3.6, -1.5, 5, 0.05, 0.05);
        for (const x of [-1.8, -0.4, 1]) b.cyl('#30363a', x, 3.42, -1.5, 0.06, 0.18, 0.05, 24);
        sc.add(b.mesh(M));
        [0, 1, 2].forEach((i) => {
          const p = new T.Mesh(new T.PlaneGeometry(1.14, 1.61), art(i));
          p.position.set(-1.95 + i * 1.26, 1.75, -2.48);
          sc.add(p);
        });
        const m = env.paperModel(env.S.floors, 0.105);
        m.position.set(0.75, 0.95, -1.1);
        sc.add(m);
        sc.add(new T.HemisphereLight('#fff', '#9c8f7c', 1.4));
        key('#fff0d8', 2.5, 2.5, 5, 4);
        add(me, -0.35, 0, -0.75, 0.75, 'stand');
        add(env.person('prof'), 1.75, 0, -0.55, -0.95, 'talk');
        add(env.person(24), 2.35, 0, 0.15, -1.1, 'phone');
        from = [2.6, 1.7, 4.6];
        to = [0.4, 1.6, 3.5];
        aim = [0.35, 1.2, -1.4];
      } else if (end === 'people') {
        sc.background = new T.Color('#141a26');
        b.box('#4a4f52', 0, -0.1, 0, 16, 0.1, 14)
          .cyl('#e6e2d6', 0, 0.7, 0, 0.82, 0.04, 0.82, 64)
          .cyl('#8c9296', 0, 0, 0, 0.06, 0.7, 0.06, 24)
          .cyl('#8c9296', 0, 0, 0, 0.34, 0.03, 0.34, 40)
          .box('#2f7a5b', 0, 2.5, -3.4, 9, 0.5, 0.2)
          .box('#d9d2c0', 0, 0, -3.6, 12, 3.4, 0.2)
          .box('#b9c4c8', -1.9, 0, -3.1, 2.6, 1.0, 0.7)
          .box('#fff3d2', -1.9, 1.02, -3.1, 2.4, 0.5, 0.05);
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + 0.3,
            r = i % 2 ? 0.52 : 0.26,
            x = Math.sin(a) * r,
            z = Math.cos(a) * r;
          b.cyl('#f4f1e8', x, 0.745, z, 0.13, 0.012, 0.15, 40).cyl(
            ['#d9a24a', '#8a4a22', '#c9672f'][i % 3],
            x,
            0.756,
            z,
            0.09,
            0.012,
            0.08,
            28,
          );
        }
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26,
            x = Math.sin(a) * 0.66,
            z = Math.cos(a) * 0.66;
          b.cyl(['#c9763f', '#e8d9b8', '#6b3d22'][i % 3], x, 0.74, z, 0.034, 0.1, 0.04, 28);
        }
        const L = [...looks(pals), 14, 16, 3, 8, 12].slice(0, 5),
          n = L.length + 1;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + 0.5,
            x = Math.sin(a) * 1.18,
            z = Math.cos(a) * 1.18;
          b.cyl('#c8402c', x, 0.4, z, 0.17, 0.04, 0.17, 40).cyl('#a03222', x, 0, z, 0.15, 0.4, 0.11, 32);
          add(i ? env.person(L[i - 1]) : me, x, -0.31, z, a + Math.PI, i % 3 === 1 ? 'laugh' : 'sit', true).talking = i % 3 === 2;
        }
        sc.add(b.mesh(M));
        sc.add(new T.HemisphereLight('#5f7396', '#6a4a30', 0.9));
        const l = new T.PointLight('#ffd9a0', 34, 12, 1.6);
        l.position.set(0, 2.9, 0.2);
        sc.add(l);
        key('#ffdca8', 1.3, -2, 5, 3, 4);
        from = [3.2, 2.5, 4.2];
        to = [1.6, 2.1, 3.5];
        aim = [0, 0.85, 0];
      } else {
        sc.background = new T.Color('#1a2230');
        b.box('#7c6a55', 0, -0.1, 0, 8, 0.1, 7)
          .box('#c9ccc6', 0, 0, -1.6, 8, 3, 0.15)
          .box('#c2c6c1', -2.3, 0, 0, 0.15, 3, 7)
          .box('#9fc3dc', 0.9, 1.1, -1.5, 1.4, 1.2, 0.04)
          .box('#b98a58', -0.9, 0, -0.6, 2.2, 0.36, 1.05)
          .rbox('#f0ede4', -0.9, 0.36, -0.6, 2.1, 0.17, 0.98, 0.06)
          .rbox('#fbfaf4', -1.72, 0.52, -0.6, 0.42, 0.13, 0.66, 0.06)
          .box('#b98a58', 1.15, 0.7, -1.1, 1.5, 0.04, 0.7);
        for (const x of [0.45, 1.85]) b.box('#30363a', x, 0, -1.1, 0.05, 0.7, 0.6);
        b.cyl('#e4714e', 0.85, 0.74, -1.0, 0.09, 0.1, 0.12, 36).cyl('#d9a24a', 0.85, 0.82, -1.0, 0.1, 0.006, 0.1, 30);
        b.cloth?.('#3f6f88', -0.55, 0.78, -0.6, 1.35, 0.98, { drop: 0.3, folds: 5 });
        sc.add(b.mesh(M));
        const g = me.g;
        add(me, -1.62, 0.63, -0.6, 0, 'stand');
        g.rotation.set(0, Math.PI / 2, 0);
        g.rotation.order = 'YXZ';
        g.rotation.x = -Math.PI / 2;
        g.position.set(0.05, 0.6, -0.6);
        const m = env.paperModel(env.S.floors, 0.07);
        m.position.set(0.9, 0, 0.35);
        m.rotation.y = 0.5;
        sc.add(m);
        sc.add(new T.HemisphereLight('#8fa8cc', '#5a4a3a', 0.9));
        key('#dfeaff', 1.7, 2.5, 3.6, -0.2, 3);
        from = [2.6, 2.3, 2.9];
        to = [1.0, 1.9, 2.3];
        aim = [-0.4, 0.55, -0.5];
      }
      const A = new T.Vector3(...aim);
      c.stage({
        scene: sc,
        camera: cam,
        update(dt) {
          t += dt;
          const k = 1 - Math.exp(-t * 0.35),
            W = innerWidth,
            H = innerHeight,
            top = 80,
            bot = Math.max(top + 120, f.ft.getBoundingClientRect().top || H),
            port = H > W;
          cam.aspect = W / H;
          cam.fov = (2 * Math.atan(Math.max(Math.tan((36 * Math.PI) / 360) * (H / (bot - top)), 0.42 * (H / W))) * 180) / Math.PI;
          cam.setViewOffset(W, H, 0, H / 2 - (top + bot) / 2, W, H);
          cam.position.set(...from.map((v, i) => (v + (to[i] - v) * k) * (port && i !== 1 ? 1.1 : 1)));
          cam.lookAt(A);
          for (const p of who)
            if (!(end === 'crash')) p.step(dt, 0);
            else p.step(dt * 0.4, 0);
        },
      });
      c.sfx(end === 'crash' ? 'ok' : 'good');
      const go = c.ui.button('Next week', { kind: 'main' }),
        F = G.F(),
        seen = ['work', 'people', 'crash'].filter((k) => F.ends.includes(k)).length;
      f.progress(null, `Ending ${seen} of 3`);
      f.ft.append(
        ui.el(
          'div',
          { class: 'u-dock' },
          ui.el('p', { class: 'u-say' }, pick(E.text)),
          ui.el(
            'small',
            {},
            end === 'people'
              ? `With you: ${pals.slice(0, 5).join(', ') || 'the whole studio'}.`
              : end === 'work'
                ? 'Good friends turn a good week into another ending.'
                : 'A better model or a few friends, and it ends somewhere else.',
          ),
          go,
        ),
      );
      await Promise.race([new Promise((r) => (go.onclick = r)), f.left]);
      f.close();
      c.stage(null);
      sc.traverse((m) => {
        m.geometry?.dispose();
        for (const q of [m.material].flat()) q?.map?.dispose?.();
      });
    });
  return null;
}
