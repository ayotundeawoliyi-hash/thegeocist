// Ice-wall short (sets/icewall.ts + icewall_stages.ts): the whole film.
// Stills: ENTRY=src/videos/drive/dev/icewall.tsx PROPS='{}' node scripts/stills.mjs Dev <outPrefix> <frames> 1
// Clip:   ENTRY=src/videos/drive/dev/icewall.tsx node scripts/render.mjs Dev out.mp4 [scale] [conc] [a-b]
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { FPS, RUN } from "../core";
import { SETS, ICEWALL_END } from "../sets/icewall";
import { ICEWALL_CAPS } from "../sets/icewallCaps";

RUN.end = ICEWALL_END; RUN.flashes = []; RUN.caps = ICEWALL_CAPS; RUN.overlay = null;
const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={Math.round(ICEWALL_END * FPS)} fps={30} width={1080} height={1920} />);
