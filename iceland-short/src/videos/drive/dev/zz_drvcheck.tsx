// dev sandbox entry: renders only the given set(s). Usage: ENTRY=src/videos/drive/dev/preview.tsx node scripts/stills.mjs Dev <prefix> <frames> 0.4
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { TOTAL } from "../core";
import { SETS } from "../sets/zz_drvcheck";

const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />);
