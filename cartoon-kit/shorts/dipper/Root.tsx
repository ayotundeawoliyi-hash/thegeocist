import React from "react";
import { Composition } from "remotion";
import { Lineup } from "./Lineup";
export const Root: React.FC = () => (<>
  <Composition id="CastWide" component={Lineup} durationInFrames={150} fps={30} width={1920} height={1080} defaultProps={{ w: 1920, h: 1080 }} />
  <Composition id="CastTall" component={Lineup} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ w: 1080, h: 1920 }} />
  {["eng", "rival", "general", "pilot", "radar"].map((id) => <Composition key={id} id={`Solo-${id}`} component={Lineup} durationInFrames={150} fps={30} width={540} height={960} defaultProps={{ w: 540, h: 960, only: id }} />)}
</>);
