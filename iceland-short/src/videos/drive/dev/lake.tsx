// dev sandbox: the lake (shots 30-31) and Ron's boat + trailer (sets/dev_lake.ts).
// Usage (from iceland-short/): ENTRY=src/videos/drive/dev/lake.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frame,frame> 0.5
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { TOTAL } from "../core";
import { SETS } from "../sets/dev_lake";

const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />);
