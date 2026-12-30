// Builds the Voice lab page (docs/product/voice-lab/CONTRACT.md section 3): the TypeScript of admin/voice-lab becomes plain files the browser loads from our own address.
// Usage: npm run build:voice-lab. tests/voice-lab/page-built.test.ts builds again and compares, so a change without a build is found.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = 'public/admin/voice';
/** The worker and the sound tap run in places of their own, so each is a whole file. One whose source is not there yet is left out. */
export const FILES = { 'page.js': 'admin/voice-lab/main.ts', 'worker.js': 'admin/voice-lab/hear/worker.ts', 'tap.js': 'admin/voice-lab/record/tap.ts' };

/** One source file as one plain file. Not minified, so a person can read it. */
export async function one(source, format = 'iife') {
  const b = await rolldown({ cwd: root, input: join(root, source), platform: 'browser', onLog(level, log) { if (level === 'warn') throw new Error(`${source}: ${log.message}`); } });
  try { return (await b.generate({ format, minify: false, codeSplitting: false, /* its own default is refused inside vitest */ sourcemapIgnoreList: false })).output[0].code; } finally { await b.close(); }
}
/** Name of each file and its text. Writes nothing. @returns {Promise<Record<string, string>>} */
export async function build() {
  /** @type {Record<string, string>} */ const files = {}; for (const [name, source] of Object.entries(FILES)) if (existsSync(join(root, source))) files[name] = await one(source); return files;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, OUT), { recursive: true });
  for (const [name, text] of Object.entries(await build())) { writeFileSync(join(root, OUT, name), text); console.log(`${OUT}/${name}  ${Math.round(text.length / 1024)} KB`); }
}
