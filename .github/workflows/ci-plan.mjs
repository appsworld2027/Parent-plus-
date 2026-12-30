// Decides what GitHub runs for a change (.github/workflows/checks.yml). Founder's efficiency rules, 30 Dec 2026 (E5, E11):
//   a release, that is a pull request into main, gets everything; any other pull request gets the tests its change affects (affected.mjs) and, when it reaches the app, all V6 browser tests,
//   and everything when affected.mjs cannot tie the change to tests or the change is about privacy, sign-in, database or children's data. After a merge nothing runs again that ran on the same content.
// The answer for a draft is a shortcut and never a verdict: nothing may be merged on it (docs/product/coach-v6/04-BUILD-PLAN.md).
import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { affected, readCode, textsAt, unproven } from './affected.mjs';

const SPEC = /^testing\/v6\/.*\.spec\.ts$/;
/** What a V6 screen is made of or measured by: the code of the app, what the app stands on, the prototype, and the helpers of the browser tests. */
const SCREENS = /^(src\/.*|package(-lock)?\.json|App\.tsx|index\.ts|app\.(json|config\.[jt]s)|(babel|metro)\.config\.js|tsconfig\.json|playwright\.(v6\.)?config\.ts|assets\/.*|public\/(?!admin\/).*|docs\/product\/coach-v6\/(reference|prototype)\/.*|testing\/v6\/.*(?<!\.spec)\.tsx?)$/;
const SPECS_PER_PART = 8, MOST_PARTS = 13; // as many as the full run (v6-screens in checks.yml)
const FILES_PER_MACHINE = 300, MOST_MACHINES = 3; // unit and component tests: as many machines as the full run (fast-tests in checks.yml)

/** The V6 browser tests a change needs. A change that reaches a screen brings all of them: which test opens which screen cannot be read off the code (reviews P484 and P497, 30 Dec 2026). Else the changed ones;
 *   those that read a changed document or script come from affected.mjs. @param {string[]} changed @param {Record<string, string>} [files] readCode() */
export function touchedSpecs(changed, files = readCode('.')) {
  const every = Object.keys(files).filter((f) => SPEC.test(f)).sort();
  return changed.some((f) => SCREENS.test(f)) ? every : every.filter((f) => changed.includes(f));
}

/** The draft mark as it is now. The event may be older: "ready" and a push within seconds left the quick run as the last one (#958). It only ever turns a quick run into a full one.
 * @param {boolean} said @param {() => string} ask */
export function stillDraft(said, ask) {
  if (!said) return false;
  try { return ask().trim() !== 'false'; } catch { return true; } // no answer: quick, on which ready-to-merge is skipped and nothing is merged
}

const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);
/** `mode`: quick (a draft), affected, full, or done (nothing left to run). `tests`: which unit and component tests: all, some (`unit`, `component`) or none. `browsers`: every browser test and both app builds.
 * @param {{ event: string, draft: boolean, base: string, changed: string[], done?: boolean }} change `base`: the branch it goes into; after a merge the branch itself. `done`: alreadyRan()
 * @param {Record<string, string>} [code] readCode() @param {(file: string) => string | undefined} [before] the files as they were before the change */
export function plan({ event, draft, base, changed, done = false }, code, before) {
  const full = (why) => ({ mode: 'full', tests: 'all', browsers: true, specs: [], parts: [], unit: [], component: [], machines: [], why });
  if (event === 'push' && done) return { mode: 'done', tests: 'none', browsers: false, specs: [], parts: [], unit: [], component: [], machines: [], why: 'the same content passed in its pull request' };
  if (event !== 'pull_request' && event !== 'push') return full('a run by hand');
  if (base.startsWith('ai/contract-')) return full("the agents' loop merges by check names"); // drafts too
  const quick = event === 'pull_request' && draft;
  if (base === 'main' && !quick) return full('a release into main');
  const files = code ?? readCode('.'), a = affected(changed, files, before);
  const specs = [...new Set([...touchedSpecs(changed, files), ...a.specs])].sort(), why = a.all || (unproven(changed, [...a.unit, ...a.component, ...a.specs]) && 'no test reaches a changed file of code');
  if (why && !quick) return full(why);
  const parts = upTo(Math.min(MOST_PARTS, Math.ceil(specs.length / SPECS_PER_PART))), machines = upTo(Math.min(MOST_MACHINES, Math.max(1, Math.ceil((a.unit.length + a.component.length) / FILES_PER_MACHINE))));
  return { mode: quick ? 'quick' : 'affected', tests: why ? 'all' : 'some', browsers: false, specs, parts, unit: why ? [] : a.unit, component: why ? [] : a.component, machines: why ? [] : machines, why };
}

/** After a merge: the branch now holds exactly what the merged branch held, and there everything asked of it passed. Then it is not run again. Every doubt, and no answer, means: run it.
 * @param {string} branch @param {(...args: string[]) => string} git @param {(path: string) => any} api */
export function alreadyRan(branch, git, api) {
  try {
    const head = git('rev-parse', 'HEAD^2');
    const parent = git('rev-parse', 'HEAD^1');
    if (![head, parent].every((c) => /^[0-9a-f]{40}$/.test(c)) || git('rev-parse', 'HEAD^{tree}') !== git('rev-parse', 'HEAD^2^{tree}')) return false;
    // The run tested the head joined to its parent as that was then. Only when the head already held all of the parent is that the content of the head itself. (Asked of GitHub: the checkout is two commits deep.)
    if (api(`compare/${parent}...${head}`).behind_by !== 0) return false;
    // The same commit in a pull request into another branch was compared with that other branch.
    const into = api(`commits/${head}/pulls?per_page=100`).filter((p) => p.head.sha === head).map((p) => p.base.ref);
    if (!into.length || into.some((b) => b !== branch)) return false;
    const runs = (name) => api(`commits/${head}/check-runs?check_name=${name}&filter=all&per_page=100`).check_runs.filter((r) => r.app.slug === 'github-actions').sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at));
    const [last] = runs('ready-to-merge');
    if (last?.status !== 'completed' || last.conclusion !== 'success') return false;
    // For main it has to be the run of everything: the app is built in no other.
    return branch !== 'main' || runs('app-builds').some((r) => r.check_suite.id === last.check_suite.id && r.conclusion === 'success');
  } catch { return false; }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { EVENT: event = '', DRAFT, BASE = '', BRANCH = '', BEFORE = '', NUMBER: number = '', GITHUB_REPOSITORY: repository = '', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: summary } = process.env;
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim(), gh = (...args) => execFileSync('gh', ['api', ...args], { encoding: 'utf8', timeout: 30_000, maxBuffer: 64 << 20 });
  const base = event === 'push' ? BRANCH : BASE;
  // On a pull request GitHub checks out the change joined to its parent: the first parent of that commit is the branch it goes into. After a merge it is the branch as it was, if that merge is all that was pushed.
  const merged = event === 'push' && (() => { try { return git('rev-parse', 'HEAD^1') === BEFORE && git('rev-parse', '-q', '--verify', 'HEAD^2') !== ''; } catch { return false; } })();
  const changed = event === 'pull_request' || merged ? git('diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD').split('\0').filter(Boolean) : [];
  const draft = stillDraft(DRAFT === 'true', () => gh(`repos/${repository}/pulls/${number}`, '--jq', '.draft'));
  const p = plan({ event, draft, base, changed, done: merged && alreadyRan(base, git, (path) => JSON.parse(gh(`repos/${repository}/${path}`))) }, undefined, changed.length ? textsAt(git, 'HEAD^1') : undefined);
  const tests = p.tests === 'some' ? `${p.unit.length} unit and ${p.component.length} component test files` : p.tests === 'all' ? 'every unit, database and component test' : 'none';
  const said = p.mode === 'done' ? `Nothing to run: ${p.why}.` : p.mode === 'full' ? `Everything runs: ${p.why}.`
    : `**${p.mode === 'quick' ? 'Draft: a shortcut, not a verdict for merging.' : 'Only what the change affects.'}** Tests: ${tests}${p.why ? ` (${p.why})` : ''}. Browser tests: ${p.specs.length ? `${p.specs.length} files on ${p.parts.length} machines` : 'none'}.${p.mode === 'affected' ? ' The older browser tests and the app builds run on the release into main.' : ''}`;
  console.log(`${changed.length} changed files. ${said}`);
  for (const f of [...p.unit, ...p.component, ...p.specs]) console.log(`  ${f}`);
  if (summary) appendFileSync(summary, `${said}\n`);
  if (out) appendFileSync(out, Object.entries({ mode: p.mode, tests: p.tests, browsers: p.browsers, specs: p.specs.join(' '), parts: JSON.stringify(p.parts), count: p.parts.length,
    unit: p.unit.join(' '), component: p.component.join(' '), machines: JSON.stringify(p.machines), machine_count: p.machines.length }).map(([k, v]) => `${k}=${v}\n`).join(''));
}
