import React, { useMemo } from "react";
import * as THREE from "three";

// Globally shared unit geometries & ink material -> ZERO per-frame GPU allocation / zero memory leak!
const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
const UNIT_SPH = new THREE.SphereGeometry(1, 8, 8);
const INK_MAT = new THREE.MeshStandardMaterial({
  color: "#141210",
  roughness: 0.88,
  metalness: 0.04,
});
const UP_VEC = new THREE.Vector3(0, 1, 0);

// Draws a silky-smooth quadratic Bezier rubber-hose limb (exact 3D twin of gchar.py's draw_thick_curve!)
export const RubberHoseCurve3D: React.FC<{
  p0: [number, number, number]; // shoulder or hip
  p1: [number, number, number]; // elbow or knee control point
  p2: [number, number, number]; // hand or foot tip
  radius?: number;
  steps?: number;
  boot?: boolean; // adds crisp gchar.py solid oval black boot at p2!
  bootFacing?: 1 | -1;
}> = ({ p0, p1, p2, radius = 0.044, steps = 6, boot = false, bootFacing = 1 }) => {
  const segments = useMemo(() => {
    const v0 = new THREE.Vector3(...p0);
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      pts.push(
        new THREE.Vector3(
          u * u * v0.x + 2 * u * t * v1.x + t * t * v2.x,
          u * u * v0.y + 2 * u * t * v1.y + t * t * v2.y,
          u * u * v0.z + 2 * u * t * v1.z + t * t * v2.z
        )
      );
    }

    const segs: Array<{ pos: [number, number, number]; quat: THREE.Quaternion; len: number }> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dir = b.clone().sub(a);
      const len = dir.length();
      if (len < 0.0005) continue;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir.normalize());
      segs.push({ pos: [mid.x, mid.y, mid.z], quat, len });
    }
    return { pts, segs };
  }, [p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], steps]);

  return (
    <group>
      {segments.segs.map((s, i) => (
        <mesh
          key={`c${i}`}
          geometry={UNIT_CYL}
          material={INK_MAT}
          position={s.pos}
          quaternion={s.quat}
          scale={[radius, s.len, radius]}
          castShadow
        />
      ))}
      {segments.pts.map((pt, i) => (
        <mesh
          key={`j${i}`}
          geometry={UNIT_SPH}
          material={INK_MAT}
          position={[pt.x, pt.y, pt.z]}
          scale={radius * 1.02}
          castShadow
        />
      ))}
      {/* Signature gchar.py crisp black oval foot/boot at ankle! */}
      {boot && (
        <mesh
          geometry={UNIT_SPH}
          material={INK_MAT}
          position={[p2[0] + bootFacing * radius * 1.45, p2[1], p2[2] + 0.01]}
          scale={[radius * 2.4, radius * 1.15, radius * 1.25]}
          castShadow
        />
      )}
    </group>
  );
};
