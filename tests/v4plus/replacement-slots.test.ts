// Scheduling (module 4) requirement 4.07: replacement suggestions. Pure; nothing is created. Fictional fixtures only.
import { describe, expect, it } from 'vitest';
import { replacementSlots, REPLACEMENT_LABEL } from '../../src/classes/replacementSlots';
import { ananya, batch, NOW, session, TZ } from './fixtures';

const input = { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ };
const wed = ananya.sessions.find(s => s.batch_id === 'a1' && s.starts_at === '2026-12-16T10:30:00.000Z')!;

describe('4.07 replacement suggestions', () => {
  it('up to 3 free slots in the same week at the same time, nearest day first, labelled "for your approval"', () => {
    const r = replacementSlots(input, wed.id);
    expect(r.map(s => s.label)).toEqual(['Tuesday, 15 Dec · 16:00–17:00', 'Thursday, 17 Dec · 16:00–17:00', 'Saturday, 19 Dec · 16:00–17:00']);
    expect(r.every(s => s.note === REPLACEMENT_LABEL)).toBe(true);
    expect(REPLACEMENT_LABEL).toBe('for your approval');
    expect(r[0]).toMatchObject({ batchId: 'a1', date: '2026-12-15', from: '16:00', to: '17:00', starts_at: '2026-12-15T10:30:00.000Z', ends_at: '2026-12-15T11:30:00.000Z' });
  });
  it('skips days with a class at that time (any batch), holidays and times already past', () => {
    const extra = [...ananya.sessions, session('a2', '2026-12-15', '16:30', 30)];
    const r = replacementSlots({ ...input, sessions: extra, holidays: [{ on_date: '2026-12-17', name: 'Fictional holiday' }] }, wed.id);
    expect(r.map(s => s.date)).toEqual(['2026-12-19', '2026-12-20']);
    const lateNow = new Date('2026-12-18T00:00:00Z');
    expect(replacementSlots({ ...input, now: lateNow }, wed.id).map(s => s.date)).toEqual(['2026-12-19', '2026-12-20']);
  });
  it('a late slot that runs past midnight into a holiday is not offered (QA on #465)', () => {
    const late = session('a1', '2026-12-16', '23:30', 60);
    const r = replacementSlots({ ...input, sessions: [...ananya.sessions, late], holidays: [{ on_date: '2026-12-16', name: 'Fictional holiday' }] }, late.id);
    expect(r.map(x => x.date)).toEqual(['2026-12-17', '2026-12-14', '2026-12-18']);
    expect(r.every(x => x.date !== '2026-12-15')).toBe(true); // Tue 23:30–Wed 00:30 ends on the holiday
  });
  it('ignores archived batches and cancelled classes when looking for clashes', () => {
    const b = [...ananya.batches, batch('old', 'Old batch', '2026-12-01T00:00:00Z')];
    const s = [...ananya.sessions, session('old', '2026-12-15', '16:00'), { ...session('a3', '2026-12-17', '16:00'), status: 'cancelled' as const }];
    expect(replacementSlots({ ...input, batches: b, sessions: s }, wed.id)[0].date).toBe('2026-12-15');
    expect(replacementSlots({ ...input, batches: b, sessions: s }, wed.id)[1].date).toBe('2026-12-17');
  });
  it('a slot starting exactly now is not offered (P147 mutation <= vs <)', () => {
    const r = replacementSlots({ ...input, now: new Date('2026-12-15T10:30:00.000Z') }, wed.id); // Tue 15 Dec 16:00 IST
    expect(r[0].date).toBe('2026-12-17');
  });
  it('a class with no length gets no slots (P147 LOW)', () => {
    const zero = { ...wed, id: 'zero', ends_at: wed.starts_at };
    expect(replacementSlots({ ...input, sessions: [...ananya.sessions, zero] }, 'zero')).toEqual([]);
  });
  it('unknown session: no suggestions; input untouched', () => {
    const before = JSON.stringify(input.sessions);
    expect(replacementSlots(input, 'missing')).toEqual([]);
    replacementSlots(input, wed.id);
    expect(JSON.stringify(input.sessions)).toBe(before);
  });
});
