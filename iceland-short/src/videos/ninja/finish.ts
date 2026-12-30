// The finishing pass every ninja set shares (after the kit's rules): painted blotches of tone on every surface and dirt
// where things meet the floor (nothing flat or plastic), haze only by distance, dust floating in the light.
import * as THREE from "three";

const NOISE = /* glsl */ `
float njH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float njN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(njH(i), njH(i + vec3(1,0,0)), f.x), mix(njH(i + vec3(0,1,0)), njH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(njH(i + vec3(0,0,1)), njH(i + vec3(1,0,1)), f.x), mix(njH(i + vec3(0,1,1)), njH(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 njPaint(vec3 c, vec3 p){ float a = njN(p * 1.7), b = njN(p * 6.3 + 11.0), d = njN(p * 21.0 + 3.0);
  float t = 0.80 + 0.26 * a + 0.12 * b + 0.05 * d;                                   // 3-5 tones of the same paint
  c *= t; c = mix(c, c * vec3(1.06, 0.98, 0.90), smoothstep(0.55, 0.9, a));          // warmer where the paint is thin
  float dirt = (1.0 - smoothstep(0.03, 0.42 + 0.2 * b, p.y)) * step(0.03, p.y);      // grime creeping up from the floor
  return mix(c, c * vec3(0.52, 0.44, 0.50), dirt * 0.6); }`;

/** every MeshStandardMaterial under root gets the painted look (in world space, so tones run across joints) */
export function paintify(root: THREE.Object3D, amount = 1) {
  const seen = new Set<THREE.Material>();
  root.traverse((o) => { const mm = (o as THREE.Mesh).material; if (!mm) return;
    for (const m of Array.isArray(mm) ? mm : [mm]) { if (seen.has(m) || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial || m.transparent || o.userData.noPaint) continue; seen.add(m);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => { prev?.call(m, sh, r);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vNjP;\n").replace("#include <project_vertex>", "#include <project_vertex>\n  vNjP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vNjP;\n" + NOISE + "\n").replace("#include <map_fragment>", `#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, njPaint(diffuseColor.rgb, vNjP), ${amount.toFixed(2)});`); };
      m.customProgramCacheKey = () => "njpaint" + amount; m.needsUpdate = true; } });
}

/** dust motes drifting in a box (centre, half sizes); returns update(t) */
export function dust(scene: THREE.Object3D, c: [number, number, number], h: [number, number, number], n = 500, col = "#ffd8a0", size = 0.045) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 32; const g = cv.getContext("2d")!; const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
  const pos = new Float32Array(n * 3), hs = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const P = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: col, fog: false }));
  P.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3)); P.frustumCulled = false; scene.add(P);
  return (t: number) => { for (let i = 0; i < n; i++) { pos[i * 3] = c[0] + h[0] * (2 * hs(i) - 1) + 0.15 * Math.sin(t * 0.4 + i); pos[i * 3 + 1] = c[1] - h[1] + ((2 * h[1] * hs(i + 99) + t * 0.05 * (0.5 + hs(i + 7))) % (2 * h[1])); pos[i * 3 + 2] = c[2] + h[2] * (2 * hs(i + 33) - 1) + 0.15 * Math.cos(t * 0.3 + i); }
    P.geometry.attributes.position.needsUpdate = true; };
}
