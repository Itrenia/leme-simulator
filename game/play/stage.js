// The canvas, the renderer, the scene, ctx (what places get to build with), the picture and the hands.
import * as T from '../engine/three.module.min.js';
import { U, POTATO } from '../engine/kit.js';
import { createGfx, makeSun } from '../render/gfx.js';
import { createCtx } from '../engine/core.js';
import { createSky } from '../render/sky.js';
import { M } from './state.js';
import { $, low } from './week.js';

// ---- picture
const canvas = $('#view'),
  renderer = new T.WebGLRenderer({ canvas, antialias: !POTATO, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has('shaders');
renderer.extensions.has('WEBGL_multi_draw'); // asking every shader for its error text makes the page wait for the graphics card: only with ?shaders
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.1, 900);
scene.fog = new T.Fog('#c5d5dc', low ? 85 : 130, low ? 420 : 620);
await document.fonts?.load?.('800 40px Archivo').catch(() => 0);
await new Promise((r) => setTimeout(r, 30));
const ctx = createCtx(scene, low),
  PLACE = ctx.places,
  sky = createSky(scene),
  hemi = new T.HemisphereLight('#cfe4f2', '#8a8264', 1),
  sun = makeSun();
scene.add(hemi, sun, sun.target);
const pic = createGfx({ renderer, scene, camera, ctx });
pic.sun = sun;
pic.hemi = hemi;
ctx.night = 0;
ctx.roomLook = () => M.S.room;
ctx.cups = () => M.S.f?.box?.cups ?? 0;
ctx.U = U;
M.hands = null;
try {
  M.hands = (await import('../engine/hands.js')).attach(ctx);
} catch (e) {
  console.error('hands:', e.stack ?? e);
} // things one can take hold of: docs/HANDS.md
M.next = null;
try {
  M.next = (await import('../body/next_move.js')).attach(ctx);
} catch (e) {
  console.error('next_move:', e.stack ?? e);
}

export { canvas, renderer, scene, camera, ctx, PLACE, sky, hemi, sun, pic };
