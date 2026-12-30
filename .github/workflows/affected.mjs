// Which tests a change needs (founder's efficiency rules E5 and E11, 30 Dec 2026). One answer for GitHub (ci-plan.mjs) and for the end check (.claude/hooks/quality-gate.mjs).
// A test is affected when it, or anything it imports or starts, is a changed file, names one, or names a folder a changed file lies in.
// It never guesses in favour of less: privacy, sign-in, database and children's data, a file every test stands on, a kind of file not known here, and code no test reaches all mean everything.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

/** E11: these always get their full tests. Whole folders first, then names of files anywhere in the app's code; supabase/ is the database. A name too many costs minutes, a name too few costs trust. */
export const SENSITIVE = new RegExp([
  '^(supabase|api|config)/', '^public/admin/.*\\.(html|js)$',
  '^src/(account|analytics|auth|checkins|class-media|classshare|coachpage|contracts|creative|identity|messages|observations|outbound|parent|photos|privacy|provider|quickstart|reports|roster|safety|settings|sharing|spaces|staff|support|trials|visitors|voice)/',
  '^src/v6/(identity|invited|memory|more|names|outbox|parent|picture|record|review|students)/',
  '^src/(learning/homePractice|onboarding/homeGate|v6/week/(ClassSheet|hidden))\\.', // they save or guard only through what they are handed, so nothing in them shows it
  '^src/(classes|fees|v6/classes)/', '^src/(.*/)?[^/]*(mark(s|ed)|make-?up|fees?(?![a-z])|money|spotlight)[^/]*$',
  '^src/(.*/)?[^/]*(sign-?(in|up|out)|log-?in|password|session|guardian|consent|privacy|private|child|student|roster|pupil|famil|parent|names?(?![a-z])|attend|absen|unwell|invite|enrol|academy|photo|picture|record|feedback|erase|delete|remov|withdraw|secret|token|access|storage|store(?![a-z])|supabase|database|persist|yourdata|profile|phone|workspace|linkreq|coachfrom|ownersonly|staff)[^/]*$',
].join('|'), 'i');
/** The same by what a file of the app holds, whatever its name: it calls the database or the server, keeps something on the phone, uses the camera or the place, or saves through the attendance, fees or waiting-list code. */
const KEEPS = /(?<!Array|Buffer)\s*\??\.\s*(from|rpc)\s*(<[^;()]*>)?\s*\(|functions\s*\??\.\s*invoke|\bfetch\s*\(|(local|session)Storage|AsyncStorage|SecureStore|indexedDB|deviceStorage|\b[gs]etItem\b|getUserMedia|geolocation|expo-(file-system|sqlite|secure-store)|['"][^'"\n]*(\/outbox|classes\/(service|marks)|fees\/(service|moneyService))['"]/;
/** An import of types only: it is gone when the app runs. */
const TYPES = /\b(?:import|export)\s+type\s+(?:\{[^{}]*\}|\*(?:\s*as\s+\w+)?|\w+)\s*from\s*['"][^'"\n]+['"]|\b(?:import|export)\s*\{(?:\s*type\s+\w+(?:\s+as\s+\w+)?\s*(?:,|(?=\})))+\s*\}\s*from\s*['"][^'"\n]+['"]/g;
/** What can be tied to its tests. Everything else (packages, settings, workflows, hooks, pictures, the app's shell) stands under every test. */
const TIED = /^(src\/.*\.tsx?|tests\/(?!support\/).*|testing\/(?!v4\/e2e\/|v4\/tools\/|v6\/firstBuild|voice-lab\/.*(?<!\.md)$).*|scripts\/.*|public\/admin\/.*|\.(claude|agents)\/skills\/.*|(docs|qa|founders|governance|ai-workspace)\/.*|\.github\/[^/]+\.md|[^/]+\.md)$/;
/** Scripts that run or build everything themselves: no test can stand in for them (tests/affected-tests.test.ts compares this with the workflow and package.json). */
const RUNNER = /^scripts\/(test-[^/]*|lost-errors-reporter|local-supabase|check-first-load)\.mjs$/;
const CODE = /^(src\/|scripts\/|public\/admin\/).*\.(tsx?|m?js|html)$/, TEXT = /\.md$/;
const UNIT = /^(tests|testing\/v4)\/.*\.test\.ts$/, COMPONENT = /^(tests\/component|testing\/v4)\/.*\.test\.tsx$/, NOT_RUN = /^testing\/v4\/launch\//, SPEC = /^testing\/v6\/.*\.spec\.ts$/;
const ROOTS = ['src', 'tests', 'testing/v4', 'testing/v6', 'e2e/support', 'scripts', 'supabase/functions', 'public/admin', 'qa/ai-qa', '.github/workflows', '.claude/hooks'];
/** Code in a folder that is not looked through: nobody knows which tests it is or brings. */
const unseen = (f) => /\.(tsx?|m[tj]s|c?js|sh)$/.test(f) && f.includes('/') && !/^\.(claude|agents)\/skills\//.test(f) && !ROOTS.some((dir) => f.startsWith(`${dir}/`));
const IMPORT = /(?:from|import|require|mock|importActual|URL)\s*(?:<[^>]*>)?\s*\(?\s*['"`](\.[^'"`]+)['"`]/gi;
const ENDS = ['', '.ts', '.tsx', '.web.ts', '.web.tsx', '.native.ts', '.native.tsx', '.mjs', '.js', '.mts', '/index.ts', '/index.tsx'];
/** In every test the words come from here (ALL_WORDS in vitest.config.mts). */
const WORDS = 'tests/support/allWords.ts';
/** Code that looks through files nobody can read off its text: git or grep over folders, the TypeScript compiler walking the imports, a second Vitest or Playwright, and the list in the Coach Plus baseline. Its tests always run; they are few. */
const ANY = /ls-files|git (diff|log|grep)|grep -r|['"]typescript['"]|playwright\/test\/cli|['"]vitest['"], ['"]run['"]|BASELINE\.json/;

/** @param {string} root @returns {Record<string, string>} the code of the repository, by path */
export function readCode(root) {
  /** @type {Record<string, string>} */
  const files = {};
  const take = (f) => { if (/\.(tsx?|m[tj]s|js|sh)$/.test(f) && statSync(join(root, f)).isFile()) files[f] = readFileSync(join(root, f), 'utf8'); };
  for (const dir of ROOTS) if (existsSync(join(root, dir))) for (const f of readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })) if (!f.includes('node_modules')) take(`${dir}/${f.replaceAll('\\', '/')}`);
  for (const f of readdirSync(root)) take(f);
  return files;
}

/** The files as they were in a commit or tree: the text, or undefined when it was not there. No answer from git is an error, never "not there".
 * @param {(...args: string[]) => string} git @param {string} tree @returns {(file: string) => string | undefined} */
export function textsAt(git, tree) {
  /** @type {Set<string> | undefined} */
  let known;
  return (f) => { known ??= new Set(git('ls-tree', '-r', '--name-only', '--full-tree', '-z', tree).split('\0')); return known.has(f) ? git('show', `${tree}:${f}`) : undefined; };
}

/** @param {string[]} changed also the deleted ones @param {Record<string, string>} files the code of the repository, by path @param {(file: string) => string | undefined} [before] textsAt() of the content it is compared with: a file that stopped saving, or is gone, is judged by what it held
 * @returns {{ all: string, unit: string[], component: string[], specs: string[] }} `all`: why everything has to run, or ''. `specs`: V6 browser tests that import or read a changed file; touchedSpecs() in ci-plan.mjs adds all of them when the change reaches the app */
export function affected(changed, files, before) {
  const everything = (why) => ({ all: why, unit: [], component: [], specs: [] });
  if (!changed.length) return everything('the list of changed files is empty');
  for (const f of changed) if (SENSITIVE.test(f)) return everything(`${f} belongs to privacy, sign-in, database or children's data (E11)`);
  for (const f of changed) if (!TIED.test(f) || RUNNER.test(f) || unseen(f)) return everything(`${f} stands under every test, or is of a kind not known here`);

  // The file of E11 from which a text takes a value, one step far. One further step would be nearly the whole app.
  const from = (f, text) => { for (const m of text.replace(TYPES, '').matchAll(IMPORT)) { const path = posix.join(posix.dirname(f), m[1]), at = [path, ...ENDS.map((e) => path + e).filter((p) => p in files)].find((p) => SENSITIVE.test(p) || KEEPS.test(files[p] ?? '')); if (at) return at; } return ''; };
  for (const f of changed) if (/^src\/.*\.tsx?$/.test(f)) {
    const held = [files[f], before?.(f)].filter((t) => t !== undefined);
    if (before && !held.length) return everything(`${f} cannot be read, now or before`);
    if (held.some((t) => KEEPS.test(t))) return everything(`${f} calls the database or the server, or keeps something on the phone: it may save children's data (E11)`);
    const source = held.map((t) => from(f, t)).find(Boolean);
    if (source) return everything(`${f} uses ${source}, which belongs to privacy, sign-in, database or children's data (E11)`);
  }

  const facts = new Map(), touched = new Set(changed);
  const look = (file) => {
    if (facts.has(file)) return facts.get(file);
    const text = files[file] ?? '', next = new Set();
    for (const m of text.matchAll(IMPORT)) {
      const path = posix.join(posix.dirname(file), m[1]);
      for (const e of ENDS) if (path + e in files || touched.has(path + e)) next.add(path + e); // a deleted file is still what the test asked for
      if (/\/arrived$/.test(m[1])) next.add(WORDS);
    }
    const reads = /node:fs|['"]fs['"]|child_process|import\.meta\.glob/.test(text);
    // A script, hook or workflow helper named in code that can start or read files is started by it; in any other code the name is only a remark.
    if (reads) for (const m of text.matchAll(/(?:scripts|qa\/ai-qa|\.github\/workflows|\.claude\/hooks)\/[\w./-]+\.(?:mjs|js|ts|sh)/g)) if (m[0] in files) next.add(m[0]);
    const fact = { next: [...next], reads, text, lists: reads && ANY.test(text) };
    facts.set(file, fact); return fact;
  };
  /** The file and everything it imports or starts, however deep. */
  const reach = (file) => { const done = new Set([file]), todo = [file]; while (todo.length) for (const n of look(todo.pop()).next) if (!done.has(n)) { done.add(n); todo.push(n); } return [...done]; };
  // A changed file as a text may name it: its own name, or a folder it lies in (a folder that is listed, or put together with a name).
  const seer = (some) => {
    const names = [...new Set(some.map((f) => posix.basename(f)))];
    const folders = [...new Set(some.flatMap((f) => { const p = f.split('/').slice(0, -1); return p.map((_, i) => p.slice(0, i + 1).join('/')); }))];
    const quoted = new RegExp(`['"\`/](?:${folders.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:/?['"\`]|/[^'"\`\\s]*(?:\\$\\{|\\*))`);
    const known = new Map(), named = (f) => { if (!known.has(f)) { const { text } = look(f); known.set(f, names.some((n) => text.includes(n)) || (folders.length > 0 && quoted.test(text))); } return known.get(f); };
    // The app's own code names a file only when it reads files itself. A test may leave the reading to a helper ("readText('src/fees/FeesScreen.tsx')").
    return (test) => { const all = reach(test), helped = all.some((f) => !f.startsWith('src/') && look(f).reads); return all.some((f) => some.includes(f) || look(f).lists || ((look(f).reads || (helped && !f.startsWith('src/'))) && named(f))); };
  };
  const all = Object.keys(files).filter((f) => !NOT_RUN.test(f)).sort(), sees = seer(changed);
  // Another browser test is read by none of them, only listed by the tools that count them; so a changed one brings itself.
  const screens = seer(changed.filter((f) => !SPEC.test(f)));
  return { all: '', unit: all.filter((f) => UNIT.test(f) && sees(f)), component: all.filter((f) => COMPONENT.test(f) && sees(f)), specs: all.filter((f) => SPEC.test(f) && (touched.has(f) || (changed.some((c) => !SPEC.test(c)) && screens(f)))) };
}

/** Code that no chosen test reaches is not proven by running nothing: the first such change, or ''. @param {string[]} changed @param {string[]} tests */
export const unproven = (changed, tests) => (tests.length ? '' : changed.find((f) => CODE.test(f)) ?? '');
export const onlyText = (changed) => changed.every((f) => TEXT.test(f));
