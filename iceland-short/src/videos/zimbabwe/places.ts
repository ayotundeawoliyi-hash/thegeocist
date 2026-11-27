// The five places of the film, each one static batch per material plus a few dynamic parts:
//   stadium  - striped pitch, NOINK line markings, goals with alpha-tested nets (back net bulges on goals), ad boards,
//              four sloped stands with painted crowds (map swapped per shot: mixed / Iceland / England, arms up or down),
//              roofs, floodlights, the scoreboard (canvas redrawn when the score changes), dugout, commentary booth,
//              the keeper's director's chair;
//   village  - Icelandic houses round a square, white church with a red roof, fjord water, boats, snow-capped mountains,
//              the big outdoor screen, flag poles, and a city of towers that rises behind the church in shot 3;
//   clinic   - tiled room, dental chair and lamp, tray, cabinets, window onto the mountains, posters, a football;
//   stage    - violet backdrop, bulb arch, trusses, light cones, the keeper's film camera on its tripod;
//   press    - backdrop, table with cloth and microphones, the newspaper card (shot 21).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, quad, addVeg, setSight, Ray, STYLES } from "./build";
import { grassHD, cobbleHD, stoneHD, ctex } from "./paint";
import {
  pitchHD, crowdHD, CrowdKind, adHD, netTex, ballTex, flagTex, FlagCode, drawBoard, tileHD, floorHD, boardsHD, backdropHD, clothHD,
  stageFloorHD, officeHD, panoramaHD, tvMatch, savannaHD, savannaPano, bankBackdrop, marbleFloorHD, govWallHD, fxEmblem, fxPainting, fxClock, govFacadeHD, newspaperTex, toothPoster, teamPhoto, stageBackHD, dirtHD,
} from "./art";
import { twoTone } from "./shade";
import { Pen } from "./toon";
import { NOINK } from "./ink";
import { ORIGIN, PITCH, GOAL, STAND, SCOREBOARD, BOOTH, PlaceName, V3, smooth, clamp01 } from "./story";

const col = (c: string) => lam("c" + c, () => ({ color: c }));
const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: V3 = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(...s));
const cyl = (r0: number, r1: number, h: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0);
/** horizontal quad facing up at y over x0..x1, z0..z1 with uv repeats */
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number, u0 = 0, v0 = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u0 + u, v0 + v, u0, v0);
const unlit = (map: THREE.Texture, k = 1, opts: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), ...opts });
const noink = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

/** wavy cloth flag on a pole; the cloth is re-posed every frame */
export class Flag {
  mesh: THREE.Mesh;
  constructor(parent: THREE.Object3D, b: Batch, code: FlagCode, x: number, z: number, h: number, w = 1.8, yaw = 0) {
    b.add(cyl(0.05, 0.05, h, 8), col("#e8e8ea"), M4(x, 0, z));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.66, 14, 1), lam("flagM" + code, () => ({ map: flagTex(code), side: THREE.DoubleSide })));
    this.mesh.position.set(x, h - w * 0.36, z); this.mesh.rotation.y = yaw; this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.w = w; parent.add(this.mesh);
  }
  private w: number;
  pose(t: number) {
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute, w = this.w;
    for (let i = 0; i < p.count; i++) {
      const u = (i % 15) / 14, y = i < 15 ? w * 0.33 : -w * 0.33;
      p.setXYZ(i, u * w, y + 0.04 * u * Math.sin(t * 4 - u * 3), 0.18 * w * u * Math.sin(t * 5.2 - u * 5 + this.mesh.position.x));
    }
    p.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}

export class Places {
  groups: Record<PlaceName, THREE.Group>;
  ball: THREE.Mesh;
  nets: { s: number; geo: THREE.BufferGeometry; base: Float32Array }[] = [];
  standMats: Record<"e" | "w" | "n" | "s", THREE.MeshLambertMaterial> = {} as never;
  private boardCv: HTMLCanvasElement; private boardTex: THREE.CanvasTexture; private boardKey = "";
  city: THREE.Group; flags: Flag[] = [];
  paper: THREE.Mesh; screen: THREE.Mesh; lampGlow: THREE.MeshBasicMaterial; flood: THREE.MeshBasicMaterial[] = [];
  bulbs: THREE.InstancedMesh; cones: THREE.Mesh[] = [];
  rollers: THREE.Mesh[] = []; backdrop!: THREE.MeshLambertMaterial;

  constructor(root: THREE.Object3D, rays: Ray[]) {
    const mk = (n: PlaceName) => { const g = new THREE.Group(); g.position.set(...ORIGIN[n]); g.visible = false; root.add(g); return g; };
    this.groups = { stadium: mk("stadium"), village: mk("village"), clinic: mk("clinic"), stage: mk("stage"), press: mk("press") };
    // sight lines are given in world space: shift them into each place's local frame when that place is built
    const local = (n: PlaceName) => rays.map((r) => ({ ...r, o: r.o.clone().sub(V(...ORIGIN[n])) }));
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), lam("ballM", () => ({ map: ballTex() })));
    this.ball.castShadow = true; this.ball.visible = false;
    this.groups.stadium.add(this.ball);
    this.boardCv = document.createElement("canvas"); this.boardCv.width = 1024; this.boardCv.height = 512;
    this.boardTex = new THREE.CanvasTexture(this.boardCv); this.boardTex.colorSpace = THREE.SRGBColorSpace; this.boardTex.anisotropy = 8;
    this.city = new THREE.Group();
    this.lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.9, 2.3) });
    this.buildStadium(this.groups.stadium);
    setSight(local("village")); this.buildVillage(this.groups.village);
    setSight([]);
    this.buildClinic(this.groups.clinic);
    this.bulbs = this.buildStage(this.groups.stage);
    this.paper = this.buildPress(this.groups.press);
    this.screen = this.groups.village.getObjectByName("screen") as THREE.Mesh;
  }

  // ---------------------------------------------------------------- stadium
  private buildStadium(G: THREE.Group) {
    const b = new Batch(), { hw, hl } = PITCH;
    const turf = lam("pitchHD", () => ({ map: pitchHD() }));
    if (turf.map) { turf.map.anisotropy = 16; turf.map.needsUpdate = true; }
    const ext = 140;
    b.add(flat(-ext, ext, -ext, ext, 0, (2 * ext) / 10.5, (2 * ext) / 10.5, 0.5, 0.5 + hl / 10.5), turf);
    // line markings: flat white strips on the NOINK layer (no outline round every line)
    const lines = new Batch(), lw = 0.12, lm = twoTone(new THREE.MeshLambertMaterial({ color: "#f2f2ea", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const strip = (x0: number, x1: number, z0: number, z1: number) => lines.add(flat(x0, x1, z0, z1, 0.012, 1, 1), lm);
    strip(-hw - lw / 2, -hw + lw / 2, -hl, hl); strip(hw - lw / 2, hw + lw / 2, -hl, hl);
    strip(-hw, hw, -hl - lw / 2, -hl + lw / 2); strip(-hw, hw, hl - lw / 2, hl + lw / 2); strip(-hw, hw, -lw / 2, lw / 2);
    for (const s of [-1, 1]) {
      const z0 = s * hl, zP = s * (hl - 16.5), zG = s * (hl - 5.5);
      strip(-20.16 - lw / 2, -20.16 + lw / 2, Math.min(z0, zP), Math.max(z0, zP)); strip(20.16 - lw / 2, 20.16 + lw / 2, Math.min(z0, zP), Math.max(z0, zP));
      strip(-20.16, 20.16, zP - lw / 2, zP + lw / 2);
      strip(-9.16 - lw / 2, -9.16 + lw / 2, Math.min(z0, zG), Math.max(z0, zG)); strip(9.16 - lw / 2, 9.16 + lw / 2, Math.min(z0, zG), Math.max(z0, zG));
      strip(-9.16, 9.16, zG - lw / 2, zG + lw / 2);
      const spot = new THREE.CircleGeometry(0.16, 16).rotateX(-Math.PI / 2); lines.add(spot, lm, M4(0, 0.012, s * (hl - 11)));
      const arc = new THREE.RingGeometry(9.15 - lw / 2, 9.15 + lw / 2, 48, 1, s > 0 ? Math.PI + 0.927 : 0.927, Math.PI - 2 * 0.927).rotateX(-Math.PI / 2);
      lines.add(arc, lm, M4(0, 0.012, s * (hl - 11)));
    }
    lines.add(new THREE.RingGeometry(9.15 - lw / 2, 9.15 + lw / 2, 96).rotateX(-Math.PI / 2), lm, M4(0, 0.012, 0));
    lines.add(new THREE.CircleGeometry(0.16, 16).rotateX(-Math.PI / 2), lm, M4(0, 0.012, 0));
    const lg = new THREE.Group(); lines.build(lg, false); noink(lg); lg.traverse((o) => { (o as THREE.Mesh).castShadow = false; }); G.add(lg);
    // goals
    const white = col("#f4f4f0"), net = new THREE.MeshLambertMaterial({ map: netTex(), alphaTest: 0.45, side: THREE.DoubleSide, color: "#ffffff" });
    twoTone(net, 0.4);
    for (const s of [-1, 1]) {
      const z = s * hl, zb = s * (hl + GOAL.d);
      for (const x of [-GOAL.hw, GOAL.hw]) b.add(cyl(0.07, 0.07, GOAL.h), white, M4(x, 0, z));
      b.add(new THREE.CylinderGeometry(0.07, 0.07, 2 * GOAL.hw + 0.14, 12).rotateZ(Math.PI / 2), white, M4(0, GOAL.h, z));
      for (const x of [-GOAL.hw, GOAL.hw]) { // stanchions
        b.add(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(GOAL.d, 1.0), 6).rotateX(Math.atan2(GOAL.d, 1.0) * s), col("#d8d8dc"), M4(x, GOAL.h - 0.5, s * (hl + GOAL.d / 2)));
      }
      // back net: segmented so it can bulge; sides and roof static
      const back = new THREE.PlaneGeometry(2 * GOAL.hw, GOAL.h, 16, 8);
      back.translate(0, GOAL.h / 2, 0);
      const bm = new THREE.Mesh(back, net); bm.position.set(0, 0, zb); bm.frustumCulled = false;
      const uv = back.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2);
      this.nets.push({ s, geo: back, base: (back.attributes.position.array as Float32Array).slice() });
      const roof = quad(V(-GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h - 1.0, zb), V(-GOAL.hw, GOAL.h - 1.0, zb), 6, 2);
      const sides = [quad(V(-GOAL.hw, 0, z), V(-GOAL.hw, 0, zb), V(-GOAL.hw, GOAL.h - 1.0, zb), V(-GOAL.hw, GOAL.h, z), 2, 2),
        quad(V(GOAL.hw, 0, zb), V(GOAL.hw, 0, z), V(GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h - 1.0, zb), 2, 2)];
      const ng = new THREE.Group();
      for (const g of [roof, ...sides]) { const m = new THREE.Mesh(g, net); m.frustumCulled = false; ng.add(m); }
      // back net hangs from the lowered roof edge: squash it to GOAL.h - 1 at the top
      const pa = back.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) * ((GOAL.h - 1.0) / GOAL.h));
      this.nets[this.nets.length - 1].base = (pa.array as Float32Array).slice();
      ng.add(bm); noink(ng); G.add(ng);
    }
    // ad boards (skip the technical area on the west side)
    const ad = lam("adHD", () => ({ map: adHD() })), dark = col("#1f2333");
    const boardRun = (ax: "x" | "z", c: number, a0: number, a1: number, face: number) => {
      const len = a1 - a0, h = 0.95;
      if (ax === "z") {
        b.add(boxGeo(V(c - 0.08, 0, a0), V(c + 0.08, h, a1)), dark);
        const x = c - face * 0.085;
        b.add(face > 0 ? quad(V(x, 0.05, a0), V(x, 0.05, a1), V(x, h - 0.05, a1), V(x, h - 0.05, a0), len / 12, 1) : quad(V(x, 0.05, a1), V(x, 0.05, a0), V(x, h - 0.05, a0), V(x, h - 0.05, a1), len / 12, 1), ad);
      } else {
        b.add(boxGeo(V(a0, 0, c - 0.08), V(a1, h, c + 0.08)), dark);
        const z = c - face * 0.085;
        b.add(face > 0 ? quad(V(a1, 0.05, z), V(a0, 0.05, z), V(a0, h - 0.05, z), V(a1, h - 0.05, z), len / 12, 1) : quad(V(a0, 0.05, z), V(a1, 0.05, z), V(a1, h - 0.05, z), V(a0, h - 0.05, z), len / 12, 1), ad);
      }
    };
    boardRun("z", 38.2, -57, 57, 1); boardRun("z", -38.2, -57, -9, -1); boardRun("z", -38.2, 5, 57, -1);
    boardRun("x", 57.2, -38.2, -6, 1); boardRun("x", 57.2, 6, 38.2, 1); boardRun("x", -57.2, -38.2, -6, -1); boardRun("x", -57.2, 6, 38.2, -1);
    const nb = new Batch(); // big structures: they receive shadows but cast none (a low sun would darken the whole pitch)
    // stands: sloped painted crowd, front wall, back wall, roof; one material per side (map swapped per shot)
    const L = Math.hypot(STAND.run, STAND.rise), wallM = col("#2a3a72"), roofM = col("#d9dde6"), steel = col("#5d6476");
    const side = (key: "e" | "w" | "n" | "s", len: number, m: THREE.Matrix4, booth = false) => {
      const sm = lam("stand_" + key, () => ({ map: crowdHD("mix", false) })) as THREE.MeshLambertMaterial;
      sm.map = crowdHD("mix", false).clone(); sm.map.needsUpdate = true;
      this.standMats[key] = sm;
      const r = STAND, y1 = r.y0 + r.rise, z1 = r.run;
      // local frame: front edge along x at z = 0 (y = y0), the stand climbs toward +z
      nb.add(quad(V(len / 2, r.y0, 0), V(-len / 2, r.y0, 0), V(-len / 2, y1, z1), V(len / 2, y1, z1), len / 12, L / 6), sm, m);
      nb.add(boxGeo(V(-len / 2, 0, -0.25), V(len / 2, r.y0 + 0.05, 0)), wallM, m);
      const backSeg = (x0: number, x1: number) => nb.add(boxGeo(V(x0, y1 - 0.2, z1), V(x1, y1 + 6.5, z1 + 0.5)), wallM, m);
      if (booth) { backSeg(-len / 2, -4); backSeg(4, len / 2); } else backSeg(-len / 2, len / 2);
      nb.add(boxGeo(V(-len / 2 - 1, y1 + 6.5, z1 - 12), V(len / 2 + 1, y1 + 7.2, z1 + 1.5), 0, true), roofM, m);
      for (let x = -len / 2 + 6; x < len / 2; x += 14) nb.add(boxGeo(V(x - 0.25, y1, z1 + 0.5), V(x + 0.25, y1 + 6.6, z1 + 1.0)), steel, m);
      nb.add(boxGeo(V(-len / 2, 0, 0), V(len / 2, r.y0, z1)), col("#3a3f5c"), m); // under-structure (fills the gap below the seats)
    };
    const g = STAND.gap;
    // rotation about y by a maps local +z (up the stand) to (sin a, 0, cos a): each stand climbs away from the pitch
    side("e", 2 * hl + 2 * g + 4, M4(hw + g, 0, 0, Math.PI / 2));
    side("w", 2 * hl + 2 * g + 4, M4(-hw - g, 0, 0, -Math.PI / 2), true);
    side("n", 2 * hw + 2 * g, M4(0, 0, hl + g, 0));
    side("s", 2 * hw + 2 * g, M4(0, 0, -hl - g, Math.PI));
    // corner blocks (no holes between the stands)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x0 = sx * (hw + g), z0 = sz * (hl + g);
      nb.add(boxGeo(V(Math.min(x0, x0 + sx * 30), 0, Math.min(z0, z0 + sz * 30)), V(Math.max(x0, x0 + sx * 30), STAND.y0 + STAND.rise + 7.2, Math.max(z0, z0 + sz * 30))), col("#34406e"));
    }
    // floodlights on the corners (lit panels, emissive in the golden shots)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 58, z = sz * 76;
      nb.add(boxGeo(V(x - 0.6, 0, z - 0.6), V(x + 0.6, 44, z + 0.6)), steel);
      nb.add(boxGeo(V(x - 4, 44, z - 0.4), V(x + 4, 48, z + 0.4)), steel, undefined);
      const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.5) });
      this.flood.push(fm);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.4), fm);
      face.position.set(x - sx * 0.0, 46, z); face.lookAt(0, 0, 0); face.translateZ(0.45); face.layers.set(NOINK);
      G.add(face);
    }
    // scoreboard above the north stand, facing the pitch
    const [sx0, sy0, sz0] = SCOREBOARD;
    nb.add(boxGeo(V(sx0 - 9, sy0 - 4.6, sz0), V(sx0 + 9, sy0 + 4.6, sz0 + 1.2)), col("#262a3a"));
    for (const x of [-6, 6]) nb.add(boxGeo(V(x - 0.4, STAND.y0 + STAND.rise + 7, sz0 + 0.2), V(x + 0.4, sy0 - 4.6, sz0 + 0.9)), steel);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 8.2), new THREE.MeshBasicMaterial({ map: this.boardTex, color: new THREE.Color(1.15, 1.15, 1.15) }));
    face.position.set(sx0, sy0, sz0 - 0.02); face.rotation.y = Math.PI; face.layers.set(NOINK); G.add(face);
    // dugout (west touchline) + benches
    const dg = col("#2f62c9"), glass = col("#9fc8e8");
    b.add(boxGeo(V(-41.2, 0, -7.5), V(-40.8, 2.5, 3.5)), dg);
    b.add(boxGeo(V(-41.2, 2.5, -7.5), V(-38.6, 2.7, 3.5)), dg);
    for (const z of [-7.5, 3.5]) b.add(boxGeo(V(-41.2, 0, z - 0.1), V(-38.8, 2.5, z + 0.1)), glass);
    b.add(boxGeo(V(-40.8, 0.45, -7.2), V(-40.2, 0.55, 3.2)), col("#e8e4da"));
    // commentary booth on top of the west stand
    const [bx, by, bz] = BOOTH, panel = lam("boothWall", () => ({ map: tileHD("boothWall", "#c9cfe0", "#a8afc4") }));
    b.add(boxGeo(V(bx - 3, STAND.y0 + STAND.rise - 0.2, bz - 3.6), V(bx + 3, by, bz + 3.6)), col("#3a3f5c"));
    b.add(quad(V(bx - 2.5, by, bz + 3.4), V(bx - 2.5, by, bz - 3.4), V(bx - 2.5, by + 3.6, bz - 3.4), V(bx - 2.5, by + 3.6, bz + 3.4), 3.4, 1.8), panel);
    for (const s of [-1, 1]) b.add(boxGeo(V(bx - 2.6, by, bz + s * 3.4 - 0.12), V(bx + 2.2, by + 3.6, bz + s * 3.4 + 0.12)), col("#2a3a72"));
    b.add(boxGeo(V(bx - 2.8, by + 3.6, bz - 3.6), V(bx + 2.6, by + 3.9, bz + 3.6)), roofM);
    b.add(boxGeo(V(bx + 1.0, by, bz - 3.3), V(bx + 1.8, by + 1.05, bz + 3.3)), col("#8a5a34")); // desk
    b.add(boxGeo(V(bx + 0.95, by + 1.05, bz - 3.35), V(bx + 1.9, by + 1.12, bz + 3.35)), col("#b07a45"));
    for (const z of [-1.6, 1.4]) { // monitors on the desk
      b.add(boxGeo(V(bx + 1.3, by + 1.12, bz + z - 0.4), V(bx + 1.4, by + 1.62, bz + z + 0.4)), col("#22242e"));
    }
    const wallPic = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), lam("flagM_ISL_w", () => ({ map: flagTex("ISL") })));
    wallPic.position.set(bx - 2.48, by + 2.3, bz + 1.6); wallPic.rotation.y = Math.PI / 2; G.add(wallPic);
    const pic2 = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), lam("teamPhotoM", () => ({ map: teamPhoto() })));
    pic2.position.set(bx - 2.48, by + 2.2, bz - 1.6); pic2.rotation.y = Math.PI / 2; G.add(pic2);
    // the keeper's director's chair beside the south post (shot 7)
    const cb = new Batch(); directorsChair(cb, -5.6, -50.6, 0.5);
    const chair = new THREE.Group(); chair.name = "chair"; cb.build(chair); G.add(chair);
    b.build(G);
    nb.build(G, false);
  }

  // ---------------------------------------------------------------- village
  private buildVillage(G: THREE.Group) {
    // a Zimbabwean town: dusty square, low painted houses with tin roofs, a chapel, acacias, granite kopjes,
    // a farm (green rows / dead rows swapped per shot), a factory with a sliding gate, a market stall, flat-topped hills
    const b = new Batch();
    const grass = lam("savannaHD", () => ({ map: savannaHD() })), dirt = lam("dirtHD", () => ({ map: dirtHD() }));
    b.add(flat(-700, 700, -700, 700, 0, 1400 / 4, 1400 / 4), grass);
    b.add(new THREE.CircleGeometry(15, 48).rotateX(-Math.PI / 2), dirt, M4(0, 0.015, 0));
    b.add(flat(-2.5, 2.5, 14, 120, 0.012, 1.25, 26), dirt);
    b.add(flat(-120, 120, -2.5, 2.5, 0.01, 60, 1.25), dirt);
    const spots: [number, number, number, number, number][] = [];
    const ring = (r0: number, n: number, a0: number, a1: number, hs: number[]) => {
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / n, r = r0 + ((i * 37) % 5) * 0.8;
        spots.push([Math.sin(a) * r, Math.cos(a) * r, 7 + (i % 3), hs[i % hs.length], (i * 5 + Math.round(r0)) % STYLES.length]);
      }
    };
    ring(21, 9, Math.PI * 0.62, Math.PI * 1.38, [4.2, 5.0, 4.6]);
    ring(21, 3, Math.PI * 0.22, Math.PI * 0.5, [4.6, 5.2, 4.2]);
    ring(21, 3, -Math.PI * 0.5, -Math.PI * 0.22, [4.8, 4.4, 5.0]);
    ring(38, 13, Math.PI * 0.55, Math.PI * 1.45, [4.4, 5.2, 4.0]);
    for (const [x, z, w, h, si] of spots) { if (Math.hypot(x, z + 36) < 11) continue; house(b, x, z, Math.atan2(-x, -z), w, 7, h, si); }
    house(b, 0, -38, 0, 8, 12, 5.5, 99); // chapel
    b.add(boxGeo(V(-1.6, 0, -32.6), V(1.6, 9, -29.8), 2), col("#f4efe2"));
    b.add(new THREE.ConeGeometry(2.3, 3.2, 4).rotateY(Math.PI / 4).translate(0, 1.6, 0), col("#8a8f99"), M4(0, 9, -31.2));
    b.add(boxGeo(V(-0.6, 0, -29.82), V(0.6, 2.3, -29.7)), col("#8a5a34"));
    // acacias: thin trunk, wide flat canopy
    const acacia = (x: number, z: number, h: number, seed: number) => {
      b.add(new THREE.CylinderGeometry(0.16, 0.26, h * 0.7, 8).translate(0, h * 0.35, 0), col("#6f4a30"), M4(x, 0, z, seed));
      for (let k = 0; k < 4; k++) {
        const a = seed + k * 1.6, r = h * 0.22;
        b.add(new THREE.SphereGeometry(1, 16, 10), lam("acaciaLeaf" + (k % 2), () => ({ color: k % 2 ? "#6f9a3a" : "#7fa845" })), M4(x + Math.cos(a) * r, h * 0.72 + (k % 2) * 0.25, z + Math.sin(a) * r, 0, 0, 0, [h * 0.32, h * 0.1, h * 0.28]));
      }
    };
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2 + 0.2, r = 46 + (i % 4) * 10; acacia(Math.sin(a) * r, Math.cos(a) * r, 6 + (i % 3) * 1.4, i * 1.7); }
    for (const [x, z] of [[-12, 10], [12, 10], [-13, -6], [13.5, -5]]) acacia(x, z, 4.6, x + z);
    // granite kopjes: piled boulders
    const rock = lam("granite", () => ({ color: "#b8a68c" }));
    for (const [x, z, s] of [[-70, -40, 1], [80, -55, 1.3], [-90, 30, 1.1], [60, 70, 0.9]] as const) {
      b.add(new THREE.SphereGeometry(1, 20, 14), rock, M4(x, 3 * s, z, 0, 0, 0, [6 * s, 3.6 * s, 5 * s]));
      b.add(new THREE.SphereGeometry(1, 20, 14), rock, M4(x + 1.5 * s, 8 * s, z - 0.5, 0.4, 0, 0, [3.6 * s, 2.4 * s, 3.2 * s]));
      b.add(new THREE.SphereGeometry(1, 16, 12), rock, M4(x + 0.6 * s, 11.3 * s, z, 0.9, 0, 0, [2.2 * s, 1.5 * s, 2 * s]));
    }
    // market stall in the square (shots 10, 13, 16): table, posts, striped awning
    b.add(boxGeo(V(-1.6, 0, -4.4), V(1.6, 0.9, -3.6)), col("#a8724a"));
    for (const x of [-1.55, 1.55]) b.add(boxGeo(V(x - 0.06, 0, -4.4), V(x + 0.06, 2.6, -4.3)), col("#7a5034"));
    b.add(boxGeo(V(-1.8, 2.55, -4.6), V(1.8, 2.65, -3.2)), lam("awning", () => ({ map: ctex("awningTex", 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f2c230" : "#2f8a4f"; g.fillRect(i * 32, 0, 32, 64); } }) })));
    // bench outside grandpa's house (shot 15)
    b.add(boxGeo(V(6.0, 0.42, -8.4), V(8.2, 0.5, -7.9)), col("#8a5a34"));
    for (const x of [6.1, 8.1]) b.add(boxGeo(V(x - 0.05, 0, -8.35), V(x + 0.05, 0.42, -7.95)), col("#6f4a30"));
    // a rubbish bin (shot 18): solid double-sided wall, dark inside, a bottom and a rolled rim
    {
      const binOut = twoTone(new THREE.MeshLambertMaterial({ color: "#5d6476", side: THREE.DoubleSide }));
      b.add(new THREE.CylinderGeometry(0.4, 0.33, 0.95, 24, 1, true).translate(0, 0.475, 0), binOut, M4(-3.2, 0, 4.2));
      b.add(new THREE.CylinderGeometry(0.385, 0.315, 0.93, 24, 1, true).translate(0, 0.475, 0), lam("binIn", () => ({ color: "#2a2d36", side: THREE.BackSide })), M4(-3.2, 0, 4.2));
      b.add(new THREE.CircleGeometry(0.32, 24).rotateX(-Math.PI / 2), col("#22242e"), M4(-3.2, 0.03, 4.2));
      b.add(new THREE.TorusGeometry(0.4, 0.025, 8, 32).rotateX(Math.PI / 2), col("#7d848c"), M4(-3.2, 0.95, 4.2));
      for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.1 + (k % 3) * 0.02, 10, 8), lam("rubbish" + (k % 3), () => ({ color: ["#e9e2c4", "#c9b79c", "#d98a78"][k % 3] })), M4(-3.2 + Math.cos(k) * 0.18, 0.72 + (k % 2) * 0.05, 4.2 + Math.sin(k) * 0.18));
    }
    // flags of Zimbabwe on two poles
    for (const [x, z] of [[-9, 12], [9, 12]]) this.flags.push(new Flag(G, b, "ZIM", x, z, 7.5, 2.0, Math.atan2(-x, -z) + Math.PI / 2));
    b.build(G);
    // the farm (east): rows of maize, green or dead
    const farm = (key: string, leaf: string, h: number) => {
      const fb = new Batch(), g = new THREE.Group(); g.name = key;
      const dead = key === "fieldDead", stalkM = lam(key + "S", () => ({ color: dead ? "#a8875a" : "#6f9a3a" })), leafM = lam(key + "L", () => ({ color: leaf, side: THREE.DoubleSide }));
      const leafG = new THREE.PlaneGeometry(0.09, 0.7, 1, 4);
      { const p = leafG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.35; p.setXYZ(i, p.getX(i) * (1 - y / 0.8), y, 0.25 * y * y); } leafG.computeVertexNormals(); }
      for (let r = 0; r < 12; r++) for (let c = 0; c < 15; c++) {
        const x = 34 + c * 1.2 + ((r * 7 + c) % 3) * 0.12, z = -12 + r * 1.6, k = (r * 13 + c * 7) % 10, hh2 = h * (0.85 + 0.03 * k);
        const lean = dead ? 0.5 + 0.08 * k : 0.04 * (k - 5) / 5;
        const base = M4(x, 0, z, r + c, 0, lean);
        fb.add(new THREE.CylinderGeometry(0.025, 0.035, hh2, 6).translate(0, hh2 / 2, 0), stalkM, base);
        for (let l = 0; l < 4; l++) fb.add(leafG, leafM, base.clone().multiply(M4(0, hh2 * (0.3 + 0.17 * l), 0, l * 1.7 + k, dead ? 1.5 : 0.75, 0)));
        if (!dead) fb.add(new THREE.CylinderGeometry(0.04, 0.03, 0.22, 6), lam("cob", () => ({ color: "#d9b23a" })), base.clone().multiply(M4(0.05, hh2 * 0.62, 0, 0, 0, 0.35)));
      }
      fb.add(flat(33, 53, -13, 7, 0.02, 4, 4), lam("soil", () => ({ color: dead ? "#9a7a50" : "#7a5a38" })));
      fb.build(g); G.add(g); return g;
    };
    farm("fieldGreen", "#5f9e3a", 2.1); const dead = farm("fieldDead", "#b8955a", 1.1); dead.visible = false;
    // the factory (west) with a chimney and a sliding gate
    const fb = new Batch(), fg = new THREE.Group(); fg.name = "factory";
    fb.add(boxGeo(V(-58, 0, -24), V(-36, 8, -10), 2), lam("factoryWall", () => ({ map: officeHD("factoryWall", "#b9a58c", "#4f6f8f") })));
    fb.add(boxGeo(V(-58.4, 8, -24.4), V(-35.6, 8.6, -9.6)), col("#8a8f99"));
    fb.add(new THREE.CylinderGeometry(1.1, 1.4, 18, 16).translate(0, 9, 0), col("#a0583a"), M4(-52, 0, -20));
    fb.build(fg); G.add(fg);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 0.2), lam("gate", () => ({ map: ctex("gateTex", 256, 160, (g) => { g.fillStyle = "#5d6476"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#3a3d47"; g.lineWidth = 8; for (let x = 8; x < 256; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); } }) })));
    gate.name = "gate"; gate.position.set(-47, 1.7, -9.85); gate.castShadow = true; G.add(gate);
    // flat-topped hills all round
    const pano = new THREE.Mesh(new THREE.CylinderGeometry(1100, 1100, 520, 96, 1, true).translate(0, 250, 0),
      new THREE.MeshBasicMaterial({ map: savannaPano(), side: THREE.BackSide, alphaTest: 0.5, fog: false }));
    pano.layers.set(NOINK); pano.frustumCulled = false; G.add(pano);
    const sg = new THREE.Group(); sg.name = "screenRig"; G.add(sg);
    G.add(this.city);
  }

  // ---------------------------------------------------------------- clinic
  private buildClinic(G: THREE.Group) {
    const b = new Batch();
    const tiles = lam("tileHD", () => ({ map: tileHD() })), floor = lam("floorHD", () => ({ map: floorHD() }));
    b.add(flat(-5, 5, -3.2, 6, 0, 10 / 2, 9.2 / 2), floor);
    b.add(quad(V(-5, 0, -3.2), V(5, 0, -3.2), V(5, 3.4, -3.2), V(-5, 3.4, -3.2), 5, 1.7), tiles);
    b.add(quad(V(-5, 0, 6), V(-5, 0, -3.2), V(-5, 3.4, -3.2), V(-5, 3.4, 6), 4.6, 1.7), tiles);
    b.add(boxGeo(V(-5, 3.4, -3.3), V(5, 3.6, -3.0)), col("#f4f1ea")); // cornice
    // window onto the mountains (unlit painted view in a white frame)
    const view = ctex("clinicView", 512, 320, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#5e93d9"); gr.addColorStop(1, "#cfe2f6"); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
      g.fillStyle = "#8f8a86"; g.beginPath(); g.moveTo(0, 260); g.lineTo(120, 120); g.lineTo(220, 210); g.lineTo(330, 90); g.lineTo(512, 240); g.lineTo(512, 320); g.lineTo(0, 320); g.fill();
      g.fillStyle = "#f4f6fb"; g.beginPath(); g.moveTo(98, 146); g.lineTo(120, 120); g.lineTo(142, 140); g.closePath(); g.moveTo(300, 118); g.lineTo(330, 90); g.lineTo(362, 116); g.closePath(); g.fill();
      g.fillStyle = "#5f9a45"; g.fillRect(0, 270, 512, 50);
    });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.05, 1.05, 1.05) }));
    win.position.set(2.6, 2.0, -3.18); win.layers.set(NOINK); G.add(win);
    const frame = col("#f4f1ea");
    b.add(boxGeo(V(1.5, 1.3, -3.2), V(3.7, 1.38, -3.05)), frame); b.add(boxGeo(V(1.5, 2.62, -3.2), V(3.7, 2.7, -3.1)), frame);
    for (const x of [1.5, 2.56, 3.62]) b.add(boxGeo(V(x, 1.38, -3.2), V(x + 0.08, 2.62, -3.1)), frame);
    // posters
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), lam("toothPosterM", () => ({ map: toothPoster() })));
    poster.position.set(-1.7, 2.0, -3.17); G.add(poster);
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), lam("teamPhotoM", () => ({ map: teamPhoto() })));
    photo.position.set(-4.97, 1.95, -0.4); photo.rotation.y = Math.PI / 2; G.add(photo);
    // dental chair (mint upholstery, white base) at the origin, facing +z
    const mint = col("#3fb8a6"), wb = col("#eef2f4"), steel = col("#9aa6b2");
    b.add(cyl(0.32, 0.42, 0.42, 20), wb, M4(0, 0, -0.6));
    b.add(boxGeo(V(-0.4, 0.42, -1.0), V(0.4, 0.62, 0.15)), mint);
    b.add(boxGeo(V(-0.38, 0.4, 0.15), V(0.38, 0.55, 0.85)), mint, M4(0, 0, 0, 0, -0.35)); // leg rest
    b.add(boxGeo(V(-0.42, 0, -0.2), V(0.42, 0.95, 0.0)), mint, M4(0, 0.58, -1.0, 0, -0.32)); // backrest
    b.add(boxGeo(V(-0.2, 0, -0.18), V(0.2, 0.3, 0.0)), mint, M4(0, 1.5, -1.32, 0, -0.32)); // headrest
    for (const s of [-1, 1]) b.add(boxGeo(V(s * 0.42 - 0.07, 0.62, -0.8), V(s * 0.42 + 0.07, 0.78, -0.1)), wb);
    // lamp on a pole + arm (lit disc is emissive)
    b.add(cyl(0.05, 0.05, 2.3, 10), steel, M4(-0.95, 0, -1.55));
    b.add(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8).rotateZ(Math.PI / 2), steel, M4(-0.35, 2.3, -1.2, -0.5));
    b.add(cyl(0.22, 0.12, 0.16, 20), wb, M4(0.2, 2.12, -0.95, 0, 0.5));
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), this.lampGlow);
    glow.position.set(0.2, 2.1, -0.9); glow.rotation.x = Math.PI / 2 + 0.5; glow.layers.set(NOINK); G.add(glow);
    // tray on an arm with tools
    b.add(cyl(0.03, 0.03, 0.95, 8), steel, M4(0.95, 0, -1.0));
    b.add(boxGeo(V(0.6, 0.95, -1.3), V(1.3, 0.99, -0.75)), wb);
    for (let i = 0; i < 4; i++) b.add(boxGeo(V(0.7 + i * 0.13, 0.99, -1.15), V(0.73 + i * 0.13, 1.01, -0.9)), steel);
    // cabinets + sink along the left wall
    const cab = col("#f7f7f4"), handle = col("#5d6476");
    b.add(boxGeo(V(-5, 0, -3.2), V(-4.4, 0.9, 1.6)), cab);
    b.add(boxGeo(V(-5.02, 0.9, -3.22), V(-4.3, 0.96, 1.62)), col("#c9cfd6"));
    for (let z = -2.8; z < 1.4; z += 0.8) b.add(boxGeo(V(-4.41, 0.6, z), V(-4.37, 0.64, z + 0.3)), handle);
    b.add(boxGeo(V(-5, 1.8, -3.2), V(-4.6, 2.6, 0.4)), cab);
    // the football in the corner, boots by the cabinet, an Iceland scarf on a hook
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), lam("ballM", () => ({ map: ballTex() })));
    ball.position.set(-3.8, 0.17, 1.4); ball.castShadow = true; G.add(ball);
    b.add(boxGeo(V(-3.4, 0, 1.9), V(-3.1, 0.12, 2.25)), col("#1f2333")); b.add(boxGeo(V(-3.0, 0, 1.95), V(-2.7, 0.12, 2.3)), col("#1f2333"));
    const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.1), lam("scarfM", () => ({ map: ctex("scarfTex", 64, 320, (g) => {
      for (let i = 0; i < 10; i++) { g.fillStyle = ["#2f62c9", "#f4f1ea", "#d8343b", "#f4f1ea"][i % 4]; g.fillRect(0, i * 32, 64, 32); }
    }) })));
    scarf.position.set(-0.4, 2.2, -3.15); G.add(scarf);
    b.add(boxGeo(V(-0.45, 2.75, -3.2), V(-0.35, 2.82, -3.05)), handle);
    // a medal hanging by the poster (shot 24)
    const medal = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), twoTone(new THREE.MeshPhongMaterial({ color: "#e8c45a", specular: "#fff3c0", shininess: 50 })));
    medal.position.set(-1.05, 1.75, -3.16); medal.name = "medal"; G.add(medal);
    b.add(quad(V(-1.1, 1.82, -3.165), V(-1.0, 1.82, -3.165), V(-1.02, 2.3, -3.165), V(-1.08, 2.3, -3.165)), col("#2f62c9"));
    b.build(G);
  }

  // ---------------------------------------------------------------- stage
  private buildStage(G: THREE.Group) {
    // (Zimbabwe) the government building outside: a stone facade with a portico of columns, a pediment, steps,
    // wings, the flags on poles, a paved forecourt, lawns and jacaranda trees, the savanna hills behind
    const b = new Batch();
    b.add(flat(-500, 500, -500, 500, 0, 250, 250), lam("savannaHD", () => ({ map: savannaHD() })));
    b.add(flat(-24, 24, 4, 46, 0.012, 12, 10.5), lam("paveHD", () => ({ map: stoneHD("paveHD", ["#cdc4b2", "#c3baa6", "#d6cebd", "#bab19d"], "#9a9282") })));
    b.add(flat(-2.5, 2.5, 46, 120, 0.012, 1.25, 18), lam("dirtHD", () => ({ map: dirtHD() })));
    const stone = col("#e6dcc4"), stone2 = col("#d6cbb2"), facade = lam("govFacade", () => ({ map: govFacadeHD() }));
    for (let k = 0; k < 5; k++) b.add(boxGeo(V(-13 + k * 0.2, 0, 4 + k * 0.0), V(13 - k * 0.2, 0.3 * (k + 1), 10 - k * 0.6)), k % 2 ? stone2 : stone);
    b.add(boxGeo(V(-13, 0, -2), V(13, 1.5, 4)), stone2);
    // main block + wings, facade texture on the fronts
    const block = (x0: number, x1: number, h: number, z: number) => {
      b.add(boxGeo(V(x0, 0, z - 14), V(x1, h, z)), stone);
      b.add(quad(V(x0, 1.5, z + 0.01), V(x1, 1.5, z + 0.01), V(x1, h, z + 0.01), V(x0, h, z + 0.01), (x1 - x0) / 6, (h - 1.5) / 7), facade);
      b.add(boxGeo(V(x0 - 0.3, h, z - 14.3), V(x1 + 0.3, h + 0.6, z + 0.4)), stone2);
    };
    block(-13, 13, 15, 0); block(-30, -13, 11, -1.5); block(13, 30, 11, -1.5);
    // portico: 8 columns with bases and capitals, entablature and a pediment
    for (let k = 0; k < 8; k++) {
      const x = -10.5 + k * 3;
      b.add(cyl(0.62, 0.62, 0.4, 20), stone2, M4(x, 1.5, 3.2));
      b.add(cyl(0.48, 0.55, 9.2, 20), stone, M4(x, 1.9, 3.2));
      b.add(boxGeo(V(x - 0.7, 11.1, 2.5), V(x + 0.7, 11.5, 3.9)), stone2);
    }
    b.add(boxGeo(V(-12, 11.5, 0), V(12, 13.0, 4.2)), stone);
    b.add(boxGeo(V(-12.3, 13.0, -0.2), V(12.3, 13.4, 4.4)), stone2);
    const ped = new THREE.BufferGeometry();
    ped.setAttribute("position", new THREE.Float32BufferAttribute([-12, 13.4, 4.2, 12, 13.4, 4.2, 0, 17.2, 4.2, 12, 13.4, 4.2, 12, 13.4, 0, 0, 17.2, 0, 0, 17.2, 4.2, -12, 13.4, 0, -12, 13.4, 4.2, 0, 17.2, 4.2, 0, 17.2, 0, -12, 13.4, 0, 12, 13.4, 0, 0, 17.2, 4.2, 0, 17.2, 0], 3));
    ped.computeVertexNormals(); b.add(ped, stone);
    b.add(boxGeo(V(-1.6, 1.5, -0.1), V(1.6, 6.0, 0.05)), col("#5a361e")); // main doors
    b.add(boxGeo(V(-1.8, 6.0, -0.1), V(1.8, 6.3, 0.15)), stone2);
    // jacarandas (purple canopies) and lawns along the forecourt
    for (const [x, z] of [[-19, 14], [19, 14], [-19, 26], [19, 26], [-19, 38], [19, 38]]) {
      b.add(new THREE.CylinderGeometry(0.22, 0.32, 4.2, 8).translate(0, 2.1, 0), col("#6f4a30"), M4(x, 0, z));
      for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(1, 14, 10), lam("jacaranda" + (k % 2), () => ({ color: k % 2 ? "#9a78d0" : "#8a68c4" })), M4(x + Math.cos(k * 1.3) * 1.4, 4.6 + (k % 2) * 0.5, z + Math.sin(k * 1.3) * 1.4, 0, 0, 0, [2.0, 1.3, 2.0]));
    }
    for (const sx of [-1, 1]) b.add(flat(sx > 0 ? 6 : -16, sx > 0 ? 16 : -6, 12, 40, 0.02, 3, 7), lam("lawn", () => ({ color: "#6f9a3a" })));
    for (const x of [-8, 8]) this.flags.push(new Flag(G, b, "ZIM", x, 16, 11, 3.2, 0));
    b.build(G);
    const pano = new THREE.Mesh(new THREE.CylinderGeometry(1100, 1100, 520, 96, 1, true).translate(0, 250, 0), new THREE.MeshBasicMaterial({ map: savannaPano(), side: THREE.BackSide, alphaTest: 0.5, fog: false }));
    pano.layers.set(NOINK); pano.frustumCulled = false; G.add(pano);
    const dummy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.01), new THREE.MeshBasicMaterial({ color: "#000000" }), 1); dummy.visible = false; G.add(dummy);
    return dummy;
  }

  // ---------------------------------------------------------------- press room
  private buildPress(G: THREE.Group) {
    // the bank hall of a government building: marble floor, marble + wood-panelled walls, pilasters with brass
    // capitals, the state emblem, the flag on a stand, a clock, a painting, a teller counter with brass and glass
    const b = new Batch();
    const floorM = lam("marbleFloor", () => ({ map: marbleFloorHD() }));
    if (floorM.map) { floorM.map.anisotropy = 16; floorM.map.needsUpdate = true; }
    b.add(flat(-8, 8, -2.4, 8, 0, 16 / 2.4, 10.4 / 2.4), floorM);
    const bd = lam("govWall", () => ({ map: govWallHD() })) as THREE.MeshLambertMaterial;
    this.backdrop = bd;
    b.add(quad(V(-6, 0, -2.4), V(6, 0, -2.4), V(6, 4.0, -2.4), V(-6, 4.0, -2.4), 4, 1), bd);
    const side = lam("govWallSide", () => ({ map: govWallHD() }));
    b.add(quad(V(-6, 0, 8), V(-6, 0, -2.4), V(-6, 4.0, -2.4), V(-6, 4.0, 8), 3.5, 1), side);
    b.add(quad(V(6, 0, -2.4), V(6, 0, 8), V(6, 4.0, 8), V(6, 4.0, -2.4), 3.5, 1), side);
    b.add(boxGeo(V(-6, 3.85, -2.4), V(6, 4.1, -2.15)), col("#e2d6bc")); // cornice
    // the printing press (right of the counter): base, side frames, rollers (dynamic), feed tray
    const steelP = col("#5d6476"), dark = col("#2a2d3a");
    b.add(boxGeo(V(1.9, 0, -2.1), V(3.6, 0.9, -0.9)), steelP);
    for (const z of [-2.05, -0.95]) b.add(boxGeo(V(2.0, 0.9, z - 0.05), V(3.5, 1.9, z + 0.05)), dark);
    b.add(boxGeo(V(1.9, 1.9, -2.1), V(3.6, 2.1, -0.9)), steelP);
    b.add(quad(V(1.6, 1.2, -1.0), V(1.6, 1.2, -2.0), V(2.0, 1.45, -2.0), V(2.0, 1.45, -1.0)), col("#e8ddb8"));
    b.build(G);
    // ---- government dressing (hidden for the collector's room in shot 20)
    const gv = new THREE.Group(); gv.name = "govDress"; G.add(gv);
    const gb = new Batch(), brass = twoTone(new THREE.MeshPhongMaterial({ color: "#c9a24a", specular: "#fff0c0", shininess: 60 }));
    const woodC = lam("counterWood", () => ({ map: boardsHD("counterWood", "#7a4a2a") })), granite = twoTone(new THREE.MeshPhongMaterial({ color: "#2f4a3e", specular: "#9fb8a8", shininess: 40 }));
    // pilasters
    for (const x of [-4.8, 4.8, -3.0]) {
      gb.add(boxGeo(V(x - 0.3, 0, -2.4), V(x + 0.3, 3.85, -2.2)), col("#e9dfc8"));
      gb.add(boxGeo(V(x - 0.38, 0, -2.42), V(x + 0.38, 0.3, -2.12)), col("#cfc3a8"));
      gb.add(boxGeo(V(x - 0.38, 3.55, -2.42), V(x + 0.38, 3.85, -2.12)), brass);
    }
    // teller counter: panelled wood front, brass kick and rail, dark granite top, glass screens with teller windows
    gb.add(boxGeo(V(-1.9, 0, -0.95), V(1.9, 0.78, -0.15)), woodC);
    gb.add(boxGeo(V(-1.92, 0, -0.17), V(1.92, 0.08, -0.12)), brass);
    gb.add(boxGeo(V(-1.95, 0.78, -1.0), V(1.95, 0.82, -0.1)), granite);
    for (const x of [-1.9, -0.65, 0.65, 1.9]) gb.add(boxGeo(V(x - 0.03, 0.82, -0.2), V(x + 0.03, 1.95, -0.14)), brass);
    gb.add(boxGeo(V(-1.93, 1.93, -0.21), V(1.93, 1.99, -0.13)), brass);
    for (const x of [-1.6, -1.3, 1.3, 1.6]) gb.add(boxGeo(V(x - 0.15, 0.08, -0.16), V(x + 0.15, 0.68, -0.13)), col("#5a361e")); // front panels
    gb.add(boxGeo(V(-0.6, 0.08, -0.16), V(0.6, 0.68, -0.13)), col("#5a361e"));
    // the flag on a stand, the emblem, the clock, a painting
    gb.add(cyl(0.22, 0.25, 0.08, 16), brass, M4(-4.1, 0, -1.6));
    gb.build(gv);
    const flag = new Flag(gv, new Batch(), "ZIM", -4.1, -1.6, 2.9, 1.15, 0);
    const pole = new THREE.Mesh(cyl(0.03, 0.03, 2.9, 8), brass); pole.position.set(-4.1, 0, -1.6); gv.add(pole);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), brass); fin.position.set(-4.1, 2.95, -1.6); gv.add(fin);
    this.flags.push(flag);
    const wallCard = (name: string, w: number, h: number, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam(name, () => ({ map: ctex(name, cw, ch, (g) => draw(new Pen(g))), transparent: true, alphaTest: 0.5 })));
      m.position.set(x, y, -2.37); gv.add(m); return m;
    };
    wallCard("govEmblem", 0.95, 0.95, 512, 512, fxEmblem, 2.75, 2.85);
    wallCard("govClock", 0.5, 0.5, 256, 256, fxClock, 4.0, 3.15);
    wallCard("govPainting", 1.3, 0.9, 640, 440, fxPainting, -4.0, 2.55);
    // glass screens between the brass posts (no ink: they are glass)
    const glass = new THREE.MeshPhongMaterial({ color: "#d8ecf4", transparent: true, opacity: 0.14, specular: "#ffffff", shininess: 90, depthWrite: false, side: THREE.DoubleSide });
    for (const [x0, x1] of [[-1.87, -0.68], [0.68, 1.87]]) {
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1.05), glass); gp.position.set((x0 + x1) / 2, 1.4, -0.17); gp.layers.set(NOINK); gv.add(gp);
    }
    // ---- the collector's study (shot 20): a desk, a bookcase, a plant
    const hm = new THREE.Group(); hm.name = "homeDress"; hm.visible = false; G.add(hm);
    const hb = new Batch();
    hb.add(boxGeo(V(-1.9, 0, -0.95), V(1.9, 0.78, -0.15)), lam("deskWood", () => ({ map: boardsHD("deskWood", "#9a6a40") })));
    hb.add(boxGeo(V(-1.95, 0.78, -1.0), V(1.95, 0.82, -0.1)), col("#6a4426"));
    hb.add(boxGeo(V(3.0, 0, -2.4), V(4.8, 2.6, -1.9)), col("#5a3a22"));
    for (let k = 0; k < 4; k++) { hb.add(boxGeo(V(3.05, 0.5 + k * 0.6, -2.35), V(4.75, 0.54 + k * 0.6, -1.92)), col("#4a2e1a")); for (let q = 0; q < 9; q++) hb.add(boxGeo(V(3.1 + q * 0.18, 0.54 + k * 0.6, -2.3), V(3.24 + q * 0.18, 0.9 + k * 0.6 + (q % 3) * 0.04, -2.0)), col(["#c8463c", "#2f62c9", "#2f8a4f", "#e8c25a"][(q + k) % 4])); }
    hb.add(cyl(0.22, 0.18, 0.45, 14), col("#a0583a"), M4(-3.6, 0, -1.6));
    for (let k = 0; k < 5; k++) hb.add(new THREE.SphereGeometry(0.28, 12, 8), col("#4f8a3a"), M4(-3.6 + Math.cos(k * 1.3) * 0.15, 0.75 + k * 0.12, -1.6 + Math.sin(k * 1.3) * 0.15));
    hb.build(hm);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.85), new THREE.MeshBasicMaterial({ map: newspaperTex(), color: new THREE.Color(0.95, 0.94, 0.92), side: THREE.DoubleSide }));
    paper.layers.set(NOINK); paper.visible = false; G.add(paper);
    for (const y of [1.25, 1.62]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.0, 20).rotateX(Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: ctex("rollerTex", 128, 64, (g) => { g.fillStyle = "#9aa0ae"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#3a3d47"; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 5, 64); }) })));
      r.position.set(2.75, y, -1.5); r.castShadow = true; G.add(r); this.rollers.push(r);
    }
    return paper;
  }

  // ---------------------------------------------------------------- per-frame state
  setBoard(a: FlagCode, bb: FlagCode, sa: number, sb: number, clock: number | false, flash: number) {
    const key = `${a}${bb}${sa}${sb}${clock}${flash.toFixed(2)}`;
    if (key === this.boardKey) return;
    this.boardKey = key;
    drawBoard(this.boardCv.getContext("2d")!, a, bb, sa, sb, clock, flash);
    this.boardTex.needsUpdate = true;
  }
  setCrowd(kinds: Record<"e" | "w" | "n" | "s", CrowdKind>, up: Record<"e" | "w" | "n" | "s", boolean>) {
    for (const k of ["e", "w", "n", "s"] as const) {
      const m = this.standMats[k], want = crowdHD(kinds[k], up[k]);
      if (m.map?.image !== want.image) { const t = want.clone(); t.needsUpdate = true; m.map = t; m.needsUpdate = true; }
    }
  }
  /** back nets: bulge where the ball hit (k 0..1 at x along the goal) */
  poseNets(s: number, k: number, x: number) {
    for (const n of this.nets) {
      const p = n.geo.attributes.position as THREE.BufferAttribute, base = n.base;
      for (let i = 0; i < p.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1], w = n.s === s ? k * Math.exp(-(((bx - x) / 1.6) ** 2) - (((by - 1.0) / 0.9) ** 2)) : 0;
        p.setXYZ(i, bx, by, base[i * 3 + 2] + n.s * 0.75 * w);
      }
      p.needsUpdate = true;
    }
  }
  cityRise(u: number) {
    this.city.visible = u > 0.001;
    this.city.scale.set(1, Math.max(0.001, smooth(u) * (1 + 0.06 * Math.sin(clamp01(u) * Math.PI))), 1);
  }
}

/** folding director's chair: wood frame, canvas seat and back (shot 7) */
export const directorsChair = (b: Batch, x: number, z: number, yaw: number) => {
  const wood = col("#8a5a34"), canvas = col("#2f62c9");
  const m = M4(x, 0, z, yaw);
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.22, 0.22]) b.add(new THREE.BoxGeometry(0.05, 0.75, 0.05).translate(sx, 0.37, sz), wood, m);
  for (const sx of [-0.3, 0.3]) { b.add(new THREE.BoxGeometry(0.05, 0.6, 0.05).translate(sx, 1.0, -0.22), wood, m); b.add(new THREE.BoxGeometry(0.05, 0.05, 0.5).translate(sx, 0.7, 0), wood, m); }
  b.add(new THREE.BoxGeometry(0.62, 0.04, 0.44).translate(0, 0.5, 0), canvas, m);
  b.add(new THREE.BoxGeometry(0.62, 0.26, 0.03).translate(0, 1.12, -0.22), canvas, m);
};
/** classic film camera on a tripod: three legs, a box body, a lens toward -z (local), two reels */
export const filmCamera = (b: Batch, x: number, z: number, yaw: number) => {
  const dark = col("#22242e"), steel = col("#7d848c"), m = M4(x, 0, z, yaw);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    b.add(new THREE.CylinderGeometry(0.025, 0.025, 1.45, 6).translate(0, 0.72, 0), steel, m.clone().multiply(M4(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28, 0, Math.sin(a) * 0.2, -Math.cos(a) * 0.2)));
  }
  b.add(new THREE.BoxGeometry(0.34, 0.36, 0.62).translate(0, 1.6, 0), dark, m);
  b.add(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 16).rotateX(Math.PI / 2).translate(0, 1.6, -0.43), steel, m);
  for (const zz of [-0.16, 0.2]) b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24).rotateZ(Math.PI / 2).translate(0, 1.98, zz), dark, m);
};
