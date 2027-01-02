// The skyline: one mesh, windows drawn by the shader. HDB blocks, condominiums, offices, sheds, the control tower.
// Kinds of wall: 0 plain, 1 HDB window side, 2 HDB corridor side, 3 office bands, 4 condominium balconies, 5 shed.
import { clamp } from '../../engine/kit.js';
export class Facades {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.f = [];
    this.fp = []; /* footprints of what stands on the ground: [x, z, half w, half d, cos, sin] */
  }
  quad(a, b, c, d, col, kind = 0, seed = 0, u = 1, v = 1, v0 = 0) {
    const n = [0, 1, 2].map((i) => {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        return (b[j] - a[j]) * (d[k] - a[k]) - (b[k] - a[k]) * (d[j] - a[j]);
      }),
      l = Math.hypot(...n) || 1,
      uv = [
        [0, v0],
        [u, v0],
        [u, v0 + v],
        [0, v0 + v],
      ],
      P = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...P[i]);
      this.n.push(n[0] / l, n[1] / l, n[2] / l);
      this.c.push(...col);
      this.f.push(...uv[i], kind, seed);
    }
  }
  /** Box: middle x, z, size w (along local x) and d, rotation r, from y0 up h. kinds = [front and back, ends]. */
  box(x, z, w, d, r, y0, h, col, kinds = [0, 0], seed = 0, top = null, back = kinds[0]) {
    const c = Math.cos(r),
      s = Math.sin(r),
      q = (a, y, b) => [x + (c * a * w) / 2 + (s * b * d) / 2, y, z - (s * a * w) / 2 + (c * b * d) / 2],
      y1 = y0 + h;
    if (y0 === 0 && h > 5) this.fp.push([x, z, w / 2, d / 2, c, s]);
    const W = (a, b, k, u) =>
      this.quad(q(...[a[0], y0, a[1]]), q(b[0], y0, b[1]), q(b[0], y1, b[1]), q(a[0], y1, a[1]), col, k, seed, u, h, y0);
    W([-1, 1], [1, 1], kinds[0], w);
    W([1, 1], [1, -1], kinds[1], d);
    W([1, -1], [-1, -1], back, w);
    W([-1, -1], [-1, 1], kinds[1], d);
    this.quad(q(-1, y1, 1), q(1, y1, 1), q(1, y1, -1), q(-1, y1, -1), top ?? col.map((v) => v * 0.8));
  }
  /** Hipped roof. */
  hip(x, z, w, d, r, y, h, col) {
    const c = Math.cos(r),
      s = Math.sin(r),
      q = (a, yy, b) => [x + c * a + s * b, yy, z - s * a + c * b],
      W = w / 2,
      D = d / 2,
      k = Math.max(0.1, W - D),
      e = [q(-W, y, D), q(W, y, D), q(W, y, -D), q(-W, y, -D)],
      t = [q(-k, y + h, 0), q(k, y + h, 0)];
    this.quad(e[0], e[1], t[1], t[0], col);
    this.quad(e[2], e[3], t[0], t[1], col);
    this.quad(e[1], e[2], t[1], t[1], col);
    this.quad(e[3], e[0], t[0], t[0], col);
  }
  round(x, z, r0, r1, y0, h, col, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832;
      this.quad(
        [x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0],
        [x + Math.sin(b) * r0, y0, z + Math.cos(b) * r0],
        [x + Math.sin(b) * r1, y0 + h, z + Math.cos(b) * r1],
        [x + Math.sin(a) * r1, y0 + h, z + Math.cos(a) * r1],
        col,
      );
    }
  }
  geo(T) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('f', new T.Float32BufferAttribute(this.f, 4));
    return g;
  }
}
export function facadeMaterial(T) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    night = { value: 0 };
  m.userData.night = night;
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 f;varying vec4 vf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvf=f;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec4 vf;uniform float uNight;float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float bx(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec3 lit=vec3(0.);{float k=floor(vf.z+.5);vec2 q=vf.xy;float sd=floor(vf.w*100.+.5)/100.;vec3 wall=diffuseColor.rgb,glass=vec3(.10,.15,.19);
if(k>.5){vec2 cs=k<2.5?vec2(3.3,2.8):k<3.5?vec2(2.,4.):k<4.5?vec2(4.2,3.1):k<5.5?vec2(6.,7.):vec2(6.4,2.8);vec2 g=q/cs,i=floor(g),r=fract(g);vec2 w=fwidth(g);float ww=max(w.x,w.y),far=1.-smoothstep(.35,1.1,ww);float hs=hh(i+sd*17.),on=0.,a=0.;w=min(w,vec2(.3));
if(k<1.5){float pn=step(.66,fract((i.x+sd*3.)*.2));wall=mix(wall,wall*vec3(.93,.74,.6)*mix(1.,.9,fract(sd*.37)),pn*.8);wall=mix(wall,wall*1.12,bx(r.y,.0,.1,w.y));a=bx(r.x,.2,.8,w.x)*bx(r.y,.32,.82,w.y);glass=mix(glass,vec3(.3,.34,.36),step(.6,hs)*.6);float led=bx(r.x,.84,.98,w.x)*bx(r.y,.2,.5,w.y);wall=mix(wall,wall*.55,led*.8);on=step(hs,.44);lit=mix(vec3(1.,.78,.45),vec3(.9,.95,1.),step(.7,fract(hs*7.)));}
else if(k<2.5){a=bx(r.y,.42,.94,w.y);glass=mix(vec3(.2,.2,.2),vec3(.33,.3,.27),step(.5,hs)*bx(r.x,.2,.75,w.x)*far);wall=mix(wall,wall*1.08,step(.36,r.y));on=mix(.16+.75*bx(r.x,.3,.7,.28)*smoothstep(.45,.95,r.y),.42,far)*mix(.55,1.,hs);lit=vec3(1.,.82,.52);}
else if(k>5.5){a=bx(vf.x,2.3,4.1,.05)*bx(r.y,.12,.8,w.y);glass=wall*.45;on=1.;lit=vec3(1.,.9,.68);}
else if(k<3.5){a=bx(r.y,.3,.88,w.y)*(1.-.45*bx(r.x,0.,.07,w.x));glass=mix(vec3(.1,.19,.24),vec3(.22,.34,.4),fract(hs*3.)*.6);on=step(hh(vec2(floor(i.x/3.),i.y)+sd),.4);lit=vec3(.86,.93,.95)*(.3+.4*fract(hs*5.))*mix(1.,.4*(.7+.3*hs)*(.65+.6*smoothstep(.3,.88,r.y)),far);
if(i.y<.5){a=bx(r.y,.03,.9,w.y)*(1.-.7*bx(r.x,0.,.05,w.x));glass=vec3(.06,.1,.12);wall=mix(wall,wall*.6,1.-step(.03,r.y));on=.5;}}
else if(k<4.5){float bal=step(.5,fract(i.x*.5+.01));a=mix(bx(r.x,.12,.88,w.x)*bx(r.y,.2,.86,w.y),bx(r.x,.04,.96,w.x)*bx(r.y,.36,.95,w.y),bal);glass=mix(glass,vec3(.2,.3,.34),bal);on=step(hs,.4);lit=vec3(1.,.8,.52);}
else{wall*=.93+.07*step(.5,fract(q.x*1.6));a=bx(r.y,.66,.82,w.y)*step(1.,i.y+.5)*bx(r.x,.08,.92,w.x);float dr=(1.-step(.5,i.y))*bx(r.x,.2,.8,w.x)*(1.-step(.62,r.y))*step(.4,hs);wall=mix(wall,vec3(.45,.48,.5)*(.9+.1*step(.5,fract(q.y*3.))),dr);on=step(hs,.25);lit=vec3(.9,.95,1.);}
if(k<2.5&&q.y<3.){a=1.-bx(r.x,0.,.16,w.x);glass=vec3(.13,.13,.13);on=.32;lit=vec3(.95,.98,.86);if(q.y>2.6)a=0.;}
float mean=k<1.5?.32:k<2.5?.5:k<3.5?.55:k<4.5?.5:k<5.5?.12:.7;a=mix(mean,a,far);lit*=on*a*mix(.5,1.,far)*uNight*(k<2.5&&k>1.5?.5:.85);diffuseColor.rgb=mix(wall,glass,a);}}`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit;')
      .replace(
        '#include <fog_fragment>',
        '#ifdef USE_FOG\nfloat ff=smoothstep(fogNear,fogFar,vFogDepth)*.86;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);\n#endif',
      );
  };
  m.customProgramCacheKey = () => 'cityfacade';
  return m;
}
const L = (hex) => {
  const v = parseInt(hex.slice(1), 16),
    f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return [f(v >> 16), f((v >> 8) & 255), f(v & 255)];
};
export function buildSkyline({ F, R, rnd, main, ave, sM, sA, pic, glow, V }) {
  const RED = L('#8f4a39'),
    RED2 = L('#9b5644'),
    CREAM = ['#e9e2d2', '#ece8de', '#e6d9c6', '#e4e5df', '#efe3cf'].map(L),
    GREY = L('#b9bdbc');
  let nn = 0;
  /** An HDB slab: pieces that step back and forth, lift towers between them, red roofs, a number on the gable. */
  function hdb(x, z, r, len, fl, red = true, num = false) {
    const n = Math.max(2, Math.round(len / 27)),
      l = len / n,
      c = Math.cos(r),
      s = Math.sin(r),
      h = 3 + fl * 2.8,
      col = CREAM[nn % 5],
      sd = nn * 0.31;
    nn++;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * l,
        b = i % 2 ? 1.6 : -1.6,
        X = x + c * a + s * b,
        Z = z - s * a + c * b;
      F.box(X, Z, l, 11.5, r, 0, h, col, [1, 0], sd + i, GREY, 2);
      if (red) F.hip(X, Z, l + 1.6, 13.4, r, h, 3.6, i % 2 ? RED2 : RED);
      else F.box(X, Z, l - 5, 5, r, h, 2.6, col, [0, 0], 0, GREY);
      if (i < n - 1) {
        const e = a + l / 2,
          q = -5.2,
          Xt = x + c * e + s * q,
          Zt = z - s * e + c * q;
        F.box(Xt, Zt, 6.4, 6.4, r, 0, h + 4.6, L(['#cf9a7e', '#93adb6', '#cfbb86', '#a3b496'][nn % 4]), [6, 0], 0, GREY);
        if (red) F.hip(Xt, Zt, 7.6, 7.6, r, h + 4.6, 2.6, RED);
      }
    }
    if (num)
      for (const k of [-1, 1]) {
        const b = k > 0 && (n - 1) % 2 ? 1.6 : -1.6,
          e = k * (len / 2 + 0.08);
        pic('no' + (nn % 8), x + c * e + s * b, h - 9.5, z - s * e + c * b, 7, 4.45, r + (k * Math.PI) / 2);
      }
  }
  const at = (sz, d) => {
      const p = main.at(sM(sz), -d);
      return [p.x, p.z];
    },
    par = main.at(sM(0)).h - Math.PI / 2,
    per = par + Math.PI / 2;
  // Simei, west of the main road
  for (const [z, d, t, len, fl, num] of [
    [-275, 58, 0, 92, 11, 1],
    [-150, 76, 1, 82, 12, 1],
    [-62, 56, 0, 84, 12, 1],
    [32, 78, 1, 84, 11, 1],
    [112, 58, 0, 84, 13, 1],
    [215, 60, 0, 100, 11, 1],
    [330, 62, 0, 100, 12, 0],
    [-330, 150, 1, 90, 12, 0],
    [-215, 150, 0, 110, 12, 0],
    [-95, 160, 0, 90, 13, 0],
    [20, 165, 0, 100, 12, 0],
    [140, 150, 1, 100, 12, 0],
    [255, 150, 0, 110, 13, 0],
  ])
    hdb(...at(z, d), t ? per : par, len, fl, true, num);
  for (let z = -330; z < 330; z += 100)
    hdb(...at(z + R(-10, 10), 250 + R(0, 40)), par + R(-0.2, 0.2), R(80, 110), Math.round(R(14, 18)), z % 200 > 0, false);
  // low flats with red roofs right behind Somapah Road, then more blocks to the north
  for (let i = 0; i < 6; i++) {
    const x = -128 + i * 31,
      z = -262 - (i % 2) * 20,
      r = 0.1 * (i % 3) - 0.1;
    F.box(x, z, 24, 13, r, 0, 13.4, CREAM[i % 5], [4, 0], i * 0.7, GREY);
    F.hip(x, z, 26.5, 15.4, r, 13.4, 4.2, i % 2 ? RED : RED2);
    F.box(x + 6, z + 5.4, 5, 5, r, 0, 15, CREAM[(i + 2) % 5], [0, 0], 0, GREY);
    F.hip(x + 6, z + 5.4, 6.4, 6.4, r, 15, 2.4, RED2);
  }
  for (const [x, z, r, l, f] of [
    [-70, -345, 0.1, 110, 12],
    [60, -360, -0.1, 90, 12],
    [-20, -430, 0.05, 130, 14],
    [130, -450, 0.2, 110, 13],
    [-160, -440, -0.2, 90, 15],
  ])
    hdb(x, z, r, l, f, true, false);
  // condominiums north and north-east
  for (const [x, z, f, r] of [
    [130, -335, 15, 0.3],
    [172, -352, 17, 0.3],
    [214, -340, 15, 0.3],
    [248, -372, 18, 0.5],
    [300, -330, 10, -0.3],
    [-110, -500, 20, 0],
  ]) {
    const h = f * 3.1 + 4,
      w = L('#e7e6e1');
    F.box(x, z, 24, 14, r, 0, h, w, [4, 0], x * 0.01, GREY);
    F.box(x, z, 7, 17, r, 0, h + 4, L('#8d7868'), [0, 4], x * 0.02, GREY);
    F.box(x, z, 27, 15.5, r, h, 0.7, w);
  }
  // business park to the south: glass bands, low and wide
  const biz = ['#d9dcda', '#aeb6b8', '#c9c4b8', '#8f9a9f', '#e2e3df'].map(L);
  let b = 0;
  for (const [x, z, w, d, f, r] of [
    [-165, 158, 62, 32, 6, 0.08],
    [-92, 176, 58, 34, 8, -0.05],
    [-22, 172, 54, 32, 6, 0.04],
    [44, 178, 48, 30, 7, 0],
    [-150, 238, 70, 36, 9, 0.05],
    [-62, 250, 64, 36, 7, -0.05],
    [18, 262, 56, 30, 10, 0.1],
    [-170, 330, 80, 40, 10, 0],
    [-70, 345, 70, 40, 12, 0.1],
    [-190, 430, 90, 40, 13, 0],
  ]) {
    const h = f * 4 + 1;
    F.box(x, z, w, d, r, 0, h, biz[b % 5], [3, 3], b * 1.3, GREY);
    F.box(x + 4, z, w * 0.5, d * 0.5, r, h, 4, L('#8b9294'));
    F.box(x - w * 0.36, z - d * 0.3, 9, d * 0.55, r, 0, h + 3, L(['#5c6b72', '#7d5b48', '#4d6a64'][b % 3]));
    if (b < 4)
      pic(
        'biz' + (b % 2),
        x + Math.sin(r + Math.PI) * (d / 2 + 0.2) + 10,
        h - 3.6,
        z + Math.cos(r + Math.PI) * (d / 2 + 0.2),
        14,
        2.9,
        r + Math.PI,
      );
    b++;
  }
  // sheds and factories beyond Changi South Avenue 1
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 2; k++) {
      const s = sA(410, -61) + i * 47 - 40,
        p = ave.at(s, 52 + k * 68),
        r = p.h - Math.PI / 2,
        h = [11, 14, 9, 21, 13, 16][(i * 2 + k) % 6],
        off = (i + k) % 3 === 0;
      F.box(
        p.x,
        p.z,
        40,
        42,
        r,
        0,
        off ? h + 6 : h,
        L(['#cfd3cf', '#b7c2c6', '#d8d0bd', '#9fb0a8'][(i + k * 2) % 4]),
        off ? [3, 3] : [5, 5],
        i + k * 0.4,
        L('#9ea5a5'),
      );
      if (!off)
        for (let q = -1; q < 2; q++)
          F.hip(p.x + Math.cos(r) * q * 13, p.z - Math.sin(r) * q * 13, 42, 13, r + Math.PI / 2, h, 2.6, L('#a9b3b5'));
      if (!k && i % 3 === 1) {
        const f = p.h + Math.PI / 2 + Math.PI;
        pic(
          'biz' + (2 + (i % 2)),
          p.x + Math.sin(f + Math.PI) * 0 + Math.cos(p.h) * -21.2,
          h - 3.4,
          p.z + Math.sin(p.h) * 21.2,
          13,
          2.7,
          p.h - Math.PI / 2,
        );
      }
    }
  for (let i = 0; i < 9; i++)
    F.box(440 + R(0, 90), -330 + i * 32, R(34, 60), R(28, 40), 0.4, 0, R(9, 20), biz[i % 5], [i % 2 ? 3 : 5, 5], i * 2.1, GREY);
  // the control tower, and the terminal roofs beside it
  {
    const x = 392,
      z = -400,
      w = L('#dcdfdd');
    F.round(x, z, 3, 2.2, 0, 44, w, 10);
    F.round(x, z, 2.4, 6.2, 44, 4, w, 14);
    F.round(x, z, 6.4, 6.4, 48, 1.6, L('#5a666b'), 14);
    F.round(x, z, 5, 5.7, 49.6, 4, L('#31444d'), 14);
    F.round(x, z, 6, 0.4, 53.6, 1.6, w, 14);
    F.round(x, z, 0.25, 0.1, 55, 9, w, 5);
    glow.box('#ff4a3a', x, 64, z, 0.9, 0.9, 0.9);
    for (let i = 0; i < 4; i++) F.box(330 + i * 46, -455 + i * 26, 46, 34, 0.5, 0, 13, L('#c8cecf'), [3, 3], i, L('#aeb7ba'));
  }
  // far trees: soft lumps that close the gaps
  for (let i = 0; i < 150; i++) {
    const a = rnd() * 6.2832,
      q = R(370, 520),
      x = 40 + Math.sin(a) * q * 1.12,
      z = -30 + Math.cos(a) * q;
    if (Math.abs(x - main.at(sM(clamp(z, -480, 480))).x) < 22) continue;
    const s = R(5, 11),
      g = L(['#5f7448', '#6b7f50', '#54693f'][i % 3]);
    const e = R(0.8, 1.1);
    F.round(
      x,
      z,
      s * 0.9,
      s * 1.15,
      0,
      s * 0.35 * e,
      g.map((v) => v * 0.6),
      8,
    );
    F.round(
      x,
      z,
      s * 1.15,
      s * 0.85,
      s * 0.35 * e,
      s * 0.4 * e,
      g.map((v) => v * 0.85),
      8,
    );
    F.round(
      x,
      z,
      s * 0.85,
      0.1,
      s * 0.75 * e,
      s * 0.2 * e,
      g.map((v) => v * 1.1),
      8,
    );
  }
  for (const [x, z] of [
    [-20, -462],
    [130, -482],
    [248, -400],
  ])
    glow.box('#ff4a3a', x, 62, z, 0.7, 0.7, 0.7);
  void V;
}
