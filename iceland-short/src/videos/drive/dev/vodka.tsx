// The vodka pipeline short. Stills: ENTRY=src/videos/drive/dev/vodka.tsx PROPS='{}' node scripts/stills.mjs Dev <prefix> <frames> 0.5
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeShort } from "../Short";
import { FPS, RUN } from "../core";
import { VODKA_CAPS } from "../sets/vodkaCaps";
import { makeStoryMap } from "../sets/storymap";
import { MAP_KEYS, SETS, VODKA_END } from "../sets/vodka";
RUN.end = VODKA_END; RUN.flashes = []; RUN.caps = VODKA_CAPS; RUN.overlay = makeStoryMap(MAP_KEYS, [6.16, 6.84]); RUN.capY = 0.69; RUN.capPx = 78;
const C = makeShort(SETS);
registerRoot(() => <Composition id="Dev" component={C} durationInFrames={Math.round(VODKA_END * FPS)} fps={30} width={1080} height={1920} />);
