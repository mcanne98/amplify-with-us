#!/usr/bin/env node
/**
 * Builds favicons and the Open Graph image from the extracted Ribbon A artwork
 * (public/brand/ribbon-a-*.png). The symbol is only scaled, never redrawn.
 * Run after scripts/extract-logos.mjs.
 */
import sharp from 'sharp';

const GRAPHITE = '#191D26';
const green = 'public/brand/ribbon-a-momentum-green.png';

async function icon(size, out, radius) {
  const pad = Math.round(size * 0.14);
  const inner = size - pad * 2;
  const symbol = await sharp(green).resize({ width: inner, height: inner, fit: 'inside' }).toBuffer();
  const meta = await sharp(symbol).metadata();
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${GRAPHITE}"/></svg>`);
  await sharp(bg)
    .composite([{ input: symbol, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) }])
    .png({ compressionLevel: 9 })
    .toFile(out);
}

await icon(32, 'public/favicon-32.png', 6);
await icon(180, 'public/apple-touch-icon.png', 0);
await icon(192, 'public/icon-192.png', 36);
await icon(512, 'public/icon-512.png', 96);

// Open Graph 1200x630: Graphite field, Momentum Green Ribbon A, wordmark and signature.
const W = 1200;
const H = 630;
const symbol = await sharp(green).toBuffer();
const sm = await sharp(symbol).metadata();
const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="${GRAPHITE}"/>
  <g stroke="#343C49" stroke-width="2" fill="none" opacity="0.9">
    <path d="M560 700 L1260 420"/><path d="M660 700 L1260 460"/><path d="M760 700 L1260 500"/>
  </g>
  <text x="430" y="270" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="64" font-weight="700" fill="#F1F2F5">Amplify Intelligence</text>
  <text x="430" y="345" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="38" font-weight="600" fill="#B6ED79">Advise. Transform. Empower.</text>
  <text x="430" y="400" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="28" fill="#C9CDD5">Intelligence that moves you forward.</text>
</svg>`);
await sharp(text)
  .composite([{ input: symbol, left: 110, top: Math.round((H - sm.height) / 2) }])
  .png({ compressionLevel: 9 })
  .toFile('public/og-image.png');
console.log('brand images written');
