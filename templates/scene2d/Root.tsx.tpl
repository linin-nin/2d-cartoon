import React from "react";
import { Composition } from "remotion";
import { Short2D, TOTAL, FPS, LAYOUTS } from "./videos/__NAME__/Short2D";

// Every story is registered in both aspect ratios; scenes, staging, bubbles and camera adapt automatically.
//   __ID__      9:16 portrait  1080x1920  YouTube Shorts, TikTok, Instagram Reels
//   __LID__  16:9 landscape 1920x1080  long-form YouTube, storytelling
export const Root: React.FC = () => (
  <>
    <Composition id="__ID__" component={Short2D} defaultProps={{ format: "portrait" as const }} durationInFrames={TOTAL} fps={FPS} width={LAYOUTS.portrait.outW} height={LAYOUTS.portrait.outH} />
    <Composition id="__LID__" component={Short2D} defaultProps={{ format: "landscape" as const }} durationInFrames={TOTAL} fps={FPS} width={LAYOUTS.landscape.outW} height={LAYOUTS.landscape.outH} />
  </>
);
