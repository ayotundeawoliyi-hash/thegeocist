// Soft, painterly shadows for the Rick's Clips look (research P071/P074: soft edges "tens of pixels wide", 1-2 stops
// between lit and shadowed set surfaces, bluish shade, never black).
//
// installSoftShadows() swaps three's PCF filter (renderer.shadowMap.type = THREE.PCFShadowMap) for a 24-tap Vogel-disk
// filter, rotated per pixel by interleaved gradient noise, with an optional PCSS blocker search so a shadow is crisp
// where it touches its caster (feet, table legs, a trunk) and softens with distance (a tree's dapples on the road, the
// far end of a long pole shadow). Call it once, before any material compiles.
//
// light.shadow.radius means:
//   r >= 0  a fixed penumbra of r shadow-map texels;
//   r <  0  PCSS: penumbra = clamp((receiver - blocker) depth * |r|, 1.2, 28) texels. sunShadow() works |r| out
//           from the sun's apparent size, so the same setting reads the same at any shadow frustum size.
import * as THREE from "three";

let done = false;
const FN = /* glsl */ `
#define SK_N 24
float skIGN( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
vec2 skDisk( int i, float phi ) { float r = sqrt( ( float( i ) + 0.5 ) / float( SK_N ) ); float t = float( i ) * 2.39996323 + phi; return vec2( cos( t ), sin( t ) ) * r; }
float skSoft( sampler2D map, vec2 size, float radius, vec4 sc ) {
  vec2 texel = 1.0 / size; float phi = skIGN( gl_FragCoord.xy ) * 6.2831853;
  float pen = radius;
  if ( radius < 0.0 ) {
    // blocker search over the widest penumbra
    float sum = 0.0, n = 0.0;
    for ( int i = 0; i < 16; i ++ ) {
      vec2 o = skDisk( i * 3 / 2, phi ) * 28.0 * texel; float d = unpackRGBAToDepth( texture2D( map, sc.xy + o ) );
      if ( d < sc.z ) { sum += d; n += 1.0; }
    }
    if ( n < 0.5 ) return 1.0;
    pen = clamp( ( sc.z - sum / n ) * -radius, 1.2, 20.0 );
  }
  float lit = 0.0;
  for ( int i = 0; i < SK_N; i ++ ) lit += texture2DCompare( map, sc.xy + skDisk( i, phi ) * pen * texel, sc.z );
  return lit / float( SK_N );
}
`;

export function installSoftShadows() {
  if (done) return; done = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  let s = C.shadowmap_pars_fragment;
  s = s.replace("float getShadow( sampler2D shadowMap,", `${FN}\n\tfloat getShadow( sampler2D shadowMap,`);
  // the stock 17-tap PCF branch becomes dead code behind SK_NEVER
  s = s.replace("#if defined( SHADOWMAP_TYPE_PCF )", "#if defined( SHADOWMAP_TYPE_PCF )\n\t\t\tshadow = skSoft( shadowMap, shadowMapSize, shadowRadius, shadowCoord );\n\t\t#elif defined( SK_NEVER )");
  if (!s.includes("skSoft( shadowMap")) throw new Error("softshadow: shadow chunk changed, patch did not apply");
  C.shadowmap_pars_fragment = s;
}

export type SunShadow = {
  /** half-size of the square shadow frustum around the target, metres (smaller = sharper, keep it tight on the shot) */
  R: number;
  /** sun's apparent radius in degrees for PCSS (real sun 0.27; the Ricks look reads like 0.8-1.5) */
  size?: number;
  /** fixed penumbra in texels instead of PCSS */
  fixed?: number;
  map?: number; near?: number; far?: number; bias?: number; normalBias?: number;
};
/** frame a directional light's shadow on a target and set its softness */
export function sunShadow(sun: THREE.DirectionalLight, o: SunShadow) {
  const map = o.map ?? 2048, near = o.near ?? 1, far = o.far ?? 200;
  sun.castShadow = true; sun.shadow.mapSize.set(map, map);
  if (sun.shadow.map && sun.shadow.map.width !== map) { sun.shadow.map.dispose(); sun.shadow.map = null as unknown as THREE.WebGLRenderTarget; }
  Object.assign(sun.shadow.camera, { left: -o.R, right: o.R, top: o.R, bottom: -o.R, near, far }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = o.bias ?? -0.0004; sun.shadow.normalBias = o.normalBias ?? 0.02;
  if (o.fixed !== undefined) sun.shadow.radius = o.fixed;
  else {
    // texels of penumbra per unit of normalised depth: depth range (m) * tan(sun size) * 2 * texels per metre
    const k = (far - near) * Math.tan(((o.size ?? 1.0) * Math.PI) / 180) * 2 * (map / (2 * o.R));
    sun.shadow.radius = -k;
  }
}
/** same for a spot light (interior keys): fixed penumbra in texels */
export function spotShadow(l: THREE.SpotLight, texels = 6, map = 2048, near = 0.3, far = 40) {
  l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.radius = texels; l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02;
  Object.assign(l.shadow.camera, { near, far }); l.shadow.camera.updateProjectionMatrix();
}
