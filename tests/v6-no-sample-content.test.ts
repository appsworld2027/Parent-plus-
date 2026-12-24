// Founder, 23 Dec 2026: V6 is the design, never the app's intelligence (05-DECISIONS section 1, 06-CONTENT-LIBRARY section 9 "Done when").
// The prototype's coaches, children, places, lessons, ideas and sample numbers must not stand in a screen, nor as a line of app wording. They come from the coach's rows and the course library.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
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
const SCREENS = [...files('src/v6'), ...files('src/ui/v6').filter(f => !f.endsWith('Sample.tsx')), ...['SetupV6.tsx', 'Welcome.tsx', 'welcomeSlides.ts', 'v6Subjects.ts'].map(f => `src/onboarding/${f}`), 'src/auth/AccountForm.tsx'];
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
const KNOWN_WORDING = [
  /^profprev\.gains-/, /^opps\.(add-a-weekend-batch|early-slots-fill-first|run-a-short-skills-workshop|2-to-4-weeks|start-a-trial-session|let-new-families-try-you)$/, // P294
  /^ideas\.(warm-up-in-3-minutes|a-calm-closing-ritual|share-one-thing-you-tried-today|rainy-day-backup|a-quiet-version-of-today-s-activity)$/, // the names of three ideas saved before 24 Dec; offered to nobody
  /^roadmap\.title-/, /^today\.road-(line|card)-/, // V6's own words for its four subjects, beside those of the other courses
];

describe('the prototype’s sample content', () => {
  it('is read from the prototype, so the guard is not empty', () => {
    expect(PEOPLE).toContain('Ananya'); expect(PEOPLE).toContain('Sunrise Arts Academy'); expect(LESSONS).toContain('One circle, five creations');
    expect(IDEAS).toEqual(expect.arrayContaining(['Warm-up in 3 minutes', 'Rainy-day backup', 'Add a weekend batch', '2 to 4 weeks'])); expect(ROADS).toContain('A month of creativity awaits');
    expect(SCREENS.filter(f => !existsSync(f))).toEqual([]); expect(SCREENS.length).toBeGreaterThan(120);
  });
  it('stands in no screen', () => {
    const found = SCREENS.map(f => [f, samplesInCode(readFileSync(f, 'utf8')).filter(x => ![...NAMES, ...KNOWN_CODE].some(k => x.startsWith(`${k}*`)))] as const).filter(([, bad]) => bad.length);
    expect(Object.fromEntries(found)).toEqual({});
  });
  it('is no line of the app’s wording', () => {
    const found = Object.entries(wording).filter(([key]) => !KNOWN_WORDING.some(k => k.test(key))).map(([key, line]) => [key, sampleIn(line)] as const).filter(([, why]) => why);
    expect(Object.fromEntries(found)).toEqual({});
  });
  it('the guard catches each kind, and lets app wording and code through', () => {
    for (const bad of [`const a = 'One circle, five creations'`, `<T>Coach Ananya</T>`, `const x = ok ? 'Cones · Balls · Bibs' : ''`, `<T>🔥 4 weeks in a row</T>`, `const s = ['Rainy-day backup']`, `const p = 'Indiranagar'`, `const [time] = useState('4:00 PM')`, 'const l = t(`roadmap.title-${subject}`)', `<T>✓ Colour sense</T>`.replace('✓ Colour sense', 'Fine motor skills · Colour sense · Creative thinking · Confidence')]) expect(samplesInCode(bad), bad).not.toEqual([]);
    for (const fine of [`go('classes', { id })`, `<T>{t('common.confidence')}</T>`, `// Neha's home`, `const min = 4`, 'const k = t(`classes.${day}`)', `<Share />`, `const n = '1 day a week'`]) expect(samplesInCode(fine), fine).toEqual([]);
  });
});
