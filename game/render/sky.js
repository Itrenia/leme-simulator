// The sky dome. createSky(scene) -> mesh. Reads U.sun, U.day, U.dusk, U.time, U.wet (grey when it rains) and the noise pictures in U.surf.
// Fair weather clouds of the tropics: heaps with flat undersides, drawn as a stack of slices, lit from the sun's side, with thin veils high above.
import * as T from '../engine/three.module.min.js';
import { U, LOW } from '../engine/kit.js';
export function createSky(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uSun: U.sun, uDay: U.day, uDusk: U.dusk, uTime: U.time, uWet: U.wet, tSurf: U.surf },
      defines: { SLICES: LOW ? 5 : 18 },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 uSun;uniform float uDay,uDusk,uTime,uWet;uniform highp sampler2DArray tSurf;
float h(vec2 p){return fract(sin(dot(p,vec2(12.7,78.2)))*43758.5);}
float big(vec2 p){vec4 a=textureLod(tSurf,vec3(p*.11,0.),0.);return a.a;}
float fine(vec2 p){return textureLod(tSurf,vec3(p*.31+.37,0.),0.).a*.62+textureLod(tSurf,vec3(p*.93+.11,0.),0.).b*.38;}
float heap(vec2 p,float y){float b=big(p),f=fine(p*1.35+y*.12);float body=b*.72+f*.38;return body-(.60-.12*uWet)-y*y*.17-.03*(1.-y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,uSun),0.);
vec3 c=mix(mix(vec3(.66,.79,.88),vec3(.11,.31,.66),pow(y,.5)),mix(vec3(1.,.50,.25),vec3(.17,.19,.42),pow(y,.42)),uDusk);
c=mix(c,vec3(.93,.95,.96),(1.-uDusk)*.55*pow(1.-y,9.)); c=mix(mix(vec3(.05,.065,.12),vec3(.008,.014,.04),pow(y,.5)),c,uDay);
c+=(vec3(1.,.86,.62)*(pow(s,9.)*.10+pow(s,60.)*.28)+vec3(1.,.95,.85)*smoothstep(.9994,.9998,s)*5.)*uDay*(1.-uWet*.9);
vec2 drift=vec2(uTime*.0035,uTime*.0012);
if(v.y>.004){ float ca=0.; vec2 q=v.xz/(v.y+.22); float veil=smoothstep(.42,.85,textureLod(tSurf,vec3(q*vec2(.05,.16)+drift*.2,0.),0.).a*.7+textureLod(tSurf,vec3(q*vec2(.21,.5)+.3,0.),0.).b*.3)*smoothstep(.05,.4,v.y); vec3 vc=mix(vec3(1.),vec3(1.2,.72,.5),uDusk)*mix(.05,1.,uDay); c=mix(c,vc,veil*.32);
 vec3 light=mix(vec3(1.10,1.08,1.04),vec3(1.25,.70,.42),uDusk),dark=mix(vec3(.56,.63,.72),vec3(.40,.27,.40),uDusk); dark=mix(dark,vec3(.40,.43,.47),uWet); light=mix(light,vec3(.66,.69,.72),uWet);
 float tr=1.; vec3 sum=vec3(0.); float jit=h(gl_FragCoord.xy)*.22; vec2 toS=uSun.xz/max(uSun.y+.35,.35)*.16;
 for(int i=0;i<SLICES;i++){ float t=(float(i)+jit)/float(SLICES); float hgt=1.+.34*t; vec2 p=v.xz/(v.y+.055)*hgt*.82+drift*8.; float dn=heap(p,t); if(dn>0.){ float a=1.-exp(-dn*(LOW_K)); float up=heap(p+toS,min(1.,t+.22)); float lit=clamp(.50+.55*t-up*2.6,0.,1.); vec3 k=mix(dark,light,lit); k+=vec3(1.,.9,.7)*pow(s,14.)*.5*(1.-a)*uDay; sum+=tr*a*k; tr*=1.-a; if(tr<.02) break; } }
 float fade=smoothstep(.012,.17,v.y); float al=(1.-tr)*fade; vec3 cc=sum/max(1.-tr,1e-3); cc=mix(c*1.02,cc,.55+.45*smoothstep(.03,.35,v.y)); c=mix(c,cc*mix(.055,1.,uDay),al*.96); ca=al;
 { vec2 sp=v.xz/(v.y+.3)*170.; c+=step(.9975,h(floor(sp)))*smoothstep(.42,.12,length(fract(sp)-.5))*smoothstep(.78,1.,1.-uDay)*(1.-ca)*.9*smoothstep(.05,.3,y); } } // stars: round, and only once the sky is really dark
c=mix(c,mix(vec3(.055,.065,.085),vec3(.60,.65,.68),uDay),uWet*.45*(1.-.5*y)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace('LOW_K', LOW ? '9.' : '5.5'),
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);
  return sky;
}
