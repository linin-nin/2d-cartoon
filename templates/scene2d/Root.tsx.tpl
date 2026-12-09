import React from "react";
import { Composition } from "remotion";
import { Short2D, TOTAL, FPS } from "./videos/__NAME__/Short2D";

export const Root: React.FC = () => (
  <Composition id="__ID__" component={Short2D} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
);
