/**
 * One-off migration: existing MongoDB content -> Sveltia CMS markdown files.
 *
 *   - staticDb.staff        -> src/content/team/<slug>.md
 *   - staticDb.press_view   -> src/content/press/<slug>.md
 *   - sponsorsDb.sponsors   -> src/content/pages/sponsoren.md
 *
 * Run once with MONGODB_CONNECTION_STRING set:
 *
 *   npm run migrate:cms
 *
 * Afterwards these collections are no longer the source of truth;
 * edit via /admin/ (Sveltia CMS).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { getMongoData } from '../src/server/lib/simple-mongo';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function yamlString(value: string | undefined | null): string {
  const v = (value ?? '').trim();
  if (!v) return '""';
  if (/[:#\n"'\[\]{}]/.test(v) || v !== v.trim() || /^\s|\s$/.test(v)) {
    return JSON.stringify(v);
  }
  return v;
}

function frontmatter(fields: Array<[string, string]>): string {
  return ['---', ...fields.map(([k, v]) => `${k}: ${v}`), '---', ''].join('\n');
}

async function migrateTeam(): Promise<number> {
  const docs = (await getMongoData(
    { $or: [{ active: { $ne: false } }, { active: { $exists: false } }] },
    'staticDb',
    'staff'
  )) || [];

  await mkdir(new URL('../src/content/team/', import.meta.url), { recursive: true });

  let count = 0;
  for (const doc of docs as any[]) {
    const slug = slugify(doc.name || `mitglied-${count + 1}`);
    const image = doc.image?.startsWith('http')
      ? doc.image
      : doc.image
        ? `/images/cms/${slugify(doc.image)}`
        : `/images/team/${slug}.jpg`; // download from render once, then self-hosted
    const md = frontmatter([
      ['slug', yamlString(slug)],
      ['name', yamlString(doc.name)],
      ['role', yamlString(doc.topic)],
      ['image', yamlString(image)],
      ['bio', yamlString(doc.bio)],
      ['sortOrder', String(doc.sortOrder ?? 100)],
      ['active', String(doc.active !== false)],
    ]);
    await writeFile(new URL(`../src/content/team/${slug}.md`, import.meta.url), md);
    count++;
  }
  console.log(`✅ team: wrote ${count} files`);
  return count;
}

async function migratePress(): Promise<number> {
  const docs = (await getMongoData({}, 'staticDb', 'press_view')) || [];

  await mkdir(new URL('../src/content/press/', import.meta.url), { recursive: true });

  let count = 0;
  for (const doc of docs as any[]) {
    const date = doc.date instanceof Date ? doc.date.toISOString().slice(0, 10) : String(doc.date ?? '');
    const slug = slugify(`${date}-${doc.source || 'presse'}-${doc.nr || count}`);
    const md = frontmatter([
      ['slug', yamlString(slug)],
      ['title', yamlString(doc.desc)],
      ['date', date],
      ['source', yamlString(doc.source)],
      ['author', yamlString(doc.author)],
      ['nr', yamlString(String(doc.nr ?? ''))],
      ['quote', yamlString(doc.quote)],
      ['link', yamlString(doc.link)],
      ['fileExtension', yamlString(doc.fileExtension)],
    ]);
    await writeFile(new URL(`../src/content/press/${slug}.md`, import.meta.url), md);
    count++;
  }
  console.log(`✅ press: wrote ${count} files`);
  return count;
}

async function migrateSponsors(): Promise<void> {
  const docs = (await getMongoData({}, 'sponsorsDb', 'sponsors')) || [];

  const sponsors = (docs as any[])
    .map((doc: any) => {
      const totalShare = doc.events?.reduce((s: number, e: any) => s + (e.share || 0), 0) || 0;
      const avg = totalShare / (doc.events?.length || 1);
      const sizeClass = avg >= 0.3 ? 'sponsor-xl' : avg >= 0.2 ? 'sponsor-lg' : avg >= 0.15 ? 'sponsor-md' : avg >= 0.1 ? 'sponsor-sm' : 'sponsor-xs';
      return { name: doc.name, url: doc.url || '#', image: doc.image ? `/images/sponsoren/${String(doc.image).trim().toLowerCase()}` : '', sizeClass, sortOrder: Math.round((1 - avg) * 100) };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const lines = [
    '---',
    'intro: Ein grosses Dankeschön an alle, die unsere Reise möglich machen!',
    'sponsors:',
    ...sponsors.flatMap(s => [
      '  - name: ' + yamlString(s.name),
      '    url: ' + yamlString(s.url),
      '    image: ' + yamlString(s.image),
      '    sizeClass: ' + s.sizeClass,
      '    sortOrder: ' + s.sortOrder,
    ]),
    '---',
    '',
  ];
  await writeFile(new URL('../src/content/pages/sponsoren.md', import.meta.url), lines.join('\n'));
  console.log(`✅ sponsoren: wrote ${sponsors.length} entries`);
}

const team = await migrateTeam();
const press = await migratePress();
await migrateSponsors();
console.log(`✅ Migration done (team: ${team}, press: ${press})`);
