// QA-DEF-1101: what comes with each way into the app, before its first screen. One import can bring back a hundred files, so this names the import; the size itself is checked on the web export (scripts/check-first-load.mjs).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { PACK_LOADERS, createPackCache } from '../src/curriculum/lessons';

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
    const bad = [...seen.keys()].filter(f => /^src\/(curriculum\/(index|check|danger|packs\/(drawing|phonetics|gymnastics))\.ts|experience\/|sharing\/|creative\/|space\/mount\/|earlier\/|v6\/(shell\/(V6Shell|registry)\.|(today|students|growth)\/(index|\w*Screens?)\.)|classes\/service|auth\/AuthGate)/.test(f)).slice(0, 5).map(f => way(seen, f));
    expect(bad).toEqual([]);
  });
  it('“Let’s reconnect” comes with the sign-in: a coach without a connection meets it, and nothing can be fetched then', () => { expect(comes('src/start/Coach.tsx').has('src/v6/extra/Reconnect.tsx')).toBe(true); });
  it('the walk itself finds what is there', () => { const seen = comes('src/v6/shell/V6Shell.tsx'); for (const f of ['src/v6/today/TodayScreen.tsx', 'src/auth/AuthProvider.tsx', 'src/library/data/copy/home.en.json']) expect(seen.has(f), f).toBe(true); expect(seen.has('src/v6/growth/Growth.tsx')).toBe(false); });
});
describe('Home comes without what it does not show: each is fetched when it is opened (PR #965)', () => {
  const NOT_FOR_HOME: Record<string, RegExp> = {
    'set-up, an invitation, the screens of an assistant': /^src\/(onboarding\/(SetupWizard|SetupV6|SetupSteps|LinkAcademy|Launchpad)|spaces\/CoachInviteScreen|staff\/Assistant\w+|v6\/invited\/(InvitedFlow|AccessEnded))\.tsx$/,
    'the makers of pictures, PDFs and QR codes': /^src\/(creative\/|sharing\/(index|channels|messages)\.ts)/, 'saving a week': /^src\/v6\/week\/(service|save|week|topUp|spoken)\.ts$/,
    'the courses of single subjects': /^src\/curriculum\/(index\.ts|packs\/(drawing|phonetics|gymnastics)\.ts)$/, 'the rules that sort a review': /^src\/v6\/review\/(sort|draft)\.ts$/,
    'the rules about names in a review': /^(supabase\/functions\/_shared\/review\/(names|doer|words)|src\/v6\/memory\/(names|courseWords|rules|index))\.ts$/,
    'the words of every other screen': /^src\/library\/late\.ts$/,
    'the cards and headlines of the app before V6': /^src\/(experience\/(index|registry|context)|identity\/(index|copy|strings|headlinesHi))\.ts$/,
  };
  for (const [what, start] of [['the gate to Home', 'src/auth/inside.ts'], ['Home', 'src/v6/shell/V6Shell.tsx']] as const) it(what, () => {
    const seen = comes(start), bad = Object.entries(NOT_FOR_HOME).flatMap(([name, test]) => [...seen.keys()].filter(f => test.test(f)).slice(0, 1).map(f => `${name}: ${way(seen, f)}`));
    expect(bad.join('\n')).toBe('');
  });
  it('every file named here is still there, so the test cannot pass on an old name', () => {
    for (const f of ['src/onboarding/SetupWizard.tsx', 'src/onboarding/Launchpad.tsx', 'src/spaces/CoachInviteScreen.tsx', 'src/staff/AssistantGate.tsx', 'src/v6/invited/AccessEnded.tsx', 'src/creative/index.ts', 'src/sharing/index.ts', 'src/v6/week/service.ts', 'src/curriculum/index.ts', 'src/v6/review/sort.ts', 'src/v6/review/draft.ts', 'src/experience/index.ts', 'src/identity/index.ts', 'supabase/functions/_shared/review/names.ts', 'src/v6/memory/names.ts', 'src/v6/memory/courseWords.ts', 'src/v6/memory/rules.ts']) expect(existsSync(f), f).toBe(true);
  });
  it('the letters: one small file with every weight', () => {
    const files = [...readFileSync('src/start/fonts.web.ts', 'utf8').matchAll(/require\('([^']*PlusJakarta[^']*)'\)/g)].map(m => normalize(join('src/start', m[1])));
    expect(files).toHaveLength(1); expect(files.reduce((n, f) => n + statSync(f).size, 0)).toBeLessThan(50_000);
  });
});
describe('the check of a course is fetched with the first course, and nothing passes without it (danger.ts)', () => {
  const asked = () => vi.fn(async (_id: string, own: unknown, parse: (c: unknown) => unknown) => parse({ code: 'chess', version: 9 }) ?? own);
  it('a check that cannot be fetched: the general course, and the next look tries again', async () => {
    let down = true; const get = () => (down ? Promise.reject(new Error('offline')) : import('../src/curriculum/fit')), chess = vi.fn(PACK_LOADERS.chess!), newest = asked();
    const cache = createPackCache({ ...PACK_LOADERS, chess }, { fit: get, published: { newest } as never }); const first = await cache.loadResult('chess');
    expect(first.pack.code).toBe('general'); expect(first.fellBack).toBe('load-failed'); expect(newest).not.toHaveBeenCalled(); expect(cache.peek('chess')).toBeUndefined();
    down = false; expect((await cache.loadResult('chess')).pack.code).toBe('chess');
  });
  it('an unfit course is refused as before', async () => { const cache = createPackCache({ ...PACK_LOADERS, chess: async () => ({ ...(await PACK_LOADERS.chess!()), activities: [] }) }); expect((await cache.loadResult('chess')).fellBack).toBe('guard-failed'); });
});
