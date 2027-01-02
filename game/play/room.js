// The screen where one changes the hostel room: the room itself stays in view and changes at once. What there is to choose: places/hostelroom/room_look.js.
import * as ui from '../engine/ui.js';
import { ROOM, cleanRoom } from '../places/hostelroom/room_look.js';
import { M, hub } from './state.js';
import { save } from './week.js';
import { ctx, camera, pic } from './stage.js';
import { P } from './leme.js';
import { toast } from './hud.js';

/** Works from anywhere: the camera goes to the room and comes back, Leme keeps his place. */
async function decorate() {
  const q = ctx.myRoom;
  if (!q) return toast('Your room is still being built. Try again in a moment.');
  if (M.hands?.seat) M.hands.stand(true);
  M.hands?.letGo?.();
  ctx.leaveGuest?.(); // in a friend's room: this is about the own one
  const m0 = M.mode,
    was = { x: P.x, y: P.y, z: P.z },
    now = cleanRoom(M.S.room),
    lamp = () => (M.lampT = 0);
  let S = null;
  const show = () => {
      q.draw(now, ctx.cups());
      pic.contacts();
      ctx.light(P.x, P.y, P.z, 1 - ctx.night, true);
    },
    page = ui.el('div', { class: 'u-mine' }),
    fill = () =>
      page.replaceChildren(
        ...ROOM.map(([k, label, kind, list]) =>
          (kind === 'pick' ? ui.segments : ui.swatches)(label, list, now[k], (v) => {
            now[k] = v;
            hub.sfx('tick');
            show();
          }),
        ),
      ),
    surprise = () => {
      for (const [k, , , list] of ROOM) now[k] = list[Math.floor(Math.random() * list.length)][1];
      hub.sfx('good');
      show();
      fill();
    };
  M.mode = 'game';
  document.documentElement.dataset.mode = 'game';
  [P.x, P.y, P.z] = q.at;
  pic.feet([]);
  M.decor = {
    view(c) {
      // the room stands in what the panel leaves free: beside it, or above it on an upright phone
      const W = innerWidth,
        H = innerHeight,
        r = S?.el.getBoundingClientRect(),
        side = !!r && r.left > W * 0.3,
        freeW = side ? r.left : W,
        freeH = side || !r ? H : Math.max(r.top, 120),
        tall = Math.max(1.5, (2.3 * freeH) / freeW);
      M.leme.g.visible = false;
      c.aspect = W / H;
      c.fov = (2 * Math.atan((tall * H) / freeH / 2) * 180) / Math.PI;
      c.position.set(...q.eye);
      c.lookAt(...q.aim);
      c.setViewOffset(W, H, (W - freeW) / 2, (H - freeH) / 2, W, H);
    },
  };
  try {
    lamp();
    show();
    fill();
    S = ui.sheet({
      title: 'Your room',
      sub: 'Block 59, level 7',
      body: page,
      foot: [ui.button('Surprise me', { on: surprise }), ui.button('Keep it', { kind: 'main', value: 'keep' })],
      place: 'dock',
      close: false,
      layer: 'game',
    });
    S.el.classList.add('u-ward');
    await S.done;
    M.S.room = now;
    hub.sfx('good');
  } finally {
    M.decor = null;
    camera.clearViewOffset();
    Object.assign(P, was);
    M.leme.g.visible = true;
    M.mode = m0;
    document.documentElement.dataset.mode = m0;
    lamp();
    save();
  }
}

export { decorate };
