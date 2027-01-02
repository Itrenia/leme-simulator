// Light inside rooms, shared by the indoor modules. The few real lamps hang just under the ceiling and would burn round spots into it,
// and what they do not reach would be black at night.
/** Evens out lamp light on surfaces that face down (k = how hard), and lets every surface glow a little in its own colour (fill = { value }). */
export function indoor(m, { k = 5, fill = null } = {}) {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r);
    if (fill) s.uniforms.uBounce = fill;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${fill ? 'uniform float uBounce;' : ''}`).replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
{ float dn=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)), cq=1.-smoothstep(-.95,-.6,dn), e=dot(reflectedLight.directDiffuse,vec3(.333))/max(.004,dot(diffuseColor.rgb,vec3(.333)));
 reflectedLight.directDiffuse*=mix(1.,1./(1.+e*${k.toFixed(1)}),cq); reflectedLight.directSpecular*=1.-cq; ${fill ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.87)*uBounce*(.75+.25*dn);' : ''} }`,
    );
  };
  m.customProgramCacheKey = () => key + 'indoor' + k + !!fill;
  return m;
}
/** Soft bedding: a cloth of nx by nz squares. h(u, v) -> height, x(u, v) and z(u, v) -> place, u and v from 0 to 1. colour(u, v) optional. */
export function cloth(T, b, nx, nz, at, colour) {
  const c = new T.Color(),
    P = [],
    N = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) P.push(new T.Vector3(...at(i / nx, j / nz)));
  const p = (i, j) => P[Math.min(nx, Math.max(0, i)) * (nz + 1) + Math.min(nz, Math.max(0, j))];
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++)
      N.push(
        p(i, j + 1)
          .clone()
          .sub(p(i, j - 1))
          .cross(
            p(i + 1, j)
              .clone()
              .sub(p(i - 1, j)),
          )
          .normalize(),
      );
  const flip = N[Math.floor(N.length / 2)].y < 0 ? -1 : 1;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const q = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i, j],
        [i + 1, j + 1],
        [i + 1, j],
      ];
      if (flip < 0) q.reverse();
      c.set(typeof colour === 'function' ? colour(i / nx, j / nz) : colour);
      for (const [a, d] of q) {
        const k = a * (nz + 1) + d;
        b.p.push(P[k].x, P[k].y, P[k].z);
        b.n.push(N[k].x * flip, N[k].y * flip, N[k].z * flip);
        b.c.push(c.r, c.g, c.b);
      }
    }
}
