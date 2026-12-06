#!/usr/bin/env node
/**
 * Extracts the five approved Ribbon A colour variants from the approved
 * palette sheet (design/source/ribbon-a-palette-preview.png) into transparent
 * PNG/WebP files, without redrawing or altering the artwork.
 *
 * Method: each tile has a known, flat background colour. Pixels connected to
 * the tile border through near-background colours are treated as background;
 * anti-aliased edge pixels receive a partial alpha, and their colour is
 * "un-mixed" from the background so no halo remains. Every other pixel (the
 * ribbon itself, including its original shading) is copied unchanged.
 *
 * This is an interim measure: the sheet's tiles are ~300 px wide. Replace the
 * outputs with original production artwork (SVG or high-resolution PNG) when
 * it is supplied. See docs/BRAND_GUIDELINES.md.
 *
 * Usage: node scripts/extract-logos.mjs [sourcePng] [outDir]
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const src = process.argv[2] ?? 'design/source/ribbon-a-palette-preview.png';
const outDir = process.argv[3] ?? 'public/brand';

// Tile geometry measured from the 1200x864 palette sheet.
const ROW1 = 135;
const ROW2 = 488;
const COLS = [42, 420, 798];
const TILE_W = 359;
const TILE_H = 271;
const INSET = 14; // stay clear of the tiles' rounded corners

const variants = [
  { name: 'graphite', x: COLS[0], y: ROW1, bg: [0xf1, 0xf2, 0xf5] },
  { name: 'momentum-green', x: COLS[1], y: ROW1, bg: [0xf1, 0xf2, 0xf5] },
  { name: 'mist', x: COLS[2], y: ROW1, bg: [0x34, 0x3c, 0x49] },
  { name: 'slate', x: COLS[0], y: ROW2, bg: [0xf1, 0xf2, 0xf5] },
  { name: 'carbon', x: COLS[1], y: ROW2, bg: [0xf1, 0xf2, 0xf5] },
];

const BG_REACH = 38; // max distance from background still treated as background when flood-filling
const EDGE_BAND = 2; // px band around the background region that receives soft alpha
const PAD = 6;

const dist = (r, g, b, bg) => Math.hypot(r - bg[0], g - bg[1], b - bg[2]);

async function extract(v) {
  const left = v.x + INSET;
  const top = v.y + INSET;
  const w = TILE_W - INSET * 2;
  const h = TILE_H - INSET * 2;
  const { data } = await sharp(src)
    .removeAlpha()
    .extract({ left, top, width: w, height: h })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const n = w * h;
  const d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = dist(data[i * 3], data[i * 3 + 1], data[i * 3 + 2], v.bg);

  // 1. Flood-fill background from the crop border.
  const isBg = new Uint8Array(n);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (isBg[i] || d[i] > BG_REACH) continue;
    isBg[i] = 1;
    const x = i % w;
    const y = (i / w) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - w);
    if (y < h - 1) stack.push(i + w);
  }

  // 2. Distance (in px) from the background region, capped at EDGE_BAND + 1.
  const near = new Uint8Array(n).fill(EDGE_BAND + 1);
  for (let i = 0; i < n; i++) if (isBg[i]) near[i] = 0;
  for (let pass = 1; pass <= EDGE_BAND; pass++) {
    for (let i = 0; i < n; i++) {
      if (near[i] !== EDGE_BAND + 1) continue;
      const x = i % w;
      const y = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          if (near[yy * w + xx] === pass - 1) near[i] = pass;
        }
    }
  }

  // 3. Alpha: 0 for clean background, soft for edges, 1 for the artwork.
  const out = Buffer.alloc(n * 4);
  const R = 3;
  for (let i = 0; i < n; i++) {
    const x = i % w;
    const y = (i / w) | 0;
    let a = 1;
    if (near[i] <= EDGE_BAND) {
      // Reference foreground distance: strongest nearby non-background pixel.
      let ref = 0;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (!isBg[j] && d[j] > ref) ref = d[j];
        }
      a = ref > 0 ? Math.min(1, d[i] / ref) : 0;
      if (isBg[i] && d[i] < 10) a = 0;
    }
    const o = i * 4;
    if (a <= 0.01) {
      out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c++) {
      const p = data[i * 3 + c];
      const f = v.bg[c] + (p - v.bg[c]) / a; // un-mix from the tile background
      out[o + c] = Math.max(0, Math.min(255, Math.round(f)));
    }
    out[o + 3] = Math.round(a * 255);
  }

  // 4. Trim to the artwork bounds plus padding.
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let i = 0; i < n; i++) {
    if (out[i * 4 + 3] < 8) continue;
    const x = i % w;
    const y = (i / w) | 0;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  minX = Math.max(0, minX - PAD);
  minY = Math.max(0, minY - PAD);
  maxX = Math.min(w - 1, maxX + PAD);
  maxY = Math.min(h - 1, maxY + PAD);
  const img = sharp(out, { raw: { width: w, height: h, channels: 4 } }).extract({
    left: minX,
    top: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  });
  const base = path.join(outDir, `ribbon-a-${v.name}`);
  await img.clone().png({ compressionLevel: 9 }).toFile(`${base}.png`);
  await img.clone().webp({ lossless: true }).toFile(`${base}.webp`);
  return { name: v.name, width: maxX - minX + 1, height: maxY - minY + 1 };
}

await mkdir(outDir, { recursive: true });
for (const v of variants) console.log(await extract(v));
