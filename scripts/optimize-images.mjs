/**
 * Build-time image optimization for the static GitHub Pages deployment
 * (replaces the old Netlify image CDN / nf_resize pipeline).
 *
 *   npm run images
 *
 * - JPEG: max width 1600px (no upscale), quality 80, progressive, mozjpeg
 * - PNG: lossless recompress (logos)
 * - Thumbnails: every jpg/png also gets a `<name>-thumb.<ext>` variant
 *   (max 480px, jpeg q70) for list views - referenced via the `thumb` pipe
 * - SVG: untouched
 * Runs in CI (workflow) and locally; optimized files are committed for
 * public/images, remote Mongo images are fetched by `npm run data`.
 */
import { readdir, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('❌ sharp not installed - run: npm i --no-save sharp');
  process.exit(1);
}

const ROOT = new URL('../public/images/', import.meta.url).pathname;
const MAX_WIDTH = 1600;
const JPEG_QUALITY = 80;
const THUMB_WIDTH = 480;
const THUMB_JPEG_QUALITY = 70;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

let done = 0;
for await (const file of walk(ROOT)) {
  const ext = extname(file).toLowerCase();
  if (ext === '.svg') continue;
  if (ext !== '.jpg' && ext !== '.jpeg' && ext !== '.png') continue;
  if (file.includes('-thumb.')) continue; // already a thumbnail

  try {
    const before = (await stat(file)).size;
    const img = sharp(file, { failOn: 'none' });
    const meta = await img.metadata();

    if (ext === '.png') {
      await img.png({ compressionLevel: 9, palette: true }).toFile(file + '.tmp');
    } else {
      await img
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .jpeg({ quality: JPEG_QUALITY, progressive: true, mozjpeg: true })
        .toFile(file + '.tmp');
    }

    const after = (await stat(file + '.tmp')).size;
    const { rename } = await import('node:fs/promises');
    await rename(file + '.tmp', file);
    console.log(`${((before / 1024) | 0)}kB -> ${((after / 1024) | 0)}kB  ${file.replace(ROOT, '')} (${meta.width}x${meta.height})`);
    done++;

    // list-view thumbnail next to the full-size image
    const thumbFile = file.replace(/\.(jpe?g|png)$/i, '-thumb.$1');
    const thumb = sharp(file, { failOn: 'none' }).resize({ width: THUMB_WIDTH, withoutEnlargement: true });
    if (ext === '.png') {
      await thumb.png({ compressionLevel: 9, palette: true }).toFile(thumbFile);
    } else {
      await thumb.jpeg({ quality: THUMB_JPEG_QUALITY, progressive: true, mozjpeg: true }).toFile(thumbFile);
    }
    console.log(`  thumb ${((await stat(thumbFile)).size / 1024).toFixed(1)}kB  ${thumbFile.replace(ROOT, '')}`);
  } catch (err) {
    console.warn(`skip ${file}: ${err.message}`);
  }
}
console.log(`✅ optimized ${done} images`);
