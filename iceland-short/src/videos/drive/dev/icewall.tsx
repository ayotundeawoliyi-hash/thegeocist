// Ice-wall short: look test of the golden castle set (sets/icewall.ts).
// Usage (from iceland-short/): ENTRY=src/videos/drive/dev/icewall.tsx PROPS='{}' node scripts/stills.mjs Dev <outPrefix> <frames> 1
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { RUN } from "../core";
import { SETS } from "../sets/icewall";

RUN.end = 4; RUN.flashes = []; RUN.caps = []; RUN.overlay = null;
const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={120} fps={30} width={1080} height={1920} />);
