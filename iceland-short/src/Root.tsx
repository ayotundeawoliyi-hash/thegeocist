import React from "react";
import { Composition } from "remotion";
import { IcelandShort, ICELAND_FRAMES } from "./videos/iceland/Iceland";
import { GreeceShort, GREECE_FRAMES } from "./videos/greece/Greece";
import { ZimbabweShort, ZIM_FRAMES } from "./videos/zimbabwe/Zimbabwe";
import { JabulaniShort, JAB_FRAMES } from "./videos/jabulani/Jabulani";
import { MoonShort, MOON_FRAMES } from "./videos/moon/Moon";
import { WaterShort, WATER_FRAMES } from "./videos/water/Water";
import { NatoShort, NATO_FRAMES } from "./videos/nato/Nato";
import { PeleShort, PELE_FRAMES } from "./videos/pele/Pele";
import { YahooShort, YAHOO_FRAMES } from "./videos/yahoo/Yahoo";
import { BaringsShort, BARINGS_FRAMES } from "./videos/barings/Barings";
import { WhiteDeathShort, WHITEDEATH_FRAMES } from "./videos/whitedeath/WhiteDeath";
import { AppleShort, APPLE_FRAMES } from "./videos/apple/Apple";
import { BallsShort, BALLS_FRAMES } from "./videos/balls/Balls";
import { LuxShort, LUX_FRAMES } from "./videos/lux/Lux";
import { PrisonPreview } from "./videos/prison/Preview";
import { PrisonShort, PRISON_FRAMES } from "./videos/prison/Prison";
import { GravityShort, GRAVITY_FRAMES } from "./videos/gravity/Gravity";
import { GravitySignCheck, SIGN_CHECK_FRAMES } from "./videos/gravity/SignCheck";
import { HKShort, HK_FRAMES } from "./videos/hk/HK";
import { DriveShort, DRIVE_FRAMES } from "./videos/drive/Drive";
import { ShedShort, ShedHandles, ShedTail, SHED_FRAMES, SHED_HANDLE_FRAMES, SHED_TAIL_FRAMES } from "./videos/shed/Shed";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="IcelandShort" component={IcelandShort} durationInFrames={ICELAND_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GreeceShort" component={GreeceShort} durationInFrames={GREECE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JabulaniShort" component={JabulaniShort} durationInFrames={JAB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MoonShort" component={MoonShort} durationInFrames={MOON_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WaterShort" component={WaterShort} durationInFrames={WATER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AppleShort" component={AppleShort} durationInFrames={APPLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BallsShort" component={BallsShort} durationInFrames={BALLS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NatoShort" component={NatoShort} durationInFrames={NATO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WhiteDeathShort" component={WhiteDeathShort} durationInFrames={WHITEDEATH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PeleShort" component={PeleShort} durationInFrames={PELE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="YahooShort" component={YahooShort} durationInFrames={YAHOO_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="BaringsShort" component={BaringsShort} durationInFrames={BARINGS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GravityShort" component={GravityShort} durationInFrames={GRAVITY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HKShort" component={HKShort} durationInFrames={HK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DriveShort" component={DriveShort} durationInFrames={DRIVE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GravitySignCheck" component={GravitySignCheck} durationInFrames={SIGN_CHECK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PrisonShort" component={PrisonShort} durationInFrames={PRISON_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PrisonPreview" component={PrisonPreview} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="LuxShort" component={LuxShort} durationInFrames={LUX_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ShedShort" component={ShedShort} durationInFrames={SHED_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ShedHandles" component={ShedHandles} durationInFrames={SHED_HANDLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ShedTail" component={ShedTail} durationInFrames={SHED_TAIL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ZimbabweShort" component={ZimbabweShort} durationInFrames={ZIM_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
