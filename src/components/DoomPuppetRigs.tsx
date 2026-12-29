import React, { useMemo } from "react";
import * as THREE from "three";
import {
  getDoomTorsoTex,
  getDoomHeadTex,
  getF4TorsoTex,
  getHumanHeadTex,
  getStrangeTorsoTex,
  getWandaTorsoTex,
  getSpideyTorsoTex,
  getSpideyMaskTex,
  getSentryTorsoTex,
  getCharlesTorsoTex,
  getSteveTorsoTex,
  getLokiTorsoTex,
  getCapShieldTex,
  GcharExpr,
  HandPose,
  HumanHeroId,
} from "../art/gcharDoomCast";
import { RubberHoseCurve3D } from "./RubberHoseLimb3D";
import { getPortalRingTex } from "../textures/doomPbrTextures";

export const CutoutLayer: React.FC<{
  texture: THREE.Texture;
  w: number;
  h: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  rimDepth?: number;
}> = ({
  texture,
  w,
  h,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  rimDepth = 0.026,
}) => (
  <group position={position} rotation={rotation} scale={scale}>
    {rimDepth > 0 && (
      <mesh position={[0, 0, -rimDepth]} castShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={texture} color="#141210" alphaTest={0.45} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    )}
    <mesh castShadow receiveShadow>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={texture} alphaTest={0.45} roughness={0.84} metalness={0.03} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

const RubberHoseArm3D: React.FC<{
  shoulder: [number, number, number];
  upperZ: number;
  elbowZ: number;
  angleX?: number;
  upperLen?: number;
  foreLen?: number;
  radius?: number;
  handPose?: HandPose;
  handProp?: React.ReactNode;
}> = ({
  shoulder,
  upperZ,
  elbowZ,
  angleX = 0,
  upperLen = 0.34,
  foreLen = 0.34,
  radius = 0.042,
  handPose = "fist",
  handProp,
}) => {
  const ex = upperLen * Math.sin(upperZ);
  const ey = -upperLen * Math.cos(upperZ);
  const tot = upperZ + elbowZ;
  const hx = ex + foreLen * Math.sin(tot);
  const hy = ey - foreLen * Math.cos(tot);

  return (
    <group position={shoulder} rotation={[angleX, 0, 0]}>
      <RubberHoseCurve3D p0={[0, 0, 0]} p1={[ex, ey, 0.01]} p2={[hx, hy, 0.02]} radius={radius} steps={6} />
      <group position={[hx, hy, 0.028]} rotation={[0, 0, tot]}>
        {handPose === "palm_up" && (
          <mesh position={[0, -0.02, 0.01]} scale={[1.8, 0.72, 1.0]}>
            <sphereGeometry args={[radius * 1.05, 8, 8]} />
            <meshStandardMaterial color="#141210" roughness={0.86} />
          </mesh>
        )}
        {handPose === "open" && (
          <mesh position={[0, -0.02, 0.01]} scale={[1.45, 1.35, 1.0]}>
            <sphereGeometry args={[radius * 1.05, 8, 8]} />
            <meshStandardMaterial color="#141210" roughness={0.86} />
          </mesh>
        )}
        {handProp && <group position={[0, -0.02, 0.03]}>{handProp}</group>}
      </group>
    </group>
  );
};

const RubberHoseLegs3D: React.FC<{
  hipY?: number;
  hipSpread?: number;
  radius?: number;
  mode?: "idle" | "run" | "kneel" | "sit" | "float";
  phase?: number;
}> = ({ hipY = 0.66, hipSpread = 0.15, radius = 0.042, mode = "idle", phase = 0 }) => {
  let lKnee: [number, number, number] = [-hipSpread - 0.04, hipY * 0.52, 0.02];
  let rKnee: [number, number, number] = [hipSpread + 0.04, hipY * 0.52, 0.02];
  let lFoot: [number, number, number] = [-hipSpread - 0.03, 0.045, 0];
  let rFoot: [number, number, number] = [hipSpread + 0.03, 0.045, 0];

  if (mode === "run") {
    const s = Math.sin(phase);
    lFoot = [-hipSpread + s * 0.22, 0.045 + Math.max(0, s) * 0.20, s * 0.16];
    rFoot = [hipSpread - s * 0.22, 0.045 + Math.max(0, -s) * 0.20, -s * 0.16];
    lKnee = [(lFoot[0] - hipSpread) * 0.5 + 0.05, (hipY + lFoot[1]) * 0.5 + 0.04, lFoot[2] * 0.5 + 0.12];
    rKnee = [(rFoot[0] + hipSpread) * 0.5 + 0.05, (hipY + rFoot[1]) * 0.5 + 0.04, rFoot[2] * 0.5 + 0.12];
  } else if (mode === "kneel") {
    lKnee = [-hipSpread - 0.24, hipY * 0.44, 0.10];
    lFoot = [-hipSpread + 0.08, 0.05, -0.08];
    rKnee = [hipSpread + 0.26, hipY * 0.26, 0.14];
    rFoot = [hipSpread - 0.04, 0.05, -0.05];
  } else if (mode === "sit") {
    lKnee = [-hipSpread - 0.04, hipY - 0.06, 0.34];
    lFoot = [-hipSpread - 0.04, 0.16, 0.36];
    rKnee = [hipSpread + 0.04, hipY - 0.06, 0.34];
    rFoot = [hipSpread + 0.04, 0.16, 0.36];
  } else if (mode === "float") {
    lKnee = [-hipSpread - 0.08, hipY * 0.54, 0.12];
    lFoot = [-hipSpread - 0.04, 0.14, -0.08];
    rKnee = [hipSpread + 0.06, hipY * 0.46, 0.05];
    rFoot = [hipSpread + 0.04, 0.06, -0.04];
  }

  return (
    <group>
      <RubberHoseCurve3D p0={[-hipSpread, hipY, -0.01]} p1={lKnee} p2={lFoot} radius={radius} steps={5} boot bootFacing={-1} />
      <RubberHoseCurve3D p0={[hipSpread, hipY, -0.01]} p1={rKnee} p2={rFoot} radius={radius} steps={5} boot bootFacing={1} />
    </group>
  );
};

export interface GcharHeroProps {
  hero: HumanHeroId | "doom" | "spidey";
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  headTilt?: number;
  expr?: GcharExpr;
  eyeShiftX?: number;
  sweat?: boolean;
  legMode?: "idle" | "run" | "kneel" | "sit" | "float";
  legPhase?: number;
  leftUpperZ?: number;
  leftElbowZ?: number;
  rightUpperZ?: number;
  rightElbowZ?: number;
  leftArmX?: number;
  rightArmX?: number;
  leftHand?: HandPose;
  rightHand?: HandPose;
  // Hero-specific VFX & props
  chokeOrbScale?: number; // Doom invisible airway shield orb!
  sueBlast?: boolean;
  doomSparks?: boolean;
  strangeMandala?: boolean;
  wandaChaos?: boolean;
  sentryAura?: boolean;
  capShield?: boolean;
  charlesChair?: boolean;
  lokiAwakened?: boolean;
  t?: number;
}

// Universal gchar.py 3D Character Puppet — every hero shares authentic marching_bridge.zip proportions & rubber-hose limbs!
export const GcharMarvelPuppet3D: React.FC<GcharHeroProps> = ({
  hero,
  position,
  rotation = [0, 0, 0],
  scale = 1,
  headTilt = 0,
  expr = "determined",
  eyeShiftX = 0,
  sweat = false,
  legMode = "idle",
  legPhase = 0,
  leftUpperZ = -0.35,
  leftElbowZ = 0.38,
  rightUpperZ = 0.35,
  rightElbowZ = -0.38,
  leftArmX = 0,
  rightArmX = 0,
  leftHand = "fist",
  rightHand = "fist",
  chokeOrbScale = 0,
  sueBlast = false,
  doomSparks = false,
  strangeMandala = false,
  wandaChaos = false,
  sentryAura = false,
  capShield = false,
  charlesChair = false,
  lokiAwakened = false,
  t = 0,
}) => {
  const isDoom = hero === "doom";
  const isSpidey = hero === "spidey";
  const isKid = hero === "franklin";
  const effScale = isKid ? scale * 0.72 : isDoom ? scale * 1.12 : scale;

  const torsoTex = useMemo(() => {
    if (hero === "doom") return getDoomTorsoTex();
    if (hero === "sue" || hero === "reed" || hero === "franklin") return getF4TorsoTex(hero);
    if (hero === "strange") return getStrangeTorsoTex();
    if (hero === "wanda") return getWandaTorsoTex();
    if (hero === "spidey") return getSpideyTorsoTex();
    if (hero === "sentry") return getSentryTorsoTex();
    if (hero === "charles") return getCharlesTorsoTex();
    if (hero === "steve") return getSteveTorsoTex();
    return getLokiTorsoTex(lokiAwakened);
  }, [hero, lokiAwakened]);

  const headTex = useMemo(() => {
    if (hero === "doom") return getDoomHeadTex(expr, sweat);
    if (hero === "spidey") return getSpideyMaskTex();
    return getHumanHeadTex(hero, expr, eyeShiftX, sweat);
  }, [hero, expr, eyeShiftX, sweat]);

  const shieldTex = useMemo(() => getCapShieldTex(), []);
  const portalTex = useMemo(() => getPortalRingTex(), []);

  const yDrop = legMode === "kneel" ? -0.22 : 0;
  const torsoW = isDoom ? 1.62 : 1.38;
  const headW  = isDoom ? 1.46 : 1.28;
  const shX    = isDoom ? 0.36 : 0.25;
  const limbR  = isDoom ? 0.049 : 0.040;

  // Hand props / glowing magic effects attached directly to rubber-hose wrists!
  const leftProp = capShield ? (
    <CutoutLayer texture={shieldTex} w={0.94} h={0.94} position={[0, 0, 0.08]} rimDepth={0.026} />
  ) : sueBlast ? (
    <mesh>
      <sphereGeometry args={[0.16, 14, 12]} />
      <meshStandardMaterial color="#b8f8ff" emissive="#38e8ff" emissiveIntensity={3.4} transparent opacity={0.82} toneMapped={false} />
    </mesh>
  ) : wandaChaos ? (
    <mesh>
      <sphereGeometry args={[0.17, 12, 10]} />
      <meshStandardMaterial color="#ff9ea8" emissive="#ff1a2c" emissiveIntensity={3.8} transparent opacity={0.88} toneMapped={false} />
    </mesh>
  ) : undefined;

  const rightProp = sueBlast ? (
    <group>
      <mesh>
        <sphereGeometry args={[0.19, 14, 12]} />
        <meshStandardMaterial color="#b8f8ff" emissive="#38e8ff" emissiveIntensity={3.6} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0, 0.25]} intensity={4.5} distance={7.0} color="#48eeff" />
    </group>
  ) : doomSparks ? (
    <mesh scale={0.6 + 0.4 * Math.abs(Math.sin(t * 22))}>
      <octahedronGeometry args={[0.15, 0]} />
      <meshStandardMaterial color="#a7f3d0" emissive="#22f578" emissiveIntensity={3.6} toneMapped={false} />
    </mesh>
  ) : strangeMandala ? (
    <mesh rotation={[0, 0, t * 4.5]}>
      <planeGeometry args={[0.92, 0.92]} />
      <meshStandardMaterial
        map={portalTex}
        color="#ffd27a"
        emissive="#ff7b14"
        emissiveIntensity={2.8}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  ) : wandaChaos ? (
    <mesh>
      <sphereGeometry args={[0.17, 12, 10]} />
      <meshStandardMaterial color="#ff9ea8" emissive="#ff1a2c" emissiveIntensity={3.8} transparent opacity={0.88} toneMapped={false} />
    </mesh>
  ) : undefined;

  return (
    <group position={position} rotation={rotation} scale={effScale}>
      {/* Professor X's Iconic 3D Metallic Gold Hoverchair! */}
      {charlesChair && (
        <group position={[0, 0.08, -0.08]}>
          <mesh position={[0, 0.56, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.18, 0.82]} />
            <meshStandardMaterial color="#d4a020" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.24, -0.34]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 1.28, 0.16]} />
            <meshStandardMaterial color="#d4a020" metalness={0.82} roughness={0.28} />
          </mesh>
          {[-0.50, 0.50].map((ax, i) => (
            <mesh key={i} position={[ax, 0.92, 0.08]} castShadow>
              <boxGeometry args={[0.14, 0.48, 0.86]} />
              <meshStandardMaterial color="#b88414" metalness={0.82} roughness={0.32} />
            </mesh>
          ))}
          {/* Glowing blue anti-gravity thrusters underneath chair */}
          {[-0.32, 0.32].map((ax, i) => (
            <mesh key={`th${i}`} position={[ax, 0.42, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.12, 0.08, 12]} />
              <meshStandardMaterial color="#a5f3fc" emissive="#38bdf8" emissiveIntensity={3.2} toneMapped={false} />
            </mesh>
          ))}
        </group>
      )}

      {/* Silky gchar.py rubber-hose legs + oval black boots */}
      <RubberHoseLegs3D
        hipY={legMode === "kneel" ? 0.46 : 0.66}
        hipSpread={isDoom ? 0.19 : 0.15}
        radius={limbR}
        mode={legMode}
        phase={legPhase}
      />

      {/* Compact flat-cel capsule torso */}
      <CutoutLayer texture={torsoTex} w={torsoW} h={torsoW} position={[0, 1.02 + yDrop, 0]} rimDepth={isDoom ? 0.036 : 0.026} />

      {/* Hinged rubber-hose left & right arms */}
      <RubberHoseArm3D
        shoulder={[-shX, 1.18 + yDrop, 0.03]}
        upperZ={leftUpperZ}
        elbowZ={leftElbowZ}
        angleX={leftArmX}
        upperLen={isDoom ? 0.38 : 0.33}
        foreLen={isDoom ? 0.38 : 0.33}
        radius={limbR}
        handPose={leftHand}
        handProp={leftProp}
      />
      <RubberHoseArm3D
        shoulder={[shX, 1.18 + yDrop, 0.045]}
        upperZ={rightUpperZ}
        elbowZ={rightElbowZ}
        angleX={rightArmX}
        upperLen={isDoom ? 0.38 : 0.33}
        foreLen={isDoom ? 0.38 : 0.33}
        radius={limbR}
        handPose={rightHand}
        handProp={rightProp}
      />

      {/* Big iconic gchar.py cel-shaded round head */}
      <group position={[0, (isDoom ? 1.84 : 1.75) + yDrop, 0.058]} rotation={[0, 0, headTilt]}>
        <CutoutLayer texture={headTex} w={headW} h={headW} rimDepth={isDoom ? 0.038 : 0.028} />

        {/* Visible Translucent Cyan Invisible-Shield Choke Orb right over Doom's airways/mask! */}
        {isDoom && chokeOrbScale > 0.01 && (
          <group position={[0, -0.14, 0.22]} scale={chokeOrbScale}>
            <mesh>
              <sphereGeometry args={[0.38, 22, 16]} />
              <meshStandardMaterial
                color="#7ceeff"
                emissive="#22d3ee"
                emissiveIntensity={2.2}
                transparent
                opacity={0.44}
                roughness={0.08}
                toneMapped={false}
              />
            </mesh>
            <mesh rotation={[t * 2.5, t * 1.8, 0]}>
              <torusGeometry args={[0.42, 0.022, 8, 28]} />
              <meshStandardMaterial color="#e0fcff" emissive="#4ceeff" emissiveIntensity={3.5} toneMapped={false} />
            </mesh>
            <pointLight position={[0, 0, 0.25]} intensity={5.5} distance={6.5} color="#48eeff" />
          </group>
        )}
      </group>

      {/* Radiant Golden Sentry Cosmic Aura */}
      {sentryAura && (
        <group position={[0, 1.35, -0.08]}>
          <mesh>
            <sphereGeometry args={[1.15, 20, 14]} />
            <meshBasicMaterial color="#ffca42" transparent opacity={0.14} depthWrite={false} />
          </mesh>
          <pointLight position={[0, 0.2, 0.65]} intensity={7.5} distance={12} decay={1.6} color="#ffbe38" />
        </group>
      )}
    </group>
  );
};
