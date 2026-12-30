// The one chooser of tests (.github/workflows/affected.mjs) for GitHub and for the end check. Founder's efficiency rules E5 and E11, 30 Dec 2026: what changed and what depends on it, and never less than everything where it cannot tell.
import { describe, expect, it } from 'vitest';
import { existsSync, globSync, readFileSync, readdirSync } from 'node:fs';
import unit from '../vitest.config.mts';
import component from '../vitest.component.config.mts';
import { affected, onlyText, readCode, SENSITIVE, unproven } from '../.github/workflows/affected.mjs';

const READS = "import { readFileSync, readdirSync } from 'node:fs';";
const app: Record<string, string> = {
  'src/sum.ts': '', 'src/total.ts': "export * from './sum';", 'src/Screen.tsx': "import { total } from './total';", 'src/alone.ts': '',
  'scripts/count.mjs': `${READS} readdirSync('docs/lists');`, 'testing/v6/open.ts': '', 'testing/v6/tool.ts': `${READS} readdirSync('testing/v6');`,
  'tests/sum.test.ts': "import { sum } from '../src/sum';", 'tests/total.test.ts': "vi.mock('../src/total');", 'tests/later.test.ts': "await import(\n '../src/total')",
  'tests/script.test.ts': `${READS} spawnSync('node', ['scripts/count.mjs']);`, 'tests/remark.test.ts': '// see scripts/count.mjs and a.md', 'tests/text.test.ts': `${READS} readFileSync('docs/a.md');`,
  'tests/joined.test.ts': `${READS} readFileSync(\`docs/lists/\${name}.csv\`);`, 'tests/git.test.ts': `${READS} execFileSync('git', ['ls-files']);`, 'tests/plain.test.ts': '1',
  'tests/component/Screen.test.tsx': "import { Screen } from '../../src/Screen';", 'testing/v4/launch/x.test.ts': "import '../../../src/sum';",
  'testing/v6/a.spec.ts': "import { open } from './open';", 'testing/v6/b.spec.ts': "import './tool';",
};
const of = (...changed: string[]) => affected(changed, app);

describe('the tests a change needs', () => {
  it('AF-01 a file brings every test that imports it, however deep, also by mock and by a later import', () => {
    expect(of('src/sum.ts')).toEqual({ all: '', unit: ['tests/git.test.ts', 'tests/later.test.ts', 'tests/sum.test.ts', 'tests/total.test.ts'], component: ['tests/component/Screen.test.tsx'], specs: [] });
  });
  it('AF-02 a deleted file still brings the tests that ask for it, and a new file those it now answers', () => {
    const { 'src/sum.ts': gone, ...left } = app; expect(gone).toBe('');
    expect(affected(['src/sum.ts'], left).unit).toContain('tests/sum.test.ts');
    expect(affected(['src/sum.web.ts'], { ...app, 'src/sum.web.ts': '' }).unit).toContain('tests/sum.test.ts');
  });
  it('AF-03 a document brings the tests that read it by name, in a listed folder, or by a name put together; a remark in a test that reads nothing does not', () => {
    expect(of('docs/a.md')).toMatchObject({ unit: ['tests/git.test.ts', 'tests/joined.test.ts', 'tests/text.test.ts'], component: [], specs: [] });
    expect(of('docs/lists/b.csv').unit).toEqual(['tests/git.test.ts', 'tests/joined.test.ts', 'tests/script.test.ts']);
  });
  it('AF-04 a script brings the tests that start it', () => { expect(of('scripts/count.mjs').unit).toEqual(['tests/git.test.ts', 'tests/script.test.ts']); });
  it('AF-05 a changed test brings itself; a changed browser test does not bring the others', () => {
    expect(of('tests/plain.test.ts').unit).toEqual(['tests/git.test.ts', 'tests/plain.test.ts']);
    expect(of('testing/v6/a.spec.ts').specs).toEqual(['testing/v6/a.spec.ts']); expect(of('testing/v6/open.ts').specs).toEqual(['testing/v6/a.spec.ts', 'testing/v6/b.spec.ts']);
  });
  it('AF-06 E11: privacy, sign-in, database and children\'s data bring everything', () => {
    for (const f of ['supabase/migrations/1.sql', 'src/auth/session.ts', 'src/privacy/x.ts', 'src/roster/service.ts', 'src/v6/students/index.ts', 'src/v6/parent/Inbox.tsx', 'src/v6/record/capture/files.ts', 'src/v6/extra/YourData.tsx', 'src/classes/attendanceRules.ts',
      'src/v6/shell/coachFrom.ts', 'src/spaces/links.ts', 'src/onboarding/academyNaming.ts', 'src/settings/deliver.ts', 'src/parent/View.tsx', 'public/admin/index.html', 'api/send.ts']) {
      expect(of('docs/a.md', f).all, f).toContain(f); expect(of(f).all, f).toContain('E11');
    }
  });
  it('AF-17 E11: what saves or decides attendance, marks or fees brings everything (review P484, point 2)', () => {
    const code = readCode('.');
    for (const f of ['src/classes/service.ts', 'src/v6/classes/marks.ts', 'src/classes/makeup.ts', 'src/fees/service.ts', 'src/fees/moneyService.ts', 'src/today/spotlightService.ts', 'src/v6/today/load.ts', // the seven of the review
      'src/v6/today/marked.ts', 'src/v6/growth/feesConfirm.ts', 'src/v6/growth/Fees.tsx', 'src/v6/extra/FeeMoney.tsx', 'src/fees/receipt.ts', 'src/v6/today/useDuring.ts']) { expect(code[f], f).toBeDefined(); expect(affected([f], code).all, f).toContain('E11'); }
  });
  it('AF-18 E11: any other file of the app that calls the database or the server, or keeps something on the phone, brings everything, by what it holds and not by its name', () => {
    const holding = (text: string) => affected(['src/plain.ts'], { ...app, 'src/plain.ts': text }).all;
    for (const text of ["db.from('students').select()", "db\n  .from('x')", "client?.rpc('save')", "db.rpc<Row>('save')", "db.functions.invoke('x')", "await fetch(url)", 'localStorage.setItem(a, b)', 'deviceStorage.set(a)', "import { keepAttendance } from '../outbox';", "import { executeFee } from '../../fees/service';"]) expect(holding(text), text).toContain('E11');
    for (const text of ['Array.from(list)', 'Uint8Array.from(list)', "import { a } from './sum';"]) expect(holding(text), text).toBe('');
  });
  it('AF-19 E11: a file that stopped saving, or that is gone, is judged by what it held before', () => {
    const was = (text?: string) => (f: string) => (f === 'src/gone.ts' || f === 'src/sum.ts' ? text : undefined);
    expect(affected(['src/sum.ts'], app, was("db.from('fees').insert(x)")).all).toContain('E11'); expect(affected(['src/sum.ts'], app, was('1')).all).toBe('');
    expect(affected(['src/gone.ts'], app, was("db.rpc('mark')")).all).toContain('E11'); expect(affected(['src/gone.ts'], app, was('1')).all).toBe(''); expect(affected(['src/gone.ts'], app, was()).all).toContain('src/gone.ts');
  });
  it('AF-20 E11: a file of the app that imports a value from a file E11 covers brings everything; types alone do not count (review P497, point 2)', () => {
    const with_ = (text: string, was?: string) => affected(['src/plain.ts'], { ...app, 'src/roster/service.ts': 'export const save = 1;', 'src/spaces/index.ts': '', 'src/calls.ts': "db.rpc('x')", 'src/plain.ts': text }, was === undefined ? undefined : () => was).all;
    for (const text of ["import { save } from './roster/service';", "import {\n  type Row,\n  save,\n} from './roster/service';", "import save, { type Row } from './roster/service';", "import * as all from './roster/service';", "import './roster/service';", "export { save } from './roster/service';", "export * from './roster/service';",
      "const s = await import('./roster/service');", "const s = require('./roster/service');", "import { a } from './spaces';", "import { a } from './calls';", "import key from '../config/key.json';", "// import type {\nimport { save } from './roster/service';", "import type { Row } from './sum';\nimport { save } from './roster/service';"]) expect(with_(text), text).toContain('E11');
    for (const text of ["import type { Row } from './roster/service';", "import type Row from './roster/service';", "import type * as all from './roster/service';", "import { type Row, type Other as Mine } from './roster/service';", "import {\n  type Row,\n} from './roster/service';", "export type { Row } from './roster/service';", "import { a } from './sum';"]) expect(with_(text), text).toBe('');
    expect(with_('1', "import { save } from './roster/service';")).toContain('E11'); // it did so before the change
    expect(affected(['tests/a.test.ts'], { ...app, 'src/roster/service.ts': '', 'tests/a.test.ts': "import '../src/roster/service';" }).all).toBe(''); // a test of such a file is no such file
  });
  it('AF-21 E11: the five files of review P497, and the others that save or guard through what they are handed', () => {
    const code = readCode('.');
    for (const f of ['src/v6/more/SafetyNote.tsx', 'src/v6/extra/Support.tsx', 'src/workshops/WorkshopsCard.tsx', 'src/menu/SpeakLauncher.tsx', 'src/v6/identity/actions.ts',
      'src/quickstart/QuickStart.tsx', 'src/quickstart/plan.ts', 'src/learning/homePractice.ts', 'src/onboarding/homeGate.ts', 'src/onboarding/drafts.ts', 'src/onboarding/handoff.ts', 'src/onboarding/location.ts', 'src/v6/more/can.ts', 'src/v6/identity/useFacts.ts', 'src/v6/identity/give.ts',
      'src/v6/week/ClassSheet.tsx', 'src/v6/week/Camera.tsx', 'src/v6/week/hidden.ts', 'src/creative/reencode.ts', 'src/creative/jpegScan.ts']) { expect(code[f], f).toBeDefined(); expect(affected([f], code).all, f).toContain('E11'); }
  });
  it('AF-22 E11: those five are found by the import rule, not because somebody wrote their names down, so others of their kind are found too', () => {
    for (const f of ['src/v6/extra/Support.tsx', 'src/workshops/WorkshopsCard.tsx', 'src/menu/SpeakLauncher.tsx']) expect(SENSITIVE.test(f), f).toBe(false);
    for (const name of ['more/SafetyNote.tsx', 'identity/actions.ts']) { const f = `src/v6/plain/${name.split('/')[1]}`; expect(SENSITIVE.test(f), f).toBe(false); expect(affected([f], { ...readCode('.'), [f]: readFileSync(`src/v6/${name}`, 'utf8') }).all, f).toContain('E11'); } // the same text in a folder no list knows
  });
  it('AF-07 what every test stands on, a kind of file not known, and no list at all bring everything', () => {
    for (const f of ['package.json', 'package-lock.json', 'App.tsx', 'tsconfig.json', 'vitest.config.mts', 'playwright.v6.config.ts', '.github/workflows/checks.yml', '.github/workflows/affected.mjs', '.claude/hooks/quality-gate.mjs', '.claude/settings.json', 'tests/support/freshProcess.ts',
      'e2e/a.spec.ts', 'testing/v4/e2e/a.spec.ts', 'testing/v6/firstBuild.ts', 'assets/a.png', 'src/a.json', 'something.new', 'scripts/test-report.mjs']) expect(of('docs/a.md', f).all, f).toContain(f);
    expect(of().all).not.toBe('');
  });
  it('AF-16 a test or helper in a folder that is not looked through (the Voice lab, the V4+ browser tests, the QA lab) brings everything; its documents do not', () => {
    for (const f of ['testing/voice-lab/a.spec.ts', 'testing/voice-lab/p1/helper.mjs', 'testing/voice-lab/words.json', 'testing/v4plus/e2e/a.spec.ts', 'qa/lab/a.spec.ts', 'docs/tool.mjs']) expect(of('docs/a.md', f).all, f).toContain(f);
    expect(of('testing/voice-lab/README.md').all).toBe('');
  });
  it('AF-08 code that no test reaches is not proven by running nothing', () => {
    expect(unproven(['docs/a.md', 'src/alone.ts'], [])).toBe('src/alone.ts'); expect(unproven(['src/alone.ts'], ['tests/a.test.ts'])).toBe(''); expect(unproven(['docs/a.md'], [])).toBe('');
    expect(onlyText(['a.md', 'docs/b.md'])).toBe(true); expect(onlyText(['a.md', 'b.ts'])).toBe(false);
  });
});

// Found on 30 Dec 2026 by writing down what each of the 1,277 test files really opened in one full run: 12 read a file that their own text did not show.
describe('files a test opens without showing it', () => {
  it('AF-13 a test may leave the reading to a helper; a remark in the code of the app stays a remark', () => {
    const more = { ...app, 'testing/v4/helpers.ts': READS, 'testing/v4/unit/s.test.ts': "import { readText } from '../helpers'; import '../../../src/talk'; readText('src/Screen.tsx');", 'testing/v4/unit/t.test.ts': "import { readText } from '../helpers'; import '../../../src/talk';", 'src/talk.ts': '// as in Screen.tsx' };
    const { unit } = affected(['src/Screen.tsx'], more); expect(unit).toContain('testing/v4/unit/s.test.ts'); expect(unit).not.toContain('testing/v4/unit/t.test.ts');
  });
  it('AF-14 a test that looks through files with grep, the compiler or a second runner always runs', () => {
    const code = readCode('.'); for (const f of ['src/today/todayHeader.ts', 'docs/README.md', 'testing/v6/welcome.spec.ts']) for (const t of ['tests/stale-codes.test.ts', 'tests/first-load.test.ts', 'tests/v6-shares.test.ts', 'tests/fresh-process.test.ts', 'tests/coach-plus-baseline.test.ts']) expect(affected([f], code).unit, `${f} ${t}`).toContain(t);
  });
});

describe('in this repository', () => {
  const code = readCode('.'), here = (...changed: string[]) => affected(changed, code);
  it('AF-09 a small change brings its own tests and a small part of all; the words of the app reach the tests through tests/support/allWords.ts', () => {
    const every = Object.keys(code).filter(f => /\.test\.tsx?$/.test(f)).length, one = here('src/today/todayHeader.ts');
    expect(one.all).toBe(''); expect(one.unit.length).toBeGreaterThan(3); expect(one.unit.length + one.component.length).toBeLessThan(every / 4);
    expect(code['tests/support/allWords.ts']).toContain('library/late');
    for (const f of [...one.unit, ...one.component]) expect(existsSync(f), f).toBe(true);
  });
  it('AF-15 every test file that Vitest runs can be chosen, in the suite it belongs to, and none that it does not run', () => {
    const [calculating, rest] = (unit as { test: { projects: { test: { include: string[] } }[] } }).test.projects.map(p => p.test.include), screens = (component as { test: { include: string[] } }).test.include;
    const found = (include: string[]) => [...new Set(globSync(include).map(f => f.replaceAll('\\', '/')).filter(f => !f.startsWith('testing/v4/launch/')))].sort(), units = found([...calculating!, ...rest!]), parts = found(screens);
    expect(units.length).toBeGreaterThan(800); expect(parts.length).toBeGreaterThan(300);
    expect(here(...units, ...parts)).toMatchObject({ all: '', unit: units, component: parts });
  });
  it('AF-10 the rules bring the tests that lock them', () => {
    for (const [f, test] of [['AGENTS.md', 'tests/docs-governance.test.ts'], ['AGENTS.md', 'tests/superpowers-setup.test.ts'], ['CLAUDE.md', 'tests/superpowers-setup.test.ts'], ['.claude/skills/using-superpowers/SKILL.md', 'tests/superpowers-setup.test.ts'], ['docs/session-handover/RULES-DETAIL.md', 'tests/docs-governance.test.ts']] as const) expect(here(f).unit, f).toContain(test);
  });
  it('AF-11 a script that runs or builds everything itself is never judged by a few tests', () => {
    const workflow = readFileSync('.github/workflows/checks.yml', 'utf8'), scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts as Record<string, string>;
    const used = [...workflow.matchAll(/npm run ([\w:-]+)/g)].map(m => m[1]!).filter(n => !n.startsWith('check:')).flatMap(n => [...(scripts[n] ?? '').matchAll(/scripts\/[\w-]+\.mjs/g)].map(m => m[0]));
    expect(used.length).toBeGreaterThan(2); for (const f of [...used, 'scripts/lost-errors-reporter.mjs']) expect(here(f).all, f).not.toBe('');
  });
  it('AF-12 every folder of the app that holds children, families, sign-in or privacy is on the list; a new folder has to be judged here', () => {
    const judged = ['classes', 'curriculum', 'earlier', 'experience', 'faq', 'fees', 'followups', 'holidays', 'insights', 'learning', 'library', 'menu', 'onboarding', 'persona', 'possibilities', 'shared', 'space', 'start', 'teaching', 'teachingpath', 'today', 'ui', 'v6', 'workshops'];
    const v6 = ['classes', 'coachType', 'extra', 'growth', 'help', 'look', 'shell', 'today', 'week'];
    const tied = (dir: string) => readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && !here(`${dir}/${d.name}/x.ts`).all).map(d => d.name);
    expect(tied('src').filter(d => !judged.includes(d))).toEqual([]); expect(tied('src/v6').filter(d => !v6.includes(d))).toEqual([]);
  });
});
