// Decides what GitHub runs for a change (.github/workflows/checks.yml). Founder's efficiency rules, 30 Dec 2026 (E5, E11):
//   a release, that is a pull request into main, gets everything; any other pull request gets the tests its change affects (affected.mjs) and the V6 browser tests of the screens it touches,
//   and everything when affected.mjs cannot tie the change to tests or the change is about privacy, sign-in, database or children's data. After a merge nothing runs again that ran on the same content.
// The answer for a draft is a shortcut and never a verdict: nothing may be merged on it (docs/product/coach-v6/04-BUILD-PLAN.md).
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { affected, readCode, textsAt, unproven } from './affected.mjs';

const SPEC = /^testing\/v6\/.*\.spec\.ts$/, TRACE = 'docs/product/coach-v6/TRACE.csv';
/** Every screen stands on these, so a change here touches all of them. */
const SHARED = /^(package(-lock)?\.json|App\.tsx|index\.ts|app\.(json|config\.[jt]s)|(babel|metro)\.config\.js|tsconfig\.json|playwright\.(v6\.)?config\.ts|assets\/.*|public\/(?!admin\/).*|docs\/product\/coach-v6\/(reference|prototype)\/.*)$/;
const SPECS_PER_PART = 8, MOST_PARTS = 13; // as many as the full run (v6-screens in checks.yml)
const FILES_PER_MACHINE = 300, MOST_MACHINES = 3; // unit and component tests: as many machines as the full run (fast-tests in checks.yml)

const imports = (text) => [...text.matchAll(/(?:from|import|require\()\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((m) => m[1]);
/** file -> the files that import it; a deleted file is still what they ask for. @param {Record<string, string>} files @param {Set<string>} changed @returns {Map<string, string[]>} */
function importers(files, changed) {
  const users = new Map();
  for (const [file, text] of Object.entries(files)) for (const wanted of imports(text)) {
    const base = posix.join(posix.dirname(file), wanted);
    for (const end of ['', '.ts', '.tsx', '.web.ts', '.web.tsx', '.native.ts', '.native.tsx', '/index.ts', '/index.tsx']) if (base + end in files || changed.has(base + end)) users.set(base + end, [...(users.get(base + end) ?? []), file]);
  }
  return users;
}

/** @typedef {{ files: Record<string, string>, trace: { code: string[], tests: string[] }[] }} Repo */
/** The names (testID) by which a browser test finds what a file draws. A name that begins with a value is not found; TRACE.csv and the tests it does not know stand in for it. */
const drawn = (text) => [...text.matchAll(/(?:testID[^'"`\n]{0,40}['"`]|['"`](?=v6-))([\w-]{4,})/g)].map((m) => m[1]);
/** The V6 browser tests a change touches. ready-to-merge rests on it, so a changed file is followed through everything that uses it, up to the app itself, and brings
 *   the tests of every row in TRACE.csv that lists one of these files or a folder they lie in,
 *   every test that, itself or through a helper, names something one of these files draws,
 *   and every test TRACE.csv ties to no code of the app: nobody can say which screens it opens.
 * @param {string[]} changed @param {Repo} [repo] @param {(file: string) => string | undefined} [before] the files as they were: a name the change took away is still asked for */
export function touchedSpecs(changed, repo = readRepo(), before) {
  const { files, trace } = repo, specs = new Set(), every = Object.keys(files).filter((f) => SPEC.test(f)).sort();
  if (changed.some((f) => SHARED.test(f))) return every;
  const users = importers(files, new Set(changed)), testsOf = new Map();
  for (const row of trace) for (const code of row.code) testsOf.set(code, [...(testsOf.get(code) ?? []), ...row.tests]);
  const seen = new Set(changed), queue = [...changed], names = new Set(); let screen = false;
  while (queue.length) {
    const file = queue.shift() ?? '';
    if (SPEC.test(file)) { specs.add(file); continue; }
    for (let path = file; path.includes('/'); path = posix.dirname(path)) if (testsOf.has(path)) { screen = true; testsOf.get(path).forEach((t) => specs.add(t)); }
    if (file === 'App.tsx') { screen = true; continue; } // it holds every screen
    if (file.startsWith('src/')) for (const name of drawn(`${files[file] ?? ''}\n${(changed.includes(file) && before?.(file)) || ''}`)) names.add(name);
    for (const user of users.get(file) ?? []) if (!seen.has(user)) { seen.add(user); queue.push(user); }
  }
  if (names.size) { const named = new RegExp([...names].sort((a, b) => b.length - a.length).join('|')), opens = opened(every, files); for (const f of every) if (opens(f).some((text) => named.test(text))) specs.add(f); }
  if (screen) { const code = Object.keys(files).filter((f) => !f.startsWith('testing/')), known = new Set(trace.filter((row) => row.code.some((c) => code.some((f) => f === c || f.startsWith(`${c}/`)))).flatMap((row) => row.tests)); for (const f of every) if (!known.has(f)) specs.add(f); }
  return [...specs].filter((f) => SPEC.test(f) && f in files).sort();
}
/** What a browser test says itself and through its helpers. A helper under more than half of the tests (the comparison with the prototype) says nothing about one of them. */
function opened(every, files) {
  const uses = new Map(), count = new Map();
  for (const spec of every) {
    const done = new Set([spec]), todo = [spec];
    while (todo.length) { const file = todo.pop() ?? ''; for (const wanted of imports(files[file])) for (const end of ['', '.ts', '.tsx', '/index.ts']) { const f = posix.join(posix.dirname(file), wanted) + end; if (f in files && !f.startsWith('src/') && !done.has(f)) { done.add(f); todo.push(f); } } }
    uses.set(spec, done); for (const f of done) count.set(f, (count.get(f) ?? 0) + 1);
  }
  return (spec) => [...uses.get(spec)].filter((f) => f === spec || count.get(f) <= every.length / 2).map((f) => files[f]);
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
 * @param {Repo} [repo] @param {Record<string, string>} [code] @param {(file: string) => string | undefined} [before] the files as they were before the change */
export function plan({ event, draft, base, changed, done = false }, repo, code, before) {
  const full = (why) => ({ mode: 'full', tests: 'all', browsers: true, specs: [], parts: [], unit: [], component: [], machines: [], why });
  if (event === 'push' && done) return { mode: 'done', tests: 'none', browsers: false, specs: [], parts: [], unit: [], component: [], machines: [], why: 'the same content passed in its pull request' };
  if (event !== 'pull_request' && event !== 'push') return full('a run by hand');
  if (base.startsWith('ai/contract-')) return full("the agents' loop merges by check names"); // drafts too
  const quick = event === 'pull_request' && draft;
  if (base === 'main' && !quick) return full('a release into main');
  const a = affected(changed, code ?? readCode('.'), before), mine = repo ?? readRepo();
  const specs = [...new Set([...touchedSpecs(changed, mine, before), ...a.specs])].sort(), why = a.all || (unproven(changed, [...a.unit, ...a.component, ...specs]) && 'no test reaches a changed file of code')
    || (specs.length > MOST_PARTS * SPECS_PER_PART && !quick ? `it touches ${specs.length} browser tests, more than the parts can hold` : '');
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

function csv(text) {
  const rows = [[]]; let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; if (c === '\n') rows.push([]); }
    else cell += c;
  }
  if (cell || rows.at(-1).length) rows.at(-1).push(cell); else rows.pop();
  const [head, ...body] = rows;
  return body.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i] ?? ''])));
}
/** @returns {Repo} */
function readRepo() {
  /** @type {Record<string, string>} */
  const files = { 'App.tsx': readFileSync('App.tsx', 'utf8') }, list = (cell) => cell.split(';').map((p) => p.trim()).filter(Boolean);
  for (const root of ['src', 'testing/v6', 'e2e/support']) for (const f of readdirSync(root, { recursive: true })) if (/\.tsx?$/.test(f)) { const path = join(root, f).replaceAll('\\', '/'); files[path] = readFileSync(path, 'utf8'); }
  return { files, trace: csv(readFileSync(TRACE, 'utf8')).map((row) => ({ code: list(row.code_paths), tests: list(row.test_paths) })) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { EVENT: event = '', DRAFT, BASE = '', BRANCH = '', BEFORE = '', NUMBER: number = '', GITHUB_REPOSITORY: repository = '', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: summary } = process.env;
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim(), gh = (...args) => execFileSync('gh', ['api', ...args], { encoding: 'utf8', timeout: 30_000, maxBuffer: 64 << 20 });
  const base = event === 'push' ? BRANCH : BASE;
  // On a pull request GitHub checks out the change joined to its parent: the first parent of that commit is the branch it goes into. After a merge it is the branch as it was, if that merge is all that was pushed.
  const merged = event === 'push' && (() => { try { return git('rev-parse', 'HEAD^1') === BEFORE && git('rev-parse', '-q', '--verify', 'HEAD^2') !== ''; } catch { return false; } })();
  const changed = event === 'pull_request' || merged ? git('diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD').split('\0').filter(Boolean) : [];
  const draft = stillDraft(DRAFT === 'true', () => gh(`repos/${repository}/pulls/${number}`, '--jq', '.draft'));
  const p = plan({ event, draft, base, changed, done: merged && alreadyRan(base, git, (path) => JSON.parse(gh(`repos/${repository}/${path}`))) }, undefined, undefined, changed.length ? textsAt(git, 'HEAD^1') : undefined);
  const tests = p.tests === 'some' ? `${p.unit.length} unit and ${p.component.length} component test files` : p.tests === 'all' ? 'every unit, database and component test' : 'none';
  const said = p.mode === 'done' ? `Nothing to run: ${p.why}.` : p.mode === 'full' ? `Everything runs: ${p.why}.`
    : `**${p.mode === 'quick' ? 'Draft: a shortcut, not a verdict for merging.' : 'Only what the change affects.'}** Tests: ${tests}${p.why ? ` (${p.why})` : ''}. Browser tests: ${p.specs.length ? p.specs.map((s) => s.replace('testing/v6/', '')).join(', ') : 'none'}.${p.mode === 'affected' ? ' The older browser tests and the app builds run on the release into main.' : ''}`;
  console.log(`${changed.length} changed files. ${said}`);
  for (const f of [...p.unit, ...p.component]) console.log(`  ${f}`);
  if (summary) appendFileSync(summary, `${said}\n`);
  if (out) appendFileSync(out, Object.entries({ mode: p.mode, tests: p.tests, browsers: p.browsers, specs: p.specs.join(' '), parts: JSON.stringify(p.parts), count: p.parts.length,
    unit: p.unit.join(' '), component: p.component.join(' '), machines: JSON.stringify(p.machines), machine_count: p.machines.length }).map(([k, v]) => `${k}=${v}\n`).join(''));
}
