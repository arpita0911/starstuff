// npm run icons:generate
// Renders the original Starstuff mark (a four-point star crossed by a tilted orbital ring with one
// small moon) into the PWA icon set under public/icons/. Pure geometry, no third-party artwork.
// Spec: PHASE_2_FRONTEND_INTEGRATION_PROMPT.md P2.1 (identity) and P2.5 (icon sizes).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { ROOT } from './lib/content.ts';

const OUT = join(ROOT, 'public', 'icons');
const BG = '#191724';
const STAR = '#FFE0E6';
const RING = '#B18B9A';

/** The mark centred on (0,0), fitting a radius of about 170 units. */
function mark(): string {
  const star = 'M0 -150 C 9 -42, 42 -9, 150 0 C 42 9, 9 42, 0 150 C -9 42, -42 9, -150 0 C -42 -9, -9 -42, 0 -150 Z';
  // Back half of the ring, then the star, then the front half with a thin background-coloured gap
  // so the ring reads as passing in front of the star.
  const front = 'M -168 0 A 168 56 0 0 0 168 0';
  return `
    <g transform="rotate(-22)">
      <path d="M -168 0 A 168 56 0 0 1 168 0" fill="none" stroke="${RING}" stroke-width="11" opacity="0.75"/>
    </g>
    <path d="${star}" fill="${STAR}"/>
    <g transform="rotate(-22)">
      <path d="M -128.7 36 A 168 56 0 0 0 128.7 36" fill="none" stroke="${BG}" stroke-width="25" stroke-linecap="round"/>
      <path d="${front}" fill="none" stroke="${RING}" stroke-width="11"/>
      <circle cx="-92" cy="47" r="19" fill="${BG}"/>
      <circle cx="-92" cy="47" r="13" fill="${STAR}"/>
    </g>`;
}

/** A square icon; `scale` sets how much of the canvas the mark fills (maskable needs a safe zone). */
function iconSvg(scale: number, background = true): string {
  const s = (512 / 400) * scale;
  const bg = background
    ? `<defs><radialGradient id="g" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2A2440"/><stop offset="1" stop-color="${BG}"/></radialGradient></defs>
       <rect width="512" height="512" fill="url(#g)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${bg}
    <g transform="translate(256 256) scale(${s.toFixed(4)})">${mark()}</g></svg>`;
}

async function png(svg: string, size: number, file: string): Promise<void> {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(join(OUT, file));
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const any = iconSvg(0.86);
  const maskable = iconSvg(0.6); // mark stays inside the 80% maskable safe circle
  await png(any, 192, 'icon-192.png');
  await png(any, 512, 'icon-512.png');
  await png(maskable, 512, 'icon-maskable-512.png');
  await png(iconSvg(0.78), 180, 'apple-touch-icon-180.png');
  await png(iconSvg(0.95), 32, 'favicon-32.png');
  writeFileSync(join(OUT, 'favicon.svg'), iconSvg(0.95).replace(/\s+/g, ' ').trim() + '\n');
  console.log(`icons written to ${OUT}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
