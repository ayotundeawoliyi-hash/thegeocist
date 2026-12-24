// Test scene: the mailman at the post office door. Frames 0.. = look-dev stills (0 wide, 1 close on the door, 2 window).
import { Composition, registerRoot } from "remotion";
import { RUN, SetModule } from "../core"; import { makeShort } from "../Short"; import { mood } from "../sets/vkit"; import { buildPost } from "../sets/rpost"; import { RoundMan } from "../sets/rround";
// @ts-ignore
import { still } from "../../../../../road-short/turn-poc/act.js";
const DAY = { sky: "#d0dbf0", ground: "#a8a09b", hemi: 1.45, key: "#fff4e4", keyI: 5.4, env: 0.55, fog: "#c3d6f2", fn: 34, ff: 170 }; RUN.look = { expo: 2 ** 0.1, fill: 1.0, env: 1.15, sun: 1, toe: 0.02, mid: 0, knee: 0.9, deep: 0.02, calmR: 0.2, calmB: 0.5 }; RUN.neutral = true; RUN.end = 9; RUN.flashes = []; RUN.caps = [];
const G = { sat: -0.04, con: 0, bright: 0, vig: 0.06, bloom: 0.16, bloomT: 0.93, ao: 0.95, aoColor: "#443f42", clean: true };
const CAMS: [number[], number[], number][] = [[[0.2, 1.4, 5.9], [0.12, 1.5, 0], 44], [[1.05, 1.62, 2.0], [0.62, 1.52, 0], 44], [[-0.75, 1.5, 2.1], [-1.05, 1.45, -1.6], 50]];
const SETS: SetModule[] = [{ name: "post", ink: 0.0001, grade: G, shots: [{ key: "p", a: 0, tod: "day", fog: [60, 400], sunDir: [0.62, 0.75, 0.8], shadowR: 5, dof: 0.5, cam: (_u, t) => { const c = CAMS[Math.round(t * 30) % 3]; return { pos: c[0] as never, look: c[1] as never, fov: c[2] }; }, focus: [0.4, 1.4, 0.2] }],
  build: (root) => { const S = buildPost(root), M = new RoundMan(); M.position.set(-0.42, 0, 1.0); S.root.add(M); return { root: S.root, update: (c) => { mood(S.root, DAY as never); S.tick(c.t); S.sign(0.03, 0.05); const f = Math.round(c.t * 30); M.visible = f === 0; M.show({ ...still(28), mood: "happy" }, c.cam); } }; } }];
const C = makeShort(SETS); registerRoot(() => <Composition id="Dev" component={C} durationInFrames={270} fps={30} width={1080} height={1920} />);
