// What GitHub runs for a change: ci-plan.mjs beside it decides, .github/workflows/checks.yml obeys.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { alreadyRan, plan, stillDraft, touchedSpecs } from '../.github/workflows/ci-plan.mjs';

const files = { // a small app: a screen, a part only that screen uses, a colour every screen uses, and a file no traced screen reaches
  'src/a/Screen.tsx': "import { Part } from './Part'; import { ink } from '../ui/ink';", 'src/a/Part.tsx': '', 'src/ui/ink.ts': '', 'src/b/Screen.tsx': "import { ink } from '../ui/ink';", 'src/lonely.ts': '',
  'testing/v6/a.spec.ts': "import { open } from './open';", 'testing/v6/b.spec.ts': "import { open } from './open';", 'testing/v6/c.spec.ts': '', 'testing/v6/open.ts': "import { deep } from './deep';", 'testing/v6/deep.ts': '',
};
const trace = [{ code: ['src/a/Screen.tsx'], tests: ['testing/v6/a.spec.ts'] }, { code: ['src/b/Screen.tsx'], tests: ['testing/v6/b.spec.ts', 'testing/v6/gone.spec.ts'] }];
const touched = (...changed: string[]) => touchedSpecs(changed, { files, trace });
const all = ['testing/v6/a.spec.ts', 'testing/v6/b.spec.ts', 'testing/v6/c.spec.ts'];

describe('a draft runs the browser tests its change touches', () => {
  it('a screen brings its own tests, and a part brings those of the screens that use it', () => {
    expect(touched('src/a/Screen.tsx')).toEqual(['testing/v6/a.spec.ts']);
    expect(touched('src/a/Part.tsx')).toEqual(['testing/v6/a.spec.ts']);
    expect(touched('src/ui/ink.ts')).toEqual(['testing/v6/a.spec.ts', 'testing/v6/b.spec.ts']); // a test file that is gone is not asked for
  });
  it('a changed test runs, and a changed helper brings every test that uses it, however deep', () => {
    expect(touched('testing/v6/c.spec.ts')).toEqual(['testing/v6/c.spec.ts']);
    expect(touched('testing/v6/deep.ts')).toEqual(['testing/v6/a.spec.ts', 'testing/v6/b.spec.ts']);
  });
  it('what every screen stands on brings all of them', () => {
    for (const shared of ['package-lock.json', 'App.tsx', 'playwright.v6.config.ts', 'app.json', 'docs/product/coach-v6/reference/prototype.html']) expect(touched(shared), shared).toEqual(all);
  });
  it('a document, a database file or a file no screen reaches brings none', () => {
    expect(touched('docs/README.md', 'supabase/migrations/1.sql', 'src/lonely.ts', 'public/admin/copy-seed.json')).toEqual([]);
  });
});

// The code affected.mjs looks at: the same small app with two tests, and one that reads a document.
const code: Record<string, string> = { ...files, 'src/ui/ink.ts': '', 'tests/ink.test.ts': "import { ink } from '../src/ui/ink';", 'tests/component/Screen.test.tsx': "import { Screen } from '../../src/a/Screen';", 'tests/doc.test.ts': "import { readFileSync } from 'node:fs'; readFileSync('docs/README.md');", 'tests/plain.test.ts': '' };
const got = (event: string, base: string, changed: string[], more = {}) => plan({ event, draft: false, base, changed, ...more }, { files, trace }, code);
const EVERYTHING = { mode: 'full', tests: 'all', browsers: true, specs: [], parts: [], unit: [], component: [] };

describe('which checks a change gets (founder, 30 Dec 2026)', () => {
  it('a release into main gets everything, whatever changed: one part, a document, or a list that could not be read', () => {
    for (const changed of [['src/a/Part.tsx'], ['docs/README.md'], ['tests/plain.test.ts'], []]) expect(got('pull_request', 'main', changed), String(changed)).toMatchObject(EVERYTHING);
  });
  it('a small pull request into another branch gets only its affected tests and the browser tests of the screens it touches', () => {
    for (const base of ['pilot/development', 'MM/development', 'feat/some-work']) {
      expect(got('pull_request', base, ['src/a/Part.tsx']), base).toMatchObject({ mode: 'affected', tests: 'some', browsers: false, specs: ['testing/v6/a.spec.ts'], parts: [1], unit: [], component: ['tests/component/Screen.test.tsx'], machines: [1] });
      expect(got('pull_request', base, ['src/ui/ink.ts']), base).toMatchObject({ mode: 'affected', unit: ['tests/ink.test.ts'], component: ['tests/component/Screen.test.tsx'], specs: ['testing/v6/a.spec.ts', 'testing/v6/b.spec.ts'] });
      expect(got('pull_request', base, ['docs/README.md']), base).toMatchObject({ mode: 'affected', tests: 'some', unit: ['tests/doc.test.ts'], component: [], specs: [], parts: [] });
      expect(got('pull_request', base, ['tests/plain.test.ts']), base).toMatchObject({ mode: 'affected', unit: ['tests/plain.test.ts'], component: [], specs: [] });
    }
  });
  it('E11: privacy, sign-in, database and children\'s data get everything in any pull request, and so does what cannot be tied to its tests', () => {
    for (const f of ['supabase/migrations/1.sql', 'src/auth/session.ts', 'src/privacy/a.ts', 'src/v6/students/index.ts', 'package-lock.json', 'App.tsx', '.github/workflows/checks.yml', 'e2e/x.spec.ts', 'something-new.txt', 'src/lonely.ts'])
      expect(got('pull_request', 'pilot/development', [f]), f).toMatchObject(EVERYTHING);
    expect(got('pull_request', 'pilot/development', ['docs/README.md', 'supabase/migrations/1.sql'])).toMatchObject(EVERYTHING);
    expect(got('pull_request', 'pilot/development', [])).toMatchObject(EVERYTHING);
  });
  it('a draft: the affected tests and the touched screens, never called ready; everything of the quick kind when it cannot be tied', () => {
    for (const base of ['pilot/development', 'main']) expect(got('pull_request', base, ['src/a/Part.tsx'], { draft: true })).toMatchObject({ mode: 'quick', tests: 'some', browsers: false, specs: ['testing/v6/a.spec.ts'], component: ['tests/component/Screen.test.tsx'] });
    expect(got('pull_request', 'main', ['package.json'], { draft: true })).toMatchObject({ mode: 'quick', tests: 'all', browsers: false, specs: all, unit: [] });
  });
  it('a draft that touches everything is cut into as many parts as the full run, so that no part reaches its time limit (#969)', () => {
    const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`testing/v6/s${i}.spec.ts`, '']));
    expect(plan({ event: 'pull_request', draft: true, base: 'pilot/development', changed: ['package.json'] }, { files: many, trace: [] }, many).parts).toHaveLength(13);
  });
  it('many affected tests are shared over up to three machines', () => {
    const many = (n: number) => ({ 'src/x.ts': '', ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`tests/t${i}.test.ts`, "import '../src/x';"])) });
    for (const [n, machines] of [[300, [1]], [301, [1, 2]], [2000, [1, 2, 3]]] as const) expect(plan({ event: 'pull_request', draft: false, base: 'pilot/development', changed: ['src/x.ts'] }, { files, trace }, many(n)).machines).toEqual(machines);
  });
  it('a run by hand and the agents\' own pull requests always get everything, drafts too', () => {
    expect(got('workflow_dispatch', '', [])).toMatchObject(EVERYTHING);
    for (const draft of [true, false]) expect(got('pull_request', 'ai/contract-12', ['docs/README.md'], { draft })).toMatchObject(EVERYTHING);
  });
  it('after a merge: nothing when the same content passed; otherwise main gets everything and another branch what the merge brought', () => {
    for (const base of ['main', 'pilot/development']) expect(got('push', base, ['src/a/Part.tsx'], { done: true })).toMatchObject({ mode: 'done', tests: 'none', browsers: false, specs: [], parts: [] });
    expect(got('push', 'main', ['docs/README.md'])).toMatchObject(EVERYTHING);
    expect(got('push', 'pilot/development', ['src/a/Part.tsx'])).toMatchObject({ mode: 'affected', component: ['tests/component/Screen.test.tsx'] });
    expect(got('push', 'pilot/development', [])).toMatchObject(EVERYTHING); // not one merge, or no list
    expect(got('pull_request', 'main', ['src/a/Part.tsx'], { done: true })).toMatchObject(EVERYTHING);
  });
});

describe('after a merge, what passed on the same content is not run again (E5)', () => {
  const head = 'a'.repeat(40), check = (conclusion: string | null, more = {}) => ({ app: { slug: 'github-actions' }, status: conclusion ? 'completed' : 'in_progress', conclusion, started_at: '2026-12-30T10:00:00Z', check_suite: { id: 7 }, ...more });
  const ask = (branch: string, { trees = ['t', 't'], pulls = [{ head: { sha: head }, base: { ref: branch } }] as object[], ready = [check('success')], builds = [check('success')] } = {}) => alreadyRan(branch,
    (...a: string[]) => (a[1] === 'HEAD^2' ? head : trees[a[1] === 'HEAD^{tree}' ? 0 : 1]!), (path: string) => (path.includes('/pulls') ? pulls : { check_runs: path.includes('ready-to-merge') ? ready : builds }));
  it('the same tree, a pull request into this branch, and the newest ready-to-merge a success: done', () => { expect(ask('pilot/development')).toBe(true); expect(ask('main')).toBe(true); });
  it('another tree, another or no pull request: run', () => {
    expect(ask('main', { trees: ['t', 'u'] })).toBe(false); expect(ask('main', { pulls: [] })).toBe(false);
    expect(ask('pilot/development', { pulls: [{ head: { sha: head }, base: { ref: 'feat/x' } }] })).toBe(false);
    expect(ask('pilot/development', { pulls: [{ head: { sha: head }, base: { ref: 'feat/x' } }, { head: { sha: head }, base: { ref: 'pilot/development' } }] })).toBe(false);
    expect(ask('pilot/development', { pulls: [{ head: { sha: 'b' }, base: { ref: 'pilot/development' } }] })).toBe(false);
  });
  it('a newest answer that is no success, still open, or not from GitHub Actions: run', () => {
    for (const c of ['failure', 'skipped', 'cancelled', null]) expect(ask('main', { ready: [check('success'), check(c, { started_at: '2026-12-30T11:00:00Z' })] }), String(c)).toBe(false);
    expect(ask('main', { ready: [] })).toBe(false); expect(ask('main', { ready: [check('success', { app: { slug: 'other' } })] })).toBe(false);
  });
  it('main: only when that run was the one of everything, so the app builds passed in it', () => {
    for (const builds of [[], [check('skipped')], [check('success', { check_suite: { id: 6 } })]]) { expect(ask('main', { builds })).toBe(false); expect(ask('pilot/development', { builds })).toBe(true); }
  });
  it('no answer at all: run', () => { expect(alreadyRan('main', () => { throw new Error('no HEAD^2'); }, () => ({}))).toBe(false); });
});

describe('the draft mark is read when the run starts', () => { // #958: "ready" and a push within seconds left the quick run as the last one, and ready-to-merge only skipped
  it('marked ready since the event: no draft any more, so everything runs', () => { expect(stillDraft(true, () => 'false\n')).toBe(false); });
  it('an event that says ready is never turned back into a draft, and no answer leaves the event as it is', () => {
    expect(stillDraft(false, () => 'true')).toBe(false); expect(stillDraft(true, () => 'true')).toBe(true);
    expect(stillDraft(true, () => { throw new Error('no network'); })).toBe(true); expect(stillDraft(true, () => '')).toBe(true);
  });
  it('the workflow gives the plan what it needs to ask, and may only read', () => {
    const job = readFileSync('.github/workflows/checks.yml', 'utf8').split(/^  plan:$/m)[1]!.split(/^  [a-z][\w-]*:$/m)[0]!;
    for (const t of ['GH_TOKEN: ${{ github.token }}', 'NUMBER: ${{ github.event.pull_request.number }}', 'pull-requests: read', 'contents: read', 'checks: read', 'BRANCH: ${{ github.ref_name }}', 'BEFORE: ${{ github.event.before }}', 'fetch-depth: 2']) expect(job).toContain(t);
    expect(job).not.toContain('write');
  });
});

describe('in this repository', () => {
  it('a real screen finds its real tests, and every test it names exists', () => {
    const specs = touchedSpecs(['src/onboarding/Welcome.tsx']);
    expect(specs).toContain('testing/v6/welcome.spec.ts');
    expect(specs.every((s: string) => existsSync(s))).toBe(true);
  });
});
