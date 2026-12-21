// Thumbnail stills for the winter short: the film without captions.
// Usage (from iceland-short/): ENTRY=src/videos/drive/dev/wfilm.tsx node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
//                              ENTRY=src/videos/drive/dev/wfilm.tsx node scripts/render.mjs Dev out.mp4 [scale] [conc] [a-b]
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { FPS, RUN } from "../core";
import { WINTER_END } from "../sets/winterCaps";
import { SETS } from "../sets/wfilmSets";
import { WinterOverlay } from "../WinterOverlay";

RUN.end = WINTER_END; RUN.flashes = []; RUN.caps = []; RUN.overlay = WinterOverlay;
const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={Math.round(WINTER_END * FPS)} fps={30} width={1080} height={1920} />);
