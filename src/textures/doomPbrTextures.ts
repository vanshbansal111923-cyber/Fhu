import * as THREE from "three";

export interface PBRSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const pbrCache = new Map<string, PBRSet>();
const texCache = new Map<string, THREE.CanvasTexture>();

function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const a = hash2(ix0, iy0, seed);
  const b = hash2(ix1, iy0, seed);
  const c = hash2(ix0, iy1, seed);
  const d = hash2(ix1, iy1, seed);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function fbmTile(u: number, v: number, basePeriod: number, seed: number): number {
  return (
    tileNoise(u, v, basePeriod, seed) * 0.52 +
    tileNoise(u, v, basePeriod * 2, seed + 11) * 0.28 +
    tileNoise(u, v, basePeriod * 4, seed + 23) * 0.14 +
    tileNoise(u, v, basePeriod * 8, seed + 37) * 0.06
  );
}

function finalizeTex(canvas: HTMLCanvasElement, rx: number, ry: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildTiledStonePBR(
  key: string,
  baseRGB: [number, number, number],
  varAmp: number,
  tileRows: number,
  roughBase: number,
  repeat: number,
  seed: number
): PBRSet {
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const S = 512;
  const cCol = document.createElement("canvas");
  const cBmp = document.createElement("canvas");
  const cRgh = document.createElement("canvas");
  cCol.width = cBmp.width = cRgh.width = S;
  cCol.height = cBmp.height = cRgh.height = S;

  const ctxC = cCol.getContext("2d")!;
  const ctxB = cBmp.getContext("2d")!;
  const ctxR = cRgh.getContext("2d")!;

  const imgC = ctxC.createImageData(S, S);
  const imgB = ctxB.createImageData(S, S);
  const imgR = ctxR.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const macro = fbmTile(u, v, 5, seed);
      const fine = tileNoise(u, v, 36, seed + 7.1);
      const delta = (macro - 0.5) * varAmp + (fine - 0.5) * (varAmp * 0.45);
      const idx = (y * S + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, baseRGB[0] + delta));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, baseRGB[1] + delta));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, baseRGB[2] + delta));
      imgC.data[idx + 3] = 255;

      const bVal = Math.floor((macro * 0.55 + fine * 0.45) * 255);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;

      const rVal = Math.max(20, Math.min(255, Math.floor((roughBase + (0.5 - macro) * 0.22) * 255)));
      imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = rVal;
      imgR.data[idx + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  // Recessed tile grout seams
  const step = S / tileRows;
  const drawSeams = (ctx: CanvasRenderingContext2D, col: string, lw: number) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    for (let r = 0; r < tileRows; r++) {
      const y = r * step;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
      const off = (r % 2) * (step * 0.5);
      for (let c = 0; c < tileRows; c++) {
        const x = (c * step + off) % S;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + step); ctx.stroke();
      }
    }
  };
  drawSeams(ctxC, "rgba(10, 12, 16, 0.72)", 4);
  drawSeams(ctxB, "#0a0a0a", 6);
  drawSeams(ctxR, "#f0f0f0", 5);

  const out: PBRSet = {
    map: finalizeTex(cCol, repeat, repeat, true),
    bumpMap: finalizeTex(cBmp, repeat, repeat, false),
    roughnessMap: finalizeTex(cRgh, repeat, repeat, false),
  };
  pbrCache.set(key, out);
  return out;
}

export const getVaultFloorPBR = () => buildTiledStonePBR("vault-floor", [34, 42, 52], 32, 4, 0.32, 6, 1.4);
export const getVaultWallPBR  = () => buildTiledStonePBR("vault-wall",  [44, 50, 58], 38, 4, 0.78, 3, 5.2);
export const getOverlookPBR   = () => buildTiledStonePBR("overlook",    [54, 44, 44], 44, 4, 0.85, 5, 9.8);
export const getTvaMarblePBR  = () => buildTiledStonePBR("tva-marble",  [128, 96, 62], 42, 4, 0.52, 5, 14.3);
export const getObsidianPBR   = () => buildTiledStonePBR("obsidian",    [24, 30, 34], 26, 2, 0.28, 4, 21.7);

// High-contrast detailed procedural Earth-616 & Earth-828 textures (never washed-out beige!)
export function getEarthTexture(variant: "616" | "828" | "red828"): THREE.CanvasTexture {
  const key = `earth-${variant}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const W = 512;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  const seed = variant === "616" ? 2.7 : 11.4;

  for (let y = 0; y < H; y++) {
    const v = y / H;
    const lat = Math.abs(v - 0.5) * 2.0; // 0 equator -> 1 pole
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const cont = fbmTile(u, v, 4, seed);
      const detail = tileNoise(u, v, 24, seed + 19);
      const clouds = fbmTile(u + 0.2, v, 6, seed + 33);

      let r = 14, g = 68, b = 158; // Rich deep ocean blue
      if (variant === "red828") {
        r = 128; g = 24; b = 22;
      }

      if (lat > 0.84 - detail * 0.08) {
        // Polar ice caps
        r = variant === "red828" ? 235 : 228;
        g = variant === "red828" ? 130 : 238;
        b = variant === "red828" ? 112 : 246;
      } else if (cont > 0.50) {
        // Lush green-to-ochre continents
        const elev = Math.min(1, (cont - 0.50) * 3.8);
        if (variant === "red828") {
          r = 185 + elev * 55;
          g = 52 + elev * 34;
          b = 26 + elev * 18;
        } else if (variant === "828") {
          r = 68 + elev * 84;
          g = 126 + elev * 40 - Math.max(0, elev - 0.5) * 30;
          b = 58 + elev * 22;
        } else {
          r = 46 + elev * 78;
          g = 134 + elev * 38 - Math.max(0, elev - 0.55) * 35;
          b = 52 + elev * 20;
        }
      } else {
        // Coastal turquoise shallow highlight
        const coast = Math.max(0, 1 - (0.50 - cont) * 14);
        if (variant !== "red828") {
          r += coast * 20;
          g += coast * 62;
          b += coast * 52;
        }
      }

      // Crisp swirling atmospheric cloud bands
      if (clouds > 0.62) {
        const cw = Math.min(0.88, (clouds - 0.62) * 3.6);
        const cr = variant === "red828" ? 255 : 245;
        const cg = variant === "red828" ? 165 : 248;
        const cb = variant === "red828" ? 135 : 255;
        r = r * (1 - cw) + cr * cw;
        g = g * (1 - cw) + cg * cw;
        b = b * (1 - cw) + cb * cw;
      }

      const idx = (y * W + x) * 4;
      img.data[idx] = Math.max(0, Math.min(255, r));
      img.data[idx + 1] = Math.max(0, Math.min(255, g));
      img.data[idx + 2] = Math.max(0, Math.min(255, b));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

// Fiery golden Doctor Strange Sling-Ring Portal texture
export function getPortalRingTex(): THREE.CanvasTexture {
  const hit = texCache.get("portal-ring");
  if (hit) return hit;

  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;

  const bg = ctx.createRadialGradient(256, 256, 30, 256, 256, 224);
  bg.addColorStop(0.0, "rgba(18, 12, 22, 0.72)");
  bg.addColorStop(0.75, "rgba(68, 28, 10, 0.62)");
  bg.addColorStop(0.92, "rgba(255, 130, 20, 0.94)");
  bg.addColorStop(1.0, "rgba(255, 120, 0, 0)");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(256, 256, 224, 0, Math.PI * 2); ctx.fill();

  ctx.lineCap = "round";
  for (let i = 0; i < 64; i++) {
    const a0 = (i / 64) * Math.PI * 2;
    const span = 0.14 + (i % 5) * 0.08;
    const rad = 186 + Math.sin(i * 3.7) * 14;
    ctx.strokeStyle = i % 3 === 0 ? "#fff6c2" : i % 2 === 0 ? "#ffae2b" : "#ff6200";
    ctx.lineWidth = i % 3 === 0 ? 5 : 9;
    ctx.beginPath(); ctx.arc(256, 256, rad, a0, a0 + span); ctx.stroke();
  }

  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2;
    const r = 194 + (i % 4) * 9;
    const x0 = 256 + Math.cos(a) * r;
    const y0 = 256 + Math.sin(a) * r;
    const tx = -Math.sin(a) * (18 + (i % 5) * 7) + Math.cos(a) * 10;
    const ty = Math.cos(a) * (18 + (i % 5) * 7) + Math.sin(a) * 10;
    ctx.strokeStyle = i % 2 === 0 ? "#fff3a6" : "#ff8c1a";
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + tx, y0 + ty); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set("portal-ring", tex);
  return tex;
}

export type SkyMood = "vault" | "incursion" | "space" | "tva" | "end_dim" | "end_emerald";

export function getSkyDomeTex(mood: SkyMood): THREE.CanvasTexture {
  const key = `sky-${mood}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  const pals: Record<SkyMood, [string, string, string, string]> = {
    vault:       ["#060a10", "#0c151e", "#122229", "#080e14"],
    incursion:   ["#1a0709", "#5c1414", "#c7351e", "#2b0d0d"],
    space:       ["#03050c", "#070d1e", "#0c1630", "#03050c"],
    tva:         ["#17110d", "#45301f", "#9e6632", "#1f160f"],
    end_dim:     ["#05070c", "#0e141c", "#162420", "#06080c"],
    end_emerald: ["#030b08", "#0a291a", "#14663c", "#05140d"],
  };
  const pal = pals[mood];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, pal[0]);
  g.addColorStop(0.35, pal[1]);
  g.addColorStop(0.62, pal[2]);
  g.addColorStop(1.0, pal[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (mood === "space" || mood === "end_dim" || mood === "end_emerald") {
    // Crisp cosmic nebula clouds + star speckles
    for (let i = 0; i < 24; i++) {
      const cx = hash2(i, 1, 71) * W;
      const cy = hash2(i, 2, 71) * H;
      const r = 60 + hash2(i, 3, 71) * 140;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      const col = mood === "end_emerald" ? "rgba(38, 224, 118, 0.16)" : mood === "space" ? "rgba(65, 130, 235, 0.12)" : "rgba(60, 110, 95, 0.10)";
      rg.addColorStop(0, col);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    for (let i = 0; i < 240; i++) {
      const sx = hash2(i, 1, 13) * W;
      const sy = hash2(i, 2, 13) * H;
      const sr = 0.8 + hash2(i, 3, 13) * 1.8;
      ctx.fillStyle = i % 5 === 0 ? "#a5f3fc" : "#ffffff";
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Atmospheric cloud/haze bands
    for (let i = 0; i < 34; i++) {
      const cx = hash2(i, 1, 51) * W;
      const cy = 24 + hash2(i, 2, 51) * (H * 0.56);
      const rx = 75 + hash2(i, 3, 51) * 150;
      const ry = 18 + hash2(i, 4, 51) * 38;
      ctx.fillStyle = i % 3 === 0
        ? mood === "incursion" ? "rgba(255, 125, 70, 0.18)" : "rgba(255, 210, 145, 0.14)"
        : "rgba(8, 10, 16, 0.30)";
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}
