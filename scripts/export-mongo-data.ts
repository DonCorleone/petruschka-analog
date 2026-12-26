/**
 * Exports the MongoDB data snapshot to src/generated/mongo-snapshot.json.
 *
 * Run before `npm run build` (locally with MONGODB_CONNECTION_STRING set,
 * in CI via the MONGODB_CONNECTION_STRING secret):
 *
 *   npm run data && npm run build
 */
import { writeFile } from 'node:fs/promises';
import { buildMongoSnapshot } from '../src/server/lib/snapshot';

const snapshot = await buildMongoSnapshot();

const outFile = new URL('../src/generated/mongo-snapshot.json', import.meta.url);
await writeFile(outFile, JSON.stringify(snapshot, null, 2) + '\n');

console.log(`✅ Wrote ${outFile.pathname}`);
console.log(`   generatedAt: ${snapshot.generatedAt}`);
