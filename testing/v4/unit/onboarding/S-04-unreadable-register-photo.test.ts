// S-04 (CP-C3): an unreadable register photo never produces guessed fields; a blank age stays blank; rows are saved only after review.
// Oracle: 05-scenarios.md S-04, REQUIREMENTS 3.2-F3 ("Coach reviews every row before saving; nothing is auto-merged"),
// prototype v4 views import / scan / badscan.
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { importPayload, namesFromLines, parseScan, validateReview, type ReviewStudent } from '../../../../src/onboarding/model';
import { photoLimit, photoType } from '../../../../src/photos/model';
import type { Roster } from '../../../../src/roster/model';

const roster: Roster = { students: [{ id: 'ex-1', name: 'Ria', age_years: 5, archived_at: null }], batches: [], contacts: [], enrolments: [] };
const row = (o: Partial<ReviewStudent> = {}): ReviewStudent => ({ key: 'k', id: 'n1', name: 'Meher', age: '5', guardian: '', email: '', phone: '', proficiency: 'unassessed', warnings: [], mode: 'new', selected: true, ...o });
const bytes = (head: number[], length: number) => { const b = new Uint8Array(length); b.set(head); return b; };

describe('S-04 unreadable register photo: nothing guessed, names can be typed, blank age stays blank', () => {
  it('S-04 T1 an unreadable photo (no students, no lines) yields zero rows and zero invented names', () => {
    const r = parseScan({ students: [], warnings: ['Photo is blurred'], rawLines: [] });
    expect(r.students).toEqual([]); expect(r.rawLines).toEqual([]); expect(r.warnings).toEqual(['Photo is blurred']);
    expect(namesFromLines(r.rawLines)).toEqual([]);
  });

  it('S-04 T2 headings, numbers and guardian words in noisy lines are not turned into child names', () => {
    expect(namesFromLines(['Student Name', 'Age', '9876543210', 'Phone', '1.', '  ']).map(s => s.name)).toEqual([]);
    expect(namesFromLines(['1. Meher', '2) Yuvan']).map(s => s.name)).toEqual(['Meher', 'Yuvan']);
  });

  it('S-04 T3 a blank, missing, malformed or fractional age stays blank (empty string), never 0', () => {
    const r = parseScan({ students: [{ name: 'Yuvan', age: null }, { name: 'Pari' }, { name: 'Zoya', age: '' }, { name: 'Kabir', age: '   ' }, { name: 'Dev', age: 5.5 }, { name: 'Neel', age: 'five' }, { name: 'Tara', age: 6 }] });
    expect(r.students.map(s => s.age)).toEqual(['', '', '', '', '', '', '6']);
    for (const s of namesFromLines(['Yuvan'])) expect(s.age).toBe('');
  });

  it('S-04 T4 the payload for a blank age is null (not 0, not "0") and names keep Indian scripts', () => {
    const p = importPayload([row({ name: 'रिया', age: '' })])[0] as any;
    expect(p.age).toBeNull(); expect(p.name).toBe('रिया');
  });

  it('S-04 T5 nothing is saved until the coach checks the rows: nothing selected is refused, unselected rows never reach the payload', () => {
    expect(validateReview([row({ selected: false })], roster)).toBe('Select at least one student.');
    expect(validateReview([], roster)).toBe('Select at least one student.');
    expect(importPayload([row({ selected: false, name: 'Skipped' }), row({ id: 'n2', name: 'Kept' })]).map((x: any) => x.name)).toEqual(['Kept']);
  });

  it('S-04 T6 a name matching an existing child is refused until the coach chooses (existing or skip); it is never auto-merged', () => {
    expect(validateReview([row({ name: ' ria ' })], roster)).toBe('A matching name exists. Choose the existing student, correct the name, or skip this row.');
    expect(validateReview([row({ name: 'ria', selected: false }), row({ id: 'n2', name: 'Meher' })], roster)).toBeNull();
  });

  it('S-04 T7 file limit: 5 MB exactly is accepted, one byte more and an empty file are refused with the same message', () => {
    const jpg = [255, 216, 255];
    expect(photoType(bytes(jpg, photoLimit))).toEqual({ mime: 'image/jpeg', extension: 'jpg' });
    expect(() => photoType(bytes(jpg, photoLimit + 1))).toThrow('Choose a photo up to 5 MB.');
    expect(() => photoType(new Uint8Array(0))).toThrow('Choose a photo up to 5 MB.');
  });

  it('S-04 T8 a non-image (PDF, GIF, a renamed text file) is refused; JPEG, PNG and WebP are accepted by content, not by file name', () => {
    for (const head of [[0x25, 0x50, 0x44, 0x46], [0x47, 0x49, 0x46, 0x38], [0x68, 0x69]]) expect(() => photoType(bytes(head, 200))).toThrow('Choose a JPEG, PNG or WebP photo.');
    expect(photoType(bytes([137, 80, 78, 71, 13, 10, 26, 10], 50)).mime).toBe('image/png');
    const webp = bytes([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80], 40); expect(photoType(webp).mime).toBe('image/webp');
  });

  it('S-04 T9 a response with more than 50 rows is refused instead of being cut or guessed', () => {
    expect(() => parseScan({ students: Array(51).fill({ name: 'A' }) })).toThrow('Scan up to 50 students per photo.');
    expect(parseScan({ students: Array(50).fill({ name: 'A' }) }).students).toHaveLength(50);
  });

  blocked('P41', 'S-04 T10 the unreadable-photo message says what happened and what to do: "The photo could not be read. No fields were guessed. Retake it or type the names."', () => {
    const screen = readText('src/onboarding/ScanRosterScreen.tsx');
    expect(screen).toContain('The photo could not be read. No fields were guessed. Retake it or type the names.');
  }, 'V6');

  blocked('P41', 'S-04 T11 the import screen offers "Type names instead" next to the photo options', () => {
    expect(readText('src/onboarding/ScanRosterScreen.tsx')).toContain('Type names instead');
  }, 'V6');
});
