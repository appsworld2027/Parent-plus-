// 05-DECISIONS section 1, ruling 4, and section 3; V6-R-47: a feature V6 has no place for keeps its code and loses its way in. While V6 is on, no earlier screen can be opened.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: null, academy: null }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
import { MORE } from '../../src/v6/more';
import { screenFor } from '../../src/v6/shell/registry';
import { ROUTES, ROUTE_NAMES } from '../../src/v6/shell/routes';

/** The parked screens, by the row of TRACE.csv that parks them, and the component each one is. */
const PARKED: Record<string, readonly string[]> = {
  'V6-XSC-08': ['Launchpad'], 'V6-XSC-12': ['NeedsYou'], 'V6-XSC-13': ['TodayTiles'], 'V6-XSC-14': ['InsightsScreen'], 'V6-XSC-16': ['SpeakScreen', 'ReviewDraft', 'SpeakLauncher'],
  'V6-XSC-17': ['ClassesScreen'], 'V6-XSC-18': ['RepeatClassesCard'], 'V6-XSC-20': ['MakeupCard', 'MakeupProposeCard'], 'V6-XSC-21': ['BatchDetail', 'RosterScreen'], 'V6-XSC-22': ['BatchTemplateTools', 'BatchTemplatePicker'],
  'V6-XSC-23': ['ScanRosterScreen'], 'V6-XSC-27': ['ChildExtras', 'ClassMediaPanel'], 'V6-XSC-29': ['PviewScreen'], 'V6-XSC-30': ['ReportPreviewStudio'], 'V6-XSC-31': ['MenuViews'], 'V6-XSC-44': ['PersonaSettings', 'PersonaSettingsMount'],
  'V6-XSC-45': ['AssetStudio', 'AssetMount'], 'V6-XSC-46': ['FaqEditor'], 'V6-XSC-47': ['PageStatsMount'], 'V6-XSC-48': ['HolidaysCard'], 'V6-XSC-53': ['ReportsCard', 'AcademyReportCard'], 'V6-XSC-54': ['ChildCardPanel', 'ChildCardsList'],
  'V6-XSC-55': ['TrialRequestsCard', 'TrialRequestsPanel'], 'V6-XSC-56': ['MyWeekCard', 'MyWeekMore', 'UnwellCard'], 'V6-XSC-57': ['TeachingPathCard'], 'V6-XSC-58': ['QuickStart'], 'V6-XSC-59': ['WorkshopsSection'], 'V6-XSC-60': ['PacksTermsCamps'],
  'V6-XSC-61': ['ProviderProfileScreen'], 'V6-XSC-62': ['ListingScreen', 'PageEditorHost'], 'V6-XSC-67': ['MonthlyReportCard'], 'V6-XSC-68': ['HomePracticeCard', 'WeeklyPlanCard'], 'V6-XSC-69': ['CheckinsCard', 'Spotlight', 'CoachAttendanceAlerts', 'FollowupsCard'],
};
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
const v6 = [...files('src/v6'), ...files('src/ui/v6')].map(f => ({ f, code: readFileSync(f, 'utf8') }));
const source = files('src').map(f => f.split('/').pop()!.replace(/\.tsx?$/, ''));
/** Every name a V6 file takes from outside V6, values only. */
const taken = ({ f, code }: { f: string; code: string }) => { const out: string[] = []; ts.createSourceFile('x.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX).forEachChild(n => {
  if (!ts.isImportDeclaration(n) || n.importClause?.isTypeOnly || /^src\/(v6|ui\/v6)\//.test(normalize(join(dirname(f), (n.moduleSpecifier as ts.StringLiteral).text)))) return; const names = n.importClause?.namedBindings;
  if (names && ts.isNamedImports(names)) names.elements.filter(e => !e.isTypeOnly).forEach(e => out.push((e.propertyName ?? e.name).text)); }); return out; };
const drawn = v6.map(x => ({ f: x.f, names: taken(x) })); // read once: every parked screen asks the same files

describe('while V6 is on', () => {
  it('every screen the shell can open is a V6 screen, so the earlier app is never drawn', () => {
    expect(ROUTE_NAMES.filter(r => ROUTES[r].lane !== 'setup' && !screenFor(r))).toEqual([]);
  });
  it('a V6 screen asks for an earlier one only where that is redrawn in V6’s look', () => {
    const asked = new Set(v6.filter(x => !x.f.endsWith('V6Shell.tsx')).flatMap(x => [...x.code.matchAll(/\.earlier\('(\w+)'/g)].map(m => m[1])));
    expect([...asked].filter(a => !(a in MORE))).toEqual([]); expect(asked.size).toBeGreaterThan(0);
  });
  for (const [row, names] of Object.entries(PARKED)) it(`${row}: ${names.join(', ')} is kept in the code and drawn by no V6 screen`, () => {
    for (const name of names) expect(source, 'its code is kept (OD-4)').toContain(name);
    expect(drawn.filter(x => x.names.some(n => names.includes(n))).map(x => x.f)).toEqual([]);
  });
  it('V6-R-47: no V6 screen or wording offers a make-up class', () => {
    expect(v6.filter(x => /makeup|make-up/i.test(x.code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))).map(x => x.f)).toEqual([]);
    const copy = 'src/library/data/copy', lines = [`${copy}/app.en.json`, ...readdirSync(`${copy}/lanes`).map(f => `${copy}/lanes/${f}`)].flatMap(f => Object.entries(JSON.parse(readFileSync(f, 'utf8')) as Record<string, string>));
    expect(lines.filter(([, line]) => /make-?up class|make up (a|the) class|arrange a make/i.test(line))).toEqual([]); expect(existsSync('src/classes/MakeupCard.tsx')).toBe(true);
  });
});
