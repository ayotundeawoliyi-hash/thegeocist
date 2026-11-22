import React from "react";
import { Composition } from "remotion";
import { IcelandShort, ICELAND_FRAMES } from "./videos/iceland/Iceland";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="IcelandShort" component={IcelandShort} durationInFrames={ICELAND_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
