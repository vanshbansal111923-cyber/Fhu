import * as THREE from "three";

const texCache = new Map<string, THREE.CanvasTexture>();

export const GCHAR_INK = "#141210";
const HEAD_FILL = "#f7f5f0";
const HEAD_SHADOW = "#d6dae4";

export type GcharExpr =
  | "determined"
  | "fierce"
  | "shocked"
  | "choking"
  | "dead"
  | "solemn"
  | "relieved"
  | "focus_closed"
  | "lifeless"
  | "cyan_power"
  | "gold_power"
  | "emerald_awake"
  | "blink";

export type HandPose = "fist" | "open" | "palm_up" | "temple" | "cast";

function makeCanvas(w = 768, h = 768): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  return [c, ctx];
}

function toTex(key: string, fn: () => HTMLCanvasElement): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const tex = new THREE.CanvasTexture(fn());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSweatDrop(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.fillStyle = "#66ceff";
  ctx.strokeStyle = GCHAR_INK;
  ctx.lineWidth = Math.max(5, s * 0.22);
  ctx.beginPath();
  ctx.moveTo(x, y - s * 1.15);
  ctx.quadraticCurveTo(x + s * 0.78, y + s * 0.22, x, y + s * 0.92);
  ctx.quadraticCurveTo(x - s * 0.78, y + s * 0.22, x, y - s * 1.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f0fcff";
  ctx.beginPath();
  ctx.ellipse(x - s * 0.2, y + s * 0.22, s * 0.14, s * 0.26, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCelHeadBase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  litFill: string,
  shadowFill: string,
  outlineW: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = shadowFill;
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.15, cy - ry * 0.13, rx * 0.99, ry * 0.99, 0, 0, Math.PI * 2);
  ctx.fillStyle = litFill;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.lineWidth = outlineW;
  ctx.strokeStyle = GCHAR_INK;
  ctx.stroke();
}

// Exact gchar.py minimalist no-nose facial expression renderer!
function drawGcharFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hr: number,
  expr: GcharExpr,
  lidFill: string,
  eyeShiftX = 0,
  sweat = false,
  outlineW = 19
) {
  const exOff = hr * 0.27;
  const shiftX = Math.max(-24, Math.min(24, eyeShiftX * 3.0));
  const ey = cy - hr * 0.03;
  const elX = cx + shiftX * 0.35 - exOff;
  const erX = cx + shiftX * 0.35 + exOff;
  const bw = Math.max(10, outlineW * 0.85);

  if (expr === "shocked") {
    const er = hr * 0.235;
    for (const ex of [elX, erX]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = Math.max(9, outlineW * 0.72); ctx.strokeStyle = GCHAR_INK; ctx.stroke();
      ctx.fillStyle = GCHAR_INK;
      ctx.beginPath(); ctx.arc(ex + shiftX * 0.25, ey, Math.max(9, hr * 0.058), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.moveTo(elX - hr * 0.17, ey - er - hr * 0.06); ctx.lineTo(elX + hr * 0.17, ey - er - hr * 0.14);
    ctx.moveTo(erX - hr * 0.17, ey - er - hr * 0.14); ctx.lineTo(erX + hr * 0.17, ey - er - hr * 0.06);
    ctx.stroke();

    const my = cy + hr * 0.36;
    const mw = hr * 0.20;
    const mh = hr * 0.22;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#241216"; ctx.fill(); ctx.clip();
    ctx.fillStyle = "#d84a4e";
    ctx.beginPath(); ctx.ellipse(cx, my + mh * 0.56, mw * 0.72, mh * 0.58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(9, outlineW * 0.68); ctx.strokeStyle = GCHAR_INK; ctx.stroke();
  } else if (expr === "cyan_power" || expr === "gold_power" || expr === "emerald_awake") {
    const glowCol =
      expr === "cyan_power" ? "#38e8ff" : expr === "gold_power" ? "#ffbe2e" : "#22f578";
    const coreCol =
      expr === "cyan_power" ? "#e8fdff" : expr === "gold_power" ? "#fff9db" : "#d8ffe8";

    ctx.save();
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = 32;
    for (const ex of [elX, erX]) {
      ctx.fillStyle = glowCol;
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.16, hr * 0.11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = coreCol;
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.11, hr * 0.072, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = bw * 1.05;
    ctx.beginPath();
    if (expr === "emerald_awake") {
      ctx.moveTo(elX - hr * 0.16, ey - hr * 0.22); ctx.lineTo(elX + hr * 0.16, ey - hr * 0.17);
      ctx.moveTo(erX + hr * 0.16, ey - hr * 0.22); ctx.lineTo(erX - hr * 0.16, ey - hr * 0.17);
    } else {
      ctx.moveTo(elX - hr * 0.18, ey - hr * 0.26); ctx.lineTo(elX + hr * 0.18, ey - hr * 0.13);
      ctx.moveTo(erX + hr * 0.18, ey - hr * 0.26); ctx.lineTo(erX - hr * 0.18, ey - hr * 0.13);
    }
    ctx.stroke();

    const my = cy + hr * 0.35;
    ctx.beginPath();
    if (expr === "emerald_awake") {
      ctx.moveTo(cx - hr * 0.18, my + 2);
      ctx.quadraticCurveTo(cx, my + hr * 0.12, cx + hr * 0.18, my - 2);
    } else {
      ctx.moveTo(cx - hr * 0.18, my);
      ctx.lineTo(cx + hr * 0.18, my);
    }
    ctx.stroke();
  } else if (expr === "focus_closed" || expr === "lifeless" || expr === "blink") {
    ctx.strokeStyle = GCHAR_INK;
    ctx.lineWidth = bw;
    for (const ex of [elX, erX]) {
      ctx.beginPath();
      ctx.moveTo(ex - hr * 0.16, ey);
      ctx.quadraticCurveTo(ex, ey + hr * 0.11, ex + hr * 0.16, ey);
      ctx.stroke();
    }
    if (expr === "focus_closed") {
      ctx.lineWidth = bw * 0.9;
      ctx.beginPath();
      ctx.moveTo(elX - hr * 0.15, ey - hr * 0.18); ctx.lineTo(elX + hr * 0.15, ey - hr * 0.14);
      ctx.moveTo(erX + hr * 0.15, ey - hr * 0.18); ctx.lineTo(erX - hr * 0.15, ey - hr * 0.14);
      ctx.stroke();
    }
    const my = cy + hr * 0.34;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.16, my + (expr === "lifeless" ? 6 : 0));
    ctx.quadraticCurveTo(cx, my + (expr === "lifeless" ? -6 : 4), cx + hr * 0.16, my + (expr === "lifeless" ? 6 : 0));
    ctx.stroke();
  } else if (expr === "relieved") {
    for (const ex of [elX, erX]) {
      ctx.fillStyle = GCHAR_INK;
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.10, hr * 0.145, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex - 5, ey - 8, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = bw;
    const my = cy + hr * 0.28;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.22, my);
    ctx.quadraticCurveTo(cx, my + hr * 0.22, cx + hr * 0.22, my);
    ctx.stroke();
  } else if (expr === "solemn") {
    // Half-lidded gchar.py solemn/grim look (Steve / Sue)
    const erx = hr * 0.105;
    const ery = hr * 0.14;
    for (const ex of [elX, erX]) {
      ctx.fillStyle = GCHAR_INK;
      ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = lidFill;
      ctx.fillRect(ex - erx * 1.5, ey - ery * 1.5, erx * 3.0, ery * 1.32);
      ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = bw;
      ctx.beginPath(); ctx.moveTo(ex - erx * 1.5, ey - ery * 0.18); ctx.lineTo(ex + erx * 1.5, ey - ery * 0.18); ctx.stroke();
    }
    const my = cy + hr * 0.35;
    ctx.beginPath(); ctx.moveTo(cx - hr * 0.18, my); ctx.lineTo(cx + hr * 0.18, my); ctx.stroke();
  } else if (expr === "fierce") {
    for (const ex of [elX, erX]) {
      ctx.fillStyle = GCHAR_INK;
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.10, hr * 0.145, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = bw * 1.1;
    ctx.beginPath();
    ctx.moveTo(elX - hr * 0.18, ey - hr * 0.27); ctx.lineTo(elX + hr * 0.18, ey - hr * 0.11);
    ctx.moveTo(erX + hr * 0.18, ey - hr * 0.27); ctx.lineTo(erX - hr * 0.18, ey - hr * 0.11);
    ctx.stroke();
    const my = cy + hr * 0.35;
    rrect(ctx, cx - hr * 0.23, my - hr * 0.09, hr * 0.46, hr * 0.19, 14);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = Math.max(8, outlineW * 0.65); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - hr * 0.21, my + 2); ctx.lineTo(cx + hr * 0.21, my + 2); ctx.stroke();
  } else {
    // "determined"
    for (const ex of [elX, erX]) {
      ctx.fillStyle = GCHAR_INK;
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.10, hr * 0.145, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.moveTo(elX - hr * 0.16, ey - hr * 0.24); ctx.lineTo(elX + hr * 0.16, ey - hr * 0.15);
    ctx.moveTo(erX + hr * 0.16, ey - hr * 0.24); ctx.lineTo(erX - hr * 0.16, ey - hr * 0.15);
    ctx.stroke();
    const my = cy + hr * 0.34;
    ctx.beginPath(); ctx.moveTo(cx - hr * 0.16, my); ctx.lineTo(cx + hr * 0.16, my); ctx.stroke();
  }

  if (sweat) {
    drawSweatDrop(ctx, cx + hr * 0.78, cy - hr * 0.36, hr * 0.24);
  }
}

// ============================================================================
// 1. DOCTOR DOOM — Captain-Width Armored Pill + Emerald Cloak + Steel Mask!
// ============================================================================
export function getDoomTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-doom-torso", () => {
    const [c, ctx] = makeCanvas(768, 768);

    // Wide flowing emerald Latverian cape behind capsule
    ctx.beginPath();
    ctx.moveTo(202, 168); ctx.lineTo(566, 168);
    ctx.lineTo(628, 668); ctx.quadraticCurveTo(384, 718, 140, 668);
    ctx.closePath();
    ctx.fillStyle = "#166534"; ctx.fill();
    ctx.lineWidth = 22; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    // Bulky steel-and-emerald armored pill torso
    const tx = 208, ty = 158, tw = 352, th = 442, rad = 144;
    rrect(ctx, tx, ty, tw, th, rad);
    ctx.fillStyle = "#15803d"; ctx.fill();

    ctx.save();
    rrect(ctx, tx, ty, tw, th, rad);
    ctx.clip();
    // Right cel shadow strip
    ctx.fillStyle = "#115e2d";
    ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    // Steel armored chestplate + abs plates
    rrect(ctx, tx + 34, ty + 18, tw - 68, 198, 44);
    ctx.fillStyle = "#8a99ad"; ctx.fill();
    ctx.fillStyle = "#64748b"; ctx.fillRect(tx + tw * 0.64, ty + 18, tw * 0.34, 198);
    ctx.lineWidth = 16; ctx.strokeStyle = GCHAR_INK;
    rrect(ctx, tx + 34, ty + 18, tw - 68, 198, 44); ctx.stroke();
    // Brown leather waist belt + gold buckle
    ctx.fillStyle = "#5c3a1e";
    ctx.fillRect(tx, ty + th * 0.62, tw, 54);
    ctx.lineWidth = 14; ctx.strokeRect(tx, ty + th * 0.62, tw, 54);
    rrect(ctx, 344, ty + th * 0.62 - 4, 80, 62, 10);
    ctx.fillStyle = "#f2c63e"; ctx.fill(); ctx.stroke();
    ctx.restore();

    rrect(ctx, tx, ty, tw, th, rad);
    ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    // Signature twin ornate gold cloak clasps!
    [276, 492].forEach((gx) => {
      ctx.beginPath(); ctx.arc(gx, 224, 30, 0, Math.PI * 2);
      ctx.fillStyle = "#f4ca44"; ctx.fill();
      ctx.lineWidth = 12; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    });
    return c;
  });
}

export function getDoomHeadTex(expr: GcharExpr, sweat = false): THREE.CanvasTexture {
  return toTex(`gchar-doom-head-${expr}-${sweat ? 1 : 0}`, () => {
    const [c, ctx] = makeCanvas(768, 768);
    const cx = 384, cy = 384;

    // Deep pointed emerald Latverian hood outer silhouette!
    ctx.beginPath();
    ctx.moveTo(116, 466);
    ctx.bezierCurveTo(106, 206, 220, 88, 384, 72);
    ctx.bezierCurveTo(548, 88, 662, 206, 652, 466);
    ctx.quadraticCurveTo(384, 628, 116, 466);
    ctx.closePath();
    ctx.fillStyle = "#15803d"; ctx.fill();
    ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    // Dark interior hood shadow recess
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 208, 218, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0a1c12"; ctx.fill();

    // Brushed cel-shaded Steel Doom Mask!
    drawCelHeadBase(ctx, cx, cy + 14, 178, 186, "#adbac9", "#7b8a9e", 20);

    // Metallic brow ridge & bolted rivets
    ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(230, 316); ctx.lineTo(384, 344); ctx.lineTo(538, 316);
    ctx.stroke();

    // Metallic mouth grille vents
    rrect(ctx, 304, 468, 160, 82, 16);
    ctx.fillStyle = "#334155"; ctx.fill(); ctx.lineWidth = 12; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const gx = 328 + i * 36;
      ctx.beginPath(); ctx.moveTo(gx, 478); ctx.lineTo(gx, 540);
      ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = 11; ctx.stroke();
    }

    // Iconic Eye Slits: Fierce Emerald -> Wide Panicked Choking -> Dead Black!
    const lx = 312, rx = 456, ey = 382;
    if (expr === "dead") {
      [lx, rx].forEach((ex) => {
        rrect(ctx, ex - 44, ey - 18, 88, 36, 10);
        ctx.fillStyle = "#090b0f"; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
      });
    } else if (expr === "choking" || expr === "shocked") {
      // Panicked wide white-green eyes clawing for air!
      [lx, rx].forEach((ex) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex, ey, 44, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 12; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
        ctx.fillStyle = "#16a34a";
        ctx.beginPath(); ctx.arc(ex, ey, 14, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      ctx.save();
      ctx.shadowColor = "#22c55e";
      ctx.shadowBlur = 24;
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(cx + s * 32, ey + 14);
        ctx.lineTo(cx + s * 116, ey - 18);
        ctx.lineTo(cx + s * 108, ey + 24);
        ctx.lineTo(cx + s * 36, ey + 34);
        ctx.closePath();
        ctx.fillStyle = "#4ade80"; ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
      });
      ctx.restore();
    }

    if (sweat) {
      drawSweatDrop(ctx, 566, 286, 48);
    }
    return c;
  });
}

// ============================================================================
// 2. FANTASTIC FOUR CAPSULE TORSO (Sue, Reed, Franklin)
// ============================================================================
export function getF4TorsoTex(variant: "sue" | "reed" | "franklin"): THREE.CanvasTexture {
  return toTex(`gchar-f4-torso-${variant}`, () => {
    const [c, ctx] = makeCanvas(768, 768);
    const tx = 255, ty = 175, tw = 258, th = 418, rad = 118;
    const isBlueMain = variant === "franklin";
    const mainLit = isBlueMain ? "#1d63cc" : "#f2f5fa";
    const mainSh  = isBlueMain ? "#134799" : "#d0d8e6";
    const trimCol = isBlueMain ? "#f2f5fa" : "#1d63cc";

    rrect(ctx, tx, ty, tw, th, rad);
    ctx.fillStyle = mainLit; ctx.fill();

    ctx.save();
    rrect(ctx, tx, ty, tw, th, rad);
    ctx.clip();
    ctx.fillStyle = mainSh;
    ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    // Blue/White F4 shoulder yoke & waist belt
    ctx.fillStyle = trimCol;
    ctx.fillRect(tx, ty, tw, 98);
    ctx.lineWidth = 14; ctx.strokeStyle = GCHAR_INK;
    ctx.beginPath(); ctx.moveTo(tx, ty + 98); ctx.lineTo(tx + tw, ty + 98); ctx.stroke();
    ctx.fillRect(tx, ty + th * 0.68, tw, 46);
    ctx.strokeRect(tx, ty + th * 0.68, tw, 46);
    ctx.restore();

    rrect(ctx, tx, ty, tw, th, rad);
    ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    // Crisp Circular "4" Chest Emblem!
    ctx.beginPath(); ctx.arc(384, 336, 56, 0, Math.PI * 2);
    ctx.fillStyle = "#1d63cc"; ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 74px Montserrat, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("4", 384, 362);
    return c;
  });
}

// ============================================================================
// 3. GENERIC GCHAR HUMAN HEAD (Sue, Reed, Franklin, Strange, Wanda, Sentry, Charles, Steve, Loki!)
// ============================================================================
export type HumanHeroId =
  | "sue"
  | "reed"
  | "franklin"
  | "strange"
  | "wanda"
  | "sentry"
  | "charles"
  | "steve"
  | "loki";

export function getHumanHeadTex(
  hero: HumanHeroId,
  expr: GcharExpr,
  eyeShiftX = 0,
  sweat = false
): THREE.CanvasTexture {
  const sk = Math.round(eyeShiftX);
  return toTex(`gchar-head-${hero}-${expr}-${sk}-${sweat ? 1 : 0}`, () => {
    const [c, ctx] = makeCanvas(768, 768);
    const cx = 384, cy = 384, hr = 216;

    // Back shoulder hair curtain for long-haired heroes (Sue, Wanda, Loki)
    if (hero === "sue" || hero === "wanda" || hero === "loki") {
      const hCol = hero === "sue" ? "#ecd06c" : hero === "wanda" ? "#9c3824" : "#1c1c24";
      rrect(ctx, 136, 200, 496, 466, 150);
      ctx.fillStyle = hCol; ctx.fill();
      ctx.lineWidth = 22; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    }

    // Crisp gchar.py off-white cel-shaded round head (pale tint for lifeless Loki)
    const litFill = hero === "loki" && expr === "lifeless" ? "#d5dcd8" : HEAD_FILL;
    const shFill  = hero === "loki" && expr === "lifeless" ? "#a6b3ac" : HEAD_SHADOW;
    drawCelHeadBase(ctx, cx, cy, hr, hr * 0.96, litFill, shFill, 24);

    // Goatee for Doctor Strange
    if (hero === "strange") {
      ctx.strokeStyle = "#1c1c24"; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(334, 474); ctx.quadraticCurveTo(384, 456, 434, 474); ctx.stroke();
      ctx.fillStyle = "#1c1c24";
      ctx.beginPath(); ctx.moveTo(352, 526); ctx.lineTo(416, 526); ctx.lineTo(384, 578); ctx.closePath(); ctx.fill();
    }

    // Minimalist gchar.py face!
    drawGcharFace(ctx, cx, cy + 8, hr, expr, litFill, sk, sweat, 19);

    // Hair / Crown / Tiara per hero (bald glossy shine for Professor X!)
    if (hero === "charles") {
      // Crisp cartoon highlight shine on Professor X's bald cel head!
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(294, 242, 46, 20, -0.45, 0, Math.PI * 2); ctx.fill();
    } else {
      const hairColorMap: Record<Exclude<HumanHeroId, "charles">, string> = {
        sue: "#f2d672",
        reed: "#5e3b24",
        franklin: "#f4d878",
        strange: "#1c1c24",
        wanda: "#a63b26",
        sentry: "#f2c644",
        steve: "#d4aa4c",
        loki: "#1c1c24",
      };
      const hc = hairColorMap[hero];

      // Iconic gchar.py polygon swept hair silhouette!
      const pts: Array<[number, number]> =
        hero === "franklin"
          ? [
              [cx - hr * 0.88, cy - hr * 0.34],
              [cx - hr * 0.56, cy - hr * 1.06],
              [cx - hr * 0.14, cy - hr * 0.84],
              [cx + hr * 0.20, cy - hr * 1.12],
              [cx + hr * 0.54, cy - hr * 0.84],
              [cx + hr * 0.90, cy - hr * 0.40],
              [cx, cy - hr * 0.62],
            ]
          : [
              [cx - hr * 0.95, cy - hr * 0.12],
              [cx - hr * 0.78, cy - hr * 0.90],
              [cx - hr * 0.10, cy - hr * 1.14],
              [cx + hr * 0.62, cy - hr * 1.02],
              [cx + hr * 1.00, cy - hr * 0.42],
              [cx + hr * 0.90, cy - hr * 0.04],
              [cx + hr * 0.56, cy - hr * 0.44],
              [cx + hr * 0.05, cy - hr * 0.56],
              [cx - hr * 0.52, cy - hr * 0.44],
            ];
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = hc; ctx.fill();
      ctx.lineWidth = 20; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

      // Silver temple streaks on Reed & Doctor Strange
      if (hero === "reed" || hero === "strange") {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(178, 304, 28, 62);
        ctx.fillRect(562, 304, 28, 62);
      }

      // Wanda's Scarlet Witch Crimson Tiara
      if (hero === "wanda") {
        ctx.fillStyle = "#dc2626"; ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(246, 286); ctx.lineTo(298, 174); ctx.lineTo(356, 256);
        ctx.lineTo(384, 232); ctx.lineTo(412, 256); ctx.lineTo(470, 174); ctx.lineTo(522, 286);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      // Loki's Iconic Curved Golden Twin-Horned Crown!
      if (hero === "loki") {
        ctx.fillStyle = "#f2c63e"; ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = 14;
        rrect(ctx, 254, 214, 260, 44, 14); ctx.fill(); ctx.stroke();
        [-1, 1].forEach((s) => {
          ctx.beginPath();
          ctx.moveTo(cx + s * 66, 224);
          ctx.quadraticCurveTo(cx + s * 176, 152, cx + s * 134, 24);
          ctx.quadraticCurveTo(cx + s * 116, 134, cx + s * 32, 218);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        });
      }
    }
    return c;
  });
}

// ============================================================================
// 4. COSTUME CAPSULE TORSOS (Strange, Wanda, Spidey, Sentry, Charles, Steve, Loki)
// ============================================================================
export function getStrangeTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-strange-torso", () => {
    const [c, ctx] = makeCanvas(768, 768);
    // Flowing crimson Cloak of Levitation + high collar behind capsule!
    ctx.beginPath();
    ctx.moveTo(212, 166); ctx.lineTo(556, 166); ctx.lineTo(604, 646); ctx.quadraticCurveTo(384, 692, 164, 646); ctx.closePath();
    ctx.fillStyle = "#c42228"; ctx.fill(); ctx.lineWidth = 22; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(210, 210); ctx.lineTo(176, 44); ctx.lineTo(286, 164); ctx.lineTo(482, 164); ctx.lineTo(592, 44); ctx.lineTo(558, 210); ctx.closePath();
    ctx.fillStyle = "#d4282e"; ctx.fill(); ctx.stroke();

    const tx = 255, ty = 175, tw = 258, th = 418, rad = 118;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#1b4670"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.fillStyle = "#133252"; ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    ctx.fillStyle = "#5c381e"; ctx.fillRect(tx, ty + th * 0.66, tw, 46);
    ctx.lineWidth = 12; ctx.strokeStyle = GCHAR_INK; ctx.strokeRect(tx, ty + th * 0.66, tw, 46);
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    // Eye of Agamotto
    ctx.fillStyle = "#f2c63e"; ctx.beginPath(); ctx.ellipse(384, 286, 36, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 10; ctx.stroke();
    ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(384, 286, 12, 0, Math.PI * 2); ctx.fill();
    return c;
  });
}

export function getWandaTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-wanda-torso", () => {
    const [c, ctx] = makeCanvas(768, 768);
    const tx = 255, ty = 175, tw = 258, th = 418, rad = 118;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#b01e26"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.fillStyle = "#80141a"; ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    ctx.fillStyle = "#241d24"; ctx.fillRect(tx, ty + th * 0.66, tw, 52);
    ctx.lineWidth = 12; ctx.strokeStyle = GCHAR_INK; ctx.strokeRect(tx, ty + th * 0.66, tw, 52);
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    return c;
  });
}

export function getSpideyTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-spidey-torso-classic", () => {
    const [c, ctx] = makeCanvas(768, 768);
    const tx = 255, ty = 175, tw = 258, th = 418, rad = 118;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#1f3a70"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.beginPath();
    ctx.moveTo(tx - 10, ty); ctx.lineTo(tx + tw + 10, ty);
    ctx.lineTo(tx + tw - 24, ty + th * 0.58); ctx.lineTo(384, ty + th * 0.80);
    ctx.lineTo(tx + 24, ty + th * 0.58); ctx.closePath();
    ctx.fillStyle = "#d6282e"; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    ctx.fillStyle = GCHAR_INK;
    ctx.beginPath(); ctx.ellipse(384, 342, 22, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    return c;
  });
}

export function getSpideyMaskTex(): THREE.CanvasTexture {
  return toTex("gchar-spidey-mask", () => {
    const [c, ctx] = makeCanvas(768, 768);
    const hr = 220;
    drawCelHeadBase(ctx, 384, 384, hr, hr * 0.96, "#d8262c", "#a31820", 24);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(384, 384, hr - 10, hr * 0.96 - 10, 0, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = "rgba(20,18,16,0.58)"; ctx.lineWidth = 6.5;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(384, 412); ctx.lineTo(384 + Math.cos(a) * 280, 412 + Math.sin(a) * 280); ctx.stroke();
    }
    [76, 146, 214].forEach((r) => { ctx.beginPath(); ctx.arc(384, 412, r, 0, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
    [-1, 1].forEach((side) => {
      ctx.save(); ctx.translate(384, 392); ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(24, 36); ctx.bezierCurveTo(46, -84, 142, -96, 178, -42); ctx.bezierCurveTo(162, 62, 70, 76, 24, 36); ctx.closePath();
      ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 22; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
      ctx.restore();
    });
    return c;
  });
}

export function getSentryTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-sentry-torso", () => {
    const [c, ctx] = makeCanvas(768, 768);
    // Flowing deep navy Sentry cape behind gold capsule!
    ctx.beginPath();
    ctx.moveTo(212, 168); ctx.lineTo(556, 168); ctx.lineTo(612, 660); ctx.quadraticCurveTo(384, 704, 156, 660); ctx.closePath();
    ctx.fillStyle = "#16244a"; ctx.fill(); ctx.lineWidth = 22; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    const tx = 248, ty = 172, tw = 272, th = 424, rad = 122;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#f2c430"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.fillStyle = "#cf9f1b"; ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    // Navy belt + giant iconic golden "S" buckle!
    ctx.fillStyle = "#16244a"; ctx.fillRect(tx, ty + th * 0.66, tw, 52);
    ctx.lineWidth = 14; ctx.strokeStyle = GCHAR_INK; ctx.strokeRect(tx, ty + th * 0.66, tw, 52);
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    rrect(ctx, 326, 434, 116, 86, 16);
    ctx.fillStyle = "#fae07a"; ctx.fill(); ctx.lineWidth = 12; ctx.stroke();
    ctx.fillStyle = "#16244a";
    ctx.font = "900 68px Montserrat, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("S", 384, 502);
    return c;
  });
}

export function getCharlesTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-charles-torso", () => {
    const [c, ctx] = makeCanvas(768, 768);
    // Exact gchar.py engineer suit jacket + white collar V + burgundy tie!
    const tx = 255, ty = 175, tw = 258, th = 418, rad = 118;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#283e5e"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.fillStyle = "#1c2c46"; ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    // Crisp white shirt collar & burgundy tie
    ctx.beginPath(); ctx.moveTo(324, ty); ctx.lineTo(444, ty); ctx.lineTo(384, ty + 122); ctx.closePath();
    ctx.fillStyle = "#f7f5f0"; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(366, ty + 28); ctx.lineTo(402, ty + 28); ctx.lineTo(384, ty + 190); ctx.closePath();
    ctx.fillStyle = "#ac2a30"; ctx.fill(); ctx.stroke();
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    return c;
  });
}

export function getSteveTorsoTex(): THREE.CanvasTexture {
  return toTex("gchar-steve-torso", () => {
    const [c, ctx] = makeCanvas(768, 768);
    const tx = 252, ty = 172, tw = 264, th = 420, rad = 118;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#24498a"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.fillStyle = "#183366"; ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    [280, 332, 384, 436].forEach((sx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? "#d02a2a" : "#f7f5f0";
      ctx.fillRect(sx, 396, 52, 114);
    });
    ctx.fillStyle = "#5c381e"; ctx.strokeStyle = GCHAR_INK; ctx.lineWidth = 10;
    ctx.fillRect(296, ty, 26, 290); ctx.strokeRect(296, ty, 26, 290);
    ctx.fillRect(446, ty, 26, 290); ctx.strokeRect(446, ty, 26, 290);
    ctx.fillRect(tx, 466, tw, 46); ctx.strokeRect(tx, 466, tw, 46);
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5;
      const px = 384 + Math.cos(a) * 58;
      const py = 294 + Math.sin(a) * 58;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = "#f7f5f0"; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    return c;
  });
}

export function getLokiTorsoTex(awakened: boolean): THREE.CanvasTexture {
  return toTex(`gchar-loki-torso-${awakened ? 1 : 0}`, () => {
    const [c, ctx] = makeCanvas(768, 768);
    // Flowing dark forest-green God of Stories cloak
    ctx.beginPath();
    ctx.moveTo(212, 168); ctx.lineTo(556, 168); ctx.lineTo(612, 660); ctx.quadraticCurveTo(384, 706, 156, 660); ctx.closePath();
    ctx.fillStyle = "#114d2a"; ctx.fill(); ctx.lineWidth = 22; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    const tx = 252, ty = 172, tw = 264, th = 420, rad = 118;
    rrect(ctx, tx, ty, tw, th, rad); ctx.fillStyle = "#166534"; ctx.fill();
    ctx.save(); rrect(ctx, tx, ty, tw, th, rad); ctx.clip();
    ctx.fillStyle = "#0e4423"; ctx.fillRect(tx + tw * 0.68, ty, tw * 0.34, th);
    // Gold royal chest trim & waist sash
    ctx.strokeStyle = "#f2c63e"; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(tx + 28, ty + 20); ctx.lineTo(384, ty + 168); ctx.lineTo(tx + tw - 28, ty + 20); ctx.stroke();
    ctx.fillStyle = "#f2c63e"; ctx.fillRect(tx, ty + th * 0.66, tw, 44);
    ctx.lineWidth = 12; ctx.strokeStyle = GCHAR_INK; ctx.strokeRect(tx, ty + th * 0.66, tw, 44);
    ctx.restore();
    rrect(ctx, tx, ty, tw, th, rad); ctx.lineWidth = 24; ctx.strokeStyle = GCHAR_INK; ctx.stroke();

    // World Heart chest socket (dim hollow vs blazing emerald when revived!)
    ctx.beginPath(); ctx.arc(384, 336, 44, 0, Math.PI * 2);
    ctx.fillStyle = awakened ? "#4ade80" : "#16241c"; ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = "#f2c63e"; ctx.stroke();
    if (awakened) {
      ctx.fillStyle = "#ecfdf5";
      ctx.beginPath(); ctx.arc(384, 336, 20, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  });
}

export function getCapShieldTex(): THREE.CanvasTexture {
  return toTex("gchar-cap-shield", () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rings: Array<[number, string, number]> = [
      [210, "#d02a2a", 24],
      [158, "#f7f5f0", 14],
      [112, "#d02a2a", 14],
      [68, "#24498a", 12],
    ];
    rings.forEach(([r, col, lw]) => {
      ctx.beginPath(); ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = GCHAR_INK; ctx.stroke();
    });
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5;
      const px = 256 + Math.cos(a) * 52;
      const py = 256 + Math.sin(a) * 52;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill();
    return c;
  });
}
