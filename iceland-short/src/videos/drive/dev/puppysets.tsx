// look tests of the film's sets: one still per frame
import React from "react"; import * as THREE from "three"; import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short"; import { RUN, SetModule, ShotSpec, V3 } from "../core"; import { ATTIC, buildStreet } from "../sets/pstreet"; import { buildBedroom } from "../sets/proom"; import { buildCabin, buildDeck, buildHold, buildSea } from "../sets/pship"; void buildHold; void buildSea; void ATTIC; void THREE;
RUN.neutral = true; RUN.end = 8; RUN.flashes = []; RUN.caps = []; RUN.look = { expo: 0.84, fill: 1, env: 1, sun: 1, toe: 0, mid: 0, knee: 0.92, calmR: 0.2, calmB: 0.2 };
const G = { sat: 0.05, con: 0, bright: 0, vig: 0.04, bloom: 0.12, bloomT: 0.95, ao: 0.9, aoColor: "#4c4a4e", clean: true }, N = { ...G, bloom: 0.3, bloomT: 0.8, aoColor: "#2a2848" };
const cam = (k: string, a: number, pos: V3, look: V3, fov: number, o: Partial<ShotSpec> = {}): ShotSpec => ({ key: k, a, tod: "day", fog: [60, 400], sunDir: [-0.45, 0.55, 0.7], shadowR: 11, dof: 0.4, cam: () => ({ pos, look, fov }), ...o } as ShotSpec);
const SETS: SetModule[] = [
  { name: "streetD", ink: 0.0001, grade: G, shots: [cam("sd", 0, [2.9, 1.7, 10.6], [-0.4, 2.9, 0], 56)], build: (root) => { const S = buildStreet(root); S.cart.G.position.set(-0.2, -0.02, 5.3); return { root: S.root, update: (c) => S.update(c, false) }; } },
  { name: "cabin", ink: 0.0001, grade: G, shots: [cam("c", 1, [0.1, 1.5, 2.3], [0.05, 1.2, -1.6], 60, { sunDir: [-0.35, 0.75, 0.6], shadowR: 5 })], build: (root) => { const S = buildCabin(root); return { root: S.root, update: (c) => S.update(c) }; } },
  { name: "deck", ink: 0.0001, grade: G, shots: [cam("d", 2, [-0.4, 1.42, 1.6], [0.2, 1.1, -3], 60, { sunDir: [-0.2, 0.68, 0.68] })], build: (root) => { const S = buildDeck(root); return { root: S.root, update: (c) => S.update(c) }; } },
  { name: "girl", ink: 0.0001, grade: N, shots: [cam("g", 3, [0.6, 1.5, 2.75], [0.5, 1.12, -1.2], 58, { sunDir: [-0.35, 0.75, 0.6], shadowR: 5 })], build: (root) => { const S = buildBedroom(root, "girl"); return { root: S.root, update: (c) => S.update(c, 1) }; } },
];
registerRoot(() => <Composition id="Dev" component={makeShort(SETS)} durationInFrames={240} fps={30} width={1080} height={1920} />);
