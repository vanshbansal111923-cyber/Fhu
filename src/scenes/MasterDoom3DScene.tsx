import React from "react";
import { useThree } from "@react-three/fiber";
import {
  EffectComposer,
  Bloom,
  Vignette,
  BrightnessContrast,
  HueSaturation,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import syncData from "../data/sync.json";
import {
  VaultSet3D,
  OverlookSet3D,
  SpaceIncursionSet3D,
  RuinedTvaSet3D,
  EndOfTimeLokiSet3D,
} from "../sets/DoomWorlds3D";
import { GcharMarvelPuppet3D } from "../components/DoomPuppetRigs";
import {
  WorldHeart3D,
  SlingRingPortal3D,
  PsychicMindLink3D,
  CyanForceBeam3D,
} from "../vfx/DoomVFX3D";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export const MasterDoom3DScene: React.FC<{ t: number }> = ({ t }) => {
  const { camera, scene } = useThree();
  const s = syncData.shots;

  const ordered: Array<[number, number]> = [
    [1,  s.s01_hook_standoff],
    [2,  s.s02_vault_frozen_heroes],
    [3,  s.s03_invisible_airway_shield],
    [4,  s.s04_doom_clawing_mask],
    [5,  s.s05_sue_refuses_no_witches],
    [6,  s.s06_doom_dead],
    [7,  s.s07_min2_sue_no_celebrate],
    [8,  s.s08_shatter_reed_franklin],
    [9,  s.s09_free_strange_wanda_spidey],
    [10, s.s10_heroes_escape_portal],
    [11, s.s11_incursion_sky_overlook],
    [12, s.s12_earths_hurtling_space],
    [13, s.s13_min3_nobody_left],
    [14, s.s14_sentry_charles_link],
    [15, s.s15_charles_undisturbed],
    [16, s.s16_sentry_holds_earths],
    [17, s.s17_both_universes_survive],
    [18, s.s18_min4_steve_knows],
    [19, s.s19_world_heart_ruined_tva],
    [20, s.s20_loki_lifeless_throne],
    [21, s.s21_place_world_heart],
    [22, s.s22_loki_awakens_yggdrasil],
  ];

  let shot = 1;
  let shotStart = 0;
  let shotEnd = syncData.durationSeconds;
  for (let i = 0; i < ordered.length; i++) {
    if (t >= ordered[i][1]) {
      shot = ordered[i][0];
      shotStart = ordered[i][1];
      shotEnd = i + 1 < ordered.length ? ordered[i + 1][1] : syncData.durationSeconds;
    }
  }
  const lt = Math.max(0, t - shotStart);
  const dur = Math.max(0.25, shotEnd - shotStart);
  const p = clamp01(lt / dur);
  const ep = easeOut(p);
  const bob = Math.sin(t * 4.2) * 0.03;

  // Determine active 3D set
  const inVault    = shot >= 1 && shot <= 10;
  const inOverlook = shot === 11 || (shot >= 13 && shot <= 15) || shot === 18;
  const inSpace    = shot === 12 || shot === 16 || shot === 17;
  const inTva      = shot === 19;
  const inLoki     = shot >= 20;

  // Dynamic Cinematic Lighting & Fog per Set/Beat
  let fogHex = "#0c141d";
  let fogDensity = 0.022;
  let keyCol = "#d8f2ff";
  let keyInt = 2.75;
  let hemiSky = "#7cc4e8";
  let hemiGround = "#16242b";
  let rimCol = "#26e872";
  let rimInt = 1.65;

  if (inOverlook) {
    fogHex = shot === 18 ? "#28191d" : "#421614";
    fogDensity = 0.018;
    keyCol = shot === 14 ? "#ffdf9e" : "#ff9b70";
    keyInt = 2.85;
    hemiSky = "#d96a52";
    hemiGround = "#261414";
    rimCol = shot === 15 ? "#4ceeff" : "#ff4422";
    rimInt = 1.9;
  } else if (inSpace) {
    fogHex = "#050914";
    fogDensity = 0.004;
    keyCol = "#fff7e6";
    keyInt = 2.95;
    hemiSky = "#74a8e8";
    hemiGround = "#0a1020";
    rimCol = shot === 16 ? "#ffbe3b" : "#38bdf8";
    rimInt = 1.5;
  } else if (inTva) {
    fogHex = "#2e2014";
    fogDensity = 0.020;
    keyCol = "#ffd08a";
    keyInt = 2.95;
    hemiSky = "#d4a464";
    hemiGround = "#2b1d12";
    rimCol = "#38f588";
    rimInt = 1.8;
  } else if (inLoki) {
    const awake = shot === 22;
    fogHex = awake ? "#081c14" : "#0a1014";
    fogDensity = 0.015;
    keyCol = "#e4f0ff"; // Neutral crisp key keeps Loki's face skin clean (never green-washed!)
    keyInt = awake ? 2.55 : 2.05;
    hemiSky = awake ? "#5eead4" : "#5c7085";
    hemiGround = "#0d1614";
    rimCol = "#22f578";
    rimInt = awake ? 2.6 : 0.9;
  }

  // Camera Trauma Shake on dramatic choke & shatter impacts
  const shakeAmp =
    shot === 4 ? 0.045 :
    shot === 8 && p > 0.16 && p < 0.45 ? (1 - (p - 0.16) / 0.29) * 0.15 :
    shot === 9 && p > 0.12 && p < 0.42 ? (1 - (p - 0.12) / 0.30) * 0.14 :
    shot === 16 ? 0.028 :
    shot === 22 && p < 0.15 ? (1 - p / 0.15) * 0.14 : 0;
  const sx = shakeAmp > 0 ? Math.sin(t * 104) * shakeAmp : 0;
  const sy = shakeAmp > 0 ? Math.cos(t * 92) * shakeAmp : 0;

  // =========================================================================
  // 22-SHOT CINEMATIC 3D CAMERA CHOREOGRAPHY (ZERO BACK-OF-HEAD / CROPPED BUGS!)
  // =========================================================================
  let camPos: [number, number, number] = [0, 1.5, 6.2];
  let camLook: [number, number, number] = [0, 1.35, 0];
  let camRoll = 0;

  if (shot === 1) {
    // Low-angle 3D orbital push-in framing BOTH Sue (left) & Doom (right) + pods behind!
    const a = -0.26 + p * 0.44;
    const rad = 5.8 - p * 0.85;
    camPos = [Math.sin(a) * rad, 1.05 + p * 0.35, Math.cos(a) * rad + 0.4];
    camLook = [0.0, 1.35, -0.4];
  } else if (shot === 2) {
    if (p < 0.58) {
      const sp = p / 0.58;
      camPos = lerp3([-4.8, 1.55, -2.2], [-1.0, 1.45, -3.2], sp);
      camLook = lerp3([-4.0, 1.35, -5.8], [-1.9, 1.25, -7.0], sp);
    } else {
      // Crisp FRONT close-up on Sue's furious glowing cyan eyes!
      const sp = (p - 0.58) / 0.42;
      camPos = lerp3([-0.55, 1.65, 2.9], [-0.25, 1.68, 2.25], sp);
      camLook = [-0.4, 1.65, -0.8];
    }
  } else if (shot === 3) {
    // Dynamic 3/4 push-in from Sue's cyan blast onto Doom's expanding airway choke orb!
    camPos = lerp3([-0.6, 1.48, 5.4], [0.95, 1.68, 3.35], ep);
    camLook = lerp3([0.0, 1.42, 0.0], [1.25, 1.68, -0.2], ep);
  } else if (shot === 4) {
    // Dramatic Dutch-tilt close-up on kneeling Doom violently clawing at his mask!
    camPos = lerp3([-1.3, 1.58, 3.9], [0.85, 1.32, 3.25], p);
    camLook = [0.0, 1.55 - ep * 0.25, 0.0];
    camRoll = -0.09;
  } else if (shot === 5) {
    // Cold slow dolly-in onto Sue's FRONT unblinking face with EMPTY vault doorway behind her!
    camPos = lerp3([0.85, 1.62, 4.4], [0.22, 1.68, 2.95], p);
    camLook = [0.0, 1.62, -0.8];
  } else if (shot === 6) {
    // Floor-level FRONT-SIDE pull-back showing Doom's dead dark faceplate clearly!
    camPos = lerp3([0.4, 0.92, 3.2], [1.6, 2.25, 5.2], p);
    camLook = [0.0, 0.45, 0.0];
  } else if (shot === 7) {
    // Tight front close-up on Sue turning decisively away
    camPos = lerp3([-0.55, 1.68, 3.3], [0.45, 1.68, 3.1], p);
    camLook = [0.0, 1.62, 0.0];
  } else if (shot === 8) {
    // Tracking lateral 3D dolly across shattering Reed & Franklin stasis chambers!
    camPos = lerp3([-5.8, 1.48, -1.0], [-0.4, 1.62, -1.6], p);
    camLook = [-2.8, 1.35, -5.8];
  } else if (shot === 9) {
    // Sweeping wide crane shot as Strange, Wanda & Spider-Man burst free!
    camPos = lerp3([5.8, 1.65, -1.0], [-0.6, 2.25, -0.8], p);
    camLook = [2.1, 1.35, -6.2];
  } else if (shot === 10) {
    // Low-angle hero shot framing the fiery Doctor Strange escape portal & escaping heroes!
    camPos = lerp3([-2.4, 1.15, -3.5], [1.6, 1.55, -4.6], p);
    camLook = [0.0, 1.95, -11.5];
  } else if (shot === 11) {
    // 3/4 FRONT-ANGLED overlook shot (sees shocked faces + colossal red Earth-828 above!)
    camPos = lerp3([-2.4, 1.15, 4.8], [0.8, 1.05, 5.2], p);
    camLook = lerp3([0.0, 1.55, 0.0], [0.0, 5.2, -12.0], ep);
  } else if (shot === 12) {
    // Wide orbital 3D space push-in on Earth-616 & Earth-828 hurtling together!
    camPos = lerp3([-2.4, 3.2, 20.5], [1.8, 2.6, 15.8], p);
    camLook = [0.0, 2.2, 0.0];
  } else if (shot === 13) {
    // Slow dramatic pan across Reed, Sue & Strange on red-lit overlook (3/4 front!)
    camPos = lerp3([-2.8, 1.55, 5.1], [2.8, 1.58, 5.1], p);
    camLook = [0.0, 1.48, 0.0];
  } else if (shot === 14) {
    // Wide diagonal 2-shot framing BOTH golden Sentry (left) AND Professor X in hoverchair (right) cleanly!
    camPos = lerp3([-1.8, 1.45, 6.2], [1.4, 1.68, 5.9], p);
    camLook = [0.1, 1.45, 0.0];
  } else if (shot === 15) {
    // Smooth 44-deg serene 3D orbit around undisturbed Professor X meditating!
    const a = -0.38 + p * 0.76;
    camPos = [Math.sin(a) * 4.7, 1.65, Math.cos(a) * 4.7];
    camLook = [0.0, 1.55, 0.0];
  } else if (shot === 16) {
    // Monumental 3D pull-back revealing golden Sentry holding BOTH textured Earths apart!
    camPos = lerp3([0.0, 2.35, 9.5], [1.6, 3.2, 19.8], ep);
    camLook = [0.0, 2.25, 0.0];
  } else if (shot === 17) {
    // Peaceful crane pull-out as Earths drift safely back apart into calm stars!
    camPos = lerp3([0.0, 2.6, 18.8], [0.0, 3.6, 24.5], p);
    camLook = [0.0, 2.2, 0.0];
  } else if (shot === 18) {
    // Tight 3/4 front push-in on solemn Steve Rogers with Doom's dark spire behind him!
    camPos = lerp3([-1.4, 1.55, 4.4], [-0.4, 1.68, 3.25], p);
    camLook = [0.1, 1.55, -0.4];
  } else if (shot === 19) {
    // Angled 3/4 FRONT tracking dolly down the Ruined TVA Corridor as heroes carry the glowing World Heart!
    const walkZ = lerp(3.5, -5.0, p);
    camPos = [lerp(-2.2, 1.4, p), 1.68, walkZ + 5.2];
    camLook = [0.0, 1.55, walkZ - 1.5];
  } else if (shot === 20) {
    // Reverent slow dolly-in onto lifeless Loki slumped on the black obsidian throne!
    camPos = lerp3([-0.9, 1.95, 2.8], [0.3, 1.85, 0.45], p);
    camLook = [0.0, 1.85, -3.1];
  } else if (shot === 21) {
    // Intimate 3/4 side close-up as Steve presses the glowing World Heart into Loki's chest!
    camPos = lerp3([2.4, 1.95, -0.4], [1.65, 1.90, -1.2], p);
    camLook = [-0.25, 1.78, -2.95];
  } else {
    // Shot 22 Two-Beat Finale: (A) Emerald Eyes Snap Open -> (B) Grand Yggdrasil Multiverse Tree Crane Pull-Back!
    if (p < 0.36) {
      const sp = p / 0.36;
      camPos = lerp3([0.0, 2.15, -0.6], [0.0, 2.18, -1.15], sp);
      camLook = [0.0, 2.12, -3.1];
    } else {
      const sp = (p - 0.36) / 0.64;
      camPos = lerp3([0.0, 2.35, 3.6], [1.8, 4.65, 10.6], easeOut(sp));
      camLook = [0.0, 3.25, -3.4];
    }
  }

  // Synchronous camera & fog update before render
  camera.position.set(camPos[0] + sx, camPos[1] + sy, camPos[2]);
  camera.lookAt(camLook[0], camLook[1], camLook[2]);
  if (camRoll !== 0) camera.rotation.z += camRoll;
  camera.updateMatrixWorld();

  if (scene.fog && scene.fog instanceof THREE.FogExp2) {
    scene.fog.color.set(fogHex);
    scene.fog.density = fogDensity;
  }

  const camYaw = Math.atan2(camPos[0] - camLook[0], camPos[2] - camLook[2]);
  const gentleYaw = Math.max(-0.46, Math.min(0.46, camYaw * 0.72));

  // Vault shatter progression helper
  const vaultShatterPair =
    shot < 8 ? 0 :
    shot === 8 ? clamp01((p - 0.16) / 0.84) : 1;
  const vaultShatterOthers =
    shot < 9 ? 0 :
    shot === 9 ? clamp01((p - 0.12) / 0.88) : 1;

  // Render trapped / freeing prisoners inside Vault shots (1..9)
  const renderVaultPrisoners = () => {
    const pods: Array<{ hero: "reed" | "franklin" | "spidey" | "strange" | "wanda"; pos: [number, number, number]; sp: number }> = [
      { hero: "reed",     pos: [-4.0, 0, -5.8], sp: vaultShatterPair },
      { hero: "franklin", pos: [-1.9, 0, -7.0], sp: vaultShatterPair },
      { hero: "spidey",   pos: [ 0.0, 0, -7.8], sp: vaultShatterOthers },
      { hero: "strange",  pos: [ 1.9, 0, -7.0], sp: vaultShatterOthers },
      { hero: "wanda",    pos: [ 4.0, 0, -5.8], sp: vaultShatterOthers },
    ];
    return pods.map((pd) => {
      const stepZ = easeOut(pd.sp) * 1.9;
      return (
        <GcharMarvelPuppet3D
          key={pd.hero}
          hero={pd.hero}
          position={[pd.pos[0], pd.sp > 0.05 ? 0 : 0.24, pd.pos[2] + stepZ]}
          rotation={[0, pd.pos[0] < 0 ? 0.18 : -0.18, 0]}
          expr={pd.sp > 0.15 ? "relieved" : "shocked"}
          leftUpperZ={pd.sp > 0.15 ? -0.75 : -0.25}
          leftElbowZ={pd.sp > 0.15 ? -0.65 : 0.35}
          rightUpperZ={pd.sp > 0.15 ? 0.85 : 0.25}
          rightElbowZ={pd.sp > 0.15 ? 0.55 : -0.35}
          strangeMandala={pd.hero === "strange" && pd.sp > 0.2}
          wandaChaos={pd.hero === "wanda" && pd.sp > 0.2}
          t={t}
        />
      );
    });
  };

  return (
    <>
      <color attach="background" args={[fogHex]} />
      <fogExp2 attach="fog" args={[fogHex, fogDensity]} />

      {/* HIGH-CONTRAST 3-POINT CINEMA LIGHTING */}
      <hemisphereLight args={[hemiSky, hemiGround, 0.95]} />
      <directionalLight
        position={[-6.5, 11.5, 8.0]}
        intensity={keyInt}
        color={keyCol}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0007}
      />
      <directionalLight position={[6.5, 5.5, -8.0]} intensity={rimInt} color={rimCol} />

      {/* ==================== ACTIVE 3D PBR MOVIE SET ==================== */}
      {inVault && <VaultSet3D shatterPair={vaultShatterPair} shatterOthers={vaultShatterOthers} t={t} />}
      {inOverlook && <OverlookSet3D t={t} />}
      {inSpace && (
        <SpaceIncursionSet3D
          gap={
            shot === 12 ? lerp(7.2, 5.1, ep) :
            shot === 16 ? lerp(5.2, 6.2, ep) :
            lerp(6.4, 9.8, ep)
          }
          riftScale={
            shot === 12 ? 0.85 + 0.22 * ep :
            shot === 16 ? 1.12 - 0.18 * ep :
            Math.max(0.0, 1.0 - ep * 1.15)
          }
          showSealRings={shot === 16}
          t={t}
        />
      )}
      {inTva && <RuinedTvaSet3D t={t} />}
      {inLoki && (
        <EndOfTimeLokiSet3D
          awakened={shot === 22}
          surge={shot === 22 ? easeOut(clamp01(p * 1.6)) : 0}
          t={t}
        />
      )}

      {/* ==================== ACT 1: DOOM'S VAULT (SHOTS 1–6) ==================== */}
      {shot === 1 && (
        <>
          {renderVaultPrisoners()}
          <GcharMarvelPuppet3D
            hero="sue"
            position={[-1.15, bob, 0.75]}
            rotation={[0, gentleYaw + 0.28, 0]}
            expr="cyan_power"
            leftUpperZ={-0.75}
            leftElbowZ={-0.65}
            rightUpperZ={1.32 + Math.sin(t * 5) * 0.1}
            rightElbowZ={0.35}
            rightHand="open"
            sueBlast
            t={t}
          />
          <GcharMarvelPuppet3D
            hero="doom"
            position={[1.25, bob * 0.6, -0.45]}
            rotation={[0, gentleYaw - 0.28, 0]}
            expr="fierce"
            leftUpperZ={-1.15}
            leftElbowZ={-0.45}
            rightUpperZ={0.75}
            rightElbowZ={0.55}
            doomSparks
            t={t}
          />
        </>
      )}

      {shot === 2 && (
        <>
          {renderVaultPrisoners()}
          <GcharMarvelPuppet3D
            hero="sue"
            position={[-0.4, bob * 0.5, -0.8]}
            rotation={[0, gentleYaw, 0]}
            expr={p > 0.55 ? "cyan_power" : "shocked"}
            leftUpperZ={-0.85 - ep * 0.35}
            leftElbowZ={-0.65}
            rightUpperZ={0.85 + ep * 0.35}
            rightElbowZ={0.65}
            leftHand="open"
            rightHand="open"
            sueBlast={p > 0.5}
            t={t}
          />
        </>
      )}

      {shot === 3 && (
        <>
          {renderVaultPrisoners()}
          <GcharMarvelPuppet3D
            hero="sue"
            position={[-1.55, bob * 0.5, 0.45]}
            rotation={[0, gentleYaw + 0.26, 0]}
            expr="cyan_power"
            leftUpperZ={-0.55}
            leftElbowZ={-0.65}
            rightUpperZ={1.35}
            rightElbowZ={0.22}
            rightHand="open"
            sueBlast
            t={t}
          />
          <GcharMarvelPuppet3D
            hero="doom"
            position={[1.30, 0, -0.20]}
            rotation={[0, gentleYaw - 0.26, 0]}
            expr="choking"
            sweat
            chokeOrbScale={0.18 + ep * 0.88}
            leftUpperZ={-1.25 * ep}
            leftElbowZ={-1.45 * ep}
            rightUpperZ={1.25 * ep}
            rightElbowZ={1.45 * ep}
            leftHand="open"
            rightHand="open"
            t={t}
          />
          <CyanForceBeam3D from={[-0.85, 1.32, 0.45]} to={[1.15, 1.72, -0.05]} t={t} />
        </>
      )}

      {shot === 4 && (
        <>
          {renderVaultPrisoners()}
          <GcharMarvelPuppet3D
            hero="doom"
            position={[0.0, 0, 0.0]}
            rotation={[0, gentleYaw, 0]}
            legMode="kneel"
            headTilt={Math.sin(t * 26) * 0.08}
            expr="choking"
            sweat
            chokeOrbScale={1.04 + Math.sin(t * 14) * 0.08}
            leftUpperZ={-1.45 - Math.sin(t * 22) * 0.14}
            leftElbowZ={-1.65}
            rightUpperZ={1.45 + Math.sin(t * 22) * 0.14}
            rightElbowZ={1.65}
            leftHand="open"
            rightHand="open"
            doomSparks={p < 0.72}
            t={t}
          />
        </>
      )}

      {shot === 5 && (
        <>
          {renderVaultPrisoners()}
          {/* Cold unblinking Sue holding focus — EMPTY dark archway clearly visible behind her! */}
          <GcharMarvelPuppet3D
            hero="sue"
            position={[0.0, bob * 0.3, -0.8]}
            rotation={[0, gentleYaw, 0]}
            expr="cyan_power"
            leftUpperZ={-0.78}
            leftElbowZ={-0.88}
            rightUpperZ={0.78}
            rightElbowZ={0.88}
            leftArmX={-0.45}
            rightArmX={-0.45}
            leftHand="open"
            rightHand="open"
            sueBlast
            t={t}
          />
        </>
      )}

      {shot === 6 && (
        <>
          {renderVaultPrisoners()}
          {/* Collapsed Doom lying side-up so his DEAD dark steel mask is unmistakably visible! */}
          <GcharMarvelPuppet3D
            hero="doom"
            position={[0.0, 0.32, 0.0]}
            rotation={[-0.25, 0.25, 1.48 * easeOut(clamp01(p * 1.6))]}
            expr={p > 0.30 ? "dead" : "choking"}
            leftUpperZ={-0.75}
            leftElbowZ={0.55}
            rightUpperZ={0.85}
            rightElbowZ={-0.45}
            t={t}
          />
        </>
      )}

      {/* ==================== ACT 2: MINUTE 2 — ESCAPE & INCURSION (SHOTS 7–12) ==================== */}
      {shot === 7 && (
        <>
          {renderVaultPrisoners()}
          <GcharMarvelPuppet3D
            hero="sue"
            position={[0.0, bob * 0.4, 0.0]}
            rotation={[0, lerp(0.15, -0.65, ep), 0]}
            expr="solemn"
            leftUpperZ={-0.38}
            leftElbowZ={0.45}
            rightUpperZ={0.42}
            rightElbowZ={-0.45}
            t={t}
          />
        </>
      )}

      {shot === 8 && (
        <>
          {renderVaultPrisoners()}
          <GcharMarvelPuppet3D
            hero="sue"
            position={[-2.9, 0, -2.1]}
            rotation={[0, 0.35, 0]}
            expr="cyan_power"
            leftUpperZ={-1.15}
            leftElbowZ={-0.45}
            rightUpperZ={1.25}
            rightElbowZ={0.35}
            sueBlast
            t={t}
          />
          {p > 0.12 && p < 0.65 && <CyanForceBeam3D from={[-2.4, 1.25, -2.3]} to={[-3.2, 1.4, -5.9]} t={t} />}
        </>
      )}

      {shot === 9 && <>{renderVaultPrisoners()}</>}

      {shot === 10 && (
        <>
          <SlingRingPortal3D position={[0.0, 2.25, -12.0]} radius={2.35} openProgress={Math.min(1, p * 2.5 + 0.4)} t={t} />
          <GcharMarvelPuppet3D
            hero="strange"
            position={[2.35, 0, -9.8]}
            rotation={[0, -0.35, 0]}
            expr="determined"
            leftUpperZ={-1.15}
            leftElbowZ={-0.45}
            rightUpperZ={1.35}
            rightElbowZ={0.35}
            strangeMandala
            t={t}
          />
          {[
            { hero: "sue" as const, x: -0.7, dz: 0.0 },
            { hero: "franklin" as const, x: 0.0, dz: 0.8 },
            { hero: "reed" as const, x: 0.8, dz: 1.5 },
            { hero: "wanda" as const, x: -1.4, dz: 2.2 },
            { hero: "spidey" as const, x: 1.3, dz: 2.6 },
          ].map((h, i) => (
            <GcharMarvelPuppet3D
              key={h.hero}
              hero={h.hero}
              position={[h.x, 0, -5.8 - ep * 5.2 + h.dz]}
              rotation={[0, 0.25 * (i % 2 === 0 ? 1 : -1), 0]}
              legMode="run"
              legPhase={t * 11 + i}
              expr="determined"
              wandaChaos={h.hero === "wanda"}
              t={t}
            />
          ))}
        </>
      )}

      {shot === 11 && (
        <>
          <GcharMarvelPuppet3D hero="sue"     position={[-1.45, bob, 0.2]} rotation={[0, 0.28, 0]} headTilt={0.12} expr="shocked" sweat leftUpperZ={-0.65} leftElbowZ={-0.85} rightUpperZ={0.55} rightElbowZ={0.75} leftHand="open" rightHand="open" t={t} />
          <GcharMarvelPuppet3D hero="reed"    position={[ 0.0, bob * 0.7, -0.3]} rotation={[0, 0.08, 0]} headTilt={0.10} expr="shocked" sweat leftUpperZ={-0.55} leftElbowZ={-0.75} rightUpperZ={0.55} rightElbowZ={0.75} leftHand="open" t={t} />
          <GcharMarvelPuppet3D hero="strange" position={[ 1.5, bob, 0.2]} rotation={[0, -0.28, 0]} headTilt={0.12} expr="shocked" rightUpperZ={0.85} rightElbowZ={0.55} strangeMandala t={t} />
        </>
      )}

      {/* ==================== ACT 3: MINUTE 3 — SENTRY & PROFESSOR X (SHOTS 13–17) ==================== */}
      {shot === 13 && (
        <>
          <GcharMarvelPuppet3D hero="reed"    position={[-1.55, bob, 0.1]} rotation={[0, gentleYaw + 0.18, 0]} expr="solemn" sweat leftUpperZ={-0.48} leftElbowZ={-0.95} leftHand="palm_up" t={t} />
          <GcharMarvelPuppet3D hero="sue"     position={[ 0.0, bob * 0.8, 0.35]} rotation={[0, gentleYaw, 0]} expr="solemn" leftUpperZ={-0.42} leftElbowZ={0.55} rightUpperZ={0.42} rightElbowZ={-0.55} t={t} />
          <GcharMarvelPuppet3D hero="strange" position={[ 1.55, bob, 0.1]} rotation={[0, gentleYaw - 0.18, 0]} expr="solemn" rightUpperZ={0.75} rightElbowZ={0.65} strangeMandala t={t} />
        </>
      )}

      {shot === 14 && (
        <>
          <GcharMarvelPuppet3D
            hero="sentry"
            position={[-1.45, bob, 1.35 - ep * 0.75]}
            rotation={[0, gentleYaw + 0.22, 0]}
            expr="gold_power"
            leftUpperZ={-0.55}
            leftElbowZ={-0.55}
            rightUpperZ={0.55}
            rightElbowZ={0.55}
            sentryAura
            t={t}
          />
          <GcharMarvelPuppet3D
            hero="charles"
            position={[1.65, 0.38 + Math.sin(t * 2.5) * 0.09, -0.25]}
            rotation={[0, gentleYaw - 0.28, 0]}
            legMode="sit"
            charlesChair
            expr="focus_closed"
            leftUpperZ={-0.35}
            leftElbowZ={0.55}
            /* Right rubber-hose arm raised to touch his temple! */
            rightUpperZ={1.38}
            rightElbowZ={1.55}
            rightHand="open"
            t={t}
          />
          <PsychicMindLink3D from={[1.35, 2.05, -0.15]} to={[-1.25, 1.80, 0.75]} t={t} count={6} />
        </>
      )}

      {shot === 15 && (
        <>
          <GcharMarvelPuppet3D
            hero="charles"
            position={[0.0, 0.42 + Math.sin(t * 2.2) * 0.08, 0.0]}
            rotation={[0, gentleYaw, 0]}
            legMode="sit"
            charlesChair
            expr="focus_closed"
            leftUpperZ={-0.35}
            leftElbowZ={0.55}
            rightUpperZ={1.38}
            rightElbowZ={1.55}
            rightHand="open"
            t={t}
          />
          <PsychicMindLink3D from={[0.0, 2.15, 0.25]} to={[0.0, 2.15, 3.6]} t={t} count={5} />
          <pointLight position={[0, 2.3, 1.2]} intensity={6.5} distance={10} color="#38bdf8" />
        </>
      )}

      {shot === 16 && (
        <>
          {/* Monumental Golden Sentry hovering dead-center holding BOTH textured Earths apart! */}
          <GcharMarvelPuppet3D
            hero="sentry"
            position={[0.0, 1.0 + bob, 0.25]}
            rotation={[0, gentleYaw, 0]}
            scale={1.15}
            legMode="float"
            expr="gold_power"
            /* Both rubber-hose arms outstretched wide pushing Earth-616 & Earth-828 apart! */
            leftUpperZ={-1.52}
            leftElbowZ={-0.06}
            rightUpperZ={1.52}
            rightElbowZ={0.06}
            leftHand="open"
            rightHand="open"
            sentryAura
            t={t}
          />
        </>
      )}

      {/* ==================== ACT 4: MINUTE 4 — RUINED TVA & LOKI REVIVAL (SHOTS 18–22) ==================== */}
      {shot === 18 && (
        <GcharMarvelPuppet3D
          hero="steve"
          position={[0.0, bob * 0.5, 0.0]}
          rotation={[0, gentleYaw + 0.14, 0]}
          expr="solemn"
          capShield
          leftUpperZ={-0.75}
          leftElbowZ={-0.55}
          rightUpperZ={0.35}
          rightElbowZ={-0.35}
          t={t}
        />
      )}

      {shot === 19 && (
        <>
          {(() => {
            const walkZ = lerp(3.5, -5.0, p);
            return (
              <>
                <GcharMarvelPuppet3D
                  hero="steve"
                  position={[0.0, 0, walkZ]}
                  rotation={[0, gentleYaw, 0]}
                  legMode="run"
                  legPhase={t * 8.5}
                  expr="determined"
                  capShield
                  leftUpperZ={-0.85}
                  leftElbowZ={-0.45}
                  rightUpperZ={1.25}
                  rightElbowZ={0.35}
                  rightHand="palm_up"
                  t={t}
                />
                <GcharMarvelPuppet3D
                  hero="sue"
                  position={[-1.55, 0, walkZ - 1.1]}
                  rotation={[0, gentleYaw + 0.12, 0]}
                  legMode="run"
                  legPhase={t * 8.5 + 1.4}
                  expr="determined"
                  t={t}
                />
                <GcharMarvelPuppet3D
                  hero="strange"
                  position={[1.65, 0.32 + Math.sin(t * 3) * 0.1, walkZ - 1.2]}
                  rotation={[0, gentleYaw - 0.12, 0]}
                  legMode="float"
                  expr="determined"
                  rightUpperZ={0.95}
                  rightElbowZ={0.45}
                  strangeMandala
                  t={t}
                />
                <WorldHeart3D position={[0.45, 1.58 + Math.sin(t * 4) * 0.08, walkZ + 0.48]} scale={0.95} t={t} />
              </>
            );
          })()}
        </>
      )}

      {shot === 20 && (
        <GcharMarvelPuppet3D
          hero="loki"
          position={[0.0, 0.38, -2.95]}
          rotation={[0, gentleYaw, 0]}
          legMode="sit"
          headTilt={0.22}
          expr="lifeless"
          leftUpperZ={-0.28}
          leftElbowZ={0.55}
          rightUpperZ={0.28}
          rightElbowZ={-0.55}
          lokiAwakened={false}
          t={t}
        />
      )}

      {shot === 21 && (
        <>
          <GcharMarvelPuppet3D
            hero="loki"
            position={[0.0, 0.38, -2.95]}
            rotation={[0, 0.08, 0]}
            legMode="sit"
            headTilt={0.18 * (1 - ep * 0.35)}
            expr="lifeless"
            leftUpperZ={-0.28}
            leftElbowZ={0.55}
            rightUpperZ={0.28}
            rightElbowZ={-0.55}
            lokiAwakened={ep > 0.78}
            t={t}
          />
          <GcharMarvelPuppet3D
            hero="steve"
            position={[-1.25, 0.36, -2.15]}
            rotation={[0, 0.58, 0]}
            expr="solemn"
            capShield
            leftUpperZ={-0.65}
            leftElbowZ={-0.45}
            rightUpperZ={1.38}
            rightElbowZ={0.28}
            rightHand="open"
            t={t}
          />
          <WorldHeart3D position={lerp3([-0.55, 1.55, -2.15], [0.0, 1.48, -2.68], ep)} scale={1.0 - ep * 0.25} t={t} />
        </>
      )}

      {shot === 22 && (
        <>
          {(() => {
            const surge = easeOut(clamp01(p * 1.6));
            return (
              <>
                <GcharMarvelPuppet3D
                  hero="loki"
                  position={[0.0, 0.38, -2.95]}
                  rotation={[0, gentleYaw, 0]}
                  legMode="sit"
                  headTilt={0}
                  expr="emerald_awake"
                  lokiAwakened
                  leftUpperZ={-0.38 - surge * 1.25}
                  leftElbowZ={-0.55 * surge}
                  rightUpperZ={0.38 + surge * 1.25}
                  rightElbowZ={0.55 * surge}
                  leftHand="open"
                  rightHand="open"
                  t={t}
                />
                {p >= 0.36 && (
                  <>
                    {/* United Heroes standing angled 3/4 on obsidian platform watching the Multiverse reborn! */}
                    <GcharMarvelPuppet3D hero="steve"   position={[-2.4, 0, 1.8]} rotation={[0, 0.52, 0]} expr="relieved" capShield leftUpperZ={-0.65} leftElbowZ={-0.45} t={t} />
                    <GcharMarvelPuppet3D hero="sue"     position={[-0.85, 0, 2.2]} rotation={[0, 0.28, 0]} expr="relieved" t={t} />
                    <GcharMarvelPuppet3D hero="reed"    position={[ 0.85, 0, 2.2]} rotation={[0, -0.28, 0]} expr="relieved" t={t} />
                    <GcharMarvelPuppet3D hero="strange" position={[ 2.4, 0, 1.8]} rotation={[0, -0.52, 0]} expr="relieved" strangeMandala rightUpperZ={0.85} rightElbowZ={0.45} t={t} />
                  </>
                )}
              </>
            );
          })()}
        </>
      )}

      {/* SELECTIVE BLOOM + CINEMATIC ACES COLOR GRADING (SwiftShader-safe multisampling=0!) */}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom mipmapBlur luminanceThreshold={1.12} intensity={0.62} radius={0.56} />
        <BrightnessContrast brightness={0.02} contrast={0.10} />
        <HueSaturation saturation={0.12} />
        <Vignette eskil={false} offset={0.26} darkness={0.32} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
};
