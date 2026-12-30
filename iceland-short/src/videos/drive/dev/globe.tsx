// dev sandbox entry for sets/globe.ts only. Usage (from iceland-short/): ENTRY=src/videos/drive/dev/globe.tsx node scripts/stills.mjs Dev <outPrefix> <frame,frame> 0.4
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { TOTAL } from "../core";
import { SETS } from "../sets/globe";

const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />);
