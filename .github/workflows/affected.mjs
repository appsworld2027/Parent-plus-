// Which tests a change needs (founder's efficiency rules E5 and E11, 30 Dec 2026). One answer for GitHub (ci-plan.mjs) and for the end check (.claude/hooks/quality-gate.mjs).
// A test is affected when it, or anything it imports or starts, is a changed file, names one, or names a folder a changed file lies in.
// It never guesses in favour of less: privacy, sign-in, database and children's data, a file every test stands on, a kind of file not known here, and code no test reaches all mean everything.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

/** E11: these always get their full tests. Folders and names of code; supabase/ is the database. */
export const SENSITIVE = new RegExp([
  '^(supabase|api|config)/',
  '^src/(auth|account|identity|privacy|safety|sharing|classshare|coachpage|roster|staff|parent|visitors|observations|reports|photos|class-media|voice|messages|outbound|provider)/',
  '^src/(.*/)?[^/]*(sign-?(in|up|out)|log-?in|password|session|guardian|consent|privacy|private|child|famil|parent|names?(?![a-z])|erase|delete|secret|token|access|storage|supabase|database|persist)[^/]*$',
].join('|'), 'i');
/** What can be tied to its tests. Everything else (packages, settings, workflows, hooks, pictures, the app's shell) stands under every test. */
const TIED = /^(src\/.*\.tsx?|tests\/(?!support\/).*|testing\/(?!v4\/e2e\/|v4\/tools\/|v6\/firstBuild).*|scripts\/.*|public\/admin\/.*|\.(claude|agents)\/skills\/.*|(docs|qa|founders|governance|ai-workspace)\/.*|\.github\/[^/]+\.md|[^/]+\.md)$/;
const CODE = /^(src\/|scripts\/|public\/admin\/).*\.(tsx?|m?js|html)$/, TEXT = /\.md$/;
const UNIT = /^(tests|testing\/v4)\/.*\.test\.ts$/, COMPONENT = /^(tests\/component|testing\/v4)\/.*\.test\.tsx$/, NOT_RUN = /^testing\/v4\/launch\//;
const ROOTS = ['src', 'tests', 'testing/v4', 'testing/v6', 'e2e/support', 'scripts', 'supabase/functions', 'public/admin', 'qa/ai-qa', '.github/workflows', '.claude/hooks'];
const ENDS = ['', '.ts', '.tsx', '.web.ts', '.web.tsx', '.native.ts', '.native.tsx', '.mjs', '.js', '.mts', '/index.ts', '/index.tsx'];

/** @param {string} root */
export function readCode(root) {
  /** @type {Record<string, string>} */
  const files = {};
  const take = (f) => { if (/\.(tsx?|m[tj]s|js|sh)$/.test(f) && statSync(join(root, f)).isFile()) files[f] = readFileSync(join(root, f), 'utf8'); };
  for (const dir of ROOTS) if (existsSync(join(root, dir))) for (const f of readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })) if (!f.includes('node_modules')) take(`${dir}/${f.replaceAll('\\', '/')}`);
  for (const f of readdirSync(root)) take(f);
  return files;
}

/** @param {string[]} changed @param {Record<string, string>} files the code of the repository, by path
 * @returns {{ all: string, unit: string[], component: string[] }} `all`: why everything has to run, or '' */
export function affected(changed, files, why = null) {
  const everything = (why) => ({ all: why, unit: [], component: [] });
  if (!changed.length) return everything('the list of changed files is empty');
  for (const f of changed) if (SENSITIVE.test(f)) return everything(`${f} belongs to privacy, sign-in, database or children's data (E11)`);
  for (const f of changed) if (!TIED.test(f)) return everything(`${f} stands under every test, or is of a kind not known here`);

  const facts = new Map();
  const look = (file) => {
    if (facts.has(file)) return facts.get(file);
    const text = files[file] ?? '', next = new Set(), at = (p) => ENDS.map((e) => p + e).find((p2) => p2 in files);
    for (const m of text.matchAll(/(?:from|import|require|mock|importActual|URL)\s*(?:<[^>]*>)?\s*\(?\s*['"`](\.[^'"`]+)['"`]/g)) { const f = at(posix.join(posix.dirname(file), m[1])); if (f) next.add(f); }
    const reads = /node:fs|['"]fs['"]|child_process|import\.meta\.glob/.test(text);
    // A script, hook or workflow helper named in code that can start or read files is started by it; in any other code the name is only a remark.
    if (reads) for (const m of text.matchAll(/(?:scripts|qa\/ai-qa|\.github\/workflows|\.claude\/hooks)\/[\w./-]+\.(?:mjs|js|ts|sh)/g)) if (m[0] in files) next.add(m[0]);
    const fact = { next: [...next], reads, text, lists: /ls-files|git (diff|log|grep)/.test(text) };
    facts.set(file, fact); return fact;
  };
  // A changed file as a text may name it: its own name, or a folder it lies in (a folder that is listed, or put together with a name).
  const names = [...new Set(changed.map((f) => posix.basename(f)))];
  const folders = [...new Set(changed.flatMap((f) => { const p = f.split('/').slice(0, -1); return p.map((_, i) => p.slice(0, i + 1).join('/')); }))];
  const quoted = new RegExp(`['"\`/](?:${folders.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:/?['"\`]|/[^'"\`]*(?:\\$\\{|\\*))`);
  const hit = (file) => { const f = look(file); return changed.includes(file) || (f.reads && (names.some((n) => f.text.includes(n)) || f.lists || (folders.length > 0 && quoted.test(f.text)))); };
  const sees = (test) => { const done = new Set([test]), todo = [test]; while (todo.length) { const f = todo.pop(); if (hit(f)) { why?.set(f, (why.get(f) ?? 0) + 1); return true; } for (const n of look(f).next) if (!done.has(n)) { done.add(n); todo.push(n); } } return false; };
  const all = Object.keys(files).filter((f) => !NOT_RUN.test(f)).sort();
  return { all: '', unit: all.filter((f) => UNIT.test(f) && sees(f)), component: all.filter((f) => COMPONENT.test(f) && sees(f)) };
}

/** Code that neither a test nor a browser test reaches is not proven by running nothing. */
export const unproven = (changed, tests) => (tests.length ? '' : changed.find((f) => CODE.test(f)) ?? '');
export const onlyText = (changed) => changed.every((f) => TEXT.test(f));
