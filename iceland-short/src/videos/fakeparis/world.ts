// The world: every set module built once at the origin (only the current shot's set is visible), a painted Ricks-Clips
// sky (an equirect panorama per time of day: deep blue day, pastel golden hour, dusk, moonlit navy night), a moon disc +
// glow at night, the sun (shadowed directional light placed relative to the camera view), hemisphere fill, a PMREM
// environment made from the same sky (smooth gradient shading + glossy puddles), horizon-coloured fog, and the cast.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Cast, Act } from "./cast";
import { inkAll } from "../drive/kit";
import { FPS, END, Shot, SetModule, SetInstance, Tod, V3, cl } from "./core";

type Pal = { key: string; keyI: number; el: number; hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogN: number; fogF: number; tint: [number, number, number] };
export const PAL: Record<Tod, Pal> = {
  day: { key: "#fff1dc", keyI: 2.7, el: 40, hemiS: "#cfe0ff", hemiG: "#8a6a4a", hemiI: 0.85, env: 0.6, fog: "#bcd6f2", fogN: 80, fogF: 700, tint: [1, 1, 1] },
  golden: { key: "#ffc489", keyI: 2.9, el: 14, hemiS: "#cdc6f2", hemiG: "#a07858", hemiI: 0.85, env: 0.55, fog: "#f0cdb8", fogN: 70, fogF: 650, tint: [1, 0.97, 0.93] },
  dusk: { key: "#ffb48c", keyI: 2.2, el: 9, hemiS: "#9c94dc", hemiG: "#6a5068", hemiI: 0.9, env: 0.55, fog: "#c49aae", fogN: 60, fogF: 560, tint: [0.96, 0.9, 0.92] },
  night: { key: "#c6cfe2", keyI: 1.8, el: 34, hemiS: "#8a95ad", hemiG: "#2f3340", hemiI: 1.2, env: 0.8, fog: "#4a5670", fogN: 60, fogF: 520, tint: [0.9, 0.92, 0.97] },
};
const V = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const SKY: Record<Tod, string> = { day: "sky_day", golden: "sky_golden", dusk: "sky_dusk", night: "sky_night" };
const skyTex = new Map<Tod, THREE.Texture>();
export const loadSkies = () => Promise.all((Object.keys(SKY) as Tod[]).map((k) => new Promise<void>((res) => {
  new THREE.TextureLoader().load(staticFile(`fakeparis/sky/${SKY[k]}.jpg`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; skyTex.set(k, t); res(); }, undefined, () => res());
}))).then(() => undefined);

const glowTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.1, "rgba(235,242,255,0.95)"); gr.addColorStop(0.13, "rgba(190,210,255,0.55)");
  gr.addColorStop(0.35, "rgba(150,175,240,0.22)"); gr.addColorStop(1, "rgba(120,150,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();

export class World {
  scene = new THREE.Group();
  key = new THREE.DirectionalLight("#ffffff", 2);
  hemi = new THREE.HemisphereLight("#ffffff", "#888888", 1);
  focus = new THREE.Vector3(); dofScale = 0; exposure = 1; sat = 0.14;
  shots: Shot[] = []; inst = new Map<string, SetInstance>(); sets: SetModule[];
  cast: Cast; castRoot = new THREE.Group();
  sky: THREE.Mesh; skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false });
  moon: THREE.Sprite;
  envs = new Map<Tod, THREE.Texture>();
  constructor(sets: SetModule[]) {
    this.sets = sets;
    for (const S of sets) {
      const g = new THREE.Group(); g.name = "set:" + S.name; this.scene.add(g);
      const inst = S.build(g); inkAll(inst.root, S.ink ?? 0.0032); inst.root.visible = false; this.inst.set(S.name, inst);
      for (const sp of S.shots) this.shots.push({ ...sp, b: 0, set: S.name });
    }
    this.shots.sort((a, b) => a.a - b.a); this.shots.forEach((s, i) => (s.b = this.shots[i + 1]?.a ?? END));
    this.cast = new Cast(this.castRoot); this.scene.add(this.castRoot);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), this.skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.sky.userData.noInk = true; this.scene.add(this.sky);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    this.moon.scale.set(900, 900, 1); this.moon.renderOrder = -9; this.scene.add(this.moon);
    this.scene.add(this.key, this.key.target, this.hemi);
    this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03; this.key.shadow.radius = 3;
  }
  /** every sprite key any shot shows (sampled every frame) */
  usedSprites() {
    const s = new Set<string>();
    for (const sh of this.shots) if (sh.cast) for (let t = sh.a; t < sh.b; t += 1 / FPS) for (const a of sh.cast(t)) s.add(a.k);
    return [...s];
  }
  shotAt(t: number) { let s = this.shots[0]; for (const x of this.shots) if (t >= x.a) s = x; return s; }
  private env(renderer: THREE.WebGLRenderer | null, tod: Tod) {
    let e = this.envs.get(tod); const st = skyTex.get(tod); if (e || !renderer || !st) return e ?? null;
    const pm = new THREE.PMREMGenerator(renderer); e = pm.fromEquirectangular(st).texture; pm.dispose(); this.envs.set(tod, e); return e;
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer | null) {
    if (!this.shots.length) return null;
    const t = Math.min(f / FPS, END - 1e-3), S = this.shotAt(t), u = cl((t - S.a) / Math.max(1e-3, S.b - S.a)), P = PAL[S.tod];
    for (const [n, inst] of this.inst) inst.root.visible = n === S.set;
    const inst = this.inst.get(S.set)!;
    const c = S.cam(u, t), pos = V(c.pos), look = V(c.look); const sh = S.shake ? S.shake(t) : 0;
    if (sh) { const sg = Math.floor(t * FPS) % 2 ? 1 : -1; pos.x += sh * sg; pos.y += sh * 0.6 * -sg; look.x += sh * 0.4 * sg; }
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = S.near ?? 0.08; cam.far = 6000; cam.updateProjectionMatrix();
    this.focus.copy(S.focus ? (typeof S.focus === "function" ? V(S.focus(t)) : V(S.focus)) : look); this.dofScale = S.dof ?? 0; this.exposure = S.exposure ?? 1; this.sat = S.tod === "night" ? -0.06 : 0.12;
    scene.background = null; scene.fog = new THREE.Fog(P.fog, S.fog?.[0] ?? P.fogN, S.fog?.[1] ?? P.fogF);
    (renderer as THREE.WebGLRenderer).localClippingEnabled = true;
    const e = this.env(renderer, S.tod); scene.environment = e; (scene as unknown as { environmentIntensity: number }).environmentIntensity = P.env;
    const st = skyTex.get(S.tod) ?? null; if (this.skyMat.map !== st) { this.skyMat.map = st; this.skyMat.needsUpdate = true; }
    this.sky.position.copy(cam.position); this.sky.rotation.y = S.skyRot ?? 0;
    const fwd = look.clone().sub(pos), cy = Math.atan2(fwd.x, fwd.z), az = cy + (S.sunAz ?? 2.6), el = ((S.sunEl ?? P.el) * Math.PI) / 180;
    const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    // the moon: low in front of the camera, a little to the right (the reference's backlit night look)
    const showMoon = S.tod === "night" && S.moon !== false;
    this.moon.visible = showMoon;
    if (showMoon) { const md = new THREE.Vector3(Math.sin(cy + 0.32), 0.34, Math.cos(cy + 0.32)).normalize(); this.moon.position.copy(cam.position).addScaledVector(md, 2500); }
    this.key.position.copy(look).addScaledVector(sunDir, 150); this.key.target.position.copy(look);
    const R = S.shadowR ?? 18, sc = this.key.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 500; sc.updateProjectionMatrix();
    this.key.color.set(P.key); this.key.intensity = P.keyI; this.hemi.color.set(P.hemiS); this.hemi.groundColor.set(P.hemiG); this.hemi.intensity = P.hemiI;
    inst.root.updateMatrixWorld(true);
    inst.update?.({ t, u, shot: S, cam });
    this.scene.updateMatrixWorld(true);
    const list: Act[] = S.cast?.(t) ?? [];
    this.cast.place(list, cam, inst.root, new THREE.Color(...P.tint));
    return S;
  }
}
