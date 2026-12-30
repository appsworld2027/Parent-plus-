// Founder, 23 Dec 2026: V6 is the design, never the app's intelligence (05-DECISIONS section 1, 06-CONTENT-LIBRARY section 9 "Done when").
// The prototype's coaches, children, places, lessons, ideas and sample numbers must not stand in a screen, nor as a line of app wording. They come from the coach's rows and the course library.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const V6 = 'docs/product/coach-v6/', html = readFileSync(`${V6}prototype/coach-plus-v6.html`, 'utf8');
type Sample = Record<string, unknown>;
const content = JSON.parse(readFileSync(`${V6}reference/content.json`, 'utf8')) as { EXP: Record<string, Sample>; ACAD: { n: string; a: string }[] };
const words = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(words) : []);
const subjects = Object.values(content.EXP);
const from = (...keys: string[]) => subjects.flatMap(e => keys.flatMap(k => words(e[k])));

/** People and places: never anywhere. */
const PEOPLE = [...from('coach', 'kids', 'venue', 'sample'), ...content.ACAD.flatMap(a => [a.n, a.a])];
/** What is taught or promised. Class names, chips and materials are everyday words, so they count only as a whole line. */
const LESSONS = from('theme', 'tryT', 'tryD', 'trySteps', 'tryWhy', 'weeks', 'plan', 'topic', 'mile', 'home', 'safety').filter(s => /\s/.test(s) && !/^Week \d$/.test(s));
const LISTS = subjects.flatMap(e => ['chips', 'gain', 'mat'].map(k => words(e[k]).join('|').toLowerCase()));
const ROADS = subjects.map(e => words(e.road)).flatMap(([a, b, line]) => [`${a} ${b}`, line]);
/** The three ideas and the three steps to grow, read from the prototype's own two screens. */
const screen = (name: string) => html.split('\n').find(l => l.startsWith(`SC.${name}=`)) ?? '';
const IDEAS = [...screen('ideas').matchAll(/\['([A-Z][^']+)',(?:'([^']+)'|e\.)/g), ...screen('opps').matchAll(/\['[^\w']+','([^']+)','([^']+)'\]/g)].flatMap(m => [m[1], m[2]]).filter(Boolean);
/** A number the prototype made up: weeks in a row, sessions, days a week, children. "1 …" is the singular of a counted line, "up to 50 batches" a limit. */
const MADE_UP = /(?<![{\d:–-])\b(?<!to )(?!1 )\d+ (?:weekly sessions|weeks in a row|days a week|min sessions|batches|classes|students|children|parents)\b/i;

const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[\s.!]+$/gu, '');
const has = (text: string, name: string) => new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(text);
const asList = (text: string) => text.split(/\s*[·,]\s*/).map(plain).join('|');
const whole = new Set([...LESSONS, ...ROADS, ...IDEAS].map(plain));
/** Why a line is the prototype's sample, or null. */
export function sampleIn(text: string): string | null {
  const name = PEOPLE.find(p => has(text, p)); if (name) return `names "${name}"`;
  if (whole.has(plain(text))) return "is V6's sample lesson, idea or promise";
  if (LISTS.includes(asList(text))) return "is V6's sample list";
  return MADE_UP.test(text) ? 'holds a made-up number' : null;
}

const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
// Sample.tsx is the page of examples (?v6parts), never in production.
const OWN = [...files('src/v6'), ...files('src/ui/v6').filter(f => !f.endsWith('Sample.tsx')), ...['SetupV6.tsx', 'Welcome.tsx', 'welcomeSlides.ts', 'v6Subjects.ts'].map(f => `src/onboarding/${f}`), 'src/auth/AccountForm.tsx'];
/** The files a source names: imports, re-exports and lazy imports, not types. */
export function namedIn(source: string): string[] {
  const out: string[] = [], text = (n?: ts.Node) => { if (n && ts.isStringLiteralLike(n) && n.text.startsWith('.')) out.push(n.text); };
  const visit = (n: ts.Node) => { if (ts.isImportDeclaration(n) && !(n.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword)) text(n.moduleSpecifier); if (ts.isExportDeclaration(n) && !n.isTypeOnly) text(n.moduleSpecifier); if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) text(n.arguments[0]); ts.forEachChild(n, visit); };
  visit(ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)); return out;
}
/** Every file a V6 screen can reach: V6 opens earlier screens in place, and a name in one of those is read just the same (QA-DEF-14609). */
function reached(start: string[]): string[] {
  const seen = new Set(start);
  for (const file of seen) for (const name of namedIn(readFileSync(file, 'utf8'))) { const at = join(dirname(file), name), found = [at, ...['.tsx', '.ts', '.web.tsx', '.web.ts', '.native.tsx', '.native.ts', '/index.ts', '/index.tsx'].map(e => at + e)].filter(f => /\.tsx?$/.test(f) && existsSync(f)); found.forEach(f => seen.add(f)); }
  return [...seen];
}
// App.tsx: the parent app and the earlier screens stand beside V6 in the same app. The courses are where lessons belong, V6's own four among them: there only a person or a place is a fault.
const SCREENS = reached([...OWN, 'App.tsx']).filter(f => f !== 'src/ui/v6/Sample.tsx'), COURSE = /^src\/curriculum\/packs\//;
const FOUR = ['drawing', 'phonetics', 'gymnastics', 'football'];
/** Samples in code, and lines or lists written once per subject: a screen that knows the four subjects holds what a course should say. */
export function samplesInCode(source: string): string[] {
  const out: string[] = [], tree = ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (n: ts.Node) => {
    if (ts.isImportDeclaration(n) || ts.isTypeNode(n)) return;
    if (ts.isStringLiteralLike(n) || ts.isJsxText(n)) { const why = sampleIn(n.text) ?? (/\b\d{1,2}(:\d\d)? ?[AP]M\b/i.test(n.text) ? 'is a time nobody chose' : null); if (why) out.push(`"${n.text.trim().slice(0, 60)}" ${why}`); }
    if (ts.isTemplateExpression(n)) { const key = n.head.text; if (/^[a-z_]+\.[a-z-]+-$/.test(key) && FOUR.every(s => `${key}${s}` in wording)) out.push(`${key}* is written per subject`); }
    ts.forEachChild(n, visit);
  };
  visit(tree); return [...new Set(out)];
}
const COPY = 'src/library/data/copy/';
const wording: Record<string, string> = Object.assign({}, ...['app.en.json', ...readdirSync(`${COPY}lanes`).map(f => `lanes/${f}`)].map(f => JSON.parse(readFileSync(COPY + f, 'utf8'))));

/** Lines written per subject that are a name of the subject, or the look the coach chose: wording, not a lesson. */
const NAMES = ['shell.subject-', 'card.tag-', 'library.tagline-', 'roadmap.title-', 'today.road-line-', 'today.road-card-', 'profprev.gains-' /* the roadmap's name and line, and what children gain: one of its own for every course, tests/v6-ideas.test.ts and v6-gains.test.ts */];
/** Known on 24 Dec 2026, each with its owner. Nothing may be added; a line leaves with the change that takes it out. */
const KNOWN_CODE: string[] = [];
/** Earlier screens V6 took over from: each line with its file. An example in an empty box, a limit or an explanation, never shown as the coach's own fact. Nothing may be added. */
const KNOWN_EARLIER: Record<string, string[]> = {
  'src/onboarding/Launchpad.tsx': ['Aarav\nBela'], 'src/quickstart/QuickStart.tsx': ['Aarav\nBela'], // how to write one name per line
  'src/classes/MakeupCard.tsx': ['Make-up day and time, e.g. Saturday 4 pm'], 'src/trials/TrialRequestsCard.tsx': ['Proposed day and time, e.g. Saturday 4 pm'],
  'src/classes/ClassesScreen.tsx': ["Based on each child's last 5 classes."], 'src/space/mount/RemindersMount.tsx': ['After 6 pm: classes still to mark'], 'src/roster/model.ts': ['Choose no more than 50 batches.'], // the app's own rules
  'src/curriculum/packs/painting.ts': ['Choose one symbol: a diya, a kite'], // the lamp, not the child
  // V6.6 sorts the coach's words on the phone with the server's own lists of words: "diya" is Hindi for "gave" there, no child.
  // Word lists of the rule that keeps another child's name out of a parent's message (P445, #971): never shown on a screen.
  'src/v6/names/accounted.ts': ['kiya liya diya raha mila', 'harsh zara kamal kamaal khushi', 'diya diye liya liye kiya gaya'], 'src/v6/names/more.ts': ['aadar aadi aalap aamir'],
  'supabase/functions/_shared/review/names.ts': ['diya kiya liya jaya', 'diya kiya liya gaya'], 'supabase/functions/_shared/review/safe.ts': ['rad(?:la|li|le'], 'supabase/functions/voice-draft/splitByChild.ts': ['(?:was |got |been |gets? |being )hit'],
};
const KNOWN_WORDING = [
  /^profprev\.gains-/, /^opps\.(add-a-weekend-batch|early-slots-fill-first|run-a-short-skills-workshop|2-to-4-weeks|start-a-trial-session|let-new-families-try-you)$/, // P294
  /^ideas\.(warm-up-in-3-minutes|a-calm-closing-ritual|share-one-thing-you-tried-today|rainy-day-backup|a-quiet-version-of-today-s-activity)$/, // the names of three ideas saved before 24 Dec; offered to nobody
  /^roadmap\.title-/, /^today\.road-(line|card)-/, // V6's own words for its four subjects, beside those of the other courses
];
/** What is wrong in one file: neither a name of the subject nor a known line. */
const faultsOf = (file: string, source: string) => samplesInCode(source).filter(x => !COURSE.test(file) || / names "/.test(x)).filter(x => !KNOWN_EARLIER[file]?.some(k => x.startsWith(`"${k}`)) && ![...NAMES, ...KNOWN_CODE].some(k => x.startsWith(`${k}*`)));

describe('the prototype’s sample content', () => {
  it('is read from the prototype, so the guard is not empty', () => {
    expect(PEOPLE).toContain('Ananya'); expect(PEOPLE).toContain('Sunrise Arts Academy'); expect(LESSONS).toContain('One circle, five creations');
    expect(IDEAS).toEqual(expect.arrayContaining(['Warm-up in 3 minutes', 'Rainy-day backup', 'Add a weekend batch', '2 to 4 weeks'])); expect(ROADS).toContain('A month of creativity awaits');
    expect(SCREENS.filter(f => !existsSync(f))).toEqual([]); expect(OWN.length).toBeGreaterThan(120);
    for (const old of ['src/parent/ParentReceipts.tsx', 'src/fees/FeesScreen.tsx', 'src/roster/familiesService.ts']) expect(SCREENS, 'earlier screens that V6 opens').toContain(old);
  });
  it('stands in no screen', () => {
    const found = SCREENS.map(f => [f, faultsOf(f, readFileSync(f, 'utf8'))] as const).filter(([, bad]) => bad.length);
    expect(Object.fromEntries(found)).toEqual({});
  });
  it('QA-DEF-14609: a name planted in an earlier screen that the app opens is found, and a known line hides nothing beside it', () => {
    const file = 'src/parent/ParentReceipts.tsx'; expect(SCREENS).toContain(file); expect(faultsOf(file, `${readFileSync(file, 'utf8')}\nconst planted = 'Coach Ananya';`)).toEqual(['"Coach Ananya" names "Ananya"']);
    for (const f of Object.keys(KNOWN_EARLIER)) { const now = readFileSync(f, 'utf8'); expect(SCREENS, f).toContain(f); for (const k of KNOWN_EARLIER[f]) expect(samplesInCode(now).some(x => x.startsWith(`"${k}`)), `${f}: ${k} is gone, take it off the list`).toBe(true); expect(faultsOf(f, `${now}\nconst planted = 'Coach Ananya';`), f).toHaveLength(1); }
  });
  it('follows re-exports and lazy imports, not types', () => { expect(namedIn("import a from './a'; import type { B } from './b'; export * from './c'; export type { D } from './d'; const e = () => import('./e'); import 'react';")).toEqual(['./a', './c', './e']); });
  it('is no line of the app’s wording', () => {
    const found = Object.entries(wording).filter(([key]) => !KNOWN_WORDING.some(k => k.test(key))).map(([key, line]) => [key, sampleIn(line)] as const).filter(([, why]) => why);
    expect(Object.fromEntries(found)).toEqual({});
  });
  it('the guard catches each kind, and lets app wording and code through', () => {
    for (const bad of [`const a = 'One circle, five creations'`, `<T>Coach Ananya</T>`, `const x = ok ? 'Cones · Balls · Bibs' : ''`, `<T>🔥 4 weeks in a row</T>`, `const s = ['Rainy-day backup']`, `const p = 'Indiranagar'`, `const [time] = useState('4:00 PM')`, 'const l = t(`roadmap.title-${subject}`)', `<T>✓ Colour sense</T>`.replace('✓ Colour sense', 'Fine motor skills · Colour sense · Creative thinking · Confidence')]) expect(samplesInCode(bad), bad).not.toEqual([]);
    for (const fine of [`go('classes', { id })`, `<T>{t('common.confidence')}</T>`, `// Neha's home`, `const min = 4`, 'const k = t(`classes.${day}`)', `<Share />`, `const n = '1 day a week'`]) expect(samplesInCode(fine), fine).toEqual([]);
  });
});
