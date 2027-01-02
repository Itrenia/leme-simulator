// Draws the little surface pictures (concrete, wood, cloth ...) that painted() looks things up in: sixteen of them, once, on the graphics card.
import * as T from '../engine/three.module.min.js';
import { U, LOW } from '../engine/kit.js';
const FRAG = /* glsl */ `precision highp float; uniform float uR; varying vec2 vUv;
float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 u,vec2 f){ f=min(f,vec2(floor(uR/3.))); vec2 p=u*f,i=floor(p),t=p-i; t=t*t*(3.-2.*t); vec2 a=mod(i,f),b=mod(i+1.,f); float s=f.x*1.7+f.y*3.1; return mix(mix(hs(a+s),hs(vec2(b.x,a.y)+s),t.x),mix(hs(vec2(a.x,b.y)+s),hs(b+s),t.x),t.y); }
float vn(vec2 u,float f){ return vn(u,vec2(f)); }
float fb(vec2 u,float f){ return vn(u,f)*.5+vn(u,f*2.)*.25+vn(u,f*4.)*.14+vn(u,f*8.)*.11; }
/** nearest stone: distance, its own number */
vec2 vo(vec2 u,float f){ f=min(f,floor(uR/4.)); vec2 p=u*f,i=floor(p),t=p-i; vec2 r=vec2(9.,0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=mod(i+g,f); vec2 o=g+vec2(hs(c+7.),hs(c+31.))*.8+.1-t; float d=dot(o,o); if(d<r.x) r=vec2(d,hs(c+91.)); } return vec2(sqrt(r.x),r.y); }
/** height, light, rough */
vec3 S(int k,vec2 u){ u=fract(u);
  if(k==0){ return vec3(0.,vn(u,8.)*.6+vn(u,32.)*.4,vn(u,4.)*.5+vn(u,9.)*.3+vn(u,24.)*.2); }
  if(k==1){ float h=vn(u,60.)*.6+vn(u,128.)*.4; return vec3(h,.5+.5*(vn(u,5.)-.5)+.2*(h-.5),.5+.4*(vn(u,9.)-.5)); }
  if(k==2){ float f=fb(u,4.); vec2 p=vo(u,34.); float hole=(1.-smoothstep(.06,.17,p.x))*step(.72,p.y); vec2 q=vo(u+.37,90.); hole=max(hole,(1.-smoothstep(.1,.3,q.x))*step(.8,q.y)*.6); float g=vn(u,150.); return vec3(.25*g+.3*f-hole,.5+1.1*(f-.5)+.25*(g-.5)-hole*.5,.5+.6*(f-.5)+hole*.4); }
  if(k==3){ vec2 a=vo(u,26.),b=vo(u+.21,58.); float ca=1.-smoothstep(.30,.36,a.x+.12*a.y),cb=(1.-smoothstep(.30,.38,b.x))*step(.35,b.y); float g=vn(u,170.); float l=.46+.16*(g-.5); l=mix(l,mix(.15,.95,fract(b.y*7.3)),cb*.8); l=mix(l,mix(.1,1.,fract(a.y*5.7)),ca); return vec3(0.,l,.5+.35*(vn(u,7.)-.5)); }
  if(k==4||k==5){ float w=vn(u,vec2(3.,7.)),w2=vn(u,vec2(6.,20.)); float rings=.5+.5*sin(6.28318*(u.y*(k==4?5.:9.)+w*(k==4?2.2:1.6)+w2*.35)); float fine=vn(u,vec2(7.,150.))*.6+vn(u,vec2(14.,90.))*.4; float pore=k==5?smoothstep(.70,.86,vn(u,vec2(22.,170.))):smoothstep(.80,.92,vn(u,vec2(18.,170.)))*.6; float h=.5*fine+.2*rings-.7*pore; return vec3(h,.5+.5*(rings-.5)*(k==4?.7:.9)+.5*(fine-.5)-.42*pore,.5+.4*(fine-.5)+.4*pore); }
  if(k==6){ float h=vn(u,vec2(5.,170.))*.6+vn(u,vec2(11.,120.))*.4; return vec3(h,.5+.8*(h-.5),.5+.7*(h-.5)); }
  if(k==7){ float h=vn(u,90.)*.7+vn(u,40.)*.3; return vec3(h,.5+.3*(vn(u,6.)-.5),.5+.5*(vn(u,8.)-.5)); }
  if(k==8){ vec2 p=u*96.,i=floor(p),t=fract(p)-.5; bool up=mod(i.x+i.y,2.)<.5; vec2 q=up?t:t.yx; float h=(1.-3.2*q.x*q.x)*(1.-1.3*q.y*q.y); float th=up?hs(vec2(i.x,3.)):hs(vec2(i.y,9.)); return vec3(h,.22+.5*h+.22*(th-.5)+.3*(vn(u,6.)-.5),.5); }
  if(k==9){ float h=vn(u,130.); return vec3(h,.5+.3*(vn(u,5.)-.5),.5+.6*(vn(u,7.)-.5)); }
  if(k==10) return vec3(0.,.5,.5);
  if(k==11){ vec2 p=u*4.,i=floor(p),t=fract(p); vec2 e=min(t,1.-t); float d=min(e.x,e.y),g=smoothstep(.008,.028,d); return vec3(g*1.3+.04*vn(u,24.),mix(.12,.5+.34*(hs(i+3.)-.5)+.2*(vn(u,20.)-.5),g),mix(1.,.38+.2*vn(u,10.),g)); }
  if(k==12){ float h=vn(u,160.)*.5+vn(u,vec2(36.,110.))*.5; return vec3(h,.5+.8*(h-.5),.5); }
  if(k==13){ vec2 a=vo(u,64.),b=vo(u+.4,120.); float h=max(1.-a.x*1.5,.8-b.x*1.2); return vec3(h,.30+.45*h+.55*(a.y-.5)*step(a.x,.4)+.25*(vn(u,7.)-.5),.5+.3*(a.y-.5)); }
  if(k==14){ float a=vn(u,vec2(34.,150.)),b=vn(u,vec2(150.,34.)),c=vn(u,90.); float h=max(a*.95,b)*.75+c*.25; return vec3(h,.5+1.1*(h-.58)+.5*(vn(u,6.)-.5),.5); }
  vec2 a=vo(u,100.); float h=1.-a.x*1.3; return vec3(h,.32+.4*h+.35*(a.y-.5)+.2*(vn(u,8.)-.5),.5); }
void main(){ vec2 px=vUv*4.*uR; ivec2 c=ivec2(floor(px/uR)); int k=c.x+c.y*4; vec2 u=(floor(mod(px,uR))+.5)/uR; float e=1./uR; vec3 a=S(k,u); float x=S(k,u+vec2(e,0.)).x-S(k,u-vec2(e,0.)).x,y=S(k,u+vec2(0.,e)).x-S(k,u-vec2(0.,e)).x; gl_FragColor=vec4(clamp(-vec2(x,y)*uR/512.*.9,-1.,1.)*.5+.5,clamp(a.yz,0.,1.)); }`;
/** Fills U.surf. Safe to call once, before or after the modules. */
export function drawSurfaces(renderer) {
  const R = LOW ? 256 : 512,
    W = R * 4,
    rt = new T.WebGLRenderTarget(W, W, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
    sc = new T.Scene(),
    m = new T.ShaderMaterial({
      uniforms: { uR: { value: R } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
    }),
    q = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  q.frustumCulled = false;
  sc.add(q);
  const was = renderer.getRenderTarget(),
    buf = new Uint8Array(W * W * 4),
    out = new Uint8Array(buf.length);
  renderer.setRenderTarget(rt);
  renderer.render(sc, new T.Camera());
  renderer.readRenderTargetPixels(rt, 0, 0, W, W, buf);
  renderer.setRenderTarget(was);
  for (let k = 0; k < 16; k++)
    for (let y = 0; y < R; y++) {
      const s = (((k >> 2) * R + y) * W + (k & 3) * R) * 4;
      out.set(buf.subarray(s, s + R * 4), (k * R + y) * R * 4);
    }
  const t = new T.DataArrayTexture(out, R, R, 16);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = LOW ? 2 : 8;
  t.unpackAlignment = 4;
  t.needsUpdate = true;
  t.onUpdate = () => {
    t.image.data = LOW ? null : t.image.data;
    t.onUpdate = null;
  };
  U.surf.value = t;
  rt.dispose();
  m.dispose();
  q.geometry.dispose();
  return t;
}
