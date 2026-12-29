import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { MasterDoom3DScene } from "../scenes/MasterDoom3DScene";
import { OverlayHUD } from "../components/OverlayHUD";

export const SueVsDoomGchar3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  return (
    <AbsoluteFill style={{ backgroundColor: "#060910" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{ fov: 46, near: 0.1, far: 160, position: [0, 1.5, 5.8] }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          preserveDrawingBuffer: true,
        }}
      >
        <MasterDoom3DScene t={t} />
      </ThreeCanvas>

      <OverlayHUD t={t} />

      <Audio src={staticFile("audio/vo.mp3")} volume={1.0} />
      <Audio src={staticFile("audio/sfx_bed.wav")} volume={0.80} />
    </AbsoluteFill>
  );
};
