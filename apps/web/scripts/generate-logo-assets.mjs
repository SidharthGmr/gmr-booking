/**
 * Builds every logo asset the app serves from one source file:
 * `public/brand/logo-source.png` - the stacked lockup, with its background already removed.
 *
 * Replace that file and re-run:  node scripts/generate-logo-assets.mjs
 *
 * The source lives under `public/brand/` and nothing here writes back into that folder.
 * An earlier version read and wrote `public/logo.png`, so generating the icon destroyed the
 * artwork it had just been built from. Keep the source and the outputs apart.
 *
 * The source is a stacked lockup on a white field - the mark above, the "Gaddiwala"
 * wordmark below. From it this produces the icon alone, a horizontal lockup (mark left,
 * wordmark right), the stacked lockup, a pale cut (navy -> white) and an orange cut
 * (navy -> brand orange, orange -> white) of each for dark backgrounds, and the
 * favicon / PWA icon set.
 *
 * Two details that matter and are easy to get wrong:
 *
 *  - Every white pixel becomes transparent, not just the outer field. In a two-colour logo
 *    the white IS the page: the counters inside the letters and the window and headlight
 *    lines on the car are all meant to show whatever sits behind the mark. Keeping them
 *    opaque white puts a white box inside every "a" the moment the logo leaves a white page.
 *  - The pale cut therefore only has to recolour one thing: navy becomes white. Orange
 *    reads on both light and dark and is left exactly as drawn.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, encodePng } from './png.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = join(here, '..', 'public');
const imagesDir = join(publicDir, 'images');
const appDir = join(here, '..', 'src', 'app');

/* ------------------------------------------------------------------ pixel helpers */

const at = (img, x, y) => (y * img.width + x) * 4;

const blank = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });

/** Blue-dominant and dark: the navy the mark and wordmark are drawn in. */
const isNavy = (r, g, b) => b > r && b - r > 20 && (r + g + b) / 3 < 170;

/** Red-dominant and warm: the orange of the swoosh, the sparks and the dot of the "i". */
const isOrange = (r, g, b) => r > b && r - b > 60 && r > 140 && g < r;

/**
 * Turn white into transparency, softly.
 *
 * Keyed on the smallest channel rather than on luminance: white has a minimum of 255, while
 * the navy (min ~4) and the orange (min ~10) are nowhere near it, so the brand colours come
 * through completely untouched and only the page-white fades. The ramp between 200 and 240
 * is what keeps the curved edges smooth instead of stair-stepped.
 */
function keyWhite(img) {
  const out = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data) };
  for (let i = 0; i < out.data.length; i += 4) {
    if (out.data[i + 3] === 0) continue;
    const min = Math.min(out.data[i], out.data[i + 1], out.data[i + 2]);
    if (min >= 240) out.data[i + 3] = 0;
    else if (min > 200) out.data[i + 3] = Math.round(out.data[i + 3] * ((240 - min) / 40));
  }
  return out;
}

/** Crop to the given box. */
function crop(img, x0, y0, w, h) {
  const out = blank(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const s = at(img, x0 + x, y0 + y);
      const d = at(out, x, y);
      out.data[d] = img.data[s]; out.data[d + 1] = img.data[s + 1];
      out.data[d + 2] = img.data[s + 2]; out.data[d + 3] = img.data[s + 3];
    }
  }
  return out;
}

/** Shrink the frame to whatever is actually drawn. */
function trim(img) {
  let x0 = img.width, x1 = -1, y0 = img.height, y1 = -1;
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      if (img.data[at(img, x, y) + 3] > 8) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return img;
  return crop(img, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}

/** Area-average resize. Slower than nearest, and the only one that survives a 1254 -> 32 drop. */
function resize(img, width, height) {
  const out = blank(width, height);
  const sx = img.width / width;
  const sy = img.height / height;

  for (let y = 0; y < height; y += 1) {
    const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < width; x += 1) {
      const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1 && yy < img.height; yy += 1) {
        for (let xx = x0; xx < x1 && xx < img.width; xx += 1) {
          const i = at(img, xx, yy);
          const alpha = img.data[i + 3] / 255;
          // Weight colour by alpha, or transparent pixels drag the edges toward black.
          r += img.data[i] * alpha; g += img.data[i + 1] * alpha; b += img.data[i + 2] * alpha;
          a += img.data[i + 3]; n += 1;
        }
      }
      const d = at(out, x, y);
      const alphaMean = a / n;
      const weight = alphaMean / 255;
      out.data[d] = weight > 0 ? r / n / weight : 0;
      out.data[d + 1] = weight > 0 ? g / n / weight : 0;
      out.data[d + 2] = weight > 0 ? b / n / weight : 0;
      out.data[d + 3] = alphaMean;
    }
  }
  return out;
}

/** Draw `src` onto `dst` at (x, y), source-over. */
function paste(dst, src, x, y) {
  for (let sy = 0; sy < src.height; sy += 1) {
    for (let sx = 0; sx < src.width; sx += 1) {
      const dx = x + sx, dy = y + sy;
      if (dx < 0 || dy < 0 || dx >= dst.width || dy >= dst.height) continue;
      const s = at(src, sx, sy);
      const d = at(dst, dx, dy);
      const sa = src.data[s + 3] / 255;
      if (sa === 0) continue;
      const da = dst.data[d + 3] / 255;
      const outA = sa + da * (1 - sa);
      for (let c = 0; c < 3; c += 1) {
        dst.data[d + c] = (src.data[s + c] * sa + dst.data[d + c] * da * (1 - sa)) / outA;
      }
      dst.data[d + 3] = outA * 255;
    }
  }
}

/** Centre an image in a square of `size`, with `pad` fraction of breathing room. */
function squarePad(img, size, pad = 0.08) {
  const inner = Math.round(size * (1 - pad * 2));
  const scale = Math.min(inner / img.width, inner / img.height);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = blank(size, size);
  paste(canvas, resize(img, w, h), Math.round((size - w) / 2), Math.round((size - h) / 2));
  return canvas;
}

/** The pale cut, for dark backgrounds: navy becomes white, orange stays orange. */
function paleCut(img) {
  const out = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data) };
  for (let i = 0; i < out.data.length; i += 4) {
    if (out.data[i + 3] < 8) continue;
    if (!isNavy(out.data[i], out.data[i + 1], out.data[i + 2])) continue;
    out.data[i] = 255; out.data[i + 1] = 255; out.data[i + 2] = 255;
  }
  return out;
}

/**
 * The brand orange exactly as drawn, sampled from the artwork so a recolour cannot
 * drift from it: the alpha-weighted mean of the strongly orange pixels.
 */
function sampleOrange(img) {
  let r = 0, g = 0, b = 0, w = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    const a = img.data[i + 3];
    if (a < 200) continue;
    if (!isOrange(img.data[i], img.data[i + 1], img.data[i + 2])) continue;
    r += img.data[i] * a; g += img.data[i + 1] * a; b += img.data[i + 2] * a; w += a;
  }
  if (w === 0) throw new Error('no orange pixels found to sample the brand orange from');
  return [Math.round(r / w), Math.round(g / w), Math.round(b / w)];
}

/** The orange cut, two colours swapped: navy becomes the brand orange, orange becomes white. */
function orangeCut(img, orange) {
  const out = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data) };
  for (let i = 0; i < out.data.length; i += 4) {
    if (out.data[i + 3] < 8) continue;
    const [r, g, b] = [out.data[i], out.data[i + 1], out.data[i + 2]];
    if (isNavy(r, g, b)) {
      out.data[i] = orange[0]; out.data[i + 1] = orange[1]; out.data[i + 2] = orange[2];
    } else if (isOrange(r, g, b)) {
      out.data[i] = 255; out.data[i + 1] = 255; out.data[i + 2] = 255;
    }
  }
  return out;
}

/* ------------------------------------------------------------------ ICO container */

/**
 * A .ico holding one PNG per size. PNG-in-ICO is understood by every browser still in use,
 * and avoids hand-rolling a BMP with its upside-down rows and AND mask.
 */
function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(entries.length, 4);

  const directory = Buffer.alloc(16 * entries.length);
  let offset = header.length + directory.length;

  entries.forEach((entry, index) => {
    const at16 = index * 16;
    directory[at16] = entry.size >= 256 ? 0 : entry.size;      // 0 means 256
    directory[at16 + 1] = entry.size >= 256 ? 0 : entry.size;
    directory[at16 + 2] = 0; // palette
    directory[at16 + 3] = 0; // reserved
    directory.writeUInt16LE(1, at16 + 4);  // colour planes
    directory.writeUInt16LE(32, at16 + 6); // bits per pixel
    directory.writeUInt32LE(entry.png.length, at16 + 8);
    directory.writeUInt32LE(offset, at16 + 12);
    offset += entry.png.length;
  });

  return Buffer.concat([header, directory, ...entries.map((entry) => entry.png)]);
}

/* ------------------------------------------------------------------ build */

/** The one folder this script reads from and must never write into. */
const sourceDir = join(publicDir, 'brand');
const sourcePath = join(sourceDir, 'logo-source.png');

const write = (path, image) => {
  // Belt and braces: an output path inside the source folder would overwrite the artwork.
  if (path.startsWith(sourceDir)) throw new Error(`refusing to write into the source folder: ${path}`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, encodePng(image));
  console.log(`  ${path.replace(join(here, '..'), '.')}  ${image.width}x${image.height}`);
};

const source = decodePng(readFileSync(sourcePath));
console.log(`source: public/brand/logo-source.png ${source.width}x${source.height}`);

const cut = keyWhite(source);

// The stacked source splits at its one full-width empty row; find it rather than hard-code.
const rowEmpty = (y) => {
  for (let x = 0; x < cut.width; x += 1) if (cut.data[at(cut, x, y) + 3] > 8) return false;
  return true;
};
let firstInk = 0;
while (firstInk < cut.height && rowEmpty(firstInk)) firstInk += 1;
let lastInk = cut.height - 1;
while (lastInk > 0 && rowEmpty(lastInk)) lastInk -= 1;

let gapStart = -1, gapLength = 0, run = -1;
for (let y = firstInk; y <= lastInk; y += 1) {
  if (rowEmpty(y)) { if (run < 0) run = y; }
  else { if (run >= 0 && y - run > gapLength) { gapStart = run; gapLength = y - run; } run = -1; }
}
if (gapStart < 0) throw new Error('could not find the split between the mark and the wordmark');
console.log(`split: mark ends at row ${gapStart}, wordmark starts at row ${gapStart + gapLength}`);

const mark = trim(crop(cut, 0, firstInk, cut.width, gapStart - firstInk));
const wordmark = trim(crop(cut, 0, gapStart + gapLength, cut.width, lastInk - (gapStart + gapLength) + 1));
const stacked = trim(cut);

/** Mark on the left, wordmark on the right, optically centred and sized off the cap height. */
function horizontal(markImg, wordImg) {
  const height = 320;
  const markH = height;
  const markW = Math.round((markImg.width / markImg.height) * markH);
  // The wordmark is set to about 46% of the mark's height so the two read as one unit.
  const wordH = Math.round(height * 0.46);
  const wordW = Math.round((wordImg.width / wordImg.height) * wordH);
  const gap = Math.round(height * 0.08);

  const canvas = blank(markW + gap + wordW, height);
  paste(canvas, resize(markImg, markW, markH), 0, 0);
  paste(canvas, resize(wordImg, wordW, wordH), markW + gap, Math.round((height - wordH) / 2));
  return trim(canvas);
}

const lockupH = horizontal(mark, wordmark);

console.log('\nwriting assets:');
const variants = [
  ['logo', mark, 512],
  ['logo-full', lockupH, null],
  ['logo-stacked', stacked, null],
];

const brandOrange = sampleOrange(cut);
console.log(`brand orange sampled from the artwork: rgb(${brandOrange.join(', ')})`);

for (const [name, image, square] of variants) {
  const normal = square ? squarePad(image, square, 0.04) : resize(image, image.width, image.height);
  const light = paleCut(normal);
  const orange = orangeCut(normal, brandOrange);
  for (const dir of [publicDir, imagesDir]) {
    write(join(dir, `${name}.png`), normal);
    write(join(dir, `${name}-light.png`), light);
    write(join(dir, `${name}-orange.png`), orange);
  }
}

// Favicon and platform icons, all from the mark.
const icoSizes = [16, 32, 48];
const ico = buildIco(icoSizes.map((size) => ({ size, png: encodePng(squarePad(mark, size, 0.02)) })));
mkdirSync(appDir, { recursive: true });
// src/app only. A copy at public/favicon.ico collides with the metadata route Next builds
// from this file, and Next answers the collision with a 500 rather than picking one.
writeFileSync(join(appDir, 'favicon.ico'), ico);
console.log(`  ./src/app/favicon.ico  ${icoSizes.join(', ')}px`);

write(join(appDir, 'apple-icon.png'), squarePad(mark, 180, 0.06));

// These four paths are the ones src/app/manifest.ts lists; keep the two in step.
const iconsDir = join(publicDir, 'icons');
write(join(iconsDir, 'icon-192.png'), squarePad(mark, 192, 0.06));
write(join(iconsDir, 'icon-512.png'), squarePad(mark, 512, 0.06));
// Android crops a maskable icon to whatever shape the launcher uses, so these get a much
// wider margin - the mark has to survive being cut to a circle.
write(join(iconsDir, 'icon-maskable-192.png'), squarePad(mark, 192, 0.2));
write(join(iconsDir, 'icon-maskable-512.png'), squarePad(mark, 512, 0.2));

console.log('\ndone.');
