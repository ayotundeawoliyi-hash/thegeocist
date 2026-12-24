// THE LIGHT RIG: how sun, sky, bounce, air and materials work together in a set. Opt-in (RUN.rig): films that do not set it look exactly as before.
//   sun      one direction for the whole place, a warm key, shadows over the whole street that touch what casts them and get softer with distance
//   sky      a weak cool fill and reflections of a real surrounding (sky, sunlit ground, a row of houses, a ship's side)
//   air      haze that grows with distance and glows toward the sun
//   gloss    every material answers light in its own way: worn stone and paint shine a little, plaster and brick do not; gaps and joints stay dark
import * as THREE from "three";
export type Rig = { sun?: [number, number, number]; sunI?: number; /** keep the set's own lights and only scale them: sun, sky fill, reflections */ keyK?: number; hemiK?: number; envK?: number; sunC?: string; hemi?: number; sky?: string; ground?: string; env?: number; around?: "quay" | "sea" | "room" | "dusk"; shR?: number; /** size of the sun disc: how fast shadow edges soften */ pen?: number; ao?: number; aoR?: number; aoC?: string; fog?: { c: string; near: number; len: number }; gloss?: number; tone?: "neutral" | "agx" | "aces"; expo?: number; dof?: number };
/** shared by every material made with geokit's surface() */
export const RIGU = { gloss: { value: 0 } };
let patched = false;
/** must run before the first material is compiled */
export function patchShaders() {
  if (patched) return; patched = true; const C = THREE.ShaderChunk as unknown as Record<string, string>;
  // shadows with a contact-hard edge: look how far the caster is, then blur by that much (shadowRadius > 99 switches it on)
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			if ( shadowRadius > 99.0 ) {
				vec3 dxS = dFdx( shadowCoord.xyz ), dyS = dFdy( shadowCoord.xyz );
				float pk = shadowRadius - 100.0, tx = 1.0 / shadowMapSize.x, ro = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.28318, bs = 0.0, bn = 0.0, sr = pk * 0.05;
				/* the surface's own slope in the shadow map: every sample is compared with the surface at that spot, so a wide blur never shades a slanting wall with itself */
				float dt = dxS.x * dyS.y - dxS.y * dyS.x; vec2 gz = abs( dt ) > 1e-14 ? vec2( dyS.y * dxS.z - dxS.y * dyS.z, dxS.x * dyS.z - dyS.x * dxS.z ) / dt : vec2( 0.0 ); gz *= min( 1.0, 1.2 / max( length( gz ), 1e-6 ) ); /* a texel is flat: on a slope it may be off by this much */ float sb = 0.8 * tx * ( abs( gz.x ) + abs( gz.y ) );
				for ( int i = 0; i < 10; i ++ ) { float a = float( i ) * 2.39996 + ro, r = sqrt( ( float( i ) + 0.5 ) / 10.0 ) * sr; float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r ) ); if ( d < shadowCoord.z + dot( gz, vec2( cos( a ), sin( a ) ) * r ) - 0.00004 - sb ) { bs += d; bn += 1.0; } }
				if ( bn < 0.5 ) return 1.0;
				float pw = clamp( pk * ( shadowCoord.z - bs / bn ), 1.3 * tx, pk * 0.06 ), s = 0.0;
				for ( int i = 0; i < 20; i ++ ) { float a = float( i ) * 2.39996 + ro, r = sqrt( ( float( i ) + 0.5 ) / 20.0 ) * pw; s += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r, shadowCoord.z + dot( gz, vec2( cos( a ), sin( a ) ) * r ) - 0.00003 - sb ); }
				return mix( 1.0, s / 20.0, shadowIntensity );
			}`);
  // walls and sheets seen from both sides: the small push off the surface goes toward the eye, not into the thing
  C.shadowmap_vertex = C.shadowmap_vertex.replace("vec4 shadowWorldPosition;", `vec4 shadowWorldPosition;
	#ifdef DOUBLE_SIDED
		shadowWorldNormal *= dot( shadowWorldNormal, cameraPosition - worldPosition.xyz ) < 0.0 ? - 1.0 : 1.0;
	#endif`);
  // air: fogNear < 0 means "exponential haze that starts at -fogNear and has the length fogFar"
  C.fog_fragment = C.fog_fragment.replace("float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );", `float fogFactor; vec3 airC = fogColor;
		if ( fogNear < 0.0 ) { fogFactor = 1.0 - exp( - max( 0.0, vFogDepth + fogNear ) / fogFar );
			#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
				float sg = pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), 3.0 ); airC = mix( airC, directionalLights[ 0 ].color.b > directionalLights[ 0 ].color.r ? vec3( 0.42, 0.48, 0.80 ) : vec3( 1.0, 0.74, 0.46 ), 0.6 * sg );
			#endif
		} else fogFactor = smoothstep( fogNear, fogFar, vFogDepth );`).replace("mix( gl_FragColor.rgb, fogColor, fogFactor )", "mix( gl_FragColor.rgb, airC, fogFactor )");
}
const ENV = new Map<string, THREE.Texture>();
/** what shiny things mirror and where the soft light comes from */
function around(r: THREE.WebGLRenderer, kind: string, sun: THREE.Vector3) {
  if (kind === "dusk") { /* blue evening: a last pale band low down, the moon, a row of lit windows on one side, a lit ship on the other */ const key = kind + sun.toArray().map((x) => x.toFixed(2)); let e = ENV.get(key); if (e) return e; const S = new THREE.Scene(); S.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { s: { value: sun } }, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec3 p; uniform vec3 s; void main(){ vec3 d = normalize(p); float e = max(d.y, 0.0), c = max(dot(d, s), 0.0); vec3 a = mix(vec3(0.42,0.34,0.44), vec3(0.06,0.11,0.30), pow(e, 0.45)); a += vec3(0.5,0.6,0.95) * (0.35 * pow(c, 8.0) + 1.6 * pow(c, 90.0)) + vec3(16.0,18.0,24.0) * smoothstep(0.992, 0.997, c); gl_FragColor = vec4(a, 1.0); }" })));
    const B = (w: number, h: number, d: number, c: string, k: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); S.add(o); }; { const g = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#2c2c48").multiplyScalar(0.6) })); g.rotation.x = -Math.PI / 2; g.position.y = -1.6; S.add(g); }
    for (let i = 0; i < 9; i++) { B(6, 7, 5.6, "#3a3450", 0.4, -11, 1.9, 14 - i * 6); for (let j = 0; j < 4; j++) B(0.1, 1.2, 0.8, "#ffb052", 5, -7.9, 0.6 + (j % 2) * 2.6, 13 - i * 6 + j * 1.2); B(0.3, 0.4, 0.3, "#ffb860", 26, 0.2, 2.4, 8 - i * 9); } B(4, 8, 70, "#6a6680", 0.35, 6.4, 2.4, -14); for (let i = 0; i < 16; i++) B(0.1, 0.5, 0.5, "#ffb052", 7, 4.3, 2.2 + (i % 2), 12 - i * 3.4);
    const pm = new THREE.PMREMGenerator(r); e = pm.fromScene(S, 0.012).texture; pm.dispose(); ENV.set(key, e); return e; }
  const key = kind + sun.toArray().map((x) => x.toFixed(2)); let e = ENV.get(key); if (e) return e; const S = new THREE.Scene(), room = kind === "room";
  S.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { s: { value: sun }, k: { value: room ? 0.25 : 1 } }, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 p; uniform vec3 s; uniform float k; void main(){ vec3 d = normalize(p); float e = max(d.y, 0.0), c = max(dot(d, s), 0.0); vec3 a = mix(vec3(0.80,0.84,0.90), vec3(0.22,0.34,0.60), pow(e, 0.6)); a += vec3(1.0,0.66,0.34) * (0.5 * pow(c, 6.0) + 1.4 * pow(c, 48.0)) + vec3(26.0,19.0,11.0) * smoothstep(0.990, 0.996, c); gl_FragColor = vec4(a * k, 1.0); }" })));
  const M = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }), B = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); S.add(o); };
  const g = new THREE.Mesh(new THREE.CircleGeometry(95, 32), M(kind === "sea" ? "#6a7f92" : "#9a9088", kind === "sea" ? 0.5 : 0.5)); g.rotation.x = -Math.PI / 2; g.position.y = -1.6; S.add(g);
  if (kind === "quay") { for (let i = 0; i < 9; i++) { const h = 6 + (i % 3) * 1.6; B(6, h, 5.6, M(["#7a3f30", "#b09c80", "#8a4a38"][i % 3], 0.42), -11, h / 2 - 1.6, 14 - i * 6); for (let j = 0; j < 3; j++) B(0.1, 1.3, 0.9, M("#ffcf80", 1.6), -7.9, 1.2 + (j % 2) * 2.6, 13 - i * 6 + j * 1.3); } B(4, 8, 70, M("#8d9298", 0.6), 6.4, 2.4, -14); }
  const pm = new THREE.PMREMGenerator(r); e = pm.fromScene(S, 0.012).texture; pm.dispose(); ENV.set(key, e); return e;
}
/** after a set has put its own mood on the lights: the rig has the last word */
export function applyRig(g: Rig, r: THREE.WebGLRenderer | null, scene: THREE.Scene, key: THREE.DirectionalLight, hemi: THREE.HemisphereLight, sun: THREE.Vector3, R: number) {
  const env = scene as unknown as { environmentIntensity: number };
  if (g.sunI != null) key.intensity = g.sunI; if (g.sunC) key.color.set(g.sunC); if (g.hemi != null) hemi.intensity = g.hemi; if (g.sky) hemi.color.set(g.sky); if (g.ground) hemi.groundColor.set(g.ground);
  key.intensity *= g.keyK ?? 1; hemi.intensity *= g.hemiK ?? 1; env.environmentIntensity *= g.envK ?? 1;
  if (g.env != null) env.environmentIntensity = g.env; if (g.around && r) scene.environment = around(r, g.around, sun.clone().normalize()); if (g.fog) scene.fog = new THREE.Fog(g.fog.c, -g.fog.near, g.fog.len);
  const big = g.pen != null, n = big ? 4096 : 2048, s = key.shadow; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
  if (big) { const c = s.camera; c.near = 70; c.far = 230; c.updateProjectionMatrix(); s.bias = -0.00013; s.normalBias = 0.022; s.radius = 100 + (160 * g.pen!) / (2 * R); } else s.normalBias = 0.03;
  RIGU.gloss.value = g.gloss ?? 0;
}

/** the Christmas ship film */
const AIR = { c: "#ccd5e0", near: 16, len: 210 }, TOUCH = { pen: 0.022, ao: 1.8, aoR: 0.8, aoC: "#241f30", gloss: 1 } satisfies Rig;
export const DAY: Rig = { ...TOUCH, sun: [0.55, 0.5, 0.67], shR: 16, sunI: 6.0, sunC: "#ffd29c", hemi: 0.5, sky: "#c6cede", ground: "#94846f", around: "quay", env: 0.72, fog: AIR };
export const FILM_RIG: Record<string, Rig> = {
  harbor: DAY, "harbor:ship": { ...DAY, sun: [-0.42, 0.52, 0.74] },
  street: { ...TOUCH, hemiK: 0.55, keyK: 0.92, envK: 0.9 }, sea: { ...DAY, pen: undefined, sun: undefined, shR: undefined, sunI: 1.9, sunC: "#c4d0ff", hemi: 0.62, sky: "#7f90d2", ground: "#3a4070", env: 0.26, around: "sea", fog: { c: "#8f8cb8", near: 60, len: 700 } }, deck: { ...TOUCH, hemiK: 0.5, keyK: 1.2, around: "sea", env: 0.7 },
  hold: { ...TOUCH, hemiK: 0.8, pen: 0.03 }, cabin: { ...TOUCH, hemiK: 0.62, keyK: 1.15, pen: 0.03 }, girl: { ...TOUCH, hemiK: 0.8, pen: 0.03 }, boy: { ...TOUCH, hemiK: 0.85, pen: 0.03 },
};
export const filmRig = (_t: number, set: string, shot: string) => FILM_RIG[set + ":" + shot] ?? FILM_RIG[set] ?? null;
