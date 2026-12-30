// What GitHub runs for a change: ci-plan.mjs beside it decides, .github/workflows/checks.yml obeys.
import { describe, expect, it } from 'vitest';
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { alreadyRan, plan, stillDraft, touchedSpecs } from '../.github/workflows/ci-plan.mjs';

const files: Record<string, string> = { // a small app: a screen, a part only that screen uses, a colour every screen uses, and a file no unit or component test reaches
  'src/a/Screen.tsx': "import { Part } from './Part'; import { ink } from '../ui/ink';", 'src/a/Part.tsx': '', 'src/ui/ink.ts': '', 'src/b/Screen.tsx': "import { ink } from '../ui/ink';", 'src/lonely.ts': '', 'src/c.ts': '',
  'testing/v6/a.spec.ts': "import { open } from './open';", 'testing/v6/b.spec.ts': "import { open } from './open';", 'testing/v6/c.spec.ts': '', 'testing/v6/open.ts': "import { deep } from './deep';", 'testing/v6/deep.ts': '',
};
const touched = (...changed: string[]) => touchedSpecs(changed, files);
const all = ['testing/v6/a.spec.ts', 'testing/v6/b.spec.ts', 'testing/v6/c.spec.ts'];

describe('the V6 browser tests: a change that reaches a screen brings them all, nobody guesses which test opens which screen (review P497, point 1)', () => {
  it('any file of the app, a deleted one too, brings all of them: a screen, a part, a colour, a file nobody seems to use', () => {
    for (const f of ['src/a/Screen.tsx', 'src/a/Part.tsx', 'src/ui/ink.ts', 'src/lonely.ts', 'src/gone.tsx']) { expect(touched(f), f).toEqual(all); expect(touched('docs/README.md', f), f).toEqual(all); }
  });
  it('a changed test brings itself, and a changed helper brings all of them', () => {
    expect(touched('testing/v6/c.spec.ts')).toEqual(['testing/v6/c.spec.ts']);
    expect(touched('testing/v6/deep.ts')).toEqual(all); expect(touched('testing/v6/README.md', 'testing/v6/gone.spec.ts')).toEqual([]); // a test file that is gone is not asked for
  });
  it('what every screen stands on brings all of them', () => {
    for (const shared of ['package-lock.json', 'App.tsx', 'playwright.v6.config.ts', 'app.json', 'docs/product/coach-v6/reference/prototype.html']) expect(touched(shared), shared).toEqual(all);
  });
  it('a document or a database file brings none', () => { expect(touched('docs/README.md', 'supabase/migrations/1.sql', 'public/admin/copy-seed.json')).toEqual([]); });
  it('however many there are, they get as many parts as the full run and no more, and the app builds stay with the release', () => {
    const many = (n: number) => { const f: Record<string, string> = { 'src/S.tsx': '', 'tests/s.test.ts': "import '../src/S';", ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`testing/v6/s${i}.spec.ts`, ''])) }; return plan({ event: 'pull_request', draft: false, base: 'pilot/development', changed: ['src/S.tsx'] }, f); };
    for (const [n, parts] of [[8, 1], [9, 2], [104, 13], [105, 13], [200, 13]] as const) { expect(many(n)).toMatchObject({ mode: 'affected', tests: 'some', browsers: false }); expect(many(n).specs).toHaveLength(n); expect(many(n).parts).toHaveLength(parts); }
  });
  it('the proofs of the two reviews: HelpWindow.tsx (P484), and the screens of which typed-back.spec.ts and the walks through every screen were left out (P497)', () => {
    const every = globSync('testing/v6/**/*.spec.ts').map(f => f.replaceAll('\\', '/')).sort(); expect(every.length).toBeGreaterThan(100); expect(every).toContain('testing/v6/typed-back.spec.ts'); expect(every).toContain('testing/v6/v64-touch.spec.ts');
    for (const f of ['src/v6/help/HelpWindow.tsx', 'src/v6/extra/Support.tsx', 'src/v6/today/TodayScreen.tsx', 'src/v6/week/ManualForm.tsx']) {
      const p = plan({ event: 'pull_request', draft: false, base: 'pilot/development', changed: [f] }); expect(touchedSpecs([f]), f).toEqual(every); expect(p.mode === 'full' || p.specs.length === every.length, `${f} ${p.mode}`).toBe(true);
    }
    expect(plan({ event: 'pull_request', draft: false, base: 'pilot/development', changed: ['src/v6/help/HelpWindow.tsx'] })).toMatchObject({ mode: 'affected', specs: every, parts: Array.from({ length: 13 }, (_, i) => i + 1) }); // the same parts as the full run
  });
});

// The code affected.mjs looks at: the same small app with two tests, and one that reads a document.
const code: Record<string, string> = { ...files, 'src/ui/ink.ts': '', 'tests/ink.test.ts': "import { ink } from '../src/ui/ink';", 'tests/component/Screen.test.tsx': "import { Screen } from '../../src/a/Screen';", 'tests/doc.test.ts': "import { readFileSync } from 'node:fs'; readFileSync('docs/README.md');", 'tests/plain.test.ts': '' };
const got = (event: string, base: string, changed: string[], more = {}) => plan({ event, draft: false, base, changed, ...more }, code);
const EVERYTHING = { mode: 'full', tests: 'all', browsers: true, specs: [], parts: [], unit: [], component: [] };

describe('which checks a change gets (founder, 30 Dec 2026)', () => {
  it('a release into main gets everything, whatever changed: one part, a document, or a list that could not be read', () => {
    for (const changed of [['src/a/Part.tsx'], ['docs/README.md'], ['tests/plain.test.ts'], []]) expect(got('pull_request', 'main', changed), String(changed)).toMatchObject(EVERYTHING);
  });
  it('a small pull request into another branch gets only its affected tests and, when it reaches the app, all V6 browser tests', () => {
    for (const base of ['pilot/development', 'MM/development', 'feat/some-work']) {
      expect(got('pull_request', base, ['src/a/Part.tsx']), base).toMatchObject({ mode: 'affected', tests: 'some', browsers: false, specs: all, parts: [1], unit: [], component: ['tests/component/Screen.test.tsx'], machines: [1] });
      expect(got('pull_request', base, ['src/ui/ink.ts']), base).toMatchObject({ mode: 'affected', unit: ['tests/ink.test.ts'], component: ['tests/component/Screen.test.tsx'], specs: all });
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
  it('a draft: the affected tests and, when it reaches the app, all V6 browser tests, never called ready; everything of the quick kind when it cannot be tied', () => {
    for (const base of ['pilot/development', 'main']) expect(got('pull_request', base, ['src/a/Part.tsx'], { draft: true })).toMatchObject({ mode: 'quick', tests: 'some', browsers: false, specs: all, component: ['tests/component/Screen.test.tsx'] });
    expect(got('pull_request', 'main', ['package.json'], { draft: true })).toMatchObject({ mode: 'quick', tests: 'all', browsers: false, specs: all, unit: [] });
  });
  it('a draft that touches everything is cut into as many parts as the full run, so that no part reaches its time limit (#969)', () => {
    const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`testing/v6/s${i}.spec.ts`, '']));
    expect(plan({ event: 'pull_request', draft: true, base: 'pilot/development', changed: ['package.json'] }, many).parts).toHaveLength(13);
  });
  it('many affected tests are shared over up to three machines', () => {
    const many = (n: number) => ({ 'src/x.ts': '', ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`tests/t${i}.test.ts`, "import '../src/x';"])) });
    for (const [n, machines] of [[300, [1]], [301, [1, 2]], [2000, [1, 2, 3]]] as const) expect(plan({ event: 'pull_request', draft: false, base: 'pilot/development', changed: ['src/x.ts'] }, many(n)).machines).toEqual(machines);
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
  const ask = (branch: string, { behind = 0 as unknown, trees = ['t', 't'], pulls = [{ head: { sha: head }, base: { ref: branch } }] as object[], ready = [check('success')], builds = [check('success')] } = {}) => alreadyRan(branch,
    (...a: string[]) => (a[1] === 'HEAD^2' ? head : a[1] === 'HEAD^1' ? 'b'.repeat(40) : trees[a[1] === 'HEAD^{tree}' ? 0 : 1]!), (path: string) => (path.startsWith('compare/') ? { behind_by: behind } : path.includes('/pulls') ? pulls : { check_runs: path.includes('ready-to-merge') ? ready : builds }));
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
  it('the parent before the merge is not in the head: the run tested the head joined to another parent, so run (review P484, point 4)', () => { for (const behind of [1, null]) for (const b of ['main', 'pilot/development']) expect(ask(b, { behind })).toBe(false); });
  it('the proof of the review: the parent held X during the run, X was reverted, then the merge; the trees agree, the tested content was another', () => {
    const dir = mkdtempSync(join(tmpdir(), 'already-ran-')), git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const commit = (file: string) => { execFileSync('bash', ['-c', `echo 1 > ${file}`], { cwd: dir }); git('add', '-A'); git('commit', '-qm', file); };
    const answer = () => { const tip = git('rev-parse', 'HEAD^2'); return alreadyRan('pilot', git, (path: string) => { const [from, to] = path.split('/')[1]!.split('...'); return path.startsWith('compare/') ? { behind_by: Number(git('rev-list', '--count', `${to}..${from}`)) } : path.includes('/pulls') ? [{ head: { sha: tip }, base: { ref: 'pilot' } }] : { check_runs: [check('success')] }; }); };
    try {
      git('init', '-qb', 'pilot'); commit('base'); git('checkout', '-qb', 'work'); commit('work'); git('checkout', '-q', 'pilot'); git('merge', '-q', '--no-ff', '--no-edit', 'work'); expect(answer()).toBe(true);
      git('reset', '-q', '--hard', 'HEAD^1'); commit('X'); git('revert', '--no-edit', 'HEAD'); git('merge', '-q', '--no-ff', '--no-edit', 'work');
      expect(git('rev-parse', 'HEAD^{tree}')).toBe(git('rev-parse', 'HEAD^2^{tree}')); expect(answer()).toBe(false);
    } finally { rmSync(dir, { recursive: true, force: true }); }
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

describe('runs that wait for each other (review P484, point 3)', () => {
  const block = readFileSync('.github/workflows/checks.yml', 'utf8').split(/^concurrency:$/m)[1]!.split(/^jobs:$/m)[0]!, inside = (key: string) => block.match(new RegExp(`${key}: [^\\n]*?\\$\\{\\{ (.+) \\}\\}`))![1]!;
  const value = (key: string, github: object) => String(new Function('github', 'format', `return ${inside(key)}`)(github, (t: string, ...v: unknown[]) => t.replace(/\{(\d)\}/g, (_, i) => String(v[Number(i)]))));
  const push = (sha: string, ref = 'refs/heads/pilot/development') => ({ event_name: 'push', sha, ref, event: { pull_request: {} } }), pull = (number: number, sha: string) => ({ event_name: 'pull_request', sha, ref: `refs/pull/${number}/merge`, event: { pull_request: { number } } });
  it('three quick merges are three groups, so GitHub cancels none that waits; the same commit on two branches is two', () => {
    expect(new Set(['1f0d8b5ca', '37690400d', 'c888279fa'].map(s => value('group', push(s)))).size).toBe(3); expect(value('group', push('a'))).not.toBe(value('group', push('a', 'refs/heads/main'))); expect(value('cancel-in-progress', push('a'))).toBe('false');
  });
  it('a newer push to a pull request still ends the older run of that pull request only', () => { expect(value('group', pull(7, 'a'))).toBe(value('group', pull(7, 'b'))); expect(value('group', pull(7, 'a'))).not.toBe(value('group', pull(8, 'a'))); expect(value('cancel-in-progress', pull(7, 'a'))).toBe('true'); });
});
