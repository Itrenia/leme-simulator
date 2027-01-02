// Leme: body, clothes, the wardrobe, and where P (the player) stands.
import * as T from '../engine/three.module.min.js';
import { Build, painted } from '../engine/kit.js';
import * as PEOPLE from '../body/people.js';
import * as ui from '../engine/ui.js';
import * as LOOK from '../body/look.js';
import './light.js';
import { M, hub } from './state.js';
import { person, paperModel, $, save } from './week.js';
import { scene, PLACE } from './stage.js';

// ---- people, cats, bus, plane
PEOPLE.setLeme(M.S.look);
M.leme = person(M.S.outfit && M.S.outfit !== 'leme' ? 'leme:' + M.S.outfit : 'leme');
M.leme.g.userData.live = true;
scene.add(M.leme.g);
const OUTFITS = PEOPLE.OUTFITS ?? [{ id: 'leme', name: 'Studio black' }];
function wear(id) {
  const old = M.leme;
  PEOPLE.setLeme(M.S.look);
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
  const mine = LOOK.cleanLook(M.S.look),
    face = ui.el('div', { class: 'u-mine' }),
    own = ui.el('div', { class: 'u-mine' });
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
    PEOPLE.setLeme(mine);
    me = person(id === 'leme' ? id : 'leme:' + id);
    me.pose = 'stand';
    me.g.position.y = 0.06;
    sc.add(me.g);
    t = 0;
  };
  set(id);
  const cam = new T.PerspectiveCamera(32, 1, 0.1, 40);
  let S0 = null,
    near = 0;
  hub.c.stage({
    scene: sc,
    camera: cam,
    update(dt) {
      t += dt;
      if (!drag) spin += dt * 0.35;
      me.pose = t < 1.3 ? 'wave' : 'stand';
      me.g.rotation.y = spin;
      me.step(dt, 0);
      // the figure stands in what the panel leaves free: beside it, or above it on an upright phone. In the face tab one comes closer
      const W = innerWidth,
        H = innerHeight,
        r = S0?.el.getBoundingClientRect(),
        side = !!r && r.left > W * 0.3,
        freeW = side ? r.left : W,
        freeH = side || !r ? H : Math.max(r.top, 120);
      near += ((face.isConnected ? 1 : 0) - near) * Math.min(1, dt * 7);
      const tall = Math.max(2.16 - near * 1.5, ((1.25 - near * 0.65) * freeH) / freeW);
      cam.aspect = W / H;
      cam.fov = (2 * Math.atan((tall * H) / freeH / 2 / 4.6) * 180) / Math.PI;
      cam.setViewOffset(W, H, (W - freeW) / 2, (H - freeH) / 2, W, H);
      cam.position.set(0, 1.2 + near * 0.45, 4.6);
      cam.lookAt(0, 0.95 + near * 0.63, 0);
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
  const any = (a) => a[Math.floor(Math.random() * a.length)],
    change = (part, k, v, to = id) => {
      mine[part][k] = v;
      hub.sfx('tick');
      const was = id;
      set(to);
      t = 2; // no waving at every click
      if (was !== to) draw();
    },
    pages = () => {
      const f = { ...LOOK.FACE0, ...mine.face },
        o = mine.own,
        F = (k) => (v) => change('face', k, v),
        O = (k) => (v) => change('own', k, v, 'own'),
        none = [['None', null], ...LOOK.CLOTH];
      face.replaceChildren(
        ui.segments('Hair', LOOK.HAIRS, f.hair, F('hair')),
        ui.swatches('Hair colour', LOOK.HAIRC, f.hairC, F('hairC')),
        ui.swatches(
          'Skin',
          LOOK.SKIN.map((c, i) => [`Skin ${i + 1}`, c]),
          f.skin,
          F('skin'),
        ),
        ui.segments('Glasses', LOOK.GLASSES, f.glasses, F('glasses')),
        ui.segments('Build', LOOK.BUILD, f.w, F('w')),
      );
      own.replaceChildren(
        ui.segments('Top', LOOK.TOPS, o.top, O('top')),
        ui.swatches('Top colour', LOOK.CLOTH, o.topC, O('topC')),
        ui.segments('Trousers', LOOK.BOTTOMS, o.bottom, O('bottom')),
        ui.swatches('Trousers colour', LOOK.CLOTH, o.bottomC, O('bottomC')),
        ui.segments('Shoes', LOOK.SHOES, o.shoe, O('shoe')),
        ui.swatches('Shoe colour', LOOK.CLOTH, o.shoeC, O('shoeC')),
        ui.segments('Bag', LOOK.BAGS, o.bag, O('bag')),
        ui.swatches('Bag colour', LOOK.CLOTH, o.bagC, O('bagC')),
        ui.swatches('Cap', none, o.cap, O('cap')),
        ui.swatches('Print on a T-shirt', none, o.print, O('print')),
      );
    },
    surprise = () => {
      const p = (L) => any(L)[1];
      Object.assign(mine.face, { hair: p(LOOK.HAIRS), hairC: p(LOOK.HAIRC), glasses: p(LOOK.GLASSES) });
      Object.assign(mine.own, {
        top: p(LOOK.TOPS),
        topC: p(LOOK.CLOTH),
        bottom: p(LOOK.BOTTOMS),
        bottomC: p(LOOK.CLOTH),
        shoe: p(LOOK.SHOES),
        shoeC: p(LOOK.CLOTH),
        bag: p(LOOK.BAGS),
        bagC: p(LOOK.CLOTH),
        cap: Math.random() < 0.3 ? p(LOOK.CLOTH) : null,
        print: Math.random() < 0.4 ? p(LOOK.CLOTH) : null,
      });
      hub.sfx('good');
      set('own');
      draw();
      pages();
    };
  pages();
  const H = $('#mg');
  S0 = ui.sheet({
    title: 'Wardrobe',
    sub: 'Drag to turn around',
    body: ui.tabs([
      ['Outfits', L],
      ['Face and hair', face],
      ['My own clothes', own],
    ]),
    foot: [ui.button('Surprise me', { on: surprise }), ui.button('Wear this', { kind: 'main', value: 'wear' })],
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
  M.S.look = mine;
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
