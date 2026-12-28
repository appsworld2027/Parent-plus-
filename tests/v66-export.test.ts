// Coach Plus V6.6, 10-V6.6-CHANGES.md 6.8: the full backup holds class reviews, notes, My teaching and Recordings, and still works on a server that does not have those tables yet.
import { describe, expect, it } from 'vitest';
import { buildExport, EXPORT_ORDER, EXPORT_TABLES, readForExport } from '../src/account/rules';
import { CLASS_REVIEW_EXPORT } from '../src/contracts/classReview';

const NEW = Object.keys(CLASS_REVIEW_EXPORT) as (keyof typeof CLASS_REVIEW_EXPORT)[], missing = (code: string) => async () => { throw { code }; };
describe('the full backup with the tables of V6.6', () => {
  it('asks the older tables first and as before, then each new one in the order of its key', () => {
    expect(EXPORT_TABLES.slice(0, 8)).toEqual(['students', 'student_contacts', 'batches', 'enrolments', 'class_sessions', 'attendance', 'observations', 'feedback_facts']); expect(EXPORT_TABLES.slice(8)).toEqual(NEW); for (const t of NEW) expect(EXPORT_ORDER[t]).toEqual(CLASS_REVIEW_EXPORT[t]);
  });
  it.each(['42P01', 'PGRST205'])('a table that is not there yet (%s) holds nothing and does not stop the backup', async code => { for (const t of NEW) expect(await readForExport(t, missing(code))).toEqual([]); });
  it('any other failure stops it, so that a file is never quietly incomplete', async () => { for (const t of NEW) for (const code of ['42501', 'PGRST301', '57014']) await expect(readForExport(t, missing(code))).rejects.toEqual({ code }); for (const t of EXPORT_TABLES.slice(0, 7)) await expect(readForExport(t, missing('42P01'))).rejects.toBeTruthy(); });
  it('a server without them gives the same file as today: no empty new table in it', () => {
    const day = new Date('2026-12-28T05:00:00Z'), j = JSON.parse(buildExport({ students: [{ id: 's' }], class_notes: [] }, 'Fictional House', day).json); expect(Object.keys(j.tables)).toEqual(EXPORT_TABLES.slice(0, 8)); expect(Object.keys(j.counts)).toEqual(EXPORT_TABLES.slice(0, 8));
    const k = JSON.parse(buildExport({ class_notes: [{ id: 'n' }] }, 'Fictional House', day).json); expect(k.counts.class_notes).toBe(1); expect(k.tables.class_notes).toEqual([{ id: 'n' }]);
  });
});
