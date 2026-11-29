import { describe, expect, it } from 'vitest';
import { observationIdFor, QUICK_TAPS, MAX_UPDATE, MAX_NOTICE, tapNote, noticeCandidates, templateUpdate, validateUpdate, shareLink, draftUpdate, saveTapNotes, type ClassFacts } from '../src/classshare/plan';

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
  it('CS-06 name guard: whole names and name parts of 3+ letters, case-insensitive, shared first names too', () => {
    expect(validateUpdate('Great work fictional ria today', names)).toMatch(/name/i);
    expect(validateUpdate('Well done Mina and friends', names)).toMatch(/name/i);
    expect(validateUpdate('Ria did well', ['Fictional Ria', 'Fictional Dev'])).toMatch(/name/i);
    expect(validateUpdate('Aarav was great', ['Aarav Shah', 'Aarav Mehta'])).toMatch(/name/i);
    expect(validateUpdate('Samuel did well', ['Sam Rao'])).toBeNull();      // not a whole word
  });
  it('CS-07 only the exact academy/class names are exempt; a child sharing a word with them is still blocked', () => {
    const allowed = ['Fictional Art Studio', 'Fictional Clay Class'];
    expect(validateUpdate('Fictional Clay Class: we made pots', names, allowed)).toBeNull();
    expect(validateUpdate('Maya Dance: Maya did great', ['Maya Rao'], ['Maya Dance'])).toMatch(/name/i);
    expect(validateUpdate('Maya Dance: we danced', ['Maya Rao'], ['Maya Dance'])).toBeNull();
  });
  it('CS-07b hyphen, accents and decomposed Unicode do not slip through', () => {
    expect(validateUpdate('Anne Marie smiled', ['Anne-Marie Das'])).toMatch(/name/i);
    expect(validateUpdate('Jose smiled', ['José Rao'])).toMatch(/name/i);
    expect(validateUpdate('Jose\u0301 smiled', ['Jos\u00e9 Rao'])).toMatch(/name/i);
  });
  it('CS-07c names from the whole academy count, not only this class (caller passes all names)', () => {
    expect(validateUpdate('Thanks Zoe', ['Fictional Ria', 'Zoe Other Class'])).toMatch(/name/i);
  });
  it('CS-12 one observation id per child and note: reused for an identical retry, fresh when the taps changed', () => {
    const ids = new Map<string, { id: string; note: string }>(); let n = 0; const make = () => `id${++n}`;
    expect(observationIdFor(ids, 'a', 'Joined in today.', make)).toBe('id1');
    expect(observationIdFor(ids, 'a', 'Joined in today.', make)).toBe('id1');
    expect(observationIdFor(ids, 'a', 'Joined in today. Focused well.', make)).toBe('id2');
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
