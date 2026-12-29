// What GitHub runs for a change: ci-plan.mjs beside it decides, .github/workflows/checks.yml obeys.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { plan, stillDraft, touchedSpecs } from '../.github/workflows/ci-plan.mjs';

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

describe('which checks a change gets', () => {
  const pr = (draft: boolean, changed: string[], base = 'v6/integration') => plan({ event: 'pull_request', draft, base, changed }, { files, trace });
  it('a draft: the quick checks and the touched screens, in as many parts as they need', () => {
    expect(pr(true, ['src/a/Part.tsx'])).toMatchObject({ mode: 'quick', browsers: false, specs: ['testing/v6/a.spec.ts'], parts: [1] });
    expect(pr(true, ['docs/README.md'])).toMatchObject({ mode: 'quick', specs: [], parts: [] });
  });
  it('a draft that touches everything is cut into as many parts as the full run, so that no part reaches its time limit (#969)', () => {
    const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`testing/v6/s${i}.spec.ts`, '']));
    expect(plan({ event: 'pull_request', draft: true, base: 'pilot/development', changed: ['package.json'] }, { files: many, trace: [] }).parts).toHaveLength(13);
  });
  it('ready for review: everything, and no hand-picked tests', () => {
    expect(pr(false, ['src/lonely.ts'])).toMatchObject({ mode: 'full', browsers: true, specs: [], parts: [] });
  });
  it('ready, and no file the app or its browser tests read: the browsers stay off', () => {
    expect(pr(false, ['docs/README.md', 'docs/product/coach-v6/TRACE.csv', 'testing/results/2026-12-26/x.csv'])).toMatchObject({ mode: 'full', browsers: false });
    // one other file is enough to bring them back, and so is a list that could not be read
    for (const more of ['src/lonely.ts', 'docs/product/coach-v6/reference/a.webp', 'docs/product/coach-plus/prototype/coach-plus-prototype.html', 'supabase/candidates/1.sql', '.github/workflows/checks.yml', 'something-new.txt']) expect(pr(false, ['docs/README.md', more]).browsers, more).toBe(true);
    expect(pr(false, []).browsers).toBe(true);
    expect(pr(false, ['docs/README.md'], 'pilot/development').browsers).toBe(false); // the integration branch since 29 Dec 2026, itself fully checked at every merge
    expect(pr(false, ['docs/README.md'], 'v6/some-work').browsers).toBe(true); // what lies beneath it there may never have been in a browser
  });
  it('a merge, a run by hand and the agents\' own pull requests always get everything', () => {
    expect(plan({ event: 'push', draft: false, base: '', changed: ['docs/README.md'] }, { files, trace })).toMatchObject({ mode: 'full', browsers: true });
    expect(plan({ event: 'workflow_dispatch', draft: false, base: '', changed: [] }, { files, trace })).toMatchObject({ mode: 'full', browsers: true });
    expect(pr(true, ['docs/README.md'], 'ai/contract-12')).toMatchObject({ mode: 'full' });
  });
});

describe('the draft mark is read when the run starts', () => { // #958: "ready" and a push within seconds left the quick run as the last one, and ready-to-merge only skipped
  it('marked ready since the event: no draft any more, so everything runs', () => { expect(stillDraft(true, () => 'false\n')).toBe(false); });
  it('an event that says ready is never turned back into a draft, and no answer leaves the event as it is', () => {
    expect(stillDraft(false, () => 'true')).toBe(false); expect(stillDraft(true, () => 'true')).toBe(true);
    expect(stillDraft(true, () => { throw new Error('no network'); })).toBe(true); expect(stillDraft(true, () => '')).toBe(true);
  });
  it('the workflow gives the plan what it needs to ask, and may only read', () => {
    const job = readFileSync('.github/workflows/checks.yml', 'utf8').split(/^  plan:$/m)[1]!.split(/^  [a-z][\w-]*:$/m)[0]!;
    for (const t of ['GH_TOKEN: ${{ github.token }}', 'NUMBER: ${{ github.event.pull_request.number }}', 'pull-requests: read', 'contents: read']) expect(job).toContain(t);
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
