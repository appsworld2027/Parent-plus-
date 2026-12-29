// New students and the coach's own plan in the outbox (QA-DEF-13304): once, never over somebody else's work, never kept for someone who may not save them.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createStudentsSender, studentsItem, type StudentsData } from '../src/v6/outbox/students';
import { createPlanSender, planItem, type PlanData } from '../src/v6/outbox/plan';
import type { Item, NewItem } from '../src/v6/outbox/outbox';

const refused = (code: string) => Object.assign(new Error('x'), { code });
const item = <D,>(i: NewItem<D>, more: Partial<Item<D>> = {}): Item<D> => ({ ...i, id: 'i', at: 0, tried: false, before: [], ...more });
const kids = [{ id: 'k1', name: 'Aarav' }, { id: 'k2', name: 'Mira' }, { id: 'k3', name: 'Mira' }];
function school(says: (name: string, id: string) => unknown = () => null) {
  const have = new Map<string, string>(), calls: string[] = [];
  return { have, calls, send: createStudentsSender({ save: async (_a, k) => { calls.push(k.id); const no = says(k.name, k.id); if (no) throw no; have.set(k.id, k.name); }, have: async (_a, ids) => { calls.push('look'); return ids.filter(i => have.has(i)); } }) };
}
const add = (more = {}) => item(studentsItem({ owner: 'u1', academy: 'a1', kids, batch: 'b1' }), more);

it('saves every child, two of one name too, without looking first', async () => { const s = school(); await s.send(add()); expect(s.calls).toEqual(['k1', 'k2', 'k3']); });
it('two taps with different names are two items', () => { expect(studentsItem({ owner: 'u1', academy: 'a1', kids, batch: null }).key).not.toBe(studentsItem({ owner: 'u1', academy: 'a1', kids: [{ id: 'k9', name: 'Om' }], batch: null }).key); });
it('tried before: a child who did arrive is left alone, also when renamed or given a parent since', async () => { const s = school(); s.have.set('k1', 'Aarav Kumar'); await s.send(add({ tried: true })); expect(s.calls).toEqual(['look', 'k2', 'k3']); expect(s.have.get('k1')).toBe('Aarav Kumar'); });
it('the connection goes halfway: thrown as it is, so the rest waits', async () => { const s = school(n => n === 'Mira' && new Error('Failed to fetch')); await expect(s.send(add())).rejects.toThrow('Failed to fetch'); expect(s.calls).toEqual(['k1', 'k2']); });
it('one name is refused: the others are saved, and only that one comes back', async () => { const s = school((_, id) => id === 'k2' && refused('22023')); await expect(s.send(add())).rejects.toMatchObject({ code: '22023', left: { kids: [kids[1]], batch: 'b1' } }); expect([...s.have.keys()]).toEqual(['k1', 'k3']); });
it('someone who may not add students: no name stays on the phone', async () => { const s = school(() => refused('42501')); await expect(s.send(add())).rejects.toMatchObject({ code: '42501', left: { kids: [] } }); });

const plan = (own: string) => ({ pack: 'drawing', stages: [{ title: 'Warm-up' }], own }) as unknown as PlanData['plan'];
function book(saved: { version: number; plan: unknown } | null) {
  const s = { saved }, calls: number[] = [];
  return { s, calls, send: createPlanSender({ read: async () => s.saved as never, save: async d => { calls.push(1); s.saved = { version: (s.saved?.version ?? 0) + 1, plan: d.plan }; return true; } }) };
}
const write = (own: string, base: number, before: string[] = []) => { const i = planItem({ owner: 'u1', academy: 'a1', session: 's1', batch: 'b1', plan: plan(own), base }); return item(i, { before: before.map(o => ({ ...i.data, plan: plan(o) })) }); };
it('a plan is saved over the version the coach was looking at', async () => { const b = book({ version: 2, plan: plan('old') }); await b.send(write('new', 2)); expect(b.s.saved).toMatchObject({ version: 3, plan: { own: 'new' } }); const none = book(null); await none.send(write('first', 0)); expect(none.s.saved?.version).toBe(1); });
it('its answer was lost: not written twice, whatever order the database gives the fields back in', async () => { const b = book({ version: 3, plan: { own: 'new', stages: [{ title: 'Warm-up' }], pack: 'drawing' } }); await b.send(write('new', 2)); expect(b.calls).toEqual([]); });
it('our own earlier words arrived: the newer ones go over them', async () => { const b = book({ version: 3, plan: plan('middle') }); await b.send(write('new', 2, ['middle'])); expect(b.s.saved).toMatchObject({ version: 4, plan: { own: 'new' } }); });
/** Another phone saves `theirs` between our look and our write, the first `times` times. The database takes our write only over the version it names. */
function crossed(start: { version: number; plan: unknown } | null, theirs: unknown, times = 1) {
  const s = { saved: start }, asked: number[] = []; let left = times;
  return { s, asked, send: createPlanSender({ read: async () => s.saved as never, save: async (d, over) => { asked.push(over); if (left-- > 0) s.saved = { version: (s.saved?.version ?? 0) + 1, plan: theirs }; if ((s.saved?.version ?? 0) !== over) return false; s.saved = { version: over + 1, plan: d.plan }; return true; } }) };
}
it.each([[{ version: 2, plan: plan('old') }, 2], [null, 0]])('saved on another phone in the very moment between our look and our write: refused, and that plan stays', async (start, base) => { const b = crossed(start, plan('other phone')); await expect(b.send(write('new', base))).rejects.toMatchObject({ code: 'P0409' }); expect(b.s.saved).toMatchObject({ plan: { own: 'other phone' } }); });
it('in that moment the app itself kept the lesson of a class that begins: our words go beside it', async () => { const b = crossed(null, { pack: 'drawing', stages: [{ title: 'Warm-up' }] }); await b.send(write('Paint a tree', 0)); expect(b.asked).toEqual([0, 1]); expect(b.s.saved).toMatchObject({ version: 2, plan: { own: 'Paint a tree' } }); });
it('a plan that changes without end is refused, not tried for ever', async () => { const b = crossed({ version: 2, plan: plan('middle') }, plan('middle'), 99); await expect(b.send(write('new', 2, ['middle']))).rejects.toMatchObject({ code: 'P0409' }); expect(b.asked.length).toBeLessThan(5); });
it('changed on another phone meanwhile: refused, and that plan stays', async () => { const b = book({ version: 3, plan: plan('other phone') }); await expect(b.send(write('new', 2))).rejects.toMatchObject({ code: 'P0409' }); expect(b.s.saved).toMatchObject({ plan: { own: 'other phone' } }); });
it('the class began while the coach was typing: the lesson the app kept by itself is no other phone\'s work, so the words go in (review of #842)', async () => {
  const kept = { pack: 'drawing', stages: [{ title: 'Warm-up' }] }, b = book({ version: 1, plan: kept }); await b.send(write('Paint a tree', 0)); expect(b.s.saved).toMatchObject({ version: 2, plan: { own: 'Paint a tree' } });
  for (const there of [{ ...kept, own: 'other phone' }, { ...kept, stages: [{ title: 'Another lesson' }] }, { ...kept, stages: [{ title: 'Warm-up' }, { title: 'An added idea' }] }]) { const o = book({ version: 1, plan: there }); await expect(o.send(write('Paint a tree', 0))).rejects.toMatchObject({ code: 'P0409' }); expect(o.s.saved?.plan).toBe(there); }
  const cleared = book({ version: 3, plan: kept }); await expect(cleared.send(write('Paint a tree', 2))).rejects.toMatchObject({ code: 'P0409' });
});
it('words kept without a lesson go beside the one the app kept when the class began, and are not written twice (QA-DEF-15088)', async () => {
  const kept = { pack: 'drawing', templateId: 't1', stages: [{ title: 'Warm-up' }] }, words = (own: string) => { const i = write(own, 0); return { ...i, data: { ...i.data, plan: { pack: 'drawing', templateId: '', stages: [], own } as unknown as PlanData['plan'] } }; };
  const b = book({ version: 1, plan: kept }); await b.send(words('Paint a tree')); expect(b.s.saved).toEqual({ version: 2, plan: { ...kept, own: 'Paint a tree' } }); await b.send(words('Paint a tree')); expect(b.calls).toHaveLength(1);
  const o = book({ version: 1, plan: { ...kept, own: 'other phone' } }); await expect(o.send(words('Paint a tree'))).rejects.toMatchObject({ code: 'P0409' }); expect(o.calls).toEqual([]);
});
it('words alone over words alone: the lesson the app put beside them meanwhile, as the same version, stays (QA-DEF-15088)', async () => {
  const there = { pack: 'drawing', templateId: 't1', stages: [{ title: 'Warm-up' }], own: 'One' }, i = write('Two', 1), words = { ...i, data: { ...i.data, plan: { pack: 'drawing', templateId: '', stages: [], own: 'Two' } as unknown as PlanData['plan'] } };
  const b = book({ version: 1, plan: there }); await b.send(words); expect(b.s.saved).toEqual({ version: 2, plan: { ...there, own: 'Two' } });
  const o = book({ version: 2, plan: there }); await expect(o.send(words)).rejects.toMatchObject({ code: 'P0409' }); expect(o.s.saved?.plan).toBe(there);
});
it('nothing here can reach a parent or touch money: the kinds are fixed, and no such request is named in this folder', () => {
  const code = readdirSync('src/v6/outbox').filter(f => /\.tsx?$/.test(f)).map(f => readFileSync(`src/v6/outbox/${f}`, 'utf8')).join('\n');
  expect(code.match(/senders: \{[^}]*\}\) as Sender, students: [^\n]*/)?.[0].match(/(\w+): create\w+Sender/g)?.map(x => x.split(':')[0])).toEqual(['attendance', 'students', 'plan', 'review' /* V6.6: the coach's own notes of a class; no parent reads them */, 'capture' /* V6.6: the coach's own recordings, words only */]);
  expect(code).not.toMatch(/send_batch|announce|queue_parent|save_observation|cancel_class|cancelClass|move_class|fee_|payment|notifyFamilies|sendApproved|sendToFamilies/i);
});
