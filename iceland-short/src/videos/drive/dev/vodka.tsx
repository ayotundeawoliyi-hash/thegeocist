// The vodka pipeline short. Stills: ENTRY=src/videos/drive/dev/vodka.tsx PROPS='{}' node scripts/stills.mjs Dev <prefix> <frames> 0.5
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { FPS, RUN } from "../core";
import { SETS, VODKA_END } from "../sets/vodka";
RUN.end = VODKA_END; RUN.flashes = []; RUN.caps = []; RUN.overlay = null;
const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={Math.round(VODKA_END * FPS)} fps={30} width={1080} height={1920} />);
