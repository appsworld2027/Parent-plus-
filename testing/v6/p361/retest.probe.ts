// P361 retest of 15163 (deleting by people who are no staff) and 15159, 15160 (AI). The database part on v6.6/database 6e97f31b6.
import { it } from 'vitest';
import { academy, admin, coach, gone, id, other, owner, parent, parent2, rival } from '../../../tests/v66-database';
import { capture, world } from './kit';
it('15163', async () => {
  const { w, say, eq, block, end } = await world('b-retest.txt'); const n = async () => (await w.rows<any>('select count(*)::int n from coach_private.kept_requests'))[0].n;
  await block('B06', 'delete', async () => { await w.as(coach); await capture(w, id(1), { mode: 'text' }); const was = await n();
    for (const [who, u] of [['parent', parent], ['other parent', parent2], ['removed coach', gone], ['nobody', null]] as const) for (const f of ['capture', 'class_review']) { const k = `p_${f === 'capture' ? 'capture' : 'review'}`; await w.as(u); const a = await w.fn(`delete_${f}`, { [k]: id(1) }), b = await w.fn(`delete_${f}`, { [k]: id(98000) }), c = await w.fn(`delete_${f}`, { [k]: null }); say('B06', [a, b, c].every(x => /^42501/.test(String(x))) && a === b, `${who}, delete_${f}: known, unknown, empty id`, [a, b, c]); }
    eq('B06', 'no row was left', await n(), was); await w.as(coach); say('B06', typeof (await w.fn('delete_capture', { p_capture: id(500) })) === 'object', 'the coach may delete ahead of a late save'); say('B06', String(await capture(w, id(500), { mode: 'text' })) === 'P0409:deleted', 'and the late save is refused'); say('B06', typeof (await w.fn('delete_capture', { p_capture: id(1) })) === 'object', 'own recording deleted'); for (const u of [owner, admin, other, rival]) { await w.as(u); say('B06', /^42501/.test(String(await w.fn('delete_capture', { p_capture: id(1) }))), `${u.slice(-1)} on the coach\u2019s id`); } void academy; });
  await end();
});
