// P297: the lesson order of every sport course on random class plans (QA-DEF-14017, 14018, 14022). About a minute: npx vitest run -c testing/v6/w7/order.vitest.mts
// 1 to 7 classes a week, every age and unknown, all kit, none said, some refused, random classes cancelled, the course approved never or on any of nine days. The same plans each run (a fixed seed). Fictional data only.
import { expect, it } from 'vitest';
import { BUILDS_ON, FIRST_LESSONS, loadPack, type AgeBand } from '../../../src/curriculum';
import { monthOffered } from '../../../src/v6/classes/course';
import { batchFacts, classFacts, ideaOf, planOf, type FactRows } from '../../../src/v6/classes/picked';

const PLANS = Number(process.env.PLANS ?? 900), DAY = 86_400_000, MONDAY = Date.UTC(2026, 11, 7) / DAY, WEEK = [[0], [0, 2], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]];
const at = (d: number, time = '16:00') => new Date(`${new Date((MONDAY + d) * DAY).toISOString().slice(0, 10)}T${time}:00+05:30`).toISOString();
const dice = (seed: number) => { let x = seed; return (n: number) => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 8) % n; }; };

it.each(Object.keys(BUILDS_ON))('%s', async code => {
  const pack = await loadPack(code as never), rnd = dice(77), title = new Map(pack.sessionTemplates.map(t => [t.id, t.title])), kit = [...new Set(['thick mats', ...pack.sessionTemplates.flatMap(t => t.equipment)])].filter(e => !/floor$|space$/.test(e)), wrong = new Map<string, string>(); let ruled = 0;
  const first = FIRST_LESSONS[code], onKit = (id: string) => !!first && !first.lessons.includes(id) && pack.sessionTemplates.find(t => t.id === id)!.equipment.includes(first.kit);
  const missing = (id: string, had: readonly string[]) => (BUILDS_ON[code][id] ?? []).filter(need => !need.some(x => had.includes(x)));
  for (let plan = 0; plan < PLANS; plan++) {
    const perWeek = 1 + rnd(7), band = [undefined, '3-5', '6-8', '9-12', '13+'][rnd(5)] as AgeBand | undefined, kitSaid = rnd(4), start = rnd(3), odds = [0, 5, 2][rnd(3)], approved = [null, 0, 2, 3, 6, 8, 9, 13, 16, 30][rnd(10)];
    const sessions = Array.from({ length: perWeek === 1 ? 12 : perWeek < 4 ? 8 : 5 }, (_, w) => WEEK[perWeek - 1].map(d => w * 7 + d)).flat().filter(d => d >= start).map(d => ({ id: `s${d}`, batch_id: 'b1', starts_at: at(d), ends_at: at(d, '17:00'), ...(odds && rnd(odds) === 0 ? { status: 'cancelled' } : {}) }));
    let rows = { timezone: 'Asia/Kolkata', academy: 'a1', batches: [{ id: 'b1', name: 'Group' }], students: [], enrolments: [], sessions, ...(band ? { ages: { b1: band } } : {}), kit: kitSaid === 0 ? [] : kit.filter(() => kitSaid === 1 || rnd(3)).map(item => ({ batch_id: 'b1', item, have: kitSaid === 1 || rnd(4) > 0 })) } as unknown as FactRows;
    const month = approved === null ? null : monthOffered(pack, batchFacts(rows, [code], 'b1', new Date(at(approved, '09:00'))));
    if (month) rows = { ...rows, months: { b1: [{ at: at(approved!, '09:00'), weeks: month.weeks.map(w => ({ name: w.theme, lessons: w.templateIds.map(id => title.get(id)!) })) }] } };
    const got = sessions.map(s => planOf(pack, classFacts(rows, [code], s), s)?.templateId ?? null), tag = `plan ${plan}: ages ${band ?? 'unknown'}, ${perWeek} a week, approved ${approved ?? 'never'}: ${sessions.map((s, i) => `${s.id.slice(1)}${'status' in s ? 'x' : ''} ${got[i]}`).join(', ')}`, say = (what: string) => { if (!wrong.has(what)) wrong.set(what, tag); };
    const had: string[] = [], owed: string[] = [];
    sessions.forEach((s, i) => {
      const id = got[i], counts = !!month && s.starts_at >= at(approved!, '09:00');
      if ('status' in s) { if (counts && id && first?.lessons.includes(id) && !had.includes(id) && !owed.includes(id)) owed.push(id); return; }
      const idea = ideaOf(pack, classFacts(rows, [code], s), 'coach', s.starts_at.slice(0, 10), [])?.id; if (idea && missing(idea, had).length) say(`idea ${idea} before ${missing(idea, had)}`);
      if (!id) return; if (BUILDS_ON[code][id]) ruled++;
      if (missing(id, had).length) say(`${id} before ${missing(id, had)}`); if (onKit(id) && !first.lessons.every(x => had.includes(x))) say(`${id} before the first lessons`);
      if (counts && owed.length && !owed.includes(id) && !(first?.lessons.includes(id) && !had.includes(id))) say(`the called-off ${owed} does not come in the next class held`);
      had.push(id); if (owed.includes(id)) owed.splice(owed.indexOf(id), 1);
    });
    month?.weeks.forEach((w, n) => { const named = pack.sessionTemplates.find(t => t.title === w.theme); if (named && !w.templateIds.includes(named.id)) say(`week ${n + 1} is named after ${named.id}, which it does not bring`); const read = month.weeks.slice(0, n + 1).flatMap(x => x.templateIds); for (const id of w.templateIds) if (missing(id, read).length) say(`parents read ${id} before ${missing(id, read)}`); });
  }
  expect(Object.fromEntries(wrong)).toEqual({}); expect(ruled, 'lessons with a rule do come').toBeGreaterThan(0);
});
