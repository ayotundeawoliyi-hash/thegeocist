// The stolen-road short: background preview. ENTRY=src/videos/drive/dev/road.tsx PUBLIC=public-vodka PROPS='{}' node scripts/stills.mjs Dev <prefix> 0,30 0.45
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { RUN, SetModule, ShotSpec, V3 } from "../core";
import { buildStreet } from "../sets/rstreet";
RUN.end = 3; RUN.flashes = []; RUN.caps = [];
const shot = (key: string, a: number, pos: V3, look: V3, fov: number, o: Partial<ShotSpec> = {}): ShotSpec => ({ key, a, tod: "golden", sunAz: -2.1, sunEl: 40, shadowR: 13, dof: 0.5, cam: () => ({ pos, look, fov, roll: 0 }), ...o });
const shots = [shot("day", 0, [-2.35, 4.3, 13.4], [-2.4, 1.7, -3], 46, { focus: [-1.5, 1, 3] }), shot("night", 1, [-2.35, 4.3, 13.4], [-2.4, 1.7, -3], 46, { focus: [-1.5, 1, 3] }), shot("low", 2, [2.6, 2.0, 11.2], [-2.3, 2.3, -3], 50, { focus: [-1.5, 1, 3] })];
const SETS: SetModule[] = [{ name: "street", ink: 0.0001, grade: { sat: -0.1, con: 0.08, bright: 0.02, vig: 0.34, bloom: 0.3, bloomT: 0.86, ao: 1.7, aoColor: "#241c48", film: true }, shots, build: (root) => { const s = buildStreet(root); return { root: s.root, update: (c) => s.update(c, c.shot.key !== "day") }; } }];
const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={90} fps={30} width={1080} height={1920} />);
