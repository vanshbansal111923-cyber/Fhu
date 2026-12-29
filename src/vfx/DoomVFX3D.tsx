import React, { useMemo } from "react";
import * as THREE from "three";
import { getPortalRingTex } from "../textures/doomPbrTextures";

// Radiant Emerald-Gold World Heart Orb (Shots 19 & 21!)
export const WorldHeart3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  t: number;
}> = ({ position, scale = 1, t }) => {
  const pulse = 1 + Math.sin(t * 7.5) * 0.08;
  return (
    <group position={position} scale={scale}>
      <mesh scale={pulse}>
        <octahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#e6fff2" emissive="#22f578" emissiveIntensity={3.8} toneMapped={false} />
      </mesh>
      <mesh rotation={[t * 1.8, t * 1.4, 0]}>
        <torusGeometry args={[0.35, 0.024, 8, 28]} />
        <meshStandardMaterial color="#fff3b0" emissive="#f5be2e" emissiveIntensity={3.2} toneMapped={false} />
      </mesh>
      <mesh rotation={[-t * 1.5, t * 2.1, 0.7]}>
        <torusGeometry args={[0.42, 0.018, 8, 28]} />
        <meshStandardMaterial color="#a7f3d0" emissive="#22f578" emissiveIntensity={2.8} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0, 0.25]} intensity={7.5} distance={10} decay={1.6} color="#36f582" />
    </group>
  );
};

// Spinning Fiery Orange Doctor Strange Sling-Ring Portal
export const SlingRingPortal3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  openProgress?: number;
  t: number;
}> = ({ position, rotation = [0, 0, 0], radius = 2.1, openProgress = 1, t }) => {
  const tex = useMemo(() => getPortalRingTex(), []);
  const sc = Math.max(0.01, openProgress) * radius;
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[0, 0, -t * 3.8]} scale={[sc * 2.15, sc * 2.15, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={tex}
          color="#ffb347"
          emissive="#ff7b14"
          emissiveIntensity={2.8}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, 0.04]} rotation={[0, 0, t * 5.0]} scale={[sc * 2.0, sc * 2.0, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={tex}
          color="#fff3b0"
          emissive="#ffaa22"
          emissiveIntensity={2.2}
          transparent
          opacity={0.7}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <pointLight position={[0, 0, 1.0]} intensity={9.0 * openProgress} distance={14} decay={1.6} color="#ff9630" />
    </group>
  );
};

// Concentric Glowing Blue Psychic Telepathic Mind-Link Waves (Professor X -> Sentry!)
export const PsychicMindLink3D: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  count?: number;
}> = ({ from, to, t, count = 6 }) => {
  const { pts, quat } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    return { pts: { a, b }, quat: q };
  }, [from[0], from[1], from[2], to[0], to[1], to[2]]);

  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const frac = ((t * 0.65 + i / count) % 1.0);
        const pos = pts.a.clone().lerp(pts.b, frac);
        const r = 0.24 + Math.sin(frac * Math.PI) * 0.42;
        const op = Math.sin(frac * Math.PI) * 0.85;
        return (
          <mesh key={i} position={[pos.x, pos.y, pos.z]} quaternion={quat}>
            <torusGeometry args={[r, 0.022, 8, 28]} />
            <meshStandardMaterial
              color="#bae6fd"
              emissive="#38bdf8"
              emissiveIntensity={3.2}
              transparent
              opacity={op}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
};

// Sue Storm Invisible Cyan Force-Field Projection Stream (Shot 3 & Shot 8!)
export const CyanForceBeam3D: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  t: number;
}> = ({ from, to, t }) => {
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const l = Math.max(0.1, dir.length());
    const m = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { mid: [m.x, m.y, m.z] as [number, number, number], quat: q, len: l };
  }, [from[0], from[1], from[2], to[0], to[1], to[2]]);

  return (
    <group position={mid} quaternion={quat}>
      <mesh>
        <cylinderGeometry args={[0.04, 0.14, len, 10]} />
        <meshStandardMaterial color="#e0fcff" emissive="#38e8ff" emissiveIntensity={3.0} transparent opacity={0.48} toneMapped={false} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const y = -len * 0.45 + (((t * 1.4 + i * 0.25) % 1) * len * 0.9);
        return (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.16, 0.016, 6, 18]} />
            <meshStandardMaterial color="#e0fcff" emissive="#4ceeff" emissiveIntensity={3.4} transparent opacity={0.78} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};
