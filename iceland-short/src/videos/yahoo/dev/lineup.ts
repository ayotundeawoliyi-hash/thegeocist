import { assetsReady } from "../logos";
import { drawPerson, Look, Pose } from "../people";
const CAST: [Look, Pose][] = [
  [{ hair: "cap", eyes: "shades", mouth: "teeth", top: { kind: "jacket", col: "#6001d2", badge: "yahoo" }, shoes: "#7b2ff0", antenna: "#b46bff" }, { arms: "hips", legs: "stand", face: 1 }],
  [{ hair: "grey", eyes: "round", mouth: "smirk", top: { kind: "suit", col: "#4b1a8c", col2: "#ffcc00", badge: "yahoo" }, shoes: "#3a2a5a", antenna: "#ffcc00" }, { arms: "front", legs: "stand", face: -1 }],
  [{ hair: "cap", eyes: "happy", mouth: "grin", top: { kind: "vest", col: "#4285f4", badge: "google-icon" }, shoes: "#34a853", antenna: "#ea4335" }, { arms: "up", legs: "wide", face: 0 }],
  [{ hair: "bob", eyes: "dot", mouth: "o", top: { kind: "tee", col: "#f3f3f3", print: "google" }, shoes: "#fbbc05", antenna: "#34a853" }, { arms: "wave", legs: "walkA", face: 1 }],
  [{ hair: "cap", hairCol: "#5a3a26", eyes: "lidded", mouth: "flat", top: { kind: "hoodie", col: "#8e939c", badge: "facebook" }, shoes: "#1877f2", antenna: "#1877f2" }, { arms: "down", legs: "stand", face: -1, prop: "phone" }],
  [{ hair: "bald", eyes: "wide", mouth: "smile", brows: true, top: { kind: "suit", col: "#5b636e", col2: "#00a4ef", badge: "microsoft-icon" }, shoes: "#222", antenna: "#7fba00" }, { arms: "hold", legs: "stand", face: 0, prop: "check", propText: "$44.6B" }],
  [{ hair: "spiky", eyes: "angry", mouth: "frown", top: { kind: "jacket", col: "#111111", badge: "verizon" }, shoes: "#e00", antenna: "#e00" }, { arms: "point", legs: "walkB", face: 1 }],
  [{ hair: "bun", hairCol: "#3d2a22", eyes: "dot", mouth: "laugh", blush: true, top: { kind: "polo", col: "#ff8a1f", badge: "geocities" }, shoes: "#fff", antenna: "#ff8a1f" }, { arms: "shrug", legs: "sit", face: -1 }],
];
(async () => {
  await assetsReady("");
  const W = 400, H = 700, cv = document.createElement("canvas");
  cv.width = W * 4; cv.height = H * 2; document.body.appendChild(cv);
  const g = cv.getContext("2d")!; g.fillStyle = "#d8cfc0"; g.fillRect(0, 0, cv.width, cv.height);
  CAST.forEach(([l, p], i) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    drawPerson(c.getContext("2d")!, W, H, l, p);
    g.drawImage(c, (i % 4) * W, Math.floor(i / 4) * H);
  });
  (window as unknown as { done: boolean }).done = true;
})();
