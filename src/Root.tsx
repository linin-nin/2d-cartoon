import React from "react";
import { Composition } from "remotion";
import { Short2D, TOTAL, FPS } from "./videos/example/Short2D";
import { Short2D as CuteCatShortC, TOTAL as CuteCatShortT, FPS as CuteCatShortF } from "./videos/cute_cat/Short2D";
import { Short2D as DemoShort, TOTAL as DemoT, FPS as DemoF } from "./videos/demo/Short2D";

export const Root: React.FC = () => (
  <>
    <Composition id="ExampleShort" component={Short2D} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
    <Composition id="DemoShort" component={DemoShort} durationInFrames={DemoT} fps={DemoF} width={1080} height={1920} />
    <Composition id="CuteCatShort" component={CuteCatShortC} durationInFrames={CuteCatShortT} fps={CuteCatShortF} width={1080} height={1920} />
  </>
);
