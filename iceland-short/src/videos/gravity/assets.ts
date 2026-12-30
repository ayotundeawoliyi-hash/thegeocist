// Loaded image assets for the gravity short (Poly Haven CC0: PBR texture maps + photographed sky / HDRI light; see CREDITS.md).
import * as THREE from "three";
import { staticFile } from "remotion";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

const FILES: [string, string, boolean][] = [
  ["asphalt_nor", "tex/asphalt_02_nor.jpg", false], ["asphalt_rough", "tex/asphalt_02_rough.jpg", false],
  ["planks_diff", "tex/distressed_painted_planks_diff.jpg", true], ["planks_nor", "tex/distressed_painted_planks_nor.jpg", false], ["planks_rough", "tex/distressed_painted_planks_rough.jpg", false],
  ["iron_diff", "tex/corrugated_iron_02_diff.jpg", true], ["iron_nor", "tex/corrugated_iron_02_nor.jpg", false], ["iron_rough", "tex/corrugated_iron_02_rough.jpg", false],
  ["wood_diff", "tex/old_planks_02_diff.jpg", true],
  ["sky_day", "sky/day_top.jpg", true], ["sky_night", "sky/night_top.jpg", true],
];
const store = new Map<string, THREE.Texture>();
let p: Promise<void> | null = null;
export const loadAssets = () => (p ??= Promise.all([
  ...FILES.map(([k, f, srgb]) => new Promise<void>((res) => new THREE.TextureLoader().load(staticFile("gravity/" + f), (t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; store.set(k, t); res(); }, undefined, () => { console.warn("missing", f); res(); }))),
  ...[["env_day", "sky/day_2k.hdr"], ["env_night", "sky/night_2k.hdr"]].map(([k, f]) => new Promise<void>((res) => new RGBELoader().load(staticFile("gravity/" + f), (t) => { t.mapping = THREE.EquirectangularReflectionMapping; store.set(k, t); res(); }, undefined, () => { console.warn("missing", f); res(); }))),
]).then(() => undefined));
export const tx = (k: string) => store.get(k);
/** a repeated copy of a loaded map */
export const rp = (k: string, rx: number, ry: number, rot = 0) => { const s = tx(k); if (!s) return null; const t = s.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.rotation = rot; t.needsUpdate = true; return t; };
