// Character look test for the Bernard Arnault POV short: the king of luxury on a throne of trunks, rivals in front.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Stick } from "./stick";
import { buildParis } from "./paris";

export const LUX_FRAMES = 300;

export const _sign = (s: string, bg: string, fg: string) => {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 200; const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 200); g.fillStyle = fg; g.font = "600 120px 'DejaVu Serif', serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(s).width; g.save(); g.translate(512, 104); g.scale(Math.min(1, 960 / w), 1); g.fillText(s, 0, 0); g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};

class Scene0 {
  root = new THREE.Group(); king: Stick; crowd: Stick[] = [];
  constructor(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25;
    scene.background = new THREE.Color("#141a36"); scene.fog = new THREE.Fog("#1c2248", 30, 160);
    buildParis(this.root);
    this.king = new Stick(this.root, { suit: "#1d2640", tie: "#2a3a6a", hair: "#d8d8dc", hairLine: "#1c1c22", hairStyle: "side", glasses: true, hat: { kind: "crown", color: "#f2c23a" } });
    this.king.g.position.set(0, 0.06, 3.65);
    const labs: [string, string, string][] = [["DIOR", "#e8e4da", "#2a2a30"], ["FENDI", "#f2c23a", "#6a4a2c"], ["SEPHORA", "#ffffff", "#1a1a1c"], ["TIFFANY", "#81d8d0", "#2a3f8a"], ["BULGARI", "#d8d8dc", "#3a2a20"], ["MOËT", "#c9a24a", "#5a1a22"]];
    labs.forEach(([lab, hat, suit], k) => { const s = new Stick(this.root, { suit, tie: "#c9a24a", hair: "#2a2420", hat: { kind: "hard", color: hat, label: lab } }); const side = k < 3 ? -1 : 1, j = k % 3; s.g.position.set(side * (1.9 + j * 1.25), 0, 6.0 + j * 0.9); s.g.rotation.y = -side * 0.35; this.crowd.push(s); });
  }
  update(f: number, cam: THREE.PerspectiveCamera) {
    const t = f / 30;
    this.king.pose({ mode: "sit", expr: "smug", arms: "spread" }, t);
    this.crowd.forEach((s, k) => s.pose({ expr: (["worried", "grin", "shock"] as const)[k % 3], lean: 0.12 + 0.05 * Math.sin(t * 2 + k), arms: k % 2 ? "hold" : "down", look: k < 3 ? 0.3 : -0.3 }, t, k));
    const close = f >= 150; this.crowd.forEach((s) => (s.g.visible = !close));
    if (close) { cam.position.set(0.55, 0.85, 6.0); cam.lookAt(0, 1.15, 3.6); cam.fov = 42; }
    else { cam.position.set(0, 2.3, 14.5); cam.lookAt(0, 2.9, 0); cam.fov = 50; }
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
