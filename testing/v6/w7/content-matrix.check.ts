// Lane CNT, layer 1: for 24 subjects x age bands x CS-1..CS-8, what the app's OWN functions give today. Writes the whole matrix; the test itself fails only
// when the judge is broken (controls) or the app cannot be asked. Verdicts: OWN, THIN (own course, a stated part missing), GENERAL (neutral, no own course),
// FOREIGN (another subject's words), WRONG AGE, EMPTY; + BORROWED LINE when the line under the four weeks is the one written for phonetics or gymnastics. Expected results: content/expected.ts, committed before the first run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { timezone: 'Asia/Kolkata' } }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-image-picker', () => ({})); vi.mock('expo-secure-store', () => ({})); vi.mock('../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined } }));
import { loadPackResult, type ExpertisePack } from '../../../src/curriculum';
import { createLibrary, loadThemeCopy, type AppTextKey, type Library } from '../../../src/library';
import type { IdeaHistory } from '../../../src/teaching';
import { V6_OTHER_SUBJECTS } from '../../../src/onboarding/v6Subjects';
import { agesOf } from '../../../src/v6/classes/lesson';
import { roadLine, roadTitle } from '../../../src/v6/classes/picked';
import { drawnSubject } from '../../../src/onboarding/v6Subjects';
import { fourWeeks, ideaFor, ideaOf, planFor, skillsFor, suggestedFor, suggestedPlan } from '../picks';
import { emptyForm, fieldsOf, offersOf } from '../../../src/v6/students/model';
import { ShellContext } from '../../../src/v6/shell/context';
import { coachFrom } from '../../../src/v6/shell/coachFrom';
import { LookPreview } from '../../../src/ui/v6/look';
import { PageReadyScreen } from '../../../src/v6/week/PageReadyScreen';
import { OpenPage } from '../../../src/v6/parent/Screens';
import { draftPage, assemble } from '../../../src/v6/parent/page';
import { ONLY, SUBJECTS, type Band, type Subject } from './content/expected';

const OUT = process.env.CNT_OUT ?? 'testing/results/2026-12-23/Q280-v6-w7-content/evidence/';
const MAIN: Record<string, string> = { 'Drawing & Art': 'drawing', 'Phonetics & Reading': 'phonetics', Gymnastics: 'gymnastics', Football: 'football' };
const codeOf = (name: string) => MAIN[name] ?? V6_OTHER_SUBJECTS.find(x => x.label === name)!.code;
// ---------- the judge ----------
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (text: string, w: string) => new RegExp(`(^|[^\\p{L}])${esc(w.toLowerCase())}`, 'u').test(text.toLowerCase()); // a word that starts so ("dribbl"), never inside another
export const ownIn = (text: string, s: Subject) => s.own.filter(w => has(text, w));
export const foreignIn = (text: string, s: Subject) => Object.entries(ONLY).filter(([n]) => n !== s.name).flatMap(([n, ws]) => ws.filter(w => has(text, w) && !s.own.includes(w)).map(w => `${w} (${n})`));
export function judge(text: string, s: Subject, need: number, course: string, band: Band | null, bands: readonly string[] | null): string {
  if (!text.trim()) return 'EMPTY';
  if (foreignIn(text, s).length) return 'FOREIGN';
  if (band && bands?.length && !bands.includes(band)) return 'WRONG AGE';
  if (course === 'general') return 'GENERAL';
  return ownIn(text, s).length >= need ? 'OWN' : 'THIN';
}
const show = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' | ').replace(/(\s*\|\s*)+/g, ' | ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').trim();
const shell = { route: null, params: {}, go: () => 0, replace: () => 0, back: () => 0, tab: () => 0, earlier: () => 0, toast: () => 0, waiting: false, setWaiting: () => 0, hold: () => 0 } as never;
const ses = (n: number, minutes = 60) => { const a = Date.UTC(2026, 11, 24 + n, 10, 30); return { id: `s${n}`, batch_id: 'b1', starts_at: new Date(a).toISOString(), ends_at: new Date(a + minutes * 60000).toISOString(), status: 'scheduled' } as never; };
const one = (n: number, minutes = 60) => { const s = ses(n, minutes) as { id: string }; return { id: s.id, batchId: 'b1', session: s, day: 'Thu', hours: '4:00 PM' } as never; };
type Row = Record<'subject' | 'band' | 'surface' | 'shown' | 'own' | 'foreign' | 'course' | 'shared' | 'verdict' | 'note', string>;
const rows: Row[] = [], say: string[] = [];
type Seen = { s: Subject; code: string; pack: ExpertisePack; lib: Library; coach: ReturnType<typeof coachFrom> };
async function meet(s: Subject): Promise<Seen & { fell: string | null }> {
  const code = codeOf(s.name), r = await loadPackResult(code), base = coachFrom({ name: 'Ananya', subjects: [code], gender: 'F' } as never), themeCopy = await loadThemeCopy(code);
  return { s, code, pack: r.pack, fell: r.fellBack, coach: base, lib: createLibrary({ subject: base.subject, lookSubject: base.home, subjectName: base.subjectName, themeCopy }) };
}
const lessonText = (p: { title: string; objective?: string; stages: { title: string; steps: string[] }[]; materials?: string[] }) => [p.title, p.objective, ...p.stages.flatMap(x => [x.title, ...x.steps]), ...(p.materials ?? [])].join(' ');

describe('content of every subject', () => {
  it('the judge catches a borrowed lesson and an old one (controls that must fail)', async () => {
    const chess = SUBJECTS.find(x => x.name === 'Chess')!, football = (await loadPackResult('football')).pack, ball = football.sessionTemplates.find(t => t.id === 'fb-passing')!;
    const drill = `${lessonText(ball)} a first touch like a goalkeeper`;
    expect(judge(drill, chess, 2, 'football', '9-12', ball.ageBands)).toBe('FOREIGN');
    expect(judge(lessonText(ball), chess, 2, 'football', '9-12', ball.ageBands), 'no single-subject word in it, still not chess').not.toBe('OWN');
    expect(judge(lessonText(ball), SUBJECTS.find(x => x.name === 'Football')!, 2, 'football', '9-12', ball.ageBands)).toBe('OWN');
    const old = (await loadPackResult('chess')).pack.sessionTemplates.find(t => t.id === 'ch-endgame-basics')!;
    expect(judge(lessonText(old), chess, 2, 'chess', '6-8', old.ageBands)).toBe('WRONG AGE');
    expect(judge(lessonText((await loadPackResult('general')).pack.sessionTemplates[0]), chess, 2, 'general', '6-8', null)).toBe('GENERAL');
    expect(judge('', chess, 1, 'chess', null, null)).toBe('EMPTY');
  });
  it('writes the matrix', async () => {
    const day = '2026-12-24', none: IdeaHistory = [];
    for (const s of SUBJECTS) {
      const me = await meet(s), { pack, lib, code, coach } = me, course = pack.code, t = lib.text;
      const plan = suggestedPlan(pack, one(0)), today = planFor(code, ses(0)), tpl = plan && pack.sessionTemplates.find(x => x.id === plan.templateId)!, idea = ideaOf(pack, 'coach-1', day, none);
      const weeks = fourWeeks(pack)?.weeks ?? [], byId = new Map(pack.sessionTemplates.map(x => [x.id, x]));
      const roadName = t(roadTitle(code)), roadSub = t(roadLine(code));
      const skills = skillsFor(coach, lib), offered = { ...fieldsOf(emptyForm(), suggestedFor(coach, lib, ses(0))), ...offersOf(emptyForm(), suggestedFor(coach, lib, ses(0)), t) }, warm = pack.sessionTemplates[0]?.stages.find(x => x.kind === 'warmup')?.title ?? '';
      const wrap = (el: React.ReactElement) => h(ShellContext.Provider, { value: shell }, h(LookPreview, { coach, saved: {} } as never, el));
      const snap = show(wrap(h(PageReadyScreen, { coachName: 'Ananya', week: [], facts: {}, onContinue: () => 0, onSkip: () => 0, onCard: () => 0, onWhatsApp: () => 0, onLibrary: () => 0 } as never)));
      const page = assemble(draftPage({ activity: coach.subjectName, about: '', age_group: '', area: '', price_note: '' }, {}, 'Ananya'), { name: 'Ananya', subject: code, gender: 'F', look: {}, classes: [] }, { ref: null, address: 'x', answers: null });
      const parent = show(wrap(h(OpenPage, { page })));
      const gains = (snap.match(/About the programme(.*?)(?:Digital visiting|$)/)?.[1] ?? snap).slice(0, 400);
      const lineBorrowed = coach.home !== code && (coach.home === 'phonetics' || coach.home === 'gymnastics'); // "Sounds · Words · Confidence", "Strength · Balance · Flexibility"
      for (const band of [...s.bands, 'not known'] as const) {
        const b = band === 'not known' ? null : band;
        const put = (surface: string, shown: string, need: number, bands: readonly string[] | null, note = '', force = '') => rows.push({ subject: s.name, band, surface, shown, own: ownIn(shown, s).join(', '), foreign: foreignIn(shown, s).join(', '), course, shared: '', verdict: (force || judge(shown, s, need, course, b, bands)) + ((surface === 'CS-1' || surface === 'CS-4') && lineBorrowed ? ' + BORROWED LINE' : ''), note });
        put('CS-1', today ? `${today.title} · ${today.stage.title} || roadmap band: ${roadName}; ${roadSub}` : '', 1, tpl?.ageBands ?? null, today ? 'The name of the lesson is on Today only while a class runs and after it (stages 8 and 9); before a class the card says only the time' : 'the safety gate leaves no lesson');
        put('CS-2', idea ? `${idea.title} (${idea.minutes} min). ${idea.steps.join(' ')} Why: ${idea.objective}` : '', 1, idea?.ageBands ?? null, idea ? (coach.home !== code ? `WRONG PICTURE: the one drawn for ${s.look === 'gym' ? 'gymnastics' : s.look}` : 'one picture for every idea (QA-DEF-13355)') : 'Screen says "Nothing to try yet"');
        put('CS-3', plan ? `${plan.title}, ${plan.minutes} min, ages ${agesOf(pack, plan)}: ${plan.stages.map(x => `${x.minutes}′ ${x.title}: ${x.steps.join(' ')}`).join(' / ')} | bring: ${plan.materials.join(', ')}` : '', 2, tpl?.ageBands ?? null, plan ? `adds up: ${plan.stages.reduce((n, x) => n + x.minutes, 0) === plan.minutes}` : 'Screen says "No plan yet"');
        const names = weeks.map(w => w.theme), served = weeks.map(w => !b || w.templateIds.some(id => byId.get(id)?.ageBands.includes(b)));
        put('CS-4', `${roadName} | ${roadSub} | ${names.join(' > ')}`, 1, null, `${new Set(names).size} different weeks; weeks with a lesson for this age: ${served.filter(Boolean).length} of 4; lessons a coach can open from it: none`, served.every(Boolean) || course === 'general' ? '' : 'WRONG AGE');
        put('CS-5', `help: ${idea?.title ?? '(none)'}; warm-up: ${warm}; closing: ${t('ideas.share-one-thing-you-tried-today')}; backup: ${t('ideas.a-quiet-version-of-today-s-activity')}`, 1, null, 'closing and backup are the same two lines for all 24 subjects');
        const known = skills.filter(x => ownIn(x, s).length), fb = `skills: ${skills.join(', ')}; topic: ${offered.topic || '(empty)'}; try at home: ${offered.home || '(empty)'}; next step: ${offered.next || '(empty)'}`;
        put('CS-6', fb, 2, null, `skills with a word of the subject: ${known.join(', ') || 'none'}`, foreignIn(fb, s).length ? 'FOREIGN' : course === 'general' && !drawnSubject(code) ? 'GENERAL' : !offered.topic || !offered.home ? 'THIN' : '');
        put('CS-7', ['opps.add-a-weekend-batch', 'opps.run-a-short-skills-workshop', 'opps.start-a-trial-session'].map(k => t(k as AppTextKey)).join('; '), 1, null, `the course’s own offers are never shown: ${[...pack.opportunities.weekend, ...pack.opportunities.short].join('; ')}`, 'GENERAL');
        put('CS-8', `setup snapshot: ${gains} || parent page: ${parent.slice(0, 500)}`, 1, null, `snapshot names: ${coach.home}; address on it: ${snap.match(/\S*\/coach\/\S+/)?.[0] ?? ''}`, foreignIn(snap, s).length || (drawnSubject(coach.home) && coach.home !== code && snap.includes(t(`profprev.gains-${coach.home}` as AppTextKey).split(' · ')[0])) ? 'FOREIGN' : '');
      }
      say.push(`${s.name} [${code}] course=${course}${me.fell ? ` (${me.fell})` : ''} lesson="${plan?.title ?? '-'}" idea="${idea?.title ?? '-'}" weeks=${weeks.map(w => w.theme).join(' > ')} skills=${skills.join('|')} topic="${offered.topic}" home="${offered.home}"`);
    }
    // Shared: the same words on the same surface for another subject.
    for (const r of rows) r.shared = r.shown ? [...new Set(rows.filter(x => x.surface === r.surface && x.subject !== r.subject && x.shown.split(' || ')[0] === r.shown.split(' || ')[0]).map(x => x.subject))].join(', ') : '';
    mkdirSync(OUT, { recursive: true });
    const cols = ['subject', 'band', 'surface', 'shown', 'own', 'foreign', 'course', 'shared', 'verdict', 'note'] as const, cell = (x: string) => `"${x.replace(/"/g, '""').replace(/\s+/g, ' ').slice(0, 700)}"`;
    writeFileSync(`${OUT}Q280C-CNT-matrix.csv`, `subject,band,surface,what is shown,own words found,foreign words found,course code,shared with,verdict,note\n${rows.map(r => cols.map(c => cell(r[c])).join(',')).join('\n')}\n`);
    expect(rows.length).toBe(SUBJECTS.reduce((n, s) => n + s.bands.length + 1, 0) * 8);
  });
  it('writes how it behaves over time and across ages', async () => {
    const out: string[] = ['Q280C-CNT repeats (app functions, commit ad447620). Coach id "coach-1", from 24 Dec 2026.', ''];
    for (const s of SUBJECTS) {
      const { pack, code, lib } = await meet(s), plans = Array.from({ length: 10 }, (_, i) => suggestedPlan(pack, one(i)));
      const days = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10)), ideas = days.map(d => ideaOf(pack, 'coach-1', d, [])?.title ?? '-');
      const today = days.map(d => ideaFor(code, 'coach-1', d, []) ?? '-'), short = suggestedPlan(pack, one(0, 30)), long = suggestedPlan(pack, one(0, 90)), again = suggestedPlan(pack, one(0));
      out.push(`${s.name} (${pack.code}): lessons in the course ${pack.sessionTemplates.length}, ever offered ${new Set(plans.filter(Boolean).map(p => p!.templateId)).size}; next 10 classes: ${[...new Set(plans.map(p => p?.title ?? 'NO PLAN'))].join(' | ')} x10; ideas in the course ${pack.activities.length}, over 14 days: ${new Set(ideas.filter(x => x !== '-')).size} different (${[...new Set(ideas)].join(', ')}), next day the same ${ideas.filter((x, i) => i && x === ideas[i - 1]).length} of 13 times; same idea on Today: ${today.every((x, i) => x === ideas[i])}; 30 and 90 minutes: ${short?.stages.map(x => x.minutes).join('+') ?? '-'} and ${long?.stages.map(x => x.minutes).join('+') ?? '-'} of the same steps; same answer twice: ${JSON.stringify(again) === JSON.stringify(plans[0])}; week 1 to 4 lessons: ${(fourWeeks(pack)?.weeks ?? []).map(w => w.templateIds.join('+')).join(' > ')}`);
    }
    out.push('', 'Age: planFor(subject, session), suggestedPlan(pack, class), ideaOf(pack, coach, date, history) take no age; the class row (batches) has no age field; so two classes of ages 5 and 14 get the same lesson.');
    const pack = (await loadPackResult('drawing')).pack, first = ideaOf(pack, 'coach-1', '2026-12-24', [])!;
    const after = (state: 'saved' | 'not_relevant', d: string) => ideaOf(pack, 'coach-1', d, [{ id: first.id, state, date: '2026-12-24', ...(state === 'saved' ? { savedOn: '2026-12-24' } : {}) }] as IdeaHistory)?.title;
    out.push('', `Saved or dismissed (drawing). Today's idea: ${first.title}. Saved at 10:00: same day the idea becomes "${after('saved', '2026-12-24')}"; 13 days later "${after('saved', '2027-01-06')}"; 14 days later "${after('saved', '2027-01-07')}".`,
      `Marked not relevant once: same day "${after('not_relevant', '2026-12-24')}"; offered again within 60 days: ${Array.from({ length: 60 }, (_, i) => after('not_relevant', new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10))).includes(first.title)}.`);
    writeFileSync(`${OUT}Q280C-CNT-repeats.txt`, `${out.join('\n')}\n`); writeFileSync(`${process.env.CNT_LOG ?? '/tmp/'}cnt-summary.txt`, say.join('\n'));
  });
});
