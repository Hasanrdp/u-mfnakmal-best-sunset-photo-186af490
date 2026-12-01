/**
 * Golden Terraces — Best Sunset Photo (make.fun)
 *
 * A deterministic, dependency-free TypeScript program that paints one
 * AI-generated sunset photograph and writes it to /output/entry.png:
 * the sun low over flooded rice terraces, its light spilling across the
 * water, a lone farmer in silhouette on a terrace ridge.
 *
 * No network, no randomness at run time: every pixel is a pure function
 * of a fixed seed, so two runs produce byte-identical output.
 * The image is 1024 x 1024 and encoded as PNG with Node's built-in zlib.
 */

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------- canvas ----------
const W = 1024;
const H = 1024;
const HORIZON = 560;
const SUN_X = 512;
const SUN_Y = 496;
const SUN_R = 74;
const TERRACE_BANDS = 6;
const BAND_H = (H - HORIZON) / TERRACE_BANDS;

type RGB = [number, number, number];

// ---------- deterministic random (mulberry32, fixed seed) ----------
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261130);

// ---------- small helpers ----------
const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (t: number): number => t * t * (3 - 2 * t);
function mix(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function put(px: Uint8Array, x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = clamp(c[0], 0, 255);
  px[i + 1] = clamp(c[1], 0, 255);
  px[i + 2] = clamp(c[2], 0, 255);
}

// ---------- sky gradient ----------
const SKY_STOPS: Array<[number, RGB]> = [
  [0.0, [43, 27, 77]], // dusky violet overhead
  [0.25, [94, 44, 92]], // mauve
  [0.5, [176, 62, 74]], // rose
  [0.72, [232, 110, 58]], // ember orange
  [0.88, [248, 164, 76]], // amber
  [1.0, [255, 214, 128]], // horizon gold
];
function skyColorAt(y: number): RGB {
  const t = clamp(y / HORIZON, 0, 1);
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const [t0, c0] = SKY_STOPS[i];
    const [t1, c1] = SKY_STOPS[i + 1];
    if (t >= t0 && t <= t1) return mix(c0, c1, smooth((t - t0) / (t1 - t0)));
  }
  return SKY_STOPS[SKY_STOPS.length - 1][1];
}

// ---------- smooth value noise (coarse grid, bilinear, tiling) ----------
// Low-frequency texture: smooth enough to compress well in the PNG.
// The grid wraps, so noise2 can be sampled at any scale without seams.
const NOISE_N = 64;
const noiseGrid: number[] = [];
for (let i = 0; i < NOISE_N * NOISE_N; i++) noiseGrid.push(rand());
function noise2(x: number, y: number): number {
  const gx = ((((x % 1) + 1) % 1) * NOISE_N);
  const gy = ((((y % 1) + 1) % 1) * NOISE_N);
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const x0 = ix % NOISE_N;
  const y0 = iy % NOISE_N;
  const x1 = (x0 + 1) % NOISE_N;
  const y1 = (y0 + 1) % NOISE_N;
  const fx = smooth(gx - ix);
  const fy = smooth(gy - iy);
  const v00 = noiseGrid[y0 * NOISE_N + x0];
  const v10 = noiseGrid[y0 * NOISE_N + x1];
  const v01 = noiseGrid[y1 * NOISE_N + x0];
  const v11 = noiseGrid[y1 * NOISE_N + x1];
  return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fy);
}

// ---------- sky: gradient, sun, glow, clouds ----------
function paintSky(px: Uint8Array): void {
  for (let y = 0; y < HORIZON; y++) {
    const base = skyColorAt(y);
    for (let x = 0; x < W; x++) {
      const dx = x - SUN_X;
      const dy = y - SUN_Y;
      const d = Math.sqrt(dx * dx + dy * dy);
      let c: RGB = base;
      // Wide warm glow around the sun.
      const glow = Math.exp(-(d * d) / (2 * 260 * 260));
      c = mix(c, [255, 190, 110], glow * 0.55);
      // Bright sun disc with a soft edge.
      if (d < SUN_R) {
        const edge = smooth(clamp((SUN_R - d) / 14, 0, 1));
        c = mix(c, [255, 244, 200], 0.35 + 0.65 * edge);
      }
      // Horizontal cloud patches, warm-lit on top, stretched wide.
      // Sampled at low frequency so the patches are broad and soft,
      // and kept off the sun disc itself.
      if (y < HORIZON - 40 && d > SUN_R + 8) {
        const n =
          0.7 * noise2((x / W) * 0.22, (y / H) * 0.5) +
          0.3 * noise2((x / W) * 0.55 + 0.31, (y / H) * 1.1 + 0.17);
        if (n > 0.6) {
          const amt = smooth((n - 0.6) / 0.4) * 0.5;
          const lit: RGB = y < SUN_Y ? [255, 172, 122] : [168, 82, 116];
          c = mix(c, lit, amt);
        }
      }
      put(px, x, y, c);
    }
  }
}

// ---------- terraces: flooded bands reflecting the sky ----------
// Boundary curves between terrace bands; the same curves place the
// farmer's feet and his reflection, so the figure stands on the ridge.
function terraceBoundary(k: number, x: number): number {
  return (
    HORIZON +
    k * BAND_H +
    16 * Math.sin(x * 0.004 + k * 1.7) +
    7 * Math.sin(x * 0.013 + k * 2.9)
  );
}
function terraceBand(x: number, y: number): number {
  for (let k = TERRACE_BANDS - 1; k >= 0; k--) {
    if (y >= terraceBoundary(k, x)) return k;
  }
  return 0;
}
function paintTerraces(px: Uint8Array): void {
  for (let y = HORIZON; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = terraceBand(x, y);
      // Dark earth lip on every terrace edge.
      let onRidge = false;
      for (let b = 0; b <= TERRACE_BANDS; b++) {
        if (Math.abs(y - terraceBoundary(b, x)) < 2) {
          onRidge = true;
          break;
        }
      }
      if (onRidge) {
        put(px, x, y, [46, 28, 20]);
        continue;
      }
      // Water mirrors the sky above the horizon, darker and warmer
      // the deeper the band, with a shimmer of horizontal ripples.
      const mirrorY = HORIZON - (y - HORIZON) * 0.55 - k * 12;
      const reflected = skyColorAt(clamp(mirrorY, 0, HORIZON));
      const darken = 0.52 - k * 0.02;
      let c: RGB = [
        reflected[0] * darken,
        reflected[1] * darken,
        reflected[2] * darken,
      ];
      const ripple = noise2((x / W) * 0.8, (y / H) * 1.2);
      if (ripple > 0.68) {
        c = mix(c, [255, 205, 140], smooth((ripple - 0.68) / 0.32) * 0.35);
      }
      // Sun glitter: a bright path down the water under the sun.
      const gx = Math.exp(-((x - SUN_X) * (x - SUN_X)) / (2 * 110 * 110));
      const shimmer = 0.5 + 0.5 * Math.sin(y * 0.35 + noise2(x / W, y / H) * 4);
      const fade = clamp(1 - (y - HORIZON) / (H - HORIZON), 0.25, 1);
      c = mix(c, [255, 200, 120], gx * shimmer * 0.45 * fade);
      put(px, x, y, c);
    }
  }
}

// ---------- farmer silhouette on the second terrace ridge ----------
const FARMER_X = 660;
const FARMER_FEET = terraceBoundary(1, FARMER_X);
function distToSeg(
  px0: number,
  py0: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy;
  let t = len2 === 0 ? 0 : ((px0 - ax) * vx + (py0 - ay) * vy) / len2;
  t = clamp(t, 0, 1);
  const dx = px0 - (ax + t * vx);
  const dy = py0 - (ay + t * vy);
  return Math.sqrt(dx * dx + dy * dy);
}
function farmerHit(x: number, y: number): boolean {
  const fy = y - FARMER_FEET; // 0 at the feet, negative upward
  if (fy > 0 || fy < -62) return false;
  // Conical hat: triangle, apex at -62, base at -50.
  if (fy <= -50 && fy >= -62 && Math.abs(x - FARMER_X) <= ((fy + 62) / 12) * 13)
    return true;
  // Head.
  const hx = x - FARMER_X;
  const hy = fy + 47;
  if (hx * hx + hy * hy <= 25) return true;
  // Torso: trapezoid from shoulders (-44) to waist (-22).
  if (fy <= -22 && fy >= -44) {
    const half = lerp(8, 5, (fy + 44) / 22);
    if (Math.abs(x - FARMER_X) <= half) return true;
  }
  // Legs.
  if (fy <= -2 && fy > -22) {
    if (Math.abs(x - (FARMER_X - 4)) <= 2.5) return true;
    if (Math.abs(x - (FARMER_X + 4)) <= 2.5) return true;
  }
  // Right arm reaching to a planting pole.
  if (distToSeg(x, y, FARMER_X + 6, FARMER_FEET - 42, FARMER_X + 17, FARMER_FEET - 25) <= 2)
    return true;
  if (distToSeg(x, y, FARMER_X + 17, FARMER_FEET - 25, FARMER_X + 24, FARMER_FEET + 5) <= 1.5)
    return true;
  return false;
}
function paintFarmer(px: Uint8Array): void {
  const dark: RGB = [28, 16, 14];
  // Reflection in the water below the ridge: mirrored, faded, wavy.
  for (let y = Math.ceil(FARMER_FEET); y < Math.min(H, FARMER_FEET + 70); y++) {
    for (let x = FARMER_X - 30; x <= FARMER_X + 30; x++) {
      const wobble = Math.sin(y * 0.3) * 2;
      const ry = 2 * FARMER_FEET - y;
      if (farmerHit(x + wobble, ry)) {
        const i = (y * W + x) * 3;
        const a = 0.35;
        px[i] = px[i] * (1 - a) + dark[0] * a;
        px[i + 1] = px[i + 1] * (1 - a) + dark[1] * a;
        px[i + 2] = px[i + 2] * (1 - a) + dark[2] * a;
      }
    }
  }
  // The figure itself.
  for (let y = Math.floor(FARMER_FEET) - 62; y <= Math.ceil(FARMER_FEET); y++) {
    for (let x = FARMER_X - 30; x <= FARMER_X + 30; x++) {
      if (farmerHit(x, y)) put(px, x, y, dark);
    }
  }
  // Three distant birds in the evening sky.
  const birds: Array<[number, number, number]> = [
    [300, 210, 9],
    [330, 196, 7],
    [352, 216, 6],
  ];
  for (const [bx, by, s] of birds) {
    for (let t = -s; t <= s; t++) {
      put(px, bx + t, by + Math.abs(t) * 0.45, [40, 24, 40]);
    }
  }
}

// ---------- finish: vignette + periodic dither (compresses well) ----------
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
function finish(px: Uint8Array): void {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const nx = (x - W / 2) / (W / 2);
      const ny = (y - H / 2) / (H / 2);
      const vig = 1 - 0.16 * clamp(nx * nx + ny * ny, 0, 1);
      const dither = (BAYER4[y % 4][x % 4] / 16 - 0.5) * 1.5;
      px[i] = clamp(px[i] * vig + dither, 0, 255);
      px[i + 1] = clamp(px[i + 1] * vig + dither, 0, 255);
      px[i + 2] = clamp(px[i + 2] * vig + dither, 0, 255);
    }
  }
}

// ---------- PNG encoder (filter 2 "Up" rows, zlib level 9) ----------
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(px: Uint8Array): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  const prev = Buffer.alloc(W * 3);
  for (let y = 0; y < H; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 2; // filter: Up
    for (let x = 0; x < W * 3; x++) {
      const v = px[y * W * 3 + x];
      raw[rowStart + 1 + x] = (v - prev[x] + 256) & 0xff;
      prev[x] = v;
    }
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- entry point ----------
function main(): void {
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const px = new Uint8Array(W * H * 3);
  paintSky(px);
  paintTerraces(px);
  paintFarmer(px);
  finish(px);
  const png = encodePng(px);
  const out = join(outDir, "entry.png");
  writeFileSync(out, png);
  const hash = createHash("sha256").update(png).digest("hex");
  console.log(`wrote ${out} (${png.length} bytes, sha256 ${hash})`);
}

main();
