// Taps on a register that is not finished yet stay on the phone per class. Signing out counts them and removes every one (SO-01).
import { expect, it } from 'vitest';
import { ATTENDANCE_DRAFT_KEY } from '../src/classes/drafts';
import type { AttendanceDraft } from '../src/classes/model';
import { createClassDrafts, tapsOf } from '../src/v6/classes/classDrafts';

const disk = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } }; };
const draft = (session: string, owner = 'u1'): AttendanceDraft => ({ version: 1, owner, academy: 'a1', session, fingerprint: 'b1|x', revision: 0, marks: { k1: 'present' }, savedAt: '2026-12-21T10:30:00Z' });

it('each class keeps its own; finishing one leaves the others', async () => {
  const d = disk(), drafts = createClassDrafts(d); expect(await drafts.any('u1')).toBe(false);
  await Promise.all([drafts.save(draft('s1')), drafts.save(draft('s2'))]); expect((await drafts.read('s2'))?.marks).toEqual({ k1: 'present' }); await drafts.clear('s1'); expect(await drafts.read('s1')).toBeNull(); expect(await drafts.any('u1')).toBe(true); await drafts.clear('s2'); expect(await drafts.any('u1')).toBe(false); expect(d.m.size).toBe(0);
});
it('two quick taps: the later one stays', async () => { const drafts = createClassDrafts(disk()); void drafts.save(draft('s1')); void drafts.save({ ...draft('s1'), marks: { k1: 'absent' } }); expect((await drafts.read('s1'))?.marks).toEqual({ k1: 'absent' }); });
it('signing out removes every class, also after the app was opened again', async () => { const d = disk(); await createClassDrafts(d).save(draft('s1')); await createClassDrafts(d).save(draft('s2')); const again = createClassDrafts(d); expect(await again.any('u1')).toBe(true); await again.wipe('u1'); expect([...d.m.keys()].filter(k => k.startsWith(ATTENDANCE_DRAFT_KEY))).toEqual([]); });
it('another coach’s drafts are neither counted nor removed', async () => { const d = disk(), drafts = createClassDrafts(d); await drafts.save(draft('s1', 'u2')); expect(await drafts.any('u1')).toBe(false); await drafts.wipe('u1'); expect(await drafts.any('u2')).toBe(true); expect((await drafts.read('s1'))?.owner).toBe('u2'); });
it('a list that cannot be read counts as unsent work', async () => { const d = disk(); d.m.set(`${ATTENDANCE_DRAFT_KEY}.classes`, '{'); expect(await createClassDrafts(d).any('u1')).toBe(true); expect(await createClassDrafts({ ...d, getItem: async () => { throw new Error('locked'); } }).any('u1')).toBe(true); });
it('a damaged list is not in the way', async () => { const d = disk(); d.m.set(`${ATTENDANCE_DRAFT_KEY}.classes`, '{'); const drafts = createClassDrafts(d); await drafts.save(draft('s1')); expect(await drafts.any('u1')).toBe(true); await drafts.wipe('u1'); expect(d.m.size).toBe(0); });
it('a kept draft never goes over a mark that was saved after it (a newer correction by another coach)', () => {
  const kept = { ...draft('s1'), revision: 1, marks: { k1: 'present', k2: 'absent' } } as AttendanceDraft;
  expect(tapsOf(kept, 1, { k1: 'absent' })).toEqual({ k1: 'present', k2: 'absent' }); expect(tapsOf(kept, 2, { k1: 'absent' })).toEqual({ k2: 'absent' });
});
