// The places of the 2010 short, each one static batch per material plus a few dynamic parts:
//   stadium - striped pitch, NOINK markings, goals with bulging nets, scrolling LED ad boards (fictional sponsors),
//             four stands of 2010 crowds (vuvuzelas, makarapa hats, flags), roofs, floodlights, the scoreboard with
//             names / clock / banner, corner flags, dugouts, the commentary booth, and outside: a mosaic "calabash"
//             cladding ring, a roof deck, flag poles on the rim, the concourse, the highveld and the city panorama;
//   clinic  -> the supermarket: tiled floor, fluorescent panels, shelving aisles, aisle sign, a bargain bin of cheap
//             balls with a price card, a trolley, the checkout;
//   stage   -> the studio: dark glossy floor, curved cyclorama, a turntable plinth with a glowing rim, the hero balls,
//             the blueprint card;
//   press   -> the wind-tunnel lab: panel walls, the tunnel (contraction cone, glass test section, diffuser, fan),
//             the ball on its sting, the smoke rake, the control desk with monitors, sign and poster.
//   village -  unused.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, quad, Ray } from "./build";
import { pitchHD, netTex, flagTex, FlagCode, boardsHD, stageFloorHD } from "./art";
import {
  adLED, drawBoard2010, BoardState, Crowd10, highveldPano, asphaltHD, studioBack, blueprint, shelfHD, priceCard,
  aisleSign, marketFloor, labWall, labSign, rocketPoster, monitorTex,
} from "./art2010";
import { ctex, rng } from "./paint";
import { FanStand, Seat, seatAt, seatTex } from "./fans";
import { buildCity } from "./city";
import { MoonParts } from "./moonplace";
import { buildWater, WaterParts } from "./waterfx";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { ORIGIN, PITCH, GOAL, STAND, SCOREBOARD, BOOTH, PlaceName, V3, NROW, RD, treadY } from "./story";
import { PanelBall, ballMesh, BallKind, ballMaterial, ballTexture } from "./balls";

const col = (c: string) => lam("c" + c, () => ({ color: c }));
const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: V3 = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(...s));
const cyl = (r0: number, r1: number, h: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0);
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number, u0 = 0, v0 = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u0 + u, v0 + v, u0, v0);
const noink = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => c.layers.set(NOINK)); return o; };
const glowM = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

/** wavy cloth flag on a pole; the cloth is re-posed every frame */
export class Flag {
  mesh: THREE.Mesh;
  constructor(parent: THREE.Object3D, b: Batch, code: FlagCode, x: number, z: number, h: number, w = 1.8, yaw = 0, y0 = 0) {
    b.add(cyl(0.05 * Math.max(1, w / 2), 0.05 * Math.max(1, w / 2), h, 8), col("#e8e8ea"), M4(x, y0, z));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.66, 14, 1), lam("flagM" + code, () => ({ map: flagTex(code), side: THREE.DoubleSide })));
    this.mesh.position.set(x, y0 + h - w * 0.36, z); this.mesh.rotation.y = yaw; this.mesh.castShadow = true; this.mesh.frustumCulled = false;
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

/** mosaic cladding for the stadium's outer ring: earth-tone tiles with darker bands (like a clay pot) */
const claddingTex = () => ctex("cladding", 2048, 512, (g, r) => {
  const pal = ["#9a5a32", "#b06a38", "#c98a4a", "#7a4428", "#d9a060", "#8a4e2c", "#5a3020", "#e0b070"];
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 2048; x += 64) {
    const band = Math.floor(y / 128);
    g.fillStyle = pal[(Math.floor(r() * 5) + band * 2) % pal.length]; g.fillRect(x + 2, y + 2, 60, 28);
  }
  g.fillStyle = "rgba(20,10,5,0.35)"; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 2048, 6);
  g.fillStyle = "rgba(255,230,180,0.6)"; for (let x = 0; x < 2048; x += 256) g.fillRect(x + 100, 200, 56, 112); // little lit windows/openings
});

export class Places {
  groups: Record<PlaceName, THREE.Group>;
  ball: THREE.Mesh;
  nets: { s: number; geo: THREE.BufferGeometry; base: Float32Array }[] = [];
  private seats: Record<"e" | "w" | "n" | "s", Seat[]> = { e: [], w: [], n: [], s: [] };
  fanStands: Record<"e" | "w" | "n" | "s", FanStand> = {} as never;
  private boardCv: HTMLCanvasElement; private boardTex: THREE.CanvasTexture; private boardKey = "";
  flags: Flag[] = [];
  flood: THREE.MeshBasicMaterial[] = [];
  adMat!: THREE.MeshBasicMaterial;
  hero: Record<"jab" | "gold" | "classic" | "six", PanelBall>;
  heroRoot = new THREE.Group();
  plinthGlow!: THREE.MeshBasicMaterial;
  blueprint!: THREE.Mesh;
  labBall!: THREE.Group; labBalls!: Record<"classic" | "jab", THREE.Mesh>;
  fan!: THREE.Group;
  marketBall!: THREE.Mesh;
  moon!: MoonParts;
  water!: WaterParts;

  constructor(root: THREE.Object3D, rays: Ray[]) {
    void rays;
    const mk = (n: PlaceName) => { const g = new THREE.Group(); g.position.set(...ORIGIN[n]); g.visible = false; root.add(g); return g; };
    this.groups = { stadium: mk("stadium"), village: mk("village"), clinic: mk("clinic"), stage: mk("stage"), press: mk("press") };
    this.ball = ballMesh("jab", 0.17, 20);
    this.ball.visible = false;
    this.groups.stadium.add(this.ball);
    this.boardCv = document.createElement("canvas"); this.boardCv.width = 1024; this.boardCv.height = 512;
    this.boardTex = new THREE.CanvasTexture(this.boardCv); this.boardTex.colorSpace = THREE.SRGBColorSpace; this.boardTex.anisotropy = 8;
    this.buildStadium(this.groups.stadium);
    this.buildMarket(this.groups.clinic);
    this.hero = this.buildStudio(this.groups.stage);
    this.buildLab(this.groups.press);
    this.water = buildWater(this.groups.stadium);
  }

  // ---------------------------------------------------------------- stadium
  private buildStadium(G: THREE.Group) {
    const b = new Batch(), { hw, hl } = PITCH;
    const turf = lam("pitchHD", () => ({ map: pitchHD() }));
    if (turf.map) { turf.map.anisotropy = 16; turf.map.needsUpdate = true; }
    const ext = 72;
    b.add(flat(-ext, ext, -ext - 18, ext + 18, 0, (2 * ext) / 10.5, (2 * ext + 36) / 10.5, 0.5, 0.5 + hl / 10.5), turf);
    // line markings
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
      for (const sx of [-1, 1]) { // corner arcs
        const ca = new THREE.RingGeometry(1 - lw / 2, 1 + lw / 2, 12, 1, 0, Math.PI / 2).rotateX(-Math.PI / 2);
        lines.add(ca, lm, M4(sx * hw, 0.012, s * hl, sx > 0 ? (s > 0 ? Math.PI : -Math.PI / 2) : (s > 0 ? Math.PI / 2 : 0)));
      }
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
      for (const x of [-GOAL.hw, GOAL.hw]) b.add(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(GOAL.d, 1.0), 6).rotateX(Math.atan2(GOAL.d, 1.0) * s), col("#d8d8dc"), M4(x, GOAL.h - 0.5, s * (hl + GOAL.d / 2)));
      const back = new THREE.PlaneGeometry(2 * GOAL.hw, GOAL.h, 16, 8);
      back.translate(0, GOAL.h / 2, 0);
      const bm = new THREE.Mesh(back, net); bm.position.set(0, 0, zb); bm.frustumCulled = false;
      const uv = back.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2);
      const roof = quad(V(-GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h - 1.0, zb), V(-GOAL.hw, GOAL.h - 1.0, zb), 6, 2);
      const sides = [quad(V(-GOAL.hw, 0, z), V(-GOAL.hw, 0, zb), V(-GOAL.hw, GOAL.h - 1.0, zb), V(-GOAL.hw, GOAL.h, z), 2, 2),
        quad(V(GOAL.hw, 0, zb), V(GOAL.hw, 0, z), V(GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h - 1.0, zb), 2, 2)];
      const ng = new THREE.Group();
      for (const gg of [roof, ...sides]) { const m = new THREE.Mesh(gg, net); m.frustumCulled = false; ng.add(m); }
      const pa = back.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) * ((GOAL.h - 1.0) / GOAL.h));
      this.nets.push({ s, geo: back, base: (pa.array as Float32Array).slice() });
      ng.add(bm); noink(ng); G.add(ng);
    }
    // corner flags
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.add(cyl(0.025, 0.025, 1.5, 6), col("#f4f1ea"), M4(sx * hw, 0, sz * hl));
      const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), lam("cornerFlag", () => ({ color: "#f5c518", side: THREE.DoubleSide })));
      cf.position.set(sx * hw + 0.21, 1.33, sz * hl); cf.rotation.y = 0.5 * sx; G.add(cf);
    }
    // LED ad boards: self-lit, scrolling (offset set per frame)
    const ledT = adLED(); ledT.anisotropy = 16;
    this.adMat = new THREE.MeshBasicMaterial({ map: ledT, color: new THREE.Color(1.12, 1.12, 1.12) });
    const dark = col("#1f2333");
    const boardRun = (ax: "x" | "z", c: number, a0: number, a1: number, face: number) => {
      const len = a1 - a0, h = 0.95;
      if (ax === "z") {
        b.add(boxGeo(V(c - 0.08, 0, a0), V(c + 0.08, h, a1)), dark);
        const x = c - face * 0.085;
        b.add(face > 0 ? quad(V(x, 0.05, a0), V(x, 0.05, a1), V(x, h - 0.05, a1), V(x, h - 0.05, a0), len / 12, 1) : quad(V(x, 0.05, a1), V(x, 0.05, a0), V(x, h - 0.05, a0), V(x, h - 0.05, a1), len / 12, 1), this.adMat);
      } else {
        b.add(boxGeo(V(a0, 0, c - 0.08), V(a1, h, c + 0.08)), dark);
        const z = c - face * 0.085;
        b.add(face > 0 ? quad(V(a1, 0.05, z), V(a0, 0.05, z), V(a0, h - 0.05, z), V(a1, h - 0.05, z), len / 12, 1) : quad(V(a0, 0.05, z), V(a1, 0.05, z), V(a1, h - 0.05, z), V(a0, h - 0.05, z), len / 12, 1), this.adMat);
      }
    };
    boardRun("z", 38.2, -57, 57, 1); boardRun("z", -38.2, -57, -9, -1); boardRun("z", -38.2, 5, 57, -1);
    boardRun("x", 57.2, -38.2, -6, 1); boardRun("x", 57.2, 6, 38.2, 1); boardRun("x", -57.2, -38.2, -6, -1); boardRun("x", -57.2, 6, 38.2, -1);
    // angled boards behind the goal line beside the posts (the "carpet" boards seen on TV)
    for (const s of [-1, 1]) for (const sx of [-1, 1]) {
      const x0 = sx * 6.5, x1 = sx * 20, z = s * (hl + 2.4);
      const q = s > 0 === sx > 0 ? quad(V(x1, 0.02, z + s * 0.9), V(x0, 0.02, z + s * 0.9), V(x0, 0.75, z), V(x1, 0.75, z), Math.abs(x1 - x0) / 12, 1) : quad(V(x0, 0.02, z + s * 0.9), V(x1, 0.02, z + s * 0.9), V(x1, 0.75, z), V(x0, 0.75, z), Math.abs(x1 - x0) / 12, 1);
      b.add(q, this.adMat);
    }
    const nb = new Batch();
    const riserM = col("#565c6e"), treadM = lam("seatTread", () => ({ map: seatTex() })), wallM = col("#3a3f5c"), roofM = col("#d9dde6"), steel = col("#5d6476");
    const side = (key: "e" | "w" | "n" | "s", len: number, m: THREE.Matrix4, booth = false) => {
      const r = STAND, y1 = r.y0 + r.rise, z1 = r.run, rnd = rng(key.charCodeAt(0) * 7);
      for (let k = 0; k < NROW; k++) { // stepped terrace: riser + tread per row, then a fan per seat
        const d0 = k * RD, d1 = (k + 1) * RD, ya = k ? treadY(k - 1) : r.y0, yb = treadY(k);
        nb.add(quad(V(len / 2, ya, d0), V(-len / 2, ya, d0), V(-len / 2, yb, d0), V(len / 2, yb, d0), len / 2, 1), riserM, m);
        nb.add(quad(V(len / 2, yb, d0), V(-len / 2, yb, d0), V(-len / 2, yb, d1), V(len / 2, yb, d1), len, 1), treadM, m);
        for (let x = -len / 2 + 0.35; x < len / 2 - 0.3; x += 0.58) {
          if ((((x + len / 2) % 12) + 12) % 12 < 1.1 || rnd() < 0.04) continue; // aisles, empty seats
          const jx = x + (rnd() - 0.5) * 0.1;
          // seats taken by the close-up fans of shot 3 (north stand) are flagged to hide in that shot only
          const taken = key === "n" && [0, 1, 2, 3, 4, 5, 6, 7, 8].some((i) => Math.abs(jx - (-4.2 + i * 1.05 + (i % 3) * 0.3)) < 0.36 && Math.abs(k - Math.floor((0.6 + (i % 3) * 1.15) / RD) + 0.5) < 1);
          seatAt(this.seats[key], m, jx, yb, d0 + 0.38 * RD + (rnd() - 0.5) * 0.06, Math.PI, rnd, jx, taken ? -1 : d0 + 0.4 * RD);
        }
      }
      nb.add(boxGeo(V(-len / 2, 0, -0.25), V(len / 2, r.y0 + 0.05, 0)), col("#0a7a3d"), m);
      const backSeg = (x0: number, x1: number) => nb.add(boxGeo(V(x0, y1 - 0.2, z1), V(x1, y1 + 6.5, z1 + 0.5)), wallM, m);
      if (booth) { backSeg(-len / 2, -4); backSeg(4, len / 2); } else backSeg(-len / 2, len / 2);
      nb.add(boxGeo(V(-len / 2 - 1, y1 + 6.5, z1 - 12), V(len / 2 + 1, y1 + 7.2, z1 + 1.5), 0, true), roofM, m);
      for (let x = -len / 2 + 6; x < len / 2; x += 14) nb.add(boxGeo(V(x - 0.25, y1, z1 + 0.5), V(x + 0.25, y1 + 6.6, z1 + 1.0)), steel, m);
      nb.add(boxGeo(V(-len / 2, 0, 0), V(len / 2, r.y0, z1)), col("#3a3f5c"), m);
      // a yellow banner band along the front wall of each stand
      nb.add(boxGeo(V(-len / 2, r.y0 - 0.5, -0.27), V(len / 2, r.y0 - 0.05, -0.25)), col("#f5c518"), m);
    };
    const g = STAND.gap;
    side("e", 2 * hl + 2 * g, M4(hw + g, 0, 0, Math.PI / 2));
    side("w", 2 * hl + 2 * g, M4(-hw - g, 0, 0, -Math.PI / 2), true);
    side("n", 2 * hw + 2 * g, M4(0, 0, hl + g, 0));
    side("s", 2 * hw + 2 * g, M4(0, 0, -hl - g, Math.PI));
    // corner stands: a quarter fan of seats round each corner point, same rake as the straight stands, with the back
    // wall and roof following the curve (no gaps between the stands)
    {
      const r1 = STAND.run, y0 = STAND.y0, y1 = STAND.y0 + STAND.rise, N = 14;
      const fq = (a: THREE.Vector3, bq: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, want: THREE.Vector3, u1: number, v1: number, u0: number, v0: number) => {
        const n = new THREE.Vector3().subVectors(bq, a).cross(new THREE.Vector3().subVectors(d, a));
        return n.dot(want) >= 0 ? quad(a, bq, c, d, u1, v1, u0, v0) : quad(bq, a, d, c, u0, v1, u1, v0);
      };
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cx = sx * (hw + g), cz = sz * (hl + g), seats = this.seats[sz > 0 ? "n" : "s"], rnd = rng(40 + sx * 3 + sz);
        const P = (r: number, th: number, y: number) => V(cx + sx * r * Math.cos(th), y, cz + sz * r * Math.sin(th));
        for (let i = 0; i < N; i++) {
          const t0 = (i / N) * Math.PI / 2, t1 = ((i + 1) / N) * Math.PI / 2, tm = (t0 + t1) / 2;
          const inward = V(-sx * Math.cos(tm), 0, -sz * Math.sin(tm));
          for (let k = 0; k < NROW; k++) {
            const ra = Math.max(0.8, k * RD), rb = (k + 1) * RD, ya = k ? treadY(k - 1) : y0, yb = treadY(k);
            nb.add(fq(P(ra, t0, yb), P(ra, t1, yb), P(rb, t1, yb), P(rb, t0, yb), V(0, 1, 0), Math.max(1, ((t1 - t0) * rb) / 0.5), 1, 0, 0), treadM);
            nb.add(fq(P(ra, t0, ya), P(ra, t1, ya), P(ra, t1, yb), P(ra, t0, yb), inward, 1, 1, 0, 0), riserM);
          }
          nb.add(fq(P(r1, t0, y1 - 0.2), P(r1, t1, y1 - 0.2), P(r1, t1, y1 + 6.5), P(r1, t0, y1 + 6.5), inward, 1, 1, 0, 0), wallM);
          nb.add(fq(P(r1 + 0.5, t0, y1 - 0.2), P(r1 + 0.5, t1, y1 - 0.2), P(r1 + 0.5, t1, y1 + 6.5), P(r1 + 0.5, t0, y1 + 6.5), inward.clone().negate(), 1, 1, 0, 0), wallM);
          const ri = r1 - 12, ro = r1 + 1.5;
          nb.add(fq(P(ri, t0, y1 + 6.5), P(ri, t1, y1 + 6.5), P(ro, t1, y1 + 6.5), P(ro, t0, y1 + 6.5), V(0, -1, 0), 1, 1, 0, 0), roofM);
          nb.add(fq(P(ri, t0, y1 + 7.2), P(ri, t1, y1 + 7.2), P(ro, t1, y1 + 7.2), P(ro, t0, y1 + 7.2), V(0, 1, 0), 1, 1, 0, 0), roofM);
          nb.add(fq(P(ri, t0, y1 + 6.5), P(ri, t1, y1 + 6.5), P(ri, t1, y1 + 7.2), P(ri, t0, y1 + 7.2), inward, 1, 1, 0, 0), roofM);
        }
        for (let k = 0; k < NROW; k++) { // fans along each row's arc, facing the corner point
          const rc = k * RD + 0.38 * RD; if (rc < 1.0) continue;
          const n = Math.floor((Math.PI / 2) * rc / 0.58);
          for (let i = 0; i < n; i++) {
            if (rnd() < 0.04) continue;
            const th = ((i + 0.5) / n) * (Math.PI / 2), p = P(rc, th, treadY(k));
            seatAt(seats, new THREE.Matrix4(), p.x, p.y, p.z, Math.atan2(-sx * Math.cos(th), -sz * Math.sin(th)), rnd, 999, 999);
          }
        }
        // a green front wall closing the corner at pitch level + a steel truss post at the fan's middle
        nb.add(boxGeo(V(cx - 0.3, 0, cz - 0.3), V(cx + 0.3, y0 + 0.05, cz + 0.3)), col("#0a7a3d"));
        const pm = P(r1 + 0.75, Math.PI / 4, 0);
        nb.add(boxGeo(V(pm.x - 0.25, y1, pm.z - 0.25), V(pm.x + 0.25, y1 + 6.6, pm.z + 0.25)), steel);
      }
    }
    for (const k of ["e", "w", "n", "s"] as const) this.fanStands[k] = new FanStand(G, this.seats[k]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 58, z = sz * 76;
      nb.add(boxGeo(V(x - 0.6, 0, z - 0.6), V(x + 0.6, 44, z + 0.6)), steel);
      nb.add(boxGeo(V(x - 4, 44, z - 0.4), V(x + 4, 48, z + 0.4)), steel, undefined);
      const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.5) });
      this.flood.push(fm);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.4), fm);
      face.position.set(x, 46, z); face.lookAt(0, 0, 0); face.translateZ(0.45); face.layers.set(NOINK);
      G.add(face);
    }
    // scoreboard above the north stand, facing the pitch, with a clock on top
    const [sx0, sy0, sz0] = SCOREBOARD;
    nb.add(boxGeo(V(sx0 - 9, sy0 - 4.6, sz0), V(sx0 + 9, sy0 + 4.6, sz0 + 1.2)), col("#262a3a"));
    for (const x of [-6, 6]) nb.add(boxGeo(V(x - 0.4, STAND.y0 + STAND.rise + 7, sz0 + 0.2), V(x + 0.4, sy0 - 4.6, sz0 + 0.9)), steel);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 8.2), new THREE.MeshBasicMaterial({ map: this.boardTex, color: new THREE.Color(1.1, 1.1, 1.1) }));
    face.position.set(sx0, sy0, sz0 - 0.02); face.rotation.y = Math.PI; face.layers.set(NOINK); G.add(face);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), new THREE.MeshBasicMaterial({ map: ctex("clockFace", 256, 256, (cg) => {
      cg.fillStyle = "#f4f1ea"; cg.beginPath(); cg.arc(128, 128, 124, 0, Math.PI * 2); cg.fill(); cg.strokeStyle = "#16161c"; cg.lineWidth = 10; cg.stroke();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; cg.lineWidth = k % 3 ? 4 : 9; cg.beginPath(); cg.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); cg.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); cg.stroke(); }
      cg.lineWidth = 9; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(128, 50); cg.stroke(); cg.lineWidth = 6; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(190, 150); cg.stroke();
      cg.fillStyle = "#d4161c"; cg.beginPath(); cg.arc(128, 128, 9, 0, Math.PI * 2); cg.fill();
    }) }));
    nb.add(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 32).rotateX(Math.PI / 2), col("#262a3a"), M4(sx0, sy0 + 6.6, sz0 + 0.5));
    clock.position.set(sx0, sy0 + 6.6, sz0 + 0.28); clock.rotation.y = Math.PI; clock.layers.set(NOINK); G.add(clock);
    // dugouts (east touchline benches under perspex) + benches
    const dg = col("#0a7a3d"), glass = col("#9fc8e8");
    for (const z0 of [-9, 4]) {
      b.add(boxGeo(V(-41.2, 0, z0), V(-40.8, 2.5, z0 + 6)), dg);
      b.add(boxGeo(V(-41.2, 2.5, z0), V(-38.6, 2.7, z0 + 6)), glass);
      for (const z of [z0, z0 + 6]) b.add(boxGeo(V(-41.2, 0, z - 0.1), V(-38.8, 2.5, z + 0.1)), glass);
      b.add(boxGeo(V(-40.8, 0.45, z0 + 0.3), V(-40.2, 0.55, z0 + 5.7)), col("#e8e4da"));
    }
    // fourth official's table + a technical-area line
    b.add(boxGeo(V(-40.0, 0, -1.2), V(-39.2, 0.75, 1.2)), col("#2a2d40")); b.add(boxGeo(V(-40.05, 0.75, -1.25), V(-39.15, 0.8, 1.25)), col("#e8ecf0"));
    // commentary booth on top of the west stand
    const [bx, by, bz] = BOOTH;
    b.add(boxGeo(V(bx - 3, STAND.y0 + STAND.rise - 0.2, bz - 3.6), V(bx + 3, by, bz + 3.6)), col("#3a3f5c"));
    for (const s of [-1, 1]) b.add(boxGeo(V(bx - 2.6, by, bz + s * 3.4 - 0.12), V(bx + 2.2, by + 3.6, bz + s * 3.4 + 0.12)), col("#2a3a72"));
    b.add(boxGeo(V(bx - 2.8, by + 3.6, bz - 3.6), V(bx + 2.6, by + 3.9, bz + 3.6)), roofM);
    b.add(boxGeo(V(bx + 1.0, by, bz - 3.3), V(bx + 1.8, by + 1.05, bz + 3.3)), col("#8a5a34"));
    // outside: the cladding ring, a roof deck, rim flags, concourse, veld, panorama
    const ringH = STAND.y0 + STAND.rise + 7.8, ea = 100, eb = 127;
    const ringGeo = new THREE.CylinderGeometry(1, 1, ringH, 128, 1, true).translate(0, ringH / 2, 0);
    const rp = ringGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) { rp.setX(i, rp.getX(i) * ea); rp.setZ(i, rp.getZ(i) * eb); }
    const ruv = ringGeo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < ruv.count; i++) ruv.setX(i, ruv.getX(i) * 12);
    ringGeo.computeVertexNormals();
    const clad = lam("claddingM", () => ({ map: claddingTex(), side: THREE.DoubleSide }));
    nb.add(ringGeo, clad);
    const deck = new THREE.RingGeometry(1, 1, 128, 1).rotateX(-Math.PI / 2);
    const dp = deck.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dp.count; i++) {
      const x = dp.getX(i), z = dp.getZ(i), a = Math.atan2(z, x), outer = i >= dp.count / 2;
      dp.setXYZ(i, Math.cos(a) * (outer ? ea : 62), ringH - (outer ? 0 : 1.2), Math.sin(a) * (outer ? eb : 80));
    }
    deck.computeVertexNormals();
    nb.add(deck, lam("deckM", () => ({ color: "#d9dde6", side: THREE.DoubleSide })));
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + 0.1, x = Math.cos(a) * (ea - 2), z = Math.sin(a) * (eb - 2);
      this.flags.push(new Flag(G, nb, (["RSA", "RSA", "ESP", "NED", "BRA", "GER", "JPN", "URU"] as FlagCode[])[k % 8], x, z, 9, 3.2, -a + Math.PI / 2, ringH));
    }
    const asphalt = lam("asphaltM", () => ({ map: asphaltHD() }));
    { // car-park asphalt with a hole where the pitch sheet lies (no z-fighting from the air)
      const fq = (x0: number, x1: number, z0: number, z1: number) => nb.add(flat(x0, x1, z0, z1, -0.03, (x1 - x0) / 8, (z1 - z0) / 8, (x0 + 150) / 8, (170 - z1) / 8), asphalt);
      const px = ext - 0.5, pz = ext + 17.5;
      fq(-150, 150, pz, 170); fq(-150, 150, -170, -pz); fq(-150, -px, -pz, pz); fq(px, 150, -pz, pz);
    }
    buildCity(G, nb, this.flags, { asphalt: [150, 170], ring: [ea, eb] });
    const pano = new THREE.Mesh(new THREE.CylinderGeometry(1250, 1250, 600, 96, 1, true).translate(0, 285, 0),
      new THREE.MeshBasicMaterial({ map: highveldPano(), side: THREE.BackSide, alphaTest: 0.5, fog: false }));
    (pano.material as THREE.MeshBasicMaterial).map!.repeat.set(-1, 1);
    pano.layers.set(NOINK); pano.frustumCulled = false; pano.position.y = -170; G.add(pano);
    b.build(G);
    nb.build(G, false);
  }

  // ---------------------------------------------------------------- supermarket (clinic slot)
  private buildMarket(G: THREE.Group) {
    const b = new Batch();
    b.add(flat(-9, 9, -6, 9, 0, 18 / 2.5, 15 / 2.5), lam("marketFloor", () => ({ map: marketFloor() })));
    const wallC = col("#f1ece0");
    b.add(quad(V(-9, 0, -6), V(9, 0, -6), V(9, 4.2, -6), V(-9, 4.2, -6)), wallC);
    b.add(quad(V(-9, 0, 9), V(-9, 0, -6), V(-9, 4.2, -6), V(-9, 4.2, 9)), wallC);
    b.add(quad(V(9, 0, -6), V(9, 0, 9), V(9, 4.2, 9), V(9, 4.2, -6)), wallC);
    b.add(boxGeo(V(-9, 0, -6), V(9, 0.22, -5.9)), col("#0f7c80")); // skirting
    b.add(boxGeo(V(-9, 3.2, -6), V(9, 3.6, -5.92)), col("#0f7c80"));
    // ceiling + fluorescent panels
    b.add(quad(V(-9, 4.2, -6), V(9, 4.2, -6), V(9, 4.2, 9), V(-9, 4.2, 9), 18 / 1.2, 15 / 1.2), lam("marketCeil", () => ({ map: ctex("marketCeil", 128, 128, (cg) => { cg.fillStyle = "#ecebe6"; cg.fillRect(0, 0, 128, 128); cg.strokeStyle = "#b9b8b2"; cg.lineWidth = 4; cg.strokeRect(0, 0, 128, 128); }) })));
    const fl = glowM(2.2, 2.2, 2.1);
    for (let x = -7; x <= 7; x += 3.5) for (let z = -4; z <= 7; z += 3.6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), fl); m.rotation.x = Math.PI / 2; m.position.set(x, 4.18, z); m.layers.set(NOINK); G.add(m); }
    // shelving: three aisles of double-sided units running along z
    const unit = (x: number, z0: number, z1: number, seed: number) => {
      const d = 0.9, h = 2.1, len = z1 - z0;
      b.add(boxGeo(V(x - d / 2, 0, z0), V(x + d / 2, 0.15, z1)), col("#7d848c"));
      b.add(boxGeo(V(x - 0.05, 0, z0), V(x + 0.05, h, z1)), col("#b9bcc4"));
      b.add(boxGeo(V(x - d / 2, h, z0), V(x + d / 2, h + 0.06, z1)), col("#9aa0aa"));
      for (const sd of [-1, 1]) {
        const xf = x + sd * 0.06, sm = lam(`shelf${seed}${sd}`, () => ({ map: shelfHD(`shelf${seed}${sd}`, seed * 2 + (sd > 0 ? 1 : 0)) }));
        b.add(sd > 0 ? quad(V(xf, 0.1, z1), V(xf, 0.1, z0), V(xf, h, z0), V(xf, h, z1), len / 2, 1) : quad(V(xf, 0.1, z0), V(xf, 0.1, z1), V(xf, h, z1), V(xf, h, z0), len / 2, 1), sm);
        for (let k = 0; k < 4; k++) b.add(boxGeo(V(Math.min(x, x + sd * d / 2), 0.33 + k * 0.52, z0), V(Math.max(x, x + sd * d / 2), 0.37 + k * 0.52, z1)), col("#c9ccd2"));
      }
      b.add(boxGeo(V(x - d / 2, 0, z0 - 0.05), V(x + d / 2, h, z0)), col("#0f7c80")); // end cap
    };
    unit(-5.2, -4.5, 3.5, 1); unit(-1.6, -4.5, 1.2, 2); unit(5.4, -4.5, 3.5, 3);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: aisleSign(), side: THREE.DoubleSide }));
    sign.position.set(1.9, 3.3, -1.0); G.add(sign);
    b.add(cyl(0.01, 0.01, 0.5, 4), col("#5d6476"), M4(1.0, 3.7, -1.0)); b.add(cyl(0.01, 0.01, 0.5, 4), col("#5d6476"), M4(2.8, 3.7, -1.0));
    // the bargain bin: a wire cage of cheap balls, price card on a stick
    const bx = 1.9, bz = 0.6;
    const cage = new THREE.MeshLambertMaterial({ map: ctex("wire", 256, 256, (wg) => { wg.clearRect(0, 0, 256, 256); wg.strokeStyle = "#c9ccd2"; wg.lineWidth = 8; for (let i = 0; i <= 256; i += 32) { wg.beginPath(); wg.moveTo(i, 0); wg.lineTo(i, 256); wg.stroke(); wg.beginPath(); wg.moveTo(0, i); wg.lineTo(256, i); wg.stroke(); } }), alphaTest: 0.5, side: THREE.DoubleSide });
    twoTone(cage);
    const bw = 1.2, bd = 0.9, bh = 0.85;
    for (const [a, c2] of [[V(bx - bw / 2, 0.1, bz + bd / 2), V(bx + bw / 2, 0.1, bz + bd / 2)], [V(bx + bw / 2, 0.1, bz - bd / 2), V(bx - bw / 2, 0.1, bz - bd / 2)]] as const) b.add(quad(a, c2, V(c2.x, bh, c2.z), V(a.x, bh, a.z), 4, 3), cage);
    for (const [a, c2] of [[V(bx - bw / 2, 0.1, bz - bd / 2), V(bx - bw / 2, 0.1, bz + bd / 2)], [V(bx + bw / 2, 0.1, bz + bd / 2), V(bx + bw / 2, 0.1, bz - bd / 2)]] as const) b.add(quad(a, c2, V(c2.x, bh, c2.z), V(a.x, bh, a.z), 3, 3), cage);
    b.add(boxGeo(V(bx - bw / 2, 0, bz - bd / 2), V(bx + bw / 2, 0.12, bz + bd / 2)), col("#7d848c"));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(cyl(0.02, 0.02, bh, 6), col("#9aa0aa"), M4(bx + x * bw / 2, 0, bz + z * bd / 2));
    const cheap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 20, 14), twoTone(new THREE.MeshLambertMaterial({ map: ballTexture("cheap") })), 40);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < 40; i++) {
      const x = bx + ((i * 37) % 11 / 10 - 0.5) * (bw - 0.25), z = bz + ((i * 53) % 9 / 8 - 0.5) * (bd - 0.25), y = 0.24 + Math.floor(i / 12) * 0.19 + ((i * 7) % 5) * 0.02;
      mtx.compose(V(x, Math.min(y, bh - 0.02), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, i * 3)), V(1, 0.92, 1));
      cheap.setMatrixAt(i, mtx);
    }
    cheap.castShadow = true; G.add(cheap);
    b.add(cyl(0.015, 0.015, 1.5, 6), col("#9aa0aa"), M4(bx + bw / 2 - 0.05, 0, bz - bd / 2 + 0.05));
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), new THREE.MeshBasicMaterial({ map: priceCard(), side: THREE.DoubleSide }));
    card.position.set(bx + bw / 2 - 0.05, 1.62, bz - bd / 2 + 0.07); card.rotation.y = -0.25; G.add(card);
    // a trolley
    const steel = col("#aab2bc");
    b.add(boxGeo(V(-0.4, 0.45, 4.6), V(0.4, 0.5, 5.6)), steel);
    for (const [x, z] of [[-0.35, 4.65], [0.35, 4.65], [-0.35, 5.55], [0.35, 5.55]]) { b.add(cyl(0.02, 0.02, 0.45, 6), steel, M4(x, 0.08, z)); b.add(cyl(0.06, 0.06, 0.05, 10), col("#22242e"), M4(x, 0.02, z)); }
    b.add(quad(V(-0.4, 0.5, 4.6), V(0.4, 0.5, 4.6), V(0.42, 1.0, 4.55), V(-0.42, 1.0, 4.55), 3, 2), cage);
    b.add(quad(V(0.4, 0.5, 5.6), V(-0.4, 0.5, 5.6), V(-0.42, 1.0, 5.65), V(0.42, 1.0, 5.65), 3, 2), cage);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6).rotateZ(Math.PI / 2), col("#d4161c"), M4(0, 1.1, 5.75));
    // checkout at the back
    b.add(boxGeo(V(-8.2, 0, -5.2), V(-6.2, 0.95, -4.4)), col("#0f7c80")); b.add(boxGeo(V(-8.25, 0.95, -5.25), V(-6.15, 1.0, -4.35)), col("#e8ecf0"));
    b.build(G);
    this.marketBall = ballMesh("jab", 0.11, 20); G.add(this.marketBall);
  }

  // ---------------------------------------------------------------- studio (stage slot)
  private buildStudio(G: THREE.Group) {
    const b = new Batch();
    const fl = lam("studioFloor", () => ({ map: stageFloorHD() }));
    b.add(flat(-20, 20, -14, 14, 0, 10, 7), fl);
    // curved cyclorama behind (unlit)
    const cyc = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 18, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9).translate(0, 9, 0),
      new THREE.MeshBasicMaterial({ map: studioBack(), side: THREE.BackSide, color: new THREE.Color(1, 1, 1) }));
    cyc.layers.set(NOINK); G.add(cyc);
    // turntable plinth with a glowing rim
    b.add(cyl(1.35, 1.5, 0.5, 64), col("#1d2240"));
    b.add(cyl(1.25, 1.3, 0.06, 64), col("#2b3260"), M4(0, 0.5, 0));
    this.plinthGlow = glowM(0.6, 1.8, 3.2);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.31, 0.03, 8, 96).rotateX(Math.PI / 2), this.plinthGlow);
    rim.position.y = 0.53; rim.layers.set(NOINK); G.add(rim);
    // light stands either side (emissive heads)
    for (const sx of [-1, 1]) {
      b.add(cyl(0.04, 0.04, 3.6, 8), col("#3a3f5c"), M4(sx * 5.5, 0, -2.5));
      b.add(boxGeo(V(-0.45, 0, -0.3), V(0.45, 0.6, 0.3)), col("#22242e"), M4(sx * 5.5, 3.6, -2.5, sx * 0.6));
      const h = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), glowM(3, 2.9, 2.6)); h.position.set(sx * 5.5 - sx * 0.25, 3.9, -2.2); h.rotation.y = -sx * 0.9; h.layers.set(NOINK); G.add(h);
    }
    b.build(G);
    // the blueprint card (shot 6 "on paper")
    this.blueprint = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.24), new THREE.MeshBasicMaterial({ map: blueprint(), transparent: true, opacity: 1, side: THREE.DoubleSide }));
    this.blueprint.position.set(0, 2.2, -3.2); this.blueprint.visible = false; this.blueprint.layers.set(NOINK); G.add(this.blueprint);
    // hero balls (radius 0.75 m) above the plinth
    const hero = { jab: new PanelBall("jab"), gold: new PanelBall("gold"), classic: new PanelBall("classic"), six: new PanelBall("six") };
    this.heroRoot.position.set(0, 1.55, 0); G.add(this.heroRoot);
    for (const k of Object.keys(hero) as (keyof typeof hero)[]) { hero[k].group.scale.setScalar(0.75); hero[k].group.visible = false; this.heroRoot.add(hero[k].group); }
    return hero;
  }

  // ---------------------------------------------------------------- wind-tunnel lab (press slot)
  private buildLab(G: THREE.Group) {
    const b = new Batch();
    b.add(flat(-14, 14, -7, 19, 0, 28 / 3, 26 / 3), lam("labFloor", () => ({ map: boardsHD("labFloor", "#5a6270") })));
    const wall = lam("labWall", () => ({ map: labWall() }));
    b.add(quad(V(-14, 0, -7), V(14, 0, -7), V(14, 7, -7), V(-14, 7, -7), 28 / 4, 7 / 4), wall);
    b.add(quad(V(-14, 0, 19), V(-14, 0, -7), V(-14, 7, -7), V(-14, 7, 19), 26 / 4, 7 / 4), wall);
    b.add(quad(V(14, 0, -7), V(14, 0, 19), V(14, 7, 19), V(14, 7, -7), 26 / 4, 7 / 4), wall);
    b.add(quad(V(14, 0, 19), V(-14, 0, 19), V(-14, 7, 19), V(14, 7, 19), 28 / 4, 7 / 4), wall);
    // the roof: a ribbed metal ceiling (facing down), steel roof trusses, a big air duct, cable trays and light rows
    b.add(quad(V(-14, 7, -7), V(14, 7, -7), V(14, 7, 19), V(-14, 7, 19), 28 / 2, 26 / 2), lam("labCeil", () => ({ map: ctex("labCeil", 256, 256, (cg) => {
      cg.fillStyle = "#b9c0c9"; cg.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 32) { cg.fillStyle = "#cfd5dc"; cg.fillRect(x, 0, 12, 256); cg.fillStyle = "#9aa2ad"; cg.fillRect(x + 12, 0, 4, 256); }
    }) })));
    const truss = col("#4a5266");
    for (let z = -5; z <= 18; z += 4) {
      b.add(boxGeo(V(-14, 6.55, z - 0.15), V(14, 6.85, z + 0.15)), truss);
      b.add(boxGeo(V(-14, 5.75, z - 0.12), V(14, 5.95, z + 0.12)), truss);
      for (let x = -13; x <= 13; x += 2) { const dir = ((x + 13) / 2) % 2 ? 1 : -1; const gq = new THREE.BoxGeometry(0.1, 1.15, 0.1).rotateZ(dir * 0.75); b.add(gq, truss, M4(x, 6.25, z)); }
    }
    const duct = new THREE.CylinderGeometry(0.55, 0.55, 26, 20, 1, true).rotateX(Math.PI / 2);
    b.add(duct, lam("ductM", () => ({ color: "#c9cfd8", side: THREE.DoubleSide })), M4(-12.6, 5.0, 6));
    for (let z = -6; z <= 18; z += 3) b.add(new THREE.TorusGeometry(0.57, 0.04, 6, 20), col("#8a929e"), M4(-12.6, 5.0, z));
    b.add(boxGeo(V(-14, 5.55, 6.8), V(14, 5.62, 7.4)), col("#7d848c")); // cable tray
    const ceilL = glowM(2.0, 2.05, 2.1);
    for (let x = -10; x <= 10; x += 5) for (const z of [1.5, 8.5, 15]) {
      b.add(boxGeo(V(x - 1.3, 5.45, z - 0.28), V(x + 1.3, 5.6, z + 0.28)), col("#5d6476"));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.4), ceilL); m.rotation.x = Math.PI / 2; m.position.set(x, 5.44, z); m.layers.set(NOINK); G.add(m);
      for (const sx of [-1, 1]) b.add(boxGeo(V(x + sx * 1.0 - 0.01, 5.6, z - 0.01), V(x + sx * 1.0 + 0.01, 5.95, z + 0.01)), truss);
    }
    // fire exit sign over a door in the right wall, a clock
    b.add(boxGeo(V(13.9, 0, 12), V(14, 2.4, 13.6)), col("#3a3f5c"));
    const ex = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), new THREE.MeshBasicMaterial({ map: ctex("exitSign", 256, 86, (eg) => { eg.fillStyle = "#1f9a52"; eg.fillRect(0, 0, 256, 86); eg.fillStyle = "#ffffff"; eg.font = "900 52px Inter, DejaVu Sans, sans-serif"; eg.textAlign = "center"; eg.textBaseline = "middle"; eg.fillText("EXIT", 128, 46); }) }));
    ex.position.set(13.95, 2.75, 12.8); ex.rotation.y = -Math.PI / 2; ex.layers.set(NOINK); G.add(ex);
    // tunnel: contraction cone (x -10..-3.2), glass test section (-3.2..3.2, 2.6 square, centre y 1.9), diffuser, fan
    const tube = col("#d8dde4"), dk = col("#5d6476"), yc = 1.9, hs = 1.3;
    const cone = (x0: number, x1: number, r0: number, r1: number) => b.add(new THREE.CylinderGeometry(r1, r0, x1 - x0, 48, 1, true).rotateZ(-Math.PI / 2), lam("tubeIn", () => ({ color: "#c9cfd8", side: THREE.DoubleSide })), M4((x0 + x1) / 2, yc, 0));
    cone(-11, -3.2, 2.8, hs * 1.1); cone(3.2, 11, hs * 1.1, 2.4);
    for (const x of [-11, -7, -3.25, 3.25, 7, 11]) b.add(new THREE.TorusGeometry(x === -11 ? 2.8 : x === 11 ? 2.4 : x < 0 ? (x === -7 ? 2.05 : hs * 1.12) : (x === 7 ? 1.9 : hs * 1.12), 0.08, 8, 48).rotateY(Math.PI / 2), dk, M4(x, yc, 0));
    for (const x of [-9, 9]) { b.add(boxGeo(V(x - 0.25, 0, -0.25), V(x + 0.25, yc - 1.9, 0.25)), dk); } // supports
    // test-section frame + dark inner walls (so the smoke reads), glass front (toward +z)
    b.add(boxGeo(V(-3.2, yc - hs - 0.12, -hs), V(3.2, yc - hs, hs)), col("#1b2030"));
    b.add(boxGeo(V(-3.2, yc + hs, -hs), V(3.2, yc + hs + 0.12, hs)), col("#2a3040"));
    b.add(quad(V(-3.2, yc - hs, -hs), V(3.2, yc - hs, -hs), V(3.2, yc + hs, -hs), V(-3.2, yc + hs, -hs)), lam("tsBack", () => ({ map: ctex("tsBack", 512, 256, (tg) => { tg.fillStyle = "#101626"; tg.fillRect(0, 0, 512, 256); tg.strokeStyle = "rgba(120,170,255,0.25)"; tg.lineWidth = 2; for (let x = 0; x < 512; x += 32) { tg.beginPath(); tg.moveTo(x, 0); tg.lineTo(x, 256); tg.stroke(); } for (let y = 0; y < 256; y += 32) { tg.beginPath(); tg.moveTo(0, y); tg.lineTo(512, y); tg.stroke(); } }) })));
    b.add(quad(V(-3.2, yc - hs, -hs), V(-3.2, yc - hs, hs), V(3.2, yc - hs, hs), V(3.2, yc - hs, -hs)), col("#141a2a"));
    for (const x of [-3.2, -2.05, 2.05, 3.2]) b.add(boxGeo(V(x - 0.06, yc - hs, hs - 0.05), V(x + 0.06, yc + hs, hs + 0.05)), dk);
    for (const y of [yc - hs, yc + hs]) b.add(boxGeo(V(-3.2, y - 0.06, hs - 0.05), V(3.2, y + 0.06, hs + 0.05)), dk);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2 * hs), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.8, 1.0), transparent: true, opacity: 0.08, depthWrite: false }));
    glass.position.set(0, yc, hs); glass.layers.set(NOINK); G.add(glass);
    // smoke rake: a comb of nozzles at the entry
    b.add(boxGeo(V(-3.05, yc - hs + 0.05, -0.04), V(-2.95, yc + hs - 0.05, 0.04)), col("#9aa3ad"));
    for (let i = -5; i <= 5; i++) b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6).rotateZ(Math.PI / 2), col("#e8ecf0"), M4(-2.88, yc + i * 0.2, 0));
    // sting holding the ball from behind
    b.add(new THREE.CylinderGeometry(0.03, 0.05, 2.4, 10).rotateZ(Math.PI / 2), col("#7d848c"), M4(1.4, yc, 0));
    b.add(boxGeo(V(2.5, yc - hs, -0.08), V(2.62, yc, 0.08)), col("#7d848c"));
    // fan housing + blades (blades rotate per frame)
    b.add(new THREE.CylinderGeometry(2.45, 2.45, 0.8, 48, 1, true).rotateZ(Math.PI / 2), col("#3a3f5c"), M4(11.4, yc, 0));
    this.fan = new THREE.Group(); this.fan.position.set(11.3, yc, 0);
    for (let k = 0; k < 6; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.45).translate(0, 1.15, 0), col("#9aa3ad")); bl.rotation.x = (k / 6) * Math.PI * 2; bl.rotation.y = 0.35; this.fan.add(bl); }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), col("#5d6476")); this.fan.add(hub); G.add(this.fan);
    // control desk with monitors along the left wall, screens toward the room (+x)
    b.add(boxGeo(V(-10.4, 0, -2.5), V(-9.4, 0.85, 3.5)), col("#3a3f5c")); b.add(boxGeo(V(-10.5, 0.85, -2.6), V(-9.3, 0.92, 3.6)), col("#d8dde4"));
    for (const [z, k] of [[-1.4, 0], [0.5, 1], [2.4, 0]] as const) {
      b.add(boxGeo(V(-10.3, 0.95, z - 0.85), V(-10.2, 2.0, z + 0.85)), col("#22242e"));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.95), new THREE.MeshBasicMaterial({ map: monitorTex(k), color: new THREE.Color(1.3, 1.3, 1.3) }));
      scr.position.set(-10.18, 1.475, z); scr.rotation.y = Math.PI / 2; scr.layers.set(NOINK); G.add(scr);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.25), new THREE.MeshBasicMaterial({ map: labSign() }));
    sign.position.set(0, 4.9, -6.96); G.add(sign);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), lam("rocketPosterM", () => ({ map: rocketPoster() })));
    poster.position.set(-9.5, 2.6, -6.95); G.add(poster);
    const poster2 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), lam("rocketPosterM", () => ({ map: rocketPoster() })));
    poster2.position.set(9.5, 2.6, -6.95); G.add(poster2);
    // a whiteboard of formulas
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), new THREE.MeshBasicMaterial({ map: ctex("whiteboard", 1024, 480, (wg) => {
      wg.fillStyle = "#f6f7f8"; wg.fillRect(0, 0, 1024, 480); wg.strokeStyle = "#9aa3ad"; wg.lineWidth = 12; wg.strokeRect(6, 6, 1012, 468);
      wg.fillStyle = "#1b3f9e"; wg.font = "italic 700 56px DejaVu Serif, serif"; wg.fillText("F = ½ ρ v² C A", 60, 120); wg.fillText("Re = ρ v d / μ", 60, 230);
      wg.fillStyle = "#d4161c"; wg.fillText("v ≈ 72–80 km/h  ?!", 60, 350); wg.strokeStyle = "#d4161c"; wg.lineWidth = 6; wg.beginPath(); wg.ellipse(330, 340, 300, 60, 0, 0, Math.PI * 2); wg.stroke();
      wg.strokeStyle = "#16161c"; wg.lineWidth = 5; wg.beginPath(); wg.moveTo(700, 380); wg.lineTo(700, 120); wg.moveTo(700, 380); wg.lineTo(980, 380); wg.stroke();
      wg.strokeStyle = "#1f8a4a"; wg.beginPath(); for (let x = 0; x < 270; x += 4) wg.lineTo(705 + x, 160 + 200 / (1 + Math.exp(-(x - 140) / 18))); wg.stroke();
    }), color: new THREE.Color(1.05, 1.05, 1.05) }));
    wb.position.set(-6, 2.4, -6.95); G.add(wb);
    b.build(G);
    // the ball in the test section (classic or 2010)
    this.labBall = new THREE.Group(); this.labBall.position.set(0, yc, 0); G.add(this.labBall);
    this.labBalls = { classic: ballMesh("classic", 0.42, 32), jab: ballMesh("jab", 0.42, 32) };
    this.labBall.add(this.labBalls.classic, this.labBalls.jab);
  }

  // ---------------------------------------------------------------- per-frame state
  setBoard(s: BoardState) {
    const key = JSON.stringify(s);
    if (key === this.boardKey) return;
    this.boardKey = key;
    drawBoard2010(this.boardCv.getContext("2d")!, s);
    this.boardTex.needsUpdate = true;
  }
  setCrowd(kinds: Record<"e" | "w" | "n" | "s", Crowd10>, up: Record<"e" | "w" | "n" | "s", boolean>, t: number, hole = false) {
    for (const k of ["e", "w", "n", "s"] as const) this.fanStands[k].set(kinds[k], up[k], t, hole && k === "n");
  }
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
  setBallKind(k: BallKind) { this.ball.material = ballMaterial(k); }
}
