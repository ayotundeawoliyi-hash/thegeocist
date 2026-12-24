// a dedicated Remotion entry for this short only (fast bundles): ENTRY=src/videos/fakeparis/entry.tsx
import React from "react";
import { Composition, registerRoot } from "remotion";
import { FakeParisShort, FAKEPARIS_FRAMES } from "./FakeParis";

const Root: React.FC = () => <Composition id="FakeParis" component={FakeParisShort} durationInFrames={FAKEPARIS_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
