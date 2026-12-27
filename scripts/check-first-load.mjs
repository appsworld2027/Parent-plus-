// QA-DEF-1101: the script a person downloads before the first screen, read from a web export without opening a browser. Fails when one of the ways in grows past its limit.
//   npm run export:web            (runs this after the export)
//   node scripts/check-first-load.mjs <export folder>
// How long people really wait: scripts/measure-first-load.mjs. Why these parts and limits: docs/engineering/architecture/ARCHITECTURE.md, "How the web app is fetched".
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

/** Compressed kilobytes (gzip, 1000 bytes). `file`: the name of the module behind the way in (src/start/parts.ts).
 *  The visitor's 600: 557 when it was measured, and 582 with the wider safety rules for course texts (#915) joined, 27 Dec 2026. */
export const WAYS = { coach: { file: 'Coach', limit: 450 }, parent: { file: 'ParentStart', limit: 450 }, visitor: { file: 'PublicPage', limit: 600 } };
export function firstLoad(dir) {
  const js = '_expo/static/js/web', html = readFileSync(join(dir, 'index.html'), 'utf8'), first = [...html.matchAll(/<script src="\/(_expo\/static\/js\/web\/[^"]+)"/g)].map(m => m[1]);
  if (!first.length) throw new Error(`${dir}/index.html names no script`);
  const packed = name => gzipSync(readFileSync(join(dir, name)), { level: 9 }).length, text = first.map(f => readFileSync(join(dir, f), 'utf8')).join('\n');
  // The first file says which files each way in needs: "123":["/_expo/…/Coach-….js", …].
  const lists = [...text.matchAll(/\[((?:"\/_expo\/static\/js\/web\/[^"]+\.js",?)+)\]/g)].map(m => [...m[1].matchAll(/"\/([^"]+)"/g)].map(x => x[1]));
  return Object.fromEntries(Object.entries(WAYS).map(([who, { file, limit }]) => {
    const own = lists.find(l => l.some(f => f.startsWith(`${js}/${file}-`)));
    if (!own) throw new Error(`The first file does not fetch ${file}: is the web export still split? (app.json, experiments.chunking)`);
    const files = [...new Set([...first, ...own])];
    return [who, { kb: Math.round(files.reduce((a, f) => a + packed(f), 0) / 1000), limit, files: files.length }];
  }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dir = process.argv[2] ?? 'dist'; if (!existsSync(join(dir, 'index.html')) || !readdirSync(dir).length) { console.error(`No web export in ${dir}`); process.exit(1); }
  const ways = firstLoad(dir), over = Object.entries(ways).filter(([, w]) => w.kb > w.limit);
  for (const [who, w] of Object.entries(ways)) console.log(`${w.kb > w.limit ? 'FAIL' : 'PASS'}  first download, ${who}: ${w.kb} KB compressed in ${w.files} files (limit ${w.limit})`);
  if (over.length) { console.error('\nSomething new is fetched before the first screen. Find the import that brings it (tests/first-load.test.ts names it for the usual ones) and fetch it later: src/start/parts.ts.'); process.exit(1); }
}
