/**
 * Exports the MongoDB data snapshot to src/generated/mongo-snapshot.json.
 *
 * Run before `npm run build` (locally with MONGODB_CONNECTION_STRING set,
 * in CI via the MONGODB_CONNECTION_STRING secret):
 *
 *   npm run data && npm run images && npm run build
 *
 * Remote images referenced by the snapshot (flyers, merch, albums, ...) are
 * downloaded into public/images/remote/ so the static Pages deployment is
 * self-contained and no longer depends on the old Render/Netlify hosts.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { buildMongoSnapshot } from '../src/server/lib/snapshot';

const REMOTE_DIR = new URL('../public/images/remote/', import.meta.url).pathname;

/** Collect every remote image URL referenced in the snapshot. */
function collectImageUrls(snapshot: any): string[] {
  const urls = new Set<string>();
  const add = (u: unknown) => {
    if (typeof u === 'string' && /^https?:\/\//.test(u)) urls.add(u);
  };
  for (const g of snapshot.gigs ?? []) { add(g.flyerImagePath); add(g.bannerImagePath); }
  for (const t of snapshot.gigTemplates ?? []) {
    add(t.flyerImagePath); add(t.bannerImagePath); add(t.imageUrl);
    for (const td of t.ticketDetails ?? []) add(td.imageUrl);
  }
  for (const a of snapshot.albums ?? []) add(a.coverImage);
  for (const m of snapshot.merch ?? []) add(m.image);
  for (const p of snapshot.pastEvents ?? []) add(p.image);
  for (const u of snapshot.updates ?? []) add(u.mediaThumb);
  return [...urls];
}

/** Check magic bytes so HTML/SPA fallbacks are never stored as images. */
function imageKind(buf: Buffer): 'jpg' | 'png' | 'webp' | 'gif' | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buf.length > 6 && buf.subarray(0, 6).toString('ascii') === 'GIF89a' || buf.subarray(0, 6).toString('ascii') === 'GIF87a') return 'gif';
  return null;
}

/** Rewrite a remote URL to a local path, downloading the image if needed. */
async function localizeImage(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) throw new Error('suspiciously small response');
    const kind = imageKind(buf);
    if (!kind) throw new Error('not an image (magic bytes mismatch)');
    let ext = extname(new URL(url).pathname).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) {
      ext = kind === 'jpg' ? '.jpg' : `.${kind}`;
    }
    const name = createHash('md5').update(url).digest('hex').slice(0, 12) + ext;
    await writeFile(REMOTE_DIR + name, buf);
    console.log(`  🖼️  ${url.slice(0, 90)} -> images/remote/${name} (${(buf.length / 1024) | 0}kB)`);
    return `images/remote/${name}`;
  } catch (err) {
    console.warn(`  ⚠️  keep remote (${(err as Error).message}): ${url.slice(0, 90)}`);
    return url;
  }
}

function rewriteImages(obj: any, map: Map<string, string>): any {
  if (Array.isArray(obj)) return obj.map(v => rewriteImages(v, map));
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string' && map.has(v)) obj[k] = map.get(v);
      else obj[k] = rewriteImages(v, map);
    }
  }
  return obj;
}

const snapshot = await buildMongoSnapshot();

// Localize remote images
await mkdir(REMOTE_DIR, { recursive: true });
const urls = collectImageUrls(snapshot);
console.log(`🖼️  localizing ${urls.length} remote images...`);
const map = new Map<string, string>();
for (const u of urls) map.set(u, await localizeImage(u));
const localized = rewriteImages(snapshot, map);

const outFile = new URL('../src/generated/mongo-snapshot.json', import.meta.url);
await writeFile(outFile, JSON.stringify(localized, null, 2) + '\n');

console.log(`✅ Wrote ${outFile.pathname}`);
console.log(`   generatedAt: ${localized.generatedAt}`);
