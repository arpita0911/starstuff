// usage: node sheet.mjs out.jpg file1 file2 ... (labels each tile with its file basename) - contact sheet for visual review
import sharp from 'sharp';
import { basename } from 'node:path';
const [out, ...files] = process.argv.slice(2);
const T = 360, cols = 3, rows = Math.ceil(files.length / cols);
const tiles = await Promise.all(files.map(async (f, i) => {
  const img = await sharp(f, { limitInputPixels: 400_000_000 }).resize(T, T, { fit: 'contain', background: '#222' }).toBuffer();
  const label = Buffer.from(`<svg width="${T}" height="22"><rect width="${T}" height="22" fill="#000"/><text x="4" y="16" font-size="15" fill="#ff0">${basename(f)}</text></svg>`);
  return [{ input: img, left: (i % cols) * T, top: Math.floor(i / cols) * (T + 22) + 22 }, { input: label, left: (i % cols) * T, top: Math.floor(i / cols) * (T + 22) }];
}));
await sharp({ create: { width: cols * T, height: rows * (T + 22), channels: 3, background: '#111' } }).composite(tiles.flat()).jpeg({ quality: 70 }).toFile(out);
console.log(out);
