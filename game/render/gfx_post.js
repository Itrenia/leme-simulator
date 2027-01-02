// The picture after the picture, desktop only: soft shade in corners and under things (ambient occlusion), a gentle glow at night, one tone curve. createPost(renderer) -> { render(scene, camera, { exposure, glow, shade }), size(w, h), lite }
import * as T from '../engine/three.module.min.js';
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LENS = `uniform highp sampler2D tDepth;uniform vec4 uLens;varying vec2 vUv;
float away(vec2 uv){float d=textureLod(tDepth,uv,0.).r;return uLens.z*uLens.w/(uLens.w-d*(uLens.w-uLens.z));}
vec3 spot(vec2 uv,float z){return vec3((uv*2.-1.)*uLens.xy,-1.)*z;}
float dots(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
// each sample asks: does something stand in front of this surface's open side, and how close is it?
const SHADE = `${LENS}
uniform vec2 uPx;
void main(){ vec2 at=(floor(vUv/uPx)+.5)*uPx; float z=away(at); if(z>110.){gl_FragColor=vec4(1.,z,0.,1.);return;} vec3 p=spot(at,z);
  vec2 ex=vec2(uPx.x,0.),ey=vec2(0.,uPx.y); float zl=away(at-ex),zr=away(at+ex),zd=away(at-ey),zu=away(at+ey);
  vec3 dx=abs(zl-z)<abs(zr-z)?p-spot(at-ex,zl):spot(at+ex,zr)-p,dy=abs(zd-z)<abs(zu-z)?p-spot(at-ey,zd):spot(at+ey,zu)-p,n=normalize(cross(dx,dy));
  float R=clamp(.42+.05*z,.45,3.),g4=mod(floor(gl_FragCoord.x),4.)+4.*mod(floor(gl_FragCoord.y),4.),turn=mod(g4*7.,16.)/16.*6.2832,j=(mod(g4*5.+3.,16.)+.5)/16.,s=0.,w=0.; vec2 k=.5/(uLens.xy*z);
  for(int i=0;i<TAPS;i++){ float f=(float(i)+j)/float(TAPS),r=R*(f*f*.94+.03),a=turn+float(i)*2.39996; vec2 q=(floor((at+vec2(cos(a),sin(a))*r*k)/uPx)+.5)*uPx; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) continue;
    vec3 v=spot(q,away(q))-p; float l=length(v),c=dot(v,n)/(l+.004)-.06-.0008*z; w+=1.; s+=max(c,0.)*smoothstep(1.5*R,.35*r,l); }
  float o=1.-clamp(1.75*s/max(w,1.),0.,1.); gl_FragColor=vec4(mix(o,1.,smoothstep(60.,110.,z)),z,0.,1.); }`;
const SOFT = `uniform highp sampler2D tIn;uniform vec2 uDir;varying vec2 vUv;
void main(){ vec2 c=textureLod(tIn,vUv,0.).rg; float a=textureLod(tIn,vUv-uDir,0.).g-c.g,b=textureLod(tIn,vUv+uDir,0.).g-c.g,tilt=abs(a)<abs(b)?-a:b; float s=c.r*.2,w=.2,tol=.02+.02*c.g+abs(tilt)*.8; for(int i=1;i<4;i++){ float g=.2-.02*float(i); for(int k=-1;k<2;k+=2){ vec2 t=textureLod(tIn,vUv+uDir*float(i*k),0.).rg; float q=g*max(0.,1.-abs(t.g-c.g-tilt*float(i*k))/tol); s+=t.r*q; w+=q; } } gl_FragColor=vec4(s/w,c.g,0.,1.); }`;
const SHRINK = `uniform sampler2D tIn;uniform vec2 uPx;uniform float uCut;varying vec2 vUv;
vec3 g(vec2 o){vec3 c=textureLod(tIn,vUv+o*uPx,0.).rgb;float l=max(c.r,max(c.g,c.b));if(!(l>=0.&&l<24.))return vec3(0.);return uCut>0.?c*smoothstep(uCut,uCut*2.4,l)/(1.+l*.12):c;}
void main(){ gl_FragColor=vec4((g(vec2(0.))*4.+g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))/8.,1.); }`;
const GROW = `uniform sampler2D tIn,tAdd;uniform vec2 uPx;varying vec2 vUv;
vec3 g(vec2 o){return textureLod(tIn,vUv+o*uPx,0.).rgb;}
void main(){ vec3 c=(g(vec2(1.,0.))+g(vec2(-1.,0.))+g(vec2(0.,1.))+g(vec2(0.,-1.)))/6.+(g(vec2(.5,.5))+g(vec2(-.5,.5))+g(vec2(.5,-.5))+g(vec2(-.5,-.5)))/12.; gl_FragColor=vec4(textureLod(tAdd,vUv,0.).rgb+c*.85,1.); }`;
const LAST = `${LENS}
uniform sampler2D tCol,tGlow;uniform highp sampler2D tAo;uniform vec2 uHalf;uniform float uGlow,uShade;
float shadeAt(){ float z=away(vUv); vec2 f=vUv/uHalf-.5,b=floor(f);f-=b; float s=0.,w=1e-4; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1),t=textureLod(tAo,(b+o+.5)*uHalf,0.).rg; vec2 m=mix(1.-f,f,o); float k=m.x*m.y*max(.002,1.-abs(t.g-z)/(.04+.05*z)); s+=t.r*k;w+=k; } return s/w; }
bool odd(vec3 c){float s=c.r+c.g+c.b;return !(s>=0.&&s<6e4);}
void main(){ vec3 c=textureLod(tCol,vUv,0.).rgb; if(odd(c)){ vec3 s=vec3(0.);float w=1e-3; for(int i=0;i<8;i++){ float a=float(i)*.7854; vec3 q=textureLod(tCol,vUv+vec2(cos(a),sin(a))*uHalf,0.).rgb; if(!odd(q)){s+=q;w+=1.;} } c=s/w; } // a broken pixel takes its neighbours' colour
  if(uShade>0.){ float a=shadeAt(),l=dot(c,vec3(.25,.6,.15)); a=mix(1.,a,uShade*(1.-.55*smoothstep(.35,1.3,l))); vec3 pale=clamp(c/(c+.35),0.,.8); c*=pow(vec3(a),1.25-.75*pale); } // pale corners light themselves a little
  if(uGlow>0.) c+=textureLod(tGlow,vUv,0.).rgb*uGlow;
  gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
  gl_FragColor.rgb+=(dots(gl_FragCoord.xy+7.)-.5)/255.; }`;
export function createPost(r) {
  const opt = { depthBuffer: false, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter },
    near = { ...opt, format: T.RGFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  const depth = new T.DepthTexture(4, 4, T.UnsignedIntType),
    main = new T.WebGLRenderTarget(4, 4, {
      type: T.UnsignedInt101111Type,
      format: T.RGBFormat,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      samples: 4,
      depthTexture: depth,
    }),
    a0 = new T.WebGLRenderTarget(2, 2, near),
    a1 = new T.WebGLRenderTarget(2, 2, near),
    dn = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(2, 2, opt)),
    up = Array.from({ length: 4 }, () => new T.WebGLRenderTarget(2, 2, opt));
  const lens = { value: new T.Vector4() },
    tDepth = { value: depth },
    half = { value: new T.Vector2() },
    px = { value: new T.Vector2() },
    mat = (f, u, defines = {}) =>
      new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, defines, depthTest: false, depthWrite: false });
  const shade = mat(SHADE, { tDepth, uLens: lens, uPx: px }, { TAPS: 14 }),
    soft = mat(SOFT, { tIn: { value: null }, uDir: { value: new T.Vector2() } }),
    shrink = mat(SHRINK, { tIn: { value: null }, uPx: { value: new T.Vector2() }, uCut: { value: 0 } }),
    grow = mat(GROW, { tIn: { value: null }, tAdd: { value: null }, uPx: { value: new T.Vector2() } }),
    last = mat(LAST, {
      tDepth,
      uLens: lens,
      tCol: { value: main.texture },
      tGlow: { value: up[0].texture },
      tAo: { value: a0.texture },
      uHalf: half,
      uGlow: { value: 0 },
      uShade: { value: 1 },
    });
  const sc = new T.Scene(),
    tri = new T.Mesh(new T.BufferGeometry(), last),
    eye = new T.Camera();
  tri.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  tri.frustumCulled = false;
  sc.add(tri);
  const pass = (m, to) => {
    tri.material = m;
    r.setRenderTarget(to);
    r.render(sc, eye);
  };
  let W = 0,
    H = 0;
  const me = {
    lite: 0,
    main,
    size(w, h) {
      w = Math.max(2, Math.floor(w));
      h = Math.max(2, Math.floor(h));
      if (w === W && h === H) return;
      W = w;
      H = h;
      main.setSize(w, h);
      const a = Math.ceil(w / 2),
        b = Math.ceil(h / 2);
      a0.setSize(a, b);
      a1.setSize(a, b);
      dn.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
      up.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
      half.value.set(1 / a, 1 / b);
      px.value.set(1 / w, 1 / h);
    },
    /** lite: 0 everything, 1 fewer samples, 2 no shade and no glow. first: a scene of depth only, drawn before the real one. */
    render(scene, camera, { glow = 0, shade: k = 1, first = null } = {}) {
      const auto = r.shadowMap.autoUpdate;
      r.setRenderTarget(main);
      if (first) {
        r.render(first, camera);
        r.autoClear = false;
      }
      try {
        r.render(scene, camera);
      } finally {
        r.autoClear = true;
      }
      r.shadowMap.autoUpdate = false;
      const t = Math.tan((camera.fov * Math.PI) / 360);
      lens.value.set(t * camera.aspect, t, camera.near, camera.far);
      if (me.lite > 1) k = glow = 0;
      if (k > 0) {
        const n = me.lite ? 8 : 14;
        if (shade.defines.TAPS !== n) {
          shade.defines.TAPS = n;
          shade.needsUpdate = true;
        }
        pass(shade, a0);
        soft.uniforms.tIn.value = a0.texture;
        soft.uniforms.uDir.value.set(half.value.x, 0);
        pass(soft, a1);
        soft.uniforms.tIn.value = a1.texture;
        soft.uniforms.uDir.value.set(0, half.value.y);
        pass(soft, a0);
      }
      if (glow > 0.01) {
        let src = main;
        dn.forEach((d, i) => {
          shrink.uniforms.tIn.value = src.texture;
          shrink.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
          shrink.uniforms.uCut.value = i ? 0 : 0.75;
          pass(shrink, d);
          src = d;
        });
        for (let i = 3; i >= 0; i--) {
          grow.uniforms.tIn.value = src.texture;
          grow.uniforms.tAdd.value = dn[i].texture;
          grow.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
          pass(grow, up[i]);
          src = up[i];
        }
      }
      last.uniforms.uGlow.value = glow > 0.01 ? glow : 0;
      last.uniforms.uShade.value = k;
      pass(last, null);
      r.shadowMap.autoUpdate = auto;
    },
  };
  return me;
}
