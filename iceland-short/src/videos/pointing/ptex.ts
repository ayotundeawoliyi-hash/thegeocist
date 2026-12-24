// Photo textures for the Japan short (Poly Haven, CC0; see public/pointing/tex/CREDITS.md) and the painted afternoon
// sky. Rick's sets mix real surfaces (stones, concrete, metal) with cartoon colour, so each material is a real map
// pushed toward a saturated tint. Textures load asynchronously: await texReady() before the first render.
import * as THREE from "three";

let BASE = "tex/", SKY = "sky/";
/** where public/pointing/tex/ and public/pointing/sky/ are served from (Remotion: staticFile("pointing/tex/")) */
export const setTexBase = (tex: string, sky: string) => { BASE = tex; SKY = sky; };
const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();
const pending: Promise<void>[] = [];
const load = (url: string, srgb: boolean) => {
  let t = cache.get(url);
  if (!t) {
    let done!: () => void; pending.push(new Promise<void>((r) => (done = r)));
    t = loader.load(url, () => done(), undefined, () => { console.warn("missing texture", url); done(); });
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    cache.set(url, t);
  }
  return t;
};
export const texReady = async () => { let n = -1; while (n !== pending.length) { n = pending.length; await Promise.all(pending); } };

export type PhotoMat = { name: string; tint?: string; tile: number; rough?: number; nScale?: number; metal?: number; env?: number };
/** a textured material from Poly Haven maps (name_diff / _nor / _rough), tile = metres per repeat; w, h = the
 *  surface size in metres so the repeat comes out right */
export function photo(o: PhotoMat, w: number, h: number) {
  const rep = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(w / o.tile, h / o.tile); c.needsUpdate = true; return c; };
  const has = (k: string) => !["corrugated_iron", "rectangular_facade_tiles", "painted_metal_shutter"].includes(o.name) || k !== "rough";
  return new THREE.MeshStandardMaterial({
    color: o.tint ?? "#ffffff", map: rep(load(`${BASE}${o.name}_diff.jpg`, true)), normalMap: rep(load(`${BASE}${o.name}_nor.jpg`, false)),
    normalScale: new THREE.Vector2(o.nScale ?? 1, o.nScale ?? 1),
    roughnessMap: has("rough") ? rep(load(`${BASE}${o.name}_rough.jpg`, false)) : null, roughness: o.rough ?? 1, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 1,
  });
}
/** the painted afternoon sky (upper 56 % of an equirect panorama), on a big sphere that follows the camera; yaw turns
 *  it (radians) so the sun in the picture can sit where the scene's sun is */
export function skySphere(yaw = 0) {
  const t = load(`${SKY}afternoon.jpg`, true); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4;
  const keep = 0.56; // the image is rows 0..0.56 of the full panorama (zenith down to ~10 deg below the horizon)
  const g = new THREE.SphereGeometry(1200, 96, 48, 0, Math.PI * 2, 0, Math.PI * keep);
  const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: true });
  // three's partial sphere spreads v 1 (zenith) -> 0 (bottom of the band) over the band: the image rows exactly.
  // The image's sun sits at u 0.6, ~55 deg up: world direction (0.81, 0.82, -0.59) rotated by yaw
  const s = new THREE.Mesh(g, m); s.rotation.y = yaw; s.renderOrder = -10; s.frustumCulled = false; s.userData.noqa = true;
  // below the band: a haze-coloured floor cap so nothing shows black under the horizon
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1190, 48, 12, 0, Math.PI * 2, Math.PI * (keep - 0.01), Math.PI * (1 - keep + 0.01)), new THREE.MeshBasicMaterial({ color: "#c7dcee", side: THREE.BackSide, fog: false, depthWrite: false }));
  cap.renderOrder = -10; cap.frustumCulled = false; cap.userData.noqa = true; s.add(cap);
  return s;
}
