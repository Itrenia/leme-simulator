// Keys, mouse, touch stick and the round buttons.
import { clamp } from '../engine/kit.js';
import * as ui from '../engine/ui.js';
import { M, hub } from './state.js';
import { $, touch, OPT } from './week.js';
import { canvas, pic } from './stage.js';
import { wake } from './sound.js';

// ---- controls
const keys = new Set(),
  stick = { id: -1, x: 0, y: 0, ox: 0, oy: 0, run: false },
  look = { id: -1, x: 0, y: 0 };
M.yaw = 0;
M.pitch = 0.2;
M.dragT = 9;
M.mode = 'title';
M.stage = null;
M.act = null;
const nub = $('#stick'),
  restStick = () => {
    nub.removeAttribute('data-on');
    nub.removeAttribute('data-run');
    nub.style.translate = nub.firstElementChild.style.translate = '';
  },
  letGo = () => {
    keys.clear();
    Object.assign(stick, { id: -1, x: 0, y: 0, run: false });
    look.id = -1;
    restStick();
  }; // a call, another app, a turned phone: nothing stays pressed
addEventListener('pagehide', () => M.keep());
addEventListener('orientationchange', () => letGo());
canvas.addEventListener('pointerdown', (e) => {
  wake();
  if (M.mode !== 'walk') return;
  canvas.setPointerCapture(e.pointerId);
  if (M.hands?.down(e)) return;
  if (e.pointerType !== 'mouse' && stick.id < 0 && e.clientX < innerWidth * 0.5 === (OPT.hand !== 'left')) {
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    nub.style.translate = `${e.clientX}px ${e.clientY}px`;
    nub.dataset.on = 1;
    nub.firstElementChild.style.translate = '0 0';
  } else if (look.id < 0) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', (e) => {
  if (M.hands?.move(e)) return;
  if (e.pointerId === stick.id) {
    let x = (e.clientX - stick.ox) / 52,
      y = (e.clientY - stick.oy) / 52;
    const d = Math.hypot(x, y);
    stick.run = d > 1.15;
    stick.d = d;
    if (d > 1) {
      x /= d;
      y /= d;
    }
    stick.x = x;
    stick.y = y;
    nub.toggleAttribute('data-run', stick.run);
    nub.firstElementChild.style.translate = `${x * 52}px ${y * 52}px`;
  } else if (e.pointerId === look.id) {
    M.yaw -= (e.clientX - look.x) * 0.0058 * OPT.look;
    M.pitch = clamp(M.pitch + (e.clientY - look.y) * 0.0042 * OPT.look, -0.25, 1.1);
    look.x = e.clientX;
    look.y = e.clientY;
    M.dragT = 0;
  }
});
const up = (e) => {
  M.hands?.up(e);
  if (e.pointerId === stick.id) {
    stick.id = -1;
    stick.x = stick.y = 0;
    stick.run = false;
    restStick();
  }
  if (e.pointerId === look.id) look.id = -1;
};
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  wake();
  if (M.mode === 'walk') {
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (
      !(
        e.code === 'KeyE' &&
        (M.act?.id === 'talk' || M.act?.id === 'backpat') &&
        M.act.face &&
        !M.hands?.held &&
        !M.hands?.grab &&
        !M.hands?.seat
      ) &&
      M.hands?.key(e)
    ) {
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE' || e.code === 'Enter') {
      e.preventDefault();
      hub.doAct();
    }
    if (e.code === 'Escape') hub.menu();
    if (e.code === 'Space') hub.jump();
    if (e.code === 'KeyF') hub.wave();
    if (e.code === 'KeyC') M.next?.toggle();
    if (e.code === 'KeyZ') M.next?.prone();
    if (e.code === 'KeyX') hub.goLimp();
    if (e.code === 'KeyV') hub.strike('push');
    if (e.code === 'KeyG') hub.strike('punch');
    if (e.code === 'KeyB') {
      e.preventDefault();
      hub.emotes();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      hub.bigMap();
      return;
    }
    if (e.code === 'KeyR') {
      e.preventDefault();
      hub.phone();
      return;
    }
    keys.add(e.code);
  }
});
addEventListener('keyup', (e) => {
  M.hands?.keyup(e);
  keys.delete(e.code);
});
addEventListener('blur', () => letGo());
for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  letGo();
  pic.hush();
  if (document.hidden) M.keep();
});
$('#act').addEventListener('click', () => hub.doAct());
$('#jumpB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hub.jump();
});
$('#waveB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hub.wave();
});
$('#menuB').addEventListener('click', () => hub.menu());
$('#pushB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hub.strike('push');
});
$('#punchB').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hub.strike('punch');
});
$('#emoteB').addEventListener('click', () => hub.emotes());
$('#mapB').addEventListener('click', () => hub.bigMap());
if (!touch)
  for (const [n, k] of [
    ['#waveB', 'F'],
    ['#jumpB', 'Space'],
    ['#crouchB', 'C'],
    ['#pushB', 'V'],
    ['#punchB', 'G'],
    ['#phoneB', 'R'],
    ['#menuB', 'Esc'],
    ['#mapB', 'M'],
  ])
    $(n).append(ui.key(k));
if (!touch) $('#act').prepend(ui.key('E'));
$('#phoneB').addEventListener('click', () => hub.phone());

export { keys, stick, look, letGo };
