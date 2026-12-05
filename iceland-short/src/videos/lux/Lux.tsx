// Character look test for the Bernard Arnault POV short: the king of luxury on a throne of trunks, rivals in front.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Stick, smat } from "./stick";

export const LUX_FRAMES = 300;

const sign = (s: string, bg: string, fg: string) => {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 200; const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 200); g.fillStyle = fg; g.font = "600 120px 'DejaVu Serif', serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(s).width; g.save(); g.translate(512, 104); g.scale(Math.min(1, 960 / w), 1); g.fillText(s, 0, 0); g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};

class Scene0 {
  root = new THREE.Group(); king: Stick; crowd: Stick[] = [];
  constructor(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25;
    scene.background = new THREE.Color("#141a36"); scene.fog = new THREE.Fog("#1a2040", 18, 60);
    const R = this.root;
    R.add(new THREE.HemisphereLight("#8fa2ff", "#3a2a40", 0.9));
    const key = new THREE.DirectionalLight("#ffe6c8", 2.2); key.position.set(4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); R.add(key);
    const warm = new THREE.PointLight("#ffc46a", 12, 9); warm.position.set(0, 2.6, 1.5); R.add(warm);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), smat("#8a7f8c", 0.9)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; R.add(ground);
    // cobbles
    for (let i = 0; i < 260; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.03, 0.22), smat(i % 3 ? "#7a7080" : "#968a96", 0.9)); c.position.set((i % 20 - 10) * 0.6 + ((i / 20 | 0) % 2) * 0.3, 0.01, (i / 20 | 0) * 0.45 - 3); c.receiveShadow = true; R.add(c); }
    // shopfronts
    const shops: [string, string, string][] = [["DIOR", "#1c1c20", "#f2efe6"], ["LOUIS VUITTON", "#3a2a1c", "#e8d2a0"], ["TIFFANY & CO.", "#7fd4c8", "#123b38"], ["SEPHORA", "#111111", "#ffffff"]];
    shops.forEach(([n, bg, fg], k) => {
      const x = (k - 1.5) * 4.2, b = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 1), smat("#d8cbb4", 0.8)); b.position.set(x, 3, -6); b.castShadow = b.receiveShadow = true; R.add(b);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.66), new THREE.MeshBasicMaterial({ map: sign(n, bg, fg) })); s.position.set(x, 4.2, -5.49); R.add(s);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.15, 0.7) })); win.position.set(x, 1.7, -5.49); R.add(win);
      for (let r = 0; r < 2; r++) { const w2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), smat("#2a3050", 0.3)); w2.position.set(x + (r ? 0.9 : -0.9), 5.4, -5.49); R.add(w2); }
    });
    // throne of trunks
    const tr = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), smat(c, 0.6)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; R.add(m);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, d + 0.02), smat("#e0b84a", 0.3, 0.8)); c2.position.set(x + sx * (w / 2 - 0.03), y + sy * (h / 2 - 0.03), z); R.add(c2); }
      const strap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.06, d + 0.01), smat("#2a1c12", 0.6)); strap.position.set(x, y, z); R.add(strap); };
    tr(1.6, 0.5, 1.0, 0, 0.25, -1.3, "#6a4a2c"); tr(1.5, 0.5, 0.9, 0, 0.75, -1.3, "#7a5634"); tr(1.4, 0.5, 0.8, 0, 1.25, -1.35, "#6a4a2c"); tr(1.3, 0.5, 0.7, 0, 1.75, -1.4, "#7a5634"); tr(1.2, 0.45, 0.6, 0, 2.2, -1.45, "#6a4a2c");
    tr(1.7, 0.45, 1.2, 0, 0.22, -0.4, "#7a5634");
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.0), smat("#8a1c2a", 0.8)); seat.position.set(0, 0.5, -0.4); R.add(seat);
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5), smat("#9a1a2a", 0.9)); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.025, 1.4); R.add(carpet);
    // gold piles
    for (let i = 0; i < 80; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14), smat("#f2c23a", 0.25, 0.85)); const a = i * 2.4, r = 1.2 + (i % 7) * 0.12; c.position.set(Math.cos(a) * r, 0.02 + (i % 3) * 0.02, -0.6 + Math.sin(a) * r * 0.5); c.rotation.set((i % 5) * 0.3, 0, (i % 4) * 0.4); R.add(c); }
    this.king = new Stick(R, { suit: "#1d2640", tie: "#2a3a6a", hair: "#d8d8dc", hairLine: "#1c1c22", hairStyle: "side", glasses: true, hat: { kind: "crown", color: "#f2c23a" } });
    this.king.g.position.set(0, 0.06, -0.55);
    const looks = [{ suit: "#2a3f8a", tie: "#c8b04a", hair: "#3a2a20", hat: { kind: "hard" as const, color: "#f2c23a", label: "GUCCI" } },
      { suit: "#e8e4da", tie: "#c25a2a", hair: "#8a5a3c", hat: { kind: "hard" as const, color: "#f08a2c", label: "HERMÈS" } },
      { suit: "#6a2a3a", hair: "#1c1a1a", dress: true, hairStyle: "long" as const },
      { suit: "#3a5a3a", tie: "#f2efe6", hair: "#c8803a", glasses: true }];
    looks.forEach((l, k) => { const s = new Stick(R, l); s.g.position.set((k - 1.5) * 1.5, 0, 2.2 + (k % 2) * 0.5); s.g.rotation.y = Math.PI + (k - 1.5) * 0.12; this.crowd.push(s); });
  }
  update(f: number, cam: THREE.PerspectiveCamera) {
    const t = f / 30;
    this.king.pose({ mode: "sit", expr: "smug", arms: "spread" }, t);
    this.crowd.forEach((s, k) => s.pose({ expr: (["worried", "stern", "shock", "grin"] as const)[k], arms: k === 3 ? "wave" : "down" }, t, k));
    const close = f >= 150; this.crowd.forEach((s) => (s.g.visible = !close));
    if (close) { cam.position.set(0.55, 0.85, 2.2); cam.lookAt(0, 1.15, -0.55); cam.fov = 42; }
    else { cam.position.set(0, 2.2, 7.5); cam.lookAt(0, 1.3, -0.5); cam.fov = 50; }
    cam.updateProjectionMatrix();
  }
}

const Inner: React.FC = () => {
  const f = useCurrentFrame(); const { camera, scene, gl } = useThree();
  const s = useMemo(() => { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; return new Scene0(gl, scene); }, [gl, scene]);
  s.update(f, camera as THREE.PerspectiveCamera);
  return <primitive object={s.root} dispose={null} />;
};

export const LuxShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#141a36" }}>
    <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: true }} camera={{ fov: 45, near: 0.1, far: 300 }}>
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
