// Decides what GitHub runs for a change (.github/workflows/checks.yml). A draft pull request gets the quick checks and the browser tests its change touches; once it is ready it gets everything.
// The choice for a draft is a shortcut and never a verdict: nothing may be merged on it (docs/product/coach-v6/04-BUILD-PLAN.md).
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';

const SPEC = /^testing\/v6\/.*\.spec\.ts$/, TRACE = 'docs/product/coach-v6/TRACE.csv';
/** Every screen stands on these, so a change here touches all of them. */
const SHARED = /^(package(-lock)?\.json|App\.tsx|index\.ts|app\.(json|config\.[jt]s)|(babel|metro)\.config\.js|tsconfig\.json|playwright\.(v6\.)?config\.ts|assets\/.*|public\/(?!admin\/).*|docs\/product\/coach-v6\/(reference|prototype)\/.*)$/;
/** Files that neither the app nor a browser test reads: documents and test results. Prototypes, pictures and SQL are read by browser tests. Anything not named here brings the browsers: a new kind of file is never skipped by accident. */
const NO_BROWSER = /^(docs\/.*\.(md|csv)|testing\/results\/.*|testing\/([^/]+|v6\/p\d+\/.*)\.(md|csv|txt)|[A-Z_]+\.md)$/;
/** Only for a change into one of these: each was itself fully checked. Into a working branch, code that no browser has seen may lie beneath the document. */
const CHECKED = ['main', 'MM/development', 'v6/integration', 'pilot/development'];
const SPECS_PER_PART = 8, MOST_PARTS = 13; // as many as the full run (v6-screens in checks.yml)

const imports = (text) => [...text.matchAll(/(?:from|import|require\()\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((m) => m[1]);
/** file -> the files that import it */
function importers(files) {
  const users = new Map();
  for (const [file, text] of Object.entries(files)) for (const wanted of imports(text)) {
    const base = posix.join(posix.dirname(file), wanted);
    for (const end of ['', '.ts', '.tsx', '.web.ts', '.web.tsx', '.native.ts', '.native.tsx', '/index.ts', '/index.tsx']) if (base + end in files) users.set(base + end, [...(users.get(base + end) ?? []), file]);
  }
  return users;
}

/** @typedef {{ files: Record<string, string>, trace: { code: string[], tests: string[] }[] }} Repo */
/** The V6 browser tests a change touches. A code file listed in TRACE.csv brings the tests of its rows; any other brings those of the nearest listed files that use it.
 * @param {string[]} changed @param {Repo} [repo] */
export function touchedSpecs(changed, repo = readRepo()) {
  const { files, trace } = repo, specs = new Set(), every = Object.keys(files).filter((f) => SPEC.test(f)).sort();
  if (changed.some((f) => SHARED.test(f))) return every;
  const users = importers(files), testsOf = new Map();
  for (const row of trace) for (const code of row.code) testsOf.set(code, [...(testsOf.get(code) ?? []), ...row.tests]);
  const seen = new Set(changed), queue = [...changed];
  while (queue.length) {
    const file = queue.shift();
    if (SPEC.test(file)) { specs.add(file); continue; }
    if (testsOf.has(file)) { testsOf.get(file).forEach((t) => specs.add(t)); continue; }
    if (file === 'App.tsx') continue; // it holds every screen; a file only the app itself uses is for the full run
    for (const user of users.get(file) ?? []) if (!seen.has(user)) { seen.add(user); queue.push(user); }
  }
  return [...specs].filter((f) => SPEC.test(f) && f in files).sort();
}

/** The draft mark as it is now. The event may be older: "ready" and a push within seconds left the quick run as the last one (#958). It only ever turns a quick run into a full one.
 * @param {boolean} said @param {() => string} ask */
export function stillDraft(said, ask) {
  if (!said) return false;
  try { return ask().trim() !== 'false'; } catch { return true; } // no answer: quick, on which ready-to-merge is skipped and nothing is merged
}

/** @param {{ event: string, draft: boolean, base: string, changed: string[] }} change @param {Repo} [repo] */
export function plan({ event, draft, base, changed }, repo) {
  const quick = event === 'pull_request' && draft && !base.startsWith('ai/contract-'); // the agents' loop merges by check names, so its pull requests always get everything
  if (!quick) return { mode: 'full', browsers: event !== 'pull_request' || !CHECKED.includes(base) || !changed.length || changed.some((f) => !NO_BROWSER.test(f)), specs: [], parts: [] };
  const specs = touchedSpecs(changed, repo), count = Math.min(MOST_PARTS, Math.ceil(specs.length / SPECS_PER_PART));
  return { mode: 'quick', browsers: false, specs, parts: Array.from({ length: count }, (_, i) => i + 1) };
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
  const { EVENT: event = '', DRAFT, BASE: base = '', NUMBER: number = '', GITHUB_REPOSITORY: repository = '', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: summary } = process.env;
  // On a pull request GitHub checks out the change joined to its parent: the first parent of that commit is the branch it goes into.
  const changed = event === 'pull_request' ? execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean) : [];
  const draft = stillDraft(DRAFT === 'true', () => execFileSync('gh', ['api', `repos/${repository}/pulls/${number}`, '--jq', '.draft'], { encoding: 'utf8', timeout: 30_000 }));
  const p = plan({ event, draft, base, changed });
  const said = p.mode === 'quick' ? `**Draft: quick checks only, not a verdict for merging.** Browser tests for this change: ${p.specs.length ? p.specs.map((s) => s.replace('testing/v6/', '')).join(', ') : 'none'}. Mark the pull request ready to run everything.`
    : p.browsers ? 'Everything runs.' : 'No file of this change is read by the app or its browser tests, so the browser tests and app builds do not run.';
  console.log(`${changed.length} changed files. ${said}`);
  if (summary) appendFileSync(summary, `${said}\n`);
  if (out) appendFileSync(out, `mode=${p.mode}\nbrowsers=${p.browsers}\nspecs=${p.specs.join(' ')}\nparts=${JSON.stringify(p.parts)}\ncount=${p.parts.length}\n`);
}
