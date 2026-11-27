import React from "react";
import { Composition } from "remotion";
import { IcelandShort, ICELAND_FRAMES } from "./videos/iceland/Iceland";
import { GreeceShort, GREECE_FRAMES } from "./videos/greece/Greece";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="IcelandShort" component={IcelandShort} durationInFrames={ICELAND_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GreeceShort" component={GreeceShort} durationInFrames={GREECE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
