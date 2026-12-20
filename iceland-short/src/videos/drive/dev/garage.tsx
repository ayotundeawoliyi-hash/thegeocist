// dev sandbox: Ron's garage, inside and out (sets/dev_garage.ts). Usage (from iceland-short/):
// ENTRY=src/videos/drive/dev/garage.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frame,frame> 0.5   (frame = shot * 30 + 15)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { TOTAL } from "../core";
import { SETS } from "../sets/dev_garage";

const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />);
