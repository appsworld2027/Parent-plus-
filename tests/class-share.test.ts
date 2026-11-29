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

describe('class share rules: sub-feature edges', () => {
  const tz = 'Asia/Kolkata', now = new Date('2026-12-05T10:00:00Z');
  it('SPOT-01 exactly 3 of 5; 1 present gives 1; late counts as here; ties broken by name', () => {
    const all = Object.fromEntries(roster.map(r => [r.id, 'present'])) as any;
    expect(noticeCandidates(roster, all, new Map(), tz, now).map(r => r.name)).toEqual(['Fictional Dev', 'Fictional Mina', 'Fictional Ria']);
    expect(noticeCandidates(roster, { a: 'late' }, new Map(), tz, now).map(r => r.id)).toEqual(['a']);
    expect(noticeCandidates(roster, { a: 'present', b: 'absent' }, new Map(), tz, now)).toHaveLength(1);
  });
  it('SPOT-02 everyone already noted today: nobody offered (no repeat pestering)', () => {
    const today = new Map(roster.map(r => [r.id, '2026-12-05T04:00:00Z']));
    expect(noticeCandidates(roster, Object.fromEntries(roster.map(r => [r.id, 'present'])) as any, today, tz, now)).toEqual([]);
  });
  it('SPOT-03 performance: 500 present children are ranked in well under a second', () => {
    const big = Array.from({ length: 500 }, (_, i) => ({ id: `c${i}`, name: `Child ${i}` })); const marks = Object.fromEntries(big.map(b => [b.id, 'present'])) as any;
    const t0 = Date.now(); const rows = noticeCandidates(big, marks, new Map(), tz, now); expect(Date.now() - t0).toBeLessThan(1000); expect(rows).toHaveLength(3);
  });
  it('PRIV-01 template for 0, 1 and many children never contains a name, status or observation', () => {
    for (const n of [0, 1, 40]) { const t = templateUpdate({ ...facts, presentCount: n }); expect(validateUpdate(t, names, [facts.academy, facts.className])).toBeNull(); expect(t).not.toMatch(/absent|late|Joined in|Needed a little help/i); }
  });
  it('PRIV-02 tap sentences never reach the group text or link', () => {
    for (const tap of QUICK_TAPS) expect(templateUpdate(facts)).not.toContain(tap.text);
  });
  it('TIME-01 midnight edge: the date comes only from the supplied class date, not the clock', () => {
    expect(templateUpdate({ ...facts, date: '2026-12-31' })).toContain('2026-12-31'); expect(templateUpdate({ ...facts, date: '2027-01-01' })).toContain('2027-01-01');
  });
  it('UNI-01 Unicode text (Hindi, Tamil, emoji) passes and is encoded, round-tripping through the link', () => {
    for (const s of ['आज हमने मिट्टी से खेला', 'இன்று களிமண் செய்தோம்', 'Great class 🎨']) { const l = shareLink(s)!; expect(decodeURIComponent(l.split('text=')[1])).toBe(s); expect(validateUpdate(s, names)).toBeNull(); }
  });
  it('SEC-01 security probes are never interpreted: they only appear percent-encoded in the link', () => {
    for (const p of ['<script>alert(1)</script>', "Robert'); DROP TABLE students;--", '<img src=x onerror=alert(1)>', '=1+1']) { const l = shareLink(p)!; expect(l).toMatch(/^https:\/\/wa\.me\/\?text=[A-Za-z0-9%._~!*()'-]*$/); }
  });
  it('CS-13 a drafter that returns more than 500 characters is cut to 500', async () => {
    expect((await draftUpdate(facts, async () => 'a'.repeat(700))).text).toHaveLength(MAX_UPDATE);
  });
});

describe('independent review fixes (name guard)', () => {
  it('RV-1 an allowed class name only exempts whole words, not part of a child name', () => {
    expect(validateUpdate('Clayton did great', ['Clayton Rao'], ['Clay'])).not.toBeNull();
    expect(validateUpdate('Clay class went well', ['Clayton Rao'], ['Clay'])).toBeNull();
  });
  it('RV-2 two-letter name parts are blocked', () => {
    expect(validateUpdate('Li did great', ['Li Wei'])).not.toBeNull();
    expect(validateUpdate('Lily did great', ['Li Wei'])).toBeNull();
  });
});
