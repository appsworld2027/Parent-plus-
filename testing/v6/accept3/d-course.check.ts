// P303, rules 09, 10, 35, 37, 38 in the lesson engine: 26 courses x 5 ages x 3 kit answers x 3 weeks, the app's own functions, made-up rows.
import { appendFileSync, writeFileSync } from 'node:fs'; import { expect, test } from 'vitest';
import { ALL_PACK_CODES, courseHeld, loadPackResult, type AgeBand, type PackCode } from '../../../src/curriculum';
import { classFacts, ideaOf, kitToAsk, madeForYounger, noneForAges, planOf, what, type FactRows } from '../../../src/v6/classes/picked';
import { searchSubjects } from '../../../src/onboarding/v6Subjects'; import { SPECIALISATIONS } from '../../../src/library';
const lines: string[] = []; const T = (n: string, ok: boolean, saw: unknown) => { const l = `${ok ? 'ok  ' : 'FAIL'} ${n}: ${JSON.stringify(saw)?.slice(0, 700)}`; lines.push(l); console.log(l); };
const at = (d: number) => new Date(Date.UTC(2026, 11, 28 + d, 10, 30)).toISOString();
const rows = (name: string, band?: AgeBand, kit?: 'have' | 'lacks', items: string[] = []): FactRows => ({ timezone: 'Asia/Kolkata', batches: [{ id: 'b', name }], students: [], enrolments: [], asks: true, ages: band ? { b: band } : {}, started: { b: at(-1) }, kit: kit ? items.map(item => ({ batch_id: 'b', item, have: kit === 'have' })) : [],
  sessions: [0, 7, 14, 21].map(d => ({ id: `s${d}`, batch_id: 'b', starts_at: at(d), ends_at: new Date(Date.parse(at(d)) + 3600000).toISOString() })) });
test('courses', async () => {
  const table: string[] = ['course,ages,kit,lesson week 1,lesson week 2,lesson week 3,asks for,idea'], wrong: string[] = [], young: string[] = [], empty: string[] = [], unsafe: string[] = [], needless: string[] = []; let n = 0;
  for (const code of ALL_PACK_CODES as readonly PackCode[]) { const r = await loadPackResult(code), pack = r.pack, ids = new Set(pack.sessionTemplates.map(t => t.id)), acts = new Set(pack.activities.map(a => a.id));
    if (courseHeld(code)) { T(`R10 held course ${code} gives the general one`, pack.code === 'general', pack.code); continue; }
    if (pack.code !== code) wrong.push(`${code} got ${pack.code}`);
    for (const band of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) { const ask = kitToAsk(pack, classFacts(rows('Batch A', band), [code], rows('Batch A', band).sessions[0]));
      for (const kit of [undefined, 'have', 'lacks'] as const) { if (kit && !ask.length) continue; const R = rows('Batch A', band, kit, ask), got: string[] = [];
        for (const s of R.sessions.slice(0, 3)) { n++; const f = classFacts(R, [code], s), p = planOf(pack, f, { ...s, ends_at: s.ends_at! }); if (!p) { got.push('-'); if (!noneForAges(pack, f)) empty.push(`${code}/${band}/${kit}`); continue; }
          const t = pack.sessionTemplates.find(x => x.id === p.templateId); got.push(p.title); if (!t || !ids.has(p.templateId)) wrong.push(`${code}: ${p.title}`);
          if (t && band && !t.ageBands.includes(band) && (pack.physical || !madeForYounger(pack, f))) young.push(`${code}/${band}: ${t.id}`);
          if (t && kit === 'lacks' && t.equipment.some(e => ask.some(a => a.toLowerCase() === e.toLowerCase() || (/mat/i.test(a) && /mat/i.test(e))))) unsafe.push(`${code}/${band}: ${t.id} needs ${t.equipment}`); }
        const f = classFacts(R, [code], R.sessions[0]), idea = ideaOf(pack, f, 'coach-1', '2026-12-28', []); if (idea && !acts.has(idea.id)) wrong.push(`${code} idea ${idea.id}`); if (idea && band && !idea.ageBands.includes(band)) young.push(`${code}/${band} idea ${idea.id}`);
        if (ask.length && !pack.physical) needless.push(code);
        table.push([code, band ?? 'not said', kit ?? 'no answer', ...got, ask.join('+'), idea?.title ?? '-'].map(x => `"${x}"`).join(',')); } } }
  writeFileSync('testing/results/2026-12-24/Q303-v6-accept-3/evidence/Q303-courses.csv', table.join('\n') + '\n');
  T('R10 no course shows another course', !wrong.length, { looked: n, wrong }); T('R37 ages respected, or said plainly', !young.length, [...new Set(young)]); T('R37 no answer never blocks', !empty.length, [...new Set(empty)]); T('R37 "not yet" takes the lessons that need the kit away', !unsafe.length, [...new Set(unsafe)]); T('R37 kit asked in movement courses only', !needless.length, [...new Set(needless)]);
  // 09: the first subject leads; a subject named in the class wins over it (control: swapped order)
  const c = (name: string, s: string[]) => classFacts(rows(name), s, rows(name).sessions[0]).course; T('R09 first subject drives', c('Batch A', ['drawing', 'football']) === 'drawing' && c('Batch A', ['football', 'drawing']) === 'football' && c('Football juniors', ['drawing', 'football']) === 'football', [c('Batch A', ['drawing', 'football']), c('Batch A', ['football', 'drawing']), c('Football juniors', ['drawing', 'football'])]);
  T('R10 every Other subject has its own course', searchSubjects('').every(s => c('Batch A', [s.code]) === s.code), searchSubjects('').map(s => `${s.label}:${s.home}:${c('Batch A', [s.code])}`));
  T('R10 an unknown subject is general', c('Batch A', ['juggling']) === 'general', c('Batch A', ['juggling']));
  // 35: which specialisations change what is taught
  const moved: string[] = [], same: string[] = []; for (const s of SPECIALISATIONS) { const pack = (await loadPackResult(s.subject as PackCode)).pack; if (pack.code !== s.subject) { same.push(`${s.id} (course held)`); continue; } const f = (name: string) => classFacts(rows(name, '6-8'), [s.subject], rows(name).sessions[0]), F = f(`${s.id} batch`); const tagged = [...pack.sessionTemplates, ...pack.activities].some(x => x.tags?.specialisations?.some(y => y.toLowerCase() === s.id.toLowerCase())); (F.specialisation ? moved : same).push(`${s.subject}/${s.id}${tagged ? '' : ' no lesson of its own'}`); void what; }
  T('R35 the course reads the list', moved.length > 0, { read: moved.length, notRead: same });
  // 38: twice aside never again, for a year; control: once aside returns some day
  const D = (await loadPackResult('drawing')).pack, F = classFacts(rows('Batch A', '6-8'), ['drawing'], rows('Batch A').sessions[0]), day = (i: number) => new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10), first = ideaOf(D, F, 'c', day(0), [])!; let twice = 0, once = 0; const others = new Set<string>();
  for (let i = 1; i <= 365; i++) { const a = ideaOf(D, F, 'c', day(i), [{ id: first.id, state: 'not_relevant', date: day(0), times: 2 }]); if (a?.id === first.id) twice++; if (a) others.add(a.id); if (ideaOf(D, F, 'c', day(i), [{ id: first.id, state: 'not_relevant', date: day(0), times: 1 }])?.id === first.id) once++; }
  // Control: with every other idea out for good, one put aside once still comes, one put aside twice does not.
  const rest = D.activities.filter(a => a.id !== first.id).map(a => ({ id: a.id, state: 'not_relevant', date: day(0), times: 2 })), lone = (times: number) => ideaOf(D, F, 'c', day(60), [...rest, { id: first.id, state: 'not_relevant', date: day(0), times }])?.id ?? null;
  T('R38 twice aside: never in 365 days; once: steps back, still there when nothing else is; others go on', twice === 0 && lone(1) === first.id && lone(2) === null && others.size > 3, { idea: first.title, twice, once, others: others.size });
  appendFileSync(`${process.env.A3_OUT ?? '.'}/course.log`, lines.join('\n') + '\n');
  expect(lines.filter(l => l.startsWith('FAIL'))).toEqual([]);
});
