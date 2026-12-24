// The flat 2D cast in the 3D sets: each person is a camera-facing card built from the layers that
// pointing-short/chars/make_pointing.py draws with the Ricks skill's make_characters.py (body pose + face + hat).
// The face layer is swapped per frame (reactions, talk frames, blinks), so every card slot owns a canvas that is
// recomposed only when its (who, pose, face) key changes. Cards live on the NOINK layer (no world ink on them).
//
// Shadows, after the Rick's Clips sunlit shots (research P071/P178): every person throws a soft silhouette shadow and
// stands in a soft blue-grey contact pool.
//   - The card itself faces the camera, so a side sun would see it edge-on and throw a thin line. Each slot therefore
//     has an invisible twin (colorWrite off) that turns to face the SUN and casts the shadow instead: the silhouette
//     always lands whole on the floor and on any wall behind. Set cards.sun to the light's direction every frame
//     (cards.sun = null: the visible card casts, right for a key light near the camera).
//   - The pool is a soft ellipse under the soles, pushed a little the way the shadow falls; it is what makes a flat
//     card sit on the ground in a close shot, where the cast shadow may be out of frame.
import * as THREE from "three";
import { MAN } from "./sprites";
import { NOINK } from "../whitedeath/ink";

/** the 1000 px base canvas is CARD_H metres tall: a regular adult is ~1.77 m to the top of the head (757 px above
 *  the soles) and about three head widths tall, head ~0.6 m wide, Rick's proportions */
export const CARD_H = 2.34, FEET = 0.955, BASE_W = 800, BASE_H = 1000;
const CW = 1200, CH = 1500, K = CW / BASE_W; // slot canvas: 1.5 x base

const imgs = new Map<string, HTMLImageElement>();
let loading: Promise<void> | null = null;
/** preload every layer PNG (base = URL prefix of public/pointing/chars/, e.g. staticFile("pointing/chars/")) */
export const loadCards = (base: string) => (loading ??= Promise.all(Object.entries(MAN).flatMap(([id, e]) => {
  const names = [...Object.keys(e.bodies).map((p) => `${id}_body_${p}`), ...e.faces.map((f) => `${id}_face_${f}`), ...(e.hat ? [`${id}_hat`] : [])];
  return names.map((n) => new Promise<void>((res) => { const im = new Image(); im.onload = () => { imgs.set(n, im); res(); }; im.onerror = () => { console.warn("missing", n); res(); }; im.src = `${base}${n}.png`; }));
})).then(() => undefined));

/** a person on stage. x/y/z world metres (feet), s scale, flip = mirror (faces the other way), roll = tilt (rad),
 *  sq = vertical squash/stretch, hop = extra lift (m), shadow = casts a shadow (default true) */
export type Put = { who: string; pose: string; face: string; p: [number, number, number]; s?: number; flip?: boolean; roll?: number; sq?: number; hop?: number; shadow?: boolean;
  /** contact pool under the feet (default true; false for someone in the air or behind glass) */ pool?: boolean;
  /** rage flush 0..1: the white head fills with purple from the chin up (1 = the whole head) */ flush?: number };
type Slot = { g: THREE.Group; m: THREE.Mesh; twin: THREE.Mesh; pool: THREE.Mesh; mat: THREE.MeshBasicMaterial; dm: THREE.MeshDepthMaterial; cv: HTMLCanvasElement; tex: THREE.CanvasTexture; key: string };

/** a soft round pool: dark centre fading out (alpha), drawn once */
let POOL_TEX: THREE.CanvasTexture | null = null;
const poolTex = () => POOL_TEX ?? (POOL_TEX = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of [[0, 1], [0.35, 0.82], [0.6, 0.42], [0.8, 0.14], [1, 0]] as const) gr.addColorStop(t, `rgba(255,255,255,${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
})());

/** pick a face that exists for this person (falls back to a similar one) */
export const faceOf = (who: string, face: string) => {
  const e = MAN[who]; if (!e) return face; if (e.faces.includes(face)) return face;
  const alt: Record<string, string[]> = { yell: ["scream", "wow", "oh"], scream: ["yell", "wow", "oh"], nervous: ["stunned", "oh"], smirk: ["content", "unimpressed"],
    giggle: ["laugh", "content"], laugh: ["giggle", "big_laugh", "content"], big_laugh: ["laugh", "giggle", "content"], bored: ["unimpressed", "content"], unimpressed: ["bored", "content"],
    stunned: ["oh", "wow"], wow: ["oh", "stunned"], oh: ["wow", "stunned"], content: ["giggle", "laugh", "oh"], suspicious: ["unimpressed", "bored"], blissful: ["content"], lol: ["laugh", "big_laugh"] };
  for (const a of alt[face] ?? []) if (e.faces.includes(a)) return a;
  return e.faces[0];
};
export const poseOf = (who: string, pose: string) => { const e = MAN[who]; if (!e || e.bodies[pose]) return pose; if (pose.startsWith("seat_") && e.bodies.seat_rest) return "seat_rest"; return e.bodies.rest ? "rest" : Object.keys(e.bodies)[0]; };

/** head centre (card-local metres from the feet, before scale) and head radius, for framing + QA */
export const headLocal = (who: string, pose: string) => {
  const e = MAN[who], b = e?.bodies[poseOf(who, pose)];
  if (!e || !b) return { x: 0, y: 1.5, r: 0.26 };
  return { x: ((b.hx - BASE_W / 2) / BASE_H) * CARD_H, y: ((FEET * BASE_H - b.hy) / BASE_H) * CARD_H, r: ((e.head.w / 1.9) / 2 / BASE_H) * CARD_H };
};

export class Cards {
  root = new THREE.Group(); private pool: Slot[] = [];
  /** the card plane, moved so its origin is at the soles (FEET of the way down the canvas) */
  private geo = new THREE.PlaneGeometry(CARD_H * (BASE_W / BASE_H), CARD_H).translate(0, CARD_H * (FEET - 0.5), 0);
  tint = new THREE.Color("#ffffff");
  /** direction the sun's light travels (light position -> target), or null: the visible card casts its own shadow */
  sun: THREE.Vector3 | null = null;
  /** contact pool colour and strength (0 = off) */
  poolCol = new THREE.Color("#1a2033"); poolAlpha = 0.5;
  private poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private slot(i: number) {
    while (this.pool.length <= i) {
      const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: false, toneMapped: true });
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
      const m = new THREE.Mesh(this.geo, mat); m.customDepthMaterial = dm; m.castShadow = true; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 2; m.frustumCulled = false; m.userData.card = true;
      // three copies the casting mesh's own map + alphaTest onto its depth material, so the twin carries the card's
      // texture (never drawn: colorWrite off) to cut its shadow to the body's exact shape
      const twinMat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
      const twin = new THREE.Mesh(this.geo, twinMat); twin.customDepthMaterial = dm; twin.castShadow = true; twin.receiveShadow = false; twin.layers.set(NOINK); twin.frustumCulled = false; twin.renderOrder = -5;
      const pm = new THREE.MeshBasicMaterial({ map: poolTex(), color: this.poolCol, transparent: true, opacity: this.poolAlpha, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const pool = new THREE.Mesh(this.poolGeo, pm); pool.layers.set(NOINK); pool.renderOrder = 1; pool.frustumCulled = false; pool.castShadow = false; pool.receiveShadow = false;
      const g = new THREE.Group(); g.add(m, twin, pool); this.root.add(g);
      this.pool.push({ g, m, twin, pool, mat, dm, cv, tex, key: "" });
    }
    return this.pool[i];
  }
  private compose(S: Slot, who: string, pose: string, face: string, flush = 0) {
    const fl = Math.round(Math.max(0, Math.min(1, flush)) * 24) / 24;
    const key = `${who}|${pose}|${face}|${fl}`; if (S.key === key) return; S.key = key;
    const e = MAN[who], g = S.cv.getContext("2d")!; g.clearRect(0, 0, CW, CH); if (!e) return;
    const b = e.bodies[pose], body = imgs.get(`${who}_body_${pose}`); if (!b || !body) return;
    g.drawImage(body, 0, 0, CW, CH);
    if (fl > 0) this.flushHead(g, b.hx * K, b.hy * K, fl);
    const ox = (b.hx - e.head.hx) * K, oy = (b.hy - e.head.hy) * K, fw = e.head.w * K, fh = e.head.h * K;
    const f = imgs.get(`${who}_face_${face}`); if (f) g.drawImage(f, ox, oy, fw, fh);
    const h = imgs.get(`${who}_hat`); if (h) g.drawImage(h, ox, oy, fw, fh);
    // a hand in front of the face (facepalm, fixing the cap, chin): drawn last
    S.tex.needsUpdate = true;
  }
  /** rage: tint the light skin of the head toward purple (a multiply, so the head's shading stays), filled from the
   *  chin up to a level with a soft edge; the face, hat and ink outline stay as drawn */
  private flushHead(g: CanvasRenderingContext2D, cx: number, cy: number, level: number) {
    const rx = 215, ry = 225, x0 = Math.round(cx - rx), y0 = Math.round(cy - ry), w = 2 * rx, h = 2 * ry;
    const im = g.getImageData(x0, y0, w, h), d = im.data;
    const P = [150, 74, 214], bot = cy + 175, top = cy - 110, lv = bot - (bot - top) * level, soft = 46;
    for (let y = 0; y < h; y++) {
      const Y = y0 + y; if (Y > cy + 185) break; let a = (Y - lv) / soft + 0.5; a = a <= 0 ? 0 : a >= 1 ? 1 : a * a * (3 - 2 * a); if (!a) continue;
      a *= Math.min(1, level * 3); // fades in as the fill starts
      for (let x = 0; x < w; x++) {
        const dx = (x0 + x - cx) / rx, dy = (Y - cy) / ry; if (dx * dx + dy * dy > 1) continue;
        const i = (y * w + x) * 4; if (d[i + 3] < 8) continue; const r = d[i], gg = d[i + 1], bb = d[i + 2];
        const lo = Math.min(r, gg, bb), hi = Math.max(r, gg, bb); if (lo < 120 || hi - lo > 40) continue; // only the white skin
        const k = a * Math.min(1, (lo - 120) / 40);
        d[i] = r + (r * P[0] / 255 - r) * k; d[i + 1] = gg + (gg * P[1] / 255 - gg) * k; d[i + 2] = bb + (bb * P[2] / 255 - bb) * k;
      }
    }
    g.putImageData(im, x0, y0);
  }
  sync(list: Put[], cam: THREE.Camera) {
    list.forEach((u, i) => {
      const S = this.slot(i), pose = poseOf(u.who, u.pose), face = faceOf(u.who, u.face);
      this.compose(S, u.who, pose, face, u.flush ?? 0);
      S.g.visible = true; S.mat.color.copy(this.tint);
      const hop = u.hop ?? 0, casts = u.shadow ?? true, sun = this.sun;
      S.g.position.set(u.p[0], u.p[1], u.p[2]);
      const s = u.s ?? 1, sq = u.sq ?? 1, sx = s * (u.flip ? -1 : 1) / Math.sqrt(sq);
      // scale and turn the meshes, not the group, so each mesh scales along its own card axes
      const yaw = Math.atan2(cam.position.x - u.p[0], cam.position.z - u.p[2]);
      S.m.position.set(0, hop, 0); S.m.rotation.set(0, yaw, u.roll ?? 0, "YXZ"); S.m.scale.set(sx, s * sq, s);
      S.m.castShadow = casts && !sun; S.twin.visible = casts && !!sun;
      let dx = 0, dz = 0;
      if (sun) {
        const h = Math.hypot(sun.x, sun.z) || 1; dx = sun.x / h; dz = sun.z / h;
        // the twin's face points back at the sun, so the shadow is the whole silhouette
        S.twin.position.set(0, hop, 0); S.twin.rotation.set(0, Math.atan2(-dx, -dz), u.roll ?? 0, "YXZ"); S.twin.scale.set(sx, s * sq, s);
      }
      // contact pool: wider across than deep, shrinks and fades as the person hops up
      const on = (u.pool ?? true) && this.poolAlpha > 0, lift = Math.min(1, hop / 0.6);
      S.pool.visible = on && lift < 1;
      if (on) { const w = 0.95 * s * (1 - 0.4 * lift); S.pool.position.set(dx * 0.12 * s, 0.004, dz * 0.12 * s); S.pool.rotation.y = yaw; S.pool.scale.set(w, 1, w * 0.42);
        const pm = S.pool.material as THREE.MeshBasicMaterial; pm.color.copy(this.poolCol); pm.opacity = this.poolAlpha * (1 - lift); }
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].g.visible = false;
  }
  private boxes = new Map<string, [number, number, number, number]>();
  /** the drawn body's extent in card metres (x0, x1 across; y0, y1 up from the soles), from the composed canvas */
  private silhouette(S: Slot) {
    let b = this.boxes.get(S.key); if (b) return b;
    const d = S.cv.getContext("2d")!.getImageData(0, 0, CW, CH).data; let x0 = CW, x1 = 0, y0 = CH, y1 = 0;
    for (let y = 0; y < CH; y += 6) for (let x = 0; x < CW; x += 6) if (d[(y * CW + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const W = CARD_H * (BASE_W / BASE_H), mx = (x: number) => (x / CW - 0.5) * W, my = (y: number) => (FEET - y / CH) * CARD_H;
    b = [mx(x0), mx(x1), my(y1), my(y0)]; this.boxes.set(S.key, b); return b;
  }
  /** Overlay QA, run on a still before rendering. A card is flat, so a prop that passes through its plane over the
   *  body draws across the person (a bench plank over a belly, a desk edge through an arm): Rick's never shows that.
   *  CROSS = a visible mesh straddles a person's plane inside their outline (above the ankles);
   *  EDGE  = a person cut by a side of the frame (between 10 % and 85 % of their width visible). */
  qa(list: Put[], root: THREE.Object3D, cam: THREE.PerspectiveCamera) {
    const out: string[] = [], inv = new THREE.Matrix4(), v = new THREE.Vector3();
    root.updateMatrixWorld(true); cam.updateMatrixWorld();
    const shown = (o: THREE.Object3D | null): boolean => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    list.forEach((u, i) => {
      const S = this.pool[i]; if (!S) return; const [x0, x1, y0, y1] = this.silhouette(S);
      inv.copy(S.m.matrixWorld).invert();
      root.traverse((o) => {
        const m = o as THREE.Mesh, mat = m.material as THREE.Material & { colorWrite?: boolean; isShaderMaterial?: boolean };
        if (!m.isMesh || m.userData.card || m.userData.noqa || !mat || mat.colorWrite === false || mat.isShaderMaterial || this.root === m.parent?.parent || !shown(m)) return;
        const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox!;
        if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis() > 40) return;
        // the mesh's box in card space, then where its 12 edges pierce the card plane (z = 0): that cut is what
        // can draw across the body
        const c: THREE.Vector3[] = [];
        for (let k = 0; k < 8; k++) c.push(new THREE.Vector3(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(inv));
        let lx0 = 1e9, lx1 = -1e9, ly0 = 1e9, ly1 = -1e9, lz0 = 1e9, lz1 = -1e9;
        for (const q of c) { lz0 = Math.min(lz0, q.z); lz1 = Math.max(lz1, q.z); }
        if (!(lz0 < -0.015 && lz1 > 0.015)) return;
        for (let k = 0; k < 8; k++) for (const bit of [1, 2, 4]) { if (k & bit) continue; const A = c[k], B = c[k | bit];
          if ((A.z < 0) === (B.z < 0)) continue; const t = A.z / (A.z - B.z), x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t;
          lx0 = Math.min(lx0, x); lx1 = Math.max(lx1, x); ly0 = Math.min(ly0, y); ly1 = Math.max(ly1, y); }
        if (lx1 > x0 + 0.04 && lx0 < x1 - 0.04 && ly1 > y0 + 0.14 && ly0 < y1)
          out.push(`CROSS ${u.who}: ${m.name || m.parent?.name || g.type} cuts through the body (${ly0.toFixed(2)}-${ly1.toFixed(2)} m up)`);
      });
      // side cut: share of the outline's width inside the frame, at mid-body height
      let vis = 0; const n = 20;
      for (let k = 0; k <= n; k++) { v.set(x0 + ((x1 - x0) * k) / n, (y0 + y1) / 2, 0).applyMatrix4(S.m.matrixWorld).project(cam); if (Math.abs(v.x) <= 1 && v.z < 1) vis++; }
      const f = vis / (n + 1); if (f > 0.1 && f < 0.85) out.push(`EDGE ${u.who}: only ${Math.round(f * 100)} % of the body is in frame`);
    });
    return out;
  }
}
