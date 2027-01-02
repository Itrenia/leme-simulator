// Leme: body, clothes, the wardrobe, and where P (the player) stands.
import * as T from '../engine/three.module.min.js';
import { Build, painted } from '../engine/kit.js';
import * as PEOPLE from '../body/people.js';
import * as ui from '../engine/ui.js';
import './light.js';
import { M, hub } from './state.js';
import { person, paperModel, $, save } from './week.js';
import { scene, PLACE } from './stage.js';

// ---- people, cats, bus, plane
M.leme = person(M.S.outfit && M.S.outfit !== 'leme' ? 'leme:' + M.S.outfit : 'leme');
M.leme.g.userData.live = true;
scene.add(M.leme.g);
const OUTFITS = PEOPLE.OUTFITS ?? [{ id: 'leme', name: 'Studio black' }];
function wear(id) {
  const old = M.leme;
  try {
    M.leme = person(id === 'leme' ? id : 'leme:' + id);
  } catch {
    return;
  }
  scene.remove(old.g);
  old.g.traverse((m) => m.geometry?.dispose());
  M.leme.g.userData.live = true;
  /* he moves: never bake him into the scenery */ scene.add(M.leme.g);
  M.S.outfit = id;
  save();
}
/** The wardrobe: turn round in front of the mirror, pick, go. */
async function wardrobe() {
  const m0 = M.mode;
  M.mode = 'game';
  document.documentElement.dataset.mode = 'game';
  const sc = new T.Scene();
  sc.background = new T.Color('#d8d3c6');
  const b = new Build();
  b.box('#b98a58', 0, -0.1, 0, 14, 0.1, 9)
    .box('#efeae0', 0, 0, -2.4, 14, 5, 0.2)
    .box('#2f7a5b', 0, 0, 0, 1.6, 0.06, 1.6)
    .box('#c9a877', -2.4, 0, -1.8, 1.5, 2.3, 0.7)
    .box('#8a6b4e', -2.4, 1.95, -1.4, 1.3, 0.04, 0.04);
  ['#1f2125', '#24496b', '#f4f4f0', '#cfe0db', '#1f2125'].forEach((c, i) => b.box(c, -2.9 + i * 0.24, 1.15, -1.42, 0.06, 0.75, 0.42));
  const room = b.mesh(painted({}, 0.4));
  sc.add(room, new T.HemisphereLight('#fff', '#a08c70', 1.5));
  const k = new T.DirectionalLight('#fff3de', 2.6);
  k.position.set(2.5, 4.5, 4);
  k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024);
  Object.assign(k.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -1 });
  k.shadow.bias = -0.0006;
  sc.add(k);
  let id = M.S.outfit ?? 'leme',
    me = null,
    spin = 0.35,
    drag = null,
    t = 0;
  const set = (n) => {
    id = n;
    if (me) {
      sc.remove(me.g);
      me.g.traverse((m) => m.geometry?.dispose());
    }
    me = person(id === 'leme' ? id : 'leme:' + id);
    me.pose = 'stand';
    me.g.position.y = 0.06;
    sc.add(me.g);
    t = 0;
  };
  set(id);
  const cam = new T.PerspectiveCamera(32, 1, 0.1, 40);
  let S0 = null;
  hub.c.stage({
    scene: sc,
    camera: cam,
    update(dt) {
      t += dt;
      if (!drag) spin += dt * 0.35;
      me.pose = t < 1.3 ? 'wave' : 'stand';
      me.g.rotation.y = spin;
      me.step(dt, 0);
      const W = innerWidth,
        H = innerHeight,
        dock = H - (S0?.el.getBoundingClientRect().top ?? H * 0.7),
        free = Math.max(H - dock, 120);
      /* the figure stands in what the sheet leaves free */ cam.aspect = W / H;
      cam.fov = (2 * Math.atan((1.08 * H) / free / 4.6) * 180) / Math.PI;
      cam.setViewOffset(W, H, 0, dock / 2, W, H);
      cam.position.set(0, 1.2, 4.6);
      cam.lookAt(0, 0.95, 0);
    },
  });
  const L = ui.list([]),
    draw = () =>
      L.replaceChildren(
        ...OUTFITS.map((o) =>
          ui.row(o.name, {
            sub: o.note,
            pressed: o.id === (id === 'leme' ? 'studio' : id),
            on: () => {
              hub.sfx('tick');
              set(o.id);
              draw();
            },
          }),
        ),
      );
  draw();
  const H = $('#mg');
  S0 = ui.sheet({
    title: 'Wardrobe',
    sub: 'Drag to turn around',
    body: L,
    foot: [ui.button('Wear this', { kind: 'main', value: 'wear' })],
    place: 'dock',
    close: false,
    layer: 'game',
  });
  S0.el.classList.add('u-ward');
  const dn = (e) => {
      if (!e.target.closest('.u-sheet')) drag = { x: e.clientX };
    },
    mv = (e) => {
      if (drag) {
        spin += (e.clientX - drag.x) * 0.011;
        drag.x = e.clientX;
      }
    },
    upp = () => (drag = null);
  H.addEventListener('pointerdown', dn);
  addEventListener('pointermove', mv);
  addEventListener('pointerup', upp);
  addEventListener('pointercancel', upp);
  await S0.done;
  H.removeEventListener('pointerdown', dn);
  removeEventListener('pointermove', mv);
  removeEventListener('pointerup', upp);
  removeEventListener('pointercancel', upp);
  hub.c.stage(null);
  me.g.traverse((m) => m.geometry?.dispose());
  hub.sfx('good');
  wear(id);
  M.mode = m0;
  document.documentElement.dataset.mode = m0;
}
const P = { x: 0, y: 0, z: 12, h: 0, v: 0 };
let myModel = null;
const showModel = () => {
  const q = PLACE.model;
  if (myModel) scene.remove(myModel);
  if (!q) return;
  myModel = paperModel(M.S.floors, 0.12);
  myModel.position.set(q.x, q.y, q.z);
  scene.add(myModel);
};
const unlimp = () => {
    if (M.leme?.limp) {
      M.leme.limp = null;
      M.emoteT = hub.FALL.stun = 0;
    }
  },
  home = () => {
    unlimp();
    if (M.hands?.seat) M.hands.stand(true);
    const q = PLACE.wake ?? PLACE.sleep ?? { x: 0, y: 0, z: 14, h: 0 };
    P.x = q.x;
    P.y = q.y;
    P.z = q.z;
    P.h = M.yaw = q.h ?? 0;
    P.v = 0;
  };

export { wear, wardrobe, P, showModel, unlimp, home };
