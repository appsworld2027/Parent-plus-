// QA-DEF-1910 (S-16 B5): an impossible calendar date (2026-02-30) is refused before any request, with a plain reason for the Date field.
import { describe, expect, it } from 'vitest';
import { addOwnSlot, loadOwnSlots, type OwnSlotWriter } from '../src/classes/ownSlots';
function writer(calls: unknown[]): OwnSlotWriter {
  return { from(table: string) { return { insert(row: unknown) { calls.push([table, row]); return { select() { return { single: () => Promise.resolve({ data: null, error: { code: '22008' } }) }; } }; } }; } } as unknown as OwnSlotWriter;
}
describe('QA-DEF-1910 own slot real dates', () => {
  it.each(['2026-02-30', '2026-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-12-00'])('%s is refused with "Enter a real date." and nothing is sent', async date => {
    const calls: unknown[] = [];
    expect(await addOwnSlot(writer(calls), 'a', { date, start: '18:00', end: '19:00', place: 'Fictional home visit' })).toEqual({ ok: false, reason: 'Enter a real date.', field: 'date' });
    expect(calls).toEqual([]);
  });
  it('a leap day in a leap year is a real date and is sent', async () => {
    const calls: unknown[] = [];
    await addOwnSlot(writer(calls), 'a', { date: '2028-02-29', start: '18:00', end: '19:00', place: 'Fictional home visit' });
    expect(calls).toHaveLength(1);
  });
  it('loading a week with an impossible range date fails closed without a request', async () => {
    let asked = false; const client = { from() { asked = true; throw new Error('no'); } } as never;
    expect(await loadOwnSlots(client, 'a', '2026-02-30', '2026-03-05')).toEqual({ ok: false }); expect(asked).toBe(false);
  });
});
