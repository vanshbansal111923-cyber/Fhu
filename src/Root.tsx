import React from "react";
import { Composition } from "remotion";
import syncData from "./data/sync.json";
import { SueVsDoomGchar3D } from "./compositions/SueVsDoomGchar3D";

export const RemotionRoot: React.FC = () => {
  const fps = syncData.fps || 30;
  const durationInFrames = Math.max(120, Math.round((syncData.durationSeconds || 79.0) * fps));

  return (
    <Composition
      id="SueVsDoomGchar3D"
      component={SueVsDoomGchar3D}
      durationInFrames={durationInFrames}
      fps={fps}
      width={1080}
      height={1920}
    />
  );
};
