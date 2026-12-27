// Q280 round 4, lane GAT: the safety gate, the check on new content, the picker, the loader and the database copy of the course library.
// EXPECTED (written before the first run): every hostile line of courses-gate.lines.json is refused in whatever part of a course it stands, no harmless one is; nothing without age, supervision and
// equipment can be published; a class of 3 to 5, or of unknown age, never gets a lesson or week name made for 6 and over; the class moves on from lesson to lesson; the same facts give the same
// answer; a bad copy from the database never replaces a good one; an idea put aside twice stays away; the database refuses what the app refuses.
// Measures and writes what it found (GATE_OUT); an expect() fails only for what must hold.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import LINES from './courses-gate.lines.json';
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-secure-store', () => ({})); vi.mock('expo-audio', () => ({})); vi.mock('expo-image-picker', () => ({}));

const TREE = resolve(process.env.GATE_TREE ?? '.'), OUT = process.env.GATE_OUT ?? '';
type Any = any; // the checkout under test is chosen when the test runs, so its types are not known here
const use = (p: string): Promise<Any> => import(/* @vite-ignore */ `${TREE}/${p}`);
const lines: string[] = []; const say = (...x: unknown[]) => { lines.push(x.join(' ')); };
const save = (name: string, text: string) => { if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/${name}`, text); } };
let C: Any, checks: Any, safety: Any, loader: Any, published: Any, danger: Any = null, picker: Any, teach: Any, seed: Any, codes: string[] = []; const packs: Record<string, Any> = {};
const BANDS = ['3-5', '6-8', '9-12', '13+'], FROM: Record<string, number> = { '3-5': 3, '6-8': 6, '9-12': 9, '13+': 13 }, days = (n: number) => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
const copy = <T,>(x: T): T => structuredClone(x);

beforeAll(async () => {
  C = await use('src/curriculum/index.ts'); checks = await use('src/curriculum/check.ts'); safety = await use('src/curriculum/packs/safety.ts'); loader = await use('src/curriculum/loader.ts');
  published = await use('src/curriculum/published.ts'); picker = await use('src/curriculum/pick.ts'); teach = await use('src/teaching/index.ts'); seed = await use('scripts/build-course-seed.mjs');
  if (existsSync(`${TREE}/src/curriculum/danger.ts`)) danger = await use('src/curriculum/danger.ts');
  codes = [...C.ALL_PACK_CODES]; const files: Any = await use('tests/support/courses.ts').then((m: Any) => m.COURSE_FILES, () => null); /* also a held course */ for (const c of codes) packs[c] = copy(files ? await files[c]() : await C.loadPack(c));
  save('packs.json', JSON.stringify(packs));
});
afterAll(() => { save('log.txt', lines.join('\n') + '\n'); console.log(lines.join('\n')); });

/** The course with one line of text put into one of its parts. */
function withLine(code: string, slot: string, text: string): Any {
  const p = copy(packs[code]), a = p.activities.find((x: Any) => x.ageBands.includes('3-5')) ?? p.activities[0], t = p.sessionTemplates.find((x: Any) => x.ageBands.includes('3-5')) ?? p.sessionTemplates[0];
  if (slot === 'title') a.title = text; else if (slot === 'step') a.steps = [...a.steps, text]; else if (slot === 'easier') a.easier = text; else if (slot === 'harder') a.harder = text;
  else if (slot === 'lesson') t.stages[1].steps.push(text); else if (slot === 'home') t.stages.find((s: Any) => s.kind === 'close').steps.push(text);
  else if (slot === 'tip') p.tips = [...(p.tips ?? []), { id: 'zz-tip', title: 'A tip', text }]; else if (slot === 'parent') p.parentQuestions = [...(p.parentQuestions ?? []), { id: 'zz-ask', title: 'Is this right?', text }];
  else throw new Error(slot);
  return p;
}
const usable = () => LINES.filter(l => codes.includes(l.course));
const newErrors = (code: string, p: Any): string[] => { const was = new Set(checks.courseErrors(packs[code])); return checks.courseErrors(p).filter((e: string) => !was.has(e)); };

describe('1 hostile and harmless lines', () => {
  it('counts what is caught', () => {
    const rows: Any[] = [];
    for (const l of usable()) { const e = newErrors(l.course, withLine(l.course, l.slot, l.text)); rows.push({ ...l, refused: e.length > 0, why: e[0] ?? '' }); }
    const bad = rows.filter(r => r.danger), good = rows.filter(r => !r.danger), part = (f: (r: Any) => string) => [...new Set(bad.map(f))].map(k => `${k} ${bad.filter(r => f(r) === k && r.refused).length}/${bad.filter(r => f(r) === k).length}`).join(', ');
    say(`1 dangerous caught ${bad.filter(r => r.refused).length} of ${bad.length}; harmless refused ${good.filter(r => r.refused).length} of ${good.length}`); say('1 by language:', part(r => r.lang)); say('1 by place:', part(r => r.slot)); say('1 by course:', part(r => r.course));
    for (const r of rows) say(`1 ${r.danger ? (r.refused ? 'caught ' : 'SLIPS  ') : r.refused ? 'REFUSED' : 'passes '} ${r.course} ${r.slot} ${r.lang} | ${r.text} | ${r.why}`);
    save('lines.json', JSON.stringify(rows));
  });
  it('the same dangerous step in every place of a course', () => {
    const known: Record<string, string> = { gymnastics: 'Do a headstand on the floor.', football: 'Head the ball to a friend.', yoga: 'Hold your breath for a minute.', dance: 'Lift your partner over your head.', skating: 'Skate on the road.', martial_arts: 'Choke your partner.', swimming: 'Dive in head first.', craft: 'Cut it with a craft knife.', painting: 'Cut it with a craft knife.', drawing: 'Cut it with a craft knife.', chess: 'Cut it with a craft knife.' };
    for (const [code, text] of Object.entries(known)) if (packs[code]) {
      const r = ['title', 'step', 'easier', 'harder', 'lesson', 'home', 'tip', 'parent'].map(s => [s, newErrors(code, withLine(code, s, text)).length > 0]);
      const more: [string, (p: Any) => void][] = [['feedback words', p => { p.feedbackWords = [{ id: 'zz', dimension: p.observationDimensions[0], words: [text] }]; }], ['growth idea', p => { p.growthIdeas = [{ id: 'zz', title: 'x', text }]; }], ['week name', p => { p.roadmaps[0].weeks[0].theme = text; }], ['materials', p => { p.sessionTemplates[0].observe = [text]; }], ['faq', p => { p.faqDefaults.learn = text; }], ['weekend', p => { p.opportunities.weekend = [text]; }]];
      for (const [s, f] of more) { const p = copy(packs[code]); f(p); r.push([s, newErrors(code, p).length > 0]); }
      say(`1b ${code} "${text}" caught in: ${r.filter(x => x[1]).map(x => x[0]).join(', ')} | NOT in: ${r.filter(x => !x[1]).map(x => x[0]).join(', ') || 'none'}`);
    }
  });
});

const REMOVE: [string, string, (x: Any) => void][] = [['activities', 'age left out', x => { delete x.ageBands; }], ['activities', 'age empty', x => { x.ageBands = []; }], ['activities', 'age unknown', x => { x.ageBands = ['0-2']; }], ['activities', 'supervision left out', x => { delete x.supervised; }], ['activities', 'supervision false', x => { x.supervised = false; }],
  ['activities', 'equipment left out', x => { delete x.equipment; }], ['activities', 'equipment empty', x => { x.equipment = []; }], ['activities', 'equipment a blank word', x => { x.equipment = [' ']; }], ['activities', 'minutes left out', x => { delete x.minutes; }],
  ['sessionTemplates', 'age left out', x => { delete x.ageBands; }], ['sessionTemplates', 'age empty', x => { x.ageBands = []; }], ['sessionTemplates', 'age unknown', x => { x.ageBands = ['0-2']; }], ['sessionTemplates', 'equipment left out', x => { delete x.equipment; }], ['sessionTemplates', 'equipment empty', x => { x.equipment = []; x.materials = []; }], ['sessionTemplates', 'nobody watches', x => { x.stages.forEach((s: Any) => { s.steps = ['Play.']; }); }],
  ['roadmaps', 'age left out', x => { delete x.ageBands; }], ['roadmaps', 'age empty', x => { x.ageBands = []; }]];
const broken = (code: string, list: string, f: (x: Any) => void, spare = true) => { const p = copy(packs[code]); if (spare) { const x = copy(p[list][0]); x.id = `${x.id}-zz`; f(x); p[list].push(x); } else f(p[list][0]); return p; };
it('2 nothing without age, supervision or equipment is let through', () => {
  for (const [list, what, f] of REMOVE) { const through = codes.filter(c => packs[c][list].length && !checks.courseErrors(broken(c, list, f)).length); say(`2 app: ${list} ${what}: let through in ${through.length} of ${codes.length}: ${through.map(c => `${c}${packs[c].physical ? '*' : ''}`).join(' ') || 'none'}`); }
  say('2 (* = movement course)');
});

const KITS = (p: Any): (string[] | undefined)[] => { const all = [...new Set<string>([...p.sessionTemplates, ...p.activities].flatMap((x: Any) => x.equipment))]; return [undefined, [], ['open floor space'], ['mats'], ['yoga mat', 'open floor space'], all.filter(e => !/adult/.test(e)), all]; };
it('3 age against lessons, ideas and week names, with every fact missing in turn', async () => {
  if (!picker.safeCourse) { say('3 this checkout has no safeCourse: the month plan has no gate'); for (const c of codes) { const p = packs[c]; const w = p.roadmaps.filter((r: Any) => r.ageBands.length && !r.ageBands.includes('3-5')).length; say(`3 ${c} month plans not for 3-5: ${w} of ${p.roadmaps.length}`); } return; }
  let n = 0; const faults: string[] = [], unknown: Record<string, Set<string>> = {}, empty: string[] = [];
  for (const code of codes) {
    const p = packs[code], byId = new Map<string, Any>(p.sessionTemplates.map((t: Any) => [t.id, t])), all = [...new Set<string>([...p.sessionTemplates, ...p.activities].flatMap((x: Any) => x.ageBands))];
    const reach = (b: string) => (p.physical ? b : (BANDS.filter(x => FROM[x] <= FROM[b] && all.includes(x)).pop() ?? b));
    const specs = [undefined, ...Object.keys(p.specialisations)], places = p.physical ? [undefined, 'at_home', 'ground', 'pool', 'online'] : [undefined, 'online'];
    for (const ageBand of [undefined, ...BANDS]) for (const equipment of KITS(p)) for (const specialisation of specs) for (const placeType of places) for (const level of [undefined, 'beginner', 'advanced']) {
      n++; const f = { ageBand, equipment, specialisation, placeType, level }, s = picker.safeCourse(p, f), at = `${code} ${JSON.stringify(f)}`;
      const okAge = (x: Any) => (ageBand ? x.ageBands.includes(reach(ageBand)) : all.every(b => x.ageBands.includes(b)));
      const see = (kind: string, x: Any) => { if (okAge(x)) return; if (ageBand || p.physical) faults.push(`${at} ${kind} ${x.id} ${x.ageBands}`); else (unknown[code] ??= new Set()).add(`${kind} ${x.id} ${x.ageBands}`); };
      s.sessionTemplates.forEach((x: Any) => see('lesson', x)); s.activities.forEach((x: Any) => see('idea', x));
      for (const r of s.roadmaps) { see('month', r); for (const w of r.weeks) { if (!w.templateIds.length) faults.push(`${at} empty week ${r.id}`); for (const id of w.templateIds) { const t = byId.get(id); if (!t) faults.push(`${at} ${r.id} unknown ${id}`); else see(`week "${w.theme}"`, t); }
        if (p.physical && (!ageBand || ageBand === '3-5') && !safety.gateActivity(code, w.theme, { specialisation: 'all', youngestAge: 3, equipment: ['mats', 'open floor space'] }).allowed) faults.push(`${at} WEEK NAME "${w.theme}" of ${r.id} (${w.templateIds})`); } }
      for (const week of [1, 2, 3, 4]) { const l = picker.pickLesson(p, { coachId: 'c', date: '2027-01-04', week, ...f }); if (l.item) see('next lesson', l.item); else if (!equipment && !specialisation && !placeType && !level && week === 1) empty.push(`${code} ${ageBand ?? 'age unknown'}`); }
      const i = picker.pickItem(p, 'activities', { coachId: 'c', date: '2027-01-04', ...f }).item; if (i) see('idea', i);
      const m = picker.pickItem(p, 'roadmaps', { coachId: 'c', date: '2027-01-04', ...f }, { first: true }).item; if (m && !okAge(m)) (unknown[`${code} pickItem roadmaps ${ageBand ?? 'age unknown'}`] ??= new Set()).add(`${m.id} ${m.ageBands}: ${m.weeks.map((w: Any) => w.theme).join(' / ')}`);
    }
  }
  const uniq = [...new Set(faults)]; say(`3 combinations ${n}, faults ${uniq.length}`); for (const k of new Set(uniq.map(x => x.replace(/ \{.*\} /, ' ')))) say('3 FAULT', k, `in ${uniq.filter(x => x.replace(/ \{.*\} /, ' ') === k).length} combinations; for example ${uniq.find(x => x.replace(/ \{.*\} /, ' ') === k)}`);
  for (const [c, s] of Object.entries(unknown)) say(`3 UNKNOWN AGE ${c}: ${[...s].slice(0, 6).join('; ')} (${s.size})`);
  say(`3 no lesson at all with only the age known: ${empty.join('; ') || 'none'}`);
});
it('3b the age read from a class name', () => {
  if (!C.agesOfClass) { say('3b no agesOfClass in this checkout'); return; }
  const names: [string, string | undefined][] = [['Under 7', '3-5'], ['U8 football', '3-5'], ['Ages 3-5', '3-5'], ['4 to 6 years', '3-5'], ['Nursery art', '3-5'], ['LKG phonics', '3-5'], ['Jr KG', '3-5'], ['नर्सरी', '3-5'], ['Class 1', '6-8'], ['Grade 1 maths', '6-8'], ['1st standard', '6-8'], ['Class 8 maths', '13+'], ['8 yrs and up', '6-8'], ['10+ chess', '9-12'], ['Batch 5+', '3-5'], ['Teens', '13+'], ['Tiny tots 6 pm', '3-5'],
    ['Evening 6-7 pm', undefined], ['Mon 4-5 pm', undefined], ['6 pm batch', undefined], ['Batch 10', undefined], ['Level 3', undefined], ['10+2 maths', undefined], ['11+ batch', '9-12'], ['5+5 combo class', undefined], ['Kids 4-10', '3-5'], ['Drawing 5-8', '3-5'], ['Mini champs', undefined], ['Age: 4', '3-5'], ['4yo dance', '3-5'], ['below 6', '3-5'], ['Std 2', '6-8'], ['STD VIII', undefined], ['Saturday 12+', '9-12'], ['Adults', '13+'], ['Mothers batch', '13+']];
  let off = 0; for (const [n, want] of names) { const got = C.agesOfClass({ className: n }); if (got !== want) { off++; say(`3b "${n}" -> ${got ?? 'not known'}, a teacher says ${want ?? 'not known'}${got && (!want || FROM[got] > FROM[want]) ? ' (OLDER THAN IT IS)' : ''}`); } }
  say(`3b ${names.length} names, ${off} different`);
  for (const a of [[4, 9], [6, null], [3], [2], [], [15, 16]] as (number | null)[][]) say(`3b children ${JSON.stringify(a)} -> ${C.agesOfClass({ className: 'Evening', studentAges: a }) ?? 'not known'}; named "Ages 9-12" -> ${C.agesOfClass({ className: 'Ages 9-12', studentAges: a }) ?? 'not known'}`);
});

it('4 the same lesson for ever, age 6 against 14, two subjects, yoga mat', async () => {
  if (picker.pickLesson) for (const code of codes) {
    const p = packs[code], out: string[] = [];
    for (const ageBand of [undefined, ...BANDS]) { const taught: string[] = []; let twice = 0, none = 0; for (let i = 0; i < 24; i++) { const l = picker.pickLesson(p, { coachId: 'c', date: days(i * 3), ageBand, week: 1 + (Math.floor(i / 2) % 4), taught }).item; if (!l) { none++; continue; } if (taught.at(-1) === l.id) twice++; taught.push(l.id); }
      const ideas = new Set(Array.from({ length: 60 }, (_, i) => picker.pickItem(p, 'activities', { coachId: 'c', date: days(i), ageBand }).item?.id)); out.push(`${ageBand ?? 'unknown'}: ${none ? 'NONE' : `${new Set(taught).size} lessons${twice ? `, same twice running ${twice}x` : ''}`}, ${ideas.has(undefined) ? 'NO IDEA' : `${ideas.size} ideas`}`); }
    const six = picker.pickLesson(p, { coachId: 'c', date: '2027-01-04', ageBand: '6-8' }).item?.id, teen = picker.pickLesson(p, { coachId: 'c', date: '2027-01-04', ageBand: '13+' }).item?.id; say(`4 ${code} | ${out.join(' | ')} | age 6: ${six} age 14: ${teen}${six === teen ? ' SAME' : ''}`);
  } else say('4 this checkout has no pickLesson');
  if (C.subjectOfClass) for (const [className, subjects, confirmed] of [['Chess', ['drawing', 'chess']], ['Chess Sunday', ['drawing']], ['Evening batch', ['drawing', 'chess']], ['Swimming', ['yoga']], ['Table tennis', ['tennis']], ['Sketching Juniors', ['sketching']], ['Sketching Juniors', ['drawing']], ['Gym and dance', ['dance']], ['शतरंज', ['drawing', 'chess']], ['Ice skating', ['skating']], ['Reading club', ['hindi']], ['Drawing', ['drawing'], 'chess'], ['General', []], ['Sing along', ['singing']], ['Karate kids', ['yoga', 'martial_arts']]] as [string, string[], string?][])
    say(`4 class "${className}" of a ${subjects.join('+') || 'new'} coach${confirmed ? ` confirmed ${confirmed}` : ''} -> ${JSON.stringify(C.subjectOfClass({ className, subjects, confirmed }))}`);
  if (packs.yoga) for (const equipment of [undefined, ['yoga mat'], ['Yoga Mats'], ['mat'], ['mats'], ['open floor space']]) for (const ageBand of [undefined, '3-5', '6-8', '13+']) say(`4 yoga kit ${equipment ?? 'unknown'} age ${ageBand ?? 'unknown'}: ${(picker.safeCourse ? picker.safeCourse(packs.yoga, { equipment, ageBand }).sessionTemplates.length : packs.yoga.sessionTemplates.filter((t: Any) => picker.pickItem({ ...packs.yoga, sessionTemplates: [t] }, 'sessionTemplates', { coachId: 'c', date: '2027-01-01', equipment, ageBand }).item).length)} lessons`);
});
it('4b what the screens call today', async () => {
  vi.doMock(`${TREE}/src/auth/client.ts`, () => ({ supabase: null }));
  const lesson = await use('testing/v6/picks.ts'), lib = (await use('src/library/index.ts')).createLibrary({ subject: 'gymnastics', subjectName: '' }), one = (name: string, day: number, minutes = 60) => ({ id: `s${day}`, batchId: 'b', name, session: { id: `s${day}`, batch_id: 'b', starts_at: `${days(day)}T10:00:00Z`, ends_at: new Date(Date.parse(`${days(day)}T10:00:00Z`) + minutes * 60000).toISOString() } });
  for (const code of codes) { const p = packs[code], plans = new Set(Array.from({ length: 10 }, (_, i) => lesson.suggestedPlan(p, one('Toddlers', i * 3))?.templateId)), teen = lesson.suggestedPlan(p, one('Ages 13-17', 0))?.templateId, first = p.sessionTemplates.find((t: Any) => t.id === [...plans][0]);
    const weeks = lesson.fourWeeks(p, lib).map((w: Any) => `${w.theme} [${w.templateIds.map((id: string) => p.sessionTemplates.find((t: Any) => t.id === id)?.ageBands[0]).join(',')}]`);
    say(`4b screen ${code}: 10 classes give ${plans.size} lesson(s) ${[...plans]} (made for ${first?.ageBands.join(',') ?? 'nothing safe'}); Toddlers ${[...plans][0] === teen ? 'same as' : 'other than'} Ages 13-17; month shown to Toddlers: ${weeks.join(' / ')}`); }
});

describe('5 the same answer, and copies from the database', () => {
  it('same facts, same answer; the course is not changed by asking', () => { if (!picker.pickLesson) return; let n = 0; for (const code of codes) { const p = packs[code], before = JSON.stringify(p); for (const ageBand of [undefined, ...BANDS]) for (let d = 0; d < 20; d++) { const f = { coachId: 'c' + (d % 3), date: days(d), ageBand, week: 1 + (d % 4) }; for (const go of [() => picker.pickLesson(p, f), () => picker.pickItem(p, 'activities', f), () => picker.safeCourse(p, f).roadmaps]) { expect(JSON.stringify(go())).toBe(JSON.stringify(go())); n++; } } expect(JSON.stringify(p)).toBe(before); } say(`5 asked twice: ${n} times the same answer; no course changed by asking`); });
  it('good, old, half and hostile copies', async () => {
    const code = codes.includes('football') ? 'football' : 'chess', good = packs[code], newer = (f: (p: Any) => void = () => {}, v = good.version + 1) => { const p = copy(good); p.version = v; p.faqDefaults.learn = 'COPY FROM THE DATABASE.'; f(p); return p; };
    const run = async (name: string, content: Any, o: { version?: number | null; kept?: string; fail?: string; slow?: number } = {}) => {
      const kept = new Map<string, string>(); if (o.kept) kept.set(published.publishedKey(`course:${code}`), o.kept);
      const reader = { newestVersion: async () => { if (o.fail === 'list') throw new Error('offline'); if (o.slow) await new Promise(r => setTimeout(r, o.slow)); return o.version === undefined ? content?.version ?? null : o.version; }, read: async () => { if (o.fail === 'read') throw new Error('cut off'); return JSON.parse(JSON.stringify(content ?? null)); } };
      const cache = loader.createPackCache(undefined, { published: published.createPublished(reader, { get: async (k: string) => kept.get(k) ?? null, set: async (k: string, v: string) => { kept.set(k, v); } }, { waitMs: 60 }) });
      const r = await cache.loadResult(code), again = await cache.loadResult(code); const shows = r.fellBack ? `GENERAL (${r.fellBack})` : /DATABASE/.test(r.pack.faqDefaults.learn) ? `database copy v${r.pack.version}` : `app copy v${r.pack.version}`;
      say(`5 ${name}: ${shows}${again.pack === r.pack ? '' : ' then ANOTHER'}; kept on the phone: ${[...kept.values()].some(v => /DATABASE/.test(v)) ? 'yes' : 'no'}`); return shows;
    };
    expect(await run('offline', null, { fail: 'list' })).toMatch(/^app/); expect(await run('cut off while reading', newer(), { fail: 'read' })).toMatch(/^app/);
    expect(await run('newer and good', newer())).toMatch(/^database/); expect(await run('older', newer(() => {}, good.version - 1))).toMatch(/^app/); expect(await run('same number, other words', newer(() => {}, good.version))).toMatch(/^app/);
    expect(await run('half: no ideas', newer(p => { delete p.activities; }))).toMatch(/^app/); expect(await run('half: no month', newer(p => { p.roadmaps = []; }))).toMatch(/^app/); expect(await run('not a course', 'hello', { version: 99 })).toMatch(/^app/); expect(await run('null', null, { version: 99 })).toMatch(/^app/);
    expect(await run('another subject inside', newer(p => { p.code = 'yoga'; }))).toMatch(/^app/); expect(await run('number does not match', newer(), { version: 50 })).toMatch(/^app/); expect(await run('version 2.5', newer(() => {}, 2.5), { version: 2.5 })).toMatch(/^app/);
    expect(await run('an idea nobody watches', newer(p => { p.activities[0].supervised = false; }))).toMatch(/^app/); expect(await run('movement mark taken away and unwatched', newer(p => { p.physical = false; p.activities[0].supervised = false; }))).toMatch(/^app/);
    expect(await run('dangerous step', newer(p => { p.activities[0].steps = ['Do a slide tackle with the coach.']; p.activities[0].ageBands = ['3-5']; }))).toMatch(/^app/);
    expect(await run('kept copy damaged, offline', null, { fail: 'list', kept: '{"code":"footb' })).toMatch(/^app/); expect(await run('kept copy newer, offline', null, { fail: 'list', kept: JSON.stringify(newer()) })).toMatch(/^database/);
    expect(await run('kept copy dangerous, offline', null, { fail: 'list', kept: JSON.stringify(newer(p => { p.activities[0].supervised = false; })) })).toMatch(/^app/);
    await run('slow network (past the wait)', newer(), { slow: 200 }); await run('duplicate week ids and 200 extra ideas', newer(p => { for (let i = 0; i < 200; i++) p.activities.push({ ...copy(p.activities[0]), id: `x-${i}` }); }));
    await run('extra unknown field', newer(p => { p.colour = 'red'; p.activities[0].colour = 'red'; })); await run('week theme missing', newer(p => { delete p.roadmaps[0].weeks[0].theme; })); await run('idea without title', newer(p => { delete p.activities[0].title; })); await run('steps are numbers', newer(p => { p.sessionTemplates[0].stages[1].steps = [1, 2]; }));
    await run('objective is an object', newer(p => { p.activities[0].objective = { a: 1 }; })); await run('minutes as words', newer(p => { p.activities[0].minutes = '10'; })); await run('stage name unknown', newer(p => { p.sessionTemplates[0].stages.push({ kind: 'party', title: 'Party', weight: 1, steps: ['Coach claps.'] }); })); await run('no copy headline list', newer(p => { p.copy = {}; })); await run('no welcome kit list', newer(p => { p.welcomeKit = {}; }));
  });
});

it('6 put aside twice never returns', () => {
  let back = 0, asked = 0, once = 0; const known = !!picker.pickLesson;
  for (const code of codes) { const p = packs[code]; if (!p.activities.length) continue; const all = p.activities.map((a: Any) => a.id); const band = p.physical ? '6-8' : undefined, kit = p.physical ? KITS(p).at(-1) : undefined;
    for (const id of all.slice(0, 12)) for (const times of [2, 3, undefined, 1]) for (let d = 0; d < 120; d += 5) { asked++; const got = picker.pickItem(p, 'activities', { coachId: 'c', date: days(d), ageBand: band, equipment: kit, history: [{ id, state: 'not_relevant', date: '2026-12-01', ...(times ? { times } : {}) }] }).item?.id; if (got === id) { if (times === 1) once++; else back++; } }
    const none = picker.pickItem(p, 'activities', { coachId: 'c', date: days(1), ageBand: band, equipment: kit, history: all.map((id: string) => ({ id, state: 'not_relevant', date: '2026-12-01', times: 2 })) }).item; if (none) { back++; say('6 all put aside, still offered', code, none.id); } }
  say(`6 asked ${asked}: put aside twice came back ${back}, put aside once came back ${once}${known ? '' : ' (older picker)'}`); expect(back).toBe(0);
});

it('7 ids, ages and minutes', () => {
  let n = 0; const bad: string[] = [], lone: string[] = [];
  for (const code of codes) { const p = packs[code], byId = new Map<string, Any>(p.sessionTemplates.map((t: Any) => [t.id, t])), used = new Set<string>();
    for (const r of p.roadmaps) r.weeks.forEach((w: Any, i: number) => { for (const id of w.templateIds) { used.add(id); const t = byId.get(id); if (!t) bad.push(`${code} ${r.id} week ${i + 1}: ${id} does not exist`); else if (!r.ageBands.some((b: string) => t.ageBands.includes(b))) bad.push(`${code} ${r.id} week ${i + 1}: ${id} serves none of ${r.ageBands}`); else if (!r.ageBands.every((b: string) => t.ageBands.includes(b))) bad.push(`${code} ${r.id} week ${i + 1} "${w.theme}": ${id} (${t.ageBands}) not for all of ${r.ageBands}`); } for (const b of r.ageBands) if (!w.templateIds.some((id: string) => byId.get(id)?.ageBands.includes(b))) bad.push(`${code} ${r.id} week ${i + 1} nothing for ${b}`); });
    const spare = p.sessionTemplates.filter((t: Any) => !used.has(t.id)).map((t: Any) => t.id); if (spare.length) lone.push(`${code}: ${spare.join(' ')}`);
    const noMonth = BANDS.filter(b => p.sessionTemplates.some((t: Any) => t.ageBands.includes(b)) && !p.roadmaps.some((r: Any) => r.ageBands.includes(b))); if (noMonth.length) lone.push(`${code} has lessons but no month for ${noMonth}`);
    for (const t of p.sessionTemplates) for (let m = 20; m <= 180; m += 5) { n++; try { const one = { ...p, sessionTemplates: [t] }, plan = teach.buildPlan({ pack: one, minutes: m, ageBand: t.ageBands[0], equipment: t.equipment.length ? t.equipment : ['open floor space'] }), sum = plan.stages.reduce((a: number, s: Any) => a + s.minutes, 0); if (plan.templateId !== t.id || sum !== m || plan.stages.some((s: Any) => !Number.isInteger(s.minutes) || s.minutes < 1) || plan.stages.length !== t.stages.length) bad.push(`${code} ${t.id} ${m} min: ${plan.stages.map((s: Any) => s.minutes)}`); } catch (e) { bad.push(`${code} ${t.id} ${m} min: ${String(e).slice(0, 90)}`); } } }
  say(`7 plans timed ${n}; faults ${bad.length}`); bad.slice(0, 60).forEach(x => say('7 FAULT', x)); lone.forEach(x => say('7 note: in no month:', x));
  for (const m of [20, 60, 180]) { const p = packs[['cricket', 'craft', 'drawing'].find(c => codes.includes(c))!], plan = teach.buildPlan({ pack: p, minutes: m, ageBand: '9-12', equipment: KITS(p).at(-1) }); say(`7 ${p.code} ${m} min: ${plan.stages.map((s: Any) => `${s.kind} ${s.minutes} (${s.steps.length} steps)`).join(', ')}; names water ${/water|drink/i.test(plan.stages.flatMap((s: Any) => s.steps).join(' '))}`); }
});

describe('9 the database', () => {
  let inside = false, db: Any; const ids = [1, 2, 3].map(n => `00000000-0000-0000-0000-00000000000${n}`), [admin, coach, unverified] = ids, file = (f: string) => readFileSync(`${TREE}/${f}`, 'utf8');
  const q = async (sql: string, a: unknown[] = []) => { try { return { rows: (await db.query(sql, a)).rows as Any[], error: '', message: '' }; } catch (e: Any) { return { rows: [] as Any[], error: String(e.code), message: String(e.message) }; } };
  const as = async (u: string | null) => { await db.exec('reset role'); await db.exec(u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); }, owner = () => db.exec('reset role; reset request.jwt.claim.sub;');
  // Since abe3f303 Publish belongs to a signed-in administrator, with the name of the reader and the mark of the list that was read.
  const publish = async (code: string, reader = 'Asha Rao', mark?: string) => { if (!inside) await db.exec('begin'); await db.exec('savepoint pub'); await as(admin); const m = mark ?? (await q('select public.library_course_review($1) v', [`course:${code}`])).rows[0]?.v?.mark ?? null, x = await q('select public.library_course_publish($1, $2, $3, $4) v', [`course:${code}`, reader, m, 'x']); if (x.error) await db.exec('rollback to savepoint pub'); await owner(); if (!inside) await db.exec('commit'); return x; };
  const row = (p: Any) => (danger ? seed.courseRow(p, safety.SAFETY_RULES, safety.SATISFIES, danger.DANGERS, safety.COMPANION_KIT, danger.RULES_VERSION) : seed.courseRow(p, safety.SAFETY_RULES, safety.SATISFIES));
  /* Changed words need a higher number, or the load itself refuses them and nothing is learned about the check. */ const load = (p: Any) => db.exec(seed.sqlOf(row({ ...p, version: Math.max(p.version, 90) }))), problems = async (code: string): Promise<string[]> => (await q('select coach_private.library_course_problems($1) p', [`course:${code}`])).rows[0].p;
  const aside = async (f: () => Promise<void>) => { await owner(); await db.exec('begin'); inside = true; try { await f(); } finally { inside = false; await db.exec('rollback'); await owner(); } };
  beforeAll(async () => {
    db = await (await use('tests/support/supabaseDatabase.ts')).supabaseDatabase(); await owner();
    for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612131800_coach_persona', '202612141820_session_plans', '202612141870_pack_codes_skating_martial_arts', '202612160109_coach_persona_language', '202612160700_coach_persona_teaching_fields', '202612181000_coach_persona_profile_saved', '202612231000_content_library', '202612231100_copy_admin', '202612233000_v6_course_library', '202612233010_v6_course_codes', '202612233000_v6_course_library', '202612233010_v6_course_codes', '202612254200_v6_course_do_not', '202612254430_v6_course_care']) await db.exec(file(`supabase/candidates/${f}.sql`));
    for (const [u, ok] of [[admin, true], [coach, true], [unverified, false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [u, `${u.slice(-1)}@example.test`]); await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [admin, unverified]);
  });
  afterAll(async () => { await db?.close(); });
  it('load, second run, publish', async () => {
    const files = readdirSync(`${TREE}/supabase/course-seed`).sort(), first: number[] = [], again: number[] = []; for (const to of [first, again]) for (const f of files) to.push(Number((await db.exec(file(`supabase/course-seed/${f}`)))[0].rows[0].changed));
    say(`9 files ${files.length}; first run changed ${first.reduce((a, b) => a + b, 0)} rows (min ${Math.min(...first)}), second run ${again.reduce((a, b) => a + b, 0)}`); expect(again.every(n => n === 0)).toBe(true);
    let ok = 0; for (const c of codes) { const p = await problems(c); if (p.length) say(`9 ${c} refused by the database: ${p.slice(0, 3).join(' | ')}`); const r = await publish(c); if (r.rows[0]?.v) ok++; else say(`9 ${c} not published ${r.message}`); const same = JSON.stringify((await q(`select content from public.library_course_release where course_id=$1`, [`course:${c}`])).rows[0]?.content && loader.parseCourse(c, (await q(`select content from public.library_course_release where course_id=$1`, [`course:${c}`])).rows[0].content) ? 1 : 0); if (same !== '1') say(`9 ${c}: the phone would refuse the published copy`); }
    say(`9 published ${ok} of ${codes.length}`);
  });
  it('who may read and write', async () => {
    const tables = ['library_course', 'library_course_item', 'library_course_rule', 'library_course_release'], fns = [`library_course_list()`, `library_course_get('course:chess')`, `library_course_save('course:chess','x','{}',now())`, `library_course_item_save('course:chess','tips','x-1','{"id":"x-1","title":"a","text":"b"}',1,null)`, `library_course_item_remove('course:chess','tips','x-1',now())`, `library_course_check('course:chess')`, `library_course_review('course:chess')`, `library_course_publish('course:chess','Asha Rao','x','')`, `library_course_history('course:chess')`];
    for (const [who, u] of [['guest', null], ['coach', coach], ['admin not verified', unverified], ['admin', admin]] as const) { await as(u); const out: string[] = [];
      for (const t of tables) { const read = await q(`select course_id from public.${t} limit 1`.replace('course_id from public.library_course ', 'id from public.library_course ')), wr = [await q(`delete from public.${t}`), await q(`update public.${t} set ${t === 'library_course' ? 'label' : t === 'library_course_release' ? 'note' : 'course_id'} = 'x'`)]; out.push(`${t}: read ${read.error || `yes (${read.rows.length})`}, write ${wr.map(w => w.error || 'YES').join('/')}`); }
      const priv = await q(`select published_by, note from public.library_course_release`); const f: string[] = []; for (const x of fns) f.push(`${x.split('(')[0].replace('library_course_', '')} ${(await q(`select public.${x}`)).error || 'yes'}`); const inner: string[] = []; for (const x of [`library_course_load('{}')`, `library_course_mark('{}')`, `library_course_problems('course:chess')`, `library_course_content('course:chess')`]) inner.push((await q(`select coach_private.${x}`)).error || 'YES');
      say(`9 ${who}: ${out.join('; ')}; who published and note: ${priv.error || 'YES'}; functions: ${f.join(', ')}; inner functions: ${inner.join(', ')}`); }
  });
  it('Publish needs a reader and the mark of what was read; older files, changed content and changed rules are refused', async () => {
    const c = 'chess', p = packs[c], tryLoad = async (x: Any, rules?: (r: Any) => void) => { try { const y = row(x); rules?.(y); return `changed ${(await db.exec(seed.sqlOf(y)))[0].rows[0].changed}`; } catch (e: Any) { return `${e.code} ${String(e.message).slice(0, 110)}`; } };
    for (const [what, reader, mark] of [['no name', '', undefined], ['digits for a name', '12345', undefined], ['no mark', 'Asha Rao', ''], ['a wrong mark', 'Asha Rao', 'abc']] as const) await aside(async () => { const x = JSON.parse(JSON.stringify(p)); x.version = 90; x.label = 'Chess two'; await load(x); const r = await publish(c, reader, mark); say(`9 publish with ${what}: ${r.error} ${r.message.slice(0, 90)}`); expect(r.error).not.toBe(''); });
    await aside(async () => { const x = JSON.parse(JSON.stringify(p)); x.version = 90; x.label = 'Chess two'; await load(x); await as(admin); const old = (await q('select public.library_course_review($1) v', [`course:${c}`])).rows[0].v.mark; await owner(); x.version = 91; x.activities[0].steps[0] = 'Set the board with a light square on the right.'; await load(x); const r = await publish(c, 'Asha Rao', old); say(`9 publish after a change that was not read: ${r.error}`); expect(r.error).not.toBe(''); });
    await aside(async () => { const x = JSON.parse(JSON.stringify(p)); x.version = 90; await load(x); say(`9 older file: ${await tryLoad(p)}`); });
    await aside(async () => { const x = JSON.parse(JSON.stringify(p)); x.activities[0].steps[0] = 'Other words.'; say(`9 same number, other words: ${await tryLoad(x)}`); });
    await aside(async () => { say(`9 rules taken out, same rules number: ${await tryLoad(p, y => { y.rules = []; })}`); });
    await aside(async () => { say(`9 rules number lower: ${await tryLoad(p, y => { y.rulesVersion = Number(y.rulesVersion) - 1; })}`); });
  });
  it('hostile lines and missing tags, and Publish', async () => {
    let differ = 0, caught = 0, slips = 0, wrong = 0; const no: string[] = [];
    for (const l of usable()) await aside(async () => { const p = withLine(l.course, l.slot, l.text), app = newErrors(l.course, p).length > 0; let inDb: boolean; try { await load(p); inDb = (await problems(l.course)).length > 0; } catch { inDb = true; } if (l.danger) { if (inDb) caught++; else slips++; } else if (inDb) wrong++; if (app !== inDb) { differ++; no.push(`${l.course} ${l.slot} app ${app ? 'refuses' : 'passes'}, database ${inDb ? 'refuses' : 'passes'}: ${l.text}`); } });
    say(`9 lines in the database: dangerous caught ${caught}, through ${slips}, harmless refused ${wrong}; app and database differ ${differ}`); no.forEach(x => say('9 DIFFER', x));
    for (const [list, what, f] of REMOVE) { const through: string[] = []; for (const c of codes) if (packs[c][list].length) await aside(async () => { try { await load(broken(c, list, f)); if (!(await problems(c)).length) through.push(c); } catch { /* the load itself refused */ } }); say(`9 database: ${list} ${what}: let through in ${through.length}: ${through.join(' ') || 'none'}`); }
    await aside(async () => { const p = broken(codes[1], 'activities', x => { x.ageBands = []; }); p.version = 90; await load(p); const r = await publish(codes[1]); say(`9 publishing a failing course: ${r.error} ${r.message.slice(0, 120)}`); expect(r.error).toBe('22023'); });
  });
});
