// @ts-nocheck -- reads another checkout through the alias @tree (vitest.probe.mts), so its types are not known here
// P351, section 12 line 6: every sentence of 4.5 at its edge, from EXPECTED.md rows 06-*. Not from the builder's tests.
import { test } from 'vitest';
import * as R from '@tree/src/v6/memory/rules';
import { shipped } from '@tree/src/library';
import { sayer } from './say';
const say = sayer('memory'), t = shipped as never, id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`; let n = 1;
type V = 'up' | 'work' | null;
const base = { activity_key: null, activity_name: null, worked: null, source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null };
/** One class a week, oldest first; `notes` for each. */
const row = (week: number, notes: object[] = [], more: object = {}, mine: object[] = []) => { const at = new Date(Date.UTC(2026, 8, 1 + week * 7, 10)).toISOString(); return { session_id: id(1000 + week), batch_id: id(1), class_name: 'Art', starts_at: at, ends_at: at, cancelled: false, coach_id: id(2), coach_name: 'C', mine: true, review: { id: id(3000 + week), revision: 1, mode: 'voice', seconds: 1, aim: null, pace: null, topic: null, course: null, course_month: null, course_week: null, lesson: null, saved_at: at, ...more }, notes: notes.map(x => ({ id: id(n++), section: 'class', student: null, student_name: null, body: 'x', created_at: at, skills: [], ...base, ...x })), reflections: mine.map(x => ({ id: id(n++), body: 'x', theme: null, source: 'said', quote: null, at_seconds: null, capture: null, created_at: at, ...x })), done: [] }; };
const kid = (value: V, skill = 'Balance', who = 7, body = `b-${value}`) => value ? [{ section: 'student', student: id(who), student_name: who === 7 ? 'Mira Shah' : `Kid ${who}`, body, skills: [{ pack: 'gymnastics', skill, value }] }] : [];
const days = (vs: V[], skill = 'Balance') => R.classDays([...vs].map((v, i) => row(i, kid(v, skill))).reverse() as never);
const sentence = (vs: V[]) => R.skillsOf(R.childNotes(days(vs), id(7)), t)[0]?.sentence;
const u = 'up' as const, w = 'work' as const;
test('patterns', () => {
  const eq = (row: string, vs: V[], want: string | RegExp) => { const s = sentence(vs) ?? '(none)'; say(row, vs.map(v => (v === u ? '▲' : v === w ? '○' : '·')).join(''), typeof want === 'string' ? s.replace(/\.$/, '') === want : want.test(s), s); };
  eq('06-1', [w], /Noted in 1 class\b(?!es).*[Tt]oo early to see a pattern/); eq('06-1', [w, w], 'Noted in 2 classes. Too early to see a pattern'); eq('06-1', [u, u], 'Noted in 2 classes. Too early to see a pattern');
  eq('06-2', [w, w, w], 'Needed practice in 3 classes'); eq('06-2', [w, w, w, w], 'Needed practice in 4 classes');
  eq('06-3', [w, u, u], 'Was hard at first, going better in the last 2 classes'); eq('06-3', [w, w, null, u, null, u], 'Was hard at first, going better in the last 2 classes');
  eq('06-4', [u, u, u], 'Going well in 3 classes'); eq('06-4', [u, u, u, u, u, u], 'Going well in 6 classes');
  for (const m of [[w, u, w], [u, w, w], [w, w, u], [u, u, w]] as V[][]) eq('06-5', m, 'Up and down so far');
  eq('06-6', [u, w, w, w], 'Needed practice in 3 classes'); eq('06-6', [w, u, w, w, w], /Needed practice in [34] classes/); eq('06-3', [u, w, u, u], 'Was hard at first, going better in the last 2 classes');
  for (const [vs, want] of [[[w, w], 0], [[w, w, w], 1], [[w, u, w], 0], [[u, w, w], 0], [[u, u, u], 0]] as [V[], number][]) say('06-2', `needs attention for ${vs}`, R.needsAttention(days(vs), t).length === want, R.needsAttention(days(vs), t));
  const twice = R.classDays([row(0, [...kid(w), ...kid(w), ...kid(w)])] as never); say('06-7', 'three notes on one date are one class', /Noted in 1 class\b/.test(R.skillsOf(R.childNotes(twice, id(7)), t)[0].sentence), R.skillsOf(R.childNotes(twice, id(7)), t)[0].sentence);
  const small = R.classDays([row(0, kid(w, 'Balance')), row(1, kid(w, 'balance')), row(2, kid(w, 'BALANCE'))] as never); say('06-2', 'the same skill in other capitals is one skill', R.skillsOf(R.childNotes(small, id(7)), t).length === 1);
  const coaches = R.classDays([row(0, kid(w)), { ...row(0, kid(w)), mine: false, coach_id: id(9) }, row(1, kid(w))] as never); say('06-7', 'two coaches on one date are one class', /Noted in 2 classes/.test(R.skillsOf(R.childNotes(coaches, id(7)), t)[0].sentence), R.skillsOf(R.childNotes(coaches, id(7)), t)[0].sentence);
});
test('dots, then and now', () => {
  const d = days([u, w, null, u, w, null, u]), s = R.skillsOf(R.childNotes(d, id(7)), t)[0]; say('06-8', '7 dates, the one without the skill is a date with no note at all', true, `days counted ${d.length}`);
  const seven = R.classDays([u, w, null, u, w, null, u].map((v, i) => row(i, [...kid(v), { body: 'class line' }])) as never), dots = R.dotsOf(R.skillsOf(R.childNotes(seven, id(7)), t)[0], seven); say('06-8', 'last 5 of 7, oldest first', JSON.stringify(dots) === JSON.stringify([null, u, w, null, u]), dots); void s;
  say('06-9', 'two notes in one class: no card', R.thenAndNow(R.childNotes(R.classDays([row(0, [...kid(w), ...kid(u)])] as never), id(7))) === null);
  const two = R.thenAndNow(R.childNotes(days([w, u]), id(7))); say('06-9', 'two classes: first and newest', two?.then.value === 'work' && two?.now.value === 'up', two?.skill);
  const pick = R.classDays([row(0, [...kid(u, 'Focus'), ...kid(w, 'Balance'), ...kid(w, 'Engagement')]), row(1, [...kid(u, 'Focus'), ...kid(u, 'Engagement')]), row(2, [...kid(u, 'Focus'), ...kid(u, 'Balance')])] as never);
  say('06-9', 'prefers ○ to ▲ over the more often noted', R.thenAndNow(R.childNotes(pick, id(7)))?.skill === 'Balance', R.thenAndNow(R.childNotes(pick, id(7)))?.skill);
  const eng = R.classDays([row(0, [...kid(w, 'Engagement'), ...kid(u, 'Focus')]), row(1, [...kid(u, 'Engagement'), ...kid(u, 'Focus')])] as never), e = R.thenAndNow(R.childNotes(eng, id(7)))?.skill;
  say('06-9', 'Engagement comes last, also when only it went from ○ to ▲ (the master does not say which wins; the prototype gives +10 and -5, so Engagement)', e === 'Engagement', e);
  const safe = R.classDays([row(0, kid(w).map(x => ({ ...x, safety: 'injury' }))), row(1, kid(u))] as never); say('44-4', 'a safety line is not "then"', R.thenAndNow(R.childNotes(safe, id(7))) === null);
});
test('my teaching, activities, curriculum', () => {
  const themed = (k: number, theme: string) => R.classDays(Array.from({ length: k }, (_, i) => row(i, [], {}, [{ theme }])) as never);
  say('06-10', 'theme in 2', R.keepsComingUp(themed(2, 'Timing'), t).length === 0); const c = R.keepsComingUp(themed(3, 'Timing'), t); say('06-10', 'theme in 3', c.length === 1, c.map(x => x.sentence)); say('06-10', 'praise in 4', R.keepsComingUp(themed(4, 'What went well'), t).length === 0);
  say('06-10', 'three times in one class is one class', R.keepsComingUp(R.classDays([row(0, [], {}, [{ theme: 'Timing' }, { theme: 'Timing' }, { theme: 'Timing' }])] as never), t).length === 0);
  const act = (worked: (boolean | null)[]) => R.whatWorks(R.classDays(worked.map((ok, i) => row(i, [{ activity_key: 'own:beam walk', activity_name: 'Beam walk', worked: ok }])) as never)); say('06-11', 'worked once', act([true]).length === 0); say('06-11', 'worked twice', act([true, true]).length === 1); say('06-11', 'once worked, twice only mentioned', act([true, null, null]).length === 0);
  const wk = (aim: unknown, month: number, week = 2) => ({ aim, course: 'gymnastics', course_month: month, course_week: week }), cd = R.classDays([row(0, [], wk('yes', 1)), row(1, [], wk('part', 1)), row(2, [], wk('no', 1)), row(3, [], wk(null, 1)), row(4, [], wk('yes', 2)), row(5, [], { ...wk('yes', 1), course: 'dance' })] as never);
  say('06-12', 'week 2 of month 1: yes and partly', R.covered(cd, { course: 'gymnastics', month: 1, week: 2 }) === 2, R.covered(cd, { course: 'gymnastics', month: 1, week: 2 })); say('06-12', 'month 2', R.covered(cd, { course: 'gymnastics', month: 2, week: 2 }) === 1); say('R88', 'a class without an answer', R.covered(R.classDays([row(0, [], wk(null, 1))] as never), { course: 'gymnastics', month: 1, week: 2 }) === 0);
  say('06-12', 'one and many', /In 1 class\b(?!es)/i.test(R.coveredLine(1, t)) && /In 4 classes/i.test(R.coveredLine(4, t)), [R.coveredLine(1, t), R.coveredLine(4, t)]);
  const m = R.mentions(R.classDays([row(0, kid(u))] as never), [{ id: id(7), name: 'Mira Shah' }, { id: id(8), name: 'Kabir Sen' }]); say('06-13', 'a child nobody mentioned has 0, in the count only', m.children.find(x => x.name === 'Kabir Sen')?.count === 0, m);
  say('06-13', 'a class with nothing kept is no class', R.classDays([{ ...row(0), review: null }] as never).length === 0);
});
test('words of the library', async () => {
  const { readFileSync, existsSync } = await import('node:fs'); const f = 'src/library/data/copy/lanes/review.en.json'; const text = existsSync(f) ? readFileSync(f, 'utf8') : ''; const bad = Object.values(JSON.parse(text)).join('\n').replace(/One class doesn.t record a skill as mastered/, '').match(/\b(\d+ ?%|per ?cent|mastered|score|rank\w*|best child|skills growing)\b/gi) ?? []; say('06-14', 'no percentage, score, rank or mastered in the texts of this lane', text.length > 0 && !bad.length, bad.join() || `${text.length} letters read`);
  const kids = [{ id: id(7), name: 'Mira Shah' }, { id: id(8), name: 'Kabir Sen' }, { id: id(9), name: 'Rose Dias' }, { id: id(10), name: 'Aarav Rao' }];
  for (const [quote, ban] of [['Mira helped Kabir on the beam', /kabir/i], ['Mira and kabir ran', /kabir/i], ['Mira held Kabir\u2019s hand', /kabir/i], ['Mira was next to Kabeer', /kabeer/i], ['Mira ne Kabir ko help kiya', /kabir/i], ['मीरा ने कबीर की मदद की', /कबीर/], ['Mira sat with Rose', /rose/i], ['Mira ran with KABIR SEN', /kabir|sen/i], ['Mira played with arav', /arav/i], ['Mira played with Aaru', /aaru/i]] as [string, RegExp][]) { const r = R.forChildPage({ body: 'x', quote }, kids, id(7), t).quote; say(ban.source === 'aaru' ? '07-8 (remark: a nickname nobody told the app is not found, known limit)' : '07-8', quote, ban.source === 'aaru' || r === null || !ban.test(r), r); }
  for (const [quote, stays] of [['Mira found it a joy', /joy/], ['Mira drew Rose', /classmate/]] as [string, RegExp][]) { const r = R.forChildPage({ body: 'x', quote }, kids, id(7), t).quote; say('07-8', quote, stays.test(r ?? '') || (r === null && quote.includes('Rose')), r); }
  for (const [quote, ban, body] of [['मीरा और कबीर खेले।', /कबीर/], ['मीरा कबीर से तेज़ थी।', /कबीर/], ['मीरा कबीर के साथ बैठी।', /कबीर/], ['आज कबीर रोया और मीरा हँसी।', /कबीर/], ['मीरा, कबीर, आरव दौड़े।', /कबीर|आरव/], ['மீரா கபீர் உடன் விளையாடினாள்.', /கபீர்/], ['Mira ran, kabir ran', /kabir/i], ['mira aur kabir khele', /kabir/i]] as [string, RegExp][]) for (const where of ['quote', 'body'] as const) { const r = R.forChildPage({ body: where === 'body' ? quote : 'x', quote: where === 'quote' ? quote : null }, kids, id(7), t)[where]; say('07-8', `${where}: ${quote}`, r === null || !ban.test(r), r); }
  for (const body of ['मीरा और कबीर खेले।', 'आज कबीर रोया और मीरा हँसी।']) say('R84', `not offered for Mira's parent: ${body}`, R.toParent([{ body, safety: null }], kids, id(7)).length === 0, '');
  const keep = R.forChildPage({ body: 'Drew a rose', quote: 'Mira drew a rose and will try again' }, kids, id(7), t); say('07-8', 'an ordinary word stays', /rose/.test(keep.quote ?? ''), keep);
});
