import { describe, expect, it } from 'vitest';
import { QUICK_TAPS, MAX_UPDATE, MAX_NOTICE, tapNote, noticeCandidates, templateUpdate, validateUpdate, shareLink, draftUpdate, saveTapNotes, type ClassFacts } from '../src/classshare/plan';

const facts: ClassFacts = { academy: 'Fictional Art Studio', className: 'Fictional Clay Class', date: '2026-12-05', presentCount: 4, topic: 'we rolled clay snakes' };
const roster = [{ id: 'a', name: 'Fictional Ria' }, { id: 'b', name: 'Fictional Dev' }, { id: 'c', name: 'Fictional Mina' }, { id: 'd', name: 'Fictional Sam' }, { id: 'e', name: 'Fictional Zoe' }];
const names = roster.map(r => r.name);

describe('class share rules (slice C)', () => {
  it('CS-01 chips are fixed and short; tapNote joins known ids in order, ignores unknown and duplicates', () => {
    expect(QUICK_TAPS.length).toBeGreaterThanOrEqual(4); expect(QUICK_TAPS.every(t => t.label.length <= 24 && t.text.length <= 60)).toBe(true);
    expect(tapNote([])).toBe(''); expect(tapNote(['nope'])).toBe('');
    const [x, y] = QUICK_TAPS; expect(tapNote([y.id, x.id, x.id, 'nope'])).toBe(`${x.text} ${y.text}`);
  });
  it('CS-02 notice candidates: only present/late, spotlight order, max 3, absent never offered', () => {
    const marks = { a: 'present', b: 'late', c: 'absent', d: 'present', e: 'present' } as const;
    const last = new Map([['a', '2026-11-01T10:00:00Z'], ['b', '2026-10-01T10:00:00Z'], ['d', '2026-11-20T10:00:00Z']]);
    const rows = noticeCandidates(roster, marks, last, 'Asia/Kolkata', new Date('2026-12-05T10:00:00Z'));
    expect(rows.map(r => r.id)).toEqual(['e', 'b', 'a']); expect(MAX_NOTICE).toBe(3);
    expect(rows.some(r => r.id === 'c')).toBe(false);
  });
  it('CS-03 nobody present means nobody offered; empty roster is fine', () => {
    expect(noticeCandidates(roster, { a: 'absent' }, new Map(), 'Asia/Kolkata')).toEqual([]); expect(noticeCandidates([], {}, new Map(), 'Asia/Kolkata')).toEqual([]);
  });
  it('CS-04 the template update has class, date and a count; no child name; fits the limit', () => {
    const t = templateUpdate(facts); expect(t).toContain('Fictional Clay Class'); expect(t).toContain('4 children'); expect(t).toContain('we rolled clay snakes');
    expect(names.every(n => !t.includes(n))).toBe(true); expect(t.length).toBeLessThanOrEqual(MAX_UPDATE);
    expect(templateUpdate({ ...facts, presentCount: 1, topic: '' })).toMatch(/1 child\b/);
  });
  it('CS-05 validation: empty, 500 ok, 501 refused', () => {
    expect(validateUpdate('', names)).toMatch(/Write/); expect(validateUpdate('   ', names)).toMatch(/Write/);
    expect(validateUpdate('a'.repeat(500), names)).toBeNull(); expect(validateUpdate('a'.repeat(501), names)).toMatch(/500/);
  });
  it('CS-06 name guard: whole names, name parts of 4+ letters, case-insensitive; not inside other words', () => {
    expect(validateUpdate('Great work fictional ria today', names)).toMatch(/name/i);
    expect(validateUpdate('Well done Mina and friends', names)).toMatch(/name/i);
    expect(validateUpdate('Sam did well', names)).toBeNull();           // 3-letter part is not matched alone
    expect(validateUpdate('Fictional Samuel? no', names)).toBeNull();   // "Sam" is not a whole word here; "Fictional" is shared, handled below
  });
  it('CS-07 shared surname/prefix words never block a class update that names no child', () => {
    expect(validateUpdate('Fictional Clay Class: we made pots', names)).toBeNull();
  });
  it('CS-08 share link is wa.me with no number and encoded text; refused when invalid', () => {
    const link = shareLink('Hello & <b>bye</b> 100%')!; expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(link).not.toContain('<'); expect(decodeURIComponent(link.split('text=')[1])).toBe('Hello & <b>bye</b> 100%');
    expect(shareLink('')).toBeNull(); expect(shareLink('a'.repeat(501))).toBeNull();
  });
  it('CS-09 drafter result is used; a failing or empty drafter leaves a manual path, never throws', async () => {
    expect(await draftUpdate(facts, async () => 'Drafted text')).toEqual({ text: 'Drafted text', source: 'draft', message: '' });
    const failed = await draftUpdate(facts, async () => { throw new Error('down'); }); expect(failed.source).toBe('manual'); expect(failed.text).toBe(''); expect(failed.message).toMatch(/type your own/i);
    expect((await draftUpdate(facts, async () => '  ')).source).toBe('manual');
  });
  it('CS-10 a drafter that names a child is not trusted: text is kept but validation refuses to share', async () => {
    const out = await draftUpdate(facts, async () => 'Fictional Ria was brilliant', names); expect(validateUpdate(out.text, names)).toMatch(/name/i);
  });
  it('CS-11 saveTapNotes: children without taps are skipped; one failure keeps only that child; retry does not repeat saved', async () => {
    const calls: string[] = []; let fail = true;
    const save = async (id: string, student: string, note: string) => { calls.push(`${student}:${note}`); if (student === 'b' && fail) throw new Error('x'); };
    const rows = [{ student: 'a', observation: 'o1', taps: ['joined'] }, { student: 'b', observation: 'o2', taps: ['new'] }, { student: 'c', observation: 'o3', taps: [] }];
    const first = await saveTapNotes(rows, save); expect(first.saved).toEqual(['a']); expect(first.failed).toEqual(['b']);
    fail = false; calls.length = 0;
    const second = await saveTapNotes(rows.filter(r => first.failed.includes(r.student)), save); expect(second.failed).toEqual([]); expect(calls).toHaveLength(1);
  });
});
