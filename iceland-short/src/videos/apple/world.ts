// One three.js world holding every set; each shot shows one set, poses its characters and places the camera.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildTown, buildMap, Town, MapSet } from "./sets";
import { buildStage, buildEU, buildPaper, buildCourt, Stage, EU, Paper, Court } from "./sets2";
import { Toy } from "./toy";
import { CAST } from "./cast";
import { SHOTS, CAMS, POSES, FPS, TOTAL, Shot } from "./story";
import { waveFlag, inkAll } from "./lib";

export type SetKey = "town" | "map" | "stage" | "eu" | "paper" | "court";
export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff6e6", 2.4);
  hemi = new THREE.HemisphereLight("#cfe6ff", "#6f9a55", 1.1);
  sets: Record<SetKey, THREE.Group>;
  town: Town; map: MapSet; stage: Stage; eu: EU; paper: Paper; court: Court;
  toys: Record<string, Toy> = {};
  private env?: THREE.Texture;
  constructor() {
    this.town = buildTown(this.root); this.map = buildMap(this.root); this.stage = buildStage(this.root); this.eu = buildEU(this.root); this.paper = buildPaper(this.root); this.court = buildCourt(this.root);
    this.sets = { town: this.town.g, map: this.map.g, stage: this.stage.g, eu: this.eu.g, paper: this.paper.g, court: this.court.g };
    for (const k in this.sets) inkAll(this.sets[k as SetKey], k === "map" ? 0.0022 : 0.0034);
    this.root.add(this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 4;
    for (const [k, L] of Object.entries(CAST)) { const t = new Toy(this.root, L.look, L.seed); t.g.visible = false; this.toys[k] = t; }
  }
  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    if (!this.env) { const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
    scene.environment = this.env; (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.55;
    const S: Shot = SHOTS[id - 1], t = f / FPS;
    for (const k in this.sets) this.sets[k as SetKey].visible = k === S.set;
    // camera
    const c = CAMS[id](f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = c.near ?? 0.1; cam.far = 3000; cam.updateProjectionMatrix();
    // light: sun from the shot's direction, shadow box around the look point
    const L = V3(c.look), az = (S.sunAz ?? 35) * Math.PI / 180, el = (S.sunEl ?? 50) * Math.PI / 180, R = S.shadowR ?? 30;
    this.sun.position.set(L.x + Math.sin(az) * Math.cos(el) * 80, L.y + Math.sin(el) * 80, L.z + Math.cos(az) * Math.cos(el) * 80); this.sun.target.position.copy(L);
    const sc = this.sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
    this.sun.intensity = S.sun ?? 2.4; this.hemi.intensity = S.hemi ?? 1.1;
    scene.background = null; scene.fog = null;
    // characters
    for (const k in this.toys) this.toys[k].g.visible = false;
    const P = POSES[id]?.(t, f) ?? [];
    for (const p of P) { const toy = this.toys[p.who]; toy.g.visible = true; toy.g.position.set(...p.at); toy.g.rotation.set(0, p.ry ?? 0, 0); toy.g.scale.setScalar(p.s ?? 1); toy.pose(p.pose, p.t ?? t); }
    // set animation
    for (const fl of this.town.flags) waveFlag(fl, t);
    for (const b of this.town.blades) b.rotation.z = t * 1.4;
    this.anim(id, t, f);
    return L;
  }
  private anim(id: number, t: number, f: number) {
    void f;
    const T = this.town;
    T.money.visible = [1, 19, 20].includes(id); T.sack13.visible = id === 12 || id === 13; T.truck.visible = id === 19;
    { const u = t - 40.4, fall = id === 12 ? Math.max(0, 16 - Math.max(0, u) * Math.max(0, u) * 60) : 0; T.sack13.position.y = fall; const sq = id === 12 && u > 0.5 && u < 0.9 ? 1 - 0.25 * Math.sin((u - 0.5) / 0.4 * Math.PI) : 1; T.sack13.scale.set(2.6 * (2 - sq), 2.6 * sq, 2.6 * (2 - sq)); }
    for (const c of T.crowd) c.g.visible = false;
    if ([1, 3, 12, 13, 19, 20].includes(id)) { const tl = id === 20 ? t - TOTAL / FPS : t; T.crowd.slice(0, 7).forEach((c, i) => { const dir = i % 2 ? 1 : -1, x = ((((tl * 1.1 + i * 6.3) % 44) + 44) % 44 - 22) * dir; c.g.visible = true; c.g.position.set(x, 0.12, -4.2 - (i % 3) * 1.8); c.g.rotation.y = dir * Math.PI / 2; c.pose({ walk: 1, expr: i % 3 ? "smile" : "neutral" }, tl + i); }); }
    if (id === 15) T.crowd.forEach((c, i) => { c.g.visible = true; c.pose({ arms: "up", k: 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i)), expr: i % 3 ? "laugh" : "grin", bounce: 0.06 }, t); });
    const g0 = id === 20 ? Math.min(1, Math.max(0, (t - SHOTS[19].a) / 2.6)) : 0;
    for (const G of T.grow) { const k = id === 20 ? smooth(Math.min(1, Math.max(0, (g0 - G.k * 0.5) / 0.5))) : 0; G.o.visible = k > 0.001; G.o.scale.setScalar(Math.max(0.001, k)); }
    if (id === 19) { const u = Math.min(1, (t - SHOTS[18].a) / 1.6); T.truck.position.set(-14 + 10 * smooth(u), 0, 7); T.truck.rotation.y = Math.PI / 2; }
    const M = this.map; M.pin.position.y = 1.6 + Math.abs(Math.sin(t * 3)) * 0.6; M.pin.rotation.y = t * 0.8;
    this.stage.update(id, t); this.eu.update(id, t); this.paper.update(id, t); this.court.update(id, t);
  }
}
const V3 = (a: [number, number, number]) => new THREE.Vector3(...a);
export const smooth = (x: number) => x * x * (3 - 2 * x);
