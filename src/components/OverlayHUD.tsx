import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import syncData from "../data/sync.json";

const { fontFamily } = loadFont("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});

const MinuteBanner: React.FC<{
  t: number;
  start: number;
  end: number;
  label: string;
  accent?: string;
}> = ({ t, start, end, label, accent = "#e8c058" }) => {
  const op = Math.min(
    interpolate(t, [start, start + 0.22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(t, [end - 0.25, end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
  );
  if (op <= 0.01) return null;
  const dy = interpolate(t, [start, start + 0.22], [-18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 196,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 16,
        opacity: op,
        transform: `translateY(${dy}px)`,
      }}
    >
      <div style={{ width: 92, height: 3.5, background: `linear-gradient(90deg, transparent, ${accent})` }} />
      <div
        style={{
          background: "rgba(13, 17, 26, 0.92)",
          border: `3px solid ${accent}`,
          padding: "12px 42px",
          clipPath: "polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.58)",
        }}
      >
        <span
          style={{
            color: "#ffffff",
            fontSize: 42,
            fontWeight: 900,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          {label}
        </span>
      </div>
      <div style={{ width: 92, height: 3.5, background: `linear-gradient(270deg, transparent, ${accent})` }} />
    </div>
  );
};

export const OverlayHUD: React.FC<{ t: number }> = ({ t }) => {
  const { shots, subtitles } = syncData;
  const activeSub = subtitles.find((sub) => t >= sub.start && t <= sub.end);

  const stampOp = Math.min(
    interpolate(t, [0.15, 0.45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(t, [shots.s02_vault_frozen_heroes - 0.35, shots.s02_vault_frozen_heroes], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily }}>
      {stampOp > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 148,
            left: 68,
            opacity: stampOp,
            color: "#ffffff",
            textShadow: "0 3px 14px rgba(0,0,0,0.72)",
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "0.18em", opacity: 0.9 }}>DOOM'S VAULT</div>
          <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: "0.06em" }}>LATVERIA</div>
        </div>
      )}

      <MinuteBanner t={t} start={shots.s07_min2_sue_no_celebrate + 0.04} end={shots.s07_min2_sue_no_celebrate + 2.1} label="MINUTE 2" accent="#4ceeff" />
      <MinuteBanner t={t} start={shots.s13_min3_nobody_left + 0.04} end={shots.s13_min3_nobody_left + 2.1} label="MINUTE 3" accent="#f5c852" />
      <MinuteBanner t={t} start={shots.s18_min4_steve_knows + 0.04} end={shots.s18_min4_steve_knows + 2.1} label="MINUTE 4" accent="#4ade80" />

      {activeSub && (
        <div
          style={{
            position: "absolute",
            top: "73.2%",
            left: 52,
            right: 52,
            display: "flex",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <span
            style={{
              color: "#ffffff",
              fontSize: 66,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-0.015em",
              WebkitTextStroke: "14px #07080c",
              paintOrder: "stroke fill",
              filter: "drop-shadow(0px 6px 12px rgba(0,0,0,0.80))",
            }}
          >
            {activeSub.text}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
