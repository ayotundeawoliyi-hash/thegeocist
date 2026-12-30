// A real-looking fire: tongues of flame rise out of the logs, tear off and thin out (moving noise, not a drawn shape), with sparks and a flickering glow.
import * as THREE from "three";
import { rnd } from "./vkit";
const FS = `varying vec2 vUv; uniform float t, seed, soft; 
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a = 0., w = .5; for(int i=0;i<4;i++){ a += w*n(p); p = p*2.03 + 7.1; w *= .5; } return a; }
void main(){ vec2 u = vUv; float y = u.y; vec2 q = vec2((u.x-.5)*2.2, y);
  float sway = (fbm(vec2(seed + y*1.6, t*.9)) - .5) * .55 * y; q.x += sway;
  float tongues = .5 + .5*sin(q.x*7.5 + seed*3. + sin(t*2.1+seed)*.7) * cos(q.x*3.1 - t*.8);
  float top = .46 + .36*tongues*(1.-abs(q.x)*.55) + .12*sin(t*3.3+seed*5.);
  float lick = fbm(vec2(q.x*3.4 + seed, y*2.6 - t*2.6)) ; float fine = fbm(vec2(q.x*8. - seed, y*5. - t*4.4));
  float body = 1. - smoothstep(.0, 1., abs(q.x) / (1.02 - .55*y));
  float f = body*1.25 + (lick-.5)*1.15 + (fine-.5)*.45 - y/top*.78 - .02; f *= smoothstep(0., .05, y+.03);
  float a = smoothstep(.10, .16+soft, f); if (a < .01) discard;
  vec3 c = mix(vec3(.90,.13,.02), vec3(1.,.36,.03), smoothstep(.14,.26,f)); c = mix(c, vec3(1.,.62,.09), smoothstep(.27,.36,f)); c = mix(c, vec3(1.,.86,.34), smoothstep(.42,.52,f)); c = mix(c, vec3(1.,.97,.76), smoothstep(.64,.78,f));
  gl_FragColor = vec4(c, a * (.96 - .25*y));
#include <colorspace_fragment>
}`;
export function fire(R: THREE.Object3D, x: number, y: number, z: number, w = 0.98, h = 0.86) {
  const L: THREE.ShaderMaterial[] = []; const live = (o: THREE.Object3D) => { o.userData.noInk = o.userData.live = true; o.castShadow = false; return o; };
  ([[0, 0, 1.12, 1.0, 2.3], [-0.12, 0.07, 0.62, 0.72, 7.9], [0.16, 0.1, 0.66, 0.62, 4.4]] as const).forEach(([dx, dz, sw, sh, seed]) => { const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, seed: { value: seed }, soft: { value: 0.03 } }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }", fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.userData.noInk = true; const o = new THREE.Mesh(new THREE.PlaneGeometry(w * sw, h * sh).translate(0, (h * sh) / 2, 0), m); o.position.set(x + dx, y, z + dz); o.renderOrder = 6; live(o); R.add(o); L.push(m); });
  const q = rnd(91), N = 16, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: "#ffb84a", fog: false }), N), D = Array.from({ length: N }, () => [q(), q(), q(), q()]), o = new THREE.Object3D(); sp.frustumCulled = false; sp.material.userData.noInk = true; live(sp); R.add(sp);
  return (t: number) => { for (const m of L) m.uniforms.t.value = t; D.forEach(([a, b, c, d], i) => { const u = (t * (0.45 + b * 0.4) + a) % 1; o.position.set(x + (c - 0.5) * w * 0.6 + 0.05 * Math.sin(t * 5 + a * 9), y + 0.12 + u * h * 1.05, z + 0.14 + 0.05 * d); o.scale.setScalar(0.0075 * (0.5 + d) * (1 - u)); o.updateMatrix(); sp.setMatrixAt(i, o.matrix); }); sp.instanceMatrix.needsUpdate = true; };
}
