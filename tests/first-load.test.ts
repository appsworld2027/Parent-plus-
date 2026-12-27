// QA-DEF-1101: what comes with each way into the app, before its first screen. One import can bring back a hundred files, so this names the import; the size itself is checked on the web export (scripts/check-first-load.mjs).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ENDS = ['.web.tsx', '.web.ts', '.tsx', '.ts', '/index.ts', '/index.tsx', ''];
const resolve = (from: string, name: string) => ENDS.map(e => normalize(join(dirname(from), name)) + e).find(f => existsSync(f) && statSync(f).isFile());
/** Every file that comes with `start`, with the one that asked for it. Types cost nothing and import() comes later. */
function comes(start: string): Map<string, string> {
  const seen = new Map([[start, '']]);
  for (const file of seen.keys()) {
    if (!/\.tsx?$/.test(file)) continue;
    const js = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    for (const m of js.matchAll(/^\s*(?:import|export)\b[^;'"(=]*?['"](\.[^'"]+)['"]/gm)) { const to = resolve(file, m[1]); if (to && !seen.has(to)) seen.set(to, file); }
  }
  return seen;
}
const way = (seen: Map<string, string>, to: string) => { const out = [to]; while (seen.get(out[0])) out.unshift(seen.get(out[0])!); return out.join(' > '); };
const LATER: Record<string, RegExp> = {
  'the courses': /^src\/curriculum\/(index|lessons|check|loader|packs\/(drawing|phonetics|gymnastics|general))\.ts$/, 'the app itself': /^src\/v6\/shell\/(V6Shell|registry|Frame)\.tsx?$/, 'the app before V6': /^src\/earlier\//,
  'a V6 screen': /^src\/v6\/(today|classes|students|week|growth|identity|parent|look|invited|more)\/\w*(Screens?|Page|Body|Sheet|index)\.tsx?$/, 'the parent’s workspace': /^src\/parent\/ParentApp\.tsx$/, 'set-up': /^src\/onboarding\/(SetupWizard|HomeGateMount|Launchpad)\.tsx$/,
  'the check of names': /^src\/(shared\/childNames|coachpage\/unicodeData)\.ts$/, 'the planner': /^src\/teaching\//,
};
describe('before the first screen comes only what it needs', () => {
  for (const [who, start] of [['every way in', 'App.tsx'], ['the coach’s sign-in', 'src/start/Coach.tsx'], ['the parent’s sign-in', 'src/parent/ParentStart.tsx']] as const) it(who, () => {
    const seen = comes(start), bad = Object.entries(LATER).flatMap(([what, test]) => [...seen.keys()].filter(f => test.test(f)).slice(0, 1).map(f => `${what}: ${way(seen, f)}`));
    expect(bad).toEqual([]);
  });
  it('a visitor’s page: its course is chosen from those fetched for it, and nothing of the coach’s own app comes along', () => {
    const seen = comes('src/v6/parent/PublicPage.tsx');
    const bad = [...seen.keys()].filter(f => /^src\/(curriculum\/(index|packs\/(drawing|phonetics|gymnastics))\.ts|experience\/|sharing\/|creative\/|space\/mount\/|earlier\/|v6\/(shell\/(V6Shell|registry)\.|(today|students|growth)\/(index|\w*Screens?)\.)|classes\/service|auth\/AuthGate)/.test(f)).slice(0, 5).map(f => way(seen, f));
    expect(bad).toEqual([]);
  });
  it('“Let’s reconnect” comes with the sign-in: a coach without a connection meets it, and nothing can be fetched then', () => { expect(comes('src/start/Coach.tsx').has('src/v6/extra/Reconnect.tsx')).toBe(true); });
  it('the walk itself finds what is there', () => { const seen = comes('src/v6/shell/V6Shell.tsx'); for (const f of ['src/v6/today/TodayScreen.tsx', 'src/auth/AuthProvider.tsx', 'src/library/data/copy/app.en.json']) expect(seen.has(f), f).toBe(true); expect(seen.has('src/v6/growth/Growth.tsx')).toBe(false); });
});
