// Sky light and sun by the hour, and the first round of building.
import * as T from '../engine/three.module.min.js';
import { U, clamp } from '../engine/kit.js';
import * as ui from '../engine/ui.js';
import { M } from './state.js';
import { V, low } from './week.js';
import { renderer, scene, ctx, sky, hemi, sun, pic } from './stage.js';
import { PART, FIRST, shade, heldNow, make } from './loading.js';

const pm = new T.PMREMGenerator(renderer),
  skyScene = new T.Scene(),
  skyCopy = new T.Mesh(sky.geometry, sky.material);
skyCopy.frustumCulled = false;
skyScene.add(skyCopy);
let env = null;
M.envAt = -9;
// Behind the loading screen the graphics card has nothing to do, so each part's shaders go to it as soon as the part stands, and it works on them while the next part is built. For that the light must be as on the title picture already.
light(17.6);
{
  const all = FIRST.reduce((q, m) => q + (PART[m]?.weight ?? 2), 2);
  let done = 0;
  for (const m of FIRST) {
    ui.loading(done / all, `Drawing ${PART[m]?.title ?? m}`);
    const H = (M.held = new Set());
    try {
      await make(m);
    } finally {
      M.held = null;
    }
    shade(heldNow(H), true);
    done += PART[m]?.weight ?? 2;
    ui.loading(done / all);
  }
}
M.loading = false;
pic.adopt();
function light(h) {
  // h: hour of the day, may run past 24
  const k = h % 24,
    e = Math.sin(((k - 7) / 12) * Math.PI),
    up = k > 6 && k < 20,
    az = ((k - 13) / 12) * Math.PI;
  U.day.value = clamp((up ? e : -1) * 4 + 0.35, 0, 1);
  U.dusk.value = up ? clamp(1 - Math.abs(e - 0.04) / 0.34, 0, 1) * 0.92 : 0;
  const d = U.day.value,
    night = 1 - d;
  const el = Math.max(e, 0.1);
  U.sun.value.set(-Math.sin(az) * 0.8, up ? e * 1.15 : -0.3, 0.42).normalize();
  const dir = d > 0.12 ? V(-Math.sin(az) * 0.8, el * 1.15, 0.42).normalize() : V(-0.4, 0.8, 0.3).normalize();
  sun.userData.dir = dir;
  sun.color.set(d > 0.12 ? '#fff1da' : '#8fb0e0').lerp(new T.Color('#ff9a5a'), U.dusk.value * 0.75);
  sun.intensity = d > 0.12 ? 3.3 * clamp(d, 0.25, 1) * (1 - U.dusk.value * 0.35) : 1.15;
  hemi.intensity = 1.25 - d * 0.31;
  /* bright enough to find one's way at night */ hemi.color.set('#6f86ad').lerp(new T.Color('#e4ebee'), d);
  hemi.groundColor.set('#2c2f35').lerp(new T.Color('#978c6b'), d);
  scene.fog.color
    .set('#0d1220')
    .lerp(new T.Color('#c3d5df'), d)
    .lerp(new T.Color('#d99a78'), U.dusk.value * 0.6);
  renderer.toneMappingExposure = 0.92 + night * 0.35;
  ctx.night = night;
  ctx.hour = h;
  for (const f of ctx.onNight ?? []) f(night, h);
  scene.environmentIntensity = 0.5 + d * 0.05;
  if (Math.abs(h - M.envAt) > (low ? 1.2 : 0.45)) {
    M.envAt = h;
    const n = pm.fromScene(skyScene, 0, 0.1, 1000);
    scene.environment = n.texture;
    env?.dispose();
    env = n;
  }
}

export { light };
