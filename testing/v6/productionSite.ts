// The app as it is published, with V6 on: one production build for the whole run, and a small site of its own for each test. Nothing here is shared between tests except the files, which nobody changes.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { test as base } from '@playwright/test';

const LIMIT_MS = 240_000, TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
/** One folder a run: every worker has the same parent. firstBuild.ts takes it away at the end. */
export const buildFolder = (runner: number) => join(tmpdir(), `v6-production-${runner}`);
async function build(): Promise<string> {
  const dir = buildFolder(process.ppid), said = `${dir}.said`; let first = true; try { mkdirSync(dir); } catch { first = false; }
  if (first) {
    const made = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', dir], { encoding: 'utf8', timeout: LIMIT_MS, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_APP_ENV: 'production',
      EXPO_PUBLIC_COACH_V6: '', EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_public_test_key' } });
    writeFileSync(said, made.status === 0 ? 'built' : `not built: ${made.stderr?.slice(-2000)}`);
  }
  for (const end = Date.now() + LIMIT_MS; !existsSync(said); await new Promise(r => setTimeout(r, 500))) if (Date.now() > end) throw new Error('The production build did not come');
  const words = readFileSync(said, 'utf8'); if (words !== 'built') throw new Error(words);
  return dir;
}
export type Site = { dir: string; url: string; /** Script files that get no answer at all, neither a file nor a failure; and what was asked for. */ hangs: (file: string) => boolean; asked: string[]; /** Another version is published: the page names other files, and the open version's files are gone. Opening the page again gets the new version, which is the same one here. */ gone: boolean };
export const test = base.extend<{ site: Site }>({
  site: [async ({}, use) => {
    const dir = await build(), site: Site = { dir, url: '', gone: false, hangs: () => false, asked: [] };
    const server = createServer((req, res) => {
      if (req.headers['sec-fetch-dest'] === 'document') site.gone = false;
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); let file = join(dir, path);
      if (path.endsWith('.js')) { const name = path.split('/').pop()!; site.asked.push(name); if (site.hangs(name)) return; }
      if (/^\/(_expo|assets)\//.test(path) && (site.gone || !existsSync(file))) { res.writeHead(404).end(); return; } // vercel.json: a file that is not there is not the page
      if (!file.startsWith(dir) || !existsSync(file) || statSync(file).isDirectory()) file = join(dir, 'index.html');
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
      if (site.gone && file.endsWith('index.html')) res.end(readFileSync(file, 'utf8').replace(/index-[0-9a-f]+\.js/g, 'index-0123456789abcdef.js')); else createReadStream(file).pipe(res);
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done)); site.url = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    await use(site); server.closeAllConnections(); server.close();
  }, { timeout: LIMIT_MS + 30_000 }],
  baseURL: async ({ site }, use) => { await use(site.url); },
});
